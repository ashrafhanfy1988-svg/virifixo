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
  if (source.includes("virifixoReceiveSharedText")) return source;
  const packageMatch = source.match(/^package\s+[\w.]+;\s*/m);
  if (!packageMatch) throw new Error("MainActivity Java package declaration was not found");
  const imports = [
    "import android.content.Intent;",
    "import android.os.Handler;",
    "import android.os.Looper;",
    "import org.json.JSONObject;",
    "import android.app.Activity;",
    "import android.net.Uri;",
    "import android.util.Base64;",
    "import android.webkit.JavascriptInterface;",
    "import android.webkit.WebView;",
    "import java.io.OutputStream;"
  ].filter(line => !source.includes(line)).join("\n");
  let output = source.replace(packageMatch[0], packageMatch[0] + imports + "\n");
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

  // Install a narrow, app-local bridge for the Android system document picker.
  // The bridge accepts only a report filename, MIME type and base64 text payload.
  if (!classBody.includes('addJavascriptInterface(new VIRIFIXOReportBridge(), "VIRIFIXOAndroid")')) {
    const install = 'deliverVIRIFIXOSharedText(getIntent(), 0);';
    if (!classBody.includes(install)) throw new Error("MainActivity onCreate share-delivery hook was not found");
    classBody = classBody.replace(install, install + '\n        if (getBridge() != null && getBridge().getWebView() != null) {\n            getBridge().getWebView().addJavascriptInterface(new VIRIFIXOReportBridge(), "VIRIFIXOAndroid");\n        }');
  }

  if (!classBody.includes("private class VIRIFIXOReportBridge")) {
    additions.push(
      "",
      "    private static final int VIRIFIXO_CREATE_REPORT_REQUEST = 7314;",
      "    private byte[] virifixoPendingReportBytes;",
      "",
      "    private class VIRIFIXOReportBridge {",
      "        @JavascriptInterface",
      "        public void saveTextFile(String fileName, String mimeType, String base64Content) {",
      "            try {",
      "                byte[] bytes = Base64.decode(base64Content, Base64.DEFAULT);",
      "                if (bytes.length == 0 || bytes.length > 2 * 1024 * 1024) throw new IllegalArgumentException(\"Invalid report size\");",
      "                String safeName = (fileName == null ? \"VIRIFIXO-report.txt\" : fileName).replaceAll(\"[^A-Za-z0-9._-]\", \"_\");",
      "                if (safeName.isEmpty()) safeName = \"VIRIFIXO-report.txt\";",
      "                if (!safeName.toLowerCase().endsWith(\".txt\")) safeName += \".txt\";",
      "                final String finalName = safeName;",
      "                virifixoPendingReportBytes = bytes;",
      "                runOnUiThread(() -> {",
      "                    Intent picker = new Intent(Intent.ACTION_CREATE_DOCUMENT);",
      "                    picker.addCategory(Intent.CATEGORY_OPENABLE);",
      "                    picker.setType(\"text/plain\");",
      "                    picker.putExtra(Intent.EXTRA_TITLE, finalName);",
      "                    try { startActivityForResult(picker, VIRIFIXO_CREATE_REPORT_REQUEST); }",
      "                    catch (Exception error) { virifixoPendingReportBytes = null; notifyVIRIFIXOReportSave(false, \"Could not open the Android save dialog.\"); }",
      "                });",
      "            } catch (Exception error) {",
      "                notifyVIRIFIXOReportSave(false, \"Could not prepare the report for saving.\");",
      "            }",
      "        }",
      "    }",
      "",
      "    private void notifyVIRIFIXOReportSave(boolean saved, String message) {",
      "        if (getBridge() == null || getBridge().getWebView() == null) return;",
      "        WebView webView = getBridge().getWebView();",
      "        String script = \"window.virifixoReportSaveResult && window.virifixoReportSaveResult(\" + saved + \",\" + JSONObject.quote(message) + \");\";",
      "        webView.post(() -> webView.evaluateJavascript(script, null));",
      "    }",
      "",
      "    @Override",
      "    protected void onActivityResult(int requestCode, int resultCode, Intent data) {",
      "        super.onActivityResult(requestCode, resultCode, data);",
      "        if (requestCode != VIRIFIXO_CREATE_REPORT_REQUEST) return;",
      "        if (resultCode != Activity.RESULT_OK || data == null || data.getData() == null) {",
      "            virifixoPendingReportBytes = null;",
      "            notifyVIRIFIXOReportSave(false, \"Save was cancelled.\");",
      "            return;",
      "        }",
      "        byte[] bytes = virifixoPendingReportBytes;",
      "        virifixoPendingReportBytes = null;",
      "        if (bytes == null) { notifyVIRIFIXOReportSave(false, \"No report data was available to save.\"); return; }",
      "        try (OutputStream stream = getContentResolver().openOutputStream(data.getData())) {",
      "            if (stream == null) throw new IllegalStateException(\"Could not open the selected destination\");",
      "            stream.write(bytes);",
      "            stream.flush();",
      "            notifyVIRIFIXOReportSave(true, \"Report saved successfully.\");",
      "        } catch (Exception error) {",
      "            notifyVIRIFIXOReportSave(false, \"The report could not be written to the selected location.\");",
      "        }",
      "    }"
    );
  }
  if (/\bvoid\s+onCreate\s*\(/.test(classBody)) {
    if (!classBody.includes("deliverVIRIFIXOSharedText(getIntent(), 0)")) {
      const call = "super.onCreate(savedInstanceState);";
      if (!classBody.includes(call)) throw new Error("Existing MainActivity onCreate cannot be safely extended");
      classBody = classBody.replace(call, call + "\n        deliverVIRIFIXOSharedText(getIntent(), 0);");
    }
  } else {
    additions.push(
      "    @Override",
      "    public void onCreate(Bundle savedInstanceState) {",
      "        super.onCreate(savedInstanceState);",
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
    output = output.replace(/versionCode\s+\d+/, "versionCode 3");
  } else if (/versionCode\s*=\s*\d+/.test(output)) {
    output = output.replace(/versionCode\s*=\s*\d+/, "versionCode = 3");
  } else {
    throw new Error("Android versionCode declaration was not found");
  }
  if (/versionName\s+["'][^"']+["']/.test(output)) {
    output = output.replace(/versionName\s+["'][^"']+["']/, 'versionName "1.2.0"');
  } else if (/versionName\s*=\s*["'][^"']+["']/.test(output)) {
    output = output.replace(/versionName\s*=\s*["'][^"']+["']/, 'versionName = "1.2.0"');
  } else {
    throw new Error("Android versionName declaration was not found");
  }
  return output;
}

export function configureAndroidProject(projectRoot) {
  const manifestPath = path.join(projectRoot, "app", "src", "main", "AndroidManifest.xml");
  const gradlePath = path.join(projectRoot, "app", "build.gradle");
  const javaRoot = path.join(projectRoot, "app", "src", "main", "java");
  const manifest = patchManifest(fs.readFileSync(manifestPath, "utf8"));
  fs.writeFileSync(manifestPath, manifest);
  const gradle = patchGradle(fs.readFileSync(gradlePath, "utf8"));
  fs.writeFileSync(gradlePath, gradle);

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
