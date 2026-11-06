import { test } from "node:test";
import assert from "node:assert/strict";
import { GestureRules, type HandSample } from "./gesture-rules.ts";

const palm: HandSample = { id: "Left", x: 0.5, y: 0.5, palmX: 0.5, palmY: 0.5, pinch: 1, open: true, angle: 0 };
const pinch = { ...palm, pinch: 0.2, open: false };
test("open-palm sweeps emit only orbit actions", () => {
  const rules = new GestureRules();
  for (let i = 0; i < 20; i++) {
    const action = rules.update([{ ...palm, palmX: i / 20 }], i * 100);
    assert.ok(action === null || action.type === "orbit");
  }
});
test("pinch has priority over two hands; release drops and pauses camera for 400 ms", () => {
  const rules = new GestureRules();
  const second = { ...palm, id: "Right", palmX: 0.8 };
  assert.equal(rules.update([pinch, second], 0), null);
  assert.equal(rules.update([pinch, second], 130)?.type, "grab");
  assert.equal(rules.update([{ ...pinch, angle: 0.8 }, second], 230)?.type, "move");
  assert.equal(rules.update([palm, second], 300), null);
  assert.equal(rules.update([palm, second], 390)?.type, "drop");
  assert.equal(rules.update([palm, second], 700), null);
  assert.equal(rules.update([palm, second], 800), null);
  assert.equal(rules.update([palm, { ...second, palmX: 0.9 }], 900)?.type, "zoom");
});
test("lost hand drops; movement after release does not move objects", () => {
  const rules = new GestureRules();
  rules.update([pinch], 0); rules.update([pinch], 130);
  assert.equal(rules.update([], 200)?.type, "drop");
  assert.equal(rules.update([palm], 300), null);
  assert.equal(rules.update([palm], 700), null);
  assert.equal(rules.update([{ ...palm, palmX: 0.7 }], 800)?.type, "orbit");
});
