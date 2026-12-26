"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "mobile/www/index.html"), "utf8");
const plugin = fs.readFileSync(path.join(root, "mobile/android-native/app/src/main/java/com/virifixo/mobile/safetytest/IncomingSharePlugin.java"), "utf8");
const activity = fs.readFileSync(path.join(root, "mobile/android-native/app/src/main/java/com/virifixo/mobile/safetytest/MainActivity.java"), "utf8");
const workflow = fs.readFileSync(path.join(root, ".github/workflows/android-debug.yml"), "utf8");
const script = (html.match(/<script>([\s\S]*?)<\/script>/) || [])[1] || "";

test("Android registers a native incoming-share plugin and video-only share receiver", () => {
  assert.match(activity, /registerPlugin\(IncomingSharePlugin\.class\)/);
  assert.match(plugin, /@CapacitorPlugin\(name = "IncomingShare"\)/);
  assert.match(plugin, /Intent\.ACTION_SEND/);
  assert.match(plugin, /mimeType\.toLowerCase\(\)\.startsWith\("video\/"\)/);
  assert.match(plugin, /Intent\.EXTRA_STREAM/);
  assert.match(plugin, /MAX_SHARED_BYTES = 256L \* 1024L \* 1024L/);
  assert.match(plugin, /deleteSharedFile/);
  assert.match(workflow, /android\.intent\.action\.SEND/);
  assert.match(workflow, /android:mimeType="video\/\*"/);
});

test("shared videos are read from app-private temporary storage and cleaned up", () => {
  assert.match(plugin, /getContentResolver\(\)\.openInputStream\(source\)/);
  assert.match(plugin, /virifixo-shared/);
  assert.match(plugin, /getCanonicalFile/);
  assert.match(script, /window\.Capacitor\.convertFileSrc\(tempPath\)/);
  assert.match(script, /fetch\(localUrl\)/);
  assert.match(script, /deleteSharedFile\(\{path:tempPath\}\)/);
});

test("incoming video share starts local analysis and automatically opens the report", () => {
  assert.match(script, /initializeIncomingVideoShare\(\)/);
  assert.match(script, /processIncomingVideoShare\(payload,sharePlugin\)/);
  assert.match(script, /autoReportAfterMediaAnalysis=true/);
  assert.match(script, /if\(autoReportAfterMediaAnalysis\)\{autoReportAfterMediaAnalysis=false;go\("report"\);\}/);
  assert.match(script, /Content analysis: NOT PERFORMED/);
  assert.match(script, /Malware scan: NOT PERFORMED/);
});

test("native share receiver is generated only in the Android build and does not change YouTube integration", () => {
  assert.match(workflow, /Copy native incoming-share bridge/);
  assert.match(workflow, /Apply conservative Android manifest privacy defaults/);
  assert.match(plugin, /android\.content\.Intent/);
  assert.doesNotMatch(plugin, /HttpURLConnection|OkHttpClient|WebView\.loadUrl/);
});
