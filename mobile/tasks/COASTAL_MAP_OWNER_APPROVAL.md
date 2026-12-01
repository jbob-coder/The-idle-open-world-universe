# GS-MAP-001 — Owner approval of coastal registration direction

2026-11-30. The owner responded "Mm Approved" after the reported first migration candidate: 26 existing location IDs assigned proposed positions on the approved map, 25 original route identities retained for recalculation, 12 area IDs, B1/B2 sharing one building, six structural checks reported, and full building inventory, route calibration and APK integration still pending.

Approved reference: GODSEED — Approved Map Visual Reference.png; Library ID libfile_711e13afdd8881919fe3a23fb1c5e727; image snapshot file_00000000cc0481f68d3159d331403e03.
Candidate: [coastal_image_registration_v2.json](coastal_image_registration_v2.json), commit 7bd04335e4de5b7853f1280f63d18891df889cdc, blob 8c33669e4d7af451d2859d7886e8d2207e4e0363.

## Decision
Adapt legacy geography to the approved image instead of forcing the image to match obsolete coordinates. Preserve identities and relevant semantic roles. This approval establishes the direction and candidate placements, not a claim that every roof, road, area boundary, metric distance or traversal is verified. Maintain the old registry until the reviewed migration is safe; no silent save modification.

## Next implementation gate
1. Trace areas and individually identifiable buildings from the exact approved raster; assign stable IDs, footprints where discernible, and image-space pins. Preserve shared-building containment. Mark unresolved or occluded structures rather than invent certainty.
2. Establish a fictional physical scale and trace traversable road/path geometry; account for the image's perspective distortion. Recalculate routes, distances and time consumers. Document old-to-new mappings and changes.
3. Validate containment, topology, coordinates, coverage and route feasibility. Coordinate domain 01/04 independent review before runtime adoption.
4. Implement an offline native map view with separate area/building pin layers, zoom, selection and knowledge/access filtering. Reading the map must not advance time or mutate the world. Verify native build and Galaxy A54 behavior.

Status: owner-approved design direction; implementation and independent technical review pending. This record does not alter the runtime catalog, candidate data, game code, saves, or APK. No new tests executed in this approval-only increment.
