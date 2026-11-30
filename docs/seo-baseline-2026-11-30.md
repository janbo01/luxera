# SEO baseline — 30 Nov 2026

Snapshot of Google Search Console for `luxera.ir` (domain property) taken right before the
SEO fixes below went live. **Re-check around 21 Dec 2026** and fill in the "After" columns.

## What changed on 30 Nov 2026

| Repo | Commit | Change |
|---|---|---|
| `luxera` | `da89219` | 301 deleted blog posts / renamed products to their replacements (`src/lib/legacyRedirects.ts`); real 404 for missing products, posts, categories, collections; 301 `/product/<uuid>` and `/category/<uuid>` to slug URLs; canonical always uses the slug; product `<title>` = `خرید {name} \| قیمت {price} تومان`, description leads with price + free returns; structured-data prices published in rial (were toman labelled IRR, i.e. 10x too low); availability from real variant stock |
| `api` | `b94b03c` | `slug` added to `ProductInfo` gRPC message |
| `product` | `37e1404` | `GetProducts` returns the slug |
| `store` | `2e21038`, `d051f81` | Hero banner product carries the slug (homepage banner no longer links by UUID) |

Infrastructure (ArvanCloud):

- CDN firewall rule `BlockBucketListing`: Deny when host is `image.luxera.ir` or `img.luxera.ir`
  **and** path is exactly `/`. Hides the public bucket file listing and the imgproxy landing page;
  image files are unaffected. Undo: CDN → luxera.ir → Security → Firewall.
- Purged homepage from CDN cache after deploy.

Search Console actions:

- Sitemap re-submitted (`https://luxera.ir/sitemap.xml`, read immediately: 127 URLs, Success).
- "Validate fix" started on: Alternate page with proper canonical tag, Duplicate – Google chose
  different canonical, Not found (404), Crawled – currently not indexed, Server error (5xx).

## Baseline numbers

### Performance (Web search)

| Metric | Before (3 months to 30 Nov) | After (3 months to ~21 Dec) |
|---|---|---|
| Clicks | 160 | |
| Impressions | 4.68K | |
| Average CTR | 3.4% | |
| Average position | 8.5 | |

| Metric | Before (last 28 days) | After (last 28 days) |
|---|---|---|
| Clicks | 41 (−13% vs prior period) | |
| Impressions | 1.2K (−15%) | |

### Page indexing (GSC last update 27 Nov)

| Status / reason | Before | After |
|---|---|---|
| Indexed | 230 | |
| Not indexed (total) | 74 | |
| Alternate page with proper canonical tag | 46 | |
| Duplicate, Google chose different canonical than user | 14 | |
| Excluded by ‘noindex’ tag (intended: account, wishlist, search…) | 7 | |
| Crawled – currently not indexed | 3 | |
| Page with redirect (intended: `http://`, `www`) | 2 | |
| Server error (5xx) | 1 | |
| Not found (404) | 1 | |
| Sitemap discovered pages | 215 → 127 after re-submit | |

### Enhancements

| Report | Before | After |
|---|---|---|
| Product snippets | 66 valid, 0 invalid; 34 items warn missing `aggregateRating` / `review` (products with no reviews yet) | |
| Merchant listings | 66 valid, 0 invalid | |
| Breadcrumbs | 45 valid | |
| Review snippets | 64 valid | |
| Core Web Vitals | Not enough data (mobile and desktop) | |
| HTTPS | 0 non-HTTPS | |
| Manual actions / Security issues | None | |

### Pages to watch (3 months to 30 Nov)

Products ranking near the top but getting few or no clicks — the new titles/descriptions target these.

| Page | Clicks | Impr. | CTR | Pos. | After |
|---|---|---|---|---|---|
| `/product/strawberry-earings` | 14 | 704 | 2.0% | 6.4 | |
| `/product/star-melody-bracelet` | 0 | 85 | 0% | 2.6 | |
| `/product/long-red-pepper-drop-earrings` | 0 | 69 | 0% | 3.4 | |
| `/product/cherry-kiss-earings` | 0 | 52 | 0% | 2.9 | |
| `/product/selene-braided-cuff-bracelet` | 1 | 91 | 1.1% | 2.1 | |
| `/product/pink-butterfly-ring` | 1 | 121 | 0.8% | 7.3 | |
| `/product/colorful-pink-purple-cream-bracelet` | 1 | 128 | 0.8% | 6.6 | |
| `/product/cupid-heart-necklace` | 3 | 115 | 2.6% | 6.1 | |

Pages whose duplicates were consolidated by 301 — should gain the deleted copies' traffic.

| Page | Clicks | Impr. | CTR | Pos. | After |
|---|---|---|---|---|---|
| `/blog/best-tarnish-resistant-jewelry-material` (absorbs `…-artificial-jewelry-materials`: 37 clicks, 204 impr, 18.1%, pos 5.6) | 41 | 748 | 5.5% | 9.7 | |
| `/blog/necklace-selection-face-shape-neck-length` (absorbs `-2` … `-14`) | 0 | 21 | 0% | 7.7 | |
| `/blog/differences-in-gold-rose-gold-silver-coating` (absorbs `gold-rosegold-silver-plating-difference-*`) | 0 | 3 | 0% | 10.0 | |
| `/blog/how-to-style-fancy-jewelry-with-clothes` (absorbs `style-fancy-jewelry-with-clothes-*`) | 0 | 2 | 0% | 52.5 | |
| `/blog/jewelry-trends-fall-2023` (absorbs `2026-fancy-jewelry-trends-*`, `fancy-jewelry-trends-2026-*`) | 0 | 2 | 0% | 3.0 | |

Other pages:

| Page | Clicks | Impr. | CTR | Pos. | After |
|---|---|---|---|---|---|
| `/` (home) | 17 | 194 | 8.8% | 7.2 | |
| `/category/rings` (weak for broad terms) | 1 | 82 | 1.2% | 39.7 | |

### Queries to watch

| Query | Clicks | Impr. | CTR | Pos. | After |
|---|---|---|---|---|---|
| گوشواره توت فرنگی | 8 | 517 | 1.5% | 6.3 | |
| گردنبند کوپید | 1 | 71 | 1.4% | 6.1 | |
| بدلیجات رنگ ثابت | 1 | 67 | 1.5% | 41.3 | |
| انگشتر فانتزی | 0 | 57 | 0% | 35.2 | |
| دستبند ملودی | 0 | 55 | 0% | 2.5 | |
| دستبند کاف | 1 | 56 | 1.8% | 1.8 | |
| گوشواره فلفل قرمز | 0 | 34 | 0% | 2.9 | |
| بوسه گوشواره | 0 | 23 | 0% | 2.8 | |
| luxera (brand) | 7 | 18 | 38.9% | 1.7 | |
| luxera.ir (brand) | 0 | 21 | 0% | 62.4 | |

## How to read the "After" numbers

- **Expected to rise for a while, not a problem:** "Page with redirect" and "Not found (404)" —
  Google recrawls the ~50 old URLs and moves their signal to the surviving pages.
- **Expected to fall:** "Alternate page with proper canonical tag" and "Duplicate, Google chose
  different canonical" (UUID URLs now 301 to slugs).
- **Validation outcomes:** Alternate canonical, Duplicate, Crawled-not-indexed and 5xx should pass.
  The 404 validation will likely fail — its only URL is `https://api.luxera.ir/`, which correctly
  stays 404. Ignore it.
- **CTR on the "pages to watch" table** is the main signal for the new titles; position should
  stay roughly the same.
- Structured-data prices are now 10x higher (rial). Spot-check one product in Google's
  [Rich Results Test](https://search.google.com/test/rich-results) that the price reads correctly.

## Open items

- `scarlet-horn-drop-earrings` → `long-red-pepper-drop-earrings` redirect is a guess from the name;
  correct it in `src/lib/legacyRedirects.ts` if wrong. `pearl-beads-necklace` had no match and 404s.
- The CDN kept the homepage HTML well past its `s-maxage=60`; check Page Rules / cache TTL in
  ArvanCloud. Until then, purge changed pages after a deploy (Caching Settings → Specific URL Purge).
- The bucket's direct endpoint `luxera-images.hot.ir-central1.arvanstorage.ir/` still lists files
  (not linked anywhere, no SEO impact). Closing it needs a private bucket plus imgproxy credentials.
- 34 products still lack reviews, so Product snippets keep the `aggregateRating` / `review` warning
  until customers review them.
