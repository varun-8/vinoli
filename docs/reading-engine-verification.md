# Reading and calculation checks

The mobile and web apps share the same TypeScript calculation source. Copy changes to the web mirror with the existing sync script and verify with its check mode. Keep positional astronomy separate from interpretive rules, and never present traditional interpretations as proven forecasts.

## Independent astronomy reference

The five synthetic fixtures in scripts/swiss-lahiri-fixtures.json were generated separately with [Swiss Ephemeris 2.10.04](https://github.com/aloistr/swisseph/tree/7311318). They cover dates from 1971 through 2026 and locations that include South India, Greenwich and New York. The reference uses Lahiri sidereal mode (1), Moshier (4), the sidereal flag (65536), geocentric planetary positions, the mean node and its antipode, and the ascendant from swe_houses_ex with system W. The mean ayanamsa reference comes from swe_get_ayanamsa_ut. Fixtures are rounded to six decimals; compare wrapped angles with a 0.02° regression tolerance. No Swiss Ephemeris code or package is shipped.

These checks verify selected angles, not the validity of traditional interpretations or complete accuracy across all dates, ayanamsas, locales or near sign boundaries. Nested dasha tests separately cover birth clipping and exact period changes; this is a test of the implemented convention, not a forecast of life events.

## AI reading contract

- Assemble facts for the selected topic. Free-text openings choose up to three matching topic packs without sending the question to an additional inference service.
- Unknown birth time: omit the assumed-time chart, divisional charts, houses and timelines; send only Moon facts that are stable over the birth date. Couple readings with a missing birth time do not send a computed verdict or timeline.
- In-app reading replies use a five-field JSON contract. Invalid or technical-looking replies are regenerated once and then rejected if still invalid. The UI renders only a short results summary and nonempty favourable, caution or timing sections. Copy-out prompts request similarly concise Markdown; the app cannot control an external service's reply to a copied prompt.
- These validation checks reduce leakage and enforce format; they do not prove every natural-language statement is grounded, nor any life's outcome. No live provider credentials are required for the regression checks.

Run from the repo root with dependencies already installed:

    npx tsx scripts/verify-ephemeris-reference.ts
    npx tsx scripts/verify-engine.ts
    npx tsx scripts/verify-reading-response.ts
    npx tsx scripts/verify-prompts.ts
    node scripts/sync-vedic.mjs --check

## Topic-packet audit

The original single-topic path kept all required chart sections in 42 runs (14 topics × 3 synthetic known-time cases). In combined prompts, trimming could omit the later topics' computed facts even when their headings survived. The copy screen now lets a user choose and copy each topic as a complete standalone packet, computing only the packet being previewed. The direct AI chat combines its inferred topics with shared chart data and refreshes explicit follow-up topic evidence. Compare or interpret only with the appropriate topic packet. A known-time native paired with an unknown-time partner now gets an uncertainty note rather than an assumed partner chart. The business packet has its own practice-based comparison of employment and trade rather than repeating the general career facts.

The prompt regression checks exercise each topic packet, confirm representative career and business separation, test the unknown-time partner guard, and check the existing per-packet token budget. This is a prompt payload test, not a guarantee about a provider’s response or real-world predictions.

## Divisional, snapshot, and packet audit

- [Bṛhat Parāśara Horā Śāstra ch. 6–7](https://indike.org/pramana/in.astro.hora.yavana.brhatparasara.6) supplies the 16 classical divisional schemes (see also the [Santhanam translation](https://vedic-astro.s3.amazonaws.com/books/bhrihat_parasara_hora_shastra.pdf#page=9)). Vinoli still supports 20 schemes; D5/D6/D8/D11 are explicitly marked as extensions, not as members of the classical set. D30 uses unequal odd/even segments. Near exact mathematical boundaries, the incoming segment wins; nearby real longitudes are not rounded to display precision.
- Birth nakshatra, pada, and starting dasha balance share one calculation. The 120-year timeline clips nested period dates at both ends, using the app's existing 365.2425-day-year convention. This is a chart convention, not a prediction of lifespan.
- Career and business use distinct evidence, and career now includes the 7th house when its questions compare employment and self-employment. Combined chats no longer carry mutually contradictory single-topic instructions. Topic-language tests cover Tamil career, business, and timing. D60 is not added to unrelated topics and an unstable D60 is omitted even with all charts enabled.
- A requested reading date now drives the displayed current dasha and Saturn phase consistently. Pair readings use computed directional Tamil porutham only when appropriate inputs are available; they do not ask the provider to calculate missing compatibility data.
- Run `npx tsx scripts/verify-chart-boundaries.ts` and the existing regression scripts. Mathematical tests and prompt payload checks do not validate real-life outcomes, live external AI replies, or every school of astrology. The Next.js website shares the chart engine; the selected-topic AI prompt tested here is the Expo app's flow.

Recommended enhancements, in order: (1) birth-time sensitivity by recomputing at ±5/±15 minutes instead of relying only on an approximate lagna margin; (2) an optional, deterministic “Why this reading?” panel with chart IDs and source rules while keeping the main answer plain; (3) a convention panel plus published [IMD Tamil Rashtriya Panchang](https://packolkata.imd.gov.in/panchang/ta) fixtures for cross-checking transition times. The traditional [Vākya method](https://www.ebharatisampat.in/pdfs/ebharati-pdf-1644580379VakyaKarana-LaghuParkasikaVyakhya-Ed-KuppannaSastri-SarmaKV-1962.pdf#page=8) is separate from modern Drik/Thirukanitham computation; don't equate it to a change of ayanamsa.

## Comprehensive reading contract and cost controls

The full-reading entry point now has a localised, topic-specific section plan for all 14 topics. Its optional detailed response contract is separate from the old focused-question format. The provider must return exactly the planned keys, with null for an unsupported or inapplicable area. The app supplies Tamil/English headings, validates text and approved windows in both summaries and details, groups missing areas once, and does not permit minor marriage/children or uncertain birth-time topics to use the adult full-reading plan. The model is not permitted to invent evidence to fill a required section. Marriage includes relationship communication, mutual expectations and partner characteristics as traditional tendencies, not facts about the person or a forecast of sexual behaviour.

The full chat remains saved locally. A request sends recent complete exchanges up to an approximate 1,800-token history target plus the latest question (the latest user message is never truncated). A generic follow-up keeps the latest explicit topic; a new topic refreshes evidence, and current question text is sent only as the latest user turn, not duplicated in the chart packet. Full readings have a larger Claude output budget than follow-ups; unsupported dates are still discarded and malformed replies are retried once. Other endpoint compatibility is unchanged. Estimates are deliberately conservative; they are not provider billing measurements.

Run `node --import tsx scripts/verify-prompt-enhancements.ts` or `npx tsx scripts/verify-prompt-enhancements.ts` for all topic plans, language/format checks, historical context scope, privacy and timing guards, and measured history-length regression. Live model response quality and native device behavior require a configured provider/device.
