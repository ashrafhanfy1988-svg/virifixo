"use strict";

const crypto = require("node:crypto");

const ISSUER = "virifixo";
const AUDIENCE = "virifixo-detailed-report";
const REQUIRED_SCOPE = "report:details";

function decodePart(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]+$/.test(value)) {
    throw new Error("Malformed token segment");
  }
  return Buffer.from(value, "base64url");
}

function safeEqual(left, right) {
  const a = Buffer.isBuffer(left) ? left : Buffer.from(left);
  const b = Buffer.isBuffer(right) ? right : Buffer.from(right);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Verify a server-signed report entitlement.
 *
 * This module intentionally does not issue tokens, authenticate users, or
 * connect to billing. A trusted identity/billing backend must issue tokens
 * only after independently confirming an active subscription.
 */
function verifySignedEntitlement(token, options = {}) {
  const secret = options.secret;
  const now = Number.isInteger(options.nowSeconds)
    ? options.nowSeconds
    : Math.floor(Date.now() / 1000);

  if (typeof secret !== "string" || Buffer.byteLength(secret, "utf8") < 32) {
    return { ok: false, reason: "entitlement_secret_not_configured" };
  }
  if (typeof token !== "string" || token.length > 4096) {
    return { ok: false, reason: "missing_or_invalid_token" };
  }

  const parts = token.split(".");
  if (parts.length !== 3) return { ok: false, reason: "malformed_token" };

  let header;
  let claims;
  let suppliedSignature;
  try {
    header = JSON.parse(decodePart(parts[0]).toString("utf8"));
    claims = JSON.parse(decodePart(parts[1]).toString("utf8"));
    suppliedSignature = decodePart(parts[2]);
  } catch {
    return { ok: false, reason: "malformed_token" };
  }

  // Accept only the single explicitly supported algorithm and token type.
  if (!header || header.alg !== "HS256" || header.typ !== "JWT") {
    return { ok: false, reason: "unsupported_token_header" };
  }

  const signed = parts[0] + "." + parts[1];
  const expected = crypto
    .createHmac("sha256", secret)
    .update(signed)
    .digest();
  if (!safeEqual(suppliedSignature, expected)) {
    return { ok: false, reason: "invalid_signature" };
  }

  if (!claims || typeof claims !== "object" || Array.isArray(claims)) {
    return { ok: false, reason: "invalid_claims" };
  }
  if (claims.iss !== ISSUER || claims.aud !== AUDIENCE) {
    return { ok: false, reason: "wrong_issuer_or_audience" };
  }
  if (typeof claims.sub !== "string" || claims.sub.trim() === "") {
    return { ok: false, reason: "missing_subject" };
  }
  if (!Number.isInteger(claims.exp) || claims.exp <= now) {
    return { ok: false, reason: "expired_or_missing_expiry" };
  }
  if (claims.nbf !== undefined && (!Number.isInteger(claims.nbf) || claims.nbf > now)) {
    return { ok: false, reason: "not_yet_valid" };
  }
  if (claims.iat !== undefined && (!Number.isInteger(claims.iat) || claims.iat > now + 60)) {
    return { ok: false, reason: "invalid_issued_at" };
  }
  if (!["professional", "enterprise"].includes(claims.plan)) {
    return { ok: false, reason: "inactive_or_unsupported_plan" };
  }
  if (!Array.isArray(claims.scope) || !claims.scope.includes(REQUIRED_SCOPE)) {
    return { ok: false, reason: "missing_report_scope" };
  }
  if (options.reportId && claims.report_id !== options.reportId) {
    return { ok: false, reason: "report_mismatch" };
  }

  return {
    ok: true,
    subject: claims.sub,
    plan: claims.plan,
    reportId: claims.report_id || null,
    expiresAt: claims.exp
  };
}

function requireDetailedReportEntitlement(options = {}) {
  return function detailedReportEntitlement(req, res, next) {
    const secret = typeof options.getSecret === "function"
      ? options.getSecret()
      : process.env.VIRIFIXO_ENTITLEMENT_SECRET;
    const authorization = req.headers && req.headers.authorization;
    const match = typeof authorization === "string"
      ? authorization.match(/^Bearer ([A-Za-z0-9_.-]+)$/)
      : null;

    const result = verifySignedEntitlement(match ? match[1] : null, {
      secret,
      reportId: req.params && req.params.reportId
    });

    if (!result.ok) {
      const status = result.reason === "entitlement_secret_not_configured" ? 503 : 403;
      return res.status(status).json({
        ok: false,
        error: status === 503
          ? "Detailed report access is not configured."
          : "An active detailed-report entitlement is required."
      });
    }

    req.reportEntitlement = result;
    return next();
  };
}

module.exports = { verifySignedEntitlement, requireDetailedReportEntitlement };
