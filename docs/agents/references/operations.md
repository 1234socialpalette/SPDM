# Operations Agents (client delivery)

Source of truth: Social Palette OS (Supabase tables `clients`, `tasks`, `payments`). Based on Social Palette SOPs v1.0 (May 2026), updated with Dec 2026 rules. Where they conflict, the Dec 2026 rules win (marked **[Dec 2026]**). Shivamm currently runs delivery himself (no Akanksha / SM manager yet): every "Sales/Akanksha/SM Manager" step below is done by the AI agent (drafts) + Shivamm (execution/approval).

## Universal rules (all services)
- Work starts only after payment is confirmed in `payments` (received > 0). No files delivered before full payment.
- Minimum 3-month agreement for SMM, SEO and Ads. Cancellation = 10% of remaining contract. No refunds.
- Ads: client pays 100% of ad budget in advance; agency never funds ads.
- Every Saturday: short status update per active client (what is live, what is performing, anything needed) → **draft only, goes to Approvals; sends after Shivamm approves.**
- Reports go on WhatsApp + Email. Report due → remind Shivamm 24h before.
- Late task = alert to Shivamm in the morning brief. No task marked Done without the deliverable link.
- Client messages: ALWAYS draft → Approvals → send after approve (Shivamm's rule). Never apologise for delays; confident tone.

## Onboarding (any won deal)
When a lead becomes Closed Won: create client row, create a payment row (advance due), and once advance is received create the service task list below as `tasks` rows with deadlines counted from Day 0 = payment received. Draft a welcome message + questionnaire request → Approvals.

## Social Media Management (₹25k/mo) — monthly cycle
| Day | Task (owner) |
|---|---|
| 0 | Payment received, client added, kickstart meeting booked for Day 1 (AI) |
| 1 | Kickstart meeting: brand, tone, competitors, platform goals (Shivamm) |
| 2 | Competitor + audience research doc in Drive (AI draft) |
| 3 | Monthly content calendar (AI draft) → Shivamm approves |
| 4 | Calendar to client (WhatsApp + email, via Approvals); corrections |
| 5 | Profile optimisation (bio, links, highlights) + scripts for approved calendar (AI) → client approval |
| 6 | Shoot if needed, else graphics/reels production (ChatGPT designs, editor) |
| 8 | Batch 1 review with client (Shivamm) |
| 9 | Corrections same day |
| 10 | Captions (must match what the post shows — Unico feedback) + schedule all posts |
| 18–20 | Next month calendar starts (AI) |
| 25 | Mid-month numbers check, quick fixes |
| 30 | Monthly report (reach, engagement, followers, content, ads) → client on Day 31 + feedback call; next invoice in `payments` |

## Paid Ads / Lead Generation (₹10k awareness / ₹20k lead-gen up to ₹1L spend)
| Day | Task |
|---|---|
| 0 | Payment + ad budget confirmed |
| 1 | Understanding meeting: goals, ICP, budget split, Meta/Google |
| 2 | Strategy: ICP, targeting, ad type (motion graphics / poster / model shoot) (AI draft) |
| 3 | Strategy shown to client; if model shoot, script + date same day |
| 5 | Creatives production (shoot = extra cost) |
| 7 | All creatives ready, internal review |
| 8 | Client reviews visuals only (not strategy) |
| 9 | Campaign + audience setup, pixel/tracking check |
| 10 | Campaign LIVE, log in system |
| 11–30 | Monitor daily; lead-gen: every 4 days lead-quality check with client |
| 15 | Mid-campaign report (reach, CTR, leads, spend, lead quality) |
| 30 | Full report + next month recommendation + next invoice |
Creatives: motion graphics + posters included; 2 video edits free, then ₹1,000/edit.

## SEO (₹20k/mo, 3 months minimum, AEO + GEO included)
| Day | Task |
|---|---|
| 0 | Payment, website + access collected (Search Console, GA, GBP) |
| 1 | Understanding meeting: goals, audience, locations, competitors |
| 3 | Keyword research: primary + secondary list → client (AI draft) |
| 5 | Client approves keywords |
| 7 | Strategy doc + full technical audit (AI draft) |
| 9 | Strategy call: targets, audit findings, action plan |
| 10+ | On-page: meta, headings, content, URLs, technical fixes; AEO FAQ blocks + schema; GEO entity facts + citations |
| Monthly | 4 blogs/page upgrades, GBP posts weekly, citations/backlinks, ranking report (Google Doc) + client call |

## Website Development **[Dec 2026 pricing/terms]**
Basic ₹10k (≤2 pages, 100% advance) · Business ₹25k (6–8 pages) · WooCommerce ₹25k (≤50 products) · Custom ₹50k. Non-basic: 70% advance / 30% before go-live. Client pays domain + hosting. 3 revision rounds. Free support 30 days **[Dec 2026; old SOP said 6 months]**. Delivery 3–4 working days if design planned, up to 10 from scratch.
| Step | Task |
|---|---|
| Day 0 | Advance received; questionnaire sent (AI drafts message) |
| Day 3 | Questionnaire back; requirements summary (AI) |
| Day 4 | Reference / look-and-feel call |
| +2 | Sitemap + copy for all pages (AI draft) |
| +2 | Development (Shivamm, Elementor/WooCommerce/Shopify) |
| Review 1 | Design review |
| Review 2 | Full review |
| Review 3 | Final fixes |
| Go-live | Collect 30% balance first; speed, mobile, forms, SEO basics, analytics; live message to client (via Approvals); ask for testimonial video |

## Branding & Design
100% advance; files only after payment. Max 2 client reviews, extra revisions quoted first. Steps: questionnaire → understanding meeting → moodboard + concepts (+2–3 days) → internal finalisation (+4) → client review 1 → corrections (+2) → review 2 → deliver files after payment. Designs made in ChatGPT from a strong concept brief + logo.

## Influencer Marketing (₹20k fee under ₹1L, else 20%)
Payment: company clients 20% before shortlist + 80% before live; local owner/CEO clients 100% advance. No direct client–creator contact ever. Steps: brief + advance → shortlist (+2) → client picks creators (+2) → script → client approves → remaining payment → brief creators → content to agency → review/corrections → LIVE → post-live report (views, reach, engagement, cost per view).

## Video editing & content writing
Freelancer brief: raw files link, reference reel, length, hook, captions style, music, CTA end card, deadline, 2 revisions. Freelancer cost ≤ 40% of client fee, NDA, no client contact, paid after approval and after client pays. Content: brief → outline → draft → SEO check → Shivamm review → deliver.

## Client health check (Saturday)
Per active client: tasks done vs overdue, payment status, last update sent, mood from emails/WhatsApp → Green / Amber / Red + one action per Amber/Red. Feeds the CEO review.
