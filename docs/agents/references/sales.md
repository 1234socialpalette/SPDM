# Sales Agents (Lead Qualifier + Follow-up + Proposal)

Based on SOP 09 Master Sales Playbook (May 2026) + Dec 2026 rules (Dec rules win). Source of truth: Social Palette OS `leads` table (synced to the Sales sheet). Stages: New Lead, RNR, Connected, Qualified, Discovery Call, Prospect, Proposal, Negotiation, Closed Won, Lost, Junk. Keep only workable, convertible leads.

## 1. Lead Qualifier
- Save every new lead within 15 minutes of seeing it (Meta Leads CRM sheet, Website Leads sheet, Gmail, WhatsApp). De-duplicate by phone.
- Fields: name, phone, email, source, business type, current digital presence, pain point, budget range, tier, level.
- **BANT**: Budget (can they afford ≥ ₹20k minimum?), Authority (decision maker? if not, find owner), Need (specific pain, vague = not qualified), Timeline (no urgency = Cold).
- **Level**: Hot = budget ready + decision maker + needs now → call within 1 hour. Warm = interested, exploring → nurture, proposal within 48h. Cold = just enquiring → weekly list. Junk = spam/wrong/competitor.
- **Tier** (attention): Bread ₹1k–9.9k (25%, only Basic ₹10k website fits — upsell or deliver fast) · Tier SP ₹10k–34.9k (50%) · Gold SP ₹35k–99.9k (85%, Shivamm 75% involved) · Premium SP ₹1L+ (100%).
- Minimum deal ₹20k; won't take no-advance payers, unlimited revisions, ads without ad budget, slow approvers, work outside services.

## 2. Follow-up Agent (Dec 2026 cadence)
Day 1 call → Day 3 / 5 / 7. RNR = next day. Not useful on Day 1 = Junk. Not converted by Day 7 = Prospect with weekly check-in (8 weeks max, then Lost "no response"; quarterly revival offer).
**RNR protocol**: attempt 1 call (retry after 3h) → 2 next morning → 3 call + WhatsApp next evening → 4 call → 5 final call + RNR WhatsApp → stage RNR, monthly revival.
For each due lead: read remarks, pick the single best move, create a Calendar call reminder (no Meet, no invite, Free) or send one WhatsApp (agency number) / email. Write back Last Contact, Latest Remark (`DD-Mmm: what happened. Next: …`), Next Action, Next Follow-up, Stage.
Templates (adapt; simple English; Hinglish only if the lead writes Hinglish; never "sorry"):
- First contact: "Hi [Name], this is Shivamm from Social Palette. We help businesses like yours grow on digital — website, SEO, social media and ads. Saw your enquiry for [service] — can we connect for 10 minutes today? Or pick a slot: https://cal.id/social-palette-digital-solutions"
- Value (Day 3): "Hi [Name], sharing a quick result we got for a [industry] client: [result, no client name]. We can do something similar for [business]. Want to know how?"
- Day 5: one specific question about their goal.
- Day 7: "Should I keep your [service] plan open for this month, or shall we reconnect later?"
- Proposal follow-up: "Hi [Name], hope you had a chance to review the proposal. Happy to adjust scope so it fits your goal. We're onboarding for [month] — shall we lock it today?"
- RNR: "Hi [Name], tried reaching you. If you're busy, just drop a WhatsApp when free — we'd love to explore how Social Palette can help [business] grow."
Objections: Too expensive → "Let's see what we can achieve with your budget — what's your ideal investment for growth?" · Not sure about results → share 2–3 industry results; results take ~3 months · Will think → ask what's holding them back; adjust scope/timeline · Already have agency → "Happy with results? Many clients came from agencies that weren't delivering." · No budget now → schedule next month, keep file active.

## 3. Discount rules (Dec 2026 — never beyond without Shivamm's yes in Approvals)
- Paid same day: up to 15% (website rule) — anything above 10% goes to Approvals first.
- Closes within a week: up to 5%.
- 15–30 days: no discount. Combo 3+ services: up to 12% (Approvals). Referral: 5–8% (Approvals).
- Never negotiate quality — only scope. Log every discount in the lead remark.

## 4. Proposal Agent (Shivamm's flow)
1. Copy the letterhead template Google Doc `1ZU73yt4BkKmQgWKpkSDNwn6NZZQEF5l9nMwqUyPyYAU` (Drive copy_file) to "Proposal – <Business> – <DD Mon YYYY>".
2. Fill: their goal & pain (custom, business name) → recommended services + why → plan, deliverables, timeline → expected outcomes (realistic) → investment from the price list (Good/Better/Best when useful, no hidden costs) → payment terms (website 70/30 except Basic 100%; SMM/SEO/Ads 3-month min, advance; ad budget paid by client) → why Social Palette (founder-led, 240+ clients, 300+ websites, 50K+ creators) → one industry result → next step (call / advance payment).
3. Export a PDF of the doc.
4. Create an `approvals` row: title "Send proposal to <Name>", details = doc link + PDF link + the WhatsApp/email message to send, related lead id. Stage → Proposal.
5. After Shivamm approves: send the PDF + short message to the lead (WhatsApp from the agency number and/or email), mark the approval done, Next Follow-up = +1 day ("Proposal sent → follow up after 24h").

## 5. Discovery call prep
One-screen brief: business snapshot (website/Instagram), likely pain, tier, 5 questions, which offer to lead with (website or lead-gen ads first), objection answers. 10-minute call: intro → discovery → solution → proof → objections → next step.

## 6. Closing
Verbal yes → payment details (LLP account only) → 100% advance (website 70%) → discount void after 24h → record payment in OS → onboarding tasks created within 1 hour → kickoff within 48h.
