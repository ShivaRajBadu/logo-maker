# Logo Maker: AI Logo Design Skill for Claude Code and Codex

[![Check](https://github.com/ShivaRajBadu/logo-maker/actions/workflows/check.yml/badge.svg)](https://github.com/ShivaRajBadu/logo-maker/actions/workflows/check.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Website](https://img.shields.io/badge/website-logo--maker-4a6cf7.svg)](https://shivarajbadu.github.io/logo-maker/)

Logo Maker is a free, open-source agent skill for AI logo design. Design an original logo, compare ideas fairly, and leave with files that work in production. Logo Maker is especially good at finding a picture inside a name. The two o’s in **pool** become swimming goggles. A seedling grows inside the O in **SPROUT**. Then it builds the whole brand kit: SVG logo masters, favicons, app icons, social images and brand guidelines, each checked before it is written.

![Six original designs. Top row shows pool, Nightjar and SPROUT. Bottom row shows Maison Vale, Fold and Switchback.](examples/gallery.png)

[How it works](#how-it-works) · [Install](#install) · [Try it](#try-it) · [What it refuses to make](#what-it-refuses-to-make) · [Real test](#real-test-moth-radio) · [Production kit](#production-kit) · [Gallery](#gallery) · [Size tests](#size-tests) · [Tools](#tools) · [Development](#development) · [License](#license)

- **Start with a brief, a website, or an existing logo.** Give the exact name and the hardest place the logo has to work, from a book spine to a browser tab.
- **Compare different ideas.** Ask for custom lettering, a monogram, a symbol, or an illustrated mascot. Options appear side by side at equal visual weight, with a recommendation for your use case.
- **Take the design into production.** Get editable SVG masters, transparent PNGs, light and dark versions, favicons, app-store and Android icons, social images, and a brand guidelines page with measured minimum sizes.
- **No AI slop.** Every concept must pass tests against generic tropes, decorative effects and generation artifacts before you see it. See [what it refuses to make](#what-it-refuses-to-make).

## How it works

![A brief leads to concepts, then size and contrast tests, then export. A failed test sends the drawing back for refinement.](examples/workflow.svg)

You set the stopping point. Ask for **three concepts and a pause** to choose a direction yourself. Ask for **one finished logo** or **a full kit** to go straight through to the files. For a refresh, tell the agent which features people already recognize and what needs fixing.

Behind each step is a check rather than a judgment call:

| Step | What the agent does | What it checks |
| --- | --- | --- |
| Brief | Fills [the brief template](templates/brief.md) from your message, site or files | Exact spelling, hardest placement, constraints |
| Concepts | Draws vector lettering, or generates illustrated marks and traces them to SVG | Slop tests against tropes, effects and artifacts. Trace fidelity against the generated image |
| Compare | Lays options out at equal ink area, reversed and small | The same visual weight for every option |
| Proof | Renders exports, silhouettes and a size report | Which shapes and counters survive at each pixel size |
| Kit | Builds every deliverable from the approved masters | Dimensions, transparency, safe zones, contrast, checksums |

## Install

### Claude Code plugin (quickest)

Run these in Claude Code:

```text
/plugin marketplace add ShivaRajBadu/logo-maker
/plugin install logo-maker@logo-maker
```

The skill then appears as `/logo-maker:logo-maker`. The PNG, favicon and tracing helpers are optional. The first time one runs, it prints the one-line `npm install` it needs.

### Copy the skill folder

Download and unzip the repository, or clone it. Open a terminal in the folder containing [SKILL.md](SKILL.md). Run the block for your tool on macOS or Linux. Each block creates a new skill folder, stops if it already exists, and installs the helper packages.

#### Claude Code

```sh
mkdir -p "$HOME/.claude/skills" &&
mkdir "$HOME/.claude/skills/logo-maker" &&
cp -R SKILL.md references scripts templates assets "$HOME/.claude/skills/logo-maker/" &&
npm install --prefix "$HOME/.claude/skills/logo-maker/scripts"
```

Run `/skills` in Claude Code to check the installation. If Logo Maker is missing, run `/reload-skills`. Start a brief with `/logo-maker`.

#### Codex

```sh
mkdir -p "$HOME/.agents/skills" &&
mkdir "$HOME/.agents/skills/logo-maker" &&
cp -R SKILL.md agents references scripts templates assets "$HOME/.agents/skills/logo-maker/" &&
npm install --prefix "$HOME/.agents/skills/logo-maker/scripts"
```

Type `$logo-maker` in Codex. If the skill doesn’t appear, restart Codex.

### Requirements

| Part | Needs | Without it |
| --- | --- | --- |
| Skill instructions | Claude Code or Codex | — |
| Proof, compare, kit and trace helpers | Node.js 20.9 or later, plus `npm install` above | The agent does the same checks by hand with whatever renderer is available |
| Lettering outlines | macOS with Swift (`outline.swift`) | Use a vector editor to convert type to outlines |
| Illustrated concepts | An image generation tool in your agent | Vector-only work still runs |

### Manual or project installation

Copy the folder to one location below. Keep `SKILL.md` directly inside `logo-maker/`, alongside `references/`, `scripts/`, `templates/` and `assets/`. Include `agents/` for Codex. Then run `npm install --prefix <that folder>/scripts`.

| Tool | All local projects | One project, relative to its root |
| --- | --- | --- |
| [Claude Code](https://code.claude.com/docs/en/skills) | `~/.claude/skills/logo-maker/` | `.claude/skills/logo-maker/` |
| [Codex](https://developers.openai.com/codex/skills/) | `~/.agents/skills/logo-maker/` | `.agents/skills/logo-maker/` |

## Try it

**Explore a name in Claude Code**

```text
/logo-maker Design a wordmark for Fold, a neighborhood bookbindery.
Hide a folded page in one letter. Show three black-and-white options
at the same size. Recommend one for a narrow book spine, then pause.
```

**Refine the Fold design in the same conversation**

```text
Keep the lettering and spacing of my chosen design. Widen the gap
around the folded corner of the F. Show both versions at 120 pixels.
```

**Go from an idea to a full kit in Codex**

```text
$logo-maker Create a logo for Switchback, a bicycle courier. Make a
compact S symbol for app icons and a horizontal lockup with the name.
Build the production kit for switchback.example.
```

**Turn an existing raster logo into a vector**

```text
/logo-maker Here is our logo as a PNG. Rebuild it as a clean SVG in our
exact colors #1d3557 and #e76f51, then check it at favicon sizes.
```

## What it refuses to make

Ask a generator for “a modern logo for a swim club” and you get a wave in a gradient circle. That is AI slop: the first cliché for the industry, dressed in effects, which could belong to any company. Logo Maker rejects these before you see them.

![Three generic logos marked avoid, each above the specific design for the same brief: a wave in a gradient circle above the pool goggles, a gradient open book with a swoosh above Fold's turned page corner, and a leaf on a globe above SPROUT's seedling in the O.](examples/avoid.png)

Every concept has to pass five tests:

| Test | Fails when |
| --- | --- |
| Name swap | The design fits a competitor's name just as well |
| One sentence | The idea can only be described as “modern”, “dynamic” or “represents growth” |
| Effects off | Without gradients, glow, shadows or 3D, nothing memorable is left |
| No default tropes | The main idea is a brain-circuit, sparkle, lightbulb, rocket, globe, swoosh, leaf on a letter, shield with a check, or initials in a circle |
| No artifacts | Letters are misspelled or malformed, shapes melt or wobble, strokes vary at random, or detail turns to mush at 32 px |

[Pitfalls](references/pitfalls.md) has the full list: clichés by industry and what to use instead, surface effects, generation artifacts, before-and-after rewrites of real briefs, and prompt wording that keeps image models away from the defaults.

## Real test: Moth Radio

This is a real run of the skill with an image generator, start to finish. The brief ([examples/moth-radio/brief.md](examples/moth-radio/brief.md)) is for a fictional indie band whose sets open with a dial sweep through static. The hardest placements are one-color shirt prints and a 48 px streaming avatar.

![The same brief three ways at equal weight: the naive prompt's moth with a Wi-Fi symbol and stacked type, the guided prompt's traced butterfly-like moth with dial ticks, and the rebuilt moth whose forewings are a tuning dial.](examples/moth-radio/journey.png)

1. **Naive prompt.** “A modern, minimal, professional logo for an indie band called Moth Radio” returned slop: a stock moth with a Wi-Fi symbol and stacked stock type. It fails the name-swap and trope tests.
2. **Guided prompt.** Following [Image direction](references/image-direction.md) (construction, one flat color, margins, exclusions), the generator drew the requested idea: forewings with dial ticks and a needle body. Review still failed it. It read as a butterfly, and the size report showed details merging below 96 px. The generator had also ignored the request for a white background: it returned a transparent PNG with no fully opaque pixel, which `trace.cjs` now detects.
3. **Rebuilt master.** Using the generated image as reference, the symbol was rebuilt with geometry. The dial's scale ring forms swept forewings, the ticks are open notches, the needle is the body, and the antennae are feathered. It stays intact from 64 px. A simplified small version stays intact from 24 px and drives the favicon and avatar. The lockup uses Futura Bold outlined with `outline.swift`.

![Moth Radio lockup above the white-ink symbol, an avatar built from the small symbol at 150 and 48 px, the 32 px favicon, and the iOS icon.](examples/moth-radio/kit.png)

The run also fixed five problems in the skill itself:
- The tracer now judges solid pixels against the image's own maximum opacity.
- The size report now says whether parts merged or broke apart.
- The kit no longer reports the small version's minimum as the symbol's.
- The kit now exports the small symbol.
- The kit builds avatars from the small symbol when the full one needs more than 32 px.

Masters: [symbol](examples/moth-radio/symbol.svg), [small](examples/moth-radio/small.svg), [lockup](examples/moth-radio/lockup.svg).

## Production kit

One command turns approved SVG masters into a complete, checked package. This is the real output for the Switchback lockup and symbol in `examples/`:

![Switchback lockup above a favicon, Apple touch icon, maskable icon in a circle, iOS icon in a rounded square, Android adaptive icon and a circular avatar.](examples/kit-preview.png)

```sh
node scripts/kit.cjs --name "Switchback" --primary examples/switchback-lockup.svg \
  --symbol examples/switchback.svg --url https://switchback.example --out switchback-kit
```

| Folder | Contents |
| --- | --- |
| `svg/` | Full-color, black and white masters for the primary logo and the symbol |
| `png/` | Transparent PNGs at common sizes, plus one-ink versions |
| `web/` | `favicon.ico` (16/32/48), `icon.svg` that turns white in dark browser themes when needed, `apple-touch-icon.png`, manifest icons in `any` and `maskable` versions, `site.webmanifest` and `head.html` |
| `app/` | iOS App Store 1024, Google Play 512, Android adaptive foreground, background and themed layers |
| `social/` | Circular-safe avatar and a 1200×630 `og:image` |
| `brand-guidelines.html` | Versions, clear space, measured minimum sizes, colors with contrast ratios, misuse and a file index |
| `manifest.json` | Every file with its purpose and SHA-256 checksum |

Sizes and safe zones follow published platform specs, listed with sources in [Deliverable specs](references/deliverable-specs.md). Before writing anything, the kit checks each PNG's size and transparency, keeps maskable art inside the 80% safe circle, and flags colors under 3:1 contrast and symbols that merge at favicon sizes.

<img src="examples/kit-guidelines.png" alt="Generated brand guidelines page for Switchback showing logo versions, a clear-space diagram, minimum sizes and the color swatch." width="600">

## Gallery

Six fictional briefs, each with a downloadable SVG. Open a name to inspect the artwork.

| Brand | Brief | Design decision |
| --- | --- | --- |
| [pool](examples/pool.svg) | Swim club | A short bridge connects two tilted o’s into a pair of goggles. |
| [Nightjar](examples/nightjar.svg) | Listening bar | The wing feathers follow the grooves of a vinyl record. |
| [SPROUT](examples/sprout.svg) | Community seed library | A seed and two leaves fit inside the O without changing its outline. |
| [Maison Vale](examples/maison-vale.svg) | Bespoke tailor | The V passes behind one stem of the M and over the other like thread. |
| [Fold](examples/fold.svg) | Bookbindery | A triangular piece of the F turns down like a page corner. |
| [Switchback](examples/switchback.svg) | Cycle courier | Two hairpin turns and opposing arrowheads draw an S. The [lockup](examples/switchback-lockup.svg) pairs it with the name. |

### SPROUT · From lettering to packaging

The seed library needs a single stamp for many varieties. The first drawing establishes the plain word. The second grows leaves from the T, but the letter starts to look like a Y. The third keeps every letter’s outer shape intact.

![Three SPROUT studies comparing plain lettering, a leaf-shaped T and a seedling in the O.](examples/sprout-studies.png)

**The third design wins.** The open space in the O lets the paper show through. Each packet can change color and carry a different crop illustration while the stamp stays the same.

![SPROUT on coral radish, deep green basil and yellow calendula seed packets.](examples/sprout-packets.png)

### Nightjar · One bird at two scales

The bar needs a symbol for both a record sleeve and the label at its center. The bird’s star-shaped eye suggests a late night. The long strokes of the wing curl around a spindle, turning the bird into a record.

![Nightjar artwork on a peach record sleeve and the smaller center label of a vinyl record.](examples/nightjar-sleeve.png)

The label keeps the same drawing. A favicon needs another pass because the narrow grooves start to merge. The packaging and sleeve are digital studies. Physical printing remains untested.

## Size tests

Options are compared at equal ink area, so a dense monogram doesn't look heavier than an open wordmark just because of its size. The bottom row shows each design at real pixel size.

![Switchback, Nightjar, Maison Vale and SPROUT at equal visual weight on white, reversed in white on near-black, and at 32 pixels tall.](examples/compare.png)

The proof helper's size report counts the separate shapes and enclosed holes at each width and compares them with a large render. When a counter closes or two strokes merge, the count changes. Open the [size comparison](examples/icon-sizes.png) at 100% to see the same effect by eye.

![Switchback, Nightjar and Maison Vale at 64, 48, 32, 24 and 16 pixels wide.](examples/icon-sizes.png)

| Mark | Size report | Recommended use |
| --- | --- | --- |
| Switchback | Every shape intact down to 16 px. | Use the full symbol for a favicon. |
| Nightjar | Grooves merge at 32 px and below. Intact from 40 px. | Use the detailed bird at 40 px or larger. Simplify the wing for favicons. |
| Maison Vale | The gaps at the crossings close at 32 px and below. Intact from 40 px. | Keep the fine monogram at 40 px or larger. |
| Switchback lockup | The counter of the a pinches at some widths below 220 px. | Use the lockup at 220 px wide or larger. Use the symbol below that. |

Background matters too. In the [SPROUT proof sheet](examples/sprout-proof.png), the original green loses contrast on charcoal. The white silhouette keeps the seedling legible. Compare the [two wordmarks in color](examples/wordmarks.png) to see how the surrounding field changes the design.

## Tools

The instructions work without the helpers. The helpers make the checks repeatable. Every helper refuses to overwrite earlier output.

| Resource | What it does |
| --- | --- |
| [SKILL.md](SKILL.md) | The workflow, the production-ready checklist and the helper commands |
| [Creative direction](references/creative-direction.md) | Find an idea in the name, choose a mark type, and compare designs |
| [Pitfalls](references/pitfalls.md) | Generic and AI-slop patterns to reject, with before-and-after examples |
| [Image direction](references/image-direction.md) | Prompt structure for generated marks, transparency without checkerboards, and tracing |
| [Production guide](references/production.md) | Build vector masters, run every helper, and decide what passes |
| [Deliverable specs](references/deliverable-specs.md) | Favicon, PWA, iOS, Android, social and print requirements, with sources |
| [Templates](templates/) | Brief, concept presentation, handoff message and the brand guidelines page |
| [outline.swift](scripts/outline.swift) | Convert shaped lettering to SVG paths on macOS with CoreText |
| [trace.cjs](scripts/trace.cjs) | Convert a flat PNG, JPEG or WebP into a flat-color SVG and score its fidelity |
| [compare.cjs](scripts/compare.cjs) | Lay out 2–6 options at equal ink area on light, reversed and small |
| [proof.cjs](scripts/proof.cjs) | Render PNGs, a light and dark proof sheet, and the size report |
| [kit.cjs](scripts/kit.cjs) | Build and verify the production kit and brand guidelines |

### Reproduce the SPROUT proof

From the repository root:

```sh
npm install --prefix scripts
node scripts/proof.cjs examples/sprout.svg sprout-check 1280 120
```

The command writes `sprout-1280.png`, `sprout-120.png` and `proof.png` inside `sprout-check/` and prints the size report. Inspect the smallest export before choosing a minimum size.

## Development

```text
SKILL.md              Skill entry point (name, description, workflow)
.claude-plugin/       Claude Code plugin and marketplace manifests
agents/openai.yaml    Codex display name, icon and default prompt
assets/               The skill's own icon
docs/                 Project website (GitHub Pages)
references/           Guides loaded on demand
templates/            Brief, concepts and handoff templates, plus the guidelines page
scripts/              Node helpers, shared lib/, tests and outline.swift
examples/             Gallery artwork and README images
```

`npm test --prefix scripts` runs every example through the helpers, builds and verifies a kit, traces a compressed test image, and checks the skill's frontmatter against the [Agent Skills specification](https://agentskills.io/specification) and every relative link. CI runs the same suite on each push.

Tracing uses [Potrace](https://www.npmjs.com/package/potrace), which is licensed under GPL-2.0. It is installed as a separate npm dependency and not bundled in this repository. The Switchback lockup's lettering is Avenir Next Heavy converted to outlines for this fictional example, and the Moth Radio lockup uses Futura Bold. Check the license of any typeface before using it in a real logo.

## License

[MIT](LICENSE) © Shiva Raj Badu. You may use, modify and redistribute the skill, including commercially. Logos you create with it are yours. The example brands in `examples/` are fictional and are provided for demonstration.
