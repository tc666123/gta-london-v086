# St Paul's Cathedral candidate — sources, license and limits

This is authored Three.js geometry with generic CC0 detail textures and architectural
surface samples. The eleven WebP finishes added in 0.9.5.6–7 derive from the
project owner's supplied interior references, separate from the CC0 materials.
Only building details are used. The three visible painted bays repeat around
the dome. The sampler does not reconstruct unseen paintings or visitor faces. It is not
Hunyuan output, a photogrammetric reconstruction, a measured survey or an
official Cathedral representation. The exterior defaults to `accepted:false`.
No existing approved landmark is replaced by this module.

## Verified architectural references

- [St Paul's official floor/map](https://www.stpauls.co.uk/explore-our-map): nave,
  dome crossing, quire, aisles and galleries; overall Dome height rounded to111m.
- [Official accessibility plan](https://www.stpauls.co.uk/sites/default/files/2022-07/st_pauls_accessibility_map.pdf): west entrance, north/south transepts,
  nave/quire aisles and location of crypt/gallery routes. The implementation has
  a cross-shaped navigable main floor; crypt and galleries are not navigable.
- [City of London, St Paul's Heights Study,2015, part1, pages7–9](https://www.cityoflondon.gov.uk/assets/Services-Environment/planning-protected-views-tall-buildings-st-pauls-heights-study-part-1-2015.pdf): adopted overall length169.2m, breadth75m, cross height111.6m; principal datums36m nave roof,42m peristyle base,65.5m dome base,84.8m dome crown. This candidate allocates the published overall length across the body and west approach; that allocation is inferred.
- [Historical views and dimensions, Project Gutenberg](https://www.gutenberg.org/files/48491/48491-h/48491-h.htm): useful cross-check for body length excluding steps and relative nave/aisle proportions; historical measurements differ from the City study.

Visual references were actually opened for inspection; none are redistributed
as model textures:

- [West front photograph](https://commons.wikimedia.org/wiki/File:St_Pauls_Cathedral_from_West_adj.JPG): paired two-tier portico, southern clock versus northern oculus, tower belfry and caps.
- [Choir looking east, David Iliff](https://commons.wikimedia.org/wiki/File:St_Paul%27s_Cathedral_Choir_looking_east,_London,_UK_-_Diliff.jpg): dark carved stalls, warm individual lamps, pale masonry and ornamental vault rhythm.
- Official floor plan and City study elevation/plan diagrams were downloaded to
  workspace `work/stpauls-references/` for local research. They are not packaged
  under runtime assets.

## Legal free model search and rejections

1. [Mint, St Paul's Cathedral](https://mint.gg/free-3d-models/st-pauls-cathedral), CC0: available publicly as a GLB. Front/side/top previews were inspected. Rejected: nearly square footprint, circular west portico, condensed wings and incorrect overall proportions. Its CC0 status does not establish architectural accuracy. No Mint geometry is shipped here.
2. [PeeJaa, Sketchfab St Pauls](https://sketchfab.com/3d-models/st-pauls-cathedral-814db0fbc32448799393914f2fa9513b): public metadata reports113,712 triangles and Free Standard license. Authorized download API returned401 without a logged-in account; no viewer extraction or access bypass attempted.
3. [artfletch, Fab interior scan](https://www.fab.com/listings/3de4a195-a983-4dcc-abb8-c1a55df7d1f7): described by its creator as a rough interior/crypt scan. A free price was visible, but usable license terms and an authorized download were not established. Not included.

## Runtime assets

Nine1K PBR JPEGs copied from the verified local Poly Haven scans; individual
URLs, hashes and byte sizes are in `provenance.json`.

| Asset | Source | Author | License |
|---|---|---|---|
| White Sandstone Blocks02 | https://polyhaven.com/a/white_sandstone_blocks_02 | Rob Tuytel | CC0-1.0 |
| Large Floor Tiles02 | https://polyhaven.com/a/large_floor_tiles_02 | Rob Tuytel | CC0-1.0 |
| Dark Wooden Planks | https://polyhaven.com/a/dark_wooden_planks | Amal Kumar | CC0-1.0 |

[Poly Haven license](https://polyhaven.com/license) allows modification and
redistribution, including commercial use. These are material scans, not actual
St Paul's materials. No paid generation or asset purchase was used.

The dome/quire painted material is an original low-contrast Canvas ornament
with abstract classical vignettes. It does not reproduce Thornhill's murals or
the Cathedral's mosaics. No whole-room image is projected as fake architecture.

## Location and tightly scoped source footprint

`footprint.json` contains the250-node Cathedral building outline from the
official OpenStreetMap map API, retrieved2026-12-10. **© OpenStreetMap
contributors, ODbL1.0**, [way369161987](https://www.openstreetmap.org/way/369161987),
`building=cathedral`, `wikidata=Q173882`. This is a separate licensed data file.

Adopted dome anchor51.51385,-0.09833 is approximate. Model yaw−83.1405° is
derived from footprint principal-axis analysis for an x-east/z-south world;
it is not a survey bearing. The local positiveZ axis points towards the west
entrance. External project callbacks may return either[x,z] or{x,z}.

Do not remove buildings by a neighbourhood/radius test. Only consider the exact
Cathedral source identity or a verified matching Cathedral footprint after
accepting the candidate. Nearby Chapterhouse, school and street geometry are
separate objects and must remain.

## Visible fidelity gaps and scope

- Detailed west pediment sculpture, rooftop apostle statues, exact tower cap
  profiles and individual Corinthian carvings are omitted/approximate. Generic
  primitive human figures were removed rather than presented as true sculpture.
- Window counts, pier profiles, coffer patterns, inner Dome/drum heights,
  balustrade counts and individual choir stall details are modelling choices.
- Exterior geometry is recognisable and dimension-led but currently below the
  sculptural/material fidelity of the approved Hunyuan landmarks. Do not call
  it equally realistic or automatically replace an accepted landmark.
- The exterior is a closed building shell with decorative openings. The
  separate playable interior has actual arched wall apertures, vaulted ceilings,
  an octagonal crossing shell, curved drum and dome, transepts and open stalls.
- Main floor uses level movement; sanctuary is collision-blocked. Stairs to the
  galleries/crypt and liturgical access rules are not simulated.

API: async `createStPaulsInterior({renderer,quality})` returns room metadata,
`scene`, collision bounds/blocks, entry/exit, NPC/talk positions, evidence and
`updateLighting(altitude)`. It creates no NPC. Attach the existing game host.

Async `createStPaulsExterior({project,renderer})` returns `group`/`root`, bounds,
source footprint, location, outside-stair street approach and `accepted:false`.
Actual west-door architecture sits around localZ73.2; the reachable level
street approach returned as `entrance` is local(0,0,93).
