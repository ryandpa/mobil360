import test from "node:test";
import assert from "node:assert/strict";

import { formatDateTimeLocalInTimeZone, parseDateTimeLocalInTimeZone } from "../lib/timezone";

test("promo datetime-local roundtrips in Asia/Jakarta", () => {
  const input = "2026-01-02T10:30";
  const d = parseDateTimeLocalInTimeZone(input, "Asia/Jakarta");
  assert.ok(d instanceof Date);
  assert.equal(d!.toISOString(), "2026-01-02T03:30:00.000Z");

  const formatted = formatDateTimeLocalInTimeZone(d, "Asia/Jakarta");
  assert.equal(formatted, input);
});

