#!/usr/bin/env node
/**
 * Render a self-contained flat logo SVG into transparent PNGs and a visual proof.
 * A fresh output directory protects earlier drafts. Requires Node with sharp and sax.
 */
'use strict'

const fs = require('node:fs')
const path = require('node:path')
const sharp = require('sharp')
const sax = require('sax')

const usage = 'Usage: node proof.cjs master.svg new-directory [width ...]'
const shapes = new Set(['svg', 'g', 'title', 'desc', 'path', 'rect', 'circle',
  'ellipse', 'line', 'polygon', 'polyline'])
const attributes = new Set([
  'xmlns', 'viewBox', 'width', 'height', 'id', 'role', 'aria-label', 'aria-labelledby',
  'd', 'points', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry',
  'transform', 'opacity', 'fill', 'fill-rule', 'fill-opacity', 'stroke', 'stroke-width',
  'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit',
  'stroke-dasharray', 'stroke-dashoffset', 'paint-order'
])

function check(ok, message) {
  if (!ok) throw new Error(message)
}

// Limit the input to static artwork. Inspect decoded attributes before rasterization.
function inspect(source) {
  const parser = sax.parser(true, { strictEntities: true })
  let root
  parser.ondoctype = parser.onsgmldeclaration = () => { throw new Error('No DTDs allowed') }
  parser.onprocessinginstruction = ({ name }) => check(name === 'xml', 'Unexpected instruction')
  parser.onopentag = ({ name, attributes: attrs }) => {
    check(shapes.has(name), 'Unsupported element <' + name + '>. Outline type and flatten effects first.')
    check(root ? name !== 'svg' : name === 'svg', 'Expected one SVG root')
    if (!root) root = attrs
    for (const [key, value] of Object.entries(attrs)) {
      check(attributes.has(key), 'Unsupported attribute ' + key)
      if (key === 'xmlns') check(value === 'http://www.w3.org/2000/svg', 'Unexpected namespace')
      if (key === 'fill' || key === 'stroke') {
        check(/^(?:none|black|white|#[a-f0-9]{3}|#[a-f0-9]{6})$/i.test(value),
          'Use flat hex paint, black, white or none')
      }
    }
  }
  parser.write(source).close()
  const box = (root?.viewBox || '').trim().split(/[\s,]+/).map(Number)
  const [, , w, h] = box
  check(box.length === 4 && box.every(Number.isFinite) && w > 0 && h > 0, 'Invalid or missing viewBox')
  for (const key of ['width', 'height']) {
    if (key in root) check(Number(root[key]) > 0 && Number(root[key]) <= 16384, 'Use numeric SVG dimensions in range')
  }
  if (root.width && root.height) {
    check(Math.abs(root.width / root.height / (w / h) - 1) < 0.01, 'Dimensions disagree with the viewBox')
  }
  return w / h
}

async function render(svg, width) {
  return sharp(svg).resize({ width }).ensureAlpha().png().toBuffer()
}

// Alpha projections expose filled counters and areas that depend on two colors.
async function silhouette(image, ink) {
  const { data, info } = await sharp(image).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  let visible = false
  let edge = false
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue
    visible = true
    const pixel = i / 4
    const x = pixel % info.width
    if (!x || x === info.width - 1 || pixel < info.width || pixel >= info.width * (info.height - 1)) edge = true
    data.fill(ink, i, i + 3)
  }
  check(visible, 'The rendered artwork is empty')
  if (edge && ink === 0) console.warn('Check artwork touching the edge for clipping or an opaque background.')
  return sharp(data, { raw: info }).png().toBuffer()
}

function proofSizes(ratio, widths) {
  const defaults = ratio >= 1.7 ? [192, 144, 96, 64] : [64, 48, 32, 24, 16]
  const sizes = []
  let available = 580
  // Reserve space for labels, giving the requested small exports priority.
  for (const size of new Set([...widths, defaults.at(-1), ...defaults])) {
    const needed = Math.max(50, size) + 20
    if (size > defaults[0] || needed > available) continue
    sizes.push(size)
    available -= needed
    if (sizes.length === defaults.length) break
  }
  return sizes.sort((a, b) => b - a)
}

async function proof(svg, ratio, widths) {
  const artWidth = Math.max(1, Math.floor(Math.min(488, 190 * ratio)))
  const art = await render(svg, artWidth)
  const layers = []
  async function place(input, x, y) {
    const { width, height } = await sharp(input).metadata()
    layers.push({ input, left: Math.round(x - width / 2), top: Math.round(y - height / 2) })
  }
  const sizes = proofSizes(ratio, widths)
  const small = await Promise.all(sizes.map(w => render(svg, w)))
  const labels = []
  for (const column of [0, 1]) {
    const offset = column * 600
    const color = column ? '#d6d8de' : '#475061'
    const label = (x, y, text, align = 'start') => {
      labels.push(`<text x="${offset + x}" y="${y}" text-anchor="${align}" fill="${color}">${text}</text>`)
    }
    label(28, 34, column ? 'ORIGINAL  /  DARK' : 'ORIGINAL  /  LIGHT')
    await place(art, offset + 300, 151)
    label(28, 309, column ? 'WHITE SILHOUETTE' : 'BLACK SILHOUETTE')
    await place(await silhouette(art, column ? 255 : 0), offset + 300, 424)
    // Center each test at its real pixel width so a viewer can inspect the sheet at 100%.
    const gap = (600 - sizes.reduce((sum, w) => sum + Math.max(w, 50), 0)) / (sizes.length + 1)
    let x = gap
    for (const [i, width] of sizes.entries()) {
      const cell = Math.max(width, 50)
      await place(small[i], offset + x + cell / 2, 557 + Math.max(40, sizes[0] / ratio / 2))
      label(x + cell / 2, 580 + Math.max(80, sizes[0] / ratio), width + ' px', 'middle')
      x += gap + cell
    }
  }
  const height = Math.ceil(610 + Math.max(80, sizes[0] / ratio))
  const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="${height}">
    <rect width="1200" height="${height}" fill="#fff"/>
    <rect x="600" width="600" height="${height}" fill="#171b25"/>
    <path d="M0 270H1200M0 540H1200" stroke="#818995" opacity=".4"/>
    <g font-family="sans-serif" font-size="13" letter-spacing="1">${labels.join('')}</g>
  </svg>`
  return sharp(Buffer.from(sheet)).composite(layers).png().toBuffer()
}

async function main([file, out, ...args]) {
  if (file === '--help') return console.log(usage)
  check(file && out && /\.svg$/i.test(file), usage)
  check(!fs.existsSync(out), 'Choose a new output directory')
  check(fs.statSync(file).size <= 2 * 1024 * 1024, 'Expected a simple logo under 2 MiB')
  const svg = fs.readFileSync(file)
  const ratio = inspect(svg.toString('utf8'))
  check(ratio >= 0.25 && ratio <= 30, 'Expected a logo aspect ratio between 1:4 and 30:1')
  const widths = args.length ? [...new Set(args)].map(Number) : [1024]
  check(args.every(w => /^[1-9]\d{0,3}$/.test(w)) && widths.length <= 12 &&
    widths.every(w => w <= 4096 && w / ratio <= 4096 && w / ratio >= 1),
    'Supply up to 12 integer widths yielding 1 to 4096 px per side')
  const sheet = await proof(svg, ratio, widths)
  const stem = path.parse(file).name
  const exports = []
  for (const width of widths) {
    const name = path.join(out, stem + '-' + width + '.png')
    const png = await render(svg, width)
    const info = await sharp(png).metadata()
    check(info.width === width && info.hasAlpha, 'Unexpected PNG dimensions or channels')
    // A fine mark may vanish at favicon size even when the large proof looks correct.
    const alpha = await sharp(png).extractChannel('alpha').raw().toBuffer()
    check(alpha.some(a => a !== 0), 'No visible artwork at width ' + width)
    if (!alpha.includes(0)) console.warn(name, 'has no fully transparent pixels. Check the background.')
    exports.push({ name, png, info })
  }
  fs.mkdirSync(out)
  for (const { name, png, info } of exports) {
    fs.writeFileSync(name, png, { flag: 'wx' })
    console.log(name, info.width + '×' + info.height)
  }
  const sheetFile = path.join(out, 'proof.png')
  fs.writeFileSync(sheetFile, sheet, { flag: 'wx' })
  console.log(sheetFile)
}

main(process.argv.slice(2)).catch(error => {
  console.error('Logo proof failed:', error.message)
  process.exitCode = 1
})
