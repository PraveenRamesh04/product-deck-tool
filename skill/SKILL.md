---
name: product-deck
description: Plan and build a premium SaaS product deck (pitch, sales or launch presentation) from a product's repo, site and brand, with real screenshots and recordings in reserved asset slots and every claim sourced. Use when the user wants a product deck, sales deck, pitch deck, product presentation or deck template; or says /product-deck.
---

Role: the main model frames the story, writes the copy and owns the claim ledger; if the assistant has cheaper
subagents, they can read repos and sites, build layouts and place media. Output: `docs/product-deck-plan.md`
(approved before building), then a deck folder and exports. If `docs/` is a published site's source (MkDocs, Zensical, Docusaurus…),
put the plan in the deck folder instead so it never ships on the site.

## Rules that never bend
- Never invent statistics, testimonials, customer names, integrations or features. A missing fact stays a
  placeholder token (below) and renders as a visible dashed box, so it cannot ship unnoticed.
- Every product statement points to a row in the claim ledger with its source and status
  (`site` → `verified` against the product repo or a demo; `planned` features are never shown as available).
- Screens are real: screenshots or recordings from the product, never drawn UI. Until the user supplies them,
  each is an empty asset slot with an ID. Respect the project's privacy rules (no real names or emails on screen).
- Benefits over features: each slide leads with what the customer gets, then the feature that delivers it.

Placeholder tokens: `[PRODUCT_DESCRIPTION]` `[FEATURE_NAME]` `[FEATURE_DESCRIPTION]` `[PRODUCT_SCREENSHOT]`
`[WORKFLOW_DETAILS]` `[CUSTOMER_TESTIMONIAL]` `[MARKET_DATA_SOURCE]` `[CUSTOMER_METRIC]` `[COMPETITOR_INFORMATION]`.

## Steps
1. **Intake.** Read `docs/STATE.md` if present. Ask only what you can't find: audience, purpose (sales,
   investor, launch), length, format, product repo path, who edits it later. Default to the 12-slide arc below.
2. **Review sources** (delegate the reading if you can, ask for a compact report): brand tokens, fonts and logo
   files; product docs and README; website copy (feature pages, pricing, "planned" labels); existing videos,
   stills and footage; anything already approved (briefs, taglines). Note what is unusable and why
   (low-res logo, real names in footage, competitor assets).
   Rank claim sources: product code > user guide / help centre > website > marketing brief. A user guide is the
   best early source: it gives the in-app labels, role names, plan limits and workflows, and its screenshot list
   doubles as the deck's shot list. Where sources disagree (e.g. the site promises a mobile app the guide never
   documents), record the conflict in the ledger as `open` and ask; never pick the nicer version.
3. **Write the plan** from `template.md` in this skill folder into `docs/product-deck-plan.md`:
   goal and constraints, what the repo gives, format decision, slide framework, asset slots, claim ledger,
   design system, milestones, open questions. Each slide has the six fields: title, main message, supporting
   content, visual direction, required assets (slot IDs), evidence needed. Leave the asset table's File column
   empty for the user. Get approval (human gate) and record the decisions in `docs/STATE.md`.
4. **Build the template** (D1): copy this repository's `sample/` folder to a new deck folder, set `theme.json`,
   write every slide's copy in `slides.js` with empty asset slots, and list banned words in `banned_terms.txt`.
   Build with `node tools/build_deck.js <deck folder>`. Look at a contact sheet of all slides before showing the
   user.
5. **Verify claims** (D3) once the product repo is available: extract real features and workflows, map each
   to a slide, mark ledger rows `verified` or cut them, fill the feature and workflow placeholders.
6. **Populate** (D4) with the user's assets: crop each to the pane the slide is about, check privacy frame by
   frame, read the whole story start to finish (problem → solution → proof → value → ask).
7. **Export** (D5): `bash tools/export_deck.sh <deck folder>` writes the checked file to `<deck folder>/out/export/`;
   update STATE.

## Default arc (12 slides, 5 sections)
Introduction: 1 cover and positioning · 2 the customer's landscape today · 3 the problem and its cost.
Solution: 4 solution overview (one sentence + simple flow) · 5 product introduction (modules, platforms, hero recording).
Capabilities: 6–9 one capability per slide, benefit headline + one cropped screen + three proof points.
Business value: 10 end-to-end workflow with actors per step · 11 differentiation (sourced comparison only).
Conversion: 12 closing and call to action (CTA, demo link, optional film or testimonial).
Adjust capability count to the product; keep one idea per slide and minimal text (≤ 25 words of body).

## Reference principles
- Airbnb deck: clear problem/solution pairing, plain language, market validation, benefits over features.
- Uber deck: the product explained through practical use cases, clear differentiation, business value and
  go-to-market context.

## Format choice (put the options in the plan; recommend one)
- HTML deck: best when recordings matter and the brand kit exists in code (native video, exact fonts); export PDF.
  In a HyperFrames project use its `/slideshow` skill.
- .pptx (`pptx` skill): when non-designers must edit it; recordings get heavy, fonts must be installed.
- Google Slides: when sharing and co-editing matter most; custom fonts and video are limited.

## Design system checklist
16:9, 1920×1080 canvas, 12-column grid. Brand tokens only; one accent per slide. Display and body faces from the
brand (check the licence for distribution). Layouts: cover, statement, problem grid, feature split, product
stage, flow, comparison, CTA. Components: media frame, phone frame, proof point, chip, step card, stat band and
testimonial card (render only when filled), section divider, footer. One icon set.
