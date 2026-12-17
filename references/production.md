# Production

Use this guide for editable paths, exact typography, size testing and logo packages. Choose the tools that suit the source. Both helpers run locally and are optional.

## Construct the master

Start from original geometry or a supplied source the user wants edited. Keep the mark, word and optional descriptor independently editable. Align the stroke endings and curves intentionally. Put nodes at changes of direction, use tangent handles on smooth joins, and inspect contours for kinks, doubled lines and coincident edges. Use true holes for cutouts with compound paths and appropriate winding or an even-odd fill. White paint fails on a dark surface.

Keep an editable working version and, where useful, a portable outlined copy. Set a tight, unclipped SVG viewBox with a little breathing room. Ensure the numeric width and height match its ratio. Add a meaningful title with XML-escaped text. Keep references self-contained. Audit the source for embedded bitmaps, scripts, remote links and unresolved fonts. A PNG inside SVG or PDF remains a bitmap.

For a raster reconstruction, inspect the largest available source. Establish the baseline, proportions, stems, radii and negative spaces. Redraw the major contours, compare overlays at the same size and check the reduced version. Preserve deliberate asymmetries. Disclose approximate lettering or missing detail. Keep the original intact.

## Locate the installed skill

Set `SKILL` to the folder containing `SKILL.md` in the shell where you run the examples. For a personal installation, use `SKILL="$HOME/.claude/skills/logo-maker"` in Claude Code or `SKILL="$HOME/.agents/skills/logo-maker"` in Codex. For a project installation, replace `$HOME` with the project root.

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

## Export and inspect

[proof.cjs](../scripts/proof.cjs) renders a flat, self-contained SVG into PNGs at requested widths. It also produces a diagnostic sheet with the original colors, black and white alpha silhouettes, and a row at actual pixel sizes on light and dark grounds. Use Node with `sharp` and `sax` available to the script. Set `SKILL` to the directory containing `SKILL.md`.

```sh
node "$SKILL/scripts/proof.cjs" work/primary.svg work/primary-v1 1200 320 144
```

For a square icon, use `node "$SKILL/scripts/proof.cjs" work/mark.svg work/mark-v1 512 64 32 16`. If your Codex runtime supplies both modules, run its Node executable with `NODE_PATH` pointing to its `node_modules` directory. If these tools are absent or the master needs more advanced features, use an available SVG renderer and do the same checks manually.

- Supply one SVG and a **new** output folder under an existing parent. Widths default to 1024. Use up to twelve positive integer widths producing 1–4096 pixels per side. Filenames are `<stem>-<width>.png` and `proof.png`. A square export needs a square source. Check actual dimensions.
- Use a positive viewBox with a width-to-height ratio from 1:4 to 30:1. Keep the source under 2 MiB. Use paths, groups and basic shapes with inline presentation attributes, solid hex colors, black, white or none. Outline text. Avoid CSS, nested SVGs, references, filters, masks, embedded images and gradients in this helper. Preserve an advanced original if you prepare a simplified proof.
- Open the sheet at 100% and the smallest requested exports. The size row prioritizes requested widths up to 192 px for wide logos or 64 px for compact marks, as space permits. The silhouettes reveal details that disappear when colors merge. They preserve opacity and do not constitute finished single-ink artwork. If the primary ink disappears on dark, build and check a separate reverse version. Alpha channels alone do not imply a transparent background. Check margins, counters and intended solid areas.

## Decide what passes

| Use | Inspect at realistic scale | Corrective move |
| --- | --- | --- |
| Header or signature | Header height, long name, adjacent navigation and real background | Rebalance the horizontal lockup or remove optional copy |
| Favicon or avatar | 16, 24 and 32 px for icons, plus the platform's circle or rounded crop | Reduce to one distinctive feature, widen small gaps and center optically |
| Label or packaging | Actual label width and available inks | Reduce fine strokes and preserve open counters |
| Embroidery, foil, engraving or vinyl | Solid shapes, independent islands, smallest gaps, vendor limits | Simplify joins and obtain physical proof before claiming feasibility |
| Multilingual identity | Correct reading, matching visual weight and prominence across scripts | Shape each line in an appropriate face and rebalance by eye |

Record the smallest size actually observed to work for each relevant version. For print, use the vendor's specifications and profile when supplied. Do not invent universally safe stroke widths, CMYK or spot matches. If a hard requirement fails, correct the master, regenerate affected assets and inspect again.

## Handoff

Choose only what the brief warrants. Use clear names such as `brand-primary.svg`, `brand-reverse.svg` and `brand-symbol-32.png`. Keep tests, rough concepts and proof sheets separate from final production art.

- **Single logo.** Provide the best requested master, a viewable preview and intended background. When useful, include a transparent PNG and the native vector if one exists.
- **Options.** Provide a labeled visual comparison and individual files for any requested routes. Identify the recommendation and one practical tradeoff. Keep version labels consistent during edits.
- **Logo kit.** Include relevant horizontal, stacked, symbol, small-size, one-ink and reverse versions. Reuse the same geometry apart from documented optical corrections. Export to the sizes and formats the user needs. Provide a short guide with intended placement, color values and roles, type, clear space based on a measurable feature, minimum observed size and misuses specific to the design.
- **Delivery.** Open the final files, check that the ZIP contains what was promised when packaging, and name any format or production constraint still outstanding. Distinguish an editable path master from editable live type, a proposal from an approved identity and a screen proof from a physical proof.
