"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");

test("limits repeated verification requests per client and returns Retry-After", () => {
  const script = String.raw`
    process.env.YOUTUBE_API_KEY = "isolated-test-key";
    process.env.VERIFY_RATE_LIMIT_MAX = "1";
    const nativeFetch = global.fetch;
    global.fetch = async () => new Response(JSON.stringify({ items: [{
      snippet: { title: "Rate limit test", channelTitle: "Test channel", channelId: "UC123" },
      statistics: { viewCount: "1" },
      contentDetails: { duration: "PT10S" }
    }] }), { status: 200, headers: { "content-type": "application/json" } });
    const app = require("./server");
    const server = app.listen(0, "127.0.0.1", async () => {
      try {
        const origin = "http://127.0.0.1:" + server.address().port;
        const send = url => nativeFetch(origin + "/api/verify", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ type: "video", url })
        });
        const invalid = await send("https://example.com/not-youtube");
        const first = await send("https://youtu.be/dQw4w9WgXcQ");
        const second = await send("https://youtu.be/dQw4w9WgXcQ");
        process.stdout.write(JSON.stringify({
          invalidStatus: invalid.status,
          firstStatus: first.status,
          secondStatus: second.status,
          retryAfter: second.headers.get("retry-after"),
          secondBody: await second.json()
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
  assert.equal(result.invalidStatus, 400);
  assert.equal(result.firstStatus, 200);
  assert.equal(result.secondStatus, 429);
  assert.ok(Number(result.retryAfter) >= 1);
  assert.match(result.secondBody.error, /تجاوز عدد طلبات الفحص/);
});
