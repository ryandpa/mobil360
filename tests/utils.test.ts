import test from "node:test";
import assert from "node:assert/strict";

import { cn, formatDate, formatDateTime } from "../lib/utils";

test("cn() flattens and joins class names", () => {
  assert.equal(cn("a", undefined, null, false, "b"), "a b");
});

test("formatDate() returns '-' for invalid date", () => {
  assert.equal(formatDate("not-a-date"), "-");
  assert.equal(formatDate(new Date("invalid")), "-");
});

test("formatDateTime() returns '-' for invalid date", () => {
  assert.equal(formatDateTime("not-a-date"), "-");
  assert.equal(formatDateTime(new Date("invalid")), "-");
});
