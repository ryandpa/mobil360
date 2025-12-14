import test from "node:test";
import assert from "node:assert/strict";

import { cn } from "../lib/utils";

test("cn() flattens and joins class names", () => {
  assert.equal(cn("a", undefined, null, false, "b"), "a b");
});

