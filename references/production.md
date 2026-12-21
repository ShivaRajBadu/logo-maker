# Production

Use this guide for editable paths, exact typography, size testing and logo packages. The helpers run locally and are optional. Each one refuses to overwrite earlier output, so give every run a new file or folder name.

| Step | Helper | Produces |
| --- | --- | --- |
| Set lettering in a real font | `outline.swift` (macOS) | SVG paths for each shaped glyph |
| Turn an approved raster into vector | `trace.cjs` | Flat-color SVG with a fidelity score |
| Compare options fairly | `compare.cjs` | One sheet at equal visual weight, reversed and small |
| Check a master | `proof.cjs` | PNG exports, proof sheet and size report |
| Package the approved logo | `kit.cjs` | Complete verified kit with brand guidelines |

## Set up

Set `SKILL` to the folder containing `SKILL.md` in the shell where you run the examples. For a personal installation, use `SKILL="$HOME/.claude/skills/logo-maker"` in Claude Code or `SKILL="$HOME/.agents/skills/logo-maker"` in Codex. For a project installation, replace `$HOME` with the project root.

The Node helpers need Node.js 20.9 or later and the packages listed in `scripts/package.json`. If a helper reports missing packages, it prints the one-time command, `npm install --prefix "$SKILL/scripts"`. Ask before installing packages when the environment or the user's rules call for it. If your Codex runtime supplies the modules, run its Node executable with `NODE_PATH` pointing to its `node_modules` directory. Without the helpers, use an available SVG renderer and make the same checks by hand.

## Construct the master

Start from original geometry or a supplied source the user wants edited. Keep the mark, word and optional descriptor independently editable. Align the stroke endings and curves intentionally. Put nodes at changes of direction, use tangent handles on smooth joins, and inspect contours for kinks, doubled lines and coincident edges. Use true holes for cutouts with compound paths and appropriate winding or an even-odd fill. White paint fails on a dark surface.

Keep an editable working version and, where useful, a portable outlined copy. Set a tight, unclipped SVG viewBox with a little breathing room. Ensure the numeric width and height match its ratio. Add a meaningful title with XML-escaped text. Keep references self-contained. Audit the source for embedded bitmaps, scripts, remote links and unresolved fonts. A PNG inside SVG or PDF remains a bitmap.

The helpers accept paths, groups and basic shapes with inline presentation attributes, solid hex colors, black, white or none, a positive viewBox with a ratio from 1:4 to 30:1, and files under 2 MiB. Outline text. Avoid CSS, nested SVGs, references, filters, masks, embedded images and gradients. Preserve an advanced original if you prepare a simplified copy for checking.

For a raster reconstruction, inspect the largest available source. Establish the baseline, proportions, stems, radii and negative spaces. Trace with `trace.cjs` or redraw the major contours, then compare overlays at the same size and check the reduced version. Preserve deliberate asymmetries. Disclose approximate lettering or missing detail. Keep the original intact.

## Shape lettering

On macOS with Swift and CoreText, [outline.swift](../scripts/outline.swift) turns a single line of text into a padded SVG with paths for the shaped glyphs. Run in the project workspace. Use a fresh filename and pass the font and name as separate literal arguments. For arbitrary user input, use an argument array with shell evaluation disabled.

```sh
mkdir -p work
(set -C
 swift -module-cache-path work/swift-cache "$SKILL/scripts/outline.swift" \
   'AvenirNext-Bold' 'Example' > work/letters-v1.svg)
```

Use the installed font's exact PostScript name. If available, `fc-list -f '%{postscriptname}\n'` helps locate names. The first Swift run may take longer. On an error, discard the empty redirect output. The helper rejects missing fonts, substitutions and missing visible outlines. For mixed scripts with separate faces, use a layout engine with the intended fonts and reading order. Elsewhere, use a vector editor with text shaping and convert a copy to outlines.

These paths are starting material. Identify a meaningful place to customize. Preserve the original text separately. One glyph may represent a ligature, and a mark can belong to an adjacent base glyph. Do not space or reorder those paths independently. Verify diacritics, connected scripts, right-to-left order and punctuation visually. Record the face and weight used and any font rights still to confirm. Avoid distributing font binaries with the logo.

## Trace a raster

[trace.cjs](../scripts/trace.cjs) converts a flat PNG, JPEG or WebP into an SVG with one path per color.

```sh
node "$SKILL/scripts/trace.cjs" work/concept.png work/mark-v1.svg --palette "#1d3557,#e76f51"
```

It removes real transparency or the dominant border color, ignores anti-aliased edge pixels when it detects colors, stacks the color layers so no seams appear between them, crops to the artwork and reports how many pixels match the source. Use `--colors N` or `--palette` when detection picks the wrong count. `--detail` sets the smallest speck to keep, in source pixels. The result is only as good as the drawing. Inspect it with `proof.cjs` and clean up curves before approval. Tracing uses Potrace, which is GPL-2.0 licensed, as a separate npm dependency.

## Compare options

[compare.cjs](../scripts/compare.cjs) puts two to six SVG options side by side. Each option is scaled so its ink covers the same area, which keeps a dense monogram from looking heavier than an open wordmark only because of its size. The sheet shows the options on light, reversed in one ink on dark, and at a small real pixel size.

```sh
node "$SKILL/scripts/compare.cjs" work/compare-v1.png work/a.svg work/b.svg work/c.svg --labels "A · Fold,B · Thread,C · Patch"
```

## Export and inspect

[proof.cjs](../scripts/proof.cjs) renders a flat, self-contained SVG into PNGs at requested widths. It also builds a diagnostic sheet with the original colors, black and white alpha silhouettes, and a row at actual pixel sizes on light and dark grounds. It prints a **size report**. At each small width it counts the separate ink shapes and enclosed holes and compares them with a large render, so a closed counter or merged stroke shows up as a number.

```sh
node "$SKILL/scripts/proof.cjs" work/primary.svg work/primary-v1 1200 320 144
node "$SKILL/scripts/proof.cjs" work/mark.svg work/mark-v1 512 64 32 16
```

- Supply one SVG and a **new** output folder. Widths default to 1024. Use up to twelve positive integer widths producing 1–4096 pixels per side. Filenames are `<stem>-<width>.png` and `proof.png`.
- Open the sheet at 100% and the smallest requested exports. The silhouettes reveal details that disappear when colors merge. They preserve opacity and are not finished single-ink artwork. If the primary ink disappears on dark, build and check a separate reverse version.
- The size report is evidence, not a verdict. Each row names the failure. **Gaps or counters close** means shapes merged, so widen the gaps or open the counters. **Thin parts break apart** means a stroke went under a pixel and split a shape, so thicken it or attach it to a larger mass. A count that matches below the minimum is usually two errors cancelling out. Open notches that fill in don't change the counts, so check those by eye. An intact count can still look cramped, and a merged count may be acceptable if the lost detail is decorative. Record the smallest size that actually works.

## Decide what passes

| Use | Inspect at realistic scale | Corrective move |
| --- | --- | --- |
| Header or signature | Header height, long name, adjacent navigation and real background | Rebalance the horizontal lockup or remove optional copy |
| Favicon or avatar | 16, 24 and 32 px for icons, plus the platform's circle or rounded crop | Reduce to one distinctive feature, widen small gaps and center optically |
| Label or packaging | Actual label width and available inks | Reduce fine strokes and preserve open counters |
| Embroidery, foil, engraving or vinyl | Solid shapes, independent islands, smallest gaps, vendor limits | Simplify joins and obtain physical proof before claiming feasibility |
| Multilingual identity | Correct reading, matching visual weight and prominence across scripts | Shape each line in an appropriate face and rebalance by eye |

Record the smallest size actually observed to work for each relevant version. For print, use the vendor's specifications and profile when supplied. Do not invent universally safe stroke widths, CMYK or spot matches. If a hard requirement fails, correct the master, regenerate affected assets and inspect again.

## Build the kit

When the user wants production files, run [kit.cjs](../scripts/kit.cjs) on the approved masters. Supply a compact `--symbol` for icons. Without one, a near-square primary logo is used, and a wide wordmark produces no icons. Add `--small` with a simplified symbol when the symbol needs more than 32 px. The small version drives `favicon.ico` and, because feeds show avatars at 32–48 px, the avatar too. The guidelines list its minimum separately from the symbol's.

```sh
node "$SKILL/scripts/kit.cjs" --name "Switchback" --primary work/primary.svg \
  --symbol work/symbol.svg --url https://switchback.example --out work/switchback-kit
```

The kit contains color, black and white SVGs; transparent PNGs; `favicon.ico`, an `icon.svg` that turns white in dark browser themes when needed, the Apple touch icon, manifest icons in `any` and `maskable` versions, `site.webmanifest` and `head.html`; iOS, Google Play and Android adaptive icons; an avatar and an `og:image`; `brand-guidelines.html`; and `manifest.json` with checksums. Sizes and safe zones follow [Deliverable specs](deliverable-specs.md). Before writing, it checks every PNG's dimensions and transparency and that maskable art stays inside the safe circle. It reports contrast below 3:1 and symbols that merge at favicon sizes in the terminal and in the guidelines' open items.

Open `brand-guidelines.html` and the smallest icons before handing off. The guidelines use a default clear space of 25% of the logo's height. Change it with `--clear-space` when the design has a better unit, such as the height of the symbol.

## Handoff

Choose only what the brief warrants. Keep tests, rough concepts and proof sheets separate from final production art. Use [the handoff template](../templates/handoff.md) for the final message.

- **Single logo.** Provide the best requested master, a viewable preview and the intended background. When useful, include a transparent PNG and the native vector.
- **Options.** Provide a labeled comparison from `compare.cjs` and individual files for each route. Present them with [the concepts template](../templates/concepts.md). Keep version labels consistent during edits.
- **Logo kit.** Run `kit.cjs`. Add horizontal, stacked or other lockups the brief needs as separate masters. Reuse the same geometry apart from documented optical corrections.
- **Delivery.** Open the final files, check that any ZIP contains what was promised, and name any format or production constraint still outstanding. Distinguish an editable path master from editable live type, a proposal from an approved identity and a screen proof from a physical proof.
