#!/usr/bin/env node
/**
 * Lay out logo options side by side at equal visual weight for a fair comparison:
 * each option is scaled so its ink covers the same area, then shown on light, on dark
 * and at a small real pixel size. Labels sit outside the artwork.
 */
'use strict'

const fs = require('node:fs')
const path = require('node:path')
const { parseArgs } = require('node:util')
const { sharp, check, inspect, recolor, render, alphaMask } = require('./lib/svg.cjs')

const usage = `Usage: node compare.cjs output.png a.svg b.svg [c.svg ...] [options]

  --labels LIST        Comma-separated labels (default: file names)
  --small N            Height in px for the small-size row (default 32)
  --background HEX     Light field (default #ffffff)
  --dark HEX           Dark field (default #111318)`

const CELL = { width: 340, height: 200, pad: 28 }

function escape(text) {
  return String(text).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
}

async function coverage(source, ratio) {
  // Share of the bounding box covered by ink, measured on a mid-size render.
  const { mask } = await alphaMask(await render(source, Math.round(Math.max(256, 256 * ratio))))
  return mask.reduce((sum, v) => sum + v, 0) / mask.length
}

async function main(argv) {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: {
    labels: { type: 'string' }, small: { type: 'string', default: '32' },
    background: { type: 'string', default: '#ffffff' }, dark: { type: 'string', default: '#111318' },
    help: { type: 'boolean', short: 'h' }
  } })
  if (values.help) return console.log(usage)
  const [output, ...files] = positionals
  check(output && /\.png$/i.test(output) && files.length >= 2 && files.length <= 6, usage)
  check(!fs.existsSync(output), 'Choose a new output file')
  for (const key of ['background', 'dark']) check(/^#[0-9a-f]{6}$/i.test(values[key]), `--${key} needs #rrggbb`)
  const small = Number(values.small)
  check(Number.isInteger(small) && small >= 8 && small <= 128, '--small must be 8 to 128')
  const labels = values.labels ? values.labels.split(',').map(s => s.trim()) : files.map(f => path.parse(f).name)
  check(labels.length === files.length, 'Give one label per file')

  const options = []
  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8')
    const { ratio } = inspect(source, path.basename(file))
    options.push({ source, ratio, cover: await coverage(source, ratio) })
  }
  // Equal ink area: height = sqrt(area / (coverage * ratio)), with the area capped so every option fits its cell.
  const maxW = CELL.width - 2 * CELL.pad
  const maxH = CELL.height - 2 * CELL.pad
  const area = Math.min(...options.map(o => {
    const h = Math.min(maxH, maxW / o.ratio)
    return o.cover * o.ratio * h * h
  }))
  const smallScale = small / Math.max(...options.map(o => Math.sqrt(area / (o.cover * o.ratio))))

  const width = CELL.width * options.length
  const rows = [['On light', values.background], ['Reversed, one ink', values.dark], [`Small · ${small} px tallest`, values.background]]
  const rowH = [CELL.height, CELL.height, small + 2 * CELL.pad]
  const top = 36
  const height = top + rowH.reduce((a, b) => a + b + 24, 0)
  const layers = []
  const text = []
  let y = top
  for (const [r, [title, field]] of rows.entries()) {
    text.push(`<rect x="0" y="${y}" width="${width}" height="${rowH[r]}" fill="${field}"/>`)
    text.push(`<text x="12" y="${y + rowH[r] + 17}" fill="#5d6170">${escape(title)}</text>`)
    for (const [i, o] of options.entries()) {
      let h = Math.sqrt(area / (o.cover * o.ratio))
      if (r === 2) h *= smallScale
      const w = Math.max(1, Math.round(h * o.ratio))
      const png = await render(r === 1 ? recolor(o.source, '#ffffff') : o.source, w)
      const m = await sharp(png).metadata()
      layers.push({ input: png, left: Math.round(i * CELL.width + (CELL.width - m.width) / 2),
        top: Math.round(y + (rowH[r] - m.height) / 2) })
    }
    y += rowH[r] + 24
  }
  labels.forEach((label, i) => text.push(
    `<text x="${i * CELL.width + CELL.width / 2}" y="24" text-anchor="middle" fill="#17181c" font-weight="600">${escape(label)}</text>`))
  const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
    `<rect width="${width}" height="${height}" fill="#f2f2f4"/>` +
    `<g font-family="sans-serif" font-size="13">${text.join('')}</g></svg>`
  await sharp(Buffer.from(sheet)).composite(layers).png().toFile(output)
  console.log(`${output}  ${width}×${height}  ${options.length} options at equal ink area`)
}

main(process.argv.slice(2)).catch(error => {
  console.error('Logo comparison failed:', error.message)
  process.exitCode = 1
})
