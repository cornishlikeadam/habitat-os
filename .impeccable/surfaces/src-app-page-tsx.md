---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: ["src/app/globals.css","src/components/room-experience.tsx"]
---

# Chatham room experience

Mode: Experience

Audience: prospective student residents evaluating the physical feel and usability of the documented Chatham dorm.

Job: enter the room quickly, understand its measured shell and as-found furnishings, then switch between orbit and first-person exploration without learning a complex interface.

Primary action: Enter the Room.

Evidence: the LiDAR-derived existing-conditions package and `PROJECT_BRIEF.md`. Dimensions remain labeled by confidence; no accessibility compliance claim appears.

Constraints: single interactive route; procedural React Three Fiber scene; JSON-driven geometry and furniture; orbit and pointer-lock modes; responsive onboarding; no hand tracking.

## Direction contract

THESIS: The measured room is the interface. Refuse the generic real-estate hero and let the procedural Chatham model occupy the first viewport as evidence, not decoration.

OWN-WORLD: A restrained survey-folio system drawn from the existing-conditions package: warm drafting white, graphite structure, muted teal controls, and a single amber status color. Crisp rules, condensed architectural headings, and quiet measurement labels frame the 3D model without card clutter.

STORY: A prospective resident sees the documented room, enters it, then chooses how to explore. Controls explain orbit and walking plainly while evidence labels distinguish LiDAR measurements from inferred openings and furniture footprints.

FIRST VIEWPORT: The 3D room fills the browser. A compact title block sits at the upper left; a measured-status line anchors the upper right. Before entry, the camera holds an elevated south-east cutaway view and the primary button sits low on the left. On entry, the shell recedes and a slim navigation rail exposes Orbit and Walk.

FORM: Code-led immersive spatial viewer, first in the ordered structure list because the product mechanism itself is the proof. The established source-document world is extended directly; seed: none (unavailable).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
