import test from "node:test";
import assert from "node:assert/strict";

import { getTenantRewrite } from "../lib/tenant-routing";

const ROOT = "mobilhub.id";

test("getTenantRewrite() rewrites root-domain tenant paths", () => {
  assert.equal(getTenantRewrite({ host: "mobilhub.id", pathname: "/andi", rootDomain: ROOT }), "/sales/andi");
  assert.equal(
    getTenantRewrite({ host: "mobilhub.id", pathname: "/andi/mobil/123", rootDomain: ROOT }),
    "/sales/andi/mobil/123"
  );
});

test("getTenantRewrite() rewrites subdomain tenant paths", () => {
  assert.equal(getTenantRewrite({ host: "andi.mobilhub.id", pathname: "/", rootDomain: ROOT }), "/sales/andi");
  assert.equal(
    getTenantRewrite({ host: "andi.mobilhub.id", pathname: "/mobil/123", rootDomain: ROOT }),
    "/sales/andi/mobil/123"
  );
});

test("getTenantRewrite() ignores reserved slugs", () => {
  assert.equal(getTenantRewrite({ host: "admin.mobilhub.id", pathname: "/", rootDomain: ROOT }), null);
  assert.equal(getTenantRewrite({ host: "mobilhub.id", pathname: "/admin", rootDomain: ROOT }), null);
});

test("getTenantRewrite() ignores internal routes", () => {
  assert.equal(getTenantRewrite({ host: "mobilhub.id", pathname: "/dashboard", rootDomain: ROOT }), null);
  assert.equal(getTenantRewrite({ host: "mobilhub.id", pathname: "/api/leads", rootDomain: ROOT }), null);
  assert.equal(getTenantRewrite({ host: "mobilhub.id", pathname: "/car/1-test", rootDomain: ROOT }), null);
});

