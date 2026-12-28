# Reading evidence and validation

Review base `48503716a67727e5f94368b46c2245e435c137dd`. Traditional symbolism is interpretive. None of these checks establishes predictive accuracy or scientific confidence.

See the [follow-up numerical validation and gap table](strength-validation.md) for independent fixtures and platform results.

## Audit and implementation order

1. Trace the two entry points and preserve saved-profile inputs. Expo's `mobile/app/ai-prompt.tsx` previews one complete selected topic at a time. Its switches use `requiredSections`. When AI is enabled it redirects to `mobile/app/ai-chat.tsx`. Chat tile openings have no explicit question. Typed questions use a local English/Tamil classifier for up to three topics. The prior combined path could discard later topics' facts while leaving their headings. The separate Next.js site consumes mirrored calculations and has no corresponding AI screen.
2. Retain the astronomical pipeline and validate the existing engine. It already calculated unrounded longitudes, whole-sign houses, nakshatra and pada, aspects, combustion, retrograde, basic dignities, yogas, 20 divisional schemes, seven BAV rows and SAV, nested Vimshottari periods, slow transits, double transit and selected Tamil dosha exceptions. No reason to rebuild them or migrate stored birth records. Existing age and timing conventions remain in force.
3. Address defects and gaps before expanding interpretation. The prior exaltation check masked two degree-specific dignity ranges. Arudhas were absent. Chara ordering was private to the prompt and could assign tied planets arbitrarily. Strength totals used approximations. D9 repetition could appear confirmed even where houses were unstable. The same Mars check could be listed separately as both cancelled and absent. A snapshot reading could use a remedy from the current day.
4. Share deterministic evidence between platforms, then use a sector-specific checklist, compact shared chronology and preserve single-topic evidence. Check the copied Markdown and chat JSON paths separately. Test the renderer with controlled responses, including an invalid cross-topic timing ID.

## What the calculations mean

- Dignity uses half-open intervals. In Taurus the Moon now changes from exaltation to moolatrikona at 3°. Mercury in Virgo changes at 15° and 20° from exaltation to moolatrikona to own sign. The old sign-level classification remains when a divisional degree is unavailable. These are [BPHS 3.51–54](https://vedic-astro.s3.amazonaws.com/books/bhrihat_parasara_hora_shastra.pdf#page=5) ranges. This changes downstream dignity-based calculations on affected charts.
- The new shared `readingEvidence.ts` uses classical sign lords and zero-based signs. Project the house-to-lord distance again from the lord. When the result is the original sign use its tenth, and when opposite use its fourth. AL, A7 and UL project houses 1, 7 and 12 respectively. UL always uses 12 here. Other schools exist. See [BPHS 29.2–5](https://storage.yandexcloud.net/j108/library/hr6fkynz/Maharishi_Parashara_-_Brihat_Parasara_Hora_Sastra_%28Vol._1%29.pdf#page=295) and [the chapter 30 convention discussion](https://jatakaveda.com/library/teachers/parashara/significators-arudhas-and-argala/).
- The [seven Chara Karakas](https://www.manuallib.com/download/2023-10-20/Sri%20Hayagriva%20Kavacha%20Jnanamrita%20-%20A%20Manual%20of%20Jaimini%20Astrology%20%28Made%20Easy%29.pdf#page=31) use descending unrounded degrees within sign, Sun through Saturn. Ties leave the affected roles unassigned. No eight-karaka or node tie-break inference.
- The lord audit records natural relation to the host, actual houses owned, angular/trinal overlap, trines, 3/6/11, mixed or contextual roles. This is a limited [BPHS 34](https://lakshminarayanlenasia.com/articles/BrihatParasaraHoraSastra.pdf#page=49) classification, not a universal benefic or malefic verdict. Conjunction proximity uses same-sign angular separation in degrees, without an arbitrary intensity threshold.
- The existing six-part Shadbala estimate uses approximate solar time, whole-sign centers, simplified motion and aspect models. Bhava Bala combines estimated lord strength, whole-sign directional strength and net aspects. Both screens now disclose limitations. Neither total drives AI readings. Only the separately tested [Uchcha Bala component](https://storage.yandexcloud.net/j108/library/hr6fkynz/Maharishi_Parashara_-_Brihat_Parasara_Hora_Sastra_%28Vol._1%29.pdf#page=264) is shared with the prompt. It measures the shortest angular distance from deep debilitation divided by three, from 0 to 60 virupas. It cannot corroborate its own dignity independently.
- The evidence grade is an app heuristic for selected D1 lord conditions only. Count a distinct lord once per side. Own, exalted or moolatrikona supports, combustion or debility cautions. Both sides give mixed, two distinct on one side give strong support or caution, one gives weak and zero gives insufficient. This is neither an event score nor a percentage. Independent support is still required per claim. Cancelled Sevvai is inactive. The original Tamil exceptions and strict pair checks are preserved. No universal cancellation system for all schools is claimed.
- Existing raw Ashtakavarga uses seven planetary rows with eight reference points. Tests check row totals 48/49/39/54/56/52/39, each column sum and SAV 337. The follow-up independently checks all 672 table decisions and two worked charts. Reduced Ashtakavarga remains outside the calculation. Selected houses get lord BAV and SAV context and eligible slow transits carry available BAV. No reconstruction from missing values.
- The 16 classical schemes D1/2/3/4/7/9/10/12/16/20/24/27/30/40/45/60 and additional D5/6/8/11 remain available. See [existing conventions and Swiss fixture provenance](reading-engine-verification.md). A division now requires stability of all planetary signs at both five-minute endpoints, plus the existing ascendant margin and 30-second samples. A flagged division omits houses and is tentative only. D60 is suppressed unless stable. Sampling cannot prove the recorded birth time. Unknown or sensitive birth times use the limited path. Missing essential chart or period data gives an unclear response. No model-generated fallback chart.
- The current Mahadasha, Bhukti and Antaram use the requested snapshot. Only named windows with linked, distinct major and minor lords and at least 30 days of computed Jupiter/Saturn overlap are eligible. This existing rule signals activity, never the outcome. Raw transit or dasha dates are private. No wedding timing from pair checks. No timing for wellbeing, parenting or disputes. A provider's unapproved IDs are discarded before display.

## Coverage matrix

D1 houses below include signs, lords, placements, occupants and relevant planetary aspects. Every chart topic also gets the applicable dasha context. Divisions serve as checks only when available. Timing keys are narrower than descriptive houses and were not expanded just to obtain a date.

| Tile | D1 houses | Additional divisions or projection | Distinct full-reading concerns |
|---|---|---|---|
| Overall | 1,5,9,10 | D9, AL | Temperament, values, creative strengths, duties, recurring obstacles, habits and near-term priorities |
| Career | 10,6,2,11,7,9,12 | D10, D9, AL | Fields, talents, feedback, leadership, role changes, salaried work, freelance, enterprise, overseas skills and recognition |
| Business | 7,10,11,3,6 | D10, D9, AL | Service versus trade, customers, repeat work, partner roles, delegation, low-cost trials and cash flow |
| Wealth | 2,11,5,9,6,8,12,4,7,10 | D2, D9, D4 | Professional and business income, retention, reserves, debt, spending, shared obligations, property and uncertainty |
| Marriage | 7,2,8,12,5,11 | D9, UL, A7 | Personal choice, introductions, spouse tendencies, romance before and after marriage, trust, adult intimacy, communication, compatibility needs, household finances, family ties, stability, delays, precautions, cancellations and optional practices |
| Children | 5,9,2,11 | D7, D9 | Caregiving, encouragement, boundaries, learning differences, routines and sharing responsibilities. No reproductive predictions |
| Family | 4,9,3,2,8 | D12, D3, D4 | Parents, siblings, independence, emotions, social ties, caregiving, boundaries and shared resources |
| Health | None | None | General sleep, meals, movement, stress, practical alternatives, restarting habits and professional support |
| Education | 4,5,9,2 | D24, D9, D4 | Recall, comprehension, concentration, technical and creative skills, mentoring, study, research and credentials |
| Property | 4,11,2,12 | D4, D16 | Land, home, vehicle, staying versus moving, upkeep, renting, ownership documents and readiness |
| Foreign | 3,9,12,4,7 | D9, D4, D12 | Trips, relocation, work, study, return, home obligations, adjustment, support and isolation |
| Disputes | 6,8,12,3 | D6, D8, D30 | Escalation, duration, resource strain, written expectations, mediation and professional assistance |
| Spiritual | 9,12,5,8 | D9, D20, conditional D60 | Devotion, reflection, learning, service, teachers, consistency, pressure and voluntary practice |
| Upcoming periods | 1,7,10,11,6,8,12 | D9, D10 | Activated areas, current obligations, opportunities, competing demands, conflicting indicators, short and longer preparation |

## Prompt and screen comparison

The synthetic fixture uses 22 August 1996, 09:15 Asia/Kolkata, 13.08 N and 80.27 E. It is reproducible with `tsx scripts/show-prompt.ts marriage`. The original marriage prompt had five broad requests including a forced choice of marriage type. Its D7 was unrelated to the new adult relationship questions. The updated prompt adds six explicit concerns, removes D7, supplies H11 and private UL/A7, and treats a specific pair separately. The original copy format asked for at most two bullets per section. Chat capped lists at four. Both count caps are gone. The existing phone renderer, JSON field lengths, total payload protection and provider limits remain.

The copy flow previews each selected topic independently. A typed question remains focused. Chat retains each inferred topic's computed facts and divisions while sharing D1, evidence and chronology. Large legacy combined exports still trim by budget. Individual packets are the complete export path. Changing a topic never requires a new profile or database migration.

A local intercepted chat response rendered this **scripted layout example**, not a forecast or a model evaluation.

> Shared goals may help, but personal space could cause friction.
>
> **Cautions**
> Avoid assuming agreement about spending.
>
> **Favourable tendencies**
> Discuss family visits together. Agree on a savings routine. Check in about comfort and boundaries.
>
> **Timing**
> Jan 2027 – Jun 2027 — Review expectations together.

The app supplied the displayed months from the synthetic marriage window and discarded a career ID sent alongside it. For an unsupported subject the English wording is “not clear from supplied chart”. The Tamil equivalent is “கொடுக்கப்பட்ட ஜாதகத்திலிருந்து தெளிவாகத் தெரியவில்லை”. A model can still misinterpret natural language. Neither the instructions nor the defensive output checks prove that generated answers will cover every point, avoid every unsafe claim or be accurate.

## Reproduction

With both projects installed, use a local tsx runner from the repository root.

```sh
npm run vedic:check
for test in engine strength-reference chart-boundaries ephemeris-reference prompts reading-depth reading-response reading-ui porutham porutham-summary backup
do
  tsx "scripts/verify-$test.ts" || exit 1
done
npm run lint
node_modules/.bin/tsc --noEmit
(cd mobile && npm run lint && node_modules/.bin/tsc --noEmit)
(cd mobile && node_modules/.bin/expo export --platform web --output-dir /tmp/vinoli-web)
npm run build
```

For a UI smoke test serve the Expo web export with SPA fallback in an isolated browser. Use a synthetic profile, English interface and no API key. Visit `/ai-prompt`, confirm the local test location, select Marriage, deselect Overall, advance through Include and Copy and check the preview. For chat use a local intercepted custom endpoint with external traffic blocked, select Marriage, inspect the request for JSON instructions and UL/A7, and return the fixture above with one invalid career timing ID. No production provider or stored user profile is required.

## Validation record

- Engine suite passed 48,690 checks. All internal boundaries for 20 divisions, all 108 padas, 27 dasha starts and the 120-year horizon passed. Independent ephemeris fixtures passed 235 comparisons with maximum angular difference 0.018903° under the existing 0.02° tolerance.
- All 14 topic cases passed, including selection, age and evidence guards, unsupported timing, response grounding and the existing reading UI checks. The existing prompt matrix peaked at 3,599 estimated tokens against a 4,000 limit. The separate three-sector chat fixture used 3,420. These are sample estimates, not a proof for every combination of custom text and charts.
- Porutham, its summary suite (72 checks), backup, engine mirror, both TypeScript checks and lint passed. Expo web, Android and iOS bundle exports succeeded. Chromium at 400 × 880 showed four automatic marriage sections and the preview. The chat test intercepted exactly one request. See the [copy preview](reading-preview.png) and [scripted chat](reading-chat-fixture.png).
- Next.js production build passed after moving the clock initialization in `src/app/panchangam/page.tsx` to mount. The production calendar passed date and city checks in Chromium. Home was unchanged.
- No live AI, production deployment, native device build or independent full classical strength certification. The tests exercise evidence routing and rendering. They do not evaluate a live model's writing or establish the validity of personal forecasts.
