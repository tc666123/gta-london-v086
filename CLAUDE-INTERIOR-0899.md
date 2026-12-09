# Claude review and interior detail pass — 2026-12-09

Based on Claude commit `378408f` (0.8.9.8), itself based on the accepted Palace integration `9c0dc15`. Preserves Claude's blade shaders, area scores, cape chain and venue interactions, plus the Hunyuan tower, Palace and approved angel binaries. The authoritative development copy was merged separately, retaining its local differences.

## Findings and changes

- Claude's new presentation imports still had cached parent URLs from older releases. Updated the entry chain so returning players receive the same presentation module and score instance.
- The real cafe frame showed a capsule clerk, green sphere plants, box pastries, blank wall and outdoor stone paving. Replaced the obvious placeholders with existing skinned staff and imported CC0 croissants, foliage and coffee equipment; added measured material scale, scanned wood floor/plaster, built counter mouldings, shelf hardware, porcelain, display glazing and back-bar fittings. Physical lighting now includes indoor reflection capture. The room's prior exit, dialogue and purchase logic remains.
- Detail assets load on first interior entry, not during the title/city boot. Failure retains the old usable room. Shared assets avoid downloading another set for every venue.
- Corrected venue lighting so each room keeps its intended light level; removed the misleading indoor "E TO ENTER" board.

## Sources

Poly Haven CC0: [Croissant](https://polyhaven.com/a/croissant), [Potted Plant 01](https://polyhaven.com/a/potted_plant_01), [CoffeeCart 01](https://polyhaven.com/a/CoffeeCart_01), [Wood Floor](https://polyhaven.com/a/wood_floor), [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall). Raw glTF, original textures and source/byte manifest are under `dist/assets/interiors/cafe/`. No paid generation was submitted. Existing Sam character is reused; this is not a new scanned Nora likeness.

## Evidence and limits

Local evidence: `outputs/evidence/claude-review-0898/` and `outputs/evidence/interior-0899/` in the workspace. Captures are actual Three.js frames. Review covers entry/exit and conversation in all three venues, area-score switching, shader compilation and continuous angel pose calls; detailed reports contain any runtime/network failures. Automated viewport emulation is not a physical phone performance measurement. Audio transitions were checked through decoding and state, not a subjective listening approval.

This is a first asset/material improvement, not photorealistic AAA acceptance. Staff still share one modest-detail human template, lack bespoke facial animation and individual clothing. Shelf hardware and architecture remain authored primitives, with limited indirect shadows and no independently reconstructed real London cafe. The complete city, traffic, detailed interiors of landmarks and every requested action are not certified by these checks. Do not replace this limitation with a claim that all historic issues are solved.

Verification: 108 source tests and 45 publication checks passed. Desktop and simulated 390×844 phone runs passed with no recorded JavaScript, shader or asset HTTP errors; all three venue conversations and Strand→Westminster music transitions worked. Both runs confirmed zero cafe-detail downloads before entering an interior. Staff geometry is reused, not a promised bespoke high-fidelity NPC.
