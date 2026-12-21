# Vinoli startup and asset size

- Removed the redundant root AI configuration warmup: Home, AI chat, AI prompt, and Settings already read it through the same cached loader.
- Removed the unused startup holiday download. The current calendar consumes the bundled, year-specific Tamil Nadu data; it did not consume that network payload.
- Expo web uses same-origin font assets and skips the native startup resource installer. Native downloaded fonts still use the existing native path.
- Measured the four original Hind Madurai TTF assets at **542,136 bytes** total and four equivalent WOFF2 assets at **184,176 bytes**, a reduction of **357,960 bytes (66.0%)** for those web assets. All Tamil glyph maps were compared against their original TTFs. The font licence is included. These are font file sizes, not total app or Android APK sizes.
- The six Expo branding PNG source files total **222,760 bytes**. A lossless recompression trial did not offer material savings. Leave branding unchanged rather than degrading the images.
- Android release minification/resource shrinking and ARM-only architecture settings were already enabled; they are unchanged. Measuring APK/AAB or installed size requires equivalent signed-build profiles and the same target ABIs. Compare Expo cold launch and first Calendar/reading interaction on the same physical Android phone before making claims about seconds saved.

## Reproduce size measures

Run `npx expo export --platform web --output-dir /tmp/vinoli-web` and `npx expo export --platform android --output-dir /tmp/vinoli-android` from `mobile` to inspect the respective static outputs. A Metro Android export is not an APK. Compare release APK/AAB artifacts or Play Console download size on the same app version, build profile, architecture, and compression method before announcing an Android size reduction.
