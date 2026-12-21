# Vinoli Tamil calendar data

The calendar has two deliberately separate layers:

- **Tamil Nadu public holidays** are offline civil-date facts from the Tamil Nadu Government Gazette: [2026, G.O. Ms. 708, 11 November 2025](https://stationeryprinting.tn.gov.in/extraordinary/2025/721_Ex_II_1_2025.pdf) and [2027, G.O. Ms. 613, 6 October 2026](https://stationeryprinting.tn.gov.in/extraordinary/2026/437_Ex_II_1_2026.pdf). The app does not reproduce the documents, images, headings or official prose. The bank-only account-closing day is excluded. Where two notified holidays share a date, both remain available in day details. This is a snapshot of those orders, not a live authority for later amendments, local holidays, or all business closures. Other years have no bundled regional public holidays and are labelled accordingly. The calendar does not depend on downloading the Google ICS feed.
- **Tamil solar dates, panchangam, and traditional observances** come from the existing on-device astronomy rules for the selected location and timezone. The public holiday list does not override tithi, nakshatra or calculated observance dates. Check local panchangams or temple announcements for ceremonial use.

Open-source references reviewed: [Tamil calendar calculation engine](https://github.com/suryadevworks/tamil-calendar-source-code) and [Tamil Panchanga Calendar](https://github.com/codewithvignesh-dev/tamil-panchanga-calendar), both MIT-licensed projects. They provide useful comparisons for Lahiri solar transits, not a source of official civil holiday dates. No code, assets, or dataset was imported. The existing engine was retained to avoid silently switching conventions.

Update the small date table and its source entries only after verifying a subsequent Gazette; keep any revisions traceable to their notification. Civil dates render first while astronomical month calculations run in cancellable slices. The month cache is bounded to eight location/month combinations and excludes profile-specific results. Expensive rise/set transitions and other detailed calculations are not run merely to render the monthly overview.

## Offline app, no shared API key

The date sheet shows the basic on-device result first, then computes detailed transitions and timing panels locally. The selected date, location and timezone are the inputs; daily results do not need a web fetch or an API subscription. Official public holidays still need a verified Gazette update and are separate from the calculated timings.

[VedicOrbit](https://www.vedicorbit.in/api-docs) documents a Tamil-language API with location and timezone support, but its key is intended for server-side use. [Tamil Calendar](https://tamilcalendar.click/en/developers) also distinguishes calculated times from Chennai printed-calendar conventions. Neither provider is used by Vinoli. Keep shared credentials out of an Android build or client configuration, and do not silently mix timings calculated with different conventions.

The month grid uses its own full/new-moon vector symbols and still highlights public holidays and festivals. Its optional wedding-muhurtham filter calculates in small batches with the existing rules at local sunrise, without a natal profile. A green dot is a general indication, not a wedding time or a personalized recommendation. Tapping any date shows the general result and opens the finder at that date.
