# Deliverable specs

Use this table when choosing files for a logo package. `kit.cjs` produces the rows marked **kit**. Platform rules change, so check the source before promising a requirement to a client.

## Website

| File | Size and format | Rules | Source |
| --- | --- | --- | --- |
| `favicon.ico` **kit** | 16, 32, 48 px in one ICO | Legacy fallback. Link it with `sizes="32x32"` so Chrome prefers the SVG | Evil Martians, “How to Favicon” |
| `icon.svg` **kit** | Square SVG | Modern browsers. May switch color with `prefers-color-scheme` | Evil Martians; caniuse `link-icon-svg` |
| `apple-touch-icon.png` **kit** | 180×180 PNG, opaque | iOS adds rounded corners. About 20 px padding and a solid background | Evil Martians; Apple Safari web content guide |
| `icon-192.png`, `icon-512.png` **kit** | PNG, `purpose: any` | Shown as-is. Android may place it on white | web.dev “Web app manifest”; MDN “Define your app icons” |
| `icon-maskable-*.png` **kit** | 192 and 512 PNG, opaque | Key content inside a centered circle with a diameter of 80% of the width. Fill the whole square with background | W3C Manifest icon masks; web.dev “Maskable icons” |
| `site.webmanifest` **kit** | JSON | Separate `any` and `maskable` icons. A padded maskable icon looks small when used as `any` | MDN; web.dev |

## Apps

| File | Size and format | Rules | Source |
| --- | --- | --- | --- |
| iOS App Store icon **kit** | 1024×1024 PNG | No transparency and no rounded corners. The system applies the mask | Apple Human Interface Guidelines, App icons |
| Google Play icon **kit** | 512×512 PNG, 32-bit | Full square. Google Play applies the rounded mask | Google Play Console icon spec |
| Android adaptive layers **kit** | 108×108 dp (432 px at 4×) foreground and background | Logo at least 48 dp and no more than 66×66 dp. The outer 18 dp is reserved for masks and motion | Android Developers, Adaptive icons |
| Android themed icon **kit** | Monochrome layer, same grid | Tinted by the system theme. Supply a single-color silhouette | Android Developers, Adaptive icons |

## Social and sharing

| File | Size | Rules | Source |
| --- | --- | --- | --- |
| `og-image.png` **kit** | 1200×630 (1.91:1) | Some layouts crop to a square, so keep the logo inside the central 630×630. The URL in `og:image` must be absolute | Meta sharing best practices; X Cards docs; LinkedIn Help |
| Avatar **kit** | 800×800, opaque | Shown as a circle by most platforms. Keep the mark inside the central circle. 400×400 is the usual minimum upload. Feeds and comments display it at 32–48 px, so the kit uses the small symbol when the full one needs more than 32 px | X, LinkedIn and YouTube help pages |
| Profile banners | X 1500×500, LinkedIn 1584×396, YouTube 2560×1440 | The avatar overlaps one corner and mobile crops the sides | Platform help pages |
| GitHub social preview | 1280×640 | Under 1 MB | GitHub Docs, repository social preview |

## Print and production

- SVG is the master. For a print vendor, make a PDF from the SVG with a vector editor or `rsvg-convert -f pdf`. Do not embed a PNG in the PDF and call it vector.
- Request the vendor's CMYK profile, spot-color system (such as Pantone) and minimum stroke or gap. Do not invent CMYK or Pantone equivalents. Screen hex values do not convert one-to-one.
- Embroidery, foil, engraving and vinyl need solid shapes, open gaps and no hairlines. Only a physical proof confirms the minimum size.

## Brand guidelines

A usable logo section gives numbers, not adjectives. Include each of the following. `templates/brand-guidelines.html` covers them.

1. **Versions.** Primary, symbol, one-ink black, white reverse, and where each goes.
2. **Clear space.** Measured with a part of the logo, such as its height or a letter, so the rule scales.
3. **Minimum size.** In px for screen and mm for print, per version, with the smaller version to switch to below it.
4. **Color.** Hex and RGB, with contrast on the expected fields. Graphics need at least 3:1 (WCAG 2 SC 1.4.11).
5. **Typography.** The face behind the wordmark and its license status.
6. **Misuse.** Specific don'ts: stretching, recoloring, effects, rearranging, busy backgrounds, containers, retyping.
7. **Files.** Which format goes where.

Sources: brand guideline templates from Google Season of Docs, iBrandIdentity and Designers Choice.
