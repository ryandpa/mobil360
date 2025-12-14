import test from "node:test";
import assert from "node:assert/strict";

import { toSlug, slugToTitle } from "../lib/slug";

test("toSlug() normalizes input", () => {
  assert.equal(toSlug("  Dicky Mobil 360  "), "dicky-mobil-360");
});

test("slugToTitle() converts slug to title case", () => {
  assert.equal(slugToTitle("dicky-mobil-360"), "Dicky Mobil 360");
});

