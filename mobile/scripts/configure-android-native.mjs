// PDF export delegates pagination and PDF creation to Android's native print service; success follows job completion.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export function patchManifest(source) {
  const appMatch = source.match(/<application\b[^>]*>/);
  if (!appMatch) throw new Error("Android application element was not found");
  let appTag = appMatch[0];
  const setAttribute = (name, value) => {
    const pattern = new RegExp("\\b" + name + '="[^"]*"');
    appTag = pattern.test(appTag)
      ? appTag.replace(pattern, name + '="' + value + '"')
      : appTag.slice(0, -1) + " " + name + '="' + value + '">';
  };
  setAttribute("android:allowBackup", "false");
  setAttribute("android:usesCleartextTraffic", "false");
  let output = source.replace(appMatch[0], appTag);

  const activityPattern = /<activity\b(?=[^>]*android:name="[^"]*MainActivity")[^>]*>[\s\S]*?<\/activity>/;
  const activityMatch = output.match(activityPattern);
  if (!activityMatch) throw new Error("MainActivity manifest declaration was not found");
  let activity = activityMatch[0];
  const openEnd = activity.indexOf(">");
  let openTag = activity.slice(0, openEnd + 1);
  if (/android:launchMode="[^"]*"/.test(openTag)) {
    openTag = openTag.replace(/android:launchMode="[^"]*"/, 'android:launchMode="singleTask"');
  } else {
    openTag = openTag.slice(0, -1) + ' android:launchMode="singleTask">';
  }
  if (!/android:exported="true"/.test(openTag)) {
    if (/android:exported="[^"]*"/.test(openTag)) openTag = openTag.replace(/android:exported="[^"]*"/, 'android:exported="true"');
    else openTag = openTag.slice(0, -1) + ' android:exported="true">';
  }
  activity = openTag + activity.slice(openEnd + 1);
  if (!activity.includes("android.intent.action.SEND")) {
    const filter = [
      "            <intent-filter>",
      '                <action android:name="android.intent.action.SEND" />',
      '                <category android:name="android.intent.category.DEFAULT" />',
      '                <data android:mimeType="text/plain" />',
      "            </intent-filter>"
    ].join("\n");
    activity = activity.replace("</activity>", filter + "\n        </activity>");
  }
  output = output.replace(activityMatch[0], activity);
  return output;
}

export function patchMainActivity(source) {
  
  const packageMatch = source.match(/^package\s+[\w.]+;\s*/m);
  if (!packageMatch) throw new Error("MainActivity Java package declaration was not found");
  const imports = [
    "import android.content.Intent;",
    "import android.os.Handler;",
    "import android.os.Looper;",
    "import org.json.JSONObject;",
    "import android.net.Uri;",
    "import android.content.Context;",
    "import android.print.PrintAttributes;",
    "import android.print.PrintDocumentAdapter;",
    "import android.print.PrintJob;",
    "import android.print.PrintManager;",
    "import android.view.View;",
    "import android.webkit.JavascriptInterface;",
    "import android.webkit.WebView;",
    "import android.webkit.WebViewClient;",
    "import java.io.OutputStream;",
    "import java.nio.charset.StandardCharsets;"
  ].filter(line => !source.includes(line)).join("\n");
  let output = imports ? source.replace(packageMatch[0], packageMatch[0] + imports + "\n") : source;
  if (!output.includes("import android.os.Bundle;")) {
    output = output.replace("import android.os.Handler;", "import android.os.Bundle;\nimport android.os.Handler;");
  }

  const classStart = output.indexOf("public class MainActivity extends BridgeActivity");
  const openBrace = output.indexOf("{", classStart);
  const classClose = output.lastIndexOf("}");
  if (classStart < 0 || openBrace < 0 || classClose <= openBrace) {
    throw new Error("Capacitor MainActivity class body was not found");
  }

  let classBody = output.slice(openBrace + 1, classClose);
  const additions = [];
  if (/\bvoid\s+onCreate\s*\(/.test(classBody)) {
    const call = "super.onCreate(savedInstanceState);";
    if (!classBody.includes(call)) throw new Error("Existing MainActivity onCreate cannot be safely extended");
    const lifecycleCalls = [];
    if (!classBody.includes("installVIRIFIXOReportBridge();")) lifecycleCalls.push("installVIRIFIXOReportBridge();");
    if (!classBody.includes("deliverVIRIFIXOSharedText(getIntent(), 0)")) lifecycleCalls.push("deliverVIRIFIXOSharedText(getIntent(), 0);");
    if (lifecycleCalls.length) classBody = classBody.replace(call, call + "\n        " + lifecycleCalls.join("\n        "));
  } else {
    additions.push(
      "    @Override",
      "    public void onCreate(Bundle savedInstanceState) {",
      "        super.onCreate(savedInstanceState);",
      "        installVIRIFIXOReportBridge();",
      "        deliverVIRIFIXOSharedText(getIntent(), 0);",
      "    }"
    );
  }

  if (/\bvoid\s+onNewIntent\s*\(/.test(classBody)) {
    if (!classBody.includes("deliverVIRIFIXOSharedText(intent, 0)")) {
      const call = "super.onNewIntent(intent);";
      if (!classBody.includes(call)) throw new Error("Existing MainActivity onNewIntent cannot be safely extended");
      classBody = classBody.replace(call, call + "\n        setIntent(intent);\n        deliverVIRIFIXOSharedText(intent, 0);");
    }
  } else {
    additions.push(
      "",
      "    @Override",
      "    protected void onNewIntent(Intent intent) {",
      "        super.onNewIntent(intent);",
      "        setIntent(intent);",
      "        deliverVIRIFIXOSharedText(intent, 0);",
      "    }"
    );
  }

  if (!classBody.includes("private void installVIRIFIXOReportBridge()")) {
    additions.push(
      "",
      "    private String virifixoPendingReportText;",
      "    private static final int VIRIFIXO_REPORT_SAVE_REQUEST = 7841;",
      "    private WebView virifixoPdfWebView;",
      "    private PrintDocumentAdapter virifixoPdfAdapter;",
      "    private PrintJob virifixoPdfPrintJob;",
      "    private Handler virifixoPdfPrintHandler;",
      "    private String virifixoPendingPdfTitle;",
      "    private boolean virifixoPdfPickerOpened;",
      "",
      "    private void installVIRIFIXOReportBridge() {",
      "        if (getBridge() == null || getBridge().getWebView() == null) return;",
      "        getBridge().getWebView().addJavascriptInterface(new Object() {",
      "            @JavascriptInterface",
      "            public void shareText(String title, String text) {",
      "                runOnUiThread(() -> {",
      "                    Intent send = new Intent(Intent.ACTION_SEND);",
      "                    send.setType(\"text/plain\");",
      "                    send.putExtra(Intent.EXTRA_TITLE, title == null ? \"VIRIFIXO Report\" : title);",
      "                    send.putExtra(Intent.EXTRA_TEXT, text == null ? \"\" : text);",
      "                    startActivity(Intent.createChooser(send, title == null ? \"Share VIRIFIXO report\" : title));",
      "                });",
      "            }",
      "            @JavascriptInterface",
      "            public void saveText(String title, String fileName, String text) {",
      "                runOnUiThread(() -> {",
      "                    virifixoPendingReportText = text == null ? \"\" : text;",
      "                    Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT);",
      "                    create.addCategory(Intent.CATEGORY_OPENABLE);",
      "                    create.setType(\"text/plain\");",
      "                    create.putExtra(Intent.EXTRA_TITLE, fileName == null ? \"VIRIFIXO-report.txt\" : fileName);",
      "                    startActivityForResult(create, VIRIFIXO_REPORT_SAVE_REQUEST);",
      "                });",
      "            }",
      "            @JavascriptInterface",
      "            public void printReport(String title, String html) {",
      "                runOnUiThread(() -> openVIRIFIXOPdfSave(title, html));",
      "            }",
      "        }, \"VIRIFIXOAndroid\");",
      "    }",
      "",
      "    private void openVIRIFIXOPdfSave(String title, String html) {",
      "        if (virifixoPdfWebView != null) { try { virifixoPdfWebView.destroy(); } catch (Exception ignored) {} }",
      "        virifixoPdfPickerOpened = false;",
      "        virifixoPendingPdfTitle = (title == null || title.trim().isEmpty()) ? \"VIRIFIXO-Report\" : title;",
      "        virifixoPdfWebView = new WebView(this);",
      "        virifixoPdfWebView.setBackgroundColor(android.graphics.Color.WHITE);",
      "        virifixoPdfWebView.setLayerType(View.LAYER_TYPE_SOFTWARE, null);",
      "        android.view.ViewGroup host = (android.view.ViewGroup) findViewById(android.R.id.content);",
      "        int pdfWidthPx = Math.max(1, Math.round(595 * getResources().getDisplayMetrics().density));",
      "        host.addView(virifixoPdfWebView, host.getChildCount(), new android.view.ViewGroup.LayoutParams(pdfWidthPx, android.view.ViewGroup.LayoutParams.MATCH_PARENT));",
      "        virifixoPdfWebView.setVisibility(View.VISIBLE);",
      "        virifixoPdfWebView.bringToFront();",
      "        virifixoPdfWebView.setWebViewClient(new WebViewClient() {",
      "            @Override",
      "            public void onPageFinished(WebView view, String url) {",
      "                if (virifixoPdfPickerOpened || view != virifixoPdfWebView) return;",
      "                view.postDelayed(() -> {",
      "                    if (virifixoPdfPickerOpened || view != virifixoPdfWebView) return;",
      "                    if (view.getContentHeight() <= 0) {",
      "                        notifyVIRIFIXOReportResult(\"pdf\", false, \"The report page did not finish rendering. Please try again.\");",
      "                        cleanupVIRIFIXOPdf();",
      "                        return;",
      "                    }",
      "                    virifixoPdfPickerOpened = true;",
      "                    startVIRIFIXONativePrint(view);",
      "                }, 350);",
      "            }",
      "        });",
      "        virifixoPdfWebView.loadDataWithBaseURL(null, html == null ? \"\" : html, \"text/html\", \"UTF-8\", null);",
      "    }",
      "",
      "    private void startVIRIFIXONativePrint(WebView view) {",
      "        try {",
      "            PrintManager printManager = (PrintManager) getSystemService(Context.PRINT_SERVICE);",
      "            if (printManager == null) throw new IllegalStateException(\"Android print service is unavailable.\");",
      "            PrintAttributes attributes = new PrintAttributes.Builder()",
      "                .setMediaSize(PrintAttributes.MediaSize.ISO_A4)",
      "                .setResolution(new PrintAttributes.Resolution(\"virifixo\", \"VIRIFIXO\", 300, 300))",
      "                .setMinMargins(PrintAttributes.Margins.NO_MARGINS)",
      "                .build();",
      "            virifixoPdfAdapter = view.createPrintDocumentAdapter(virifixoPendingPdfTitle);",
      "            virifixoPdfPrintJob = printManager.print(virifixoPendingPdfTitle, virifixoPdfAdapter, attributes);",
      "            if (virifixoPdfPrintJob == null) throw new IllegalStateException(\"Android did not create a print job.\");",
      "            virifixoPdfPrintHandler = new Handler(Looper.getMainLooper());",
      "            virifixoPdfPrintHandler.postDelayed(new Runnable() {",
      "                @Override",
      "                public void run() {",
      "                    if (virifixoPdfPrintJob == null) return;",
      "                    if (virifixoPdfPrintJob.isCompleted()) {",
      "                        notifyVIRIFIXOReportResult(\"pdf\", true, \"Android completed the PDF print job. Check the destination selected in the system print screen.\");",
      "                        cleanupVIRIFIXOPdf();",
      "                    } else if (virifixoPdfPrintJob.isFailed()) {",
      "                        notifyVIRIFIXOReportResult(\"pdf\", false, \"PDF creation failed in the Android print service. Please try again.\");",
      "                        cleanupVIRIFIXOPdf();",
      "                    } else if (virifixoPdfPrintJob.isCancelled()) {",
      "                        notifyVIRIFIXOReportResult(\"pdf\", false, \"PDF creation was cancelled; no success was reported.\");",
      "                        cleanupVIRIFIXOPdf();",
      "                    } else {",
      "                        virifixoPdfPrintHandler.postDelayed(this, 500);",
      "                    }",
      "                }",
      "            }, 500);",
      "        } catch (Exception error) {",
      "            notifyVIRIFIXOReportResult(\"pdf\", false, \"PDF creation failed: \" + error.getMessage());",
      "            cleanupVIRIFIXOPdf();",
      "        }",
      "    }",
      "",
      "    private void cleanupVIRIFIXOPdf() {",
      "        virifixoPdfPickerOpened = false;",
      "        if (virifixoPdfPrintHandler != null) { virifixoPdfPrintHandler.removeCallbacksAndMessages(null); virifixoPdfPrintHandler = null; }",
      "        virifixoPdfPrintJob = null;",
      "        if (virifixoPdfAdapter != null) { try { virifixoPdfAdapter.onFinish(); } catch (Exception ignored) {} virifixoPdfAdapter = null; }",
      "        if (virifixoPdfWebView != null) {",
      "            try {",
      "                android.view.ViewParent parent = virifixoPdfWebView.getParent();",
      "                if (parent instanceof android.view.ViewGroup) ((android.view.ViewGroup) parent).removeView(virifixoPdfWebView);",
      "                virifixoPdfWebView.destroy();",
      "            } catch (Exception ignored) {}",
      "            virifixoPdfWebView = null;",
      "        }",
      "    }",
      "",
      "    private void notifyVIRIFIXOReportResult(String action, boolean success, String message) {",
      "        if (getBridge() == null || getBridge().getWebView() == null) return;",
      "        String script = \"window.virifixoNativeReportResult && window.virifixoNativeReportResult(\" + JSONObject.quote(action) + \",\" + success + \",\" + JSONObject.quote(message) + \");\";",
      "        getBridge().getWebView().post(() -> getBridge().getWebView().evaluateJavascript(script, null));",
      "    }",
      "",
      "    @Override",
      "    protected void onActivityResult(int requestCode, int resultCode, Intent data) {",
      "        super.onActivityResult(requestCode, resultCode, data);",
      "        if (requestCode != VIRIFIXO_REPORT_SAVE_REQUEST) return;",
      "        if (resultCode == RESULT_OK && data != null && data.getData() != null) {",
      "            Uri target = data.getData();",
      "            try (OutputStream stream = getContentResolver().openOutputStream(target)) {",
      "                if (stream == null) throw new IllegalStateException(\"Could not open the selected document.\");",
      "                stream.write((virifixoPendingReportText == null ? \"\" : virifixoPendingReportText).getBytes(StandardCharsets.UTF_8));",
      "                notifyVIRIFIXOReportResult(\"save\", true, \"Report saved successfully to the selected location.\");",
      "            } catch (Exception error) {",
      "                notifyVIRIFIXOReportResult(\"save\", false, \"Could not save report: \" + error.getMessage());",
      "            }",
      "        } else {",
      "            notifyVIRIFIXOReportResult(\"save\", false, \"Save was cancelled; no file was created.\");",
      "        }",
      "        virifixoPendingReportText = null;",
      "    }"
    );
  }

  if (!classBody.includes("private void deliverVIRIFIXOSharedText")) {
    additions.push(
      "",
      "    private void deliverVIRIFIXOSharedText(Intent intent, int attempt) {",
      "        if (intent == null || !Intent.ACTION_SEND.equals(intent.getAction())) return;",
      "        CharSequence sharedValue = intent.getCharSequenceExtra(Intent.EXTRA_TEXT);",
      "        String sharedText = sharedValue == null ? null : sharedValue.toString();",
      "        if (sharedText == null || sharedText.trim().isEmpty()) return;",
      "        final String quotedText = JSONObject.quote(sharedText);",
      "        final Handler handler = new Handler(Looper.getMainLooper());",
      "        Runnable delivery = new Runnable() {",
      "            private int retries = attempt;",
      "            @Override",
      "            public void run() {",
      "                if (getBridge() == null || getBridge().getWebView() == null) {",
      "                    if (retries++ < 60) handler.postDelayed(this, 250);",
      "                    return;",
      "                }",
      "                Runnable retryTask = this;",
      "                getBridge().getWebView().evaluateJavascript(",
      "                    \"(function(){if(typeof window.virifixoReceiveSharedText==='function'){window.virifixoReceiveSharedText(\" + quotedText + \");return 'delivered';}return 'pending';})()\",",
      "                    value -> {",
      "                        if ((value == null || value.contains(\"pending\")) && retries++ < 60) {",
      "                            handler.postDelayed(retryTask, 250);",
      "                        }",
      "                    }",
      "                );",
      "            }",
      "        };",
      "        handler.postDelayed(delivery, 300);",
      "    }"
    );
  }

  const updatedBody = classBody + (additions.length ? "\n" + additions.join("\n") + "\n" : "");
  output = output.slice(0, openBrace + 1) + updatedBody + output.slice(classClose);
  return output;
}
export function patchGradle(source) {
  let output = source;
  if (/versionCode\s+\d+/.test(output)) {
    output = output.replace(/versionCode\s+\d+/, "versionCode 6");
  } else if (/versionCode\s*=\s*\d+/.test(output)) {
    output = output.replace(/versionCode\s*=\s*\d+/, "versionCode = 6");
  } else {
    throw new Error("Android versionCode declaration was not found");
  }
  if (/versionName\s+["'][^"']+["']/.test(output)) {
    output = output.replace(/versionName\s+["'][^"']+["']/, 'versionName "1.2.3"');
  } else if (/versionName\s*=\s*["'][^"']+["']/.test(output)) {
    output = output.replace(/versionName\s*=\s*["'][^"']+["']/, 'versionName = "1.2.3"');
  } else {
    throw new Error("Android versionName declaration was not found");
  }
  if (!output.includes("apply plugin: 'com.chaquo.python'")) {
    const anchor = "apply plugin: 'com.android.application'";
    if (!output.includes(anchor)) throw new Error("Android application plugin declaration was not found");
    output = output.replace(anchor, anchor + "\napply plugin: 'com.chaquo.python'");
  }
  if (!output.includes("com.microsoft.onnxruntime:onnxruntime-android:1.32.0")) {
    output = output.replace(/dependencies\s*\{/, match => match + "\n    implementation 'com.microsoft.onnxruntime:onnxruntime-android:1.32.0'");
  }
  if (!output.includes('abiFilters "arm64-v8a", "x86_64"')) {
    output = output.replace(/defaultConfig\s*\{/, match => match + '\n        ndk { abiFilters "arm64-v8a", "x86_64" }');
  }
  if (!output.includes("chaquopy {")) {
    output += "\n\nchaquopy {\n    defaultConfig {\n        version = \"3.13\"\n        pip {\n            install(\"numpy\")\n            install(\"Pillow\")\n            install(\"opencv-python\")\n        }\n    }\n}\n";
  }
  return output;
}

export function patchRootGradle(source) {
  let output = source;
  if (!output.includes("com.chaquo.python:gradle:17.2.0")) {
    const anchor = /dependencies\s*\{/;
    if (!anchor.test(output)) throw new Error("Root Gradle dependencies block was not found");
    output = output.replace(anchor, match => match + '\n        classpath "com.chaquo.python:gradle:17.2.0"');
  }
  return output;
}

export function configureAndroidProject(projectRoot) {
  const manifestPath = path.join(projectRoot, "app", "src", "main", "AndroidManifest.xml");
  const gradlePath = path.join(projectRoot, "app", "build.gradle");
  const rootGradlePath = path.join(projectRoot, "build.gradle");
  const javaRoot = path.join(projectRoot, "app", "src", "main", "java");
  const manifest = patchManifest(fs.readFileSync(manifestPath, "utf8"));
  fs.writeFileSync(manifestPath, manifest);
  const gradle = patchGradle(fs.readFileSync(gradlePath, "utf8"));
  fs.writeFileSync(gradlePath, gradle);
  if (fs.existsSync(rootGradlePath)) {
    const rootGradle = patchRootGradle(fs.readFileSync(rootGradlePath, "utf8"));
    fs.writeFileSync(rootGradlePath, rootGradle);
  }

  const pythonSource = path.resolve(projectRoot, "..", "python");
  if (fs.existsSync(path.join(pythonSource, "raiw_android_bridge.py"))) {
    const pythonTarget = path.join(projectRoot, "app", "src", "main", "python");
    fs.mkdirSync(pythonTarget, { recursive: true });
    fs.cpSync(pythonSource, pythonTarget, { recursive: true });
    const testPath = path.join(projectRoot, "app", "src", "androidTest", "java", "com", "virifixo", "mobile", "safetytest", "RaiwRuntimeSmokeTest.java");
    fs.mkdirSync(path.dirname(testPath), { recursive: true });
    const testSource = [
      "package com.virifixo.mobile.safetytest;",
      "import androidx.test.ext.junit.runners.AndroidJUnit4;",
      "import androidx.test.platform.app.InstrumentationRegistry;",
      "import com.chaquo.python.Python;",
      "import com.chaquo.python.android.AndroidPlatform;",
      "import org.junit.Test;",
      "import org.junit.runner.RunWith;",
      "import static org.junit.Assert.assertTrue;",
      "@RunWith(AndroidJUnit4.class)",
      "public class RaiwRuntimeSmokeTest {",
      "    @Test public void pythonAndOnnxRuntimeLoadOnDevice() {",
      "        android.content.Context context = InstrumentationRegistry.getInstrumentation().getTargetContext();",
      "        if (!Python.isStarted()) Python.start(new AndroidPlatform(context));",
      "        String result = Python.getInstance().getModule(\"raiw_android_bridge\").callAttr(\"runtime_probe\").toString();",
      "        assertTrue(result, result.contains(\"ok\"));",
      "    }",
      "}"
    ].join("\n");
    fs.writeFileSync(testPath, testSource);
  }

  const configPath = path.resolve(projectRoot, "..", "capacitor.config.json");
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));
  const packagePath = config.appId.split(".").join(path.sep);
  const activityPath = path.join(javaRoot, packagePath, "MainActivity.java");
  const activity = patchMainActivity(fs.readFileSync(activityPath, "utf8"));
  fs.writeFileSync(activityPath, activity);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "android");
  configureAndroidProject(root);
  process.stdout.write("Android share-intent, privacy manifest and version identity configured.\n");
}
