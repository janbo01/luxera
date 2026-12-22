# Luxera design tokens

The scales below are the ones new UI should use. Most already exist in `src/index.css`;
the goal is to stop adding one-off values.

## Radius

| Token         | Value  | Use                             |
| ------------- | ------ | ------------------------------- |
| `--radius-sm` | 8px    | inputs, thumbnails, small tiles |
| `--radius`    | 14px   | cards, product media, panels    |
| `--radius-lg` | 20px   | large sections, sheets, banners |
| full          | 9999px | chips, pills, icon buttons      |

| `--radius-xs` | 4px | tags, code, tiny marks |

Utilities: `rounded-xs`, `rounded-sm`, `rounded-[var(--radius)]`, `rounded-lg`, `rounded-full`.
ESLint rejects one-off pixel radii such as `rounded-[10px]` (rule `no-restricted-syntax` in
`eslint.config.js`). The spacing scale is guidance only and is not linted yet.

## Spacing

Use the 4px Tailwind scale. Page gutters come from `--pad`, section rhythm from the
`.page-section` wrapper. Do not hand-roll `padding-block` on sections.

## Type roles

- Headings and prices: Narengi, variable (`font-heading`; `font-display` is an alias)
- Body, UI and small numbers: IRANSans X, variable (`font-body`; `font-mono` is an alias)
- Blog quote mark only: system serif, Georgia (`font-wordmark`)
- IRANSans X has no tabular Persian digits; Narengi does (`tnum`), but it
  opens wide gaps around ۰ and ۱: leave it off prices
- Persian text sizes: 12 / 13 / 14.5 / 18 / 24 / 32+ with line-height 1.7 for running text

### Heading roles

Headings take one of four utilities from `src/index.css` instead of a hand-written
`text-[clamp(...)]`. Each sets family, weight, size and line-height; colour and margins stay
on the element.

| Utility     | Size (375px → 1440px) | Use                                                   |
| ----------- | --------------------- | ----------------------------------------------------- |
| `t-display` | 32 → 56px             | editorial titles: about, contact, FAQ, policies, post |
| `t-h1`      | 28 → 44px             | every other page title (PageHeader, PageIntro, etc.)  |
| `t-h2`      | 22 → 34px             | section titles and rails (SectionHeader)              |
| `t-h3`      | 18 → 22px             | titled panels: FAQ groups, checkout steps, PDP tabs   |

The home hero h1, prices and the product name keep their own sizes.

## Motion

- One easing curve: `--ease-lux`
- Two durations: 180ms for state changes, 320ms for panels and sheets
- Always respect `prefers-reduced-motion`

## Loading

Use shape-matched skeletons (see `PRODUCT_SKELETON` in `CategoryPage`) instead of spinners
for lists and grids, so layout does not jump when data arrives.
