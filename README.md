# Habitat OS

Habitat OS is a shared application workspace built with multiple AI agents.

**Before making changes, read [`PROJECT_BRIEF.md`](PROJECT_BRIEF.md).** It is the source of truth for Chatham geometry, layout behavior, accessibility assumptions, and the two furniture configurations.

## Live prototype

[Open the Chatham Dorm experience](https://habitat-os-roan.vercel.app)

## Stack

- Next.js App Router with TypeScript
- Tailwind CSS
- Three.js with React Three Fiber and Drei
- Zustand state management

## Getting Started

Install dependencies and run the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Start in `src/app/page.tsx`.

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
- Move-In Day is a 30.5-second JSON-scripted tour. It opens the entry, moves into the room, selects Layout B, and temporarily shows illustrative clearance and workstation approach targets. A stylized, procedural resident can be shown or hidden. On completion or early finish, the tour leaves Layout B selected, the entry door open, the bathroom door closed, camera zoom reset, and the overlays hidden; the resident toggle retains its chosen state.
- The bathroom door can be opened from the room panel or with E nearby in Walk mode; the walkable area includes the entry and bathroom.
- Optional MediaPipe hand tracking in Orbit view: pinch near an item to move it, turn your wrist while pinching to rotate it, release to drop, spread two hands to zoom the camera, or move an open palm to orbit. Layouts change only through the on-screen buttons. A 400 ms cooldown follows every drop. Enable the camera explicitly in the room panel; turning tracking off stops the stream. Video is processed locally; the tracking model and runtime are downloaded from Google and jsDelivr.
- An index-finger pointer shows where a pinch will aim; its ring turns amber near selectable furniture.

Spatial geometry, dimensions, materials, camera positions, lighting, and furniture transforms live in [`src/data/chatham-room.json`](src/data/chatham-room.json). Layouts can be added or swapped there without changing the scene component.

## Project checks

```bash
npm run lint
npm run build
```

## Source material

Reference documents are stored in `docs/reference/` and should remain unchanged unless the user explicitly requests an update.

### Rendering assets

The 1K texture maps and HDR environment in `public/assets/materials/` are from Poly Haven and are distributed under CC0: [Wood Floor Worn](https://polyhaven.com/a/wood_floor_worn), [Wood Table 001](https://polyhaven.com/a/wood_table_001), [Painted Plaster Wall](https://polyhaven.com/a/painted_plaster_wall), [Denim Fabric](https://polyhaven.com/a/denim_fabric), and [Kloppenheim 06 Puresky](https://polyhaven.com/a/kloppenheim_06_puresky). Fabric, wall, and light-wood normal and roughness maps are tinted to match the site photographs; the floor also uses its color map.

## Multi-agent workflow

`main` is the stable source of truth. Each workstream should use its own `agent/<task>` branch, make focused commits, push completed work, and merge substantial changes through a pull request. See `AGENTS.md` for the full collaboration rules.
