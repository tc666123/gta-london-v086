# 0.9.0 verified changes and remaining work — 2026-12-09

Based on published 3020d48, preserving Claude's changes and approved Hunyuan binaries. The source-specific edits were retained with a three-way merge, not overwritten.

## Vehicle identity
All seven vehicle kinds reuse the primary Hunyuan actor, the same root UUID, surface, textures and rig. Legacy toy riders are hidden while controlled. Seat heights, sitting legs, lap cloth and longitudinal wing fold were corrected after the first screenshot exposed roof/door penetration. No new procedural humanoid replaces the hero. First-person camera visibility and layer masks restore on exit. Evidence: ../../evidence/vnext/vehicles/. Vehicle geometry and cabin detail themselves are still far below the target imagery.

## Photo and recording
Photo mode has a character-control/free-camera switch. Character mode shares normal gameplay input and rendering, including the Q flight guard and first-person equipment. Starting a clip activates character control outdoors. Desktop and simulated mobile movement/capture/storage checks passed. WebCodecs records rendered canvas frames into locally bundled MIT webm-muxer; resolution stays at the renderer size, target 30 fps/8 Mbps. Actual cadence follows game performance. MediaRecorder remains a compatibility fallback, not verified on every driver. Clips contain the game image, without system/microphone audio. A two-second full-game capture produced a valid roughly 1 MB WebM instead of zero bytes.

Automatic album deletion after 80 works is removed. Existing originals are retained. Estimated logical album use, configurable 64–1024 MB new-save budget, original ZIP export, explicit selected deletion and write-failure download are included. Default budget 256 MB. The browser's storage estimate is not total C-drive use. No personal caches were deleted.

## River / map
Exact footprint/water scan retained source identifiers where available. The two reported white river structures are Blackfriars station parts whose min_height was discarded by an old override; the replacement keeps an elevated rail canopy and supports. Details are inferred from official photos, not a surveyed replica. 240 duplicate London Eye building parts are suppressed behind fingerprint guards. Four named floating facilities get low vessel/station representations; unknown facilities remain flagged for source review. No blanket river deletion. Sources: https://www.balfourbeatty.com/what-we-do/projects/blackfriars-station-london/ and https://rnli.org/find-my-nearest/lifeboat-stations/tower-lifeboat-station .

Water normals now advect along the mapped channel with opposing tidal phases, bank attenuation and wind chop. This is visual approximation, not real-time hydrodynamic/tide data. Existing water boundaries remain.

## NPCs, story and performance limits
Nearby scanned humans have independent materials, stable clothing/hair colours, subtle head proportions and host idle/walk blending. They still share a base face; distinct photorealistic NPC identities and full crowd replacement are NOT completed.

The optional Covenant state/quest prototype and its tests are included, but the journal is gated by ?covenant=1 pending full runtime playthrough. Normal gameplay keeps the existing delivery/story. Acts II–IV are not implemented. The full request and individual gaps remain in VNEXT-REQUIREMENTS.md; nothing is declared fully complete merely because a module exists.

57 release checks and 120 source checks passed. Desktop/simulated mobile photo checks passed; seven-vehicle identity/return checks passed. Map captures: Blackfriars, Somerset, Westminster; no claim of a completed 30-location audit. Latest 1280x720 mid-quality fixed-view samples were approximately 29.5 / 32.9 / 27.3 fps respectively. This does not establish stable 30 fps or improvement over baseline. CPU sampling identified repeated minimap paints; unchanged overlays now skip repaint without lowering world detail. City-wide DTM, all traffic edge cases, bespoke NPC faces, new landmark interiors and target AAA visual quality remain open.
