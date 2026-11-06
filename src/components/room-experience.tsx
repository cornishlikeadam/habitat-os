"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense, useCallback, useState } from "react";
import roomData from "@/data/chatham-room.json";
import type { RoomConfig, ViewMode } from "@/types/room";
import { RoomScene } from "./room-scene";

const room = roomData as unknown as RoomConfig;

function ModeIcon({ mode }: { mode: ViewMode }) {
  if (mode === "orbit") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
        <path d="M4.5 12a7.5 7.5 0 0 1 12.8-5.3L19 8.4M19.5 12a7.5 7.5 0 0 1-12.8 5.3L5 15.6" />
        <path d="M19 4.5v3.9h-3.9M5 19.5v-3.9h3.9" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18">
      <path d="M12 4.2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" />
      <path d="M7.5 20v-3.3c0-2.7 2-4.7 4.5-4.7s4.5 2 4.5 4.7V20M9.2 14.2 6 17m8.8-2.8L18 17" />
    </svg>
  );
}

function LoadingScene() {
  return (
    <div className="scene-loading" role="status">
      <span className="scene-loading-line" />
      Loading measured room
    </div>
  );
}

export function RoomExperience() {
  const [entered, setEntered] = useState(false);
  const [mode, setMode] = useState<ViewMode>("orbit");
  const [pointerLocked, setPointerLocked] = useState(false);
  const handleLockChange = useCallback((locked: boolean) => setPointerLocked(locked), []);

  const setNavigationMode = (nextMode: ViewMode) => {
    if (document.pointerLockElement) document.exitPointerLock();
    setMode(nextMode);
  };

  return (
    <main className={`experience-shell${entered ? " is-entered" : ""}`}>
      <div className="scene-canvas-wrap" aria-hidden="true">
        <Suspense fallback={<LoadingScene />}>
          <Canvas
            id="room-canvas"
            shadows
            dpr={[1, 1.75]}
            camera={{ fov: 48, near: 0.08, far: 80, position: room.camera.overviewPosition }}
            gl={{ antialias: true, powerPreference: "high-performance" }}
            fallback={<div className="webgl-fallback">This browser could not start the 3D room. Enable WebGL and reload.</div>}
          >
            <RoomScene entered={entered} mode={mode} onLockChange={handleLockChange} />
          </Canvas>
        </Suspense>
      </div>

      <header className="experience-header">
        <div className="title-block">
          <h1>Chatham Dorm – Adaptive Living Experience</h1>
          <p>Existing conditions / one shared spatial model</p>
        </div>
        <div className="source-status" aria-label="Model evidence status">
          <span className="source-status-dot" />
          <span>{room.source.label}<small>{room.source.date}</small></span>
        </div>
      </header>

      {!entered ? (
        <section className="onboarding" aria-labelledby="onboarding-title">
          <p id="onboarding-title">Step inside a measured model of the room as found. Orbit the plan, then switch to Walk to experience its scale at eye level.</p>
          <div className="dimension-line" aria-label="Main room dimensions">
            <span>Main room</span>
            <strong>{room.dimensions.mainRoom.imperial}</strong>
            <span>{room.dimensions.mainRoom.metric}</span>
          </div>
          <button type="button" className="enter-button" onClick={() => setEntered(true)}>
            <span>Enter the Room</span>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path d="M5 12h13M13 7l5 5-5 5" /></svg>
          </button>
        </section>
      ) : (
        <>
          <nav className="navigation-modes" aria-label="Room navigation mode">
            {(["orbit", "walk"] as ViewMode[]).map((item) => (
              <button type="button" key={item} className={mode === item ? "is-active" : undefined} aria-pressed={mode === item} onClick={() => setNavigationMode(item)}>
                <ModeIcon mode={item} />
                {item === "orbit" ? "Orbit" : "Walk"}
              </button>
            ))}
          </nav>
          <aside className="control-note" aria-live="polite">
            <strong>{mode === "orbit" ? "Survey view" : "First-person view"}</strong>
            {mode === "orbit" ? <p>Drag to rotate · scroll to zoom · right-drag to pan</p> : pointerLocked ? <p>WASD or arrow keys to move · mouse to look · Esc to release</p> : <p>Click inside the room to look · use WASD or arrow keys to move</p>}
          </aside>
          <button type="button" className="exit-experience" onClick={() => {
            if (document.pointerLockElement) document.exitPointerLock();
            setMode("orbit");
            setEntered(false);
          }}>Exit view</button>
        </>
      )}

      <div className="orientation-mark" aria-hidden="true">
        <span>N</span>
        <svg viewBox="0 0 28 28" width="28" height="28"><path d="m14 3 5 18-5-3-5 3 5-18Z" /></svg>
      </div>
      <p className="sr-only">Interactive 3D model of the Chatham dorm existing conditions. The room includes two beds, two desks, chairs, a table, sofa, armchair, wardrobe, kitchenette, entry, and bath. Measurements are LiDAR-derived and require field verification.</p>
    </main>
  );
}
