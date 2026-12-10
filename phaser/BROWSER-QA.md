# Chromium playtest

The packaged development build was exercised in Chromium using the verified V6.3.1 asset source. The desktop pass covered base movement and interaction, all eight ride steps, one lake running day, both runners crossing the marathon finish, ingredient selection and stirring, sitting and eating, both living-room seats and both beach seats. The single-file export booted from a file URL without importing the legacy HTML or using a server.

## Visual review

- Kitchen and living-room source backgrounds contain baked-in character illustrations. The Phaser sprites render over them, creating a visible duplicate-character composition. Separate clean background plates before final acceptance.
- The living-room reference also contains baked-in menus and status indicators. They need a clean background plate.
- Lake and marathon use real run frames and currently have straight prototype motion paths. Calibrate the paths to the painted lanes and finish line.
- Seat contact, head size, clothing and hair require frame-by-frame comparison with the character masters. The current transparency-derived normalization alone is insufficient.
- Firebase and full migration remain open. The original V6.3.1 attachment remains the historical backup.
