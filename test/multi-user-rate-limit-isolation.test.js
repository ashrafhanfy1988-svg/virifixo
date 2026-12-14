"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");

test("keeps verification rate limits isolated between different client IPs", () => {
  const script = String.raw`
    process.env.YOUTUBE_API_KEY = "multi-user-test-key";
    process.env.VERIFY_RATE_LIMIT_MAX = "1";
    const nativeFetch = global.fetch;
    let upstreamCalls = 0;
    global.fetch = async () => {
      upstreamCalls++;
      return new Response(JSON.stringify({ items: [{
        snippet: { title: "Isolation test", channelTitle: "Test channel", channelId: "UC123" },
        statistics: { viewCount: "1" },
        contentDetails: { duration: "PT10S" }
      }] }), { status: 200, headers: { "content-type": "application/json" } });
    };
    const app = require("./server");
    const server = app.listen(0, "127.0.0.1", async () => {
      try {
        const origin = "http://127.0.0.1:" + server.address().port;
        const send = (ip) => nativeFetch(origin + "/api/verify", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-forwarded-for": ip
          },
          body: JSON.stringify({
            type: "video",
            url: "https://youtu.be/dQw4w9WgXcQ"
          })
        });
        const [aFirst, bFirst] = await Promise.all([
          send("198.51.100.10"),
          send("198.51.100.20")
        ]);
        const aSecond = await send("198.51.100.10");
        process.stdout.write(JSON.stringify({
          aFirst: aFirst.status,
          bFirst: bFirst.status,
          aSecond: aSecond.status,
          aRetryAfter: aSecond.headers.get("retry-after"),
          upstreamCalls
        }));
      } catch (error) {
        process.stderr.write(error.stack || String(error));
        process.exitCode = 1;
      } finally {
        server.close();
      }
    });
  `;
  const output = execFileSync(process.execPath, ["-e", script], {
    cwd: process.cwd(),
    encoding: "utf8",
    timeout: 10000
  });
  const result = JSON.parse(output);
  assert.equal(result.aFirst, 200);
  assert.equal(result.bFirst, 200);
  assert.equal(result.aSecond, 429);
  assert.ok(Number(result.aRetryAfter) >= 1);
  assert.equal(result.upstreamCalls, 2);
});
