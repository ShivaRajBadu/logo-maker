# Logo Maker for Claude Code and Codex

Design an original logo, compare ideas, and see what survives at small sizes. Logo Maker is especially good at finding a picture inside a name. The two o’s in **pool** become swimming goggles. A seedling grows inside the O in **SPROUT**.

![Six original designs. Top row shows pool, Nightjar and SPROUT. Bottom row shows Maison Vale, Fold and Switchback.](examples/gallery.png)

[How it works](#how-it-works) · [Install](#install) · [Try it](#try-it) · [Gallery](#gallery) · [Size tests](#size-tests) · [Tools](#tools)

- **Start with a brief, a website, or an existing logo.** Give the exact name and the hardest place the logo has to work, from a book spine to a browser tab.
- **Compare different ideas.** Ask for custom lettering, a monogram, a symbol, or an illustrated mascot. See the options at the same scale and get a recommendation for your use case.
- **Take the design into production.** Request editable SVG paths, transparent PNGs, light and dark versions, an icon, or a short guide to spacing, color, and minimum size.

## How it works

![A brief leads to concepts, then size and contrast tests, then export. A failed test sends the drawing back for refinement.](examples/workflow.svg)

You set the stopping point. Ask for **three concepts and a pause** to choose a direction yourself. Ask for **one finished logo** to go straight through to the files. For a refresh, tell the agent which features people already recognize and what needs fixing.

## Install

Download and unzip the repository, or clone it. Open a terminal in the folder containing [SKILL.md](SKILL.md). Run the block for your tool on macOS or Linux. Each block creates a new skill folder and stops if it already exists.

### Claude Code

```sh
mkdir -p "$HOME/.claude/skills" &&
mkdir "$HOME/.claude/skills/logo-maker" &&
cp -R SKILL.md references scripts "$HOME/.claude/skills/logo-maker/"
```

Run `/skills` in Claude Code to check the installation. If Logo Maker is missing, run `/reload-skills`. Start a brief with `/logo-maker`.

### Codex

```sh
mkdir -p "$HOME/.agents/skills" &&
mkdir "$HOME/.agents/skills/logo-maker" &&
cp -R SKILL.md agents references scripts "$HOME/.agents/skills/logo-maker/"
```

Type `$logo-maker` in Codex. If the skill doesn’t appear, restart Codex.

### Manual or project installation

Copy the skill folder to one location below. Keep `SKILL.md` directly inside `logo-maker/`, alongside `references/` and `scripts/`. Include `agents/` for Codex.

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

**Create a complete mark in Codex**

```text
$logo-maker Create a one-ink logo for SPROUT, a community seed library.
Use the space inside the O to draw a seedling. Give me an outlined
SVG, a transparent PNG, and a preview at 120 pixels wide.
```

## Gallery

Six fictional briefs, each with a downloadable SVG. Open a name to inspect the artwork.

| Brand | Brief | Design decision |
| --- | --- | --- |
| [pool](examples/pool.svg) | Swim club | A short bridge connects two tilted o’s into a pair of goggles. |
| [Nightjar](examples/nightjar.svg) | Listening bar | The wing feathers follow the grooves of a vinyl record. |
| [SPROUT](examples/sprout.svg) | Community seed library | A seed and two leaves fit inside the O without changing its outline. |
| [Maison Vale](examples/maison-vale.svg) | Bespoke tailor | The V passes behind one stem of the M and over the other like thread. |
| [Fold](examples/fold.svg) | Bookbindery | A triangular piece of the F turns down like a page corner. |
| [Switchback](examples/switchback.svg) | Cycle courier | Two hairpin turns and opposing arrowheads draw an S. |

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

Open the [size comparison](examples/icon-sizes.png) at 100% to inspect each mark at its labeled pixel width.

![Switchback, Nightjar and Maison Vale at 64, 48, 32, 24 and 16 pixels wide.](examples/icon-sizes.png)

| Mark | What the preview reveals | Recommended use |
| --- | --- | --- |
| Switchback | The S and both turns remain visible at 16 px. | Use the full symbol for a favicon. |
| Nightjar | At 24 px and below, the grooves begin to blur. | Use the detailed bird at 32 px or larger. Simplify the wing for smaller icons. |
| Maison Vale | The narrow gaps at the crossings close before the outer shape disappears. | Keep the fine monogram at 48 px or larger. |

Background matters too. In the [SPROUT proof sheet](examples/sprout-proof.png), the original green loses contrast on charcoal. The white silhouette keeps the seedling legible. Compare the [two wordmarks in color](examples/wordmarks.png) to see how the surrounding field changes the design.

## Tools

The instructions work independently of the optional helpers. Illustrated concepts require an available image generation tool. For editable lettering, ask for an outlined SVG. Each glyph becomes a path that opens without the original font.

| Resource | What it does |
| --- | --- |
| [Creative direction](references/creative-direction.md) | Find an idea in the name, choose a mark type, and compare designs. |
| [Image direction](references/image-direction.md) | Brief an illustration, preserve details during revisions, and plan mockups. |
| [Production guide](references/production.md) | Prepare vector artwork, check transparency, and package variants. |
| [outline.swift](scripts/outline.swift) | Convert shaped lettering to SVG paths on macOS with Swift and CoreText. |
| [proof.cjs](scripts/proof.cjs) | Render flat SVGs at requested widths and build a light and dark proof sheet with Node.js, `sharp`, and `sax`. |

### Reproduce the SPROUT proof

Use Node.js with `sharp` and `sax` available to the script. From the repository root, choose a new output directory and run the following command.

```sh
node scripts/proof.cjs examples/sprout.svg sprout-check 1280 120
```

The command writes `sprout-1280.png`, `sprout-120.png`, and `proof.png` inside `sprout-check/`. It refuses to overwrite an existing directory. The proof shows how the artwork renders. Inspect the smallest export before choosing a minimum size.
