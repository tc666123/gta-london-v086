# GTA London 0.8.9.5 — verified scope

2026-12-08. Based on e664b57; preserves the approved Hunyuan character and Claude changes.

Changes: three enterable-room directory entries navigate to actual doors; gold arch portals, visible return-to-street control and bilingual labels. Cloth uses weather wind in metres/second, anchored mid-length deformation and airborne downwash. Car paint/glass use dielectric response; crowd fabric and skin have different surface roughness. These surface edits do not replace the simplified vehicle/crowd geometry.

Validation: 94 source tests pass. Desktop and 390x844 simulated touch checks selected all three destinations, inspected actual collision-planner routes and exercised room entry/return. Tests placed the player at each door; they do not establish that every route was walked end-to-end. No page/HTTP errors in those tests. Same-camera cloth and city-material stills were captured; an attempted standalone animation recording produced an empty clip and is not accepted as motion evidence. Full flight-transition and phone hardware coverage remains pending.

Known gaps: city/crowd/vehicle geometry remains simplified; AAA parity is not achieved. Existing performance, traffic, navigation and combat problems are not certified absent across the entire map. The three interiors are fictional cafe/shop/civic hall rooms; major landmarks remain exterior viewing destinations.

Hunyuan Elizabeth Tower: generated and downloaded, original 123,134,364 bytes retained locally; Blender master and 180k/45k/12k candidates saved. Mesh QA still fails and no candidate is included in this release. Abbey upload has not been submitted. No payment or subscription was made.

Evidence: outputs/evidence/interior-wayfinding-0895/{desktop,mobile}.json and outputs/evidence/flight-cloth-0895/ under the development workspace. Local preview: http://127.0.0.1:8093/?v=0895. Public deployment is verified separately after publishing.
