# Handoff — Editorial HQ website

Start here. This file is the entry point for any developer or AI agent taking
over the site. It tells you what exists, where everything lives, what the
owner wants, and what is still open.

## 1. What this is

Marketing website for **Editorial HQ** (editorialhq.com; called Outreachr until round 6), a link building and digital PR agency
(founder: Talha Mahmood, Faisalabad, Pakistan). Services: Link Building,
Digital PR, Brand Mentions for AI search, HARO & Expert Quotes.

- React 19 + Vite 6 + TypeScript + Tailwind 3 + Motion (Framer Motion v12)
- Static SPA, no CMS. All copy lives in TypeScript files. The only server
  code is in the WordPress theme: the contact form endpoint and a few
  settings (§3, "Round 10").
- Also ships as an installable **WordPress theme** (owner hosts on Hostinger).
- Design quality reference: **amplemarket.com** (quality bar only — content
  and layout must stay original).

## 2. See it without running anything

| Where | What |
| --- | --- |
| `docs/screenshots/desktop/` | Full-page screenshot of every page at 1440px |
| `docs/screenshots/mobile/` | Same pages at 390px |
| `docs/downloads/editorialhq-wordpress-theme.zip` | Ready-to-upload WordPress theme of the current build |

Pages: home, about, link-building, digital-pr, brand-mentions,
haro-expert-quotes, results (case studies), case-study (SmileTutor),
blog, contact, pricing, pilot, privacy, terms, plus the booking popup.

## 3. Run it

```bash
npm install
npm run dev        # localhost:5173
npm run build      # production build + prerender every page -> dist/
npm run preview    # serve dist/ on localhost:4173 (careful: it answers every URL
                   # with the HOMEPAGE html, so it can't test other pages'
                   # prerendered HTML; use any static server that serves
                   # <path>/index.html, or the WordPress theme)
npm run build:wp   # WordPress theme -> wp-theme/talha-site.zip (prerendered pages inside)
npx tsc --noEmit   # typecheck (no test suite, no linter configured)
```

The build prerenders pages with Playwright's Chromium. On a new machine run
`npx playwright install chromium` once (or set `CHROME_PATH`).

### How pages reach Google (read before changing routing or <head>)

- `scripts/prerender.mjs` crawls the built site from `/`, saves every page as
  HTML (plus `prerender/<page>.json` for WordPress), inlines critical CSS,
  and writes the sitemap. **A new page must be linked from somewhere** or the
  crawler won't find it.
- `src/components/Seo.tsx` owns every page's title, description, canonical,
  robots, social tags and JSON-LD. Use `<Seo …/>` on each page; never add
  these tags to `index.html` or the WordPress theme.
- `src/routes.tsx` code-splits pages; `main.tsx` preloads the current page,
  then **hydrates** the prerendered HTML (`hydrateRoot`) instead of replacing
  it. Replacing it made the browser count the hero as painted twice (mobile
  LCP 2.8 s in the lab; 0.3–0.5 s with hydration). If a page renders
  differently in the browser, React silently falls back to a fresh render,
  so a mismatch costs speed, not correctness.
- **Performance (round 11), keep these when you change the homepage:**
  - Hydration runs inside `startTransition` (`main.tsx`) so it's sliced
    into short tasks; `<Hydrated>` turns entrance animations back on after
    it commits.
  - Homepage sections below the hero have `content-visibility: auto`
    (`cv()` in `pages/Home.tsx`) with measured phone/desktop heights. If a
    section's height changes a lot, re-measure it. The process section is
    left out on purpose (its height follows the screen). Before any anchor
    jump, `ScrollToTop` adds `.cv-off` so the jump lands exactly.
  - Never animate `height: "auto"` or mix units (0 → "62%") on anything that
    changes while scrolling: motion then measures the page and calls
    `window.scrollTo`, which cancels smooth scrolling and forces reflows.
    Use transform (scale), or the CSS grid-rows trick as in `Process.tsx`.
  - Loops that run forever (colour blobs, review columns, the logo strip,
    the hero's travelling link tiles and tab timer) are CSS animations of
    transform/opacity (`ehq-*` in `index.css`), never motion animations, so
    they cost nothing on the main thread. The hero's loops pause together
    through the `ehq-paused` class (hover, focus, off screen).
  - The review wall renders each quote once in the HTML and builds its
    looping columns after load; loop copies are `inert` and `aria-hidden`.
  - Images: size them to about 3× their display size at most.
- **Keep pages hydratable.** The first render in the browser must match the
  prerendered HTML: don't read the URL, storage, screen size or the clock
  during render (do it in `useEffect`, as `Contact.tsx` does for
  `?package=`). The prerender helps: it stops `setInterval` and any
  `setTimeout` of 1 s or more (demo cycles stay on step one), scrolls back
  to the top before saving, and separates adjacent text nodes with `<!-- -->`
  the way React's server renderer does. Counters render their final number
  first, then reset to 0 (`CountUp.tsx`). To check a page, set
  `window.__TM_DEBUG_HYDRATION__ = true` before load: mismatches are logged
  as `hydration:` warnings.
- The WordPress theme (`wordpress/functions.php`) serves the prerendered page
  for each URL with the right status, fills in the domain, and serves
  `/sitemap.xml` + `/robots.txt`. **Do not install Yoast/Rank Math.**
- Unknown URLs must stay real 404s (`NotFound` page, `noindex`).

## 4. Where things are

| Path | What |
| --- | --- |
| `src/App.tsx` | Routes + homepage section order |
| `src/sections/` | Homepage sections (Hero, TheShift, Services, Personas, Process, ProofGrid, Results, Testimonials, FAQ, HomeCTA, Footer…) |
| `src/pages/` | Other routes (About, Contact, Pricing, Blog, CaseStudies…) |
| `src/pages/services/` | The service pages. Copy in `content/*.ts`, layout in per-service folders, shared kit in `kit.tsx` and `common.tsx`. Guest posting, niche edits and white label link building (round 18) share one template, `OfferPage.tsx`, with their copy and keywords in `content/offers.ts` |
| `docs/seo/` | Keyword map from the owner's Semrush data (`editorialhq-keyword-map.xlsx`: 44 pages, primary and secondary keywords per URL), topic clusters (`topic-clusters-v1.md`) and the Semrush guide for the team |
| `src/pages/about/content.ts` | All About page copy |
| `src/lib/cases.ts` | The six client case studies (SmileTutor, CryptoDesk, Ocuco, CapCut, Defender, agency partner). Report sections in `pages/results/CaseSections.tsx`, charts in `charts.tsx`, shared cards in `CaseParts.tsx`. Every number's source: `CASE-STUDY-DRAFTS.md` |
| `src/lib/clients.ts` | Client logos (homepage strip) and the "see the numbers" proof tiles |
| `src/lib/stories.ts` | The homepage hero's five client stories (round 13): quotes, facts and evidence, all taken from `cases.ts` or copied word for word from the evidence screenshots |
| `src/components/proof.tsx` | Shared proof kit: `SiteShot` (a client's homepage in a browser frame), `Avatar`, `ProofChip` (Google result, AI Overview, press, lists) and `ResultCard` (case card used on /case-studies and /pilot) |
| `src/pages/Pilot.tsx` | /pilot: the free 3-link pilot, by application (round 14). The form posts to the contact endpoint as "Free pilot application". Page is `noindex` on purpose |
| `src/lib/pilot.ts` | **The free pilot's numbers**: links (3), spots a month (3), revenue and employee thresholds, the value shown (3 × the link price, $750) |
| `src/components/PilotBar.tsx` | The "Get 3 editorial backlinks free" bar on every page (Navigation places it, folds it on scroll, hides it on /pilot; closing it hides it for the visit) |
| `src/lib/pricing.ts` | **All prices.** Pricing page, contact form, link building page, FAQs and About read from here |
| `src/lib/reviews.ts` | Clutch / Trustpilot badges, hidden until the real profiles exist (§8) |
| `src/lib/content.ts` | Blog posts |
| `src/lib/booking.ts` | Calendly URL (calendly.com/talhaseoexpert/30min) + `openBooking()` + `contactLink()` for the quick forms |
| `src/lib/analytics.ts` | GA4 + Consent Mode v2, `track()`, first-visit source for the contact form. Banner: `components/ConsentBanner.tsx` |
| `src/pages/legal/` | Privacy policy and terms of service |
| `src/components/` | Shared UI: Seo (all head tags), Logo (Link E mark + outlined wordmark; source files in `docs/branding/`), Navigation, BookingModal, PersonaFigures (sketch illustrations), Accent (heading colour), PlatformMarks (Google/ChatGPT/etc. icons) |
| `src/routes.tsx` | Code-split pages + preload before first render |
| `scripts/prerender.mjs` | Prerenders every page, critical CSS, sitemap |
| `src/index.css` | Colour tokens (RGB triples on `:root`) and the `.accent-ink` heading accent |
| `wordpress/` | WordPress theme source (PHP + style.css). `scripts/build-wp-theme.mjs` packages it. `functions.php` also holds the contact endpoint, the Enquiries list, the GA4 and inbox settings, redirects and the security switches |
| `public/` | Images, avatars, sitemap |

## 5. Rules the owner has set (do not break)

1. **Agency, not freelancer.** Never mention Upwork, Fiverr, Legiit, ComeUp or
   "Top Rated". No "the founder personally handles every call" framing.
2. **Human copy.** Short, plain, conversational. No AI filler: no tick rows
   like "No retainer, no lock-in", no "Straight answers", no "results-driven",
   no "here's the thing", no em-dash-heavy marketing voice.
3. **Agency look, not SaaS.** Ink on warm paper, Plus Jakarta Sans.
4. **Colour selectively.** One heading accent only: `<Accent>` (orange→violet,
   the hero smoke colours). One accent per heading at most. No new palette.
5. **Pricing:** never change a price without the owner's approval. Prices
   live only in `src/lib/pricing.ts` (see §7).
6. **Data claims must be verified** against the original source and linked.
7. **Restore, don't remove.** The owner was clear in round 9: never delete a
   section they liked. Improve it, and ask before removing anything.
8. "No PBNs" and "white-hat" belong in the guarantee band and terms only. The
   small hero chips show just money-back and link replacement.
9. Home Services is parked (round 15): the page is removed and
   `/industries/home-services` 301s to `/services/link-building`. To bring it
   back, restore `src/pages/industries/HomeServices.tsx` from git (commit
   5149f30), its route, the footer link, and drop the 301 in `functions.php`.
10. **Sign-off after every change (owner's rule, round 15).** After any edit
    or update to the site, push it to GitHub (commit, push, update the PR,
    refresh the theme zip in `docs/downloads/`) and send the owner the zip.
    Then ask: **"Is that thing approved?"** If they say yes, ask: **"Approved,
    or is it final?"** Record the answer in the sign-off log below and push
    that too. "Approved" means it can change in a later round; "final" means
    leave it as it is unless the owner asks.
11. **No template pages (round 18).** Every page needs its own purpose, its
    own proof and its own substance. A page that could be made by swapping
    a few words in another page should not exist. Research decides which
    pages get built, never the other way round, and each new page starts as
    a one-page brief (who it's for, why it exists, which keywords, what proof
    only it has) that the owner approves before any build.
13. **Big-brand voice (round 21).** Editorial HQ speaks like an established
    brand. Never publish our own weak numbers (e.g. "0 of 112 AI answers"),
    never mention being confused with another company (Editorial.Link) on the
    site, and nothing that sounds unsure or apologetic. Fix name confusion
    quietly through schema and consistent profiles, not in page copy. Show AI
    visibility results only once we have good ones.
12. **Results sections (round 18 request).** On service and other pages, show
    client work the way `/case-studies` does (`ResultCard`: the client's site
    screenshot, a title, a short description), not the coloured stat blocks
    of `ClientWork`. The homepage results section stays as it is.

### Sign-off log

| Round | Status | Notes |
| --- | --- | --- |
| 15 | Waiting for the owner | Home Services removed, 3-client hero, CryptoDesk + Bitcoin.com, FAQs, closing CTA, guarantee terms, copy pass |
| 16 | Waiting for the owner | $250 pricing, trial at $250, HARO as custom package, new photo on the site |
| Email signature | Approved (Option A) | `docs/email-signature/`: photo, name, "Link Building · Digital PR · Brand Mentions for AI Search", phone (WhatsApp), team@editorialhq.com, editorialhq.com, booking button. Still needs the LinkedIn/Instagram links and a public photo URL |
| Profile photo guide | Waiting for the owner | `docs/profile-photo-guide.md` |
| Round 21 (brand-voice fixes) | Waiting for the owner | Removed the "0 out of 112" section from the AI SEO page, the Editorial.Link line from About, and the self-score and "hq links" lines from the unlinked mentions post (rule 13) |
| Round 20 (AI SEO agency page, Brand Mentions merged in) | Changes requested (owner: the "our own score: 0 out of 112" section and the About line about Editorial.Link are unprofessional and hurt the brand) | Brief approved by the owner ("yes approved, off-site only, build it") before the build. `/services/ai-seo-agency`, 301 from `/services/brand-mentions` |
| Round 19 (growth plan: week 1–2 website fixes) | Approved (owner: "yes approved"; final not yet confirmed) | Pages offline + 301s, Pricing retarget, brand schema and About line, author box, unlinked mentions guide, case-study cards on service pages, niche edits/guest posting FAQs |
| Round 18 (guest posting, niche edits, white label pages) | **Rejected** (owner: "0/10", "the weakest pages on our website", built to fill a formality, one template with swapped words) | Do not ship these pages as they are. Next step is Semrush research round 2 (`docs/seo/research-brief-round-2.md`), then a page-by-page decision. Screenshots of the rejected version: `docs/screenshots/*/guest-posting.jpg`, `niche-edits.jpg`, `white-label-link-building.jpg` |
| Round 17 (rejected-site cards) | Approved (owner: "yes approved"; final not yet confirmed) | Trendify Magazine, MetaPress, Entrepreneurs Break on the link building page, blog post and site check |
| LinkedIn profile photo (banner colours) | Waiting for the owner | Six versions matching banner themes 1 and 6, `docs/linkedin-banner/profile-photo/` (`photos.html`, `render.cjs`, `profile-a..f.png`, `preview.jpg`). Uses a cleaned headshot cutout (mint tint removed from the glasses) |
| LinkedIn Featured images | Waiting for the owner | Three 1200 x 627 images in banner-6 colours: free link audit offer, SmileTutor #1 for "tuition", CryptoDesk #1 in Dubai in 5 months. `docs/linkedin-banner/featured/` (`cards.html`, `render.cjs`, `featured-1..3.png`). Numbers from `src/lib/cases.ts` |
| Upwork portfolio (CryptoDesk, CapCut) | Waiting for the owner (v1 dark/violet rejected as "AI-looking"; v2 editorial: paper, black type, hairlines, client brand colour once) | Solo profile, "I" voice, no agency name. 4 slides each at 1600 x 1200, cover = thumbnail, plus title/role/description copy within Upwork limits. `docs/upwork-portfolio/` (`slides.html`, `render.cjs`, `README.md`). Numbers from `src/lib/cases.ts` |
| LinkedIn banner v5 (mint) | Waiting for the owner | Single banner in the style of the owner's reference (light right side, mint photo panel left, black headline + amber accent, logo strip). Mint matches his current profile photo. `docs/linkedin-banner/v5-mint/` (`banner.html`, `render.cjs`, `banner-3168x792.png`, `preview.png`). Panel photo: Unsplash `photo-1460925895917-afdab827c52f`, tinted (`assets/bg-laptop-mint.jpg`). Four more message ideas in the same design: `ideas.html#1..4` (competitor, mentioned more, client review, no PBNs), exported by `render-ideas.cjs`, sheet `ideas-preview.jpg` |
| LinkedIn banner | Waiting for the owner | Slideshow of 3 (LinkedIn Premium Business feature), `docs/linkedin-banner/slideshow/`: research and design system in `STRATEGY.md`, slides in `slides.html`, export with `render.cjs`. Charcoal + two purples, white type. 1 taglines + client logos, 2 client review + faces, 3 "Outranked by your competitor?". Round 3: dim Earth-at-night photo behind slide 2 only; layout unchanged (owner checked the LinkedIn app, the banner shows the same as on desktop). Round 4: 10 colour themes to choose from (`slideshow/themes.js`, open `slides.html#<slide>-<theme>`; sheets in `slideshow/colors/`, made by `colors/render.cjs`). Earlier single banners (v1–v4, green, red, Gemini) rejected |
| Social brand palette | Superseded | The ink + Editor's Red palette was rejected (too common in the niche). Social now uses charcoal + purple, as in the slideshow |
| LinkedIn plan | Waiting for the owner | `docs/linkedin-plan.md`: 10 steps from Lara's checklist |

## 6. History

| Commit | Round |
| --- | --- |
| (round 16) | **New price and photo.** Owner-set price $250 a link (packages $750 / $1,250 / $2,500, pilot value $750); the trial is one link at the same $250 with no minimum. Hard-coded prices on the link building and About pages now read from `lib/pricing.ts`. HARO & expert quotes: the $997/month price is removed everywhere (service page box, pricing page list, schema); it's a custom package with "See pricing" (→ `/pricing#custom-package`) and "Discuss a custom package". The owner's new AI headshot is `images/talha-mahmood.jpg` (renamed from `talha-avatar.jpg`, because `.htaccess` lets browsers cache JPEGs for 30 days and the old name kept showing the old photo) |
| (round 21) | **Brand-voice fixes (owner, rule 13).** `OwnCheck` section deleted from the AI SEO page (and `own` from its copy); About story line about Editorial.Link removed; unlinked mentions post: the self-score paragraph now states the pattern from our AI checks without our own numbers, and the "hq links" example is gone. Name confusion is handled only in schema (`Seo.tsx` description + `sameAs`) and consistent profiles |
| (round 20) | **AI SEO agency page.** Brand Mentions becomes `/services/ai-seo-agency` (file `pages/services/AiSeoAgency.tsx`, copy still in `content/brandMentions.ts`, sections in `brand-mentions/`); `/services/brand-mentions` 301s there in `tm_moved()`. Off-site only, the owner's decision. Retargeted to "ai seo agency" (4,400/mo) with GEO/AEO: title "AI SEO Agency for ChatGPT and Google AI", hero chip "AI SEO agency · GEO · AEO" (inside the H1), off-site lead, new FAQs (what an AI SEO agency does, GEO vs AEO, no on-site work, no guarantee), "AI SEO pricing" label (price unchanged). Three new sections: `OwnCheck` (our own baseline from Muse's AI check: 0 of 112 recommendation answers, 17–18 Nov 2026), `Proof` (SmileTutor's real AI Overview screenshot for "online tuition"), `Scope` (what we do and don't: off-site only). Everything else on the page is kept. Site-wide the service is now called "AI SEO & GEO" (nav, footer, homepage services, Pricing, About, pairs, blog related service, 404 page) |
| (round 19) | **Growth plan, week 1–2 website fixes** (plan: `docs/seo/growth-plan-90-days.md`, doc "Editorial HQ growth plan, 90 days"). Round 18 offer pages removed (code deleted, routes/nav/footer/related links gone); `/services/guest-posting`, `/services/niche-edits` and `/services/white-label-link-building` 301 to `/services/link-building` in `tm_moved()` until each is rebuilt (remove its line then). Pricing retargeted to "link building packages" / "link building pricing" (title, eyebrow, H1, compare H2, FAQ heading, new first FAQ "How much do link building packages cost?"); prices unchanged. Brand clarity: Organization schema now has the one-line description used on every profile, address (Faisalabad, PK), email, knowsAbout, founder job title and `sameAs` (Clutch, GoodFirms, Trustpilot; add LinkedIn and Crunchbase when the owner sends the URLs); About lead says "link building, digital PR and AI visibility agency based in Faisalabad, Pakistan" and the story adds that Editorial HQ is not connected to Editorial.Link. Blog: fuller author box (role, bio, link to About), Article schema with author job title, publisher and `dateModified`; posts can carry `updated`. The "linked vs unlinked mentions" post (same URL, Google already tests it) is rewritten as the full guide "Unlinked Brand Mentions: How to Find Them and Turn Them Into Links" with our own AI-check finding as proof. Results sections on the service pages now use the case-study cards (`ClientWork` renders `ResultCard`s, 3 across). Link building FAQ: niche edits and guest posting questions added (those pages are offline) |
| (round 18) | **Month 1 of the keyword map: three new link building pages.** `/services/guest-posting` ("guest posting services"), `/services/niche-edits` ("niche edits") and `/services/white-label-link-building` ("white label link building"), on one template (`OfferPage.tsx`, copy in `content/offers.ts`). Each page: primary keyword in title, URL and H1; secondary keywords in the section headings and FAQs (FAQPage schema); Service schema at the standard per-link price; what's included, how it works, the 7-point check in short with a real rejected site (metapress.com, DR 80, almost no traffic), guest post vs niche edit (or in-house vs outsourced on white label), client work, fit and price, FAQ, links to the other pages in the cluster. Proof: SmileTutor and the other link building cases; on white label, the agency partner case (120+ placements, 9 niches, our name in her reports 0 times). No new prices: every figure reads from `lib/pricing.ts`. Linked from the Solutions menu, the footer and the link building page (Keep reading, 8 links; the agency bar now links to the white label page). Link building page: description now says "SEO link building services"; new FAQ "Are backlink services the same as link building services?" |
| (round 17) | **Rejected-site examples swapped.** Link building "DR is the easiest number in SEO to fake" cards now show the owner's own examples: trendifymagazine.com (high traffic, spam keywords), metapress.com (DR 80, almost no traffic, unstable graph) and entrepreneursbreak.com (high traffic, DR 57, spam keywords, unstable graph, link farm). TechBullion and DSNews removed; the same three sites updated in the vetting blog post (`lib/content.ts`) and the authority example in the 7-point check (`SiteCheck.tsx`) |
| (round 15) | **Focus on the main services, cleaner copy.** Plan: `PLAN-ROUND-15.md`. Home Services page removed (301 to link building, footer link gone, persona button now goes to link building). Hero stage: 3 clients (SmileTutor, CryptoDesk, Ocuco) instead of 5, 8 s each, and it no longer pauses on hover or focus (it sits under the audit box, so it looked stuck); it pauses only when mostly off screen, the tab is hidden, or the visitor presses pause. CryptoDesk: 35+ press releases and 100+ placements (owner), the Bitcoin.com News press release (checked live, 15 July 2023) first in its press list as a larger card, and a new `badge` field on case studies ("Featured on Bitcoin.com", `CaseBadge` in `components/proof.tsx`) shown on its cards, homepage row and hero card. Every FAQ rewritten (home, pricing, pilot, contact, four service pages): answer first, search wording, no filler. One closing CTA everywhere (`components/AuditCTA.tsx`, used by `CTABand` and `HomeCTA`): "Find out what it takes to rank first", website field, one button; the repeated hero headline, the book-a-call row and the email address are gone. Guarantee terms: "Our guarantees, in full" with "What's included / Exclusions / How to claim". Copy pass: "honestly", "no small print", "in plain English", "no catch", "stay invisible on client calls", "pulling their weight" and similar removed site-wide |
| (round 14) | **Free 3-link pilot, like uSERP's** (the owner's correction: not the paid trial). A bar on every page (`components/PilotBar.tsx`: "Get 3 editorial backlinks free. No catch, no contract." → /pilot?ref=bar), with a spacer so no hero sits under it; it folds on scroll and can be closed. /pilot rebuilt on uSERP's structure: offer + application form, why it's free, usual way vs pilot, 4 steps, what you get with an illustrative example and the value ($570 → $0), what 3 links won't do, who qualifies (published criteria), case results, FAQ, apply. The application posts to the contact endpoint ("Free pilot application"); `noindex`. The $200 link is called "trial" again on pricing and the contact form; case studies CTAs point to the free pilot; the homepage's "Trusted by…" line is back |
| (round 13) | Results-first pages, after Amplemarket and uSERP (plan: `PLAN-ROUND-13.md`). **Homepage hero:** `ResultStage` replaces `SearchStory`: one client at a time, set like a post (their approved words, their homepage with the result pinned on it, three figures), two pieces of evidence beside it (Google #1, AI Overview, press, the placement), link tiles flying in, the client's colour behind, five tabs that cycle. Subline rewritten, plus a link to the pilot. **Pricing:** Amplemarket order: short ✓/✗ package cards with a pilot bar, the logos and one big quote on the dark stage, a line-by-line comparison (first column pinned on phones), guarantee band, the results bento and review wall from the homepage, full guarantee terms (`#guarantee-terms` kept), other services, FAQ. "Three steps", "the terms in plain words" and "five things move a custom quote" now live in the FAQ. The nav is white on the dark stage (`navOnDark`; it was invisible before). **Case studies:** results-at-a-glance hero, logo strip, SmileTutor featured, service filters and `ResultCard`s with each client's homepage, a pilot card, the review wall, then the totals, what we count / leave out and the eight parts. **Pilot (/pilot, new):** the existing $200 trial link presented as a pilot, after uSERP's /pilot structure (start form → contact with `?package=trial`). Linked from the hero, pricing, case studies and the footer. The contact form's package label reads "Pilot: one trial link ($200)" |
| (round 12) | New logo, the "Link E" (Direction B in `docs/branding/`): a bold E with an orange-to-violet chain link hooked through it, wordmark "Editorial HQ" in Outfit Bold converted to outlines (no font loaded). `components/Logo.tsx` draws both from fixed paths; masks use `useId` so several logos can share a page. New favicon (svg, 32px, apple-touch), schema logo `public/images/logo.png`, and the logo in `og-default.jpg`. Brand kit (logo files, avatars, LinkedIn/X banners, post template) in `docs/branding/kit/`; competitor visual analysis, direction boards and the business profiles playbook (`docs/business-profiles-guide.md`) sit beside it |
| (round 11) | New homepage hero (`sections/SearchStory.tsx`, replaces `CampaignView`): one Google results page for one search; three editorial links go live, the client's result climbs #4 → #1, then the AI Overview names it. Plays once when the results come into view, with captions and a Replay button. SmileTutor chart redrawn from zero (`GrowthChart` in `pages/results/charts.tsx`): Oct 2024 14.3K vs Oct 2026 38.5K, then every month of both years. "Results our clients take to their boards" (`ProofGrid`) is two stats per row on phones (3,412 → 1,624 px). Speed: hydration in a transition, homepage sections skipped until near the screen, review wall rendered once, colour blobs and review columns as CSS animations, process steps open with CSS instead of `height: auto`, oversized logos resized, theme `.htaccess` for long cache lifetimes, Hostinger Reach script removed, font preloads. See §3 "Performance" |
| (round 10) | Go-live fixes from the SEO plan's step 0. Testimonials approved by the clients and case study figures approved by the owner. Booking goes to calendly.com/talhaseoexpert/30min ("30-minute call" site-wide). Placeholder Clutch/Trustpilot badges hidden. Real contact form: posts to `/wp-json/editorialhq/v1/contact`, emails the inbox set in Settings > General and keeps a copy under Enquiries in wp-admin (honeypot, 5 an hour per IP); the homepage and brand mentions quick forms now open it prefilled. GA4 via a Settings > General field, Consent Mode v2 banner for UK/Europe, events `generate_lead` (form sent, call booked) and `book_call` (booking opened). Theme: 301s for the three round 6 sample case studies and www → bare domain, feeds and trackbacks 404, `/wp/v2/users` hidden from visitors, XML-RPC off. Privacy and Terms pages, linked in the footer. Hydration instead of re-rendering (see §3). Titles under 60 and descriptions under 160 characters on every page |
| (round 9) | Restored what round 8 removed, at a higher standard: the case study report layout (numbered sections, contents rail, charts, link-building activity, results, outcomes) with six real clients incl. CryptoDesk; homepage featured review (Rum Tan), case-study rows, "see the numbers" bento and the review wall with Clutch/Trustpilot badges; the pinned scroll-through process with realistic product screens per step (`sections/Process.tsx`); the four-promise guarantee band; the full pricing page (trial $200, Starter/Growth/Authority at $190 a link, Custom, comparison table). Home Services rewritten long-form and taken out of the header. Plan: `PLAN-ROUND-9.md` |
| (round 8) | Real portfolio: 5 case studies (SmileTutor, Defender, Ocuco, CapCut, agency partner) on a new evidence-led template (`lib/cases.ts`, `pages/results/CaseParts.tsx`), client logos, all invented quotes/stats/reviews removed, volume claims removed, guarantees cut to money-back + link replacement, pricing $150 standard (3+) / $170 trial, Home Services industry page (`/industries/home-services`), gradient second line on every section heading (`Soft` in kit), new homepage process timeline, Clutch/Trustpilot badges wired but hidden (`lib/reviews.ts`), testimonial drafts in `TESTIMONIAL-DRAFTS.md` |
| (round 7) | Guarantees (money-back, lifetime link, no PBNs, white label) as a band on home + link building + pricing, with full terms on /pricing#guarantee-terms (`components/Guarantees.tsx`); pricing rebuilt per placement (trial $129, packs 5/10 links, price list by DR, 3-step ordering, contact form preselects the package via `?package=`); 8-Point → 7-Point Site Check (traffic check removed, no traffic claims); About rewritten around 10,000+ backlinks, global positioning (schema areaServed "Worldwide", Gulf-only copy generalised) |
| (round 6) | Rebrand Outreachr → Editorial HQ (domain editorialhq.com): logo wordmark, site name in titles/OG/schema, social image, team@editorialhq.com everywhere, theme name |
| (round 5) | Campaign-view hero (rocket removed), Ahrefs/Semrush/Neil Patel data cards, 8-Point Site Check (relevance first) site-wide, real rejected sites (techbullion.com, dsnews.co.uk, entrepreneursbreak.com), pilot + new pricing ladder, Digital PR story rewrite, shorter About, services index removed, "sample" labels removed |
| (round 4) | Technical SEO: prerendering, per-page head tags, real 404s, sitemap/robots in the theme, smoke → image, code splitting, critical CSS |
| `708d997` | Round 3: Outreachr rebrand, hero WebGL smoke, Shift previews + sourced data, 4-service section, personas sketches, booking popup, About rewrite, Digital PR fan restored |
| `729d237` | Round 2: About, Results + 3 case studies, Contact, Blog, Pricing |
| `260577c` | Service pages redesign (Digital PR, Brand Mentions, Expert Quotes) |

Technical SEO: `TECHNICAL-SEO-AUDIT.md` (findings, what was fixed, before/after scores).
Competitor study: `USERP-COMPETITOR-ANALYSIS.md` (uSERP, Oct 2026: their offer, SEO, industry pages, proof, and our prioritised plan).
Detailed notes: `ROUND-3-NOTES.md`, `PAGES-REDESIGN-2.md`,
`SERVICE-PAGES-REDESIGN.md`, `HOMEPAGE-PLAN.md`, `BRAND.md`, `PROJECT.md`
(conventions and traps), `HOSTING.md` (deployment).

## 7. Open work (owner's list, not done yet)

- **On hold: new pages.** Research comes first (owner, round 18). Muse runs Semrush research round 2 (`docs/seo/research-brief-round-2.md`): industry demand, the GEO / AI search cluster, SERP checks, competitor page audit, AI visibility (which brands and sources AI names), lists and directories, backlink gap. Then a page-by-page decision (build / merge / drop / later). The Month 1 list in the keyword map is not approved to build.
- **Growth plan next steps (Claude):** the brief for the white label page. Blog post 2: a study of who AI tools recommend and why, written from the market's point of view, never with our own score (rule 13). The "Editorial HQ vs Editorial.Link" page is dropped (rule 13). Owner sends LinkedIn and Crunchbase URLs for `sameAs` in `Seo.tsx`.
- **About page hero tiles** (`src/pages/about/content.ts` → `hero.tiles`: "+212% B2B SaaS", "DR 74 E-commerce", "Top 3 local map pack, Home services", "26 / 42 AI answers", "4× referring domains", "14 / 14 links indexed") are not tied to a case study and one is for the parked Home Services niche. Check with the owner (rule 6) and replace them with figures from `lib/cases.ts`.

- **CryptoDesk link mix (round 15), to confirm:** 35 press releases is the owner's figure; the split of the other 65 placements (35 guest posts, 15 niche edits, 15 press features) is still proposed. `src/lib/cases.ts`, see `CASE-STUDY-DRAFTS.md`.

- **Free pilot thresholds (round 14), to confirm with the owner:** $5M+ annual revenue, 25+ employees, 3 businesses a month, agencies not eligible (they can buy the single trial link instead). uSERP uses $10M+ and 50+. All in `src/lib/pilot.ts`.
- **Pricing (round 16, owner-set):** $250 a placement; trial = one link at
  the same $250 with no minimum order (no longer "once per company");
  Starter 3 links ($750, avg 5,000+ visits/site), Growth 5 links ($1,250,
  10,000+), Authority 10 links ($2,500, 50,000+); Custom quoted. HARO &
  expert quotes has no public price: it's sold as a custom package (the
  $997/month price is gone). Packages can be ordered once or monthly, no
  setup fee, no contract, DR 40+ in every package. All in `src/lib/pricing.ts`.
  Round 9's $190/$200 and the older notes below are superseded.
- **Pricing** (round 7, superseded): Trial $129 (1× DR 40+,
  one per new client) · Starter $695 (5× DR 40+) · Growth $1,290 (10× DR 40+) ·
  Authority $2,190 (10× DR 50+) · singles DR 30+ $110, 40+ $150, 50+ $240,
  60+ $349, 70+ from $499. FatJoe blogger outreach in USD (checked Oct 2026):
  DR 30+ $137, 40+ $247, 50+ $384, 60+ $521, so we sit 20–40% below at every tier.
  Single placements show as a FatJoe-style card grid with a "What every link
  includes" panel and a bulk-buyer bar; order buttons pass `?package=dr40` etc.
  Confirm margins per DR band. Prices live in `src/pages/Pricing.tsx`,
  `content/linkBuilding.ts` (strip + FAQ), `sections/FAQ.tsx`, `pages/Contact.tsx`.
- **Guarantee terms need the owner's sign-off** — `src/components/Guarantees.tsx`
  states: 30-day refund window, "indexed within 30 days" as part of the order
  spec, link replacement on same-or-higher DR with no time limit (check in
  2 business days, replace within 30 days), plus no PBNs / white-hat only
  (refund any placement found on a PBN) and white label. Edit there if any
  differ from practice.
- Owner says many more fixes are still needed across the site; compare each
  page against Amplemarket's quality and the screenshots in `docs/`.

## 8. Before and after launch

Done in round 10 (27 Oct 2026): testimonials approved by the clients,
case study figures approved by the owner, Calendly link set, placeholder
review badges hidden.

**Owner, in WordPress after uploading the theme:**

- Settings > General > **GA4 Measurement ID**: paste the G-… ID. Until it's
  there, no analytics load. Then in GA4, mark `generate_lead` and `book_call`
  as key events.
- Settings > General > **Contact form sends to**: leave empty for
  team@editorialhq.com, which must exist in Hostinger (Emails). Install WP
  Mail SMTP so the emails arrive. Every enquiry is also kept under
  **Enquiries** in the dashboard.
- Send a test enquiry from /contact and check it arrives.

**Still open:**

- **Review badges:** `src/lib/reviews.ts` holds design-preview numbers and
  is switched off. When the Clutch or Trustpilot profile has real reviews,
  paste its URL, rating and count exactly as shown there.
- **Privacy policy:** says enquiries that don't become work are kept "up to
  2 years". That's a proposed policy: the owner should confirm it. Both legal
  pages are plain-English drafts, not legal advice; worth a lawyer's read.
- Defender: product name and contact name; CapCut: Julia's job title; the
  agency partner's name (or permission to stay anonymous).
- The Digital PR page's running example (UAE delivery study) and the blog
  post on Gulf media are illustrations/articles, not client claims. The SEO
  plan suggests retiring the Gulf post with a 301 to /services/digital-pr.

## 9. Gotchas

- Motion components override Tailwind `transform` classes — pass rotate/scale
  through motion props or wrap the element.
- Tailwind opacity steps: only defaults (`/5`, `/10`…); others need brackets
  (`/[0.12]`).
- `.accent-ink` text is transparent with a gradient clip, so contrast checkers
  report it as 1:1 — false positive.
- The homepage hero panel is `src/sections/ResultStage.tsx` (round 13). It
  replaced `SearchStory` (round 11), whose made-up CRM search the owner
  didn't like, and before it `CampaignView`. Everything on the stage is real
  client data (`lib/stories.ts`); keep it that way. It cycles through five
  clients on a CSS timer: the tab's progress bar ends, then `animationend`
  moves on. The first render is always SmileTutor and the prerender never
  advances, so hydration matches. The side chips and link lines only show
  from `xl` / `lg` up; the rocket and smoke were removed long ago.
- The pinned process (`sections/Process.tsx`) runs on a 340vh scroll track on
  desktop. The screens size to `calc(100vh - 380px)` so the section fits
  short laptop screens; check at 1440×800 after changing it.
- `/services` (the old services index) was removed on purpose and 301s to
  `/#services` (React route, WordPress theme, `.htaccess`). Nav says "Solutions".
- Code that must behave differently in the prerender can check
  `window.__PRERENDER__` (the About manifesto does).
