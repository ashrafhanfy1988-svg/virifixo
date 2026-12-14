"use strict";

// Isolated YouTube Data API stub for server integration tests.
// No network requests or real YouTube quota are consumed.
global.fetch = async function mockYouTubeFetch(input) {
  const url = input instanceof URL ? input : new URL(String(input));
  if (url.hostname !== "www.googleapis.com" || !url.pathname.startsWith("/youtube/v3/")) {
    throw new Error("Unexpected outbound request in integration test: " + url.origin);
  }

  const id = url.searchParams.get("id") || "";
  if (id === "quota000001") {
    return new Response(JSON.stringify({
      error: {
        code: 403,
        message: "The request cannot be completed because you have exceeded your quota.",
        errors: [{ reason: "quotaExceeded", message: "Quota exceeded" }]
      }
    }), { status: 403, headers: { "Content-Type": "application/json" } });
  }

  if (url.pathname.endsWith("/videos")) {
    return new Response(JSON.stringify({
      items: [{
        id,
        snippet: {
          title: "VIRIFIXO Integration Test Video",
          channelTitle: "VIRIFIXO Test Channel",
          channelId: "UC1234567890123456789012",
          description: "Mock response; no live YouTube data.",
          publishedAt: "2026-12-09T00:00:00Z",
          thumbnails: { high: { url: "https://example.invalid/video.jpg" } }
        },
        statistics: { viewCount: "1234", likeCount: "56", commentCount: "7" },
        contentDetails: { duration: "PT2M3S" }
      }]
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  }

  if (url.pathname.endsWith("/channels")) {
    return new Response(JSON.stringify({
      items: [{
        id: "UC1234567890123456789012",
        snippet: {
          title: "VIRIFIXO Integration Test Channel",
          description: "Mock response; no live YouTube data.",
          publishedAt: "2020-01-02T00:00:00Z",
          thumbnails: { high: { url: "https://example.invalid/channel.jpg" } }
        },
        statistics: { subscriberCount: "789", videoCount: "42", viewCount: "98765" }
      }]
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  }

  return new Response(JSON.stringify({ items: [] }), {
    status: 200,
    headers: { "Content-Type": "application/json" }
  });
};
