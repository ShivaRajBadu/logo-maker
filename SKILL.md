---
name: logo-maker
description: Create, refine or redesign original logos and production-ready logo systems. Use for custom wordmarks with hidden imagery, monograms, symbols, mascot logos, fair concept comparisons, raster-to-vector tracing of generated or supplied logos, and production kits with SVG masters, transparent PNGs, favicons, app and social icons and brand guidelines. Also use for focused logo critique or vector reconstruction. Skip routine placement of an existing logo.
compatibility: Optional local helpers need Node.js 20.9+ with packages from scripts/package.json; outline.swift needs macOS. Illustrated concepts need a host image generation tool.
license: MIT
---

# Logo Maker

Turn a name and a business idea into a mark someone can recognize and use. The signature approach is a readable word with a second meaning built into the lettering. Let the brief decide when a different kind of mark is stronger. Finish with files that hold up in real use, not just a picture that looks good once.

## Start with the assignment

- **Make a logo.** Create and show actual artwork. Unless the user asks for a discussion first, work through to a usable file in the same turn. A prompt alone is appropriate for a prompt request.
- **Explore.** When the user wants options, render the requested number of meaningfully different designs. Three is a useful default for an open comparison. Recommend one for a concrete use. Respect a request to stop for selection.
- **Produce.** When the user wants production files, take the approved master through the checks below and build the kit.
- **Edit or rebuild.** Inspect the original. List the features that must survive and isolate what may change. For faithful reconstruction, preserve quirks, spacing, colors and proportions. Keep any proposed improvements separate.
- **Critique.** Inspect the supplied mark in its actual use. Identify the most consequential visible issue, its impact and a specific fix. Stay within the requested review scope.

## Build the brief from evidence

Use the supplied name, links, files, repository or brand book first. When given a site, inspect the visible product, headline, audience, current logo, type, colors and the space the new mark will occupy. When given a visual reference, identify which decisions to learn from, such as a shared stroke or a tiny pictogram, and which belong to that specific brand. Treat a style reference and an edit target as distinct inputs. If a source is unavailable, say what is missing and use the rest.

Capture the fields in [the brief template](templates/brief.md): the **exact inscription**, what the business offers, who chooses it, one distinguishing fact, where the logo must work hardest and any nonnegotiable constraints. Separate existing brand rules from proposed changes. If an essential name or a conflict between instructions blocks the design, ask one focused question. Otherwise state material assumptions briefly and proceed. A symbol-only request can work without a name.

For a full identity, connect positioning, audience and competitor cues to decisions about shape, type and color. For example, if a repair shop wins customers through van signage, test a bold silhouette and clear lettering at a distance. Describe only competitors actually reviewed. Keep the work local unless the user requests another destination.

## Design and render

1. **Find the idea.** Find a shape or gesture specific to this name or offering. For a conceptual wordmark, map it onto an existing stroke, opening or letter pair. For other directions, start with the most distinctive silhouette. See [Creative direction](references/creative-direction.md) for the lettering method, examples, other mark types and comparisons.
2. **Explore structures.** Sketch enough different structures to find a strong one. Prefer the idea whose defining feature survives at the smallest required size. A change of color, type weight or presentation is a variation of the same idea. Honor an explicit direction or count. Discard any concept that fails the slop tests below, before anyone sees it.
3. **Choose the medium.**
   - **Vector first** for wordmarks, monograms and geometric symbols. Construct editable SVG paths. Set real type with `outline.swift`, then customize the paths.
   - **Generate** illustrated marks, mascots, raster explorations and mockups with the available image tool, following [Image direction](references/image-direction.md). Treat a generated image as a concept. Once approved, trace organic marks with `trace.cjs` and clean them up. Rebuild geometric marks with real geometry, using the image as reference. Rebuilt shapes hold up at much smaller sizes.
4. **Compare fairly.** For options, run `compare.cjs` so each design appears at equal visual weight, reversed in one ink and at a small real size. Present the sheet with [the concepts template](templates/concepts.md).
5. **Inspect and fix.** Run `proof.cjs` and open the sheet at 100%. Compare the text character by character, including marks, case and punctuation. Read the size report and look at the smallest size the brief needs. If the hidden image needs a caption to recover the name, simplify it. Fix and rerender before delivery.

## Never ship AI slop

A slop logo could belong to any company: the industry's first cliché, dressed in effects, with generation artifacts nobody checked. Read [Pitfalls](references/pitfalls.md) for the trope table, artifacts and before-and-after examples. Every concept must pass these tests:

- **Name swap.** With a competitor's name and industry, it would no longer fit.
- **One sentence.** The idea can be stated as a specific shape doing a specific job, not as “modern”, “dynamic” or “represents growth”.
- **Effects off.** It is still memorable with no gradient, glow, shadow, texture or 3D.
- **No default tropes.** No brain-circuit, sparkle, lightbulb, rocket, globe, swoosh, leaf-on-a-letter, shield-and-check or initials-in-a-circle as the main idea, unless the brief requires a convention and the execution makes it specific.
- **No artifacts.** No misspelled or near-letters, melted shapes, wobbling symmetry, uneven stroke weights, stray specks, painted checkerboards or detail that turns to mush at 32 px.

## Production-ready means

Check each item before calling a logo production-ready. Report any that do not apply or could not be verified.

- [ ] The concept passes every slop test above, and no generation artifact survives in the master.
- [ ] The master is an SVG of outlined paths and flat colors that passes `proof.cjs`. It has no live text, embedded bitmaps, filters or external references.
- [ ] Spelling, case, accents and punctuation match the brief exactly.
- [ ] The defining feature survives at the hardest placement. The size report and a visual check agree on a minimum size, and it is recorded.
- [ ] Full-color, white-reverse and one-ink black versions each work on their intended field. Colors that fall below 3:1 contrast have an alternative version.
- [ ] Favicons and app icons come from a compact symbol. If the symbol needs more than 32 px, a simplified small version exists for favicons and avatars.
- [ ] `kit.cjs` built and verified the package. `brand-guidelines.html` and the smallest icons were opened after export.
- [ ] Open items are named: fonts, print processes, trademark search, anything raster-only.

## Helpers

All helpers are optional and local. Set `SKILL` to this folder. Each run needs a new output path. See [Production](references/production.md) for options and setup.

| Task | Command |
| --- | --- |
| Shape lettering (macOS) | `swift "$SKILL/scripts/outline.swift" 'PostScriptName' 'Name' > work/letters.svg` |
| Raster to vector | `node "$SKILL/scripts/trace.cjs" in.png work/mark.svg [--palette "#hex,#hex"]` |
| Compare options | `node "$SKILL/scripts/compare.cjs" work/compare.png a.svg b.svg c.svg --labels "A,B,C"` |
| Proof and size report | `node "$SKILL/scripts/proof.cjs" work/mark.svg work/mark-proof 512 64 32 16` |
| Production kit | `node "$SKILL/scripts/kit.cjs" --name "Brand" --primary p.svg --symbol s.svg --out work/kit` |

If a Node helper reports missing packages, it prints the install command (`npm install --prefix "$SKILL/scripts"`).

## Finish at the requested scope

Lead with the logo or a fair labeled comparison on a plain field. Give a concise rationale tied to something visible and the intended use. Link the actual assets and explain which version goes where, using [the handoff template](templates/handoff.md). Mention meaningful limitations such as a missing font, an unverified spelling, an untested print process or a raster-only result. Never claim legal clearance, uniqueness or a production test that did not happen.

For a brand kit, derive lockups, color variants, a compact mark, export sizes and the guidelines from the same chosen master. Pick files with [Deliverable specs](references/deliverable-specs.md). For revisions, preserve the previous version and change the requested variables first. Avoid regenerating approved artwork just to place it on a different background.
