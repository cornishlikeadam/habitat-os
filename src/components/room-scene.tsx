"use client";

import { ContactShadows, Environment, Html, Line, OrbitControls, PointerLockControls, RoundedBox, SoftShadows, useTexture } from "@react-three/drei";
import { Bloom, BrightnessContrast, EffectComposer, FXAA, HueSaturation, SSAO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Group, MathUtils, PerspectiveCamera, Plane, RepeatWrapping, SRGBColorSpace, Color, MeshBasicMaterial, Vector2, Vector3 } from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import roomData from "@/data/chatham-room.json";
import { StoryDressing } from "./story-dressing";
import { SceneLighting } from "./scene-lighting";
import { useStoryStore } from "@/store/story-store";
import { ResidentAvatar } from "./resident-avatar";
import moveInDay from "@/data/move-in-day.json";
import { movableKinds, useRoomStore, type Furniture } from "@/store/room-store";
import { canWalk } from "@/lib/walk-boundary";
import type {
  BoxPart,
  MaterialKey,
  RoomConfig,
  SceneObject,
  Vector3Tuple,
  ViewMode,
} from "@/types/room";

const room = roomData as unknown as RoomConfig;

const textureSets = {
  oak: { name: "wood_floor_worn", repeat: [1.5, 2], colorMap: true, normal: 0.3, roughness: 0.82 },
  oakLight: { name: "wood_table_001", repeat: [1, 1], colorMap: false, normal: 0.22, roughness: 0.75 },
  wall: { name: "painted_plaster_wall", repeat: [1.5, 1], colorMap: false, normal: 0.14, roughness: 0.95 },
  linen: { name: "denim_fabric", repeat: [5, 5], colorMap: false, normal: 0.15, roughness: 0.92 },
  linenDark: { name: "denim_fabric", repeat: [5, 5], colorMap: false, normal: 0.15, roughness: 0.92 },
  upholstery: { name: "denim_fabric", repeat: [4, 4], colorMap: false, normal: 0.2, roughness: 0.9 },
  upholsteryDark: { name: "denim_fabric", repeat: [4, 4], colorMap: false, normal: 0.2, roughness: 0.9 },
} as const;

function TexturedMaterial({ materialKey }: { materialKey: keyof typeof textureSets }) {
  const config = textureSets[materialKey];
  const base = `/assets/materials/${config.name}`;
  const loaded = useTexture([`${base}_Diffuse.jpg`, `${base}_nor_gl.jpg`, `${base}_Rough.jpg`]);
  const maps = useMemo(() => {
    const copies = loaded.map((source) => {
      const texture = source.clone();
      texture.wrapS = texture.wrapT = RepeatWrapping;
      texture.repeat.set(config.repeat[0], config.repeat[1]);
      texture.anisotropy = 4;
      texture.needsUpdate = true;
      return texture;
    });
    copies[0].colorSpace = SRGBColorSpace;
    return copies;
  }, [loaded, config]);
  useEffect(() => () => maps.forEach((map) => map.dispose()), [maps]);
  const fabric = materialKey.startsWith("linen") || materialKey.startsWith("upholstery");
  return <meshPhysicalMaterial sheen={fabric ? 0.55 : 0} sheenRoughness={0.85} sheenColor="#c5b8a2" color={materialKey === "oak" ? "#ae8b72" : room.palette[materialKey]} map={config.colorMap ? maps[0] : null} normalMap={maps[1]} normalScale={new Vector2(config.normal, config.normal)} roughnessMap={maps[2]} roughness={config.roughness} metalness={0} />;
}

interface RoomSceneProps {
  entered: boolean;
  mode: ViewMode;
  onLockChange: (locked: boolean) => void;
  storyStep: string | null;
  showAvatar: boolean;
  storyShot: string | null;
  shotStarted: number;
}

function WindowMaterial() {
  const active = useStoryStore((s) => s.active);
  const material = useRef<MeshBasicMaterial>(null);
  const phase = useRef(0);
  const color = useMemo(() => new Color(), []);
  const other = useMemo(() => new Color(), []);
  useFrame((_, delta) => {
    const state = useStoryStore.getState();
    const target = state.active ? state.time : 0;
    phase.current = !state.active || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? target : MathUtils.damp(phase.current,target,2,Math.min(delta,.1));
    const n=Math.min(1,Math.floor(phase.current)); const t=phase.current-n;
    color.set(moveInDay.lighting[n].window).lerp(other.set(moveInDay.lighting[n+1].window),t);
    if (material.current) material.current.color.copy(color);
  });
  return active ? <meshBasicMaterial ref={material} color="#c6deeb" /> : <meshStandardMaterial color={room.palette.glass} roughness={.18} metalness={0} transparent opacity={.42} />;
}

function RoomMaterial({
  materialKey,
  roughness = 0.72,
}: {
  materialKey: MaterialKey;
  roughness?: number;
}) {
  if (materialKey in textureSets) return <TexturedMaterial materialKey={materialKey as keyof typeof textureSets} />;
  if (materialKey === "glass") return <WindowMaterial />;
  const isGlass = false;
  return (
    <meshStandardMaterial
      color={room.palette[materialKey]}
      roughness={isGlass ? 0.18 : materialKey === "ceramic" ? 0.32 : materialKey === "tile" ? 0.55 : roughness}
      metalness={materialKey === "metal" ? 0.65 : 0}
      transparent={isGlass}
      opacity={isGlass ? 0.42 : 1}
    />
  );
}

function BoxMesh({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  size,
  material,
  castShadow = true,
  receiveShadow = true,
}: {
  position?: Vector3Tuple;
  rotation?: Vector3Tuple;
  size: Vector3Tuple;
  material: MaterialKey;
  castShadow?: boolean;
  receiveShadow?: boolean;
}) {
  const fabric = material.startsWith("linen") || material.startsWith("upholstery");
  if (fabric) return <RoundedBox args={size} radius={Math.min(0.035, ...size.map((v) => v / 4))} smoothness={4} position={position} rotation={rotation} castShadow={castShadow} receiveShadow={receiveShadow}><RoomMaterial materialKey={material} /></RoundedBox>;
  return (
    <mesh
      position={position}
      rotation={rotation}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      <boxGeometry args={size} />
      <RoomMaterial materialKey={material} />
    </mesh>
  );
}

function ArchitecturalBox({
  part,
  mode,
  cutaway = false,
}: {
  part: BoxPart;
  mode: ViewMode;
  cutaway?: boolean;
}) {
  if (part.visibleIn && part.visibleIn !== mode) return null;

  if (cutaway && mode === "orbit") {
    if (part.position[1] > 1.5) return null;
    const cutHeight = Math.min(part.size[1], 1.22);
    const position: Vector3Tuple = [
      part.position[0],
      part.size[1] > 1.22 ? cutHeight / 2 : part.position[1],
      part.position[2],
    ];
    const size: Vector3Tuple = [part.size[0], cutHeight, part.size[2]];
    return <BoxMesh position={position} size={size} material={part.material} />;
  }

  return (
    <BoxMesh position={part.position} size={part.size} material={part.material} />
  );
}

function WindowObject({ object }: { object: SceneObject }) {
  const [width, height, depth] = object.size;
  const frame = Math.min(width, height) * 0.055;
  return (
    <group position={object.position} rotation={object.rotation}>
      <BoxMesh size={object.size} material="glass" castShadow={false} />
      <BoxMesh position={[0, height / 2, 0]} size={[width + frame, frame, depth * 1.9]} material="frame" />
      <BoxMesh position={[0, -height / 2, 0]} size={[width + frame, frame, depth * 1.9]} material="frame" />
      <BoxMesh position={[width / 2, 0, 0]} size={[frame, height, depth * 1.9]} material="frame" />
      <BoxMesh position={[-width / 2, 0, 0]} size={[frame, height, depth * 1.9]} material="frame" />
      <BoxMesh position={[0, 0, 0]} size={[frame * 0.7, height, depth * 1.7]} material="frame" />
    </group>
  );
}

function DoorObject({ object }: { object: SceneObject }) {
  const [width, height, depth] = object.size;
  const open = useRoomStore((s) => s.doorOpen);
  const toggle = useRoomStore((s) => s.toggleDoor);
  const bathOpen = useRoomStore((s) => s.bathDoorOpen);
  const toggleBath = useRoomStore((s) => s.toggleBathDoor);
  return (
    <group position={object.position} rotation={object.rotation}>
      <group position={[-width / 2, 0, 0]} rotation={[0, (object.id === "D1" ? open : bathOpen) ? -Math.PI / 2 : 0, 0]} onClick={(e) => { e.stopPropagation(); if (object.id === "D1") toggle(); else toggleBath(); }}>
      <group position={[width / 2, 0, 0]}>
      <BoxMesh size={object.size} material={object.material} />
      <mesh position={[width * 0.36, 0, depth * 0.72]} castShadow>
        <sphereGeometry args={[0.045, 18, 18]} />
        <RoomMaterial materialKey="metal" roughness={0.3} />
      </mesh>
      <BoxMesh position={[0, height * 0.39, depth * 0.6]} size={[width * 0.82, 0.025, depth * 0.35]} material="oak" />
      </group></group>
    </group>
  );
}

function BedObject({ object }: { object: SceneObject }) {
  const [width, height, depth] = object.size;
  const accent = object.accentMaterial ?? "oakLight";
  return (
    <group position={object.position} rotation={object.rotation}>
      <BoxMesh position={[0, -height * 0.33, 0]} size={[width, height * 0.24, depth]} material={accent} />
      <BoxMesh position={[0, -height * 0.04, 0]} size={[width * 0.96, height * 0.34, depth * 0.96]} material={object.material} />
      <BoxMesh position={[0, height * 0.18, -depth * 0.34]} size={[width * 0.72, height * 0.16, depth * 0.2]} material="linenDark" />
      <BoxMesh position={[0, height * 0.17, -depth * 0.49]} size={[width, height * 0.85, 0.055]} material={accent} />
    </group>
  );
}

function DeskObject({ object }: { object: SceneObject }) {
  const [width, height, depth] = object.size;
  const leg = 0.045;
  return (
    <group position={object.position} rotation={object.rotation}>
      <BoxMesh position={[0, height * 0.43, 0]} size={[width, 0.08, depth]} material={object.material} />
      {[-1, 1].flatMap((xSign) =>
        [-1, 1].map((zSign) => (
          <BoxMesh
            key={`${xSign}-${zSign}`}
            position={[xSign * (width / 2 - leg), -height * 0.02, zSign * (depth / 2 - leg)]}
            size={[leg, height * 0.86, leg]}
            material="frame"
          />
        )),
      )}
    </group>
  );
}

function ChairObject({ object }: { object: SceneObject }) {
  const [width, height, depth] = object.size;
  const leg = 0.04;
  return (
    <group position={object.position} rotation={object.rotation}>
      <BoxMesh position={[0, -height * 0.08, 0]} size={[width, 0.1, depth]} material={object.material} />
      <BoxMesh position={[0, height * 0.26, -depth * 0.43]} size={[width, height * 0.58, 0.09]} material={object.material} />
      {[-1, 1].flatMap((xSign) =>
        [-1, 1].map((zSign) => (
          <BoxMesh
            key={`${xSign}-${zSign}`}
            position={[xSign * (width / 2 - leg), -height * 0.3, zSign * (depth / 2 - leg)]}
            size={[leg, height * 0.44, leg]}
            material="frame"
          />
        )),
      )}
    </group>
  );
}

function TableObject({ object }: { object: SceneObject }) {
  const [width, height] = object.size;
  return (
    <group position={object.position} rotation={object.rotation}>
      <mesh position={[0, height * 0.42, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[width / 2, width / 2, 0.075, 36]} />
        <RoomMaterial materialKey={object.material} />
      </mesh>
      <mesh position={[0, -height * 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.07, height * 0.86, 18]} />
        <RoomMaterial materialKey="frame" />
      </mesh>
      <mesh position={[0, -height * 0.45, 0]} castShadow>
        <cylinderGeometry args={[width * 0.22, width * 0.26, 0.045, 24]} />
        <RoomMaterial materialKey="frame" />
      </mesh>
    </group>
  );
}

function LoungeObject({ object }: { object: SceneObject }) {
  const [width, height, depth] = object.size;
  const isSofa = object.kind === "sofa";
  return (
    <group position={object.position} rotation={object.rotation}>
      <BoxMesh position={[0, -height * 0.22, 0]} size={[width, height * 0.34, depth]} material="upholsteryDark" />
      <BoxMesh position={[0, -height * 0.02, -depth * 0.02]} size={[width * 0.78, height * 0.16, depth * 0.72]} material={object.material} />
      <BoxMesh position={[0, height * 0.26, depth * 0.38]} size={[width, height * 0.66, depth * 0.2]} material={object.material} />
      <BoxMesh position={[-width * 0.45, 0, 0]} size={[width * (isSofa ? 0.1 : 0.14), height * 0.52, depth]} material={object.material} />
      <BoxMesh position={[width * 0.45, 0, 0]} size={[width * (isSofa ? 0.1 : 0.14), height * 0.52, depth]} material={object.material} />
    </group>
  );
}

function StorageObject({ object }: { object: SceneObject }) {
  const [width, height, depth] = object.size;
  return (
    <group position={object.position} rotation={object.rotation}>
      <BoxMesh size={object.size} material={object.material} />
      <BoxMesh position={[0, 0, -depth / 2 - 0.008]} size={[0.025, height * 0.88, 0.018]} material="frame" />
      <mesh position={[width * 0.12, 0, -depth / 2 - 0.026]}>
        <sphereGeometry args={[0.025, 14, 14]} />
        <RoomMaterial materialKey="metal" roughness={0.3} />
      </mesh>
    </group>
  );
}

function KitchenetteObject({ object }: { object: SceneObject }) {
  const [width, height, depth] = object.size;
  return (
    <group position={object.position} rotation={object.rotation}>
      <BoxMesh size={object.size} material="wall" />
      <BoxMesh position={[0, height / 2 + 0.035, 0]} size={[width + 0.07, 0.07, depth + 0.06]} material={object.material} />
      <BoxMesh position={[0, height / 2 + 0.072, 0]} size={[width * 0.62, 0.018, depth * 0.48]} material={object.accentMaterial ?? "metal"} />
    </group>
  );
}

function VanityObject({ object }: { object: SceneObject }) {
  const [width, height, depth] = object.size;
  return (
    <group position={object.position} rotation={object.rotation}>
      <BoxMesh size={object.size} material="wall" />
      <BoxMesh position={[0, height / 2 + 0.025, 0]} size={[width + 0.05, 0.05, depth + 0.04]} material={object.material} />
      <mesh position={[0, height / 2 + 0.055, 0]}>
        <cylinderGeometry args={[width * 0.27, width * 0.27, 0.03, 24]} />
        <RoomMaterial materialKey={object.accentMaterial ?? "ceramic"} />
      </mesh>
    </group>
  );
}

function ToiletObject({ object }: { object: SceneObject }) {
  const [width, height, depth] = object.size;
  return (
    <group position={object.position} rotation={object.rotation}>
      <mesh position={[0, -height * 0.14, depth * 0.09]} castShadow receiveShadow>
        <cylinderGeometry args={[width * 0.46, width * 0.38, height * 0.42, 28]} />
        <RoomMaterial materialKey={object.material} roughness={0.3} />
      </mesh>
      <mesh position={[0, height * 0.04, depth * 0.08]} castShadow>
        <torusGeometry args={[width * 0.31, 0.038, 12, 28]} />
        <RoomMaterial materialKey={object.material} roughness={0.25} />
      </mesh>
      <BoxMesh position={[0, height * 0.19, -depth * 0.31]} size={[width * 0.9, height * 0.58, depth * 0.23]} material={object.material} />
    </group>
  );
}

function ShowerObject({ object }: { object: SceneObject }) {
  const [width, , depth] = object.size;
  return (
    <group position={object.position} rotation={object.rotation}>
      <BoxMesh size={object.size} material={object.material} />
      <BoxMesh
        position={[width * 0.28, 0.78, -depth / 2]}
        size={[width * 0.44, 1.55, 0.025]}
        material={object.accentMaterial ?? "glass"}
        castShadow={false}
      />
      <BoxMesh
        position={[0, 0.06, -depth / 2]}
        size={[width, 0.12, 0.08]}
        material="ceramic"
      />
      <BoxMesh
        position={[0, 0.74, depth / 2 - 0.025]}
        size={[width, 1.48, 0.05]}
        material="tile"
      />
      <mesh position={[width * 0.38, 0.95, depth * 0.39]}>
        <cylinderGeometry args={[0.018, 0.018, 1.25, 12]} />
        <RoomMaterial materialKey="metal" roughness={0.25} />
      </mesh>
      <mesh position={[width * 0.27, 1.54, depth * 0.36]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.095, 0.045, 0.18, 18]} />
        <RoomMaterial materialKey="metal" roughness={0.2} />
      </mesh>
    </group>
  );
}

function SceneObjectRenderer({ object }: { object: SceneObject }) {
  switch (object.kind) {
    case "window": return <WindowObject object={object} />;
    case "door": return <DoorObject object={object} />;
    case "bed": return <BedObject object={object} />;
    case "desk": return <DeskObject object={object} />;
    case "chair": return <ChairObject object={object} />;
    case "table": return <TableObject object={object} />;
    case "armchair":
    case "sofa": return <LoungeObject object={object} />;
    case "cabinet":
    case "wardrobe": return <StorageObject object={object} />;
    case "kitchenette": return <KitchenetteObject object={object} />;
    case "vanity": return <VanityObject object={object} />;
    case "toilet": return <ToiletObject object={object} />;
    case "shower": return <ShowerObject object={object} />;
    default:
      return (
        <group position={object.position} rotation={object.rotation}>
          <BoxMesh size={object.size} material={object.material} />
        </group>
      );
  }
}

const dragPlane = new Plane(new Vector3(0, 1, 0), 0);
const dragPoint = new Vector3();
function MovableFurniture({ object, enabled }: { object: Furniture; enabled: boolean }) {
  const group = useRef<Group>(null);
  const select = useRoomStore((s) => s.select);
  const selected = useRoomStore((s) => s.selected === object.id);
  const setDragging = useRoomStore((s) => s.setDragging);
  const move = useRoomStore((s) => s.moveFurniture);
  const dragging = useRef(false);
  const offset = useRef(new Vector3());
  const movable = movableKinds.has(object.kind);
  useFrame((_, delta) => {
    if (!group.current) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const factor = reduced || dragging.current ? 1 : 1 - Math.exp(-delta * 9);
    group.current.position.lerp(new Vector3(...object.position), factor);
  });
  const down = (e: ThreeEvent<PointerEvent>) => {
    if (!enabled || !movable || e.button !== 0) return;
    e.stopPropagation();
    if (!e.ray.intersectPlane(dragPlane, dragPoint)) return;
    offset.current.set(object.position[0] - dragPoint.x, 0, object.position[2] - dragPoint.z);
    select(object.id); dragging.current = true; setDragging(true);
    (e.target as Element).setPointerCapture(e.pointerId);
  };
  const motion = (e: ThreeEvent<PointerEvent>) => {
    if (!dragging.current || !e.ray.intersectPlane(dragPlane, dragPoint)) return;
    e.stopPropagation();
    move(object.id, [dragPoint.x + offset.current.x, object.position[1], dragPoint.z + offset.current.z]);
  };
  const end = (e: ThreeEvent<PointerEvent>) => {
    if (!dragging.current) return;
    dragging.current = false; setDragging(false);
    (e.target as Element).releasePointerCapture(e.pointerId);
  };
  if (object.stowed) return null;
  return <group ref={group} position={object.position} onPointerDown={down} onPointerMove={motion} onPointerUp={end} onPointerCancel={end}>
    <SceneObjectRenderer object={{ ...object, position: [0, 0, 0] }} />
    {selected && <mesh position={[0, -object.position[1] + 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[0.4, 0.44, 48]} /><meshBasicMaterial color="#e6a23c" depthTest={false} /></mesh>}
  </group>;
}

function MobilityOverlay() {
  const active = useRoomStore((s) => s.mobility);
  const furniture = useRoomStore((s) => s.furniture);
  const spec = room.mobilityOverlay;
  if (!active) return null;
  const radius = spec.turningDiameter / 2;
  const obstacles = [...furniture.filter((item) => !item.stowed), ...room.fixedElements.filter((item) => item.id !== "wardrobe")];
  const bounds = obstacles.map((item) => {
    const c = Math.abs(Math.cos(item.rotation[1])); const s = Math.abs(Math.sin(item.rotation[1]));
    return { x: item.position[0], z: item.position[2], hx: (item.size[0] * c + item.size[2] * s) / 2, hz: (item.size[0] * s + item.size[2] * c) / 2 };
  });
  const circleBlocked = bounds.some((b) => {
    const dx = Math.max(Math.abs(b.x - spec.turningCenter[0]) - b.hx, 0);
    const dz = Math.max(Math.abs(b.z - spec.turningCenter[2]) - b.hz, 0);
    return dx * dx + dz * dz < radius * radius;
  });
  const half = spec.routeWidth / 2;
  const routeBlocked = bounds.some((b) => b.x - b.hx < half && b.x + b.hx > -half && b.z + b.hz > spec.routeEnd[2] && b.z - b.hz < spec.routeStart[2]);
  const circle = Array.from({ length: 65 }, (_, i): Vector3Tuple => [spec.turningCenter[0] + Math.cos(i * Math.PI / 32) * radius, spec.turningCenter[1], spec.turningCenter[2] + Math.sin(i * Math.PI / 32) * radius]);
  return <group>
    <Line points={circle} color={circleBlocked ? "#e69a32" : "#168275"} lineWidth={3} />
    {[-half, half].map((x) => <Line key={x} points={[[x, 0.05, spec.routeStart[2]], [x, 0.05, spec.routeEnd[2]]]} color={routeBlocked ? "#e69a32" : "#168275"} lineWidth={3} />)}
    <Html position={spec.turningCenter} center distanceFactor={10}><div className="overlay-label">Illustrative: 60 in turning target<br />{circleBlocked ? "Potential obstruction" : "No modeled obstruction"}</div></Html>
    <Html position={spec.routeEnd} center distanceFactor={10}><div className="overlay-label">Illustrative: 36 in main-room route target<br />{routeBlocked ? "Potential obstruction" : "No modeled obstruction"}</div></Html>
  </group>;
}

function CameraPlacement({ entered, mode, storyStep }: { entered: boolean; mode: ViewMode; storyStep: string | null }) {
  const { camera } = useThree();
  useEffect(() => {
    if (storyStep) return;
    const position = !entered
      ? room.camera.overviewPosition
      : mode === "walk"
        ? room.camera.walkPosition
        : room.camera.orbitPosition;
    const target = !entered
      ? room.camera.overviewTarget
      : mode === "walk"
        ? room.camera.walkLookAt
        : room.camera.orbitTarget;
    camera.position.set(...position);
    camera.lookAt(...target);
  }, [camera, entered, mode, storyStep]);
  return null;
}

function StoryCamera({ step, shot, started }: { step: string | null; shot: string | null; started: number }) {
  const { camera } = useThree();
  const position = useMemo(() => new Vector3(), []);
  const target = useMemo(() => new Vector3(), []);
  useFrame(() => {
    if (!step || !shot || !(shot in moveInDay.shots)) return;
    const spec = moveInDay.shots[shot as keyof typeof moveInDay.shots];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hold = shot === "doorway" && (step === "arrival" || step === "door");
    const progress = hold ? 0 : reduced ? 1 : Math.min(1, (performance.now() - started) / spec.durationMs);
    // Constant, measured dolly speed; cut deliberately between compositions.
    position.fromArray(spec.from).lerp(target.fromArray(spec.to), progress);
    camera.position.copy(position);
    position.fromArray(spec.lookFrom).lerp(target.fromArray(spec.lookTo), progress);
    camera.lookAt(position);
  });
  return null;
}

function StoryReachZone() {
  const [x, z] = moveInDay.workstationApproach.center;
  const [w, d] = moveInDay.workstationApproach.size;
  return <group>
    <Line points={[[x-w/2,0.07,z-d/2],[x+w/2,0.07,z-d/2],[x+w/2,0.07,z+d/2],[x-w/2,0.07,z+d/2],[x-w/2,0.07,z-d/2]]} color="#dd9a30" lineWidth={3} />
    <Html position={[x, 0.12, z]} center distanceFactor={10}><div className="overlay-label">Illustrative: 30 × 48 in clear floor<br />at workstation reach zone<br />Reach and access unverified</div></Html>
  </group>;
}

function CameraZoom() {
  const zoom = useRoomStore((s) => s.cameraZoom);
  const { camera } = useThree();
  useEffect(() => {
    // Three.js cameras are intentionally mutable objects owned by the renderer.
    // eslint-disable-next-line react-hooks/immutability
    if (camera instanceof PerspectiveCamera) { camera.zoom = zoom; camera.updateProjectionMatrix(); }
  }, [camera, zoom]);
  return null;
}

/* eslint-disable react-hooks/immutability -- Three.js controls update mutable vectors and camera transforms inside the R3F frame loop. */
function FirstPersonController({ active, onLockChange }: { active: boolean; onLockChange: (locked: boolean) => void }) {
  const { camera } = useThree();
  const locked = useRef(false);
  const pressed = useRef<Set<string>>(new Set());
  const forward = useMemo(() => new Vector3(), []);
  const right = useMemo(() => new Vector3(), []);
  const movement = useMemo(() => new Vector3(), []);
  const up = useMemo(() => new Vector3(0, 1, 0), []);

  useEffect(() => {
    if (!active) {
      pressed.current.clear();
      locked.current = false;
      onLockChange(false);
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target;
      if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (event.code === "KeyE" && !event.repeat && Math.hypot(camera.position.x - 0.65, camera.position.z - 3.405) < 1.6) { useRoomStore.getState().toggleBathDoor(); return; }
      if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) {
        event.preventDefault();
        pressed.current.add(event.code);
      }
    };
    const handleKeyUp = (event: KeyboardEvent) => pressed.current.delete(event.code);
    const clearKeys = () => pressed.current.clear();
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    window.addEventListener("blur", clearKeys);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("blur", clearKeys);
    };
  }, [active, onLockChange, camera]);

  useFrame((_, delta) => {
    if (!active) return;
    const keys = pressed.current;
    const forwardInput = Number(keys.has("KeyW") || keys.has("ArrowUp")) - Number(keys.has("KeyS") || keys.has("ArrowDown"));
    const sideInput = Number(keys.has("KeyD") || keys.has("ArrowRight")) - Number(keys.has("KeyA") || keys.has("ArrowLeft"));
    if (forwardInput === 0 && sideInput === 0) return;

    camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();
    right.crossVectors(forward, up).normalize();
    movement.set(0, 0, 0).addScaledVector(forward, forwardInput).addScaledVector(right, sideInput).normalize().multiplyScalar(room.camera.walkSpeed * Math.min(delta, 0.05));
    const next = camera.position.clone().add(movement);
    if (canWalk(camera.position, next, useRoomStore.getState().bathDoorOpen)) camera.position.copy(next);
    camera.position.y = room.camera.walkPosition[1];
  });

  return (
    active ? <PointerLockControls
      selector="#room-canvas"
      onLock={() => {
        locked.current = true;
        onLockChange(true);
      }}
      onUnlock={() => {
        locked.current = false;
        pressed.current.clear();
        onLockChange(false);
      }}
    /> : null
  );
}
/* eslint-enable react-hooks/immutability */

export function RoomScene({ entered, mode, onLockChange, storyStep, showAvatar, storyShot, shotStarted }: RoomSceneProps) {
  const orbitRef = useRef<OrbitControlsImpl>(null);
  const previousOrbit = useRef(useRoomStore.getState().cameraOrbit);
  useFrame(() => {
    const next = useRoomStore.getState().cameraOrbit;
    const previous = previousOrbit.current;
    previousOrbit.current = next;
    if (!orbitRef.current || !entered || mode !== "orbit") return;
    if (next.x !== previous.x || next.y !== previous.y) {
      orbitRef.current.setAzimuthalAngle(orbitRef.current.getAzimuthalAngle() + (next.x - previous.x) * 3);
      orbitRef.current.setPolarAngle(MathUtils.clamp(orbitRef.current.getPolarAngle() + (next.y - previous.y) * 3, 0.32, Math.PI / 2.08));
    }
  });
  const furniture = useRoomStore((s) => s.furniture);
  const dragging = useRoomStore((s) => s.dragging);
  const renderMode = storyStep ? (storyShot && moveInDay.shots[storyShot as keyof typeof moveInDay.shots]?.cutaway ? "orbit" : "walk") : mode;
  return (
    <>
      <color attach="background" args={["#d9dfdb"]} />
      <fog attach="fog" args={["#d9dfdb", 13, 24]} />
      <SoftShadows size={18} samples={12} focus={0.45} />
      <Environment files="/assets/materials/kloppenheim_06_puresky_hdri.hdr" environmentIntensity={0.45} />
      <SceneLighting story={Boolean(storyStep)} />
      <group>
        {room.surfaces.map((part) => <ArchitecturalBox key={part.id} part={part} mode={renderMode} />)}
        {room.walls.map((part) => <ArchitecturalBox key={part.id} part={part} mode={renderMode} cutaway />)}
        {room.openings.map((object) => <SceneObjectRenderer key={object.id} object={object} />)}
        {room.fixedElements.filter((object) => object.id !== "wardrobe").map((object) => <SceneObjectRenderer key={object.id} object={object} />)}
        {furniture.map((object) => <MovableFurniture key={object.id} object={object} enabled={entered && mode === "orbit"} />)}
        <MobilityOverlay />
        {storyStep && <Suspense fallback={null}><StoryDressing /></Suspense>}
        {storyStep === "clearance" && <StoryReachZone />}
        {storyStep && showAvatar && <Suspense fallback={null}><ResidentAvatar walking={["layout", "window", "clearance"].includes(storyStep)} position={(moveInDay.residentPositions[storyStep as keyof typeof moveInDay.residentPositions] ?? [0,0,1.5]) as [number,number,number]} /></Suspense>}
      </group>
      <CameraPlacement entered={entered} mode={mode} storyStep={storyStep} />
      <StoryCamera step={storyStep} shot={storyShot} started={shotStarted} />
      <CameraZoom />
      <OrbitControls
        ref={orbitRef}
        enabled={entered && mode === "orbit" && !dragging && !storyStep}
        makeDefault={mode === "orbit"}
        target={room.camera.orbitTarget}
        minDistance={4.6}
        maxDistance={14}
        minPolarAngle={0.32}
        maxPolarAngle={Math.PI / 2.08}
        enableDamping
        dampingFactor={0.065}
      />
      <FirstPersonController active={entered && mode === "walk" && !storyStep} onLockChange={onLockChange} />
      <ContactShadows position={[0, 0.012, 0]} width={4.48} height={5.61} far={2.5} resolution={256} opacity={0.46} blur={2.5} color="#3a3029" />
      <EffectComposer enableNormalPass resolutionScale={0.5} multisampling={0}>
        <SSAO samples={16} rings={3} radius={0.025} intensity={0.7} luminanceInfluence={0.7} worldDistanceThreshold={0.4} worldDistanceFalloff={0.2} worldProximityThreshold={0.08} worldProximityFalloff={0.06} />
        <Bloom intensity={0.18} luminanceThreshold={0.9} luminanceSmoothing={0.2} mipmapBlur levels={4} />
        <HueSaturation saturation={-0.035} />
        <BrightnessContrast contrast={0.025} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <Vignette offset={0.32} darkness={0.18} />
        <FXAA />
      </EffectComposer>
    </>
  );
}
