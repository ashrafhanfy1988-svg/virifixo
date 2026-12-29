import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { patchManifest, patchMainActivity, patchGradle } from "./configure-android-native.mjs";

const manifest = `<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <application android:allowBackup="true" android:usesCleartextTraffic="true">
    <activity android:name=".MainActivity" android:exported="true" android:launchMode="standard">
      <intent-filter><action android:name="android.intent.action.MAIN" /><category android:name="android.intent.category.LAUNCHER" /></intent-filter>
    </activity>
  </application>
</manifest>`;

test("manifest disables backup and cleartext and accepts shared text URLs", () => {
  const output = patchManifest(manifest);
  assert.match(output, /android:allowBackup="false"/);
  assert.match(output, /android:usesCleartextTraffic="false"/);
  assert.match(output, /android:launchMode="singleTask"/);
  assert.match(output, /android.intent.action.SEND/);
  assert.match(output, /android:mimeType="text\/plain"/);
  assert.equal((patchManifest(output).match(/android.intent.action.SEND/g) || []).length, 1);
});

test("MainActivity forwards shared text to the web app on cold and warm launches", () => {
  const source = `package com.virifixo.mobile.safetytest;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {}
`;
  const output = patchMainActivity(source);
  assert.match(output, /import com\.virifixo\.mobile\.safetytest\.VIRIFIXOReportPlugin;/);
  assert.match(output, /registerPlugin\(VIRIFIXOReportPlugin\.class\)/);
  assert.match(output, /onCreate\(Bundle savedInstanceState\)/);
  assert.match(output, /onNewIntent\(Intent intent\)/);
  assert.match(output, /Intent.ACTION_SEND/);
  assert.match(output, /Intent.EXTRA_TEXT/);
  assert.match(output, /JSONObject.quote/);
  assert.match(output, /window.virifixoReceiveSharedText/);
  assert.equal(patchMainActivity(output), output);
});

test("MainActivity patch preserves an existing class body and does not duplicate lifecycle methods", () => {
  const source = `package com.virifixo.mobile.safetytest;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
    }
}
`;
  const output = patchMainActivity(source);
  assert.equal((output.match(/public void onCreate\(/g) || []).length, 1);
  assert.match(output, /registerPlugin\(VIRIFIXOReportPlugin\.class\);\s+super\.onCreate\(savedInstanceState\);/);
  assert.match(output, /deliverVIRIFIXOSharedText\(getIntent\(\), 0\)/);
  assert.match(output, /deliverVIRIFIXOSharedText\(intent, 0\)/);
  assert.equal((output.match(/\{/g) || []).length, (output.match(/\}/g) || []).length);
  assert.equal(patchMainActivity(output), output);
});


test("generated report plugin uses Capacitor 9 activity result and method annotation packages", () => {
  const source = readFileSync(new URL("./configure-android-native.mjs", import.meta.url), "utf8");
  assert.match(source, /import androidx\\.activity\\.result\\.ActivityResult/);
  assert.match(source, /import com\\.getcapacitor\\.PluginMethod/);
  assert.doesNotMatch(source, /import com\\.getcapacitor\\.ActivityResult/);
  assert.doesNotMatch(source, /import com\\.getcapacitor\\.annotation\\.PluginMethod/);
  assert.match(source, /public void shareText\\(PluginCall call\\)/);
  assert.match(source, /Intent\\.createChooser\\(send, title\\)/);
});

test("debug update increments Android version identity without changing package id", () => {
  const output = patchGradle('defaultConfig { versionCode 1; versionName "1.0" }');
  assert.match(output, /versionCode 3/);
  assert.match(output, /versionName "1.2.0"/);
});
