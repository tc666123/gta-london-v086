# GTA London 0.8.9

Continues Claude's `0f55f8b` release. Fixes photo-mode mouse input, render-timed screenshots, reliable clip capture/track cleanup, BGM startup/fallback, and redundant loading/render work. Original geometry, textures and default resolution are preserved.

[Play the game](https://tc666123.github.io/gta-london-v086/?v=089p1). Press F8 for photo mode, F10 for a snapshot, F9 to start/stop a clip. Use the album to download saved originals. Captures stay on the player's device.

[Validation and remaining performance/visual limits](PERFORMANCE-PHOTO-089.md). Integrated-GPU performance is still below stable 30 FPS in the measured scene; this is not a claim of AAA visual parity or zero bugs. `dist/` is the static deployment; phone relay/local APIs require the full local source.
