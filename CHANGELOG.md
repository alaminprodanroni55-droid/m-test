# Changelog — MAISON

All notable changes to MAISON are documented here. Per-version feature details
also live in [`README.md`](./README.md#-version-history--changelog).

## [1.5.0] — Homepage Load Optimization: Single Bootstrap Request & SSR Catalog Seeding

### Changed
- The client data layer now loads through one aggregated request: the new `GET /api/bootstrap` returns the full catalog, store settings, shipping zones, coupons and size charts in a single response, replacing the five separate `force-dynamic` API calls the app previously fired on every page load. On high-latency connections and serverless cold starts this removes four network round trips and four serverless invocations per load; the legacy per-resource endpoints remain untouched and are used as an automatic fallback if the bootstrap request ever fails.
- The homepage now seeds the shared product context directly from its server-rendered catalog (`seedCatalog`), so search, cart and any context-driven UI render real content on first paint instead of waiting for a client-side fetch to settle.
- The default coupon set, size chart presets and default store settings row moved to `lib/seedData.ts` so the bootstrap route and the individual public GET endpoints share identical seeding semantics on an empty database.

## [1.4.9] — Atelier SVG Tokenization & Storefront-Wide Glow Tokens

### Fixed
- The Atelier SVG components (`AtelierMadeToMeasure`, `AtelierProductPassport`, `AtelierSourcingMap`) hardcoded the dark-theme gold hex (`#C5A880`) in SVG `fill`/`stroke` presentation attributes, so in light mode — where the brand gold is `#A37F4E` — decorative accents mismatched the active theme. Since SVG presentation attributes cannot use `var()`, each element now carries a Tailwind override class (`fill-[var(--gold)]` / `stroke-[var(--gold)]` / `fill-[var(--gold-glow-soft)]`), which beats the attribute in CSS priority while the original attribute remains as a no-JS fallback. The sourcing map's active/inactive marker colors, marker glow, popup border/background and drop-shadow now all derive from the token scale too.
- Progress-bar and gallery glow shadows on pages outside the homepage (`CategoriesSection`, `Lookbook`, `PdpGalleryStage`, `Product360Viewer`) were hardcoded to the dark-theme gold rgba; they now use `var(--gold-glow-strong)` so light mode and custom admin brand colors apply there as well.

### Changed
- The 3D Atelier showcase (made-to-measure animation, product passport, sourcing map) now fully participates in the admin theme system: custom brand colors configured in the admin panel propagate to every SVG accent, marker and glow across these components.

## [1.4.8] — Gold Glow Tokenization: Theme-Responsive Glows & Spotlight

### Fixed
- The ProductCard hover spotlight tracked the mouse with a hardcoded dark-theme gold (`rgba(197,168,128,0.14)`), so in light mode — where the brand gold is `#A37F4E` — the glow tint never matched the active brand color. It now uses the new `--gold-glow-soft` token and follows the theme and any admin-configured custom brand color in both modes.
- The store-locator outlet pins on the product page were hardcoded to the dark-theme gold hex; they now use `var(--gold)` so custom brand colors apply there too.

### Changed
- Added glow-scale tokens `--gold-glow-soft` (spotlight) and `--gold-glow-strong` (progress/hero glow) to both themes, alongside the existing `--gold-glow`. The HeroSlider progress-bar glow, the shop page's active filter glow, and the product store-stock map pins now derive from the token scale instead of raw rgba/hex literals — custom admin brand colors propagate everywhere consistently.

## [1.4.7] — Visual Cohesion: Unified Gold Hairline Across All Section Headings

### Changed
- The refined gold `luxe-hairline` underline (transparent → gold → transparent gradient, introduced with the Hero and Product Card polish) now replaces the solid gold bar under every section heading storefront-wide — 26 occurrences across the Journal, Categories, Testimonials, New Collection, Trending Now, Best Sellers-adjacent sections, product page reviews/Q&A/related carousels, Mix & Match, UGC gallery, FAQ, plus the blog, shop, about, terms, privacy, refund, wishlist, account, contact and auth pages. Every heading underline across the storefront now shares the same token-driven treatment, completing the visual cohesion pass.
- Purely presentational: widths, margins, alignment and `aria-hidden` attributes are preserved; the hairline renders 1px instead of the previous 2px for a more delicate finish.

## [1.4.6] — Visual Polish: Design Tokens Applied to Hero, Product Card & Kinetic Title

### Changed
- The design-token system is now visibly applied to the three highest-impact storefront components. ProductCard: the hover elevation uses the theme-aware `shadow-luxe` token (correct soft shadow in both light and dark modes) with the shared `transition-luxe` motion curve, and a `luxe-hairline` gold accent line is revealed along the card's top edge on hover; the Quick View control gains a `shadow-gold-glow` hover halo. HeroSlider: a delicate gold `luxe-hairline` flourish animates in between the eyebrow text and the serif headline, and the CTA uses the `shadow-luxe-sm` token. KineticTitle: word-reveal motion now follows the shared `--ease-luxe` curve (with a safe fallback), unifying easing across storefront animations.
- All changes are purely additive styling; layout, data flow, and accessibility behavior are unchanged.

## [1.4.5] — Home ISR Caching & Extended Design Tokens

### Changed
- The homepage is now ISR-cached (`revalidate = 60`) instead of rendering from scratch on every request — full-route HTML is served from cache and regenerated once per minute, cutting TTFB and per-request database load. Admin-configured content (hero slides, products, coupons, layout order) still propagates within 60 seconds.
- Language resolution moved out of the root layout's server-side cookie read into a pre-paint inline script: the saved locale and direction (including custom-language RTL) apply before the first paint, and `LanguageProvider` reconciles the same localStorage value after hydration. The cookie read forced every route into dynamic rendering and blocked full-route caching; the 404 page now translates client-side via `LanguageContext` for the same reason.
- Routes that must render per-request now declare it explicitly (`force-dynamic` on `/wishlist` and the admin theme-options page, which moved to a server wrapper + client component) so their behavior is unchanged.

### Added
- Extended luxury design tokens in `globals.css` for both themes: gold shade scale (`--gold-light`/`--gold-dark`/`--gold-glow`), inset surface, overlay, focus ring, elevated shadow scale, and a gradient-gold ramp — all consumed through new Tailwind mappings (`gold`, `surface`, `shadow-luxe`, `font-serif`, `tracking-luxe`, `animate-shimmer`) plus `text-gradient-gold`, `luxe-hairline`, and `transition-luxe` utilities with `prefers-contrast` fallbacks.

## [1.4.4] — Home Audit Pass 18: VIP Circle Newsletter Fixes

### Fixed
- Server-rendered VIP Newsletter: the homepage now fetches coupons server-side and passes them as `initialCoupons`, and the `ssr: false` restriction on the newsletter dynamic import was removed — the section appears in the initial markup (no late pop-in) and shows the true configured discount label immediately. Previously, if the admin configured a coupon other than the 10% default, the wrong "10%" label could flash on hydration; the client context fetch remains as a live refresh.
- Localized duplicate-subscription message: a second subscription attempt returned a hardcoded English 409 message ("You are already a member of our VIP Circle.") that was shown raw in every language — the client now maps `ApiError` status 409 to the new `home.vipNewsletter.alreadyMember` key (en/bn/ar).
- Clipboard copy failures are handled: `navigator.clipboard.writeText` in the voucher copy button could reject unhandled (permissions or insecure context) with no user feedback — it now shows an error toast via the new `home.vipNewsletter.copyFailed` key (en/bn/ar), and the localStorage save no longer blocks the success toast.

## [1.4.3] — Home Audit Pass 17: FAQ Accordion Fixes

### Fixed
- No fabricated FAQs: `/api/faq` no longer auto-seeds `DEFAULT_FAQS` into the database when empty — an unconfigured collection returns an empty list and the section renders nothing. The seeded content contained invented policy promises ("complimentary worldwide insured express shipping on all orders exceeding $150", "14 days return") that could contradict a store's real policies.
- Removed the stale `maison_cached_faqs` localStorage cache (read + write) and the fetch-failure console noise — the section renders only server-provided or live API FAQs.
- Server-rendered FAQ: the homepage fetches configured FAQs server-side and passes them as `initialFaqs`, so the section — and its FAQPage JSON-LD schema, which previously never reached the server HTML — appears in the initial markup (SEO). The `ssr: false` restriction on the FAQ dynamic import was removed.
- Long answers are no longer clipped: the expandable panel animates via a CSS grid-rows transition (`grid-rows-[0fr]` → `grid-rows-[1fr]`) instead of a fixed `max-h-96` cap, so answers of any length expand fully.
- The live search input and its clear button expose accessible names via the new `home.faq.searchAria` / `home.faq.clearSearch` keys (en/bn/ar).

## [1.4.2] — Home Audit Pass 16: Maison Journal (Blog) Fixes

### Fixed
- An intentionally emptied journal stays empty on the homepage: removed the `BLOG_POSTS` resurrection in the display list — a reachable database with zero posts now hides the section, matching the /blog index's own honesty rule ("an intentionally emptied journal must render an empty state, not resurrect demo posts").
- Removed the client-side `BLOG_POSTS` render fallback, the stale `maison_cached_blogs` localStorage cache (read + write), and the fetch-failure console noise. The static posts remain only as the unreachable-database fallback, mirroring the /blog index.
- Server-rendered journal: the homepage fetches the three most recent posts server-side and passes them as `initialBlogs` (SEO, no late pop-in); the `ssr: false` restriction on the journal dynamic import was removed. The client fetch stays as a live refresh.
- Post card dates now render in the active language via the shared `formatLocalizedDate` helper (bn/ar localized), matching the /blog index instead of the hardcoded "en-US" short format.
- Removed the dead `_isLoading` state (always initialized `false`, never read).

## [1.4.1] — SSR Parity for Craftsmanship Video, Lookbook & New Collection

### Fixed
- Removed the `ssr: false` restriction from the CraftsmanshipVideoBanner, Lookbook, and NewCollectionSection dynamic imports — all three now render in the server HTML like the rest of the homepage (SEO, no late pop-in), matching the SSR policy applied to Stats, UGC Gallery, and Testimonials. All three were verified SSR-safe first (portals gated behind `isClient`, browser APIs confined to effects, data supplied via server props).

## [1.4.0] — Home Audit Pass 15: Client Testimonials & Stories Fixes

### Fixed
- No fabricated reviews: `/api/testimonials` no longer auto-seeds `DEMO_TESTIMONIALS` into the database when empty and no longer serves demo reviews publicly on database failure — an unconfigured section returns an empty list and renders nothing. Fake 5.0★ "Verified Patron" reviews are never invented for the public storefront.
- Removed the client-side `DEMO_TESTIMONIALS` fallback and the stale `maison_cached_testimonials` localStorage cache (read + write) plus the fetch-failure console noise.
- Server-rendered testimonials: the homepage fetches configured stories server-side and passes them as `initialTestimonials` (SEO, no late pop-in); the `ssr: false` restriction on the testimonials dynamic import was removed. The client fetch stays as a live refresh.
- Lightbox accessibility: the media lightbox now uses the shared `useModalKeyboard` hook (Escape + Tab focus trap) with `role="dialog"` / `aria-modal="true"`; the close button moved inside the dialog container.
- Star ratings expose their value to screen readers via a `role="img"` label using the new `home.testimonials.ratingAria` key ("Rated {rating} out of 5", en/bn/ar).

## [1.3.99] — Invalid backdrop-blur-xs Class Fixes

### Fixed
- Replaced the invalid Tailwind 3.4 class `backdrop-blur-xs` (a Tailwind v4 name that silently no-ops in 3.4) with `backdrop-blur-sm` (4px, the same visual intent) in the UGC gallery quick-add overlay and the account ProfileTab avatar zoom overlay — the intended subtle blur now actually renders in both places.

## [1.3.98] — UGC Gallery Localized Tile Alt Text

### Fixed
- Grid tile images use the localized `home.ugc.styleAlt` key (already present in en/bn/ar) instead of hardcoded English alt text, matching the modal image.

## [1.3.97] — Home Audit Pass 14: UGC Gallery Catalog Pricing

### Fixed
- Catalog is the single source of price in the UGC gallery (matching TrendingNow): the hover quick-add overlay displays and adds the catalog-resolved price (SKU matched by variant color > variant > base) instead of the base product price, and the shoppable modal resolves prices through the same catalog-first path.
- Unparsable variant/SKU prices no longer reach the UI as `NaN` — every price/oldPrice candidate is number-coerced with a safe fallback chain.
- Size-less products are added with the neutral `"Standard"` size instead of an invented `"M"`, so the SKU matrix lookup is not seeded with a fabricated size.

## [1.3.96] — Home Audit Pass 13: Instagram UGC Gallery Fixes

### Fixed
- No fabricated UGC content: the `/api/ugc` endpoint no longer auto-seeds `DEMO_UGC_POSTS` into the database when empty and no longer serves demo posts publicly on database failure — an unconfigured gallery returns an empty list and the section renders nothing. The admin UGC tab stays form-driven (upload → publish) as the starter workflow.
- Removed the client-side `DEMO_UGC_POSTS` fallback and the stale `maison_cached_ugc` localStorage cache — the gallery renders only server-provided or live API posts.
- Server-rendered gallery: the homepage fetches configured posts server-side and passes them as `initialUgcPosts`, so the section appears in the initial HTML (SEO, no late pop-in). The client fetch stays as a live refresh; the `ssr: false` restriction on the UGC dynamic import was removed.
- Keyboard accessibility: gallery tiles are now keyboard-operable (`role="button"`, Enter/Space, focus ring, `aria-haspopup="dialog"`), and the shoppable modal uses the shared `useModalKeyboard` hook (Escape + Tab focus trap) with `role="dialog"` / `aria-modal`.
- "View Original Post" is translated via the new `home.ugc.viewOriginalPost` key in all locales.
- Removed the dead `import "next/link"` side-effect import and the unnecessary `priority` preload on the modal image.

## [1.3.95] — Stats Logic Unit Tests

### Added
- New unit suite `__tests__/unit/stats.test.ts` (13 tests) covering the shared provenance-counter logic in `lib/stats.ts`: `parseStatsConfig` (array / wrapped-object / JSON-string forms, invalid-input safety), `isHybridStat` (flag + legacy `stat-1` fallback), and `getStoreStats` (empty-config public-vs-admin behavior, hybrid base + real-user overlay, base clamping, admin-tab isolation to prevent compounding, failing user-count resilience). No runtime code changed.

## [1.3.94] — Home Audit Pass 12: Stats Counter SSR, Hybrid Flag & Locale Labels

### Added
- Server-rendered stats: the homepage fetches the configured counters server-side (`lib/stats.ts`) and passes them as `initialStats`, so the section appears in the initial HTML (SEO, no late pop-in / layout shift). The client-side `no-store` fetch stays as a live refresh; the `ssr: false` restriction on the stats dynamic import was removed.
- Per-locale counter labels: labels accept an `{ en, bn, ar }` object; the storefront renders the active language's label with an English fallback. The admin configuration tab gains optional বাংলা / العربية label fields.
- Smart Hybrid is now a per-counter flag (`hybrid: true`) with a toggle button on each admin counter card; the legacy `stat-1` id keeps behaving as hybrid for backward compatibility, so the hybrid logic survives counter re-creation or reordering.

### Fixed
- The stats grid adapts to the configured counter count (4+ counters reflow into 3 columns on md screens instead of breaking the fixed 4-column layout).
- Removed the scroll-triggered `navigator.vibrate(20)` haptic pulse — vibration no longer fires without user interaction.
- Transient stats API failures no longer log console noise; the server-rendered initial stats stay visible.

## [1.3.93] — Home Audit Pass 11: Stats Counter Fixes

### Fixed
- No fabricated counters: the stats API returns an empty list when no admin has configured `statsConfig`, and the section renders nothing on the storefront instead of showing invented "50,000+ VIP Patrons / $100M+ Escrow" claims. The admin configuration tab still receives the default list as a starter template, and the hybrid VIP Patrons logic (configured base + real registered-user count) is unchanged.
- Removed the stale `maison_cached_stats` localStorage cache — the section renders only server-provided or live API data.
- Removed the unused `_hasAnimatedRef` and the `useStableCallback` import it belonged to.
- Stat cards are no longer keyboard-focusable (`tabIndex={0}` removed from non-interactive elements); the sr-only full-value text remains for screen readers.

## [1.3.92] — Home Audit Pass 10: New Collection Fixes

### Fixed
- Category pill filtering matches the category's main name exactly — "Home" no longer cross-matches "Home Office" / "Home Decor" products.
- Removed the unused `_brandName` dead variable.
- Category pills expose their selected state via `aria-pressed`.

## [1.3.91] — Home Audit Pass 9: Lookbook Fixes

### Fixed
- Honest data source: the lookbook renders only server-provided looks or the live `/api/lookbook` fetch — the demo lookbook and the stale localStorage cache are gone, and an empty collection hides the section.
- Removed the hardcoded L (+10) / XL (+20) surcharge from look-item pricing — catalog data is the single source of price, matching the cart-drawer and Deal of the Day decisions.
- Fixed the invalid `py-0.2` Tailwind class on the modal's Out-of-Stock / In-Stock badges (same bug class as the categories badge fix) with `py-[2px]`.
- The gold progress bar hides when the runway track cannot scroll and no longer displays a fake minimum of 10%.
- The outfit modal now traps Tab focus and closes on Escape via the shared `useModalKeyboard` hook.

## [1.3.90] — Home Audit Pass 8: Bestsellers Fixes

### Fixed
- Skeletons show only while the catalog is actually loading (`catalogReady`); a ready-but-intentionally-emptied catalog hides the section instead of spinning skeleton loaders forever.
- Category pill filtering matches the category's main name exactly — "Home" no longer pulls in "Home Office"/"Home Decor" products (and vice versa).
- Category pills expose their selected state via `aria-pressed`.

## [1.3.89] — Home Audit Pass 7: Craftsmanship Video Banner Fixes

### Fixed
- Embedded video sync now targets real provider origins (`youtube.com` / `player.vimeo.com`) instead of `"*"` for every postMessage (visibility play/pause + mute/unmute), matching the hero slider's embed contract.
- Vimeo background videos now pause when the banner scrolls out of view and resume when it returns — previously only YouTube was visibility-synced.
- The banner no longer plays a demo film when the admin has not configured `craftsmanshipVideoSrc`: the section renders nothing instead (CTA falls back to the real `/about` page, demo poster kept as the data-saver fallback image).
- Direct-file videos derive their `<source>` type from the URL extension (`.webm` → `video/webm`, otherwise `video/mp4`) instead of always declaring MP4.

## [1.3.88] — Home Audit Pass 6: Trending Now Fixes

### Fixed
- Review-less products no longer show a fabricated 5.0 rating: the star score renders only when `reviewsCount > 0` (hidden-star policy, matching ProductCard).
- Removed the fabricated backfill — only explicitly flagged `isTrending` products (up to 3) are shown; untagged products are never promoted into a "Trending Now / Selected Masterpiece" claim, and the section hides when nothing is flagged.
- Card prices and quick-add now resolve through the catalog chain (SKU > variant > base) and pass the resolved price to the cart, instead of always using the base price.

## [1.3.87] — Home Audit Pass 5: Deal of the Day Fixes

### Fixed
- The section no longer fabricates a deal: without an explicitly flagged `isDealOfTheDay` product it renders nothing instead of promoting `products[1]`/`products[0]` with a fake "Deal of the Day" badge and countdown.
- Removed the hardcoded L (+10) / XL (+20) price surcharge from `activePrice` and `activeOldPrice` — catalog data is the single source of price, matching the cart-drawer decision and `getDynamicPrice`'s documented contract.
- Variant color swatches and size selector buttons expose their selected state via `aria-pressed`.

## [1.3.86] — Home Audit Pass 4: Flash Sale Fixes

### Fixed
- Sold-out products can no longer be added to the bag from any product card: when explicit SKU/variant stock data exists and aggregates to 0, the Add to Bag button is disabled with a localized "Sold Out" state (`product.soldOut`, en/bn/ar) — resolves the "Fully Reserved" badge vs active button contradiction in Flash Sale. Cards without stock fields are never falsely disabled.
- Flash Sale now ranks its products by deepest discount before capping at 15, instead of taking the first 15 in catalog order.

## [1.3.85] — Home Audit Pass 3b: Curated Categories Polish

### Fixed
- Tab switches now reset the gold scroll-progress bar to 0% instead of keeping the previous track's stale position.
- Hardened the scroll-progress rAF callback against unmount races (no more `current!` null-deref path).
- Filter pills expose their selected state to assistive tech via `aria-pressed` (All + per-category).
- Empty/missing product images no longer break `next/image`: cards prefer the first non-empty product image per category and fall back to a brand gradient placeholder.

## [1.3.84] — Home Audit Pass 3: Curated Categories Fixes

### Fixed
- **Sub-count badge padding restored.** The category pill badge used the
  non-existent `py-0.2` Tailwind class; replaced with `py-[3px]` so the badge
  no longer renders squashed.
- **Section chrome is translated.** The card CTAs ("Explore {count}
  Sub-Categories ➔", "Shop Collection") and the three aria labels now use
  `t()` (new `home.subCategoriesExplore`, `home.shopCollectionCard`,
  `home.scrollLeftAria`, `home.scrollRightAria`, `home.carouselAria` keys,
  en/bn/ar).
- **The gold progress bar hides when the track cannot scroll** (fewer cards
  than the viewport) instead of showing an empty track at 0%.

## [1.3.83] — Home Audit Pass 2: Press Logos Fixes

### Fixed
- **An intentionally emptied press list renders nothing.** Empty arrays from
  the server, API, or cache are honored instead of resurrecting stale cached
  or demo press logos (fabricated "Featured In" claims like Vogue/GQ/Forbes);
  the DB-outage demo fallback (server-provided) still works.
- **Dead loading skeleton removed** — the skeleton branch could never render
  (the logo list is never empty during load).
- **Pause button keeps working.** Hover-pause is now handled purely in CSS;
  the explicit pause no longer resets when the mouse leaves the marquee.
- **Press chrome is translated** — link tooltip and pause/resume labels (new
  `press.*` keys, en/bn/ar).

## [1.3.82] — Home Audit Pass 1: Hero Slider Fixes

### Fixed
- **Taps no longer skip slides.** `touchEndX` is now seeded with the touch
  start position, so a plain tap (including on the CTA) never registers as a
  swipe; only a real ≥75px swipe navigates.
- **Data-saver mode no longer feeds video URLs to `<Image>`.** Video slides
  under data-saver/restricted connections render an honest static panel
  ("Video hidden to save data", i18n `hero.dataSaverVideo`, en/bn/ar) instead
  of a broken image frame.
- **Only the active slide's video runs.** Non-active embedded players
  (YouTube/Vimeo) now receive `pauseVideo`/`pause` commands and the active one
  receives play — previously every embedded iframe autoplayed simultaneously
  behind `opacity-0`.
- **`postMessage` targets real origins** (`https://www.youtube.com`,
  `https://player.vimeo.com`) instead of `"*"`.
- **Slide counter is padded dynamically** — 10+ slides no longer render as
  "010".
- **Dead loading skeleton removed** — the `isLoading` state could never become
  true (the server always provides initial slides).
- **Slider chrome is translated** (aria labels, resume button, audio toggle —
  new `hero.*` keys in en/bn/ar) and the brand name now comes from store
  settings instead of a hardcoded "Maison".
- **An intentionally emptied slider renders nothing.** Empty slide arrays from
  the API/cache are honored instead of resurrecting stale cached or demo
  slides; the DB-outage demo fallback (server-provided) still works.

## [1.3.81] — Footer Audit Pass: Honest Payment Badges, Link Hygiene, Cleanup

### Fixed
- **No fabricated payment gateways.** When `paymentBadgesConfig` is not
  configured — or intentionally emptied — the footer no longer renders the
  demo badge set (Visa, Mastercard, Amex, Apple Pay, Google Pay, PayPal,
  Klarna, Stripe) claiming support the store may not offer. Badges render
  only from the admin configuration; the whole payment row hides otherwise.
- **No dead social icons.** Social entries without a URL are dropped from the
  footer instead of rendering a clickable "#" that does nothing.
- **Custom icon/logo URLs may be relative.** The `http`-prefix guard on social
  icons and payment logos is gone — admin-configured `/uploads/…` paths now
  render their image instead of falling back to a vector or two-letter text.
- **Keyboard cleanup:** non-interactive payment badges and trust badges no
  longer carry `tabIndex={0}`, removing pointless focus stops.
- **Dead code removed:** the never-read `_mounted` state/effect and unused
  `useTheme` import in Footer.
- **Copyright year is hydration-safe** (`suppressHydrationWarning`) so a New
  Year server/client boundary cannot cause a mismatch warning.

## [1.3.80] — Header Audit Pass 2: Minor Polish

### Fixed
- **SearchModal live-result prices** now use thousands separators
  (`toLocaleString`), consistent with every other price in the theme.
- **SearchModal no longer reports "No exact match" while the catalog is still
  loading.** `ProductsContext` now exposes an additive `catalogReady` flag that
  flips once the first catalog fetch settles (live data or the honest demo
  fallback). Until then the modal shows "Checking the catalog…" (new i18n key
  `header.catalogLoading`, en/bn/ar) instead of a false negative for a query
  against an unloaded catalog.
- **MegaMenu dead data removed:** the unused `coverImage` field computed for
  every category entry no longer exists; the categories memo now tracks only
  the name and real count it renders.

## [1.3.79] — Header Audit Pass 1: MegaMenu Fixes, Honest Search, Keyboard Access

### Fixed
- **MegaMenu product thumbnails collapsed.** The middle-pane thumbnail used the
  non-existent `h-13` Tailwind class, so the image height collapsed to zero on
  Tailwind 3.4. Replaced with `h-12`.
- **MegaMenu showed a fabricated category count.** "View All {category}
  Products ({count})" and the middle-pane header displayed the length of the
  top-10 slice instead of the real category total. Both now use the real count
  computed from the catalog, matching the left pane.
- **MegaMenu hardcoded English and a hardcoded $150 threshold.** The concierge
  delivery line, "Concierge Desk ➔", "View Masterpiece Details ➔" and the
  empty-showcase hint are now translated (`megaMenu.conciergeDelivery`,
  `megaMenu.conciergeDesk`, `megaMenu.viewDetails`, `megaMenu.hoverToInspect`,
  en/bn/ar). The delivery threshold now reads the admin-configured
  `cartProgressBarConfig.tier1`, the same source the cart progress bar and the
  Atelier AI Curator use, instead of a hardcoded 150.
- **SearchModal fabricated popular categories.** When the catalog is
  intentionally empty the modal no longer renders fake fallback categories
  ("Sneakers", "Apparel", …); the card simply hides. Category chips now open
  `/shop?category=` (a filtered category view) instead of a full-text
  `?search=` query.
- **Mini-cart preview is keyboard-reachable.** The desktop hover popover now
  also opens on `focus-within`, so keyboard users tabbing to the cart button
  see the preview.
- **Escape closes the search modal and mobile menu from anywhere**, and both
  now trap Tab focus inside the dialog while open, via a shared
  `useModalKeyboard` hook.

## [1.3.78] — Wishlist Audit Pass 2: Ghost Items Filtered From the Live Catalog

### Fixed
- **Wishlist cards for products that no longer exist are hidden with an
  honest notice.** The wishlist persists in browser storage, so items whose
  products were removed from the catalog kept rendering — clicking one hit a
  404 page and "Add All To Bag" carted a ghost. The page now filters the
  saved list against the live catalog and shows a notice ("N saved items no
  longer available…") when something was dropped. While the catalog is not
  loaded yet, the wishlist renders unfiltered rather than vanishing behind
  an unknown filter — the demo-fallback policy stays intact. New i18n key
  `wishlist.unavailableNotice` (en/bn/ar).

## [1.3.77] — QuickView: No Fabricated Stock in the Default-Variant Fallback

### Fixed
- **The QuickView fallback variant no longer invents `stock: 35`.** When a
  product has no parseable variants, the modal synthesized a "Default"
  variant carrying a fabricated stock count of 35, which then rendered as
  "In Stock (35 Available)". The fallback now omits stock, so the existing
  honest resolution path takes over and the UI shows "Availability confirmed
  at checkout" — matching the app's honest-stock semantics used everywhere
  else.

## [1.3.76] — Wishlist Audit: Toast-Spam-Free Clear All, Honest Share

### Fixed
- **"Clear All" no longer fires a toast per item.** It previously cleared the
  wishlist by toggling every product individually, so each removal raised its
  own "Removed {title}..." toast on top of the final confirmation — 20 items
  meant 21 toasts. CartContext now exposes a bulk `clearWishlist()` (one state
  set, no per-item announcements) and the clear dialog is the only notice.
- **"Share Wishlist" now shares honestly.** The link was a shop search for
  the first wishlist item's title while the message claimed a full curated
  collection — recipients saw a single-product search. The share now points
  at the shop and the message itself lists the saved pieces (first five,
  ellipsized), so the recipient learns what the wishlist actually contains.
  The dead `_wishProductIds` variable is gone.

## [1.3.75] — Auth Pass 3: Session Revocation on Password Change, Reset Link While Logged In

### Added
- **Password changes now revoke all existing sessions.** The `User` table
  gained a `sessionVersion` counter (schema + migration + `database/schema.sql`
  shipped together); every password change — reset link or profile change —
  increments it. JWT sessions carry the version they were issued with; on the
  next session read the jwt callback detects the mismatch, marks the token
  revoked, the session callback returns an empty session, the middleware
  refuses revoked tokens on `/admin` routes, and the storefront client forces
  a clean sign-out. Until now a stolen session survived a password change.

### Fixed
- **The reset-password card now renders even when a session cookie exists**
  — a logged-in user opening a reset link previously saw the dashboard with
  the token silently ignored. After the reset, the version bump logs all
  sessions (including the current one) out, as it should.

## [1.3.74] — Auth Pass 2: Password Recovery, Provider-Aware Google Button, Branded OAuth Errors

### Added
- **Password recovery flow.** "Forgot password?" on the login portal sends a
  reset email through the admin-configured delivery provider (Resend/SMTP).
  Links (`/account?reset=<token>`) are single-use, expire after 30 minutes,
  and only the token's SHA-256 hash is stored (new `PasswordResetToken`
  table — schema, migration and `database/schema.sql` shipped together).
  The forgot-password endpoint answers identically for existing and unknown
  accounts, and checks email-configuration availability before the account
  lookup so missing email setup never leaks which addresses are registered.
- **Branded sign-in error page** (`/auth/error`, wired via NextAuth
  `pages.error`) for failed OAuth flows, including the "Google account not
  linked" case, replacing NextAuth's unstyled default page.

### Fixed
- **The "Continue with Google" button now renders only when the Google
  provider is actually configured** (`getProviders()` check) — previously it
  always showed and bounced unconfigured stores' visitors to a raw NextAuth
  page. The "Or Connect Via" divider hides with it.
- **Registration now caps the name field at 100 characters.**

## [1.3.73] — Login Audit: Honest Auth Error Codes, Query Forwarding, Autocomplete

### Fixed
- **Login failures now show the honest reason instead of a blanket "Invalid
  email or password."** NextAuth surfaces the `authorize` error message
  verbatim in `signIn`'s result, but the client ignored it — so a throttled
  account saw "wrong password". The credentials provider now throws stable
  codes (`LOGIN_THROTTLED`, `INVALID_CREDENTIALS`, `ACCOUNT_SUSPENDED`,
  `MISSING_CREDENTIALS`) and the client maps them to localized messages
  (new `account.auth.loginThrottled` / `account.auth.accountSuspended`
  keys in en/bn/ar).
- **`/login` forwards query parameters** — `/login?callbackUrl=/wishlist`
  previously dropped the callback on the redirect to `/account`; shared or
  hand-typed login links now keep their post-login destination.
- **Added `autoComplete` attributes to the auth form** (`email`, `name`,
  `current-password` / `new-password`) so password managers and browser
  autofill work correctly on login and sign-up.

## [1.3.72] — Category Audit Pass 3: Dead Metadata Removal, Unknown-Slug Recovery, Param Trimming

### Fixed
- **Removed dead metadata from the category route.** The route always
  redirects, so its `generateMetadata` (title, description, canonical)
  never reached any user or bot — and its canonical pointed at the decoded
  slug (`t shirts`) instead of the actual redirect target (`T-Shirts`).
  Canonical and social tags remain the responsibility of the `/shop`
  destination the route redirects to.
- **Unknown category slugs no longer dead-end on an empty shop page.** A
  typo or retired slug (`/category/sneakerz`) previously redirected to
  `/shop?category=sneakerz` and rendered "0 products". When the slug
  matches no live category, the route now redirects to the unfiltered
  shop, showing the full collection instead.
- **Trimmed shop category filter parameters.** Hand-typed URLs with spaces
  after commas (`/shop?category=Sneakers,%20Bags`) missed matches because
  entries kept their whitespace; parameters are now trimmed and empties
  dropped before filtering.

## [1.3.71] — Category Audit Pass 2: Canonical Category Resolution, Case-Insensitive Filters

### Fixed
- **Sitemap category URLs no longer land on empty shop pages.** The slug
  round-trip was lossy: sitemap emits lowercase slugs (`sneakers`) and
  hyphenated categories become spaced (`T-Shirts` → `t shirts`), while the
  shop's category filter matched exactly and case-sensitively — so every
  crawlable category URL filtered to zero products. The category route now
  resolves the decoded slug against the live catalog's category names
  (case-insensitive, hyphens and whitespace treated as equivalent) and
  redirects with the canonical name, restoring the original casing. The
  static demo catalog is only consulted when the database is unreachable.
- **The shop category filter is now case-insensitive**
  (`mode: "insensitive"`), so direct `/shop?category=...` links with
  different casing still match the catalog.

## [1.3.70] — Category Route: Crash-Safe Slugs, White-Label Metadata, Category Sitemap

### Fixed
- **Malformed category slugs no longer crash with a 500.** A URL like
  `/category/%zz` made `decodeURIComponent()` throw `URIError` and served
  an error page instead of the shop redirect. The slug decode now falls
  back to the raw slug, so visitors always land on the shop gracefully.
- **Category metadata resolves the white-label store brand** (from cached
  store settings) instead of the hardcoded "Maison Luxury", and now emits
  a canonical pointing at the filtered shop URL — consistent with the
  rest of the storefront.

### Added
- **Category URLs are now listed in `sitemap.xml`** (weekly, priority 0.7).
  Categories come from the live product catalog; the static demo catalog
  is used only when the database is unreachable, so an intentionally
  emptied catalog never resurrects demo categories.

## [1.3.69] — Account Audit Pass 4: Consistent Welcome Bonus on Google Sign-Ups

### Fixed
- **Google OAuth sign-ups now receive the same admin-configured welcome
  bonus as email registrations.** The NextAuth Prisma adapter's default
  `createUser` silently fell back to the schema's unrelated hardcoded
  `balance` default (150 credits) — so while the email registration API
  honored the store's wallet settings (bonus amount, or zero when the
  wallet is disabled), Google sign-ups always started with 150 credits
  regardless of configuration. A `createUser` override now applies the
  shared policy (bonus when the wallet is enabled, zero when not), and
  the wallet banner's promise holds for every registration path.
- The policy now lives in one place: a shared `getWalletRegistrationPolicy()`
  helper (`lib/wallet-policy.ts`) reads the store `statsConfig` with
  safe documented defaults (wallet on, 25 credits) and never throws on a
  database outage; the registration API reuses it instead of its own
  inline copy.

## [1.3.68] — Account Audit Pass 3: Per-Account Login Throttle

### Fixed
- **Credentials login now throttles per account, not just per IP.** The
  middleware already capped `/api/auth/callback/credentials` at 5 requests
  per 60 seconds per IP, but an attacker rotating IPs could still send
  unlimited password guesses against one account. The credentials
  provider now consumes a shared Redis-backed (with in-memory fallback)
  token per authorize call — 10 attempts per email per 15 minutes — and
  rejects further attempts with a clear retry message until the window
  resets. Registered as a new `loginEmail` limiter alongside the existing
  per-IP `login` limit.

## [1.3.67] — Account Audit Pass 2: Same-Origin Login Redirects, Honest Registration Toast, Localized Demo Access

### Fixed
- **Login redirects are now same-origin only.** The post-login
  `callbackUrl` was pushed verbatim, so `?callbackUrl=https://evil.com`
  or a protocol-relative `//evil.com` URL could bounce freshly signed-in
  patrons to an external site (open redirect). Only same-origin paths
  (`/…`, never `//…`) are honored now; anything else falls back to a
  normal refresh. The admin branch already enforced `/admin` and is
  unchanged.
- **The registration toast no longer promises a welcome bonus the
  register API would never grant** — when the wallet feature is disabled
  in store settings, the message drops the "with welcome bonus" claim.
- **One-click demo access is localized** (en/bn/ar): section header,
  both login buttons, the signing-in state, and the unavailable error
  previously rendered hardcoded English.

## [1.3.66] — Account Audit: Localized Dates, Honest Empty States, Profile Save Hardening

### Fixed
- **Order and "Member Since" dates now follow the active language.** The
  account dashboard hardcoded `toLocaleDateString("en-US")` in four places
  (server hydration + client refetch, profile + orders); Bengali and Arabic
  patrons now see localized dates via the shared `formatLocalizedDate()`,
  consistent with the blog and checkout.
- **A first-time patron no longer sees "No matching orders found."** An
  empty order history now shows a dedicated "No orders yet" state
  (localized in en/bn/ar); the search-miss message only appears when a
  search actually filters everything out.
- Order totals in the list now use the same `toLocaleString()` grouping
  as the fulfillment tracker (`$1,250` instead of `$1250`).
- **A failed profile save no longer kicks the patron out of edit mode** —
  the edit panel closes only after the API confirms the change.
- **Transient `blob:` avatar previews can no longer reach the database** —
  profile saves omit the image field while it is still a local preview
  URL, so the previously stored avatar is kept.

## [1.3.65] — Blog Audit Pass 3: Honest JSON-LD Dates, Payload Cap, Journal Pagination

### Fixed
- **JSON-LD no longer fabricates a publication date.** On the article page,
  static-fallback posts (DB outage) emitted `datePublished`/`dateModified`
  as "right now" on every request. The date is now resolved from the raw
  DB date or the fallback post's own date string, and omitted entirely
  when neither parses.
- **`POST/PATCH /api/blog` now caps `content` at 100,000 characters** —
  the same limit the translations path already enforced via
  `FIELD_LENGTH_LIMITS.content` — so both write paths are consistent.

### Added
- **Journal pagination on `/blog`.** The index previously capped at 24
  posts with no way to reach older articles. Pages of 24 are now served
  via `?page=N` with Previous/Next navigation (localized in en/bn/ar),
  canonical URLs follow the page, out-of-range pages clamp to the last
  real page, and a next link is only offered when one truly exists.

## [1.3.64] — Blog Quote Blocks & Correct Crawl URLs

### Fixed
- **Admin quote blocks now render in published articles.** The blog editor
  saves quote blocks as `"quote"`, but the article renderer only handled
  the legacy `"warning"` variant — quotes silently vanished from every
  published article that used them. Both types now render as a callout,
  and `RichDetailBlock` carries `"quote"` in its type contract.
- The blog editor's body field no longer advertises HTML — it renders as
  escaped plain text, so the placeholder now says exactly that.
- **`robots.txt` and `sitemap.xml` resolve their base URL from the actual
  request host** via the shared `getSiteBaseUrl()` helper — self-hosted
  and custom domains no longer emit `your-domain.vercel.app` crawl URLs
  when environment variables are absent.

## [1.3.63] — Blog Journal Integrity

### Fixed
- **The Share button now actually copies the article URL.** It used to show
  a "link copied" toast without ever calling the clipboard — readers
  thought they had shared while nothing was copied. A failure toast covers
  clipboard-denied browsers.
- **JSON-LD structured data is script-injection safe.** The serialized
  block escapes `<` so a blog title containing `</script>` cannot break
  out of the ld+json element.
- **The journal index caps its fetch at the latest 24 articles** instead of
  loading every post ever published.
- **An intentionally emptied journal renders an empty state** instead of
  silently resurrecting the static demo posts. The demo fallback still
  covers database outages only.
- **Article dates render in the active language** (Bengali / Arabic /
  English) instead of a hardcoded en-US format.
- **The journal index has a canonical URL**, and canonical/base URLs now
  resolve from the actual request host — self-hosted and custom domains no
  longer fall back to `your-domain.vercel.app` when env vars are absent.

## [1.3.62] — Refresh-Proof Checkout Form

### Added
- **The checkout form survives an accidental refresh.** The typed details
  (contact, shipping, payment fields, step position, applied coupon) now
  persist in `sessionStorage` and are restored on reload — previously a
  refresh at step 3 wiped everything and the buyer had to retype it all, a
  direct cart-abandonment cause. The key is session-scoped (dies with the
  browser session), validated on restore against corruption, and never
  stores fetched data such as gateways or wallet balance.
- The form resets automatically once the order succeeds, on both success
  paths (standard and Stripe return).

### Fixed
- The MFS panel no longer renders a ghost gateway selection when the admin
  deletes the selected gateway mid-checkout — the selection snaps to the
  first active gateway.

## [1.3.61] — Stripe Purchase Conversion & Collision-Proof Order IDs

### Fixed
- **Live Stripe orders now fire the purchase conversion.** Card and
  auto-EMI payments settled via Stripe never fired `trackPurchase`, so
  GA4 / Meta Pixel missed the most important e-commerce conversion. The
  checkout persists an order snapshot before the Stripe redirect, and the
  success return restores it, quotes the canonical order ID minted by the
  settlement route (`?oid=`) and fires the analytics event — with the
  Stripe session id as fallback transaction id for webhook-settled
  anonymous payments. One-shot query params are stripped afterwards so a
  refresh cannot double-fire.
- **The Stripe success screen now shows the real confirmation** (order ID,
  items, totals) instead of the generic thank-you message.
- **Order IDs are collision-proof.** The old `Date.now().slice(-5)` +
  3-digit random scheme cycled its time slice every ~100 seconds with only
  900 values — two concurrent orders could collide on the primary key and
  fail the insert. A shared `generateOrderId()` (base36 time + 6
  crypto-random characters) is now used by the client, `/api/orders` and
  the Stripe settlement.
- The "View in My Account" button is hidden for guest checkouts where the
  customer has no account to view.
- Submitting an MFS order after the admin deleted the selected gateway now
  snaps to the first active gateway instead of writing "N/A" metadata.

## [1.3.60] — Admin-Configurable BNPL EMI Banks

### Added
- **The BNPL "Bank Card EMI" issuer list is now managed from the admin panel.**
  Settings → Store Payment Methods Visibility Controller gained a
  "BNPL / EMI Card Issuer Banks" editor (one bank per line, max 20, sanitized
  server-side). The checkout EMI selector reads the configured list; the
  bundled six-bank list is only a fallback for stores that never configured
  one, and a stale persisted selection snaps to the first configured bank
  instead of pointing at a missing option.
- New `StoreSetting.bnplEmiBanks` JSONB column with migration
  `20260101040000_bnpl_emi_banks`.

## [1.3.59] — Checkout Order Identity & Metadata Integrity

### Fixed
- **The customer-facing order ID now matches the database.** The client used
  to mint its own `MS-XXXXX-XXX` ID for the success screen, analytics and the
  cardless WhatsApp contract, while `/api/orders` generated a different one
  and stored that — support could never find the order a customer quoted.
  The client now quotes the server-minted ID returned by the API.
- **Discount metadata survives order submission.** `buildPaymentSummaryExtra`
  accumulated `[BundleSavings]` / `[CouponSavings: …]` metadata and then the
  MFS / bank / BNPL branches overwrote the whole string with their
  `[Payment: …]` block — so invoice metadata never contained the coupon code
  or savings breakdown. The payment blocks now append instead of overwriting.
- The cardless split branch no longer emits two contradictory `[AdvancePaid]`
  fields: its down payment is already net of wallet credits, so the wallet
  deduction is only appended for other payment methods.
- The payment-method picker grid uses a static Tailwind class map — the
  interpolated `sm:grid-cols-${n}` class was never generated by the JIT, so
  the desktop grid silently stayed at 2 columns.
- The delivery-region dropdown's "No matching region found." message is now
  translated (en/bn/ar) and the dropdown closes on Escape.
- An applied promo coupon can now be removed from the order summary (✕ Remove).

## [1.3.58] — Checkout Actually Clears The Cart

### Fixed
- **The cart is now truly emptied after a successful order.** Both success
  paths (Stripe `?success=true` return and `/api/orders` completion) only
  removed the `maison_cart` storage key while the in-memory cart state kept
  every ordered item — so the bag still showed the just-ordered products,
  and the storage-sync effect re-saved them on the next cart change. Both
  paths now call `clearCart()`, resetting state and storage together.
- The free-gift tier-3 threshold in checkout is clamped to a positive
  number (same sanitization as the cart tier config), so a misconfigured
  store setting can never unlock the gift for every order.

## [1.3.57] — Cart Tier Config Sanitized

### Fixed
- **Admin-entered cart progress-bar tiers are now clamped** (in both
  `ProgressBar` and `cartCalculations`): tier values must be positive
  numbers (fallback to defaults otherwise) and the tier-2 discount is
  bounded to 0–100, so a misconfigured store setting can never unlock every
  reward, inject a >100% discount, or break the bar geometry — the same
  sanitization approach as the BNPL config.

## [1.3.56] — Catalog Price Is The Single Source

### Fixed
- **The remaining hardcoded `L → +$10 / XL → +$20` size surcharges are
  removed from `getCatalogBasePrice` and `getDynamicPrice`.** Catalog data
  (SKU → variant → base price) is now the only source of price everywhere —
  the PDP display price and the cart's recalculated price can no longer
  diverge for non-SKU L/XL items.

## [1.3.55] — Cart Honest Stock Completed & Localized Toasts

### Fixed
- **The last fabricated `35`-unit stock fallbacks are gone**: variant
  switching (`updateCartItemVariant`) and bundle add (`addBundleToCart`) now
  use the same honest `number | null` stock semantics — unknown stock never
  grants an allowance, only verified stock blocks a switch or caps the
  carried-over quantity.
- **The hardcoded `L → +$10 / XL → +$20` size surcharges are removed.**
  Catalog data (SKU/variant pricing) is now the single source of price;
  nothing is injected into the cart price from hardcoded demo logic.
- **All 8 remaining hardcoded-English toasts in the cart are localized**
  (en/bn/ar): bundle stock limit, wishlist saved/removed, variant
  out-of-stock, variant stock limit, merged-into-bag, selection-updated, and
  the personalized-items lock notice.

## [1.3.54] — Cart Drawer Honest Stock & Clear Cart

### Fixed
- **The fabricated `35`-unit stock fallback is gone from the cart** (quantity
  capping in `CartContext`, the checkout inventory guard in `CartFooter`,
  and the variant dropdown in `CartItemRow`). Unknown stock (missing or
  non-numeric data) is now treated as unknown — it never grants a fake
  35-unit allowance, never falsely marks variants as Sold Out, and only a
  real numeric stock caps quantities or blocks checkout.
- **The stock-limit toast is now localized** (en/bn/ar) instead of hardcoded
  English, and only fires on increments, so out-of-stock items can still be
  decremented.
- **Out-of-stock sizes are now disabled** in the in-cart size switcher,
  matching the color switcher's behavior.
- **"Clear Bag" uses a single `clearCart` state update** instead of looping
  `removeItem` once per item (one recalculation instead of N).

## [1.3.53] — Shop Search Fetch Race Fixed

### Fixed
- **Stale responses can no longer overwrite newer results.** Each search
  fetch now runs under its own `AbortController`: starting a new request
  (page click, filter change) aborts the previous one, aborted requests
  never touch state, and the loading flag is only cleared by the surviving
  request. Rapid page clicks or filter changes on a slow network keep the
  grid in sync with the selected page/filters.

## [1.3.52] — Shop Page/Limit Synced To URL

### Fixed
- **Browsing position now survives a refresh or shared link.** Page
  navigation previously never wrote `page` to the URL, so returning to
  `/shop` after paging to page 5 reset to page 1. Non-default `page` and
  `limit` (items-per-page) values are now synced to the URL, completing the
  read side introduced in 1.3.50. Guard refs ensure filter resets and
  page-size changes never fire redundant `router.replace` navigations.

## [1.3.51] — Shop Price Slider Commit Debounced

### Fixed
- **Dragging the price slider no longer fires a server request per tick.**
  Visual thumb position still updates instantly, but the parent
  `priceRange` commit is debounced by 350ms, so a drag (or keyboard run)
  produces one URL navigation and one results fetch instead of one per
  movement — matching the search input's debounce behavior.
- Price labels in the sidebar now format values with `toLocaleString()`.

## [1.3.50] — Shop Page Param Seeded From URL

### Fixed
- **Refreshing or deep-linking `/shop?page=N` no longer mismatches grid and
  pagination state.** `currentPage` is now seeded from the validated `page`
  URL param, so the highlighted page always matches the products shown.
- **The no-DB fallback path on the shop page now clamps `page`/`limit`** like
  the live search engine does, so `?page=99` shows the last real page even
  when the database is unreachable.

## [1.3.49] — Shop Pagination Clamp & Windowing

### Fixed
- **Out-of-range pages no longer show an empty grid.** The search engine now
  counts first and clamps `page` to `totalPages` before fetching
  (`lib/searchEngine.ts`), and the shop client clamps `currentPage` whenever a
  response reports fewer pages than the current page
  (`app/shop/ShopClient.tsx`).
- **Pagination row no longer overflows on large catalogs.** Page numbers are
  windowed (first … current ± 1 … last with gap markers) instead of rendering
  a button for every page.

## [1.3.48] — Shop URL Sync Debounced

### Fixed
- **Typing in the shop search no longer fires a server navigation per
  keystroke.** The URL-sync effect depended on the raw `searchQuery` and
  called `router.replace` — a full RSC roundtrip on this force-dynamic
  page (Prisma search + aggregates) on every keystroke, all wasted since
  the client keeps its own state. URL syncing now uses the 300ms-debounced
  search query, aligning it with the result fetch; shareable URLs are
  unchanged.

## [1.3.47] — Shop URL Parameter Hardening

### Fixed
- **Malformed shop URLs can no longer break the page.** The client-side
  filter state trusted URL params (`?minPrice=abc`, `?rating=xyz`,
  `?sort=hack`) without validation, which could render "$NaN", break the
  dual-range slider styles, produce an inverted price range with empty
  results, or trigger API 400 rejections that left stale data. Initial
  values are now validated and clamped: finite-check for prices with
  bounds clamping and a swap for inverted ranges, 1–5 range check for the
  rating, and an allowlist for the sort option (fallback "featured").

## [1.3.46] — QuickView Honest Rating & Stock

### Fixed
- **QuickView no longer shows a fabricated 5-star rating on review-less
  products.** The rating row (`product.rating || 5` with "(0 reviews)")
  is now hidden entirely when `reviewsCount` is 0, matching the PDP and
  shop-card behavior.
- **QuickView no longer fabricates stock.** The `soldLast24h ? 12 : 35`
  fallback lost its invented 35 — with no usable stock data the modal now
  shows an honest "Availability confirmed at checkout" (new
  `product.stockOnRequest` key in en/bn/ar) and keeps the buy buttons
  enabled (real stock is still enforced by the cart). The simulated
  `soldLast24h → 12` urgency path stays by design.
- **Malformed variant stock no longer renders "NaN Available".** The
  variant/SKU stock is now parsed with a `Number.isFinite` guard; a
  non-numeric value is treated as unknown instead of NaN.

## [1.3.45] — "Top Rated Only" Sort Requires Real Reviews

### Fixed
- **"Top Rated Only" no longer ranks review-less products first.** The
  sort ordered by the stored `rating` alone, so products seeded with
  `rating: 5.0` but `reviewsCount: 0` appeared above genuinely reviewed
  ones (e.g. a real 4.8★ with 50 reviews). When `sortBy === "rating"`,
  the search engine now also requires `reviewsCount > 0`, matching the
  option's label promise and the 1.3.44 filter fix.

## [1.3.44] — Shop Rating Filter Requires Real Reviews

### Fixed
- **The shop's minimum-rating filter no longer matches review-less
  products.** `executeScalableSearch` filtered only on the stored `rating`
  column, so a product seeded with `rating: 5.0` but `reviewsCount: 0`
  appeared under "4★+" — fabricated social proof. The filter now also
  requires `reviewsCount > 0`, so it only matches products genuinely rated
  by customers. As real reviews arrive, `/api/reviews` recomputes the
  stored rating and products re-enter the filter automatically.

## [1.3.43] — Shop Cards Honest Zero-Review Rating

### Fixed
- **Shop cards no longer show a fabricated 5-star rating on review-less
  products.** The shared `ProductCard` (grid) and the shop list-view row
  rendered a full five-star "5.0 (0)" widget for products with zero
  reviews — the serializer defaults `rating` to 5.0 at the data layer.
  Both now hide the star row entirely when `reviewsCount` is 0, matching
  the honest PDP behavior introduced in 1.3.40.

## [1.3.42] — Curator Welcome Message Variant-Awareness

### Fixed
- **The Curator's welcome message now quotes the selected variant's price.**
  The greeting hardcoded the base `product.price` while the answer logic
  (fixed in 1.3.38) is variant-aware, so opening the chat with a different
  variant selected showed a stale base price. It now uses
  `activeVariant?.price || product.price`.

## [1.3.41] — Curator Shipping Answer Uses Real Free-Shipping Threshold

### Fixed
- **The AI Curator no longer hardcodes the free-shipping threshold.** The
  shipping answer previously always quoted "$150" while the real threshold
  is admin-configurable via `storeSettings.cartProgressBarConfig.tier1`
  (the same config the cart progress bar uses). The Curator now parses
  that config (positive-number validated, 150 fallback) so the chat
  answer always matches the live store settings.

## [1.3.40] — Honest Zero-Review Rating

### Fixed
- **No fabricated 5.0 rating on review-less products.** Previously a
  product with zero reviews displayed a full five-star "5.0 (0 verified
  reviews)" widget. `useProductReviewsSummary` now returns `null` for
  `avgRating` when no real rating exists, and `BuyPanel` shows an honest
  "No reviews yet — be the first to review" message (new
  `pdp.noReviewsYet` key in en/bn/ar) instead of stars.

## [1.3.39] — Locale Dates, BNPL Input Clamps & Honest Stock Fallback

### Fixed
- **bn/ar delivery dates are no longer hardcoded to en-US.** The delivery
  estimate (`useProductDelivery`) and the zip/city check result
  (`useProductZipCheck`) now format dates in the active language
  (bn-BD / ar-EG / en-US), matching the weekday names already localized.
- **BNPL installment math can no longer receive invalid counts.** A new
  `sanitizeBnplConfig` helper (used by both `useProductPricing` and
  `ProductBnplModal`) clamps Klarna/Afterpay counts and EMI/cardless
  tenures to positive integers, so configs saved with zero, negative,
  fractional or NaN values via API or imported JSON fall back to defaults
  instead of producing negative installments or empty schedules.
- **No fabricated "35 units" for variant-less malformed products.** When a
  product has no variants and no usable stock data, the PDP now shows an
  honest "confirmed with our concierge at checkout" (new
  `pdp.stockOnRequest` key in en/bn/ar) instead of inventing a stock count.
  The simulated-urgency path (`soldLast24h`) is unchanged by design.

## [1.3.38] — AI Curator Variant-Awareness & Sizing Converter Polish

### Fixed
- **AI Curator is now variant-aware.** Price/old-price answers use the
  currently selected variant's pricing (`activeVariant` passed from
  `PdpModals`) instead of always quoting the base product price; stock
  answers read the active variant's stock first, then the first variant,
  instead of hardcoding `variants[0]`.
- **No fabricated stock counts from the Curator.** When stock data is
  missing or malformed, the Curator now answers honestly with a new
  `ai.resp.inStockGeneric` message (en/bn/ar) — no invented "12 pieces".
- **Sizing converter converts every measurement.** The cm toggle in
  `ProductSizingModal` previously skipped values ≥ 80; it now converts all
  numeric cells and skips mixed imperial notation (5'9"-style) instead.

## [1.3.37] — Digital Passport Fabricated-Data Fix

### Fixed
- **The Digital Passport no longer fabricates provenance.** Previously, a
  product without a passport config (or with fields left empty) rendered a
  fully invented certificate: a made-up manufacturing date, fictional
  artisan names ("Cobbler Sofia Neri", "Horologist Lucas Dubois"), invented
  factory locations, and a fake certification code impersonating a GOTS
  credential (`GOTS-AUTHENTIC-…`).
- The passport now renders **only admin-entered provenance values**:
  - No config, disabled, or no details entered at all → the section is
    hidden entirely (an empty certificate would be fabricated trust).
  - Missing individual fields → those rows are omitted from the passport
    card, the verified-provenance box and both certificate views (print +
    screen) instead of being invented.
  - The registration code falls back to an honest store-side reference
    (`MSN-<SKU>` or `MSN-<id>`) — no fake certification claims.
- **Admin save validation:** enabling the Digital Passport without at least
  one provenance detail now blocks the save with a clear toast, plus a live
  "Needs details" badge and warning in the product form.
- The SHA-256 provenance hash remains a real computation over actual product
  data and is unaffected.

## [1.3.36] — Spec Video Fallback Regression Fix

### Fixed
- **Spec-accordion videos with non-YouTube/Vimeo URLs no longer break.** The
  v1.3.35 `VideoEmbed` refactor sent unrecognized video URLs (neither a
  direct file, nor YouTube, nor Vimeo) to a malformed
  `player.vimeo.com/video/null` iframe. Any such URL now falls back to the
  native `<video>` player with the original URL, matching pre-refactor
  behaviour; only recognized embeds use iframes.

## [1.3.35] — Local QR Generation & Video Embed Resilience

### Fixed
- **QR codes are now generated entirely on-device.** The AR modal and the
  Share modal previously fetched codes from `api.qrserver.com` — a blocked or
  slow third-party API left the AR mobile hand-off QR blank and broke the
  share-QR download. Both now render through a new shared `QrCodeImage`
  component powered by the bundled `qrcode` package (`useQrDataUrl` hook):
  no network call, a branded pulsing placeholder while generating, and a
  muted fallback icon on failure. The share-QR download now writes the local
  data URL directly (no fetch/blob step).
- **Video embeds never render as dead black boxes.** A new shared
  `VideoEmbed` component wraps every third-party iframe (YouTube, Vimeo,
  Instagram, TikTok, Facebook in reviews; YouTube/Vimeo in spec accordions;
  direct MP4/WebM files keep the native player): a branded skeleton sits
  behind the frame until the provider paints, and a "Video not playing?
  Open it directly" pill links to the source platform so the review or spec
  video is always reachable even when embeds are blocked.
- New i18n strings in all three locales (en/bn/ar): `pdp.videoLoading`,
  `pdp.videoWatchDirect`; removed the now-unused `pdpMod.share`
  QR-download placeholder strings.

## [1.3.34] — 360° View & Web-AR Reliability Fix

### Fixed
- **`<model-viewer>` no longer loads from `ajax.googleapis.com`.** The AR
  modal injected the library from a Google CDN at runtime with no failure
  handling — a blocked or slow CDN meant the custom element never upgraded,
  no `load`/`error` events ever fired, and the "Rendering 3D WebGL Mesh..."
  poster spun forever. The library is now a bundled npm dependency
  (`@google/model-viewer@^4.4.0`) loaded through a new shared
  `useModelViewer` hook with a 10s timeout, and a library-load failure
  renders a retryable error UI. `three` is added alongside it to satisfy
  model-viewer's peer dependency.
- **360° viewer no longer shows mock product photos.** When a product had
  fewer than three frames configured, the viewer silently fell back to
  hardcoded Unsplash photos of *different* products (or a single repeated
  image). It now only ever renders frames uploaded for that product and shows
  an honest empty state when none exist.
- **Frame verification during preload:** broken frame URLs are dropped from
  the rotation (so a dead image never appears mid-spin); if fewer than two
  frames verify, a retryable error state replaces the spinner. A 12s preload
  timeout guards against hanging requests.
- **Admin save validation:** enabling 360° with fewer than 2 image frames now
  blocks the save with a clear toast, plus a live "Needs 2+ frames" badge and
  warning in the product form.
- New i18n strings in all three locales (en/bn/ar): `viewer.preloading`,
  `viewer.noFramesTitle`, `viewer.noFramesHint`, `viewer.framesError`,
  `viewer.retry`, `pdpMod.ar.viewerError`, `pdpMod.ar.viewerLoading`.

## [1.3.33] — GPS Map Reliability Fix

### Fixed
- **Leaflet no longer loads from the unpkg CDN.** The sourcing map (PDP) and
  the store-stock modal map previously injected `leaflet.js`/`leaflet.css`
  from `unpkg.com` at runtime — when that CDN was blocked, throttled or slow
  (a common failure outside US/EU regions), the map never initialized and
  stayed on an infinite "Loading…" spinner. Leaflet is now a bundled npm
  dependency loaded through a new shared `useLeaflet` hook with a 10s timeout.
- **Graceful failure UI:** if the map library still cannot load, both maps
  render an on-brand fallback with a Retry button instead of a spinner that
  never resolves.
- **`invalidateSize()` sync:** a `ResizeObserver` (plus a post-init settle
  tick) now keeps the Leaflet canvas in sync with its container, eliminating
  grey/misaligned tiles after modal open animations, PDP band reflows or
  viewport/orientation changes.
- New `passport.map_error`, `passport.map_retry`, `pdpMod.store.mapError` and
  `pdpMod.store.mapRetry` strings added to all three locales (en/bn/ar).

## [1.3.32] — Final Audit Polish (Docs Accuracy + Container Sweep)

### UI
- Wishlist and Account containers unified to `PAGE_CONTAINER` — every
  customer-facing page now shares one width source; edges no longer shift
  between any two pages.

### Documentation
- `HowToSetup.md` corrected: only the buyer-facing integrations (Stripe,
  Google OAuth, email, Telegram) are admin-configurable from
  **Admin → Settings**; Supabase storage, Upstash Redis and the auth/encryption
  keys are deployment infrastructure that stay in `.env` only.

## [1.3.31] — Editorial Pages & Focused Checkout Polish

### UI
- **About page:** container unified to `PAGE_CONTAINER` (1440px xl / 1520px
  2xl). The brand-pillars section now renders as a viewport-wide muted band —
  elevated card background with hairline borders — so the story page carries
  the same contract — expand rhythm as the storefront and product page.
- **Blog index:** container unified to `PAGE_CONTAINER`, aligning the journal
  grid's edges with every other page. The article reading page keeps its
  deliberate `max-w-3xl` editorial measure.
- **Checkout:** new `FOCUSED_CONTAINER` constant (`max-w-6xl`, same gutter
  scale) — a deliberately narrow, conversion-focused canvas that keeps the
  buyer's attention on completing the order instead of the wide storefront
  grid.

## [1.3.30] — Premium Luxury Home & Shop (Site-Wide Container System)

### UI
- **New site-wide `PageContainer`** (`components/ui/PageContainer.tsx`): one
  `PAGE_CONTAINER` constant (1440px on xl / 1520px on 2xl, luxury gutters on
  every screen) plus a reusable `PageBand` full-bleed section component. The
  PDP `PdpBand` now delegates to it — one edit retunes width across the site.
- **Home page unified:** all section containers (Best Sellers, Categories,
  Flash Sale, Trending Now, New Collection, Lookbook, Stats Counter, Press
  Logos and the loading skeletons) previously used four different
  max-width/padding recipes, so content edges jumped between sections. All now
  resolve through `PAGE_CONTAINER`, aligning their edges with the shop and
  product detail pages.
- **Full-bleed editorial bands on home:** Testimonials, Journal and the UGC
  gallery now render as viewport-wide muted bands (elevated card background +
  hairline borders) with their content still aligned to the page grid — giving
  the homepage the same contract — expand rhythm as the product page. The hero
  slider was already full-bleed and is untouched.
- **Shop page unified:** the main container and its loading skeleton use
  `PAGE_CONTAINER`, so PDP ⇄ Shop ⇄ Home transitions no longer shift edges.

## [1.3.29] — Premium Luxury Product Detail Page (Desktop Layout)

### UI
- **Generous gutters, wider on large monitors:** the PDP container steps up
  from `max-w-7xl` to 1440px on xl and 1520px on 2xl screens. The luxury
  whitespace rhythm is preserved on every display while 1920px+ monitors no
  longer read as a narrow column.
- **Full-bleed editorial bands:** the six below-the-fold feature modules
  (Mix & Match, Product Passport, Sourcing Map, Co-Shopping Lounge, related
  carousel, Recently Viewed) moved out of the constrained container into
  viewport-wide bands via the new shared `PdpBand` component. Each band keeps
  its content aligned with the top grid through the shared `PDP_CONTAINER`
  constant, and alternating `muted` tones (elevated card background with
  hairline borders) give the page a deliberate contract — expand rhythm.
- Module-level `border-t` / `mt-*` / `pt-*` separators were removed from the
  six PDP-only modules; band padding now owns the vertical rhythm in one place.
- The buy panel was already sticky on desktop; the top grid remains constrained
  so gallery and buy panel stay paired while editorial sections expand.

## [1.3.28] — Admin-Managed Google OAuth (Social Login)

### Feature
- The Google login credentials (`GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`) are
  now configurable from the admin panel (Settings → Google OAuth Credentials),
  closing the last integration that still required a code/env change. Database
  values take precedence over the legacy environment variables, so existing
  deployments keep working unchanged.
- New `googleAuthConfig` JSONB column on `StoreSetting`
  (migration `20260101030000_google_auth_config`); the client secret is stored
  AES-256-GCM encrypted and only ever echoed back masked.
- The auth route handler (`/api/auth/[...nextauth]`) now resolves the NextAuth
  options per request through `getAuthOptions()`, so saved credentials go live
  without a redeploy; a 30s TTL cache keeps session traffic off the database.
  The Google provider is only registered when both credentials are present, so
  unconfigured deployments never expose a broken "Continue with Google" flow.
- New `POST /api/admin/settings/test-google` smoke test (admin-only): probes
  Google's token endpoint and distinguishes a rejected client pair
  (`invalid_client`) from accepted credentials.
- Settings UI: new "Google OAuth Credentials" accordion section with the
  authorised redirect URI (`{origin}/api/auth/callback/google`), masked secret
  input and test button, wired through the per-section hook
  `useGoogleAuthSettings` like every other settings block.

### Documentation
- `CLAUDE.md` route-handler counts updated to 44; `.env.example` notes that the
  admin panel is the preferred configuration surface for Google sign-in.

## [1.3.27] — Audit Hardening (Database Rules, Authorisation, Build, Dependencies, Completeness, Secrets, Structure)

### Structure (component hygiene)
- `components/admin/SettingsTab.tsx` is now a composition shell (audit finding
  5.4): the 41 section-level `useState` hooks and their `storeSettings`
  hydration moved out of the tab into per-section hooks under
  `hooks/admin/settings/` — `useEmailSettings`, `usePaymentSettings`,
  `useTelegramSettings`, `useSocialToastSettings`, `useDeliverySettings`,
  `useBespokeSettings`, `useBankWireSettings`, `useWalletSettings`,
  `useLanguageSettings`, `useCurrencySettings` and `usePaymentMethodSettings`.
- Each hook owns its state, its hydration from the stored settings and its
  payload slice for the `PATCH /api/admin/settings` submit; the three secret
  sections declare their fields through `pickSecretFields()` inside their own
  hook, so the tab shell never touches secret config state.
- Save orchestration extracted into `useSettingsSave` (saving flag + PATCH
  call); the tab shell keeps only the accordion state, the parent-owned
  hydration effect (cart progress and campaign timers) and the test/master
  submit handlers that compose the hooks.
- Behaviour preserved: all 31 suites / 287 tests, `tsc --noEmit`, `eslint
  --max-warnings 0` and a full `npm run build` pass unchanged.

### UI
- The admin support modal (and any PWA-facing version string) now shows the
  real released version: `next.config.js` inlines `package.json`'s version as
  `NEXT_PUBLIC_APP_VERSION` at build time and `AdminSupportModal` renders it,
  replacing the hardcoded `MAISON v1.0.0 Production` literal that drifted
  behind every release.

### Documentation
- New reference docs: `docs/api-reference.md` (checkout & webhook endpoints,
  including the Stripe success ownership binding), `docs/deployment.md`
  (Vercel/VPS/Docker operational notes) and `docs/erd.md` (all 28 Prisma
  models, the nine enforced foreign keys, indexing summary with the trigram
  GIN indexes).
- New `CLAUDE.md` guide for AI coding tools (43 route handlers, conventions,
  commands, testing notes).
- New `docker-compose.yml` (app + PostgreSQL 16, database port bound to
  `127.0.0.1` only, required `POSTGRES_PASSWORD`); `.env.example` documents
  `POSTGRES_USER`/`POSTGRES_PASSWORD`/`POSTGRES_DB` and HowToSetup §9 covers
  the Compose path.

### Database
- New `database/seed.sql`: idempotent plain-SQL demo seed (settings, coupons,
  demo accounts, 6 products, sample orders/items/payments) for demo
  deployments, loadable after `database/schema.sql` via `psql`.
- The file carries a prominent DEMO ONLY header (it unconditionally creates
  the known-password demo accounts that `scripts/seed.ts` gates behind
  `DEMO_MODE`), stores credentials only as bcrypt hashes, uses the app's
  normalised `size: "Standard"` values in `orderItems`, and is guarded by
  `__tests__/unit/seedSqlGuard.test.ts`, which fails the build if plaintext
  credentials, live-secret-shaped tokens, unknown columns or wrong FK insert
  order ever land in it.
- HowToSetup §6 documents the SQL seed path and its demo-only warning.

### Secrets & credentials
- Test fixtures renamed so secret scanners no longer flag them as realistic
  candidates: `re_secretkey42`/`re_env_key`/`re_db_key` → `test-key-not-real*`,
  `e2e-token` → `test-token-not-real`, `sk_live_*` fixtures → `sk_test_fixture*`,
  `whsec_new` → `test-webhook-secret-value` (audit finding 1.4).
- Repo-wide scan re-run for live-credential patterns (`sk_live_`, `pk_live_`,
  `whsec_`, AWS key ids, private keys, credentialed connection strings) —
  no hits outside placeholders and the live-mode detection logic itself.
- Findings 1.1–1.3 were already resolved in v1.3.26 and re-verified here:
  `.env.example` ships empty `DEMO_*_PASSWORD` placeholders, README carries the
  never-seed-demo-accounts production warning, and the demo provider is
  hard-disabled in production builds unless `ALLOW_DEMO_IN_PRODUCTION=true`.

### Completeness (requirement checklist)
- **R5 (auth on every mutating endpoint) fully verified and enforced**: all
  44 mutating handlers across 37 API routes audited — 11 admin routes use
  `requireAdmin()`, `/api/patron` uses the session-derived
  `getAuthenticatedPatron()` helper, public-by-design endpoints
  (`auth/register`, `checkout/stripe`, `coupons/validate`, `newsletter`,
  `contact`, `waitlist`, `orders`) are rate-limited, and the Stripe webhook
  verifies its signature. The audit matrix is documented in README.md and
  enforced by the new `__tests__/unit/apiAuthMatrix.test.ts`, which fails the
  build if an unguarded mutating handler is ever added.
- **R2 (no real credentials) verified**: `.env.example` ships empty
  `DEMO_*_PASSWORD` placeholders, `DEMO_MODE="false"`, production override
  flags `"false"`; no `.env` in the tree; README carries the prominent
  never-seed-demo-accounts production warning.
- **R3 (clean-machine build) verified**: CI applies migrations and
  `database/schema.sql` to empty Postgres 16 databases and runs lint + tests
  + a full `npm run build` on every push.
- **R6 (pinned dependencies, CVE-free) verified**: lockfile committed, exact
  pins throughout the security-critical set, `npm audit` clean (0
  vulnerabilities), documented in HowToSetup §10 and CHANGELOG.
- **R8 (working live demo)**: README's primary demo URL matches the audit
  entry; the URL was probed live (HTTP 200, correct title) with one-click demo
  access documented.
- Package bumped to **1.3.27**.

### Dependencies
- `@auth/core` override and direct dependency pinned to exact `0.41.3`
  (previously a caret range).
- `npm audit --omit=dev` and full `npm audit` verified clean: 0
  vulnerabilities across production and dev trees.
- `npm ls` verified: `zod` 4.6.7, `sharp` 0.35.6, `resend` 6.41.0,
  `stripe` 23.2.0, `@prisma/client`/`prisma` 5.22.0, `bcryptjs` 3.0.3 and
  `eslint` 9.39.5 all resolve to their declared exact pins.
- New "Dependency policy" section in HowToSetup.md: `npm ci` for installs and
  deploys, audit cadence before every release, exact-pin policy for
  security-critical packages, and the documented next-auth v4 → Auth.js v5
  upgrade plan (bcryptjs already on 3.x).

### Build reproducibility
- README now leads with the probed live demo URL
  (`maison-luxury-fashion-launchpad.vercel.app`); the `-one` deployment is
  listed as an alternate instance, and the one-click login link points at the
  probed URL.
- Dockerfile base image aligned to `node:20-slim` across all three stages to
  match the `.nvmrc` pin (20) and the documented Node 20.9+ prerequisite.
- Restored CI workflow `.github/workflows/ci.yml` — lint (ESLint 9 flat
  config), unit tests and a full `npm run build` (against an empty Postgres
  service) run on every push and PR.
- Verified `npm run build` completes from a clean checkout with no `.env` (the
  `scripts/safe-build.js` placeholder path) and `npm run lint` passes with the
  flat config.

### Authorisation
- `/api/checkout/stripe/success` now binds settlement to the caller: only the
  payer signed in with the checkout email (case-insensitive) or an admin can
  trigger order settlement from the success redirect; anonymous visitors are
  redirected without settling (the Stripe webhook settles guest orders).
- New unit tests cover the Stripe success ownership binding (anonymous,
  mismatched email, payer, admin, unpaid session) on top of the existing
  cross-user address and order-gate tests.

### Database access rules
- Every previously soft `productId` reference is now a real foreign key with an
  explicit `onDelete` rule: `Review`, `Question`, `Waitlist` and `UgcPost`
  cascade on product deletion; `OrderItem.productId` is `SetNull` so order
  history is retained. All are backed by existing indexes.
- The unused composite `title/sku/category` b-tree index is replaced by trigram
  GIN indexes on `title`, `sku`, `category` and `details`, matching the
  case-insensitive substring search in `lib/searchEngine.ts`.
- New migration `20260101010000_product_relations`; `database/schema.sql`
  regenerated to match.
- `/api/admin/seed` wipe + reseed now runs inside a single
  `prisma.$transaction` and requires an explicit `{ "confirm": true }` body
  flag (the admin UI sends it automatically).
- New CI workflow `.github/workflows/db-check.yml` applies the migrations and
  `database/schema.sql` to empty Postgres databases and fails on schema drift.
- New unit tests cover cross-user address access (403), order update admin
  gating (401) and the reseed confirmation/production guards.

## [1.3.26] — Audit Hardening (Security, AuthZ, Dependencies, Build)

### Security
- `.env.example` no longer ships demo passwords as defaults; `npm run seed`
  refuses to create demo accounts unless `DEMO_MODE=true` and generates random
  passwords when `DEMO_*_PASSWORD` is unset.
- The demo login provider is hard-disabled in production builds unless
  `ALLOW_DEMO_IN_PRODUCTION=true` is set explicitly.
- Password changes through `/api/patron` now require the current password.

### Authorisation
- New shared `requireAdmin()` guard (`lib/api/requireAdmin.ts`) is called at the
  top of every `/api/admin` route handler, independent of middleware.
- Session role/status/image are refreshed from the database through a 30s TTL
  cache in the NextAuth session callback, so demoted or suspended admins lose
  access without waiting for JWT expiry.

### Dependencies
- `@prisma/client` and `prisma` pinned to exact `5.22.0`.
- `stripe` upgraded 16 → 23; `apiVersion` now follows the SDK default.
- `zod`, `sharp` and `resend` exact-pinned to lockfile-verified versions.
- `bcryptjs` upgraded to 3.x (ships its own types).
- ESLint upgraded 8 → 9 with a new `eslint.config.mjs` flat config
  (`next/core-web-vitals` + `prettier` via FlatCompat).

### Build & Reproducibility
- Committed `prisma/migrations/` init migration and regenerated
  `database/schema.sql`; production deploys can use `prisma migrate deploy`.
- Restored `.nvmrc` (Node 20) and `.dockerignore`.
- README demo URLs aligned (app demo vs. product landing page) with an explicit
  warning never to seed demo accounts on a production database.

## [1.3.24] — Digital Product Passport & GPS Sourcing Map i18n

See [`README.md`](./README.md#-version-history--changelog) for the full 1.3.x
feature history.
