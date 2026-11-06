export type Vector3Tuple = [number, number, number];

export type Confidence =
  | "measured"
  | "partially-measured"
  | "nominal"
  | "inferred";

export type ViewMode = "orbit" | "walk";

export type MaterialKey =
  | "wall"
  | "ceiling"
  | "oak"
  | "oakLight"
  | "tile"
  | "frame"
  | "glass"
  | "linen"
  | "linenDark"
  | "upholstery"
  | "upholsteryDark"
  | "counter"
  | "ceramic"
  | "metal"
  | "accent";

export interface BoxPart {
  id: string;
  label: string;
  position: Vector3Tuple;
  size: Vector3Tuple;
  material: MaterialKey;
  confidence: Confidence;
  visibleIn?: ViewMode;
}

export type SceneObjectKind =
  | "window"
  | "door"
  | "kitchenette"
  | "cabinet"
  | "wardrobe"
  | "ac"
  | "bench"
  | "vanity"
  | "toilet"
  | "shower"
  | "bed"
  | "desk"
  | "chair"
  | "table"
  | "armchair"
  | "sofa";

export interface SceneObject {
  id: string;
  kind: SceneObjectKind;
  label: string;
  position: Vector3Tuple;
  rotation: Vector3Tuple;
  size: Vector3Tuple;
  material: MaterialKey;
  accentMaterial?: MaterialKey;
  confidence: Confidence;
}

export interface RoomLayout {
  id: string;
  label: string;
  description: string;
  furniture?: SceneObject[];
  transforms?: Record<string, { position?: Vector3Tuple; stowed?: boolean }>;
}

export interface RoomConfig {
  id: string;
  name: string;
  units: "meters";
  coordinateSystem: Record<string, string>;
  source: {
    label: string;
    date: string;
    confidence: Confidence;
    note: string;
  };
  dimensions: Record<
    string,
    {
      metric: string;
      imperial: string;
    }
  >;
  palette: Record<MaterialKey, string>;
  camera: {
    overviewPosition: Vector3Tuple;
    overviewTarget: Vector3Tuple;
    orbitPosition: Vector3Tuple;
    orbitTarget: Vector3Tuple;
    walkPosition: Vector3Tuple;
    walkLookAt: Vector3Tuple;
    walkBounds: {
      minX: number;
      maxX: number;
      minZ: number;
      maxZ: number;
    };
    walkSpeed: number;
  };
  lighting: {
    ambient: {
      color: string;
      intensity: number;
    };
    daylight: {
      color: string;
      intensity: number;
      position: Vector3Tuple;
      shadowMapSize: number;
    };
  };
  surfaces: BoxPart[];
  walls: BoxPart[];
  openings: SceneObject[];
  fixedElements: SceneObject[];
  layouts: Record<string, RoomLayout>;
  mobilityOverlay: { turningCenter: Vector3Tuple; turningDiameter: number; routeWidth: number; routeStart: Vector3Tuple; routeEnd: Vector3Tuple };
  activeLayout: string;
}
