"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const {
  verifySignedEntitlement,
  requireDetailedReportEntitlement
} = require("./subscription-entitlement");

const SECRET = "test-only-secret-that-is-at-least-32-bytes-long";
const NOW = 1_800_000_000;

function sign(claimOverrides = {}, headerOverrides = {}, nowSeconds = NOW) {
  const header = { alg: "HS256", typ: "JWT", ...headerOverrides };
  const claims = {
    iss: "virifixo",
    aud: "virifixo-detailed-report",
    sub: "test-user-123",
    plan: "professional",
    scope: ["report:details"],
    report_id: "VF-TEST-001",
    iat: nowSeconds - 30,
    exp: nowSeconds + 300,
    ...claimOverrides
  };
  const encode = value => Buffer.from(JSON.stringify(value)).toString("base64url");
  const input = encode(header) + "." + encode(claims);
  const signature = crypto.createHmac("sha256", SECRET).update(input).digest("base64url");
  return input + "." + signature;
}

test("accepts a correctly signed active detailed-report entitlement", () => {
  const result = verifySignedEntitlement(sign(), {
    secret: SECRET,
    nowSeconds: NOW,
    reportId: "VF-TEST-001"
  });
  assert.equal(result.ok, true);
  assert.equal(result.plan, "professional");
  assert.equal(result.subject, "test-user-123");
});

test("fails closed when the signing secret is missing or too short", () => {
  assert.equal(
    verifySignedEntitlement(sign(), { secret: "short", nowSeconds: NOW }).reason,
    "entitlement_secret_not_configured"
  );
  assert.equal(
    verifySignedEntitlement(sign(), { nowSeconds: NOW }).reason,
    "entitlement_secret_not_configured"
  );
});

test("rejects tampered, malformed and unsupported-algorithm tokens", () => {
  const valid = sign();
  const tampered = valid.slice(0, -1) + (valid.endsWith("a") ? "b" : "a");
  assert.equal(verifySignedEntitlement(tampered, { secret: SECRET, nowSeconds: NOW }).ok, false);
  assert.equal(verifySignedEntitlement("not.a.jwt.extra", { secret: SECRET, nowSeconds: NOW }).reason, "malformed_token");
  assert.equal(
    verifySignedEntitlement(sign({}, { alg: "none" }), { secret: SECRET, nowSeconds: NOW }).reason,
    "unsupported_token_header"
  );
});

test("rejects expired tokens, inactive plans, missing scope and mismatched report IDs", () => {
  const opts = { secret: SECRET, nowSeconds: NOW, reportId: "VF-TEST-001" };
  assert.equal(verifySignedEntitlement(sign({ exp: NOW }), opts).reason, "expired_or_missing_expiry");
  assert.equal(verifySignedEntitlement(sign({ plan: "free" }), opts).reason, "inactive_or_unsupported_plan");
  assert.equal(verifySignedEntitlement(sign({ scope: ["report:summary"] }), opts).reason, "missing_report_scope");
  assert.equal(
    verifySignedEntitlement(sign({ report_id: "VF-OTHER" }), opts).reason,
    "report_mismatch"
  );
});

test("rejects tokens that are not yet valid or have invalid issue times", () => {
  const opts = { secret: SECRET, nowSeconds: NOW };
  assert.equal(verifySignedEntitlement(sign({ nbf: NOW + 10 }), opts).reason, "not_yet_valid");
  assert.equal(verifySignedEntitlement(sign({ iat: NOW + 1000 }), opts).reason, "invalid_issued_at");
});

test("middleware denies by default and only calls next for a verified token", () => {
  const middleware = requireDetailedReportEntitlement({ getSecret: () => SECRET });
  const req = { headers: {}, params: { reportId: "VF-TEST-001" } };
  let status;
  let body;
  let nextCalled = false;
  const res = {
    status(value) { status = value; return this; },
    json(value) { body = value; return this; }
  };
  middleware(req, res, () => { nextCalled = true; });
  assert.equal(status, 403);
  assert.equal(body.ok, false);
  assert.equal(nextCalled, false);

  // Middleware uses the real system clock; create a token valid at test execution time.
  req.headers.authorization = "Bearer " + sign({}, {}, Math.floor(Date.now() / 1000));
  middleware(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(req.reportEntitlement.plan, "professional");
});

test("middleware returns service unavailable if server entitlement secret is not configured", () => {
  const middleware = requireDetailedReportEntitlement({ getSecret: () => "" });
  let status;
  const res = {
    status(value) { status = value; return this; },
    json() { return this; }
  };
  middleware({ headers: {}, params: {} }, res, () => assert.fail("next must not run"));
  assert.equal(status, 503);
});
