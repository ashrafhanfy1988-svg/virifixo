"use strict";

// Test-only YouTube Data API stub. Non-YouTube requests use the real fetch,
// allowing the integration test to reach its local Express server.
const realFetch = global.fetch.bind(global);

global.fetch = async function mockYouTubeFetch(input, init) {
  const url = input instanceof URL ? input : new URL(typeof input === "string" ? input : input.url);
  if (url.hostname !== "www.googleapis.com" || !url.pathname.startsWith("/youtube/v3/")) {
    return realFetch(input, init);
  }
  const id = url.searchParams.get("id") || "";
  if (id === "quota000001") {
    return new Response(JSON.stringify({ error: { code: 403, message: "Quota exceeded", errors: [{ reason: "quotaExceeded" }] } }), { status: 403, headers: { "Content-Type": "application/json" } });
  }
  if (url.pathname.endsWith("/videos")) {
    return new Response(JSON.stringify({ items: [{ id, snippet: { title: "VIRIFIXO Integration Test Video", channelTitle: "VIRIFIXO Test Channel", channelId: "UC1234567890123456789012", description: "Mock response; no live YouTube data.", publishedAt: "2026-12-09T00:00:00Z", thumbnails: { high: { url: "https://example.invalid/video.jpg" } } }, statistics: { viewCount: "1234", likeCount: "56", commentCount: "7" }, contentDetails: { duration: "PT2M3S" } }] }), { status: 200, headers: { "Content-Type": "application/json" } });
  }
  if (url.pathname.endsWith("/channels")) {
    return new Response(JSON.stringify({ items: [{ id: "UC1234567890123456789012", snippet: { title: "VIRIFIXO Integration Test Channel", description: "Mock response; no live YouTube data.", publishedAt: "2020-01-02T00:00:00Z", thumbnails: { high: { url: "https://example.invalid/channel.jpg" } } }, statistics: { subscriberCount: "789", videoCount: "42", viewCount: "98765" } }] }), { status: 200, headers: { "Content-Type": "application/json" } });
  }
  return new Response(JSON.stringify({ items: [] }), { status: 200, headers: { "Content-Type": "application/json" } });
};
