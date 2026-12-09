"use strict";

/**
 * Approval-gated adapter for a future YouTube-authorized video handoff.
 *
 * This module deliberately does not implement a YouTube page integration,
 * browser messaging listener, extension, iframe bridge, or network request.
 * It converts a narrowly validated handoff object into the existing
 * VIRIFIXO verification API request shape.
 */

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "youtu.be"
]);

function extractVideoId(rawUrl) {
  if (typeof rawUrl !== "string" || rawUrl.length === 0 || rawUrl.length > 2048) {
    throw new TypeError("resourceUrl must be a non-empty URL of at most 2048 characters.");
  }

  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new TypeError("resourceUrl must be a valid URL.");
  }

  const rawAuthority = rawUrl.match(/^https:\/\/([^/?#]*)/i)?.[1];

  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    rawAuthority?.toLowerCase() !== url.hostname.toLowerCase() ||
    !ALLOWED_HOSTS.has(url.hostname.toLowerCase())
  ) {
    throw new TypeError("Only HTTPS URLs from supported YouTube hosts are accepted.");
  }

  let id = "";
  const host = url.hostname.toLowerCase();

  if (host === "youtu.be") {
    const match = url.pathname.match(/^\/([A-Za-z0-9_-]{11})\/?$/);
    if (match) id = match[1];
  } else if (url.pathname === "/watch") {
    const ids = url.searchParams.getAll("v");
    if (ids.length === 1) id = ids[0];
  } else {
    const match = url.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/);
    if (match) id = match[1];
  }

  if (!VIDEO_ID.test(id)) {
    throw new TypeError("resourceUrl must identify exactly one supported YouTube video.");
  }

  return id;
}

/**
 * Validate the minimal normalized handoff contract.
 * Consent is intentionally not accepted from the caller; VIRIFIXO must obtain
 * any required consent in its own UI immediately before making an API request.
 */
function toVerificationRequest(handoff) {
  if (!handoff || typeof handoff !== "object" || Array.isArray(handoff)) {
    throw new TypeError("A handoff object is required.");
  }

  if (handoff.sourcePlatform !== "youtube") {
    throw new TypeError("sourcePlatform must be youtube.");
  }

  if (handoff.resourceType !== "video") {
    throw new TypeError("resourceType must be video for this pilot adapter.");
  }

  const videoId = extractVideoId(handoff.resourceUrl);

  return Object.freeze({
    type: "video",
    url: "https://www.youtube.com/watch?v=" + videoId
  });
}

module.exports = { extractVideoId, toVerificationRequest };
