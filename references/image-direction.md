# Image direction

Use these patterns for illustrated marks, raster exploration, supplied bitmap edits and realistic applications. Adapt them to the user's brief and the available generation tool.

## Produce the asset

Use the built-in image generation tool when available. Follow the host's image generation instructions, including how to supply references and return results. A new concept uses the references as visual guidance. An edit uses the actual selected image and names the invariants. Inspect local images before passing them for an edit. Avoid uploading private brand content to unrelated services.

Describe a concrete silhouette, an action and a relationship between shapes. Replace vague style adjectives with observable decisions. Generate each independent deliverable separately when the tool permits. Use a sheet only for a requested comparison or a sketch review. Start with the flat mark. A photograph of a storefront cannot substitute for a downloadable logo.

### Build the prompt

Assemble prompts in this order. Each part prevents a common failure.

1. **Asset type first.** “Flat logo symbol”, “wordmark” or “mascot head” sets the edge quality and padding.
2. **Concrete construction.** Name the shapes and how they relate, such as which cut doubles as what.
3. **Color count and values.** For example: “Two flat colors: deep teal #0f4c5c and coral #e36414.” Fewer colors trace more cleanly.
4. **Finish.** Crisp edges and even fills. No gradients, texture, glow, bevel or drop shadow unless the brief needs one.
5. **Framing.** “Centered, about 12% empty margin on every side.” Margins prevent crops at the canvas edge.
6. **Background.** See the next section. Never leave it to the model.
7. **Exclusions.** No extra text, signature, watermark, border, mockup, scenery or checkerboard. Also exclude the slop defaults: gradients, glow, 3D, bevel, drop shadows, sparkles, swooshes, and the industry clichés listed in [Pitfalls](pitfalls.md).

Never send only “a modern, minimal, professional logo for [industry]”. That request returns the trope table. Name the construction and ask for one idea per image.

### Background and transparency

- **The tool has a real transparency setting**, for example `background: "transparent"` with PNG or WebP output in OpenAI image models. Use the setting, not only the words, and check the decoded alpha channel.
- **The tool has no transparency setting.** Ask for one flat, solid background color that the logo does not use, such as pure white behind a dark mark. Do not write “transparent background” in the prompt. Many models then paint a gray-and-white checkerboard into the pixels. `trace.cjs` removes a flat background and warns about a checkerboard.
- **The tool can return SVG.** Treat the SVG as a draft. Run it through `proof.cjs`, which rejects text, filters, gradients and embedded images, and fix what it reports.
- **Check what came back, whatever you asked for.** Tools may ignore the background request. In a real test, a prompt asking for “a plain pure white background” returned a transparent PNG whose ink never reached full opacity (alpha 250–254), with a faint halo. It looked black-on-black in dark viewers. Inspect the decoded alpha before using the PNG anywhere. `trace.cjs` handles this and says so.

### Original symbol

> Create one original flat logo symbol for an overnight bread bakery that opens before sunrise. The lower curve is a single broad loaf. Three scoring cuts rise in a fan and double as the first rays of dawn. Keep the cuts as open negative space. One flat deep brown, #4a2c1d, with confident hand-cut contours and no thin grain marks. Center the silhouette with about 12% margin on a plain white background. No lettering, shadows, texture, border or mockup.

### Wordmark

> Draw the exact word “Tuck” once, capital T and lowercase u c k. Make the top bar of the T fold back like the corner of a bedsheet. Keep the remaining letters soft, sturdy and evenly spaced. Preserve an open c and the diagonal junction of the k. One flat ink on a plain light field. Front view, no surrounding symbol, descriptor, signature or extra text.

Generated lettering is unreliable. For a long, multilingual or legally exact name, generate the symbol alone and typeset the supplied name precisely with `outline.swift` or a vector editor. Check each generated glyph letter by letter. Correct persistent errors with shaped type or custom paths. If raster and vector parts are combined, state which parts remain raster.

### Mascot and revisions

> Design a compact heron mascot for a neighborhood rowing club. A bent neck and a single oar make the main diagonal. Give it an alert eye and a broad, calm stance. Use two flat colors, navy #1b2a41 and reed green #6a994e, with clearly separated shapes. The beak and bent neck should identify the bird at thumbnail size. Center it with about 12% margin on plain white.

For an edit, identify the selected route and specify a single change, for example “Keep the pose, head angle, beak length, palette and outer contour. Remove the three interior feather lines and widen the space between the oar and chest.” Compare the result with the original at the same scale. If critical shapes drift, return to the approved source.

## Turn the approved raster into a vector master

A generated PNG is a concept, not a production master. Once the user approves a direction, trace it and proof the result.

```sh
node "$SKILL/scripts/trace.cjs" work/concept.png work/mark-v1.svg --palette "#4a2c1d"
node "$SKILL/scripts/proof.cjs" work/mark-v1.svg work/mark-v1-proof 512 64 32 16
```

- Use `--palette` with the brand's exact hex values to snap every shape to an intended color. Otherwise `--colors N` sets the count, or the tracer detects it.
- Fidelity below 97% points to gradients, texture or soft shadows. Generate a flatter image instead of tracing noise.
- Tracing reproduces flaws in the drawing. Compare the proof with the source at the same size. Correct wobbly curves, uneven stroke weights and accidental shapes in the SVG before building the kit. Disclose any lettering that came from generation.

### Trace or rebuild

Trace organic, illustrated or hand-drawn marks, then clean them up. **Rebuild** geometric marks from the approved image with real geometry: arcs, sectors, even stroke widths and exact symmetry. A trace keeps the generator's slightly soft, slightly uneven shapes and its gap sizes, and those decide the minimum size. In the Moth Radio test, the traced concept was intact only from 96 px. The rebuilt master, with the same idea, was intact from 64 px, and its simplified small version from 24 px. Rebuilding also corrects subject drift, such as a moth that reads as a butterfly.

## Applications and checks

For a mockup use the approved master as the placement reference. Specify material, angle, scale, light and printing method. Inspect lettering, orientation and proportions after placement. When exact fidelity matters, place the original asset directly in a layout or a design tool that preserves it. Label approximate simulations.

For transparent output, inspect edges against light and dark surfaces for white fringes, checkerboard pixels and clipped extrema. Check pixel dimensions and actual transparency before making claims. Keep the original resolution. A resolution increase cannot restore missing detail.

Use [Production](production.md) when a genuine SVG, alternate lockup or handoff package is requested. If generation is unavailable, disclose the gap and complete any viable vector work or direction within the brief.
