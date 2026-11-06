import { create } from "zustand";
import { storyOption } from "@/lib/story-script";

interface StoryState {
  active: boolean; step: string | null; bedding: string | null; decor: string | null;
  friend: boolean; time: number; selections: Record<string, string>;
  begin: () => void; end: () => void; enterStep: (step: string) => void;
  choose: (step: string, option: string) => void;
  setTime: (time: number) => void; dismissFriend: () => void;
}
const initial = { active: false, step: null, bedding: null, decor: null, friend: false, time: 0, selections: {} };
export const useStoryStore = create<StoryState>((set) => ({
  ...initial,
  begin: () => set({ ...initial, active: true }),
  end: () => set(initial),
  enterStep: (step) => set((s) => s.active ? { step, friend: step === "friend" ? s.friend : false } : {}),
  choose: (step, id) => set((s) => {
    if (!s.active || s.step !== step) return {};
    const choice = storyOption(step, id);
    if (!choice) return {};
    const patch = { selections: { ...s.selections, [step]: id } };
    switch (choice.key) {
      case "bedding": return { ...patch, bedding: id };
      case "decor": return { ...patch, decor: id };
      case "friend": return { ...patch, friend: id !== "solo" };
      case "time": return { ...patch, time: { day: 0, golden: 1, night: 2 }[id as "day" | "golden" | "night"] };
    }
  }),
  setTime: (value) => set((s) => {
    if (!s.active || !Number.isFinite(value)) return {};
    const time = Math.max(0, Math.min(2, value));
    return { time, ...(s.step === "evening" ? { selections: { ...s.selections, evening: time < .5 ? "day" : time < 1.5 ? "golden" : "night" } } : {}) };
  }),
  dismissFriend: () => set({ friend: false }),
}));
