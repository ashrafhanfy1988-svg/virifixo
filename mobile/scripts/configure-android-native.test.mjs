import test from "node:test";
import assert from "node:assert/strict";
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
  assert.match(output, /host\.addView\(virifixoPdfWebView, host\.getChildCount\(\)/);
  assert.match(output, /virifixoPdfWebView\.bringToFront\(\)/);
  assert.match(output, /View\.LAYER_TYPE_SOFTWARE/);
  assert.match(output, /view\.getContentHeight\(\) <= 0/);
  assert.match(output, /view\.scrollTo\(0, pageNumber \* pageHeightPx\)/);
  assert.match(output, /removeView\(virifixoPdfWebView\)/);
  assert.match(output, /VIRIFIXO_PDF_SAVE_REQUEST/);
  assert.match(output, /application\/pdf/);
  assert.match(output, /onLayoutFinished/);
  assert.match(output, /onWriteFinished/);
  assert.match(output, /getPageCount\\(\\) <= 0/);
  assert.match(output, /The saved file is empty or is not a valid PDF/);
  assert.match(output, /PDF created and verified/);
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
  const output = patchGradle('defaultConfig { versionCode 1; versionName "1.0" }');
  assert.match(output, /versionCode 4/);
  assert.match(output, /versionName "1.2.1"/);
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
  assert.match(once, /host\.addView\(virifixoPdfWebView, host\.getChildCount\(\)/);
  assert.match(once, /virifixoPdfWebView\.bringToFront\(\)/);
  assert.match(once, /View\.LAYER_TYPE_SOFTWARE/);
  assert.match(once, /view\.getContentHeight\(\) <= 0/);
  assert.match(once, /view\.scrollTo\(0, pageNumber \* pageHeightPx\)/);
  assert.match(once, /removeView\(virifixoPdfWebView\)/);
  assert.match(once, /VIRIFIXO_PDF_SAVE_REQUEST/);
  assert.match(once, /application\/pdf/);
  assert.match(once, /onLayoutFinished/);
  assert.match(once, /onWriteFinished/);
  assert.match(once, /getPageCount\\(\\) <= 0/);
  assert.match(once, /The saved file is empty or is not a valid PDF/);
  assert.match(once, /PDF created and verified/);
  assert.doesNotMatch(once, /PdfDocument/);
  assert.match(once, /Report saved successfully/);
});
