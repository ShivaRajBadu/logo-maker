'use strict'
// Shared SVG checks, recoloring, rendering and small-size measurements for the Logo Maker helpers.
const { need } = require('./deps.cjs')
const [sharp, sax] = need('sharp', 'sax')

const SHAPES = new Set(['svg', 'g', 'title', 'desc', 'path', 'rect', 'circle',
  'ellipse', 'line', 'polygon', 'polyline'])
const ATTRIBUTES = new Set([
  'xmlns', 'viewBox', 'width', 'height', 'id', 'role', 'aria-label', 'aria-labelledby',
  'd', 'points', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry',
  'transform', 'opacity', 'fill', 'fill-rule', 'clip-rule', 'fill-opacity', 'stroke', 'stroke-width',
  'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit',
  'stroke-dasharray', 'stroke-dashoffset', 'paint-order'
])
const PAINT = /^(?:none|black|white|#[a-f0-9]{3}|#[a-f0-9]{6})$/i
const MAX_BYTES = 2 * 1024 * 1024

function check(ok, message) {
  if (!ok) throw new Error(message)
}

// Accept only static, self-contained artwork. Decoded attributes are inspected before rendering.
function inspect(source, label = 'SVG') {
  check(Buffer.byteLength(source) <= MAX_BYTES, label + ': expected a simple logo under 2 MiB')
  const parser = sax.parser(true, { strictEntities: true })
  let root
  let title = ''
  let inTitle = false
  const paints = new Set()
  const fills = []
  parser.ondoctype = parser.onsgmldeclaration = () => { throw new Error(label + ': no DTDs allowed') }
  parser.onprocessinginstruction = ({ name }) => check(name === 'xml', label + ': unexpected instruction')
  parser.onopentag = ({ name, attributes }) => {
    check(SHAPES.has(name), label + ': unsupported element <' + name + '>. Outline type and flatten effects first.')
    check(root ? name !== 'svg' : name === 'svg', label + ': expected one SVG root')
    if (!root) root = attributes
    inTitle = name === 'title'
    // A shape without an inherited fill paints black by default.
    const fill = attributes.fill ?? fills.at(-1)
    fills.push(fill)
    if (fill === undefined && !['svg', 'g', 'title', 'desc'].includes(name)) paints.add('#000000')
    for (const [key, value] of Object.entries(attributes)) {
      check(ATTRIBUTES.has(key), label + ': unsupported attribute ' + key)
      if (key === 'xmlns') check(value === 'http://www.w3.org/2000/svg', label + ': unexpected namespace')
      if (key === 'fill' || key === 'stroke') {
        check(PAINT.test(value), label + ': use flat hex paint, black, white or none')
        if (value !== 'none') paints.add(normalizeHex(value))
      }
    }
  }
  parser.ontext = text => { if (inTitle) title += text }
  parser.onclosetag = () => { inTitle = false; fills.pop() }
  parser.write(source).close()
  check(root, label + ': no SVG root')
  const box = (root.viewBox || '').trim().split(/[\s,]+/).map(Number)
  const [, , w, h] = box
  check(box.length === 4 && box.every(Number.isFinite) && w > 0 && h > 0, label + ': invalid or missing viewBox')
  for (const key of ['width', 'height']) {
    if (key in root) check(Number(root[key]) > 0 && Number(root[key]) <= 16384, label + ': use numeric SVG dimensions in range')
  }
  if (root.width && root.height) {
    check(Math.abs(root.width / root.height / (w / h) - 1) < 0.01, label + ': dimensions disagree with the viewBox')
  }
  const ratio = w / h
  check(ratio >= 0.25 && ratio <= 30, label + ': expected an aspect ratio between 1:4 and 30:1')
  return { ratio, viewBox: box, title: title.trim(), paints: [...paints] }
}

function normalizeHex(value) {
  const v = value.toLowerCase()
  if (v === 'black') return '#000000'
  if (v === 'white') return '#ffffff'
  return v.length === 4 ? '#' + [...v.slice(1)].map(c => c + c).join('') : v
}

// Replace every visible paint with one ink. The root fill covers shapes that rely on the default.
function recolor(source, ink) {
  const text = String(source)
  const painted = text.replace(/(\s(?:fill|stroke)\s*=\s*)(["'])(?!none\2)[^"']*\2/g, `$1"${ink}"`)
  return painted.replace(/<svg\b([^>]*)>/, (tag, attrs) =>
    /\sfill\s*=/.test(attrs) ? tag : `<svg${attrs} fill="${ink}">`)
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(normalizeHex(hex).slice(i, i + 2), 16) / 255)
    .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

// WCAG 2 contrast ratio. Graphical objects need at least 3:1 (WCAG 1.4.11).
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

function rgb(hex) {
  return [1, 3, 5].map(i => parseInt(normalizeHex(hex).slice(i, i + 2), 16))
}

async function render(svg, width, height) {
  return sharp(Buffer.from(svg)).resize(height ? { width, height, fit: 'contain',
    background: { r: 0, g: 0, b: 0, alpha: 0 } } : { width }).ensureAlpha().png().toBuffer()
}

// Place artwork inside a box on a canvas. A circle limit keeps every corner inside a round crop.
async function compose(svg, ratio, { size, box, circle, background }) {
  const [W, H] = size
  let [bw, bh] = box
  if (circle) {
    // Scale the artwork's bounding box until its diagonal fits the circle's diameter.
    const scale = circle / Math.hypot(ratio, 1)
    bw = Math.min(bw, scale * ratio)
    bh = Math.min(bh, scale)
  }
  const width = Math.max(1, Math.floor(Math.min(bw, bh * ratio)))
  const height = Math.max(1, Math.round(width / ratio))
  const art = await render(svg, width, height)
  const canvas = sharp({ create: { width: W, height: H, channels: 4,
    background: background || { r: 0, g: 0, b: 0, alpha: 0 } } })
  const left = Math.round((W - width) / 2)
  const top = Math.round((H - height) / 2)
  const image = canvas.composite([{ input: art, left, top }])
  return { image, art: { left, top, width, height } }
}

async function alphaMask(png) {
  const { data, info } = await sharp(png).ensureAlpha().extractChannel('alpha').raw()
    .toBuffer({ resolveWithObject: true })
  const mask = new Uint8Array(info.width * info.height)
  for (let i = 0; i < mask.length; i++) mask[i] = data[i] >= 128 ? 1 : 0
  return { mask, width: info.width, height: info.height }
}

// Count separate ink shapes and enclosed holes. Specks of ink below minArea and holes below
// minHole pixels are ignored: a 1-2 px pocket between touching letters reads as a dark blob, not a hole.
function topology({ mask, width, height }, minArea = 1, minHole = minArea) {
  const seen = new Uint8Array(mask.length)
  const stack = new Int32Array(mask.length)
  let islands = 0
  let holes = 0
  for (let start = 0; start < mask.length; start++) {
    if (seen[start]) continue
    const ink = mask[start]
    let top = 0
    let area = 0
    let border = false
    stack[top++] = start
    seen[start] = 1
    while (top) {
      const p = stack[--top]
      area++
      const x = p % width
      const y = (p - x) / width
      if (!x || !y || x === width - 1 || y === height - 1) border = true
      // Ink joins diagonally (8-connected); background needs an open edge (4-connected).
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue
          if (!ink && dx && dy) continue
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          const q = ny * width + nx
          if (!seen[q] && mask[q] === ink) { seen[q] = 1; stack[top++] = q }
        }
      }
    }
    if (ink) { if (area >= minArea) islands++ } else if (!border && area >= minHole) holes++
  }
  return { islands, holes }
}

// Compare the shape count at each width with a large reference render.
async function sizeReport(svg, ratio, widths) {
  const refWidth = Math.min(4096, Math.round(Math.max(768, 768 * ratio)))
  const ref = topology(await alphaMask(await render(svg, refWidth)), Math.ceil(refWidth / 256) ** 2)
  const rows = []
  for (const width of [...widths].sort((a, b) => a - b)) {
    const now = topology(await alphaMask(await render(svg, width)), 1, 3)
    rows.push({ width, height: Math.max(1, Math.round(width / ratio)), ...now,
      intact: now.islands === ref.islands && now.holes === ref.holes })
  }
  // The minimum is the smallest width from which every larger tested width stays intact.
  let minimum = null
  for (let i = rows.length - 1; i >= 0 && rows[i].intact; i--) minimum = rows[i].width
  return { reference: { width: refWidth, ...ref }, rows, minimum }
}

// Standard widths for minimum-size checks, so every helper reports the same answer.
function ladder(ratio) {
  return ratio >= 1.7 ? [48, 64, 80, 96, 120, 144, 160, 180, 200, 220, 240, 280, 320]
    : [16, 24, 32, 40, 48, 64, 96, 128]
}

// Name the failure: fewer shapes or holes means gaps and counters closed; more means thin parts broke
// apart or a speck appeared. A match below the minimum is usually coincidence: two errors cancelling.
function verdict(r, ref, minimum) {
  if (r.intact) return minimum && r.width < minimum ? 'counts match, likely by chance; check by eye' : 'intact'
  const issues = []
  if (r.islands < ref.islands || r.holes < ref.holes) issues.push('gaps or counters close')
  if (r.islands > ref.islands || r.holes > ref.holes) issues.push('thin parts break apart')
  return issues.join(' and ')
}

function formatReport({ reference, rows, minimum }) {
  const lines = [`Shapes at ${reference.width} px: ${reference.islands} ink, ${reference.holes} enclosed holes`]
  for (const r of rows) {
    lines.push(`  ${String(r.width).padStart(4)} px  ink ${r.islands}/${reference.islands}  ` +
      `holes ${r.holes}/${reference.holes}  ${verdict(r, reference, minimum)}`)
  }
  lines.push(minimum ? `Smallest intact tested width: ${minimum} px. Confirm by eye. ` +
    'Open notches that fill in do not change the counts.'
    : 'No tested width keeps every shape. Simplify the mark or test larger sizes.')
  return lines.join('\n')
}

module.exports = { sharp, check, inspect, normalizeHex, recolor, contrast, rgb, render, compose,
  alphaMask, topology, sizeReport, ladder, formatReport }
