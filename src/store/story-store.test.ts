import assert from "node:assert/strict";
import test from "node:test";
import { useStoryStore } from "./story-store";

const state = () => useStoryStore.getState();
test("story choices reject inactive, stale, and unknown actions", () => {
  state().end(); state().choose("bedding", "sage");
  assert.equal(state().bedding, null);
  state().begin(); state().enterStep("bedding");
  state().choose("decor", "plants"); state().choose("bedding", "unknown");
  assert.deepEqual(state().selections, {});
  state().choose("bedding", "sage"); assert.equal(state().bedding, "sage");
});
test("choice previews persist in-session and exit clears all story additions", () => {
  state().begin();
  for (const [step, option] of [["bedding","sand"],["decor","collected"],["friend","focused"],["evening","night"]]) {
    state().enterStep(step); state().choose(step,option);
  }
  assert.equal(state().bedding, "sand"); assert.equal(state().decor, "collected");
  assert.equal(state().friend, false); assert.equal(state().time, 2);
  state().end();
  assert.equal(state().active, false); assert.equal(state().bedding, null);
  assert.equal(state().decor, null); assert.equal(state().friend, false);
  assert.equal(state().time, 0); assert.deepEqual(state().selections, {});
  state().choose("friend","focused"); state().setTime(2);
  assert.equal(state().friend,false); assert.equal(state().time,0);
});
test("friend visit can end independently and time controls validate input", () => {
  state().begin(); state().enterStep("friend"); state().choose("friend","notes");
  assert.equal(state().friend,true); state().dismissFriend(); assert.equal(state().friend,false);
  state().setTime(99); assert.equal(state().time,2);
  state().setTime(NaN); assert.equal(state().time,2);
  state().setTime(-1); assert.equal(state().time,0);
  state().end(); state().begin(); assert.deepEqual(state().selections, {});
  state().end();
});

test("evening slider and presets keep the selected branch synchronized", () => {
  state().begin(); state().enterStep("evening"); state().choose("evening","night");
  state().setTime(0); assert.equal(state().selections.evening,"day");
  state().setTime(.8); assert.equal(state().selections.evening,"golden");
  state().setTime(1.8); assert.equal(state().selections.evening,"night");
  state().end();
});
