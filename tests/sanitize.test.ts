import test from "node:test";
import assert from "node:assert/strict";

import { stripTags } from "../lib/sanitize";

test("stripTags() removes HTML tags", () => {
  assert.equal(stripTags("<b>Hello</b> <i>world</i>"), "Hello world");
});

