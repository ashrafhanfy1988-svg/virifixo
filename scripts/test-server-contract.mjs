import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import net from "node:net";

const reserve = net.createServer();
await new Promise((resolve, reject) => {
  reserve.once("error", reject);
  reserve.listen(0, "127.0.0.1", resolve);
});
const { port } = reserve.address();
await new Promise((resolve, reject) => reserve.close(error => error ? reject(error) : resolve()));

const child = spawn(process.execPath, ["server.js"], {
  env: { ...process.env, PORT: String(port), YOUTUBE_API_KEY: "" },
  stdio: ["ignore", "pipe", "pipe"]
});
let logs = "";
child.stdout.on("data", chunk => { logs += chunk.toString(); });
child.stderr.on("data", chunk => { logs += chunk.toString(); });
const base = `http://127.0.0.1:${port}`;

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (child.exitCode !== null) throw new Error(`Server exited early: ${logs}`);
    try {
      await fetch(base + "/");
      return;
    } catch {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
  throw new Error(`Server did not start: ${logs}`);
}

async function post(payload) {
  return fetch(base + "/api/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://localhost" },
    body: JSON.stringify(payload)
  });
}

try {
  await waitForServer();

  const allowed = await fetch(base + "/api/verify", {
    method: "OPTIONS",
    headers: {
      Origin: "https://localhost",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type"
    }
  });
  assert.equal(allowed.status, 204, "Capacitor HTTPS origin must pass preflight");
  assert.equal(allowed.headers.get("access-control-allow-origin"), "https://localhost");
  assert.match(allowed.headers.get("access-control-allow-methods") || "", /POST/);
  assert.match(allowed.headers.get("access-control-allow-headers") || "", /Content-Type/i);
  assert.equal(allowed.headers.get("vary"), "Origin", "Allowed CORS responses must vary by Origin");
  assert.equal(allowed.headers.get("access-control-allow-credentials"), null, "The API must not enable credentialed cross-origin requests");

  const blockedHttp = await fetch(base + "/api/verify", {
    method: "OPTIONS",
    headers: {
      Origin: "http://localhost",
      "Access-Control-Request-Method": "POST"
    }
  });
  assert.equal(blockedHttp.status, 403, "Plain HTTP localhost must remain blocked");
  assert.equal(blockedHttp.headers.get("access-control-allow-origin"), null);

  const blocked = await fetch(base + "/api/verify", {
    method: "OPTIONS",
    headers: { Origin: "https://attacker.example" }
  });
  assert.equal(blocked.status, 403, "Unapproved origins must be rejected");
  assert.equal(blocked.headers.get("access-control-allow-origin"), null);

  const malformedJson = await fetch(base + "/api/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://localhost" },
    body: "{not-json"
  });
  assert.equal(malformedJson.status, 400, "Malformed JSON must return a client error");

  const oversized = await fetch(base + "/api/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://localhost" },
    body: JSON.stringify({ type: "video", url: "x".repeat(11000) })
  });
  assert.equal(oversized.status, 413, "Bodies above the 10KB limit must return 413");
  assert.equal((await oversized.json()).ok, false);

  const rootResponse = await fetch(base + "/");
  assert.equal(rootResponse.status, 200);
  assert.equal(rootResponse.headers.get("x-powered-by"), null, "Express signature must be disabled");
  assert.equal(rootResponse.headers.get("cache-control"), "no-store", "API responses must not be cached");
  assert.equal(rootResponse.headers.get("x-content-type-options"), "nosniff");
  assert.equal(rootResponse.headers.get("x-frame-options"), "DENY");
  assert.equal(rootResponse.headers.get("referrer-policy"), "strict-origin-when-cross-origin");

  const healthResponse = await fetch(base + "/health");
  assert.equal(healthResponse.status, 503, "Health must report missing API configuration without a server key");
  const healthBody = await healthResponse.json();
  assert.equal(healthBody.ok, false);
  assert.equal(healthBody.status, "configuration_required");
  assert.doesNotMatch(JSON.stringify(healthBody), /AIza[0-9A-Za-z_-]{20,}/);

  const oversizedUrl = await post({ type: "video", url: "https://www.youtube.com/watch?v=" + "x".repeat(2050) });
  assert.equal(oversizedUrl.status, 400, "URLs above the parser's 2048-character limit must be rejected");

  const lookalikeHost = await post({ type: "video", url: "https://youtube.com.attacker.example/watch?v=abcdefghijk" });
  assert.equal(lookalikeHost.status, 400, "Lookalike YouTube domains must be rejected");

  const insecureYoutube = await post({ type: "video", url: "http://www.youtube.com/watch?v=abcdefghijk" });
  assert.equal(insecureYoutube.status, 400, "Insecure HTTP YouTube URLs must be rejected");

  const credentialedYoutube = await post({ type: "video", url: "https://user:pass@www.youtube.com/watch?v=abcdefghijk" });
  assert.equal(credentialedYoutube.status, 400, "URLs containing credentials must be rejected");

  const unsupportedChannelPath = await post({ type: "channel", url: "https://www.youtube.com/c/example" });
  assert.equal(unsupportedChannelPath.status, 400, "Unsupported channel URL forms must be rejected");

  const blockedActualPost = await fetch(base + "/api/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://attacker.example" },
    body: JSON.stringify({ type: "video", url: "https://www.youtube.com/watch?v=abcdefghijk" })
  });
  assert.equal(blockedActualPost.headers.get("access-control-allow-origin"), null, "Unapproved origins must never receive CORS permission on actual responses");

  const badType = await post({ type: "playlist", url: "https://www.youtube.com/" });
  assert.equal(badType.status, 400);
  assert.equal((await badType.json()).ok, false);

  const badHost = await post({ type: "video", url: "https://attacker.example/watch?v=abcdefghijk" });
  assert.equal(badHost.status, 400, "Non-YouTube URLs must be rejected before API access");

  const badId = await post({ type: "video", url: "https://www.youtube.com/watch?v=short" });
  assert.equal(badId.status, 400, "Malformed video IDs must be rejected");

  const badChannel = await post({ type: "channel", url: "https://www.youtube.com/@ab" });
  assert.equal(badChannel.status, 400, "Malformed channel handles must be rejected");

  const shortLinkAsChannel = await post({ type: "channel", url: "https://youtu.be/abcdefghijk" });
  assert.equal(shortLinkAsChannel.status, 400, "Video short links must not be accepted as channel URLs");

  const validChannelButUnconfigured = await post({ type: "channel", url: "https://www.youtube.com/@virifixo_test" });
  assert.equal(validChannelButUnconfigured.status, 503, "Valid channel requests must reach the server configuration check");
  const missingChannelKeyBody = await validChannelButUnconfigured.json();
  assert.equal(missingChannelKeyBody.ok, false);
  assert.doesNotMatch(JSON.stringify(missingChannelKeyBody), /AIza[0-9A-Za-z_-]{20,}/);

  const validButUnconfigured = await post({ type: "video", url: "https://www.youtube.com/watch?v=abcdefghijk" });
  assert.equal(validButUnconfigured.status, 503, "Valid video requests must report missing server configuration clearly");
  const missingKeyBody = await validButUnconfigured.json();
  assert.equal(missingKeyBody.ok, false);
  assert.doesNotMatch(JSON.stringify(missingKeyBody), /AIza[0-9A-Za-z_-]{20,}/);

  console.log("VIRIFIXO server contract: HTTPS-only CORS headers, security headers, health/configuration behavior, malformed/oversized JSON and URLs, video/channel validation, and secret-exposure assertions passed.");
} finally {
  child.kill("SIGTERM");
  await new Promise(resolve => {
    if (child.exitCode !== null) return resolve();
    child.once("exit", resolve);
    setTimeout(() => { child.kill("SIGKILL"); resolve(); }, 2000).unref();
  });
}
