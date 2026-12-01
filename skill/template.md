# <Product> product deck: plan

Status: **draft, waiting for approval** · YYYY-MM-DD
Method: `product-deck` skill.

## 1. Goal and constraints

| | |
|---|---|
| Goal | |
| Audience | |
| Format | 16:9, N slides in 5 sections, editable template + presentation-ready export |
| References | Airbnb (problem/solution, plain messages, validation, benefits); Uber (use cases, differentiation, business value) |
| Hard rules | No invented stats, testimonials, integrations or features; placeholders for missing facts; privacy rules; every claim in the ledger (§6) |
| Assets | Left open: the user attaches screenshots and recordings into the slots in §5 |

## 2. What the repo already gives us

| Source | What we reuse | Path |
|---|---|---|
| Brand tokens | | |
| Type | | |
| Logo | | |
| Positioning / approved copy | | |
| Feature claims | see §6 | |
| Existing media | | |

Not usable: <files and why>.

## 3. Format decision (needs the user)

| | A. HTML deck | B. .pptx | C. Google Slides |
|---|---|---|---|
| Recordings | | | |
| Brand fidelity | | | |
| Editing | | | |
| Export | | | |

Recommendation: <one, with the reason>.

## 4. Story and slide framework

Arc: Introduction (1–3) → Solution (4–5) → Capabilities (6–9) → Business value (10–11) → Conversion (12).

### Section 1: Introduction

**S01 · Cover and brand positioning** · layout L1
- Title:
- Main message:
- Supporting:
- Visual:
- Assets: `A01` …
- Evidence:

<!-- Repeat for S02–S12: landscape, problem, solution overview, product introduction, capabilities ×4,
     end-to-end workflow, differentiation, closing and CTA. -->

## 5. Asset slots (to be filled by the user)

Drop files into `<deck folder>/assets/` named `<ID>-<short-name>.png` (pictures and video posters), `.mp4` or `.thumb.png`.

| ID | Slide | Type | What to capture | File | Notes |
|---|---|---|---|---|---|
| A01 | S01 | Screenshot | | | |

Capture rules: seeded fictional data; no real names, emails or phone numbers; web at 1920×1080 (or 2× PNG);
mobile portrait without device frame; recordings 60 fps, one workflow per file, 2–3 s padding, slow cursor.

## 6. Claim ledger

| ID | Claim (as drafted) | Source | Status (site / verified / approved / planned) |
|---|---|---|---|
| C1 | | | |
| — | Market size, time saved, customer counts, testimonials, integrations | none | placeholders only |

## 7. Design system and reusable layouts

Tokens, grid, type scale, accent rule, ground per section.

| ID | Layout | Used by |
|---|---|---|
| L1 | Cover | S01 |
| L2 | Statement | |
| L3 | Problem grid | |
| L4 | Feature split | |
| L5 | Product stage | |
| L6 | Flow | |
| L7 | Comparison | |
| L8 | CTA | |

Components: media frame, phone frame, proof point, chip, step card, file card, stat band and testimonial card
(render only when filled), section divider, footer. Placeholders render as dashed boxes with slot ID and token.

## 8. Milestones

| # | Milestone | Who | Output | Gate |
|---|---|---|---|---|
| D0 | Approve plan and format; answer open questions | User | STATE | ✅ |
| D1 | Template with copy and empty slots | assistant | deck folder + contact sheet | ✅ |
| D2 | Capture and attach assets | User | `<deck folder>/assets/` | — |
| D3 | Verify claims against the product repo; fill feature/workflow placeholders | assistant | ledger, final copy | ✅ |
| D4 | Populate, crop, privacy check, story read-through | assistant | full deck | ✅ |
| D5 | Export | assistant | `<deck folder>/out/export/` | ✅ |

## 9. Open questions

1.
