# Habitat OS project brief

> Mandatory source of truth: every human or AI contributor must read this file before planning, prompting, designing, or changing the project.

## Product definition

Habitat OS is an accessibility-centered spatial interaction prototype for student housing. It is not yet a housing platform and must not be presented as a certified accessibility evaluation.

The first case study is **Adaptive Student Housing: An interactive, accessibility-centered digital twin for the next generation of student living.** The experience should help a prospective resident answer: **"Can this room actually support the way I live?"**

The prototype uses one shared 3D room model and one shared state model. Moving furniture must update the visible layout, walking path, illustrative clearance checks, and narrative explanation rather than creating separate disconnected demos.

## Sources and evidence status

Primary project sources:

- [`docs/reference/Chatham_existing_conditions_package2.pdf`](docs/reference/Chatham_existing_conditions_package2.pdf) - LiDAR-derived existing conditions, dated November 1, 2026.
- [`docs/reference/Residential future.pdf`](docs/reference/Residential%20future.pdf) - product vision, priorities, accessibility scenarios, and implementation guidance.

The Chatham dimensions are interior finish-to-finish measurements derived from a LiDAR scan. They are suitable for this prototype but are **not field-verified construction dimensions**. The source specifically calls for tape-checking the main room, entry door, north window, bath, and ceiling heights on the next site visit.

## Chatham geometry

Coordinate convention for the app:

- North/window wall is the top of the source floor plan.
- Use meters internally in Three.js; retain imperial labels in the interface.
- Use the finished floor as `y = 0`.
- Treat architectural shell measurements as fixed until better survey data is available.

| Element | Source dimension | Metric | Confidence / note |
| --- | ---: | ---: | --- |
| Main room interior | 14 ft 8.5 in x 18 ft 5 in | 4.48 x 5.61 m | LiDAR-derived; tape-check required |
| Main room ceiling | 8 ft 1.5 in | 2.48 m | LiDAR-derived; tape-check required |
| Entry/kitchenette corridor width | 5 ft 11.5 in | 1.82 m | Interior width |
| Bath interior | 5 ft 7.5 in x 7 ft 11 in | 1.72 x 2.41 m | LiDAR-derived; tape-check required |
| Overall north-south interior extent shown | 28 ft 8.5 in | 8.75 m | From north wall to entry end on plan |
| Bath door D2 | 2 ft 8 in nominal | 0.81 m | Plan label; clear opening not verified |
| East window W2 wall opening | 2 ft 11 in along wall | 0.89 m | Plan label |
| North wall to start of W2 | 7 ft 3 in | 2.21 m | Plan label |
| Shower | 60 in nominal | 1.52 m | Existing-conditions summary |

Unknown or unverified measurements must remain configuration values, not hard-coded claims. This includes entry door D1 size, exact W1 size and sill height, exact furniture footprints, door maneuvering clearances, control heights, thresholds, and bath fixture clearances.

## Fixed architectural elements

Do not move these when toggling furniture layouts:

- Exterior and interior walls.
- D1 room entry door and its source-plan swing.
- D2 bath door and its source-plan swing.
- W1 north window and W2 east window.
- Kitchenette base, counter, sink, and upper cabinets on the west side of the entry passage.
- Wardrobe starts on the south-east side of the main room; users may move and rotate it in the prototype. Layout switches restore its original placement.
- Wall-mounted AC above the wardrobe.
- Vanity, mirror, toilet, and shower in the bath.
- Soffit over the entry passage.

## Layout and interaction rules

1. Build the room from procedural geometry first. Imported decorative assets must not block core interaction work.
2. Keep room geometry, furniture dimensions, layout transforms, accessibility thresholds, and narrative scripts in separate data modules.
3. Furniture layouts are named states, not duplicated scenes. Switching layouts animates the same furniture objects to new transforms.
4. Every movable object needs a stable ID. Collision, path, clearance, inspection, and narrative systems must reference that ID.
5. Preserve doors' full animation arcs and show collisions or blocked maneuvering zones rather than silently allowing overlaps.
6. Recalculate the walking route and illustrative clearance overlays whenever a movable object changes position.
7. AI or scripted narration may request only allow-listed actions such as `openDoor`, `moveFurniture`, `setLighting`, `playAnimation`, and `inspectClearance`. The application validates every action before execution.
8. First-person movement, doors, lights, object inspection, two layouts, one illustrative accessibility scenario, and the Move-In Day narrative are launch requirements.
9. Every feature must communicate a real resident benefit. Visual spectacle alone is not sufficient.
10. Labels must distinguish **measured**, **inferred**, and **illustrative** information.

## Furniture configuration A - Existing / shared room

Purpose: reproduce the source plan as the baseline and let users understand the room as found.

- Two beds run north-south against the west and east sides of the main room.
- Two desks sit side-by-side along the north wall beneath/near W1, each with a chair.
- A small round table and chair occupy the center zone.
- An armchair and small cabinet sit on the west side.
- A sofa sits on the east side.
- The wardrobe starts at the south-east edge of the main room and can be repositioned by the user.
- The entry bench remains in the entry area.

This configuration is documentary. Dashed furniture in the source drawing represents furniture as found, but exact furniture dimensions and coordinates still require model- or field-level validation.

## Furniture configuration B - Open-path accessibility demonstration

Purpose: visibly demonstrate how furniture choices affect circulation without claiming the existing room is compliant.

- Keep both beds parallel along the west and east walls, but position them to maximize the continuous center route and expose at least one clear side-transfer approach for demonstration.
- Keep the desks together on the north wall; designate one desk as the accessible workstation and reserve an illustrative 30 x 48 in clear floor space at its approach.
- Move the round table and loose center chair out of the primary route into a perimeter position or a stowed state.
- Reposition the armchair, cabinet, and sofa along perimeter zones only when their measured footprints do not intrude on the route, turning zone, doors, wardrobe, windows, AC, or kitchenette access.
- Visualize a target 36 in continuous route from D1 into the main room and to the accessible workstation/bed approach.
- Visualize a target 60 in turning circle or compliant T-shaped turning space in the main room.
- Show any failed target in amber/red with a plain-language explanation; never reshape the room or furniture invisibly to force a pass.

Configuration B is a **design hypothesis**. Final transforms must be chosen and tested against the actual 3D furniture footprints. If both beds and supplied furniture cannot meet the illustrative targets, the app must show that conflict honestly.

## Accessibility assumptions

These values support an educational visualization only. They do not establish ADA compliance, replace an accessibility professional, or prove that this specific dorm is an accessible dwelling unit.

- Accessible route target: 36 in (915 mm) continuous clear width. A short doorway-like restriction may be represented at 32 in (815 mm) only when no longer than 24 in (610 mm).
- Door opening target: 32 in (815 mm) minimum clear width measured with the door open 90 degrees. The D2 plan label is nominal leaf/opening information and must not be treated as verified clear width.
- Wheelchair clear floor-space target: 30 x 48 in (760 x 1220 mm).
- Turning target: 60 in (1525 mm) diameter, or a T-shaped space within a 60 in square with 36 in minimum arms/base.
- Door maneuvering clearance depends on approach, swing, latch, and closer. Do not show a simple pass/fail until those inputs are modeled.
- Doors may swing into a turning space, but clear floor spaces and maneuvering zones must be evaluated separately.
- Route and clear-space overlays assume a level, firm, stable, slip-resistant floor; thresholds and slopes have not been verified.
- Controls, handles, storage, windows, kitchenette, bath fixtures, and shower are not assumed reachable or usable merely because a route reaches them.
- Sensory mode assumptions: adjustable lighting, reduced visual clutter, optional motion, captions/text equivalents, no meaning conveyed by color alone, and user-controlled notifications.
- Limited-dexterity mode assumptions: keyboard and switch-compatible controls, generous targets, no drag-only interaction, voice as optional rather than required input, and simulated lever/automated operation where appropriate.
- Honor `prefers-reduced-motion`; provide non-animated layout changes and camera transitions.

Official dimensional references:

- [U.S. Access Board - ADA Accessibility Standards](https://www.access-board.gov/ada/)
- [ADA.gov - 2010 ADA Standards for Accessible Design](https://www.ada.gov/law-and-regs/design-standards/2010-stds/)

## Required accessibility scenarios

1. **Mobility:** doorway clearance, turning space, workstation/bed approach, and routes around furniture.
2. **Sensory environment:** adjustable lighting, reduced visual clutter, notification control, and a low-stimulation routine preview.
3. **Limited dexterity:** optional voice commands, keyboard/switch alternatives, reachable-control visualization, smart lighting, and door-operation simulation.

All scenario results must use language such as **illustrative**, **target**, **potential obstruction**, or **requires verification** until reviewed against verified site data and applicable requirements.

## Definition of the first presentable release

- The 3D room renders reliably.
- First-person exploration works.
- At least one door opens and closes with collision-aware state.
- Lights and room/furniture information are interactive.
- Configurations A and B visibly change the furniture state.
- One accessibility scenario displays illustrative measurements and honest failures.
- The Move-In Day narrative can be completed.
- The site is deployed with a stable fallback build.
- The case study uses screenshots or recordings from the real implementation and makes no unsupported research or compliance claims.

