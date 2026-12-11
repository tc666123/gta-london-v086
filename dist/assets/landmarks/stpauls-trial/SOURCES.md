# St Paul's free Hunyuan trial · 2026-12-11

Recovery succeeded through the now available in-app browser at https://3d.hunyuan.tencent.com/studio/creation/model/high . Existing site session was authenticated; no new credentials or payment submitted. Quota visibly changed from5 to4 after one generation. This supersedes the earlier unavailable-session result in AVAILABILITY.md.

V3.6 high model,2M triangle setting, texture generation enabled,4K PNG, de-lighting enabled, seamless disabled. Multi-view supports2–8 inputs. Inputs actually used: stpauls-southwest.png as primary/front relative to the asset, stpauls-northeast.png as opposing/back. They are generated concept reconstructions with opposing oblique cameras, not surveyed orthogonal elevations. Side and straight-front candidates were withheld because camera/roof/height consistency was less reliable. No repeated generation or second quota consumption.

Downloaded via the site's GLB menu to 20261211101213_3e117d93.glb; preserved here as stpauls-hunyuan-original.glb,118646648bytes,1987186triangles,1492823vertices,one material,three embedded images.

Unmodified glTF AABB dimensions approximately [.426708,.504592,1.058014] in source units. The height-to-length ratio is lower than published Cathedral proportions. A single uniform calibration cannot independently match overall length169.2m and cross height111.6m. Do not nonuniformly stretch the building or claim a measured fit.

Raw Three.js review exhausted/closed the browser during loading, with no usable captures. A separate240k triangle/2K texture preview is being prepared in Blender for review only; it does not replace or overwrite the original, and is not an accepted game asset. Visual and geometry review must be completed before changing the city.

## Reference image specification and provenance

Built-in image generation, preserving each original output. References: real west-front photograph from Commons (`St_Pauls_Cathedral_from_West_adj.JPG`), Cathedral official accessibility plan and City of London St Paul's Heights Study. Full research sources in the game's assets/landmarks/stpauls/SOURCES.md. Referenced source photographs/official diagrams are research inputs and not distributed as runtime textures.

Common prompt: real St Paul's Cathedral London isolated on seamless neutral grey, entire building uncropped; warm pale naturally weathered Portland stone, muted lead roofs, subtle gold cross/finials, detailed carving, neutral soft daylight; long Latin cross plan, exactly two western towers and one central crossing dome; exclude people, trees, cars, roads, detached statues, neighbouring buildings and text. Avoid toy geometry/plastic materials and invented towers.

1. Southwest elevated telephoto view: real west-front paired two-tier portico, northern circular oculus, southern black/gold clock; retain central peristyle/drum/ribbed dome/lantern, nave, quire, transepts and eastern apse; official dimensions169.2×75×111.6m guide the concept.
2. Northeast elevated opposing view: same building/materials; small east apse and long quire nearest camera, central dome behind, west nave and two west towers furthest; never duplicate west portico or add east towers.
3. South profile candidate: west towers left, apse right, same cross massing; excluded from submission because not sufficiently consistent.
4. Straight west-front candidate: authoritative photograph controls paired columns/pediment/clock asymmetry; excluded from submission because dome/height perspective was not consistent enough with the selected pair.

These are visual hypotheses, not verified plans, finished GLBs or in-game screenshots. Recognition and correspondence must be checked on the actual generated mesh; more views alone do not establish correctness.

## Final review

240000-triangle review copied to a calibrated metre-scale GLB using one uniform scale factor159.9365. Size68.248×169.2×80.700m. Technical mesh QA passed after metre calibration: no boundary/nonmanifold edges, no inconsistent normals, one connected island, one material, valid UVs; intersection/floating broad-phase was skipped above200k triangles and is not certified. Front, side, back, aerial views were actually rendered in Three.js without page errors. The shape is recognisable and finely textured but compressed vertically; fine ornament is softened and roofing is too pale versus real lead. These remaining issues reject automatic city replacement. A warm preview toggle is a subtle whole-material tint, not component-specific or measured colour correction.

Optimised preview: model-lab/stpauls.html. Standalone only, no added loading cost to the main game. Actual desktop/mobile angle, lighting, colour toggle and rotation checks passed. Source GLB/master retained unchanged. Original119MB loading closed its browser; the20.6MB,240k preview loads successfully.
