"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { AnimationAction, AnimationMixer, Box3, Group, Mesh, SkinnedMesh, Vector3, MathUtils } from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";

/** A story-only actor. Its transform never enters furniture or camera state. */
export function ResidentAvatar({ walking, position = [0,0,1.5], facing = 0, role = "resident" }: { walking: boolean; position?: [number,number,number]; facing?: number; role?: "resident" | "friend" }) {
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
  const blend = useRef(0);
  useEffect(() => {
    actions.current = Object.fromEntries(gltf.animations.map((clip) => [clip.name, mixer.clipAction(clip)]));
    actions.current.Idle?.play().setEffectiveWeight(1);
    actions.current.Walk?.play().setEffectiveWeight(0);
    mixer.update(0);
    return () => { mixer.stopAllAction(); mixer.uncacheRoot(actor); actions.current = {}; };
  }, [gltf.animations, mixer, actor]);
  useFrame((_, delta) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dt = Math.min(delta,.05);
    if (walking && !reduced) elapsed.current += dt;
    const phase = elapsed.current % 12;
    const moving = walking && !reduced && phase % 6 < 4.5;
    blend.current = reduced ? 0 : MathUtils.damp(blend.current,moving ? 1 : 0,10,dt);
    actions.current.Walk?.setEffectiveWeight(blend.current);
    actions.current.Idle?.setEffectiveWeight(1-blend.current);
    if (!reduced) mixer.update(dt);
    if (!walking || !root.current || reduced) return;
    const forward = phase < 6;
    const t = forward ? Math.min(phase / 4.5, 1) : 1 - Math.min((phase - 6) / 4.5, 1);
    root.current.position.z = 1.5 - t * 1.3;
    root.current.rotation.y = forward ? Math.PI : 0;
  });
  return <group name={`story-${role}`} ref={root} position={position} rotation={[0,facing,0]}><primitive object={actor} dispose={null} /></group>;
}
