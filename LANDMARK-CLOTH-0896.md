# GTA London 0.8.9.6 — landmark, entrances and cloth

2026-12-08. Base 3ac2e91; the approved Hunyuan character mesh/UV files are unchanged.

## Delivered
- Elizabeth Tower now streams an actual Hunyuan GLB exterior in the game. The original GIS/collision root and four animated clock groups are retained. The replaced meshes are detached so city visibility culling cannot re-enable them. Original exterior is restored at long range or retained on download failure. No new model is downloaded during the tested Strand start.
- Near/mid/far: about 180k/45k/12k triangles; 4K/2K/1K PBR, WebP quality 95. Mobile uses mid/far. Only the highest loaded material set remains in use. Near is about 18MB, mid 6.1MB, far 2MB; these are deferred downloads.
- A visible upper-right “室内入口 · 3” button opens the existing room directory. Gold doorway veils are easier to see. Mobile clock placement avoids the minimap.
- Flight cloth uses body-relative airflow/gravity targets and damped inertia, with two extra cloth joints per side and progressive curvature. Only eligible existing Train influences are redistributed, with at most four weights. Waist attachments and non-cloth weights are preserved; original source model and skin binaries remain intact. This is bounded secondary animation, not a full cloth/aerodynamic solver.

## Evidence
102 source checks passed. Desktop route bot used real keyboard movement and collision from the spawn to Ember Cafe (roughly 46m), then entered and returned. Simulated 390x844 touch entry/return and mid-LOD tower import passed. Both tested starts made zero new tower-model requests until the camera approached it. Four clock layers remained visible, legacy masonry was absent, and no page/HTTP errors occurred in those checks.

The final 31-bone runtime cloth rig had zero invalid weights or nonfinite bone matrices in the tested sequence. A valid continuous in-game clip was captured (curved-cape-flight.webm, about 1.24MB). Side/quarter views and daylight/dusk/rain-night tower views were reviewed. The added night facade illumination is a local material approximation, preserving texture contrast without adding city-wide lights. Final high-quality textures were separately checked for actual 4096/2048/1024 dimensions and shader compilation.

Blender QA: all three tower meshes pass, zero errors/warnings. Welded the generated mesh, removed the remaining roughly 1mm-squared nonmanifold flap, normalized the base, and kept the source original. Editable game asset: art/landmarks/elizabeth-tower/Elizabeth-Tower-Hunyuan-Game.blend. Source provenance and QA summary are beside it. Development evidence: outputs/evidence/landmark-cloth-0896/ from the workspace root.

## Accuracy and remaining gaps
Nominal tower height follows [UK Parliament](https://www.parliament.uk/about/living-heritage/building/palace/architecture/palacestructure/towers-of-parliament/). Clock band is calibrated to the existing 55m game clock contract. Generated ornament/back faces and some proportions remain inferred from the concept/reference; this is not a certified 1:1 reconstruction. Stone, blue-grey roof and navy/gold clock treatment remain grounded in the reference, with restrained lighting enhancement.

Only this landmark exterior is replaced. Abbey, Palace, Eye and Tower Bridge still need further asset work. Landmark interiors are not opened: the three enterable rooms remain fictional cafe/shop/civic hall spaces. Vehicle/crowd geometry and full-map traffic/performance are not certified finished or bug-free. No external generation/payment was performed this iteration.
