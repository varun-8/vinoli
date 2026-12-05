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
