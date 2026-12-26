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
    "import org.json.JSONObject;"
  ].filter(line => !source.includes(line)).join("\n");
  let output = source.replace(packageMatch[0], packageMatch[0] + imports + "\n");
  const classPattern = /public class MainActivity extends BridgeActivity\s*\{([\s\S]*?)\}/;
  const classMatch = output.match(classPattern);
  if (!classMatch) throw new Error("Capacitor MainActivity class was not found");
  const methods = [
    "    @Override",
    "    public void onCreate(Bundle savedInstanceState) {",
    "        super.onCreate(savedInstanceState);",
    "        deliverVIRIFIXOSharedText(getIntent(), 0);",
    "    }",
    "",
    "    @Override",
    "    protected void onNewIntent(Intent intent) {",
    "        super.onNewIntent(intent);",
    "        setIntent(intent);",
    "        deliverVIRIFIXOSharedText(intent, 0);",
    "    }",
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
    '                    "(function(){if(typeof window.virifixoReceiveSharedText===\\'function\\'){window.virifixoReceiveSharedText(" + quotedText + ");return \\'delivered\\';}return \\'pending\\';})()",',
    "                    value -> {",
    "                        if ((value == null || value.contains(\\"pending\\")) && retries++ < 60) {",
    "                            handler.postDelayed(retryTask, 250);",
    "                        }",
    "                    }",
    "                );",
    "            }",
    "        };",
    "        handler.postDelayed(delivery, 300);",
    "    }"
  ].join("\n");
  const replacement = "public class MainActivity extends BridgeActivity {" + classMatch[1] + "\n" + methods + "\n}";
  output = output.replace(classMatch[0], replacement);
  if (!output.includes("import android.os.Bundle;")) {
    output = output.replace("import android.os.Handler;", "import android.os.Bundle;\nimport android.os.Handler;");
  }
  return output;
}

export function patchGradle(source) {
  let output = source;
  if (/versionCode\s+\d+/.test(output)) {
    output = output.replace(/versionCode\s+\d+/, "versionCode 2");
  } else if (/versionCode\s*=\s*\d+/.test(output)) {
    output = output.replace(/versionCode\s*=\s*\d+/, "versionCode = 2");
  } else {
    throw new Error("Android versionCode declaration was not found");
  }
  if (/versionName\s+["'][^"']+["']/.test(output)) {
    output = output.replace(/versionName\s+["'][^"']+["']/, 'versionName "1.1.0"');
  } else if (/versionName\s*=\s*["'][^"']+["']/.test(output)) {
    output = output.replace(/versionName\s*=\s*["'][^"']+["']/, 'versionName = "1.1.0"');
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
