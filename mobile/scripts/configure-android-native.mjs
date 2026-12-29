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
  let output = source;
  const imports = [
    "import android.content.Intent;",
    "import android.os.Handler;",
    "import android.os.Looper;",
    "import org.json.JSONObject;",
    "import " + packageMatch[0].match(/^package\s+([\w.]+)/m)[1] + ".VIRIFIXOReportPlugin;"
  ];
  for (const line of imports) {
    if (!output.includes(line)) output = output.replace(packageMatch[0], packageMatch[0] + line + "\n");
  }
  if (!output.includes("import android.os.Bundle;")) {
    output = output.replace("import android.os.Handler;", "import android.os.Bundle;\nimport android.os.Handler;");
  }
  const classStart = output.indexOf("public class MainActivity extends BridgeActivity");
  const openBrace = output.indexOf("{", classStart);
  const classClose = output.lastIndexOf("}");
  if (classStart < 0 || openBrace < 0 || classClose <= openBrace) throw new Error("Capacitor MainActivity class body was not found");
  let classBody = output.slice(openBrace + 1, classClose);
  const additions = [];
  if (/\bvoid\s+onCreate\s*\(/.test(classBody)) {
    const call = "super.onCreate(savedInstanceState);";
    if (!classBody.includes(call)) throw new Error("Existing MainActivity onCreate cannot be safely extended");
    if (!classBody.includes("registerPlugin(VIRIFIXOReportPlugin.class)")) {
      classBody = classBody.replace(call, "registerPlugin(VIRIFIXOReportPlugin.class);\n        " + call);
    }
    if (!classBody.includes("deliverVIRIFIXOSharedText(getIntent(), 0)")) {
      classBody = classBody.replace(call, call + "\n        deliverVIRIFIXOSharedText(getIntent(), 0);");
    }
  } else {
    additions.push(
      "    @Override",
      "    public void onCreate(Bundle savedInstanceState) {",
      "        registerPlugin(VIRIFIXOReportPlugin.class);",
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
    additions.push("", "    @Override", "    protected void onNewIntent(Intent intent) {", "        super.onNewIntent(intent);", "        setIntent(intent);", "        deliverVIRIFIXOSharedText(intent, 0);", "    }");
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
      "            @Override public void run() {",
      "                if (getBridge() == null || getBridge().getWebView() == null) { if (retries++ < 60) handler.postDelayed(this, 250); return; }",
      "                Runnable retryTask = this;",
      "                getBridge().getWebView().evaluateJavascript(\"(function(){if(typeof window.virifixoReceiveSharedText===\u0027function\u0027){window.virifixoReceiveSharedText(\" + quotedText + \");return \\"delivered\\";}return \\"pending\\";})()\", value -> { if ((value == null || value.contains(\"pending\")) && retries++ < 60) handler.postDelayed(retryTask, 250); });",
      "            }",
      "        };",
      "        handler.postDelayed(delivery, 300);",
      "    }"
    );
  }
  output = output.slice(0, openBrace + 1) + classBody + (additions.length ? "\n" + additions.join("\n") + "\n" : "") + output.slice(classClose);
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

  const pluginPath = path.join(javaRoot, packagePath, "VIRIFIXOReportPlugin.java");
  const pluginSource = "package com.virifixo.mobile.safetytest;\n\nimport android.app.Activity;\nimport android.content.Intent;\nimport android.net.Uri;\nimport com.getcapacitor.ActivityResult;\nimport com.getcapacitor.JSObject;\nimport com.getcapacitor.Plugin;\nimport com.getcapacitor.PluginCall;\nimport com.getcapacitor.annotation.ActivityCallback;\nimport com.getcapacitor.annotation.CapacitorPlugin;\nimport com.getcapacitor.annotation.PluginMethod;\nimport java.io.OutputStream;\nimport java.nio.charset.StandardCharsets;\n\n@CapacitorPlugin(name = \"VIRIFIXOReport\")\npublic class VIRIFIXOReportPlugin extends Plugin {\n    private static final int MAX_REPORT_BYTES = 2 * 1024 * 1024;\n\n    @PluginMethod\n    public void saveTextFile(PluginCall call) {\n        String fileName = call.getString(\"fileName\", \"VIRIFIXO-report.txt\");\n        String reportText = call.getString(\"text\");\n        if (reportText == null || reportText.isEmpty()) { call.reject(\"The report is empty.\"); return; }\n        byte[] bytes = reportText.getBytes(StandardCharsets.UTF_8);\n        if (bytes.length > MAX_REPORT_BYTES) { call.reject(\"The report exceeds the 2 MiB export limit.\"); return; }\n        fileName = fileName.replaceAll(\"[^A-Za-z0-9._-]\", \"_\");\n        if (fileName.isEmpty()) fileName = \"VIRIFIXO-report.txt\";\n        if (!fileName.toLowerCase().endsWith(\".txt\")) fileName += \".txt\";\n        Intent picker = new Intent(Intent.ACTION_CREATE_DOCUMENT);\n        picker.addCategory(Intent.CATEGORY_OPENABLE);\n        picker.setType(\"text/plain\");\n        picker.putExtra(Intent.EXTRA_TITLE, fileName);\n        startActivityForResult(call, picker, \"handleSaveResult\");\n    }\n\n    @ActivityCallback\n    private void handleSaveResult(PluginCall call, ActivityResult result) {\n        if (call == null) return;\n        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null || result.getData().getData() == null) { call.reject(\"Save was cancelled.\"); return; }\n        Uri destination = result.getData().getData();\n        String reportText = call.getString(\"text\");\n        if (reportText == null) { call.reject(\"No report data was available.\"); return; }\n        try (OutputStream stream = getContext().getContentResolver().openOutputStream(destination)) {\n            if (stream == null) throw new IllegalStateException(\"Could not open the selected destination.\");\n            stream.write(reportText.getBytes(StandardCharsets.UTF_8));\n            stream.flush();\n            JSObject response = new JSObject();\n            response.put(\"saved\", true);\n            response.put(\"uri\", destination.toString());\n            call.resolve(response);\n        } catch (Exception error) { call.reject(\"The report could not be written to the selected location.\", error); }\n    }\n}".replace("package com.virifixo.mobile.safetytest;", "package " + config.appId + ";");\n  fs.writeFileSync(pluginPath, pluginSource);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "android");
  configureAndroidProject(root);
  process.stdout.write("Android share-intent, privacy manifest and version identity configured.\n");
}
