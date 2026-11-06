"use client";
import { useEffect, useRef } from "react";
import data from "@/data/move-in-day.json";
import { storySteps } from "@/lib/story-script";
import { useStoryStore } from "@/store/story-store";

export function StoryPanel({ index, showAvatar, onAvatarChange, shot, onShot, onContinue, onFinish }: {
  index: number; showAvatar: boolean; onAvatarChange: (value: boolean) => void;
  shot: string; onShot: (id: string) => void; onContinue: () => void; onFinish: () => void;
}) {
  const step = storySteps[index];
  const selections = useStoryStore((s) => s.selections);
  const choose = useStoryStore((s) => s.choose);
  const time = useStoryStore((s) => s.time);
  const setTime = useStoryStore((s) => s.setTime);
  const friend = useStoryStore((s) => s.friend);
  const selected = selections[step.id];
  const option = step.choice?.options.find((o) => o.id === selected);
  const heading = useRef<HTMLHeadingElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); panel.current?.scrollTo({ top: 0 }); }, [index]);
  return <section className="story-panel" aria-label="Move-In Day narrative">
    <div className="story-heading"><h2 ref={heading} tabIndex={-1}>{step.title}</h2><span>{index + 1} / {storySteps.length}</span></div>
    <div className="story-body" ref={panel}>
    <p className="story-caption">{step.text}</p>
    {step.choice && <div className="story-choices" role="group" aria-label={step.title}>
      {step.choice.options.map((o, i) => <button key={o.id} aria-pressed={selected === o.id} onClick={() => choose(step.id, o.id)}>
        <span className="choice-letter">{String.fromCharCode(65 + i)}</span>
        <span><b>{o.label}</b><small>{o.detail}</small></span>
      </button>)}
    </div>}
    <div className="story-result" role="status">{option ? (step.id === "friend" && selected !== "solo" && !friend ? "Your friend has headed out. The room is yours again." : option.result) : step.choice ? "Choose an option to preview it in the room." : "Move-In Day · Chatham"}</div>
    <div className="story-time">
      <label htmlFor="story-time">Time of day <span>{time < .5 ? "Daylight" : time < 1.5 ? "Golden hour" : "Cozy night"}</span></label>
      <input id="story-time" type="range" min="0" max="2" step="0.01" value={time} onChange={(e) => setTime(Number(e.target.value))} />
      <div className="time-presets" role="group" aria-label="Time of day presets">{["Day", "Golden hour", "Night"].map((label, i) => <button key={label} aria-pressed={Math.abs(time - i) < .01} onClick={() => setTime(i)}>{label}</button>)}</div>
    </div>
    <details className="story-options"><summary>Camera & resident</summary>
      <label><input type="checkbox" checked={showAvatar} onChange={(e) => onAvatarChange(e.target.checked)} /> Show illustrative resident</label>
      <div className="story-shots" role="group" aria-label="Cinematic shots">{Object.entries(data.shots).map(([id, spec]) => <button key={id} aria-pressed={shot === id} onClick={() => onShot(id)}>{spec.label}</button>)}</div>
    </details>
    </div>
    <div className="story-footer"><button className="story-continue" disabled={Boolean(step.choice && !selected)} onClick={onContinue}>{index === storySteps.length - 1 ? "Return to exploration" : "Continue"}<span aria-hidden="true"> →</span></button>
      {index !== storySteps.length - 1 && <button className="story-exit" onClick={onFinish}>Exit story</button>}
    </div>

  </section>;
}
