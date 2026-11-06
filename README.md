# Habitat OS

Habitat OS is an **accessibility-centered spatial interaction prototype**, not a verified accessibility audit. It demonstrates room exploration, shared furniture interaction, illustrative clearance checks, and scripted Move-In Day choices. It does not certify accessibility compliance or claim validated usability outcomes.

**Before making changes, read [`PROJECT_BRIEF.md`](PROJECT_BRIEF.md).** It is the source of truth for Chatham geometry, layout behavior, accessibility assumptions, and the two furniture configurations.

## Live prototype

[Open the Chatham Dorm experience](https://habitat-os-roan.vercel.app)

## Stack

- Next.js App Router with TypeScript
- Tailwind CSS
- Three.js with React Three Fiber and Drei
- Zustand state management

## Getting Started

Use Node.js 20.9 or newer and npm. From this repository, install the locked dependencies and run the development server:

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Start in `src/app/page.tsx`. No API key or account is needed to explore the room. A WebGL-capable browser is required. Optional hand tracking needs webcam permission on localhost or HTTPS and network access to the MediaPipe runtime/model hosts; video inference runs locally. No video upload or recording service is implemented in the product.

For a production build:

```bash
npm run build
npm start
```

The supporting routes are `/research-notes`, `/projects`, `/about`, and `/open-source`. All link back to `/`, the shared live room. The GitHub repository is currently private; contributor/source links require access. Deploying the site does not change repository visibility or assign a reuse license.

The current page includes:

- A procedural React Three Fiber model of the Chatham existing conditions.
- Orbit navigation plus a pointer-lock Walk mode using WASD or arrow keys.
- The documented room shell, openings, kitchenette, bath fixtures, and major as-found furniture.
- Ambient and north-window daylight lighting.
- Locally served PBR texture maps, an HDR environment, soft directional shadows, and dynamic contact shadows. The geometry remains a procedural prototype.
- Half-resolution screen-space ambient occlusion, subtle bloom, filmic tone mapping, color grading, vignette, and FXAA provide the final rendering pass.
- Layout A and a mobility-focused Layout B; select and drag furniture, including the wardrobe and lounge seating, in Orbit view or use directional controls and the 360-degree rotation slider.
- Illustrative turning and main-room route targets update as furniture moves; these are not a complete accessibility assessment.
- An operable entry door.
- Move-In Day combines a short guided arrival with four self-paced A/B/C/D decisions: bedding, décor, study company, and time of day. Preview options before continuing; selected bedding and décor remain visible for that story session. A study partner appears for 12 seconds, or leaves immediately when the chapter changes. Day/golden-hour/night presets and a continuous time slider blend daylight, window color, environment intensity, and warm interior lighting throughout the story. Cinematic shot controls and the resident toggle remain inside the story. Returning to exploration removes both characters, bedding additions, décor, and mood lighting; Layout B, open entry, closed bathroom door, reset zoom, and hidden overlays form the known final state.
- The bathroom door can be opened from the room panel or with E nearby in Walk mode; the walkable area includes the entry and bathroom.
- Optional MediaPipe hand tracking in Orbit view: pinch near an item to move it, turn your wrist while pinching to rotate it, release to drop, spread two hands to zoom the camera, or move an open palm to orbit. Layouts change only through the on-screen buttons. A 400 ms cooldown follows every drop. Enable the camera explicitly in the room panel; turning tracking off stops the stream. Video is processed locally; the tracking model and runtime are downloaded from Google and jsDelivr.
- An index-finger pointer shows where a pinch will aim; its ring turns amber near selectable furniture.

Spatial geometry, dimensions, materials, camera positions, lighting, and furniture transforms live in [`src/data/chatham-room.json`](src/data/chatham-room.json). Layouts can be added or swapped there without changing the scene component.

## Project checks

```bash
npm run lint
npm run build
npx tsx --test src/store/story-store.test.ts src/hooks/gesture-rules.test.ts src/lib/walk-boundary.test.ts
```

## Source material

Reference documents are stored in `docs/reference/` and should remain unchanged unless the user explicitly requests an update.

### Rendering assets

The 1K texture maps and HDR environment in `public/assets/materials/` are from Poly Haven and are distributed under CC0: [Wood Floor Worn](https://polyhaven.com/a/wood_floor_worn), [Wood Table 001](https://polyhaven.com/a/wood_table_001), [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall), [Denim Fabric](https://polyhaven.com/a/denim_fabric), and [Kloppenheim 06 Puresky](https://polyhaven.com/a/kloppenheim_06_puresky). Fabric, wall, and light-wood normal and roughness maps are tinted to match the site photographs; the floor also uses its color map.

## Multi-agent workflow

`main` is the stable source of truth. Each workstream should use its own `agent/<task>` branch, make focused commits, push completed work, and merge substantial changes through a pull request. See `AGENTS.md` for the full collaboration rules.

The story resident is the Michelle character from the [three.js r187 examples](https://github.com/mrdoob/three.js/blob/r187/examples/models/gltf/Michelle.glb), with Idle and Walk clips adapted from its Soldier example (Mixamo). These are embedded application assets under the [Mixamo usage terms](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html), not an asset pack. `scripts/prepare-resident.py` reproducibly builds the resident GLB with rest-pose-aware rotation retargeting; requires Python, NumPy and SciPy. No character service or external asset request is needed at runtime.

Story content and staging are defined in `src/data/move-in-day.json`. `src/lib/story-script.ts` defines the allowed choice structure; `src/store/story-store.ts` validates choices against the active chapter and resets all temporary additions on exit. Existing room actions continue to own doors, layouts, and clearances. Run the story and existing control regressions with `npx tsx --test src/store/story-store.test.ts src/hooks/gesture-rules.test.ts src/lib/walk-boundary.test.ts`.


## Permitted actions and limits

All mouse, keyboard, hand, and narrative systems must use the shared actions below. These are internal application functions, not a public API or a free-form AI tool endpoint.

| Action | Permitted behavior / validation |
| --- | --- |
| `openDoor`, `toggleDoor` | Set or toggle the entry door state. |
| `toggleBathDoor` | Toggle the bathroom door; Walk also supports E nearby. |
| `setLayout` | Select an ID present in the room JSON (`existing` or `mobility`); restore that layout’s furniture state. |
| `select` | Select an existing, unstowed furniture item of a movable kind, or clear selection. |
| `moveFurniture` | Move an existing movable item using finite coordinates; clamp its rotated footprint to the main-room bounds and retain its vertical position. It does not implement complete furniture-to-furniture collision prevention. |
| `rotateFurniture` | Apply a finite yaw rotation to an existing movable item. |
| `setDragging` | Coordinate the mouse drag state so gesture movement yields during a mouse drag. |
| `setMobility`, `showClearance` | Show/hide the illustrative turning and route overlay. |
| `setCameraZoom` | Apply finite zoom values, clamped to 0.65–2. |
| `orbitCamera` | Apply finite, bounded camera-orbit deltas. |
| Story `begin`, `enterStep`, `choose`, `setTime`, `dismissFriend`, `end` | Start/reset the session, enter scripted chapters, accept only options defined for the active chapter, clamp time to day–night, end the temporary visit, and clear all story additions. |

The narrative runner executes only `openDoor`, `setLayout` (mobility), and `showClearance` from the scene script; camera shots are predefined JSON compositions. Story choices are validated against that script. There is no free-form LLM control.

Hand decisions may emit grab, move, drop, camera zoom, or camera orbit. Pinch takes priority, release has hysteresis and a 400 ms cooldown, and hand motion has no layout-changing capability. A grab must be near a projected furniture position. Gestures use the same furniture/camera actions as other controls.

Door operation, main-room movement bounds, and footprint overlays are limited simulations. In particular, furniture collisions with all doors and fixtures, door maneuvering clearances, exact reach, thresholds, slopes, and real-world accessibility are not comprehensively validated.

## Evidence and case study

The `/projects` page presents captures from the running application. Canonical published media live in `public/evidence/`; the capture manifest and procedure live in `docs/evidence/`. Input provenance must distinguish live webcam use from recorded or synthetic inputs. A mouse drag or injected state change must never be presented as a hand-gesture capture.

The prototype demonstrates an operable door, A/B layout changes, furniture translation/rotation, optional hand tracking, illustrative mobility overlays, and a branching scripted story. The evidence supports those interactions only. No user-study findings, measured accessibility improvements, compliance result, or verified accessibility audit is claimed.

Keep `main`, [`PROJECT_BRIEF.md`](PROJECT_BRIEF.md), [`src/data/chatham-room.json`](src/data/chatham-room.json), and [`src/data/move-in-day.json`](src/data/move-in-day.json) as the shared source of truth. Supporting pages describe that implementation; they do not maintain a second room or duplicated layouts. Use a branch and reviewed pull request, preserve the reference PDFs, and update evidence when behavior changes.

The delivered walkthrough is a continuous 48-second excerpt with a moving hand-video inset and inferred skeleton. Its furniture segment uses recorded hand-video pixels processed by the real MediaPipe tracker; it is explicitly labeled **recorded input, not live webcam**. It does not inject landmarks or furniture state. See [`docs/evidence/README.md`](docs/evidence/README.md) for reproduction, attribution, and claim limits, and [`public/evidence/manifest.json`](public/evidence/manifest.json) for the canonical capture manifest and checksums.
