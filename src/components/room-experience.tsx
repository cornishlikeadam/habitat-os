"use client";

import Link from "next/link";
import { projectLinks } from "@/data/project-links";
import { Canvas } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { Camera } from "three";
import { useHandTracking } from "@/hooks/use-hand-tracking";
import roomData from "@/data/chatham-room.json";
import type { RoomConfig, ViewMode } from "@/types/room";
import { RoomScene } from "./room-scene";
import { movableKinds, useRoomStore } from "@/store/room-store";
import { storySteps } from "@/lib/story-script";
import { useStoryStore } from "@/store/story-store";
import { StoryPanel } from "./story-panel";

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

/* eslint-disable react-hooks/refs -- Refs are passed to DOM elements and callbacks, never read during rendering. */
export function RoomExperience() {
  const [entered, setEntered] = useState(false);
  const [mode, setMode] = useState<ViewMode>("orbit");
  const [pointerLocked, setPointerLocked] = useState(false);
  const [handsEnabled, setHandsEnabled] = useState(false);
  const [storyIndex, setStoryIndex] = useState<number | null>(null);
  const [storyStepStarted, setStoryStepStarted] = useState(0);
  const [showAvatar, setShowAvatar] = useState(false);
  const [shotOverride, setShotOverride] = useState<string | null>(null);
  const [shotStarted, setShotStarted] = useState(0);
  const storySelections = useStoryStore((s) => s.selections);
  const friendPresent = useStoryStore((s) => s.friend);
  useEffect(() => {
    if (!friendPresent) return;
    const timer = setTimeout(() => useStoryStore.getState().dismissFriend(), 12000);
    return () => clearTimeout(timer);
  }, [friendPresent, storySelections.friend]);
  const storyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (storyTimer.current) clearTimeout(storyTimer.current); useStoryStore.getState().end(); }, []);
  const cameraRef = useRef<Camera | null>(null);
  const hands = useHandTracking(handsEnabled, entered && mode === "orbit", cameraRef);
  const layout = useRoomStore((s) => s.layout);
  const setLayout = useRoomStore((s) => s.setLayout);
  const mobility = useRoomStore((s) => s.mobility);
  const setMobility = useRoomStore((s) => s.setMobility);
  const doorOpen = useRoomStore((s) => s.doorOpen);
  const toggleDoor = useRoomStore((s) => s.toggleDoor);
  const bathDoorOpen = useRoomStore((s) => s.bathDoorOpen);
  const toggleBathDoor = useRoomStore((s) => s.toggleBathDoor);
  const furniture = useRoomStore((s) => s.furniture);
  const selected = useRoomStore((s) => s.selected);
  const select = useRoomStore((s) => s.select);
  const move = useRoomStore((s) => s.moveFurniture);
  const rotate = useRoomStore((s) => s.rotateFurniture);
  const cameraZoom = useRoomStore((s) => s.cameraZoom);
  const setCameraZoom = useRoomStore((s) => s.setCameraZoom);
  const selectedObject = furniture.find((item) => item.id === selected);
  const handleLockChange = useCallback((locked: boolean) => setPointerLocked(locked), []);

  const setNavigationMode = (nextMode: ViewMode) => {
    if (document.pointerLockElement) document.exitPointerLock();
    setMode(nextMode);
  };

  const finishStory = () => {
    if (storyTimer.current) clearTimeout(storyTimer.current);
    const state = useRoomStore.getState();
    state.openDoor(); state.setLayout("mobility"); state.showClearance(false);
    if (state.bathDoorOpen) state.toggleBathDoor();
    state.setCameraZoom(1);
    useStoryStore.getState().end();
    setShowAvatar(false); setShotOverride(null);
    setStoryIndex(null); setMode("orbit"); setEntered(true);
  };
  const runStep = (index: number) => {
    if (storyTimer.current) clearTimeout(storyTimer.current);
    if (!useStoryStore.getState().active) return;
    const step = storySteps[index];
    if (!step) { finishStory(); return; }
    useStoryStore.getState().enterStep(step.id);
    const current = useRoomStore.getState();
    for (const action of step.actions) {
      if (action.type === "openDoor") current.openDoor();
      else if (action.type === "setLayout" && action.layout === "mobility") current.setLayout(action.layout);
      else if (action.type === "showClearance") current.showClearance(action.visible === true);
    }
    // eslint-disable-next-line react-hooks/purity -- This runner is called only by user events and its timer.
    setShotOverride(null); setStoryStepStarted(performance.now()); setStoryIndex(index);
    if (step.durationMs > 0 && !step.choice) storyTimer.current = setTimeout(() => runStep(index + 1), step.durationMs);
  };
  const startStory = () => {
    if (document.pointerLockElement) document.exitPointerLock();
    setHandsEnabled(false); setShowAvatar(true); setShotOverride(null); setEntered(true); setMode("walk");
    const state = useRoomStore.getState();
    state.setLayout("existing"); state.showClearance(false); state.setCameraZoom(1);
    if (state.doorOpen) state.toggleDoor();
    useStoryStore.getState().begin();
    runStep(0);
  };

  return (
    <main className={`experience-shell${entered ? " is-entered" : ""}`}>
      <div className="scene-canvas-wrap" aria-hidden="true">
        <Suspense fallback={<LoadingScene />}>
          <Canvas
            id="room-canvas"
            onCreated={({ camera }) => { cameraRef.current = camera; }}
            shadows
            dpr={[1, 1.75]}
            camera={{ fov: 48, near: 0.08, far: 80, position: room.camera.overviewPosition }}
            gl={{ antialias: true, powerPreference: "high-performance" }}
            fallback={<div className="webgl-fallback">This browser could not start the 3D room. Enable WebGL and reload.</div>}
          >
            <RoomScene entered={entered} mode={mode} onLockChange={handleLockChange} storyStep={storyIndex === null ? null : storySteps[storyIndex].id} showAvatar={storyIndex !== null && showAvatar} storyShot={shotOverride ?? (storyIndex === null ? null : storySteps[storyIndex].shot)} shotStarted={shotOverride ? shotStarted : storyStepStarted} />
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
      {handsEnabled && entered && mode === "orbit" && <div ref={hands.pointerRef} className="hand-pointer" aria-hidden="true" />}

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
          <button type="button" className="story-start" onClick={startStory}>Play Move-In Day</button>
          <nav className="room-project-links" aria-label="About this project">{projectLinks.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}</nav>
        </section>
      ) : (
        <>
          {storyIndex === null && <section className="layout-panel" aria-label="Room layout and accessibility">
            <strong>Room layout</strong>
            <div className="layout-actions">
              <button aria-pressed={layout === "existing"} onClick={() => setLayout("existing")}>A · As-found</button>
              <button aria-pressed={layout === "mobility"} onClick={() => setLayout("mobility")}>B · Mobility</button>
            </div>
            <label><input type="checkbox" checked={mobility} onChange={(e) => setMobility(e.target.checked)} /> Show mobility targets</label>
            <button className="door-button" onClick={toggleDoor}>{doorOpen ? "Close entry door" : "Open entry door"}</button>
            <button className="door-button" onClick={toggleBathDoor}>{bathDoorOpen ? "Close bathroom door" : "Open bathroom door"}</button>
            <button className="door-button" onClick={startStory}>Play Move-In Day</button>
            <div className="layout-actions" aria-label="Camera zoom">
              <button onClick={() => setCameraZoom(cameraZoom / 1.15)}>Zoom out</button>
              <button onClick={() => setCameraZoom(cameraZoom * 1.15)}>Zoom in</button>
            </div>
            <button className="door-button" aria-pressed={handsEnabled} onClick={() => setHandsEnabled(!handsEnabled)}>{handsEnabled ? "Turn hand tracking off" : "Turn hand tracking on"}</button>
            {handsEnabled && <div className="hand-preview">
              <div className="hand-video"><video ref={hands.videoRef} muted playsInline /><canvas ref={hands.canvasRef} width={320} height={240} /></div>
              <p role="status">{mode === "orbit" ? hands.status : "Switch to Orbit to use hand tracking."}</p>
              <p>Point with your index finger to aim · Pinch to grab · Open hand to drop · Two hands to zoom · Layout buttons only</p>
            </div>}
            <label htmlFor="furniture-select">Select furniture</label>
            <select id="furniture-select" value={selected ?? ""} onChange={(e) => select(e.target.value || null)}>
              <option value="">Choose an item</option>
              {furniture.filter((item) => !item.stowed && movableKinds.has(item.kind)).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
            </select>
            {selectedObject && <div className="nudge-actions" aria-label="Move selected furniture">
              {([[-0.1, 0, "West"], [0.1, 0, "East"], [0, -0.1, "North"], [0, 0.1, "South"]] as const).map(([x, z, label]) => <button key={label} onClick={() => move(selectedObject.id, [selectedObject.position[0] + x, selectedObject.position[1], selectedObject.position[2] + z])}>{label}</button>)}
            </div>}
            {selectedObject && <label className="rotation-control">Rotate {selectedObject.label}: {Math.round(((selectedObject.rotation[1] * 180 / Math.PI) % 360 + 360) % 360)}°
              <input type="range" min="0" max="360" step="1" value={Math.round(((selectedObject.rotation[1] * 180 / Math.PI) % 360 + 360) % 360)} onChange={(e) => rotate(selectedObject.id, Number(e.target.value) * Math.PI / 180)} />
            </label>}
            <p>Drag furniture in Orbit view. Targets cover the main room only; doors, entry and fixture clearances are not checked. Positions are illustrative. Layout B stows the table and center chair.</p>
          </section>}
          {storyIndex !== null && <StoryPanel
            index={storyIndex} showAvatar={showAvatar} onAvatarChange={setShowAvatar}
            shot={shotOverride ?? storySteps[storyIndex].shot}
            onShot={(id) => { setShotOverride(id); setShotStarted(performance.now()); }}
            onContinue={() => runStep(storyIndex + 1)} onFinish={finishStory}
          />}
          {storyIndex === null && <nav className="navigation-modes" aria-label="Room navigation mode">
            {(["orbit", "walk"] as ViewMode[]).map((item) => (
              <button type="button" key={item} className={mode === item ? "is-active" : undefined} aria-pressed={mode === item} onClick={() => setNavigationMode(item)}>
                <ModeIcon mode={item} />
                {item === "orbit" ? "Orbit" : "Walk"}
              </button>
            ))}
          </nav>}
          {storyIndex === null && <aside className="control-note" aria-live="polite">
            <strong>{mode === "orbit" ? "Survey view" : "First-person view"}</strong>
            {mode === "orbit" ? <p>Drag to rotate · scroll to zoom · right-drag to pan</p> : pointerLocked ? <p>WASD or arrows to move · mouse to look · E near bathroom door · Esc to release</p> : <p>WASD or arrows move · click the room to look · E opens the bathroom door nearby</p>}
          </aside>}
          {storyIndex === null && <button type="button" className="exit-experience" onClick={() => {
            if (document.pointerLockElement) document.exitPointerLock();
            setHandsEnabled(false);
            setMode("orbit");
            setEntered(false);
          }}>Exit view</button>}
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
/* eslint-enable react-hooks/refs */
