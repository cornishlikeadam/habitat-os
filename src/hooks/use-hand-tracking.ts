"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { Camera, Plane, Raycaster, Vector2, Vector3 } from "three";
import { movableKinds, useRoomStore } from "@/store/room-store";
import type { HandLandmarker, NormalizedLandmark } from "@mediapipe/tasks-vision";

const MODEL = "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task";
const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.2/wasm";
const EDGES = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
const distance = (a: NormalizedLandmark, b: NormalizedLandmark) => Math.hypot(a.x - b.x, a.y - b.y);

export function useHandTracking(enabled: boolean, allowed: boolean, cameraRef: RefObject<Camera | null>) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("Off");

  useEffect(() => {
    if (!enabled || !allowed) return;
    let stopped = false;
    const preview = videoRef.current;
    let stream: MediaStream | undefined;
    let tracker: HandLandmarker | undefined;
    let frame = 0;
    let lastVideo = -1;
    let lastAction = 0;
    let swipeCooldown = 0;
    let palmStart: { x: number; time: number } | null = null;
    let grabbed: { id: string; start: Vector3; position: Vector3 } | null = null;
    let pinchFrames = 0;
    let releaseFrames = 0;
    let zoomStart: { distance: number; zoom: number } | null = null;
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
          const hands = tracker.detectForVideo(video, now).landmarks;
          draw(hands);
          const state = useRoomStore.getState();
          if (hands.length >= 2) {
            grabbed = null; pinchFrames = 0; palmStart = null;
            const d = distance(hands[0][9], hands[1][9]);
            if (!zoomStart && d > 0.05) zoomStart = { distance: d, zoom: state.cameraZoom };
            if (zoomStart && now - lastAction > 70) { state.setCameraZoom(zoomStart.zoom * d / zoomStart.distance); lastAction = now; }
          } else {
            zoomStart = null;
            const hand = hands[0];
            if (!hand) { grabbed = null; pinchFrames = 0; releaseFrames = 0; palmStart = null; }
            else {
              const palmSize = Math.max(distance(hand[0], hand[9]), 0.03);
              const pinch = distance(hand[4], hand[8]) / palmSize;
              const x = (hand[4].x + hand[8].x) / 2;
              const y = (hand[4].y + hand[8].y) / 2;
              if (pinch < 0.42) { pinchFrames++; releaseFrames = 0; } else if (pinch > 0.65) { releaseFrames++; pinchFrames = 0; }
              if (releaseFrames >= 3) grabbed = null;
              if (!grabbed && pinchFrames >= 3) {
                const camera = cameraRef.current;
                const floorPoint = projectToFloor(x, y);
                if (camera && floorPoint) {
                  let nearest: typeof state.furniture[number] | undefined;
                  let best = 0.18;
                  for (const item of state.furniture) {
                    if (item.stowed || !movableKinds.has(item.kind)) continue;
                    const projected = new Vector3(...item.position).project(camera);
                    const d = Math.hypot((projected.x + 1) / 2 - (1 - x), (1 - projected.y) / 2 - y);
                    if (d < best) { best = d; nearest = item; }
                  }
                  if (nearest) { state.select(nearest.id); grabbed = { id: nearest.id, start: floorPoint, position: new Vector3(...nearest.position) }; }
                }
              }
              if (grabbed && pinch < 0.65 && now - lastAction > 70) {
                const p = projectToFloor(x, y);
                if (p) { const target = p.sub(grabbed.start).add(grabbed.position); state.moveFurniture(grabbed.id, [target.x, grabbed.position.y, target.z]); lastAction = now; }
              }
              const open = [8,12,16,20].every((tip) => distance(hand[tip], hand[0]) > distance(hand[tip - 2], hand[0]) * 1.15);
              if (!grabbed && open && pinch > 0.8) {
                if (!palmStart || now - palmStart.time > 800) palmStart = { x: hand[9].x, time: now };
                else if (Math.abs(hand[9].x - palmStart.x) > 0.2 && now > swipeCooldown) {
                  state.setLayout(state.layout === "existing" ? "mobility" : "existing"); swipeCooldown = now + 1600; palmStart = null;
                }
              } else palmStart = null;
            }
          }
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

  return { videoRef, canvasRef, status: enabled && allowed ? status : "Off" };
}
