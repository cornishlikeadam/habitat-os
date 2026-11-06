import { create } from "zustand";
import data from "@/data/chatham-room.json";
import type { RoomConfig, SceneObject, Vector3Tuple } from "@/types/room";

export const room = data as unknown as RoomConfig;
export type Furniture = SceneObject & { stowed?: boolean };
const original = [...room.layouts.existing.furniture!, ...room.fixedElements.filter((object) => object.id === "wardrobe")];
export const movableKinds = new Set(["bed", "desk", "table", "chair", "armchair", "sofa", "cabinet", "wardrobe"]);

function layoutFurniture(id: string): Furniture[] {
  const layout = room.layouts[id];
  return original.map((object) => ({ ...object, ...layout.transforms?.[object.id] }));
}

interface RoomState {
  layout: string;
  furniture: Furniture[];
  selected: string | null;
  dragging: boolean;
  mobility: boolean;
  doorOpen: boolean;
  bathDoorOpen: boolean;
  toggleBathDoor: () => void;
  cameraZoom: number;
  cameraOrbit: { x: number; y: number };
  orbitCamera: (dx: number, dy: number) => void;
  setCameraZoom: (zoom: number) => void;
  setLayout: (id: string) => void;
  select: (id: string | null) => void;
  setDragging: (value: boolean) => void;
  moveFurniture: (id: string, position: Vector3Tuple) => void;
  rotateFurniture: (id: string, radians: number) => void;
  setMobility: (value: boolean) => void;
  toggleDoor: () => void;
  openDoor: () => void;
  showClearance: (visible: boolean) => void;
}

export const useRoomStore = create<RoomState>((set) => ({
  layout: "existing", furniture: layoutFurniture("existing"), selected: null,
  dragging: false, mobility: false, doorOpen: false, bathDoorOpen: false, cameraZoom: 1, cameraOrbit: { x: 0, y: 0 },
  toggleBathDoor: () => set((s) => ({ bathDoorOpen: !s.bathDoorOpen })),
  orbitCamera: (dx, dy) => { if (Number.isFinite(dx) && Number.isFinite(dy)) set((s) => ({ cameraOrbit: { x: s.cameraOrbit.x + Math.max(-0.1, Math.min(0.1, dx)), y: s.cameraOrbit.y + Math.max(-0.1, Math.min(0.1, dy)) } })); },
  setCameraZoom: (zoom) => { if (Number.isFinite(zoom)) set({ cameraZoom: Math.max(0.65, Math.min(2, zoom)) }); },
  setLayout: (id) => {
    if (!room.layouts[id]) return;
    set({ layout: id, furniture: layoutFurniture(id), selected: null, dragging: false });
  },
  select: (id) => set((state) => ({ selected: id && state.furniture.some((f) => f.id === id && movableKinds.has(f.kind) && !f.stowed) ? id : null })),
  setDragging: (dragging) => set({ dragging }),
  moveFurniture: (id, position) => set((state) => ({
    furniture: state.furniture.map((item) => {
      if (item.id !== id || item.stowed || !movableKinds.has(item.kind) || !position.every(Number.isFinite)) return item;
      const c = Math.abs(Math.cos(item.rotation[1]));
      const s = Math.abs(Math.sin(item.rotation[1]));
      const halfX = (item.size[0] * c + item.size[2] * s) / 2;
      const halfZ = (item.size[0] * s + item.size[2] * c) / 2;
      return { ...item, position: [Math.max(-2.24 + halfX, Math.min(2.24 - halfX, position[0])), item.position[1], Math.max(-2.805 + halfZ, Math.min(2.805 - halfZ, position[2]))] };
    }),
  })),
  rotateFurniture: (id, radians) => set((state) => ({
    furniture: state.furniture.map((item) => item.id === id && !item.stowed && movableKinds.has(item.kind) && Number.isFinite(radians)
      ? { ...item, rotation: [item.rotation[0], radians, item.rotation[2]] } : item),
  })),
  setMobility: (mobility) => set({ mobility }),
  showClearance: (mobility) => set({ mobility }),
  openDoor: () => set({ doorOpen: true }),
  toggleDoor: () => set((state) => ({ doorOpen: !state.doorOpen })),
}));
