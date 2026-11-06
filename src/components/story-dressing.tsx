"use client";
import { Html, RoundedBox, useTexture } from "@react-three/drei";
import { useEffect, useMemo, Suspense } from "react";
import { RepeatWrapping, Vector2 } from "three";
import data from "@/data/move-in-day.json";
import { useRoomStore } from "@/store/room-store";
import { useStoryStore } from "@/store/story-store";
import { ResidentAvatar } from "./resident-avatar";

function Cloth({ color }: { color: string }) {
  const textures = useTexture(["/assets/materials/denim_fabric_nor_gl.jpg", "/assets/materials/denim_fabric_Rough.jpg"]);
  const maps = useMemo(() => textures.map((source) => { const t = source.clone(); t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(5, 5); t.needsUpdate = true; return t; }), [textures]);
  useEffect(() => () => maps.forEach((map) => map.dispose()), [maps]);
  return <meshPhysicalMaterial color={color} roughness={.92} roughnessMap={maps[1]} normalMap={maps[0]} normalScale={new Vector2(.16,.16)} sheen={.6} sheenColor="#dfd7c5" sheenRoughness={.85} />;
}
function Plant({ position }: { position: number[] }) {
  return <group position={[position[0],position[1],position[2]]}>
    <mesh position={[0,.065,0]} castShadow><cylinderGeometry args={[.08,.055,.13,24]} /><meshStandardMaterial color="#af8063" roughness={.85} /></mesh>
    <mesh position={[0,.132,0]}><cylinderGeometry args={[.07,.07,.01,20]} /><meshStandardMaterial color="#40372b" /></mesh>
    {[0,1,2,3,4,5].map((i) => <group key={i} rotation={[0,i*Math.PI/3,0]}><mesh position={[.04,.25,.025]} rotation={[.25,0,-.4]} scale={[.045,.14,.018]} castShadow><sphereGeometry args={[1,16,12]} /><meshStandardMaterial color={i%2 ? "#607858" : "#405d43"} roughness={.8} /></mesh></group>)}
  </group>;
}
function DeskLamp() {
  const p = data.dressing.lampPosition;
  return <group position={[p[0],p[1],p[2]]}>
    <mesh position={[0,.015,0]} castShadow><cylinderGeometry args={[.1,.1,.03,24]} /><meshStandardMaterial color="#303d3a" metalness={.5} roughness={.4} /></mesh>
    <mesh position={[0,.16,0]}><cylinderGeometry args={[.012,.012,.3,12]} /><meshStandardMaterial color="#ad9470" metalness={.7} roughness={.3} /></mesh>
    <mesh position={[0,.33,0]} castShadow><cylinderGeometry args={[.06,.13,.12,32,1,true]} /><meshStandardMaterial color="#e5d7b9" roughness={.8} side={2} /></mesh>
    <mesh position={[0,.30,0]}><sphereGeometry args={[.035,12,12]} /><meshStandardMaterial color="#fff1ca" emissive="#ffd195" emissiveIntensity={2} /></mesh>
  </group>;
}
export function StoryDressing() {
  const { active, bedding, decor, friend, time, selections } = useStoryStore();
  const furniture = useRoomStore((s) => s.furniture);
  const beds = furniture.filter((f) => f.kind === "bed");
  if (!active) return null;
  const spec = bedding ? data.dressing.bedding[bedding as keyof typeof data.dressing.bedding] : null;
  const visit = data.dressing.friendVisits[selections.friend === "notes" ? "notes" : "focused"];
  return <group name="story-dressing">
    {spec && beds.map((bed) => <group key={bed.id} position={bed.position} rotation={bed.rotation}>
      <RoundedBox args={[bed.size[0]*.97,.055,spec.length]} radius={.025} position={[0,.11,(bed.size[2]-spec.length)/2-.02]} castShadow receiveShadow><Cloth color={spec.color} /></RoundedBox>
      {[-1,1].map((side) => <RoundedBox key={side} args={[bed.size[0]*.42,.1,.36]} radius={.045} position={[side*bed.size[0]*.23,.14,-bed.size[2]*.33]} castShadow><Cloth color={spec.pillow} /></RoundedBox>)}
      {bedding === "sage" && <RoundedBox args={[bed.size[0],.035,.38]} radius={.015} position={[0,.15,bed.size[2]*.28]} castShadow><Cloth color="#bda481" /></RoundedBox>}
    </group>)}
    {(decor === "plants" || decor === "collected") && data.dressing.plantPositions.map((p,i) => <Plant key={i} position={p} />)}
    {(decor === "prints" || decor === "collected") && data.dressing.printPositions.map((p,i) => <group key={i} position={[p[0],p[1],p[2]]} rotation={[0,Math.PI/2,0]}>
      <mesh castShadow><boxGeometry args={[.48,.62,.025]} /><meshStandardMaterial color="#53483c" roughness={.65} /></mesh>
      <mesh position={[0,0,.017]}><planeGeometry args={[.43,.57]} /><meshStandardMaterial color="#e8ddc7" /></mesh>
      <mesh position={[-.055,.07,.02]}><planeGeometry args={[.2,.23]} /><meshStandardMaterial color={i ? "#a46b43" : "#667c73"} /></mesh>
      <mesh position={[.04,-.12,.022]}><planeGeometry args={[.27,.07]} /><meshStandardMaterial color="#c0a27b" /></mesh>
    </group>)}
    {(decor === "lamp" || decor === "collected" || time > .5) && <DeskLamp />}
    {friend && <Suspense fallback={null}><ResidentAvatar walking={false} position={visit.position as [number,number,number]} facing={visit.facing} role="friend" /><Html position={[visit.position[0],1.85,visit.position[2]]} center><span className="story-person-label">Study partner</span></Html></Suspense>}
    {friend && <group position={visit.notebook as [number,number,number]}><mesh castShadow><boxGeometry args={[.25,.018,.19]} /><meshStandardMaterial color="#607d80" /></mesh><mesh position={[0,.012,0]}><boxGeometry args={[.22,.005,.17]} /><meshStandardMaterial color="#eee7d5" /></mesh>{selections.friend === "notes" && <mesh position={[.12,.03,.035]} rotation={[0,.25,0]} castShadow><boxGeometry args={[.2,.02,.16]} /><meshStandardMaterial color="#b6976b" /></mesh>}</group>}
  </group>;
}
