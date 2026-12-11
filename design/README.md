# WorldLab design foundations

`worldlab.tokens.json` is the shared foundation contract for the frontend and the
WorldLab Figma library. It records the source website commit, palette primitives,
semantic aliases for Light and Dark, typography, spacing, layout, borders, radii,
elevation, overlays, and motion. It contains no customer records or private
control data.

## Theme scope and meaning

The marketing site keeps its existing dark palette and geometry. The Evidence
Engine workspace supports a native Light/Dark toggle, starts Dark, and remembers
an explicit choice in `jcee-product-theme`. The preference changes only
`.je-app[data-wds-theme]`; site chrome and the separate archived exhibit keep
their existing appearance. A browser that blocks storage can still change the
workspace theme for the current visit.

The product's **Uncertain**, **Held**, and **Observed** states have separate roles.
Observed means the fictional effect is observed. It is not an assertion of
verified success or production qualification. The generic feedback success,
warning, error and information roles are available for appropriate future UI;
they do not rename or promote the current product states. All fictional-data,
browser-local, no-system-access, and evidence-boundary labels remain visible.

## Figma application

The current Figma plan allows one mode per collection. Use the paired
**Semantic colors / Dark** and **Semantic colors / Light** collections for the
corresponding design theme. Both collections alias the same shared primitives;
their variable code syntax uses the same CSS semantic names. The five original
base primitives remain historical source material. Do not overwrite them with the
new role palette. Switching a design's collection selection is the Figma workflow;
the website has a native toggle and does not share that plan limitation.

DM Sans and Space Grotesk use their real variable font weights, including 650.
IBM Plex Mono uses static weights; the current frontend data roles use 400 and
500. Data type is applied to record IDs and timestamps, while narrative copy uses
DM Sans and headings use Space Grotesk. The marketing hero's 80 px Figma maximum
is a reference point: its web font size remains fluid, with unitless 1.055 line
height and -0.06 em tracking at its existing breakpoints. The effective narrow
hero minimum is 48 px: the existing four-ID base selector outranks the three-ID
authored 41 px media rule. The compact reference describes this effective
48/50.64/-2.88 px behavior, and the original lower-specificity values remain
documented as authored metadata. No marketing selector or geometry is changed.

## CSS mapping

Names use lowercase slugs; slashes, spaces and decimal points become hyphens.
For example, `spacing["0.5"]` maps to `--wds-space-0-5`.

| Manifest group | Generated CSS name | Unit or representation |
| --- | --- | --- |
| `colors.primitives` | `--wds-palette-{slug}` | sRGB hex |
| `colors.semantic` | `--wds-color-{slug}` | Mode-specific primitive alias |
| `fonts` | `--wds-font-{body\|display\|data}` | Family and fallbacks |
| `typography` | `--wds-type-{slug}-{size\|line-height\|weight\|tracking}` | px, px, number, px |
| `spacing` | `--wds-space-{slug}` | px |
| `layout` | `--wds-layout-{slug}` | px |
| `radii` | `--wds-radius-{slug}` | px |
| `borders` | `--wds-border-{slug}` | px |
| `motion.duration` | `--wds-duration-{slug}` | ms |
| `motion.easing` | `--wds-easing-{slug}` | CSS timing function |
| `elevation` | `--wds-shadow-{none\|low\|floating}` | Mode-specific composite shadow |
| `overlays` | `--wds-overlay-scrim` | Mode-specific rgba primitive alias |
| Overlay primitives | `--wds-palette-overlay-{light\|dark}-scrim` | rgba |

The generator preserves the effective marketing aliases: canvas `#080b12`,
surface `#0d1724`, primary text `#f0f5fb`, secondary text `#a8b7c8`, border
`#2a3a49`, and action `#6ab8ff`. It redeclares aliases at the workspace scope so
Light cannot inherit already-resolved Dark colors from the root.

Responsive tokens describe existing source thresholds: product compact 760,
stacked 1000, wide 1250, and ultrawide 1600 px; marketing narrow 370, phone 410,
shell mobile 700, product-overview mobile 780, stacked 900, wide 1100, and orbital
art ultrawide 1550 px. Native CSS custom properties do not work in media-query
conditions, so those queries retain their literal px values. Tests compare the
documented values with their source query thresholds. Component-specific optical
offsets, artwork geometry and existing fluid layout expressions remain local.

## Generate and check

```sh
pnpm foundations:generate
pnpm foundations:check
pnpm test:foundations
pnpm build
pnpm test:product-theme
```

Edit the JSON source and regenerate `client/src/generated/worldlab-foundations.css`.
Do not edit that output by hand. The separate Rust-owned
`client/src/worldlab-cohesion.css` remains generated from
`visuals/worldlab/src/theme.css.in` and is unchanged by this work.

The checks validate aliases and generated parity, recompute text/status/action
contrast at 4.5:1 and focus contrast at 3:1, and exercise both product themes at
320, 390, 768 and 1440 px. Browser checks cover persisted/invalid/blocked storage,
keyboard activation, modal focus, retained prototype labels, live computed
colors, reduced motion, and separation from dark marketing chrome. These are
interface checks, not claims about a connected evidence system.

The theme browser gate writes to `node_modules/.cache/worldlab-product-theme`
by default, alongside existing test caches, so its evidence cannot become an
untracked build input. CI copies it into the existing enterprise review artifact
only after source/deployment verification. `WDS_CHECK_OUTPUT` can select an
external evidence directory for a local review.
