import { test } from "node:test";
import assert from "node:assert/strict";
import { canWalk } from "./walk-boundary.ts";

test("movement across the main room is independent of the bathroom door", () => {
  for (const open of [false, true]) assert.equal(canWalk({ x: 0.64, z: 1.5 }, { x: 0.67, z: 1.5 }, open), true);
});
test("bathroom threshold requires the open door and permits return", () => {
  assert.equal(canWalk({ x: 0.54, z: 3.4 }, { x: 0.56, z: 3.4 }, false), false);
  assert.equal(canWalk({ x: 0.54, z: 3.4 }, { x: 0.56, z: 3.4 }, true), true);
  assert.equal(canWalk({ x: 0.74, z: 3.4 }, { x: 0.76, z: 3.4 }, true), true);
  assert.equal(canWalk({ x: 0.76, z: 3.4 }, { x: 0.74, z: 3.4 }, true), true);
  assert.equal(canWalk({ x: 0.64, z: 4.2 }, { x: 0.66, z: 4.2 }, true), false);
});
