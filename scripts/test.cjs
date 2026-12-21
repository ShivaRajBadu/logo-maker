'use strict'
// Regression tests for the Logo Maker helpers and the skill's own structure.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { execFileSync, spawnSync } = require('node:child_process')
const crypto = require('node:crypto')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const sharp = require('sharp')
const { inspect, sizeReport, recolor, contrast } = require('./lib/svg.cjs')

const root = path.join(__dirname, '..')
const examples = path.join(root, 'examples')
// workflow.svg is a README diagram with live text, not a logo.
const logos = fs.readdirSync(examples).filter(f => f.endsWith('.svg') && f !== 'workflow.svg')
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'logo-maker-test-'))
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }))

function run(script, ...args) {
  return execFileSync(process.execPath, [path.join(__dirname, script), ...args],
    { encoding: 'utf8', stdio: 'pipe' })
}
const example = name => path.join(examples, name)
const read = file => fs.readFileSync(file, 'utf8')

test('proof: every example logo renders with a size report', async () => {
  for (const file of logos) {
    const out = path.join(tmp, 'proof-' + path.parse(file).name)
    const log = run('proof.cjs', example(file), out, '512', '32')
    assert.match(log, /Smallest intact tested width|No tested width/)
    const stem = path.parse(file).name
    for (const width of [512, 32]) {
      const info = await sharp(path.join(out, `${stem}-${width}.png`)).metadata()
      assert.equal(info.width, width)
      assert.ok(info.hasAlpha)
    }
    assert.equal((await sharp(path.join(out, 'proof.png')).metadata()).width, 1200)
  }
})

test('proof: refuses an existing output directory', () => {
  assert.throws(() => run('proof.cjs', example(logos[0]), tmp), /new output directory/)
})

test('proof: refuses live text and external references', () => {
  for (const body of ['<text>Hi</text>', '<image href="https://example.com/a.png"/>']) {
    const file = path.join(tmp, 'bad.svg')
    fs.writeFileSync(file, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">${body}</svg>`)
    assert.throws(() => run('proof.cjs', file, path.join(tmp, 'bad-out')), /unsupported element/)
  }
})

test('size report matches the documented small-size behavior', async () => {
  const measure = async name => {
    const source = read(example(name))
    return (await sizeReport(source, inspect(source).ratio, [16, 24, 32, 48, 64])).minimum
  }
  assert.equal(await measure('switchback.svg'), 16)
  assert.equal(await measure('nightjar.svg'), 48)
  assert.equal(await measure('maison-vale.svg'), 48)
})

test('inspect: reports paints, including the implicit black default', () => {
  assert.deepEqual(inspect(read(example('sprout.svg'))).paints, ['#205635'])
  const bare = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><path d="M0 0H10V10Z"/></svg>'
  assert.deepEqual(inspect(bare).paints, ['#000000'])
  assert.deepEqual(inspect(recolor(bare, '#ffffff')).paints, ['#ffffff'])
  assert.ok(Math.abs(contrast('#000000', '#ffffff') - 21) < 1e-9)
})

test('kit: builds a verified package from a primary and a symbol', async () => {
  const out = path.join(tmp, 'kit')
  run('kit.cjs', '--name', 'Switchback', '--primary', example('switchback-lockup.svg'),
    '--symbol', example('switchback.svg'), '--url', 'https://switchback.example', '--out', out)
  const manifest = JSON.parse(read(path.join(out, 'manifest.json')))
  assert.ok(manifest.files.length >= 30)
  for (const f of manifest.files) {
    const data = fs.readFileSync(path.join(out, f.path))
    assert.equal(crypto.createHash('sha256').update(data).digest('hex'), f.sha256, f.path)
  }
  const ico = fs.readFileSync(path.join(out, 'web/favicon.ico'))
  assert.deepEqual([ico.readUInt16LE(2), ico.readUInt16LE(4)], [1, 3])
  for (const [file, size, alpha] of [['web/apple-touch-icon.png', 180, false], ['web/icon-maskable-512.png', 512, false],
    ['web/icon-512.png', 512, true], ['app/ios-app-icon-1024.png', 1024, false], ['social/og-image.png', 1200, false]]) {
    const m = await sharp(path.join(out, file)).metadata()
    assert.equal(m.width, size, file)
    assert.equal(m.hasAlpha, alpha, file)
  }
  const webManifest = JSON.parse(read(path.join(out, 'web/site.webmanifest')))
  for (const icon of webManifest.icons) assert.ok(fs.existsSync(path.join(out, 'web', icon.src)), icon.src)
  assert.match(read(path.join(out, 'web/head.html')), /content="https:\/\/switchback\.example\/og-image\.png"/)
  const guide = read(path.join(out, 'brand-guidelines.html'))
  assert.doesNotMatch(guide, /\{\{|\}\}/)
  for (const [, src] of guide.matchAll(/src="([^"]+)"/g)) assert.ok(fs.existsSync(path.join(out, src)), src)
  assert.ok(inspect(read(path.join(out, 'svg/switchback-primary-white.svg'))).paints.every(p => p === '#ffffff'))
})

test('kit: a wide wordmark without a symbol skips icons and says so', () => {
  const out = path.join(tmp, 'kit-wordmark')
  const result = spawnSync(process.execPath, [path.join(__dirname, 'kit.cjs'), '--name', 'SPROUT',
    '--primary', example('sprout.svg'), '--out', out], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stderr, /Add --symbol/)
  assert.ok(!fs.existsSync(path.join(out, 'web')))
  assert.match(read(path.join(out, 'brand-guidelines.html')), /No compact symbol is included/)
})

test('trace: recovers flat colors from a compressed raster', async () => {
  const art = '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="400" height="400" fill="#f4efe6"/>' +
    '<circle cx="200" cy="200" r="150" fill="#1d3557"/><path d="M200 90L260 250H140Z" fill="#e76f51"/></svg>'
  const jpg = path.join(tmp, 'concept.jpg')
  await sharp(Buffer.from(art)).resize(500).jpeg({ quality: 70 }).toFile(jpg)
  const auto = path.join(tmp, 'auto.svg')
  const log = run('trace.cjs', jpg, auto)
  const fidelity = Number(log.match(/Fidelity ([\d.]+)%/)[1])
  assert.ok(fidelity >= 97, log)
  assert.equal(inspect(read(auto)).paints.length, 2)
  const exact = path.join(tmp, 'exact.svg')
  run('trace.cjs', jpg, exact, '--palette', '#1d3557,#e76f51')
  assert.deepEqual(inspect(read(exact)).paints.sort(), ['#1d3557', '#e76f51'])
})

test('trace: accepts generator output whose ink is never fully opaque', async () => {
  // Real generator output had ink at alpha 250-254 and no opaque pixel; 235 exercises the relative threshold.
  const art = '<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300">' +
    '<path d="M60 240L150 50L240 240Z" fill="#1c1a17" fill-opacity="0.92"/></svg>'
  const png = path.join(tmp, 'translucent.png')
  await sharp(Buffer.from(art)).png().toFile(png)
  const out = path.join(tmp, 'translucent.svg')
  const result = spawnSync(process.execPath, [path.join(__dirname, 'trace.cjs'), png, out], { encoding: 'utf8' })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stderr, /no pixel is fully opaque/)
  assert.equal(inspect(read(out)).paints.length, 1)
})

test('size report names the failure mode', () => {
  const { formatReport } = require('./lib/svg.cjs')
  const text = formatReport({ reference: { width: 768, islands: 3, holes: 1 }, minimum: 48, rows: [
    { width: 16, islands: 3, holes: 1, intact: true }, { width: 24, islands: 4, holes: 1, intact: false },
    { width: 32, islands: 2, holes: 0, intact: false }, { width: 48, islands: 3, holes: 1, intact: true }] })
  assert.match(text, /16 px .*likely by chance/)
  assert.match(text, /24 px .*thin parts break apart/)
  assert.match(text, /32 px .*gaps or counters close/)
})

test('kit: a small version gets its own minimum and serves the avatar when the symbol is fine-detailed', () => {
  const out = path.join(tmp, 'kit-small')
  // Nightjar's grooves need 40 px; Switchback stays intact at 16 px, so it plays the simplified version.
  run('kit.cjs', '--name', 'Nightjar', '--primary', example('nightjar.svg'), '--symbol', example('nightjar.svg'),
    '--small', example('switchback.svg'), '--out', out)
  const guide = read(path.join(out, 'brand-guidelines.html'))
  assert.match(guide, /Symbol: 40 px wide\. Below this, use the small symbol\./)
  assert.match(guide, /Small symbol: 16 px wide/)
  assert.doesNotMatch(guide, /Add --small/)
  assert.ok(fs.existsSync(path.join(out, 'svg/nightjar-small.svg')))
  const manifest = JSON.parse(read(path.join(out, 'manifest.json')))
  assert.match(manifest.files.find(f => f.path === 'social/avatar-800.png').use, /small symbol/)
})

test('compare: lays options out side by side', async () => {
  const out = path.join(tmp, 'compare.png')
  run('compare.cjs', out, example('switchback.svg'), example('sprout.svg'), example('nightjar.svg'))
  assert.equal((await sharp(out).metadata()).width, 340 * 3)
})

test('skill: frontmatter follows the Agent Skills spec', () => {
  const text = read(path.join(root, 'SKILL.md'))
  const [, front, body] = text.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  const field = key => (front.match(new RegExp(`^${key}: (.*)$`, 'm')) || [])[1]
  assert.match(field('name'), /^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  assert.ok(field('name').length <= 64)
  assert.ok(field('description').length > 0 && field('description').length <= 1024)
  assert.ok(!field('compatibility') || field('compatibility').length <= 500)
  assert.ok(body.split('\n').length < 500)
})

test('skill: relative links and icon paths resolve', () => {
  const docs = ['SKILL.md', 'README.md', ...['references', 'templates'].flatMap(dir =>
    fs.readdirSync(path.join(root, dir)).filter(f => f.endsWith('.md')).map(f => path.join(dir, f)))]
  for (const doc of docs) {
    for (const [, target] of read(path.join(root, doc)).matchAll(/\]\(([^)#\s]+)(?:#[^)]*)?\)/g)) {
      if (/^[a-z]+:/i.test(target)) continue
      assert.ok(fs.existsSync(path.join(root, path.dirname(doc), target)), `${doc} links to missing ${target}`)
    }
  }
  for (const [, icon] of read(path.join(root, 'agents/openai.yaml')).matchAll(/icon_\w+: "([^"]+)"/g)) {
    assert.ok(fs.existsSync(path.join(root, icon)), icon)
  }
})
