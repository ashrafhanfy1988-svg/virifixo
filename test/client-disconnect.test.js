"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");

test("aborts the upstream YouTube request when the client disconnects", () => {
  const script = String.raw`
    const http = require("node:http");
    process.env.YOUTUBE_API_KEY = "disconnect-test-key";
    const upstreamFetchStarted = (() => {
      let resolve;
      const promise = new Promise(done => { resolve = done; });
      return { promise, resolve };
    })();
    const upstreamAborted = (() => {
      let resolve;
      const promise = new Promise(done => { resolve = done; });
      return { promise, resolve };
    })();
    global.fetch = async (_url, options) => new Promise((_resolve, reject) => {
      const signal = options.signal;
      if (signal.aborted) {
        upstreamAborted.resolve();
        reject(new DOMException("Aborted", "AbortError"));
        return;
      }
      signal.addEventListener("abort", () => {
        upstreamAborted.resolve();
        reject(new DOMException("Aborted", "AbortError"));
      }, { once: true });
      upstreamFetchStarted.resolve();
    });
    const app = require("./server");
    const server = app.listen(0, "127.0.0.1", async () => {
      try {
        const req = http.request({
          host: "127.0.0.1",
          port: server.address().port,
          path: "/api/verify",
          method: "POST",
          headers: { "content-type": "application/json" }
        });
        req.on("error", () => {});
        req.end(JSON.stringify({
          type: "video",
          url: "https://youtu.be/dQw4w9WgXcQ"
        }));
        await upstreamFetchStarted.promise;
        req.destroy();
        await Promise.race([
          upstreamAborted.promise,
          new Promise((_, reject) => setTimeout(() => reject(Error("upstream signal was not aborted")), 2000))
        ]);
        process.stdout.write(JSON.stringify({ upstreamAborted: true }));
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
    timeout: 5000
  });
  assert.deepEqual(JSON.parse(output), { upstreamAborted: true });
});
