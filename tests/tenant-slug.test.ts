import test from "node:test";
import assert from "node:assert/strict";

import { isReservedTenantSlug, isValidTenantSlug, normalizeTenantSlug } from "../lib/tenant-slug";

test("normalizeTenantSlug() trims and lowercases", () => {
  assert.equal(normalizeTenantSlug("  Andi  "), "andi");
});

test("isValidTenantSlug() allows lowercase alnum + hyphen", () => {
  assert.equal(isValidTenantSlug("andi"), true);
  assert.equal(isValidTenantSlug("andi-1"), true);
  assert.equal(isValidTenantSlug("andi--1"), false);
  assert.equal(isValidTenantSlug("andi_1"), false);
  assert.equal(isValidTenantSlug("Andi"), true);
});

test("isReservedTenantSlug() blocks reserved list", () => {
  assert.equal(isReservedTenantSlug("admin"), true);
  assert.equal(isReservedTenantSlug("Admin"), true);
  assert.equal(isReservedTenantSlug("andi"), false);
});

