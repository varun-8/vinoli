# Vinnoli (விண்ணொளி) — design rules

Keep the app modern, calm and premium. These rules apply to every screen in `app/` and `src/components/`.

## Principles
- **Minimal, not empty.** One idea per card; show only the essential facts (no repeated data in the same card).
- **Compact on mobile.** Small inputs, tight but even spacing (8 / 12 / 16 / 22). Never waste a full row on one short value.
- **Tamil first.** Every visible string goes through `t(ta, en)`. Give Tamil text a real `lineHeight` so glyphs are never clipped.
- **Theme aware.** Colours come from `useVinnoli().theme` (light and dark); only hero cards use fixed deep-indigo gradients.

## Building blocks
- Screen titles: `ScreenTitle`; cards: `Card`; tappable things: `PressScale`; entrance: `Reveal` (small distance, staggered delay).
- Hero cards: `LinearGradient` + `SkyCardBackground`, radius 24–28, white text, translucent chips (`rgba(255,255,255,0.12–0.2)`).
- Section captions: 13px, weight 800, uppercase, letter-spacing 1.2, muted colour.
- Icons: Lucide for UI; custom Tamil-tradition SVGs (`CalIcon`) for the calendar (conch, trishul, vel, Pillaiyar, diya).
- Verdict colours: green = strong, blue = stable, gold = mixed, rose = burdened.

## Motion
- Entrances 300–480 ms ease-out; page switches use `SwipeDeck` (plain slide); no bouncing or flashy effects.

## Checks before finishing
- `npm run check` in `mobile/` (types, lint, unused styles, engine sync).
- Say clearly if a change was not run on a device.

## Calendar
- **Header card** (`CalendarHeader`): moon-sky gradient, Tamil month span large, year pill, prev/next with the neighbouring month names, tap the title for the month picker. No Almanac switch.
- **Grid** (`DayGrid`): 7 columns, rounded tiles. English number top, Tamil date bottom-right, one Tamil-tradition icon per day (priority: vratam > month start > festival). Today = primary gradient tile; selected = outlined. Sunday and public holidays in rose; Chandrashtamam = small rose dot. Months change by swipe (`SwipeDeck`) or the header arrows.
- **Icons** (`CalIcon`): full moon (Pournami), dark moon (Amavasai), conch (Ekadasi), trishul (Pradosham), vel (Sashti), Pillaiyar (Sankatahara Chaturthi), diya (festival), sun (month start). One colour per vratam, never decorative.
- **Day sheet** (`DaySheet`): sky-gradient header coloured by the weekday lord, big date, Tamil date and year, special-day chips; prev/next day buttons. Body is a stack of compact cards (14 px padding, 12 px gap, 15 px titles):
  - facts in 2-up tiles (Tamil date, Panchangam, Sun & Moon) with the end time as the tile's sub-line;
  - times (inauspicious, auspicious) as hairline-separated rows, label left and time right;
  - events and festivals last. Nothing is shown twice.
- Everything is language aware (`t(ta, en)`): month names, weekday and Tamil/English labels follow the setting.

## Life journal, Vastu mode, Daily shield
- **Life journal** (`chart/LifeJournal`, inside the Dasha tab): one timeline bar of Mahadasha blocks coloured by lord, a "Now" marker, event pins above it (emoji = type, ring colour = good / mixed / hard). Tap a pin for the dasha-bhukti it fell in. Below: a per-dasha tally of how events went, then the event list. Add/edit in a bottom sheet (title, date, type chips, mood, note). Stored on device per profile.
- **Vastu mode** (`compass.tsx`, Segmented "Compass | Vastu mode"): north-up 16-zone wheel (`VastuWheel`) coloured green / amber / red for the chosen item (pooja, study, bed, entrance, kitchen, safe); a needle shows where the phone points. Verdict card gives best and avoided zones, how to face, and why. Always shows the "traditions differ" note.
- **Daily shield** (`DailyShieldCard` on Home, Settings → Daily shield): shown, and notified, only on days with Chandrashtamam or a notably good or hard Tara for the user's birth star. Rose-orange gradient for caution, green for favourable. Quiet days show nothing.

## Right now, sharing, AI entry
- **Now line** (`vedic/nowStatus`): one shared rule for "what is the time like now": Rahu Kalam / Yamagandam / Kuligai win, then Abhijit, then the Gowri slot (bad slots count as avoid). Shows the time left and the next notable window. Used on the Home Today card (dark translucent pill with a green / rose / grey dot) and under the Panchangam day dial. Before sunrise the night Gowri slots come from the previous day.
- **Share a day** (`vedic/shareToday`): share button on the Home Today card and in the Calendar day sheet header. Plain text, one fact per line, language aware, back-to-back good Gowri slots merged.
- **AI reading tile** on Home (6th Explore tile, keeps the grid full): opens the in-app AI chat when a key is set, otherwise the copy-prompt builder.

## Shared chrome (use these, do not copy them)
- **`NavHeader`** (ui.tsx): top bar for secondary screens, "‹ Back" left, centred 17/800 title, balanced right slot, 44 px touch height, 84 px side slots so Tamil labels such as "முகப்பு" never clip. Used by Kattam, Notes, Compass and Canvas.
- **`SheetGrabber`** (ui.tsx): the one drag handle for every bottom sheet (44×5, `onDark` over gradient headers).
- **`Skeleton`** (ui.tsx): softly pulsing placeholder. Home paints first and fills "Recent charts" a moment later instead of blocking on chart maths.
- **Text floor**: `AppText` never renders below 10.5 px and keeps a line height of at least 1.2× so Tamil glyphs do not clip. Every `adjustsFontSizeToFit` also sets `minimumFontScale` (0.75–0.8), so shrinking text stops at a readable size.
- **Home density**: Today card shows tithi · star on one line; Jathagam / Porutham tiles are slimmer, so Today, the tools grid and recent charts fit with less scrolling.

## Porutham result
- **Needs attention card** (`porutham/AttentionCard`, first thing under the tabs): every porutham that is not fully favourable, worst first (mandatory failures, other failures, mandatory partials, other partials), each with a one-line reason; at most 5 shown, "+N more below" for the rest. Rose edge when something fails, amber when only partials, green "No weak points" otherwise. Logic lives in `vedic/poruthamSummary` and is tested by `scripts/verify-porutham-summary.ts`.
- **Share** (next to Edit details): a WhatsApp-friendly text with the score, verdict, both stars, one ✅ / ⚠️ / ❌ line per porutham, the doshams, dasa sandhi, a "Watch" line for failures and the disclaimer. Language aware.

## Jathagam tab and detail
- **Tab order**: profile switcher → chart hero → **running dasha** → tools (Kattam, Palagai, Notes) → overview and strength map → AI. The live fact people check most now sits right under the hero instead of below the AI card.
- **Dasha card**: Maha, Bhukti and Antaram each say when they end ("until Jun 2029"), so a change of period is never a surprise.
- **Detail → Overview**: doshas and cautions are listed before the boons, with a "N to watch" count in the section label; dasha dates read as month and year, with the Bhukti and Antaram end dates under the progress bar.

## Settings

Shared `NavHeader`; sections are grouped under small captions (Personalise, Astrology, Assistant & alerts, Data). Each accordion header has a tinted icon badge (36 px, 12% tint of the section colour), 64 px row height.

## AI chat

Header shows a status dot (green live, amber test mode). Empty state has an icon badge and a copy-prompt fallback link. Composer: bordered input, send button turns accent blue when there is text. User bubbles have a tail corner; follow-up chips are 40 px tall.

## Notes

Do / Avoid / Remedies headers carry green / rose / blue tinted badges. Learn tab opens with a "Your star" summary pill (star, moon sign, running dasha); an expanded term card gets an accent border.

## Calendar

Below the day summary card, a "Coming up this month" list shows festival and vratam days (up to 8, from today on for the current month); tapping a row opens that day sheet. Summary card button and pills have larger touch/padding.

## Home refinements

Recent charts ends with a dashed "New chart" card (opens the add-chart screen). Share button on the Today card is 36 px; the location chip is 36 px tall.

## Performance

Engine entry points (`computePanchangam`, `computeDayDetails` 60 s TTL; `castBirthChart` 10 min TTL) are memoised, so opening Home, Calendar and the day sheet for the same day no longer recomputes it (14 ms to ~0 ms in Node; mobile is several times slower).

## Splash and onboarding

Loading screen: pulsing gold halo behind the logo, Tamil brand name with VINNOLI beneath, bilingual tagline and retry. Onboarding: two-option language switch (both languages visible), 44 px skip target, 60 px CTA, and a "details stay on this device" note under it.

## Data loading

AI config and daily-shield settings are read from storage once per session and then served from memory (screens mount with the value already in hand, no flash of defaults). Holiday loading is de-duplicated across callers. After the first screen paints (700 ms), the root warms the AI config and holiday feed so Calendar and AI screens open instantly. Backup restore reloads the app, so these caches never go stale.

## Home, minimal

Home is stripped back: no gradients or sky art on the main surfaces. Plain header (greeting, name, quiet location line); Today is one calm surface card (date, tithi, star, one Now line, one Rahu/Yama line); Jathagam and Porutham are outlined cards with a single accent icon; the Explore tools are six monochrome icon circles with a label only. Colour is reserved for state (the Now dot) and the accent.

## Home layout (current)

Order: header (profile avatar, greeting + first name, settings, location pill) → Today hero (sky gradient: date, Tamil date, tithi and star, special-day badge, Now line, Rahu/Yama chips, share) → daily shield (only when relevant) → "Your chart" (Jathagam, Porutham cards with gradient icon badges) → "Explore" (3-column tool cards with gradient icon badges and a one-line hint) → Recent charts with a New chart card. One strong hero, everything else calm surfaces with colour only in the icon badges.

### Porutham verdict card (refined)

Ring + verdict headline up top; the couple sits in a two-up row (name over star and rasi); the ten porutham dots sit in a dimmed tray above the Match / Partial / Avoid counts.

## Reliability

Network calls (holiday feed, resource manifest, place search) go through `fetchWithTimeout` so a stalled connection cannot hang a screen. Place search cancels the previous request on each keystroke and on leaving the screen. Storage-backed promises have catch handlers, and the AI "thinking" animation stops its pending animation on unmount.
