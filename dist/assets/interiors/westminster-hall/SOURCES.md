# Westminster Hall interior interpretation — 2026-12-10

This is an authored, navigable architectural interpretation of Westminster Hall.
It is not a laser scan, a measured survey, a claim to exact architectural fidelity,
or an official visitor representation. The game desk, evidence stands, abstract
floor plaques and stylised roof shields are fictional gameplay dressing.

## Architectural evidence

- UK Parliament, [The hammer-beam roof](https://www.parliament.uk/about/living-heritage/building/palace/westminsterhall/architecture/the-hammer-beam-roof-/): 20.7 × 73.2 metres; commissioned in 1393; oak hammerbeams, arch braces, roof slopes supported from reinforced walls; working heights about 28m; clear floor without columns. Adopted footprint and 27.7m approximate ridge.
- UK Parliament, [Early history](https://www.parliament.uk/about/living-heritage/building/palace/westminsterhall/architecture/early-history/): massive stone walls, original internal arcade; surviving walls are slightly curved. This interpretation has straight wall centre lines, not survey curvature.
- UK Parliament, [Roof virtual-tour transcript](https://www.parliament.uk/visiting/online-tours/virtualtours/westminster-hall-tours/roof/): posts, braces, rafters, trusses, carved angels; kings in niches on south wall. Our high-level timber silhouette uses hammerposts and shaped braces. It does not reproduce individual carvings or statues.
- Historic England, [Grade I list entry 1226284](https://historicengland.org.uk/listing/the-list/list-entry/1226284): great north window/entry, late C14 roof, sculpture beside dais arch. The north portal and south stepped termination anchor orientation.
- [Urban75 2010 photographs](https://www.urban75.org/london/westminster-hall-parliament-photos.html) and image-search thumbnails were visual references for wall/window proportions and floor/bench character only. No photographs from those sites are redistributed, projected onto walls, or used as textures.

Heights of windows, precise tracery, 13 equally spaced trusses, steps, furniture
positions and mouldings are approximate modelling choices. Geometry has real
pointed window apertures, 1.3m jamb depths, framed glass, compound timber trusses,
pitched roof, entry vestibule and stone steps. The uncolumned floor is navigable;
south steps use a collision barrier because the game has level-floor movement.

## Free PBR materials

All nine texture files are local 1K JPEGs from the public Poly Haven API. See
`provenance.json` for original download URLs, sizes and SHA-256 hashes.

| Material | Source | Creator | License |
|---|---|---|---|
| Large Floor Tiles 02 | https://polyhaven.com/a/large_floor_tiles_02 | Rob Tuytel | CC0-1.0 |
| White Sandstone Blocks 02 | https://polyhaven.com/a/white_sandstone_blocks_02 | Rob Tuytel | CC0-1.0 |
| Dark Wooden Planks | https://polyhaven.com/a/dark_wooden_planks | Amal Kumar | CC0-1.0 |

[Poly Haven asset license](https://polyhaven.com/license) permits commercial use,
modification and redistribution under CC0. These are generic material scans,
not actual Westminster stone or oak. No generation fees or paid assets used.

## Runtime contract

`createWestminsterHall({renderer,quality})` is asynchronous and intended for
first-entry lazy import. It loads only same-origin textures. It returns the
scene, blocks, bounds, entry, exit, npcPosition, talkPosition, evidence positions,
lighting and updateLighting(altitude). Call the room's updateLighting rather
than applying the tiny 10×12m rooms' light intensities.

The module creates no NPC; the host system attaches its existing host at
`npcPosition`. Evidence identifiers: `hall-history`, `hall-roof`, `hall-archive`.

## Standalone browser QA and remaining differences

Captured using local Three.js r160 in headless Chromium, ACES exposure 1.15,
1440×900 desktop and 390×844 simulated mobile, eye height 1.65m. Actual PNGs
and diagnostics: workspace `outputs/evidence/westminster-hall-20261210/`.
Capture script: workspace `work/capture-hall.mjs`. The capture contains only
this room; final host/entrance/input integration must be verified in the game.

- Final entry view: 17 main-pass draw calls, 190,364 triangles; 17 geometries,
  15 textures including the PMREM target and shadow map, 16 visible material
  roles, 13 collision boxes; no nonfinite vertex coordinates.
- One shadow-casting directional source, 2048 map desktop / 1024 mobile;
  five non-shadow roof fill sources; no postprocessing inside this module.
- No JavaScript errors or failed resource requests in the final fixture.
- Inspected entry, level view, roof, side, south termination and mobile PNGs.
  The first pass had tiny outdoor paving and muddy sepia walls. Those were
  replaced with large grey interior floor tiles and neutral pale sandstone.
- Major beams, furniture and trim have 2–3cm rounded/bevelled geometry before
  batching; curved braces/mouldings use extruded bevels. Rough stone and oak
  differ from iron and brass. Low-strength environment fill makes edge and
  metal response readable while preserving direct daylight shadows.

Remaining differences: roof/tracery repeats are regular and visibly authored;
the scan materials are generic, the actual stones and timbers vary more. The
great windows use simplified clear glazing rather than a reproduction of the
real stained glass. Historic sculpture, exact south-door detailing and the
curve of the side walls are omitted. Furniture and interpretation stands are
gameplay additions. No real-device mobile FPS or photogrammetric accuracy is
claimed, and standalone captures do not establish full-game playability.
