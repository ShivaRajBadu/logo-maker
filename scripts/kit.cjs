#!/usr/bin/env node
/**
 * Build a production logo package from approved SVG masters:
 * color/black/white SVGs, transparent PNGs, favicons, PWA and app icons, social images,
 * a brand guidelines page and a manifest with checksums. Every file is verified before writing.
 */
'use strict'

const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const { parseArgs } = require('node:util')
const { sharp, check, inspect, recolor, contrast, rgb, render, compose,
  sizeReport, ladder } = require('./lib/svg.cjs')

const usage = `Usage: node kit.cjs --name "Brand" --primary primary.svg [options] --out new-directory

  --symbol FILE        Compact mark for favicons, app icons and avatars (recommended)
  --small FILE         Simplified mark used at 16-48 px (favicon.ico)
  --background HEX     Light field for opaque icons and previews (default #ffffff)
  --dark HEX           Dark field for reverse previews (default #111318)
  --theme HEX          Manifest theme color (default: the most saturated logo color)
  --clear-space N      Clear space as a fraction of the logo height (default 0.25)
  --font TEXT          Typeface note for the guidelines, e.g. "Avenir Next Bold"
  --url URL            Site address, used for the absolute og:image tag`

// Layout constants with their sources.
const APPLE_TOUCH = { size: 180, box: 140 }          // Evil Martians: 20 px padding at 180 px
const MASKABLE_SAFE = 0.8                            // W3C manifest: safe circle diameter = 80%
const ADAPTIVE = { size: 432, box: 264 }             // Android: 108 dp layer, 66 dp safe zone, at 4x
const APP_ICON_BOX = 66 / 108                        // Same proportion for iOS/Play so one drawing serves both
const OG = { size: [1200, 630], box: [600, 300] }    // og:image 1.91:1, key content in central 630 square
const DARK_TAB = '#202124'                           // Typical dark browser tab strip
const MIN_CONTRAST = 3                               // WCAG 1.4.11 non-text contrast
const AVATAR_ART = 32                                // Mark width inside a 48 px circular avatar, rounded up

function slugify(name) {
  return name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'brand'
}

function escape(text) {
  return String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
}

function hexColor(value, flag) {
  check(/^#[0-9a-f]{6}$/i.test(value || ''), `${flag} needs a six-digit hex color such as #1a2b3c`)
  return value.toLowerCase()
}

function chroma(hex) {
  const [r, g, b] = rgb(hex)
  return Math.max(r, g, b) - Math.min(r, g, b)
}

function load(file, label) {
  check(fs.existsSync(file), `${label}: file not found: ${file}`)
  check(/\.svg$/i.test(file), `${label}: expected an .svg file`)
  const source = fs.readFileSync(file, 'utf8')
  return { file, source, ...inspect(source, label) }
}

// Dark browser tabs hide a dark single-ink icon, so the SVG favicon switches to white there.
function adaptiveFavicon(source, paints) {
  if (paints.length !== 1 || contrast(paints[0], DARK_TAB) >= MIN_CONTRAST) return { svg: source, adaptive: false }
  const style = '<style>@media (prefers-color-scheme: dark){svg,[fill]:not([fill="none"]){fill:#ffffff}' +
    '[stroke]:not([stroke="none"]){stroke:#ffffff}}</style>'
  return { svg: source.replace(/<svg\b[^>]*>/, tag => tag + style), adaptive: true }
}

// ICO files may hold PNG-compressed images. Each entry: 16-byte directory record plus PNG data.
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)
  let offset = header.length
  images.forEach(({ size, png }, i) => {
    const at = 6 + 16 * i
    header.writeUInt8(size >= 256 ? 0 : size, at)
    header.writeUInt8(size >= 256 ? 0 : size, at + 1)
    header.writeUInt16LE(1, at + 4)
    header.writeUInt16LE(32, at + 6)
    header.writeUInt32LE(png.length, at + 8)
    header.writeUInt32LE(offset, at + 12)
    offset += png.length
  })
  return Buffer.concat([header, ...images.map(i => i.png)])
}

class Kit {
  constructor() { this.files = []; this.warnings = []; this.hints = [] }
  add(file, data, use, expect = {}) { this.files.push({ file, data: Buffer.from(data), use, expect }) }
  // The plain message goes into the guidelines. The hint names the CLI fix for the operator.
  warn(message, hint) { this.warnings.push(message); this.hints.push(hint ? `${message} ${hint}` : message) }
}

async function placed(svg, ratio, opts, { opaque } = {}) {
  const { image, art } = await compose(svg, ratio, opts)
  const png = opaque ? await sharp(await image.png().toBuffer()).removeAlpha().png().toBuffer()
    : await image.png().toBuffer()
  return { png, art }
}

function insideCircle({ left, top, width, height }, size, diameter) {
  const c = size / 2
  const r = diameter / 2 + 0.5
  return [[left, top], [left + width, top], [left, top + height], [left + width, top + height]]
    .every(([x, y]) => Math.hypot(x - c, y - c) <= r)
}

async function build(o) {
  const kit = new Kit()
  const slug = slugify(o.name)
  const primary = load(o.primary, 'primary')
  const symbol = o.symbol ? load(o.symbol, 'symbol') : null
  const small = o.small ? load(o.small, 'small') : null
  const squareish = r => r >= 0.8 && r <= 1.25
  if (symbol && !squareish(symbol.ratio)) kit.warn('The symbol is not close to square. Icons will be letterboxed.')
  if (small && !squareish(small.ratio)) kit.warn('The small mark is not close to square. Favicons will be letterboxed.')
  const icon = symbol || (squareish(primary.ratio) ? primary : null)
  if (!icon) kit.warn('No compact symbol is included, so favicons, app icons and avatars were not produced.', 'Add --symbol.')
  const light = o.background
  const dark = o.dark
  const paints = [...new Set([...primary.paints, ...(symbol?.paints || [])])]
  const theme = o.theme || [...paints].sort((a, b) => chroma(b) - chroma(a))[0]

  // Vector masters and one-ink versions.
  const masters = [['primary', primary], ...(symbol ? [['symbol', symbol]] : [])]
  for (const [role, art] of masters) {
    kit.add(`svg/${slug}-${role}.svg`, art.source, `${role} logo, full color, editable vector master`)
    kit.add(`svg/${slug}-${role}-black.svg`, recolor(art.source, '#000000'), `${role} logo, one ink, black`)
    kit.add(`svg/${slug}-${role}-white.svg`, recolor(art.source, '#ffffff'), `${role} logo, one ink, white for dark fields`)
    if (art.paints.length > 1) kit.warn(`The ${role} logo uses ${art.paints.length} colors. Check that the one-ink versions keep every detail.`)
  }
  if (small) {
    kit.add(`svg/${slug}-small.svg`, small.source, 'Small symbol for favicons and placements below the symbol minimum')
    kit.add(`svg/${slug}-small-white.svg`, recolor(small.source, '#ffffff'), 'Small symbol, one ink, white for dark fields')
  }

  // Transparent PNGs for documents, slides and partners.
  const pngWidths = { primary: [512, 1024, 2048], symbol: [128, 256, 512, 1024] }
  for (const [role, art] of masters) {
    for (const width of pngWidths[role]) {
      if (width / art.ratio > 4096) continue
      kit.add(`png/${slug}-${role}-${width}.png`, await render(art.source, width),
        `${role} logo, transparent PNG`, { width, alpha: true })
    }
    for (const [ink, hex] of [['black', '#000000'], ['white', '#ffffff']]) {
      const width = role === 'primary' ? 1024 : 512
      kit.add(`png/${slug}-${role}-${ink}-${width}.png`, await render(recolor(art.source, hex), width),
        `${role} logo, one ink ${ink}, transparent PNG`, { width, alpha: true })
    }
  }

  const bg = light
  let favicon = null
  if (icon) {
    // Website icons: ICO fallback, SVG for modern browsers, Apple touch icon, manifest icons.
    const tiny = small || icon
    const entries = []
    for (const size of [16, 32, 48]) {
      const { png } = await placed(tiny.source, tiny.ratio, { size: [size, size], box: [size, size] })
      entries.push({ size, png })
    }
    kit.add('web/favicon.ico', ico(entries), 'Legacy favicon with 16, 32 and 48 px images')
    favicon = adaptiveFavicon(icon.source, icon.paints)
    kit.add('web/icon.svg', favicon.svg, favicon.adaptive
      ? 'Scalable favicon. Switches to white in dark browser themes.' : 'Scalable favicon')
    const touch = await placed(icon.source, icon.ratio, { size: [APPLE_TOUCH.size, APPLE_TOUCH.size],
      box: [APPLE_TOUCH.box, APPLE_TOUCH.box], background: bg }, { opaque: true })
    kit.add('web/apple-touch-icon.png', touch.png, 'iOS home screen icon, opaque', { width: 180, height: 180, alpha: false })
    for (const size of [192, 512]) {
      const any = await placed(icon.source, icon.ratio, { size: [size, size], box: [size, size] })
      kit.add(`web/icon-${size}.png`, any.png, 'Web app manifest icon, purpose any', { width: size, height: size, alpha: true })
      const mask = await placed(icon.source, icon.ratio, { size: [size, size], box: [size, size],
        circle: size * MASKABLE_SAFE, background: bg }, { opaque: true })
      check(insideCircle(mask.art, size, size * MASKABLE_SAFE), 'Maskable icon artwork left the safe zone')
      kit.add(`web/icon-maskable-${size}.png`, mask.png, 'Web app manifest icon, purpose maskable, opaque',
        { width: size, height: size, alpha: false })
    }
    const manifest = {
      name: o.name, short_name: o.name.length > 12 ? o.name.slice(0, 12).trim() : o.name,
      icons: [
        { src: '/icon-192.png', type: 'image/png', sizes: '192x192', purpose: 'any' },
        { src: '/icon-512.png', type: 'image/png', sizes: '512x512', purpose: 'any' },
        { src: '/icon-maskable-192.png', type: 'image/png', sizes: '192x192', purpose: 'maskable' },
        { src: '/icon-maskable-512.png', type: 'image/png', sizes: '512x512', purpose: 'maskable' }
      ],
      theme_color: theme, background_color: bg, display: 'standalone'
    }
    kit.add('web/site.webmanifest', JSON.stringify(manifest, null, 2) + '\n', 'Web app manifest')
    kit.add('web/head.html', [
      '<link rel="icon" href="/favicon.ico" sizes="32x32">',
      '<link rel="icon" href="/icon.svg" type="image/svg+xml">',
      '<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
      '<link rel="manifest" href="/site.webmanifest">',
      `<meta name="theme-color" content="${theme}">`,
      // Open Graph requires an absolute image URL.
      o.url ? `<meta property="og:image" content="${new URL('/og-image.png', o.url)}">`
        : '<!-- Add <meta property="og:image" content="https://YOUR-SITE/og-image.png"> with the absolute URL. -->', ''
    ].join('\n'), 'Tags for the page <head>. Copy web/ and social/og-image.png to the site root.')

    // App store and launcher icons.
    const appSize = 1024
    const ios = await placed(icon.source, icon.ratio, { size: [appSize, appSize],
      box: [appSize * APP_ICON_BOX, appSize * APP_ICON_BOX], background: bg }, { opaque: true })
    kit.add('app/ios-app-icon-1024.png', ios.png, 'iOS App Store icon, opaque, square corners', { width: 1024, height: 1024, alpha: false })
    const play = await placed(icon.source, icon.ratio, { size: [512, 512],
      box: [512 * APP_ICON_BOX, 512 * APP_ICON_BOX], background: bg }, { opaque: true })
    kit.add('app/play-store-512.png', play.png, 'Google Play listing icon, opaque', { width: 512, height: 512, alpha: false })
    const fg = await placed(icon.source, icon.ratio, { size: [ADAPTIVE.size, ADAPTIVE.size], box: [ADAPTIVE.box, ADAPTIVE.box] })
    kit.add('app/android-adaptive-foreground.png', fg.png, 'Android adaptive icon foreground, 108 dp at 4x',
      { width: 432, height: 432, alpha: true })
    const back = await sharp({ create: { width: 432, height: 432, channels: 3, background: bg } }).png().toBuffer()
    kit.add('app/android-adaptive-background.png', back, 'Android adaptive icon background', { width: 432, height: 432, alpha: false })
    const mono = await placed(recolor(icon.source, '#000000'), icon.ratio, { size: [ADAPTIVE.size, ADAPTIVE.size], box: [ADAPTIVE.box, ADAPTIVE.box] })
    kit.add('app/android-monochrome.png', mono.png, 'Android 13+ themed icon layer', { width: 432, height: 432, alpha: true })
  }

  // Measurements for the guidelines. Report the symbol and the small version separately: the small
  // version only serves favicons, so its minimum must never be quoted as the symbol's.
  const primaryReport = await sizeReport(primary.source, primary.ratio, ladder(primary.ratio))
  const iconReport = icon && icon !== primary ? await sizeReport(icon.source, icon.ratio, ladder(1)) : null
  const smallReport = small ? await sizeReport(small.source, small.ratio, ladder(1)) : null
  if (!primaryReport.minimum) kit.warn('The primary logo loses detail at every tested width. A simplified version is needed for small uses.')
  if (iconReport && !iconReport.minimum) kit.warn('The symbol loses detail even at 128 px. Simplify it before using it as an icon.')
  if (smallReport) {
    if (!smallReport.minimum) kit.warn('The small version loses detail at every tested size. Simplify it further.')
    else if (smallReport.minimum > 16) kit.warn(`The small version is intact from ${smallReport.minimum} px. The 16 px favicon may lose detail.`)
  } else if (iconReport?.minimum > 16) {
    kit.warn(`The symbol's details merge or break below ${iconReport.minimum} px. A simplified small version would sharpen favicons.`, 'Add --small.')
  }

  // Social images. Feeds and comments show avatars at 32-48 px, which leaves about 30 px for the mark
  // inside the circle, so a symbol that needs more than that uses the small version.
  const avatarFromSmall = Boolean(small && iconReport && (!iconReport.minimum || iconReport.minimum > AVATAR_ART))
  const avatarArt = avatarFromSmall ? small : icon || primary
  const avatar = await placed(avatarArt.source, avatarArt.ratio, { size: [800, 800], box: [800, 800],
    circle: 800 * MASKABLE_SAFE, background: bg }, { opaque: true })
  kit.add('social/avatar-800.png', avatar.png, avatarFromSmall
    ? 'Profile picture from the small symbol, which stays legible at feed sizes; safe inside a circular crop'
    : 'Profile picture, safe inside a circular crop', { width: 800, height: 800, alpha: false })
  const og = await placed(primary.source, primary.ratio, { size: OG.size, box: OG.box, background: bg }, { opaque: true })
  kit.add('social/og-image.png', og.png, 'Link preview image (og:image)', { width: 1200, height: 630, alpha: false })

  const colors = paints.map(hex => ({
    hex, rgb: rgb(hex), onLight: +contrast(hex, light).toFixed(2), onDark: +contrast(hex, dark).toFixed(2)
  }))
  for (const c of colors) {
    if (c.onLight < MIN_CONTRAST && c.onDark < MIN_CONTRAST) kit.warn(`${c.hex} is below 3:1 contrast on both fields.`)
    else if (c.onLight < MIN_CONTRAST) kit.warn(`${c.hex} is below 3:1 on ${light}. Use the white or black version there.`)
  }

  kit.add('brand-guidelines.html', guide({ o, slug, symbol, small, icon, colors, primaryReport, iconReport, smallReport, kit }),
    'Brand guidelines page. Open in a browser or print to PDF.')
  return kit
}

function guide({ o, slug, symbol, small, icon, colors, primaryReport, iconReport, smallReport, kit }) {
  const template = fs.readFileSync(path.join(__dirname, '..', 'templates', 'brand-guidelines.html'), 'utf8')
  const clear = Math.round(o.clearSpace * 100)
  const advice = c => c.onLight < MIN_CONTRAST ? '<span>Use the black or white version on light fields.</span>'
    : c.onDark < MIN_CONTRAST ? '<span>Use the white version on dark fields.</span>' : ''
  const swatches = colors.map(c => `<figure class="swatch"><div style="background:${c.hex}"></div><figcaption>` +
    `<b>${c.hex.toUpperCase()}</b><span>RGB ${c.rgb.join(' ')}</span>` +
    `<span>Contrast ${c.onLight}:1 on light, ${c.onDark}:1 on dark</span>${advice(c)}</figcaption></figure>`).join('\n')
  const versions = [['Primary', `svg/${slug}-primary.svg`, o.background], ['Primary on dark', `svg/${slug}-primary-white.svg`, o.dark],
    ['One ink', `svg/${slug}-primary-black.svg`, o.background]]
  if (symbol) versions.push(['Symbol', `svg/${slug}-symbol.svg`, o.background])
  if (small) versions.push(['Small symbol', `svg/${slug}-small.svg`, o.background])
  const versionHtml = versions.map(([label, src, field]) =>
    `<figure class="version"><div style="background:${field}"><img src="${src}" alt="${escape(o.name)} ${label.toLowerCase()}"></div><figcaption>${label}</figcaption></figure>`).join('\n')
  const minimum = r => r?.minimum ? `${r.minimum} px wide` : 'not reached in the tested range'
  const sizes = `<li>Primary logo: ${minimum(primaryReport)}. Below this, use the symbol.</li>` +
    (iconReport ? `<li>Symbol: ${minimum(iconReport)}.${small ? ' Below this, use the small symbol.' : ''}</li>` : '') +
    (smallReport ? `<li>Small symbol: ${minimum(smallReport)}. Use it only for favicons and other tiny placements.</li>` : '') +
    '<li>Print minimums depend on the process. Confirm them with a physical proof.</li>'
  const files = kit.files.map(f => `<tr><td><code>${f.file}</code></td><td>${escape(f.use)}</td></tr>`).join('\n')
  const values = {
    NAME: escape(o.name), PRIMARY: `svg/${slug}-primary.svg`, CLEAR: String(clear), CLEAR_RATIO: String(o.clearSpace),
    VERSIONS: versionHtml, SWATCHES: swatches, SIZES: sizes, FILES: files,
    FONT: o.font ? `<p>Wordmark typeface: <b>${escape(o.font)}</b>. Confirm the license before reuse in other materials.</p>`
      : '<p>The wordmark is drawn as outlines, so no font is needed to display it.</p>',
    ICON_NOTE: icon ? 'Use the symbol where the space is square or smaller than the primary minimum.'
      : 'This kit has no compact symbol. Commission one before using the logo as an app or social icon.',
    WARNINGS: kit.warnings.length ? '<ul>' + kit.warnings.map(w => `<li>${escape(w)}</li>`).join('') + '</ul>' : '<p>None.</p>'
  }
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (match, key) => {
    check(key in values, 'Template placeholder without a value: ' + key)
    return values[key]
  })
}

async function verify(kit) {
  for (const f of kit.files) {
    if (!f.file.endsWith('.png')) continue
    const m = await sharp(f.data).metadata()
    const { width, height, alpha } = f.expect
    check(!width || m.width === width, `${f.file}: expected width ${width}, got ${m.width}`)
    check(!height || m.height === height, `${f.file}: expected height ${height}, got ${m.height}`)
    if (alpha === false) check(!m.hasAlpha, `${f.file}: must be opaque`)
    if (alpha === true) {
      const a = await sharp(f.data).ensureAlpha().extractChannel('alpha').raw().toBuffer()
      check(a.includes(0) && a.some(v => v > 0), `${f.file}: expected visible artwork on transparency`)
    }
  }
}

async function main(argv) {
  const { values } = parseArgs({ args: argv, options: {
    name: { type: 'string' }, primary: { type: 'string' }, symbol: { type: 'string' }, small: { type: 'string' },
    out: { type: 'string' }, background: { type: 'string', default: '#ffffff' }, dark: { type: 'string', default: '#111318' },
    theme: { type: 'string' }, 'clear-space': { type: 'string', default: '0.25' }, font: { type: 'string' },
    url: { type: 'string' }, help: { type: 'boolean', short: 'h' }
  } })
  if (values.help) return console.log(usage)
  check(values.name && values.primary && values.out, usage)
  check(!fs.existsSync(values.out), 'Choose a new output directory')
  if (values.url) check(/^https?:\/\/[^/\s]+/.test(values.url), '--url needs an absolute http(s) address')
  const clearSpace = Number(values['clear-space'])
  check(clearSpace > 0 && clearSpace <= 1, '--clear-space must be a fraction between 0 and 1')
  const o = { ...values, clearSpace, background: hexColor(values.background, '--background'),
    dark: hexColor(values.dark, '--dark'), theme: values.theme && hexColor(values.theme, '--theme') }
  o.name = o.name.trim()
  check(o.name, 'Supply a brand name')
  const kit = await build(o)
  await verify(kit)
  const files = kit.files.map(f => ({ path: f.file, bytes: f.data.length,
    sha256: crypto.createHash('sha256').update(f.data).digest('hex'), use: f.use }))
  kit.add('manifest.json', JSON.stringify({ name: o.name, generator: 'logo-maker kit.cjs', files,
    warnings: kit.warnings }, null, 2) + '\n', 'File list with checksums')
  for (const f of kit.files) {
    const target = path.join(o.out, f.file)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, f.data, { flag: 'wx' })
  }
  console.log(`Wrote ${kit.files.length} files to ${o.out}`)
  for (const w of kit.hints) console.warn('Warning:', w)
}

main(process.argv.slice(2)).catch(error => {
  console.error('Logo kit failed:', error.message)
  process.exitCode = 1
})
