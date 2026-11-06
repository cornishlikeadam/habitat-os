"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AnimationAction, AnimationMixer, Box3, Group, Mesh, SkinnedMesh, Vector3 } from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

/** A story-only actor. Its transform never enters furniture or camera state. */
export function ResidentAvatar({ walking }: { walking: boolean }) {
  const gltf = useGLTF("/assets/characters/resident.glb");
  const root = useRef<Group>(null);
  const elapsed = useRef(0);
  const actor = useMemo(() => {
    const scene = clone(gltf.scene);
    scene.traverse((node) => {
      if (node instanceof Mesh) { node.castShadow = true; node.receiveShadow = true; }
    });
    scene.updateMatrixWorld(true);
    scene.traverse((node) => { if (node instanceof SkinnedMesh) node.skeleton.update(); });
    const bounds = new Box3().setFromObject(scene);
    const scale = 1.68 / bounds.getSize(new Vector3()).y;
    scene.scale.multiplyScalar(scale);
    scene.position.y -= bounds.min.y * scale;
    return scene;
  }, [gltf.scene]);
  const mixer = useMemo(() => new AnimationMixer(actor), [actor]);
  const actions = useRef<Record<string, AnimationAction>>({});
  useEffect(() => {
    actions.current = Object.fromEntries(gltf.animations.map((clip) => [clip.name, mixer.clipAction(clip)]));
    return () => { mixer.stopAllAction(); mixer.uncacheRoot(actor); actions.current = {}; };
  }, [gltf.animations, mixer, actor]);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const action = actions.current[walking && !reduced ? "Walk" : "Idle"];
    if (reduced) { action?.reset().setEffectiveWeight(1).play(); mixer.update(0); }
    else action?.reset().fadeIn(0.35).play();
    return () => { action?.fadeOut(0.35); };
  }, [walking, gltf.animations, mixer, actor]);
  useFrame((_, delta) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;
    mixer.update(Math.min(delta, 0.05));
    if (!walking || !root.current) return;
    elapsed.current += Math.min(delta, 0.05);
    // Walk down the clear center, pause, then return; no furniture state mutation.
    const phase = elapsed.current % 12;
    const forward = phase < 6;
    const t = forward ? Math.min(phase / 4.5, 1) : 1 - Math.min((phase - 6) / 4.5, 1);
    root.current.position.z = 1.5 - t * 1.3;
    root.current.rotation.y = forward ? Math.PI : 0;
    actions.current.Walk?.setEffectiveWeight(phase % 6 < 4.5 ? 1 : 0);
    actions.current.Idle?.play().setEffectiveWeight(phase % 6 < 4.5 ? 0 : 1);
  });
  return <group name="story-resident" ref={root} position={[0, 0, 1.5]}><primitive object={actor} dispose={null} /></group>;
}
