#!/usr/bin/env node
/**
 * Trace a flat raster logo (PNG, JPEG or WebP) into a clean SVG with exact flat colors.
 * Separates the background, finds the ink colors (or snaps to a supplied palette), traces each
 * color with Potrace as stacked layers so no seams appear, and reports fidelity against the source.
 */
'use strict'

const fs = require('node:fs')
const path = require('node:path')
const { parseArgs } = require('node:util')
const { need } = require('./lib/deps.cjs')
const { sharp, check, inspect, render } = require('./lib/svg.cjs')
const [potrace] = need('potrace')

const usage = `Usage: node trace.cjs input.png output.svg [options]

  --colors N           Number of ink colors, 1-8 (default: detect)
  --palette LIST       Exact brand colors, e.g. "#1a2b3c,#e04a2f". Pixels snap to the nearest
  --background VALUE   auto (default), transparent, or a hex color to treat as background
  --detail N           Drop specks smaller than N px at source scale (default 2)
  --title TEXT         Accessible title (default: the file name)`

const WORK = 1600          // Trace at a long edge of 1600 px: smooth curves, a few seconds per color
const CORE_DELTA = 12      // Neighbors within this RGB distance mark a pixel as solid, not an edge blend
const MERGE_DELTA = 40     // Detected colors closer than this are one color with noise
const MIN_SHARE = 0.004    // Colors covering under 0.4% of the ink are compression noise or halos

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')
const parseHex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))

function mostCommonBorder(data, w, h) {
  const counts = new Map()
  const add = i => {
    const key = [0, 1, 2].map(k => data[i + k] >> 3).join(',')
    counts.set(key, (counts.get(key) || 0) + 1)
  }
  for (let x = 0; x < w; x++) { add(x * 4); add(((h - 1) * w + x) * 4) }
  for (let y = 0; y < h; y++) { add(y * w * 4); add((y * w + w - 1) * 4) }
  const ranked = [...counts].sort((a, b) => b[1] - a[1])
  const total = 2 * (w + h)
  const color = key => key.split(',').map(v => Number(v) * 8 + 4)
  const [first] = ranked
  const second = ranked[1]
  // Two large, distinct border colors usually mean a painted checkerboard, not transparency.
  if (second && second[1] / total > 0.2 && dist(color(first[0]), color(second[0])) > 12) {
    console.warn('Warning: the border alternates between two colors, often a drawn checkerboard instead of real ' +
      'transparency. Regenerate on one flat background color, or pass --background with the color to remove.')
  }
  return color(first[0])
}

// Farthest-first initialization keeps results deterministic; Lloyd iterations refine the centers.
function kmeans(samples, k) {
  const centers = [samples[0].slice(0, 3)]
  while (centers.length < k) {
    let far = null
    let farDist = -1
    for (const s of samples) {
      const d = Math.min(...centers.map(c => dist(s, c)))
      if (d > farDist) { farDist = d; far = s }
    }
    if (farDist < 1) break
    centers.push(far.slice(0, 3))
  }
  return lloyd(samples, centers)
}

function nearest(s, centers) {
  let best = 0
  for (let c = 1; c < centers.length; c++) if (dist(s, centers[c]) < dist(s, centers[best])) best = c
  return best
}

function lloyd(samples, centers) {
  for (let iter = 0; iter < 20; iter++) {
    const sums = centers.map(() => [0, 0, 0, 0])
    for (const s of samples) {
      const best = nearest(s, centers)
      sums[best][0] += s[0]; sums[best][1] += s[1]; sums[best][2] += s[2]; sums[best][3]++
    }
    sums.forEach((s, c) => { if (s[3]) centers[c] = [s[0] / s[3], s[1] / s[3], s[2] / s[3]] })
  }
  return centers
}

function detectColors(samples, wanted) {
  if (wanted) return kmeans(samples, wanted)
  let centers = kmeans(samples, 8)
  for (;;) {
    // Merge near-duplicate colors, then drop colors with too little coverage, refining after each change.
    const share = centers.map(() => 0)
    for (const s of samples) share[nearest(s, centers)]++
    let pair = null
    for (let a = 0; a < centers.length && !pair; a++) {
      for (let b = a + 1; b < centers.length; b++) if (dist(centers[a], centers[b]) < MERGE_DELTA) { pair = [a, b]; break }
    }
    const weakest = share.indexOf(Math.min(...share))
    if (pair) centers.splice(pair[1], 1)
    else if (centers.length > 1 && share[weakest] < MIN_SHARE * samples.length) centers.splice(weakest, 1)
    else return centers
    centers = lloyd(samples, centers)
  }
}

function snap(c) {
  if (c.every(v => v < 14)) return [0, 0, 0]
  if (c.every(v => v > 241)) return [255, 255, 255]
  return c
}

async function traceMask(mask, w, h, turdSize) {
  const pixels = Buffer.alloc(w * h)
  for (let i = 0; i < mask.length; i++) pixels[i] = mask[i] ? 0 : 255
  const png = await sharp(pixels, { raw: { width: w, height: h, channels: 1 } }).png().toBuffer()
  const tracer = new potrace.Potrace({ turdSize, optTolerance: 0.2, alphaMax: 1, threshold: 128, blackOnWhite: true })
  await new Promise((resolve, reject) => tracer.loadImage(png, e => e ? reject(e) : resolve()))
  const d = (tracer.getPathTag().match(/\sd="([^"]*)"/) || [])[1] || ''
  return d.replace(/(\d+\.\d{2})\d+/g, '$1').replace(/\s+/g, ' ').trim()
}

async function main(argv) {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: {
    colors: { type: 'string' }, palette: { type: 'string' }, background: { type: 'string', default: 'auto' },
    detail: { type: 'string', default: '2' }, title: { type: 'string' }, help: { type: 'boolean', short: 'h' }
  } })
  if (values.help) return console.log(usage)
  const [input, output] = positionals
  check(input && output && /\.svg$/i.test(output), usage)
  check(fs.existsSync(input), 'Input not found: ' + input)
  check(!fs.existsSync(output), 'Choose a new output file')
  const wanted = values.colors ? Number(values.colors) : 0
  check(!values.colors || (Number.isInteger(wanted) && wanted >= 1 && wanted <= 8), '--colors must be 1 to 8')
  const palette = values.palette ? values.palette.split(',').map(s => s.trim().toLowerCase()) : null
  check(!palette || palette.every(p => /^#[0-9a-f]{6}$/.test(p)), '--palette needs six-digit hex colors')
  const bgOption = values.background.toLowerCase()
  check(['auto', 'transparent'].includes(bgOption) || /^#[0-9a-f]{6}$/.test(bgOption), '--background must be auto, transparent or #rrggbb')
  const detail = Number(values.detail)
  check(detail >= 0 && detail <= 100, '--detail must be 0 to 100')

  const meta = await sharp(input).metadata()
  check(meta.width && meta.height, 'Unreadable image')
  const scale = WORK / Math.max(meta.width, meta.height)
  const w = Math.round(meta.width * scale)
  const h = Math.round(meta.height * scale)
  const { data } = await sharp(input).ensureAlpha().resize(w, h, { kernel: 'lanczos3' }).raw()
    .toBuffer({ resolveWithObject: true })

  // Background: real transparency first, else the dominant border color.
  const n = w * h
  let transparentShare = 0
  for (let i = 0; i < n; i++) if (data[i * 4 + 3] < 128) transparentShare++
  // Some generators return ink at alpha 240-254 rather than 255, so "solid" is relative to the image.
  // Measure on the source: upscaling rings alpha back up to 255 near edges and hides the problem.
  const sourceAlpha = await sharp(input).ensureAlpha().extractChannel('alpha').raw().toBuffer()
  let maxAlpha = 0
  for (const a of sourceAlpha) if (a > maxAlpha) maxAlpha = a
  const solidAlpha = Math.max(128, maxAlpha - 8)
  if (maxAlpha < 255) {
    console.warn(`Note: no pixel is fully opaque (maximum alpha ${maxAlpha}). The source PNG is not usable as-is; ` +
      'the traced SVG is solid.')
  }
  const useAlpha = bgOption === 'transparent' || (bgOption === 'auto' && transparentShare / n > 0.01)
  const bg = useAlpha ? null : bgOption.startsWith('#') ? parseHex(bgOption) : mostCommonBorder(data, w, h)
  const isBg = i => useAlpha ? data[i * 4 + 3] < 128 : false

  // Sample solid interior pixels so anti-aliased edges do not become extra colors.
  const pixel = i => [data[i * 4], data[i * 4 + 1], data[i * 4 + 2]]
  const samples = []
  const step = Math.max(1, Math.floor(n / 60000))
  for (let i = w + 1; i < n - w - 1; i += step) {
    if (isBg(i) || data[i * 4 + 3] < solidAlpha) continue
    const c = pixel(i)
    if (bg && dist(c, bg) < MERGE_DELTA) continue
    if ([i - 1, i + 1, i - w, i + w].some(j => dist(c, pixel(j)) > CORE_DELTA)) continue
    samples.push([...c, 0])
  }
  check(samples.length > 50, 'No solid artwork found. Check the background option or supply a flatter image.')
  const centers = palette ? palette.map(parseHex) : detectColors(samples, wanted).map(snap)

  // Label every pixel with its nearest color, counting the background as one more choice.
  const labels = new Int8Array(n).fill(-1)
  const area = centers.map(() => 0)
  for (let i = 0; i < n; i++) {
    if (isBg(i)) continue
    const c = pixel(i)
    let best = -1
    let bestDist = bg ? dist(c, bg) : Infinity
    centers.forEach((center, k) => { const d = dist(c, center); if (d < bestDist) { bestDist = d; best = k } })
    labels[i] = best
    if (best >= 0) area[best]++
  }
  const order = centers.map((_, k) => k).filter(k => area[k] > 0).sort((a, b) => area[b] - area[a])
  check(order.length, 'Every pixel matched the background. Try --background transparent or a different color.')

  // Stack layers: each layer also covers the colors drawn above it, so edges never show a gap.
  const turdSize = Math.max(0, Math.round(detail * scale * scale))
  const paths = []
  for (let layer = 0; layer < order.length; layer++) {
    const members = new Set(order.slice(layer))
    const mask = new Uint8Array(n)
    for (let i = 0; i < n; i++) if (members.has(labels[i])) mask[i] = 1
    const d = await traceMask(mask, w, h, turdSize)
    if (d) paths.push({ color: hex(centers[order[layer]]), d })
  }
  check(paths.length, 'Tracing produced no shapes')

  // Crop to the artwork with a small margin.
  let [x0, y0, x1, y1] = [w, h, 0, 0]
  for (let i = 0; i < n; i++) {
    if (labels[i] < 0) continue
    const x = i % w
    const y = (i - x) / w
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y
  }
  const pad = Math.ceil(Math.max(x1 - x0, y1 - y0) * 0.02)
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad)
  const vw = Math.min(w, x1 + pad + 1) - x0
  const vh = Math.min(h, y1 + pad + 1) - y0
  const title = (values.title || path.parse(input).name).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${vw}" height="${vh}" viewBox="${x0} ${y0} ${vw} ${vh}">\n` +
    `  <title>${title}</title>\n` +
    paths.map(p => `  <path fill="${p.color}" fill-rule="evenodd" d="${p.d}"/>`).join('\n') + '\n</svg>\n'
  inspect(svg, 'traced SVG')

  // Fidelity: re-render and compare each pixel's color label with the source labels.
  const back = await sharp(await render(svg, vw)).raw().toBuffer()
  let agree = 0
  let ink = 0
  for (let y = 0; y < vh; y++) {
    for (let x = 0; x < vw; x++) {
      const src = labels[(y + y0) * w + x + x0]
      const j = (y * vw + x) * 4
      let got = -1
      if (back[j + 3] >= 128) {
        const c = [back[j], back[j + 1], back[j + 2]]
        got = order.reduce((b, k) => dist(c, centers[k]) < dist(c, centers[b]) ? k : b, order[0])
      }
      if (src >= 0 || got >= 0) { ink++; if (src === got) agree++ }
    }
  }
  const fidelity = agree / ink
  fs.writeFileSync(output, svg, { flag: 'wx' })
  console.log(`${output}  ${vw}×${vh}  ${paths.length} color layer(s): ${paths.map(p => p.color).join(', ')}`)
  console.log(`Fidelity ${(fidelity * 100).toFixed(1)}% of artwork pixels match the source colors.`)
  if (fidelity < 0.97) console.warn('Warning: below 97%. Check for gradients, texture or soft shadows, or set --colors/--palette.')
  if (!useAlpha && bg) console.log(`Background ${hex(bg)} removed.`)
}

main(process.argv.slice(2)).catch(error => {
  console.error('Logo trace failed:', error.message)
  process.exitCode = 1
})
