# London 0.9.5.8

## Routes

In Explore, use the map to find Westminster Abbey's north entrance, British Museum or UCL Main Quad. The Palace retains the separate Hall and its story. The Abbey is a new visit. Only exteriors have been added at the two Bloomsbury stops.

The north transept leads south to Poets’ Corner. Turn east at the crossing and walk around the sanctuary to Henry VII's Lady Chapel. To the west, pass through the quire and enter the cloisters from either opening in the south aisle of the nave. The east walk connects to an octagonal Chapter House. Exit by the same north door.

## Sources and limits

- [Abbey visitors](https://www.westminster-abbey.org/visit-us), [cloisters](https://www.westminster-abbey.org/history/explore-our-history/the-cloisters) and [Chapter House](https://www.westminster-abbey.org/history/explore-our-history/chapter-house). The route, pillars, rose windows, stall screens, tile fields and vaults are authored interpretations. Individual monuments, glass subjects, painted sculpture, changes in floor level and visitor restrictions are incomplete.
- [British Museum learning guide](https://www.britishmuseum.org/sites/default/files/2019-11/Visit_guide_self_directed_visits_2014.pdf#page=4). The column positions and 244 coarse roof facets come from the local map snapshot. Seams, mouldings, openings and ribbed dome are modelled. The south front uses a shallow relief with a [licensed panorama detail](../dist/assets/bloomsbury/SOURCES.md). The glass tessellation is illustrative.
- [UCL Wilkins Building and Main Quad](https://www.ucl.ac.uk/estates/ucl-venues/conference-and-venue-hire/wilkins-building-and-main-quad). Main portico, stair, drum and lantern only. Nearby university blocks retain generated facades.
- The map has many covered vehicle routes and service access points. A plan intersection alone cannot establish missing headroom. No blanket deletion of road segments.

## Verification

Run `node --test --test-concurrency=2 tests/*.mjs`. The Abbey route test uses the live movement rules, including the sanctuary exclusion, both cloister entrances, the guide and return to the north door. It does not guarantee every camera angle or system memory configuration.
