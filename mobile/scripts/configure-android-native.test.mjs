// Regression coverage for native Android PDF pagination and print-job completion.
import test from "node:test";
import assert from "node:assert/strict";
import { patchManifest, patchMainActivity, patchGradle, patchRootGradle } from "./configure-android-native.mjs";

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
  assert.match(output, /onCreate\(Bundle savedInstanceState\)/);
  assert.match(output, /onNewIntent\(Intent intent\)/);
  assert.match(output, /Intent.ACTION_SEND/);
  assert.match(output, /Intent.EXTRA_TEXT/);
  assert.match(output, /JSONObject.quote/);
  assert.match(output, /window.virifixoReceiveSharedText/);
  assert.match(output, /addJavascriptInterface/);
  assert.match(output, /VIRIFIXOAndroid/);
  assert.match(output, /ACTION_CREATE_DOCUMENT/);
  assert.match(output, /createPrintDocumentAdapter/);
  assert.match(output, /PrintManager/);
  assert.match(output, /printManager[.]print/);
  assert.match(output, /isCompleted[(][)]/);
  assert.match(output, /isFailed[(][)]/);
  assert.match(output, /isCancelled[(][)]/);
  assert.match(output, /host\.addView\(virifixoPdfWebView, host\.getChildCount\(\)/);
  assert.match(output, /virifixoPdfWebView\.bringToFront\(\)/);
  assert.match(output, /View\.LAYER_TYPE_SOFTWARE/);
  assert.match(output, /view\.getContentHeight\(\) <= 0/);
  assert.match(output, /removeView\(virifixoPdfWebView\)/);
  assert.doesNotMatch(output, /PdfDocument/);
  assert.match(output, /onActivityResult/);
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
  assert.match(output, /deliverVIRIFIXOSharedText\(getIntent\(\), 0\)/);
  assert.match(output, /deliverVIRIFIXOSharedText\(intent, 0\)/);
  assert.equal((output.match(/\{/g) || []).length, (output.match(/\}/g) || []).length);
  assert.match(output, /addJavascriptInterface/);
  assert.match(output, /private void installVIRIFIXOReportBridge/);
  assert.equal(patchMainActivity(output), output);
});

test("debug update increments Android version identity without changing package id", () => {
  const output = patchGradle("apply plugin: 'com.android.application'\ndefaultConfig { versionCode 1; versionName \"1.0\" }\ndependencies {}");
  assert.match(output, /versionCode 6/);
  assert.match(output, /versionName "1.2.3"/);
});

test("native report action bridge is idempotent and supports share, document save and PDF print", () => {
  const source = `package com.virifixo.mobile.safetytest;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {}
`;
  const once = patchMainActivity(source);
  const twice = patchMainActivity(once);
  assert.equal(twice, once);
  assert.match(once, /JavascriptInterface/);
  assert.match(once, /shareText/);
  assert.match(once, /saveText/);
  assert.match(once, /printReport/);
  assert.match(once, /ACTION_CREATE_DOCUMENT/);
  assert.match(once, /createPrintDocumentAdapter/);
  assert.match(once, /PrintManager/);
  assert.match(once, /printManager[.]print/);
  assert.match(once, /isCompleted[(][)]/);
  assert.match(once, /isFailed[(][)]/);
  assert.match(once, /isCancelled[(][)]/);
  assert.match(once, /host\.addView\(virifixoPdfWebView, host\.getChildCount\(\)/);
  assert.match(once, /virifixoPdfWebView\.bringToFront\(\)/);
  assert.match(once, /View\.LAYER_TYPE_SOFTWARE/);
  assert.match(once, /view\.getContentHeight\(\) <= 0/);
  assert.match(once, /removeView\(virifixoPdfWebView\)/);
  assert.doesNotMatch(once, /PdfDocument/);
  assert.match(once, /Report saved successfully/);
});


test("Chaquopy and ONNX Runtime Android dependencies are added idempotently", () => {
  const source = "apply plugin: 'com.android.application'\nandroid { defaultConfig { applicationId \"com.example.app\" versionCode 1 versionName \"1.0\" } }\ndependencies { implementation \"androidx.core:core:1.0.0\" }";
  const output = patchGradle(source);
  assert.match(output, /apply plugin: 'com.chaquo.python'/);
  assert.match(output, /onnxruntime-android:1\.32\.0/);
  assert.match(output, /abiFilters "arm64-v8a", "x86_64"/);
  assert.match(output, /install\("numpy"\)/);
  assert.doesNotMatch(output, /opencv-python/);
  assert.equal(patchGradle(output), output);
});

test("root Gradle adds Chaquopy plugin classpath once", () => {
  const source = 'buildscript { repositories { mavenCentral() } dependencies { classpath "com.android.tools.build:gradle:9.4.1" } }';
  const output = patchRootGradle(source);
  assert.match(output, /com\.chaquo\.python:gradle:17\.2\.0/);
  assert.equal(patchRootGradle(output), output);
});
