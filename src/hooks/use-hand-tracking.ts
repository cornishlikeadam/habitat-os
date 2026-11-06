"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Camera, Plane, Raycaster, Vector2, Vector3 } from "three";
import { movableKinds, useRoomStore } from "@/store/room-store";
import type { HandLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";
import { GestureRules } from "./gesture-rules";

const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.2/wasm";
const EDGES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
const distance = (a: NormalizedLandmark, b: NormalizedLandmark) => Math.hypot(a.x - b.x, a.y - b.y);

export function useHandTracking(enabled: boolean, allowed: boolean, cameraRef: RefObject<Camera | null>) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Off");

  useEffect(() => {
    if (!enabled || !allowed) return;
    let stopped = false;
    const preview = videoRef.current;
    let stream: MediaStream | undefined;
    let tracker: HandLandmarker | undefined;
    let frame = 0;
    let lastVideo = -1;
    const rules = new GestureRules();
    let grabbed: { id: string; start: Vector3; position: Vector3; angle: number; rotation: number } | null = null;
    const ray = new Raycaster();
    const floor = new Plane(new Vector3(0, 1, 0), 0);
    const point = new Vector3();
    const projectToFloor = (x: number, y: number) => {
      const camera = cameraRef.current;
      if (!camera) return null;
      ray.setFromCamera(new Vector2((1 - x) * 2 - 1, 1 - y * 2), camera);
      return ray.ray.intersectPlane(floor, point) ? point.clone() : null;
    };
    const draw = (hands: NormalizedLandmark[][]) => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 2; ctx.strokeStyle = "#65e5cf"; ctx.fillStyle = "#fff";
      for (const hand of hands) {
        for (const [a, b] of EDGES) { ctx.beginPath(); ctx.moveTo((1 - hand[a].x) * canvas.width, hand[a].y * canvas.height); ctx.lineTo((1 - hand[b].x) * canvas.width, hand[b].y * canvas.height); ctx.stroke(); }
        for (const landmark of hand) { ctx.beginPath(); ctx.arc((1 - landmark.x) * canvas.width, landmark.y * canvas.height, 2.5, 0, Math.PI * 2); ctx.fill(); }
      }
    };
    const tick = (now: number) => {
      if (stopped) return;
      const video = videoRef.current;
      if (video && tracker && video.readyState >= 2 && video.currentTime !== lastVideo) {
        lastVideo = video.currentTime;
        try {
          const result = tracker.detectForVideo(video, now);
          const hands = result.landmarks;
          draw(hands);
          const state = useRoomStore.getState();
          const pointer = pointerRef.current;
          if (pointer) {
            const hand = hands.length === 1 ? hands[0] : undefined;
            pointer.style.display = hand ? "block" : "none";
            if (hand) {
              const x = 1 - hand[8].x; const y = hand[8].y;
              pointer.style.left = `${x * 100}%`; pointer.style.top = `${y * 100}%`;
              const camera = cameraRef.current;
              const near = camera && state.furniture.some((item) => {
                if (item.stowed || !movableKinds.has(item.kind)) return false;
                const p = new Vector3(...item.position).project(camera);
                return Math.hypot((p.x + 1) / 2 - x, (1 - p.y) / 2 - y) < 0.1;
              });
              pointer.classList.toggle("is-near", Boolean(near));
            }
          }
          const action = rules.update(hands.map((hand, index) => ({
            id: result.handedness[index]?.[0]?.categoryName ?? String(index),
            x: hand[8].x, y: hand[8].y,
            palmX: hand[9].x, palmY: hand[9].y,
            pinch: distance(hand[4], hand[8]) / Math.max(distance(hand[0], hand[9]), 0.03),
            open: [8,12,16,20].every((tip) => distance(hand[tip], hand[0]) > distance(hand[tip - 2], hand[0]) * 1.15),
            angle: Math.atan2(hand[9].y - hand[0].y, hand[9].x - hand[0].x),
          })), now);
          if (action?.type === "drop") { grabbed = null; setStatus("Dropped · ready after a brief pause"); }
          if (action?.type === "grab") {
                const { x, y, angle } = action.hand;
                const camera = cameraRef.current;
                const floorPoint = projectToFloor(x, y);
                if (camera && floorPoint) {
                  let nearest: typeof state.furniture[number] | undefined;
                  let best = 0.1;
                  for (const item of state.furniture) {
                    if (item.stowed || !movableKinds.has(item.kind)) continue;
                    const projected = new Vector3(...item.position).project(camera);
                    const d = Math.hypot((projected.x + 1) / 2 - (1 - x), (1 - projected.y) / 2 - y);
                    if (d < best) { best = d; nearest = item; }
                  }
                  if (nearest) { state.select(nearest.id); grabbed = { id: nearest.id, start: floorPoint, position: new Vector3(...nearest.position), angle, rotation: nearest.rotation[1] }; setStatus(`Holding ${nearest.label}`); }
                  else setStatus("Pinch closer to furniture");
                }
          }
          if (action?.type === "move" && grabbed && !state.dragging) {
            const p = projectToFloor(action.hand.x, action.hand.y);
            if (p) { const target = p.sub(grabbed.start).add(grabbed.position); state.moveFurniture(grabbed.id, [target.x, grabbed.position.y, target.z]); }
            const delta = action.hand.angle - grabbed.angle;
            state.rotateFurniture(grabbed.id, grabbed.rotation - Math.atan2(Math.sin(delta), Math.cos(delta)));
          }
          if (action?.type === "zoom") { state.setCameraZoom(state.cameraZoom * action.ratio); setStatus("Two hands · zooming camera"); }
          if (action?.type === "orbit") { state.orbitCamera(action.dx, action.dy); setStatus("Open palm · orbiting camera"); }
        } catch { setStatus("Tracking error. Turn tracking off and try again."); stopped = true; stream?.getTracks().forEach((track) => track.stop()); tracker.close(); return; }
      }
      frame = requestAnimationFrame(tick);
    };
    async function start() {
      try {
        setStatus("Requesting camera…");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
        if (stopped) { stream.getTracks().forEach((track) => track.stop()); return; }
        const video = preview;
        if (!video) throw new Error("Camera preview unavailable");
        video.srcObject = stream;
        await video.play();
        setStatus("Loading hand tracking…");
        const { FilesetResolver, HandLandmarker } = await import("@mediapipe/tasks-vision");
        const fileset = await FilesetResolver.forVisionTasks(WASM);
        const instance = await HandLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetPath: MODEL }, runningMode: "VIDEO", numHands: 2 });
        if (stopped) { instance.close(); return; }
        tracker = instance;
        setStatus("Tracking active");
        frame = requestAnimationFrame(tick);
      } catch (error) {
        stream?.getTracks().forEach((track) => track.stop());
        if (!stopped) setStatus(error instanceof DOMException && error.name === "NotAllowedError" ? "Camera permission denied. Allow access and try again." : "Camera or tracking could not start. Check your connection and try again.");
      }
    }
    void start();
    return () => { stopped = true; cancelAnimationFrame(frame); stream?.getTracks().forEach((track) => track.stop()); tracker?.close(); if (preview) preview.srcObject = null; };
  }, [enabled, allowed, cameraRef]);

  return { videoRef, canvasRef, pointerRef, status: enabled && allowed ? status : "Off" };
}
