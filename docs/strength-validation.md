# Strength and evidence validation

This pass follows review commit `815bdd1`. It tests numerical conventions, data selection and rendering. It cannot verify personal forecasts. No live AI call, deployment, storage migration or native device installation was performed.

## Ashtakavarga correction

The previous row totals and SAV grand total were correct even though four contributor rows were wrong. Compare [BPHS 66.46–48 and 56–58](https://vedic-astro.s3.amazonaws.com/books/bhrihat_parasara_hora_shastra.pdf#page=136) with [PyJHora 5.0.8.5](https://pypi.org/project/PyJHora/5.0.8.5/). The corrected raw benefic offsets below count the contributor's own sign as one.

| Target | Contributor | Removed | Added |
|---|---|---|---|
| Moon | Moon | — | 9 |
| Moon | Mars | 9 | — |
| Moon | Jupiter | 12 | 2 |
| Venus | Mars | 5 | 4 |

The wheel SHA-256 was `2defe5b79755011c6137f411a4cf272b55a41ba657060b40190980c45d4cb5a6`. It was inspected separately. No third-party package or executable reference code is bundled. The numerical [fixture](../scripts/ashtakavarga-reference.json) uses these steps.

1. For each target and contributor in `jhora/const.py` → `ashtaka_varga_dict`, sum 2 raised to each offset minus one. Use Sun, Moon, Mars, Mercury, Jupiter, Venus and Saturn in that order. Add the ascendant as the eighth contributor only. The test checks all 672 Boolean decisions, including absent offsets and duplicates.
2. Take chart 6 and chart 7 from `jhora/tests/pvr_tests.py` → `_ashtaka_varga_tests` exercises 19 and 22. Read Aries as zero. Exclude the optional eighth target row. Compare the seven expected rows and their twelve column totals against both published SAV arrays. Two cases give 192 numeric cells before repeating the comparisons for all twelve rotations. No reduction or pinda calculation is implied.
3. A missing reference sign now fails validation instead of silently becoming Aries. The exported prompt keeps house-lord BAV at the house sign separate from transit BAV. Selected SAV columns are contextual. Neither is an independent confirmation of every claim.

## Component checks and remaining gaps

The [Raman example](https://pypi.org/project/PyJHora/5.0.8.5/) is in `jhora/tests/pvr_tests.py` → `shadbala_BVRamanBook_tests`. It uses 16 October 1918 at 14:22:16, UTC+05:30, 13 N, 77°35′ E, Raman ayanamsa. Vinoli accepts minute precision and uses 14:22. Results below describe this single comparison, not universal tolerances. See [BPHS 27](https://vedic-astro.s3.amazonaws.com/books/bhrihat_parasara_hora_shastra.pdf#page=39) for the day and night conventions. One rupa is 60 virupas.

| Component | Implementation and check | Remaining gap |
|---|---|---|
| Uchcha | Wrapped distance from deep debilitation divided by three. All seven maxima, minima and quarter-turns tested. | The external Saturn row gives 34.08, while its own longitude implies about 34.79. Use the formula, not a fitted constant. |
| Saptavargaja | D1/2/3/7/9/12/30 with natural and temporary friendship. Seven Raman component values match. | Other friendship schools and charts remain untested. |
| Ojayugma | D1/D9 sign parity, 15 per qualifying sign. Seven matches. | Divisional boundaries depend on longitude precision. |
| Kendradi | Whole-sign angular, succeeding and cadent houses. Seven matches. | No quadrant cusp substitution. |
| Drekkana | Ten-degree portions by planet group. Seven matches. | Other grouping schools not compared. |
| Planet Dig | Whole-sign centers and shortest angular distance from the preferred direction. | Classical cusp centers are not supplied. The reference Mars value 64.30 exceeds this convention's maximum of 60. |
| Nathonnata | Apparent Sun hour angle from Astronomy Engine replaces longitude-only mean time. Seven differences below 0.4. | Minute precision and apparent-time model differ from the example. |
| Paksha | Folded Moon/Sun separation with doubled lunar value. | Fixed benefic Mercury differs from the reference in this chart. Conditional Mercury status is unresolved. |
| Tribhaga | Actual sunrise to sunset or sunset to following sunrise divided into thirds. Jupiter always qualifies. All seven awards match. | Real solar events are required. Missing birth time or unavailable events withhold the strength views. |
| Dina and Hora | Weekday at the previous local sunrise. Twenty-four equal intervals to next sunrise. All seven awards in each row match. | Uses Astronomy Engine sunrise convention. Historical time zones and near-boundary inputs can differ. |
| Varsha and Masa | Omitted. | No verified common Ahargana epoch and year/month convention for the reference series. |
| Ayana | Longitude-based declination and fixed obliquity. Mercury now uses absolute declination. Seven differences below 0.6. | Ignores ecliptic latitude, varying obliquity and alternative interpolation tables. |
| Yuddha | Omitted. | No independently checked war criteria, apparent disk sizes or allocation fixture. |
| Cheshta | Planet speed bands, Sun and Moon use Ayana and Paksha. | No verified mean-position epoch or complete classical motional model. The example uses zero for the two luminaries. |
| Naisargika | Exact ranks times 60/7 before display rounding. Seven differences below 0.02. | Reference uses rounded constants. |
| Drik | General angular curve plus whole-sign special aspects and fixed natural polarity. | Continuous special aspects and conditional benefic classifications are not independently verified. |
| Shadbala total | Approximate UI only. Vinoli minus reference in planetary order above is +38.86, +104.00, +4.30, +37.18, −16.11, −5.45, −11.21 virupas. | No certified total. In addition to method differences, reference rows are internally inconsistent. The Sun components sum to 424.94 versus listed 424.24. |
| Bhavadhipati | Takes the lord's estimated Shadbala. | Inherits every total discrepancy. |
| Bhava Dig | Added 60 at the peak, decreasing by 10 per intervening house to zero opposite. Tested all 144 sign/house combinations and split signs. | Whole-sign centers are 15° and use the latter half. This is a declared convention. |
| Bhava Drishti | Net benefic and malefic aspects to sign midpoints. | Same aspect limitations as Drik. No matching independently validated cusp series. |
| Bhava Bala total | Estimated lord plus direction plus net aspects. Arithmetic checked within display rounding. | No comparable independent full fixture with these house centers and the same lord model. Excluded from AI. |

The directional rule follows [Phaladeepika's Bhava Bala section](https://lakshminarayanlenasia.com/articles/phaldipika.pdf#page=41). Its explicit Cancer assignment takes precedence over the conflicting introductory list. Aquarius follows the [human-sign list](https://lakshminarayanlenasia.com/articles/phaldipika.pdf#page=13). Human, water, insect and quadruped peaks are houses 1, 4, 7 and 10 respectively. Neither aggregate strength total nor any threshold derived from it is sent to the model. Uchcha remains private dignity context.

## Reading checks and before/after examples

- The [sector matrix](advanced-reading-audit.md#coverage-matrix) covers all 14 tiles. Previously a typed question also carried the generic numbered tasks. The in-app specific question now carries the topic title and relevant evidence without those instructions. The full-reading checklist stays on the tile path. The copy screen retains topic previews.
- The [reading test](../scripts/verify-reading-depth.ts) checks every full point for both language selections, direct-question scope, each selected house's BAV and SAV, all three current period lords, transit presence, missing dasha and division handling, conflict and adverse evidence grades, and a serialized legacy input without gender or ayanamsa. The separate boundary and prompt suites check sampled instability, transit gaps, unknown times and supported windows. The [reference test](../scripts/verify-strength-reference.ts) checks ownership, natural host relations, Gajakesari and Budhaditya geometry and agreement between chart and pair checks for absent, present and cancelled Sevvai. These tests verify the app's rules, not the universal validity of those rules.
- The ordinary prompt suite peaked at 3,599 estimated tokens. The three-sector English chat fixture fell from 3,593 to 3,420. All 364 unique three-sector combinations on the Tamil fixture stayed below 4,000 with a maximum of 3,600. These are input estimates on fixtures. Long custom questions or other charts are not exhaustively bounded. Compact mode prioritizes required divisions, distinct topic facts and approved timing over repeated chronology and detail.
- English renderer fixture: “Shared goals may help, but personal space could cause friction.” The caution is “Avoid assuming agreement about spending.” A career timing ID was dropped from the marriage answer.
- Tamil renderer fixture: “குடும்ப எதிர்பார்ப்புகளில் கருத்து வேறுபாடு இருக்கலாம்.” The caution is “செலவுகளைப் பற்றிப் பேசாமல் முடிவெடுக்க வேண்டாம்.” The practical positive is “இருவருக்கும் ஏற்ற சேமிப்புப் பழக்கத்தை உருவாக்கலாம்.” Both examples are scripted parser inputs, never inserted into real readings.

## Build and screen checks

The Next calendar now initializes its clock on mount. The data request waits for a valid date. The production build generated all 13 static pages. In Chromium the production calendar returned HTTP 200 for today, tomorrow and a second city, with the date advancing by one day and the coordinates changing. Home is unchanged.

Expo export with `--platform all` produced web plus Android and iOS Hermes bundles. In Chromium the Expo copy screen selected Marriage, showed four automatic sections and included the spouse questions. A local intercepted chat endpoint received one request. The existing renderer showed the supplied window and suppressed an unrelated ID. No native install, signing, APK/IPA, live AI or production deployment was attempted.

Run `tsx scripts/verify-strength-reference.ts` and `tsx scripts/verify-reading-depth.ts` in addition to the [standard checks](advanced-reading-audit.md#reproduction). Use `cd mobile && node_modules/.bin/expo export --platform all --output-dir /tmp/vinoli-all` for all three export targets.
