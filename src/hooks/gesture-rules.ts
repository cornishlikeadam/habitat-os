// Gesture decisions have no layout-changing capability.
export interface HandSample { id: string; x: number; y: number; palmX: number; palmY: number; pinch: number; open: boolean; angle: number }
export type GestureAction =
  | { type: "grab" | "move"; hand: HandSample }
  | { type: "drop" }
  | { type: "zoom"; ratio: number }
  | { type: "orbit"; dx: number; dy: number };

export class GestureRules {
  private active: string | null = null;
  private candidate: { id: string; since: number } | null = null;
  private releaseSince: number | null = null;
  private cooldown = 0;
  private previousPalm: HandSample | null = null;
  private previousDistance: number | null = null;
  private lastAction = -Infinity;

  update(hands: HandSample[], now: number): GestureAction | null {
    const pinching = hands.find((h) => h.pinch < 0.42);
    if (this.active) {
      this.previousPalm = null; this.previousDistance = null;
      const hand = hands.find((h) => h.id === this.active);
      if (!hand || hand.pinch > 0.65) {
        this.releaseSince ??= now;
        if (!hand || now - this.releaseSince >= 80) {
          this.active = null; this.candidate = null; this.releaseSince = null; this.cooldown = now + 400;
          return { type: "drop" };
        }
        return null;
      }
      this.releaseSince = null;
      if (now - this.lastAction < 70) return null;
      this.lastAction = now;
      return { type: "move", hand };
    }
    if (now < this.cooldown) return null;
    // Any pinch suppresses ALL camera gestures, including an unsuccessful grab.
    if (pinching) {
      this.previousPalm = null; this.previousDistance = null;
      if (this.candidate?.id !== pinching.id) this.candidate = { id: pinching.id, since: now };
      if (now - this.candidate.since < 120) return null;
      this.active = pinching.id; this.lastAction = now;
      return { type: "grab", hand: pinching };
    }
    this.candidate = null;
    if (hands.some((h) => h.pinch < 0.65)) { this.previousPalm = null; this.previousDistance = null; return null; }
    if (hands.length >= 2) {
      this.previousPalm = null;
      const d = Math.hypot(hands[0].palmX - hands[1].palmX, hands[0].palmY - hands[1].palmY);
      const previous = this.previousDistance;
      if (now - this.lastAction < 70) return null;
      this.previousDistance = d; this.lastAction = now;
      return previous && previous > 0.05 ? { type: "zoom", ratio: Math.max(0.85, Math.min(1.15, d / previous)) } : null;
    }
    this.previousDistance = null;
    const palm = hands[0];
    if (!palm?.open) { this.previousPalm = null; return null; }
    if (now - this.lastAction < 70) return null;
    const previous = this.previousPalm;
    this.previousPalm = palm; this.lastAction = now;
    return previous?.id === palm.id ? { type: "orbit", dx: palm.palmX - previous.palmX, dy: palm.palmY - previous.palmY } : null;
  }
}
