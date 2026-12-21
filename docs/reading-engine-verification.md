# Reading and calculation checks

The mobile and web apps share the same TypeScript calculation source. Copy changes to the web mirror with the existing sync script and verify with its check mode. Keep positional astronomy separate from interpretive rules, and never present traditional interpretations as proven forecasts.

## Independent astronomy reference

The five synthetic fixtures in scripts/swiss-lahiri-fixtures.json were generated separately with [Swiss Ephemeris 2.10.04](https://github.com/aloistr/swisseph/tree/7311318). They cover dates from 1971 through 2026 and locations that include South India, Greenwich and New York. The reference uses Lahiri sidereal mode (1), Moshier (4), the sidereal flag (65536), geocentric planetary positions, the mean node and its antipode, and the ascendant from swe_houses_ex with system W. The mean ayanamsa reference comes from swe_get_ayanamsa_ut. Fixtures are rounded to six decimals; compare wrapped angles with a 0.02° regression tolerance. No Swiss Ephemeris code or package is shipped.

These checks verify selected angles, not the validity of traditional interpretations or complete accuracy across all dates, ayanamsas, locales or near sign boundaries. Nested dasha tests separately cover birth clipping and exact period changes; this is a test of the implemented convention, not a forecast of life events.

## AI reading contract

- Assemble facts for the selected topic. Free-text openings choose up to three matching topic packs without sending the question to an additional inference service.
- Unknown birth time: omit the assumed-time chart, divisional charts, houses and timelines; send only Moon facts that are stable over the birth date. Couple readings with a missing birth time do not send a computed verdict or timeline.
- In-app reading replies use a four-field JSON contract. Invalid or technical-looking replies are regenerated once and then rejected if still invalid. The UI renders only a short results summary and nonempty favourable, caution or timing sections. Copy-out prompts request similarly concise Markdown; the app cannot control an external service's reply to a copied prompt.
- These validation checks reduce leakage and enforce format; they do not prove every natural-language statement is grounded, nor any life's outcome. No live provider credentials are required for the regression checks.

Run from the repo root with dependencies already installed:

    npx tsx scripts/verify-ephemeris-reference.ts
    npx tsx scripts/verify-engine.ts
    npx tsx scripts/verify-reading-response.ts
    npx tsx scripts/verify-prompts.ts
    node scripts/sync-vedic.mjs --check

## Topic-packet audit

The original single-topic path kept all required chart sections in 42 runs (14 topics × 3 synthetic known-time cases). In combined prompts, trimming could omit the later topics' computed facts even when their headings survived. The copy screen now lets a user choose and copy each topic as a complete standalone packet, computing only the packet being previewed. The direct AI chat sends complete individual evidence packets for its small number of inferred topics and refreshes explicit follow-up topic evidence. Compare or interpret only with the appropriate topic packet. A known-time native paired with an unknown-time partner now gets an uncertainty note rather than an assumed partner chart. The business packet has its own practice-based comparison of employment and trade rather than repeating the general career facts.

The prompt regression checks exercise each topic packet, confirm representative career and business separation, test the unknown-time partner guard, and check the existing per-packet token budget. This is a prompt payload test, not a guarantee about a provider’s response or real-world predictions.
