"use client";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { AmbientLight, Color, DirectionalLight, Fog, MathUtils, PointLight } from "three";
import data from "@/data/move-in-day.json";
import room from "@/data/chatham-room.json";
import { useStoryStore } from "@/store/story-store";

export function SceneLighting({ story }: { story: boolean }) {
  const ambient = useRef<AmbientLight>(null);
  const sun = useRef<DirectionalLight>(null);
  const lamp = useRef<PointLight>(null);
  const fill = useRef<PointLight>(null);
  const phase = useRef(0);
  const color = useRef(new Color());
  useFrame(({ scene }, delta) => {
    const state = useStoryStore.getState();
    const target = story && state.active ? state.time : 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    phase.current = !story || reduced ? target : MathUtils.damp(phase.current,target,2,Math.min(delta,.1));
    const n = Math.min(1,Math.floor(phase.current)); const t = phase.current-n;
    const a=data.lighting[n], b=data.lighting[n+1];
    const mix=(key: "sunIntensity"|"ambientIntensity"|"environment"|"lamps")=>MathUtils.lerp(a[key],b[key],t);
    const tint=(key:"sky"|"sun"|"ambient")=>color.current.set(a[key]).lerp(new Color(b[key]),t);
    if (sun.current) { sun.current.intensity=mix("sunIntensity");sun.current.color.copy(tint("sun")); }
    if (ambient.current) { ambient.current.intensity=mix("ambientIntensity");ambient.current.color.copy(tint("ambient")); }
    if (lamp.current) lamp.current.intensity=mix("lamps");
    if (fill.current) fill.current.intensity=mix("lamps")*1.8;
    scene.environmentIntensity=mix("environment");
    if(scene.background instanceof Color) scene.background.copy(tint("sky"));
    if(scene.fog instanceof Fog) scene.fog.color.copy(tint("sky"));
  });
  return <>
    <hemisphereLight args={["#e6eeff","#84745e",.5]} />
    <ambientLight ref={ambient} intensity={.32} />
    <directionalLight ref={sun} castShadow color={room.lighting.daylight.color} intensity={3.1} position={room.lighting.daylight.position as [number,number,number]} shadow-mapSize-width={room.lighting.daylight.shadowMapSize} shadow-mapSize-height={room.lighting.daylight.shadowMapSize} shadow-camera-near={.5} shadow-camera-far={24} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
    <pointLight ref={lamp} position={[-.45,1.09,-2.15]} color="#ffd39a" intensity={0} distance={5} decay={2} />
    <pointLight ref={fill} position={[-1.3,1.9,.6]} color="#ffd8ae" intensity={0} distance={7} decay={2} />
  </>;
}
