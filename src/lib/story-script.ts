import data from "@/data/move-in-day.json";

export type StoryChoiceKey = "bedding" | "decor" | "friend" | "time";
export interface StoryOption { id: string; label: string; detail: string; result: string }
export interface StoryStep {
  id: string; title: string; text: string; shot: string; durationMs: number;
  actions: { type: string; layout?: string; visible?: boolean }[];
  choice?: { key: StoryChoiceKey; options: StoryOption[] };
}
export const storySteps = data.steps as StoryStep[];
export function storyOption(stepId: string, optionId: string) {
  const step = storySteps.find((item) => item.id === stepId);
  const option = step?.choice?.options.find((item) => item.id === optionId);
  return step?.choice && option ? { key: step.choice.key, option } : null;
}
