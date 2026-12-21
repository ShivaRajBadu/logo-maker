# Pitfalls: generic and AI-slop logos

A slop logo could belong to almost any company. It is assembled from the first idea anyone has for the industry, dressed in effects, and often carries generation artifacts nobody checked. It looks finished in a thumbnail and says nothing about the business. Reject these before showing them, including your own first drafts.

![Three generic logos marked avoid, each above the specific gallery design for the same brief: a wave in a gradient circle above the pool goggles, a gradient open book with a swoosh above Fold's turned page corner, and a leaf on a globe above SPROUT's seedling in the O.](../examples/avoid.png)

## Tests every concept must pass

Run these before presenting anything. One failure is enough to go back to the brief.

1. **Name swap.** Replace the name and industry with a competitor's. If the design still fits equally well, it is generic.
2. **One sentence.** State the idea as a specific shape doing a specific job: “The two o's are joined by a bridge, so the word becomes a pair of goggles.” Phrases like “modern and dynamic”, “represents growth” or “symbolizes connection” are not ideas.
3. **Stock search.** Picture the first page of results for “[industry] logo” on a stock site. If the concept would fit in there, start over.
4. **Effects off.** Remove gradients, glow, shadows, texture and 3D. If nothing memorable remains, the effects were doing the work and there was no logo.
5. **Silhouette.** Fill it solid black at 32 px. It should still be recognizable and different from every trope in the table below.
6. **Construction.** Strokes of the same role share one weight, curves are deliberate, symmetric parts are actually symmetric, and nothing wobbles, melts or drifts. Check the proof at 100%.

## Industry tropes

These are the defaults that image models and rushed designers reach for. Avoid them as the main idea. The right column shows where to look instead.

| Field | Cliché | Look instead for |
| --- | --- | --- |
| AI, software, data | Brain made of circuits, neural-network dots, a sparkle ✦, hexagons, chips, glowing nodes | The specific thing the product does to the user's work, such as sorting, summarizing or catching |
| Startups, consulting | Rocket, lightbulb, up-right arrow, infinity loop, interlocking rings | A shape from the service itself or a letter pair in the name |
| Radio, podcasts, media, connectivity | Wi-Fi or broadcast arcs, a microphone, a play triangle, sound-wave lines, headphones | The specific device, ritual or sound the brand is known for, drawn as a shape |
| Finance, insurance | Rising bar chart, shield with a check mark, generic lion or crest, coins | A real artifact of the trade: a tally, a ledger rule, a seal impression, a specific local landmark |
| Eco, wellness, beauty | Leaf on a letter, green globe, hands cupping a plant, lotus, water drop | What is grown, cleaned, repaired or saved, drawn from the actual process |
| Global, logistics | Globe with meridians, orbit swoosh, speed lines | The route, the vehicle's actual silhouette, a handoff moment |
| Community, HR, nonprofits | Circle of abstract people holding hands, heart hands, speech bubbles | The specific meeting place, ritual or object of that community |
| Food and drink | Steam swirl over a cup, chef's hat, crossed fork and spoon, wheat stalk | The signature product's real contour, the hour, the technique |
| Property, construction | Roof chevron over a letter, skyline, key, house outline | The local building type, a joint or tool used in the trade |
| Health | Cross with a heartbeat line, smiling tooth, a caduceus (a symbol of commerce, not medicine) | The care moment or the body part treated, drawn with restraint |
| Generic monograms | Initials in a thin circle, a letter on a gradient rounded square, letters stacked in a shield | A shared stroke, an interlock or a counter that only these letters allow |

A convention is sometimes right, such as a pharmacy cross where law or local habit expects it. Then make the execution specific with a distinctive proportion, cut or letter integration, and say why the convention was kept.

## Surface slop

These effects hide the lack of an idea and break in production.

- **Gradients as the concept.** Mesh blurs, purple-to-blue washes and rainbow sweeps. They fail in one ink, on embroidery and at favicon size.
- **Fake depth.** Gloss, bevel, emboss, chrome, glassmorphism, long shadows, drop shadows, 3D renders.
- **Glow and sparkle.** Neon outlines, lens flares, scattered stars and dots filling empty space.
- **Too much drawing.** Scenes, horizons, more than one subject, fine hatching and hairlines that disappear below 64 px.
- **Decoration standing in for meaning.** A swoosh under the name, a circle around everything, a ribbon banner, fake “EST. 2024” dates and invented taglines.
- **Icon plus default font.** A clip-art icon placed left of the name in an untouched geometric sans, with no relationship between the two.
- **Too many colors.** More than three without a reason, or colors chosen for the mockup rather than the brand's fields.

## Generation artifacts

Image models add their own failures. Look for each one before you trace or present.

- **Lettering.** Wrong, extra or missing letters (“Swtichback”), near-letters, mixed weights or widths inside one word, and letters that melt into the symbol. Check the spelling one character at a time, and typeset real text instead (see [Image direction](image-direction.md)).
- **Shapes.** Melted or half-merged forms, symmetric parts that drift, strokes that change weight without a reason, wobbly curves, doubled outlines and stray specks.
- **Subject swaps.** The model draws the familiar cousin instead of the subject: a butterfly for a moth, a generic bird for a heron, a house cat for a lynx. Check the features that define the subject, such as feathered antennae and swept forewings for a moth.
- **Background.** A painted checkerboard instead of transparency, paper texture, vignettes, mockup surfaces and baked-in shadows. `trace.cjs` warns about checkerboards.
- **Detail.** Texture and micro-detail that look rich at 1024 px and turn to mush at 32 px. The size report from `proof.cjs` shows this as merged shapes.
- **Composition.** An illustration or poster instead of a mark, with the subject cropped or off-center.

A trace fidelity under 97% almost always means gradients, texture or soft shadows. Generate a flatter version instead of tracing the noise.

## Before and after

| Brief | Generic first idea | Why it fails | Specific direction |
| --- | --- | --- | --- |
| **pool**, a swim club | Blue wave in a gradient circle, “POOL” in a stock sans | Fits any water business. The gradient dies in one ink | The two o's become goggles joined by a bridge (gallery) |
| **Fold**, a bookbindery | Open book in a gradient with a swoosh | Says “books”, not binding. It could be any library or publisher | A piece of the F turns down like a page corner (gallery) |
| **SPROUT**, a seed library | Leaf on a globe | The eco cliché. Nothing about seeds or lending | A seed and two leaves grow inside the O without changing its outline (gallery) |
| **Tally & Reed**, bookkeepers | Rising bar chart inside a shield, gold gradient | Every finance logo. A shield promises security, not bookkeeping | Four tally strokes and a crossing slash, where the slash also forms the T's crossbar |
| **Nimbus**, meeting notes | Brain made of circuits with sparkles in purple and blue | The default AI image. It hides what the product does | The diagonal of the N drawn as a single underline stroke, the mark a person makes on what matters |
| **Overnight bakery** | Steam swirl over a cup, chef's hat | Any café | A loaf whose three scoring cuts double as dawn rays (Image direction example) |
| **Moth Radio**, an indie band (real test) | A generated moth with a Wi-Fi symbol for a head and the name stacked in a stock geometric sans | Two clichés glued together, and the moth is generic | The tuning dial's scale ring forms the forewings and the needle is the body (`examples/moth-radio/`) |

### Real test: Moth Radio

This is a real run of the skill with an image generator. The naive prompt, “a modern, minimal, professional logo for an indie band called Moth Radio”, returned the slop on the left: a Wi-Fi symbol on a stock moth. The guided prompt, written with the prompt structure in [Image direction](image-direction.md), returned the requested idea. It still failed review: the moth read as a butterfly, and the details merged below 96 px. The master on the right was rebuilt from geometry with the generated image as reference. It holds every shape from 64 px, and a simplified small version holds from 24 px.

![The same brief three ways at equal weight: the naive prompt's moth with a Wi-Fi symbol and stacked type, the guided prompt's traced butterfly-like moth with dial ticks, and the rebuilt moth whose forewings are a tuning dial.](../examples/moth-radio/journey.png)

## Guard the prompt

When generating, the prompt decides most of this. Never ask only for a “modern, minimal, professional logo for [industry]”. That request produces the trope table. Name the construction instead, limit the colors, and exclude the slop explicitly:

> No gradients, glow, 3D, bevel, drop shadow, sparkles, stars, swooshes, globe, lightbulb, rocket, brain, circuit, Wi-Fi or sound-wave motifs, no extra text, no mockup, no checkerboard.

Ask for one idea per image. A prompt that combines a leaf, a globe and a hand returns all three, badly.
