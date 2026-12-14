"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");

test("reports missing YouTube API configuration without exposing secrets or calling upstream", () => {
  const script = String.raw`
    delete process.env.YOUTUBE_API_KEY;
    const app = require("./server");
    const server = app.listen(0, "127.0.0.1", async () => {
      try {
        const origin = "http://127.0.0.1:" + server.address().port;
        const health = await fetch(origin + "/health");
        const healthBody = await health.json();
        const verify = await fetch(origin + "/api/verify", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            type: "video",
            url: "https://youtu.be/dQw4w9WgXcQ"
          })
        });
        const verifyBody = await verify.json();
        process.stdout.write(JSON.stringify({
          healthStatus: health.status,
          healthBody,
          verifyStatus: verify.status,
          verifyBody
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
    timeout: 10000,
    env: { ...process.env, YOUTUBE_API_KEY: "" }
  });
  const result = JSON.parse(output);
  assert.equal(result.healthStatus, 503);
  assert.equal(result.healthBody.ok, false);
  assert.equal(result.healthBody.status, "configuration_required");
  assert.equal(result.verifyStatus, 503);
  assert.equal(result.verifyBody.ok, false);
  assert.match(result.verifyBody.error, /YOUTUBE_API_KEY/);
  assert.equal(JSON.stringify(result).includes("test-key-only"), false);
});
