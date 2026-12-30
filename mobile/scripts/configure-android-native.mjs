// PDF export delegates pagination to Android PrintDocumentAdapter, validates written pages, and verifies the saved PDF signature.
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
    "import android.print.PageRange;",
    "import android.print.PrintAttributes;",
    "import android.print.PrintDocumentAdapter;",
    "import android.print.PrintDocumentInfo;",
    "import android.os.CancellationSignal;",
    "import android.os.ParcelFileDescriptor;",
    "import android.view.View;",
    "import android.webkit.JavascriptInterface;",
    "import android.webkit.WebView;",
    "import android.webkit.WebViewClient;",
    "import java.io.OutputStream;",
    "import java.io.InputStream;",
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
      "    private static final int VIRIFIXO_PDF_SAVE_REQUEST = 7842;",
      "    private WebView virifixoPdfWebView;",
      "    private PrintDocumentAdapter virifixoPdfAdapter;",
      "    private ParcelFileDescriptor virifixoPdfDescriptor;",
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
      "        if (virifixoPdfWebView != null) {",
      "            try { virifixoPdfWebView.destroy(); } catch (Exception ignored) {}",
      "        }",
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
      "                view.post(() -> {",
      "                    if (virifixoPdfPickerOpened || view != virifixoPdfWebView) return;",
      "                    int widthPx = Math.max(1, Math.round(595 * getResources().getDisplayMetrics().density));",
      "                    int heightPx = Math.max(1, Math.round(842 * getResources().getDisplayMetrics().density));",
      "                    view.measure(View.MeasureSpec.makeMeasureSpec(widthPx, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(heightPx, View.MeasureSpec.EXACTLY));",
      "                    view.layout(0, 0, widthPx, heightPx);",
      "                    if (view.getContentHeight() <= 0) {",
      "                        notifyVIRIFIXOReportResult(\"pdf\", false, \"The report page did not finish rendering. Please try again.\");",
      "                        cleanupVIRIFIXOPdf();",
      "                        return;",
      "                    }",
      "                    view.postDelayed(() -> {",
      "                        if (virifixoPdfPickerOpened || view != virifixoPdfWebView) return;",
      "                        virifixoPdfPickerOpened = true;",
      "                        Intent create = new Intent(Intent.ACTION_CREATE_DOCUMENT);",
      "                        create.addCategory(Intent.CATEGORY_OPENABLE);",
      "                        create.setType(\"application/pdf\");",
      "                        String fileName = virifixoPendingPdfTitle.replaceAll(\"[^A-Za-z0-9._-]\", \"-\");",
      "                        if (!fileName.toLowerCase(java.util.Locale.ROOT).endsWith(\".pdf\")) fileName += \".pdf\";",
      "                        create.putExtra(Intent.EXTRA_TITLE, fileName);",
      "                        startActivityForResult(create, VIRIFIXO_PDF_SAVE_REQUEST);",
      "                    }, 250);",
      "                });",
      "            }",
      "        });",
      "        virifixoPdfWebView.loadDataWithBaseURL(null, html == null ? \"\" : html, \"text/html\", \"UTF-8\", null);",
      "    }",
      "",
      "    private void writeVIRIFIXOPdf(Uri target) {",
      "        WebView view = virifixoPdfWebView;",
      "        if (view == null || target == null) {",
      "            notifyVIRIFIXOReportResult(\"pdf\", false, \"PDF export could not be prepared. Please try again.\");",
      "            cleanupVIRIFIXOPdf();",
      "            return;",
      "        }",
      "        try {",
      "            virifixoPdfDescriptor = getContentResolver().openFileDescriptor(target, \"w\");",
      "            if (virifixoPdfDescriptor == null) throw new IllegalStateException(\"Could not open the selected PDF destination.\");",
      "            virifixoPdfAdapter = view.createPrintDocumentAdapter(\"VIRIFIXO Evidence Report\");",
      "            PrintAttributes attributes = new PrintAttributes.Builder()",
      "                .setMediaSize(PrintAttributes.MediaSize.ISO_A4)",
      "                .setResolution(new PrintAttributes.Resolution(\"virifixo\", \"VIRIFIXO\", 300, 300))",
      "                .setMinMargins(PrintAttributes.Margins.NO_MARGINS)",
      "                .build();",
      "            virifixoPdfAdapter.onLayout(null, attributes, new CancellationSignal(), new PrintDocumentAdapter.LayoutResultCallback() {",
      "                @Override",
      "                public void onLayoutFinished(PrintDocumentInfo info, boolean changed) {",
      "                    if (info == null || info.getPageCount() <= 0) {",
      "                        notifyVIRIFIXOReportResult(\"pdf\", false, \"The report contains no printable pages. No PDF was saved.\");",
      "                        cleanupVIRIFIXOPdf();",
      "                        return;",
      "                    }",
      "                    virifixoPdfAdapter.onWrite(new PageRange[] { PageRange.ALL_PAGES }, virifixoPdfDescriptor, new CancellationSignal(), new PrintDocumentAdapter.WriteResultCallback() {",
      "                        @Override",
      "                        public void onWriteFinished(PageRange[] pages) {",
      "                            try {",
      "                                if (pages == null || pages.length == 0) throw new IllegalStateException(\"No PDF pages were written.\");",
      "                                if (virifixoPdfDescriptor != null) { virifixoPdfDescriptor.close(); virifixoPdfDescriptor = null; }",
      "                                try (InputStream check = getContentResolver().openInputStream(target)) {",
      "                                    if (check == null) throw new IllegalStateException(\"Could not verify the saved PDF.\");",
      "                                    byte[] header = new byte[5];",
      "                                    int count = check.read(header);",
      "                                    if (count != 5 || !new String(header, StandardCharsets.US_ASCII).equals(\"%PDF-\")) throw new IllegalStateException(\"The saved file is empty or is not a valid PDF.\");",
      "                                }",
      "                                notifyVIRIFIXOReportResult(\"pdf\", true, \"PDF created and verified: printable pages were written and the file header is valid.\");",
      "                            } catch (Exception error) {",
      "                                notifyVIRIFIXOReportResult(\"pdf\", false, \"PDF was written but verification failed: \" + error.getMessage());",
      "                            } finally { cleanupVIRIFIXOPdf(); }",
      "                        }",
      "                        @Override",
      "                        public void onWriteFailed(CharSequence error) {",
      "                            notifyVIRIFIXOReportResult(\"pdf\", false, \"PDF writing failed: \" + error);",
      "                            cleanupVIRIFIXOPdf();",
      "                        }",
      "                        @Override",
      "                        public void onWriteCancelled() {",
      "                            notifyVIRIFIXOReportResult(\"pdf\", false, \"PDF writing was cancelled; no successful save was reported.\");",
      "                            cleanupVIRIFIXOPdf();",
      "                        }",
      "                    });",
      "                }",
      "                @Override",
      "                public void onLayoutFailed(CharSequence error) {",
      "                    notifyVIRIFIXOReportResult(\"pdf\", false, \"PDF pagination failed: \" + error);",
      "                    cleanupVIRIFIXOPdf();",
      "                }",
      "                @Override",
      "                public void onLayoutCancelled() {",
      "                    notifyVIRIFIXOReportResult(\"pdf\", false, \"PDF pagination was cancelled.\");",
      "                    cleanupVIRIFIXOPdf();",
      "                }",
      "            }, new Bundle());",
      "        } catch (Exception error) {",
      "            notifyVIRIFIXOReportResult(\"pdf\", false, \"PDF creation failed: \" + error.getMessage());",
      "            cleanupVIRIFIXOPdf();",
      "        }",
      "    }",
      "",
      "    private void cleanupVIRIFIXOPdf() {",
      "        virifixoPdfPickerOpened = false;",
      "        if (virifixoPdfDescriptor != null) { try { virifixoPdfDescriptor.close(); } catch (Exception ignored) {} virifixoPdfDescriptor = null; }",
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
      "        if (requestCode == VIRIFIXO_PDF_SAVE_REQUEST) {",
      "            if (resultCode == RESULT_OK && data != null && data.getData() != null) writeVIRIFIXOPdf(data.getData());",
      "            else { notifyVIRIFIXOReportResult(\"pdf\", false, \"PDF save was cancelled; no file was created.\"); cleanupVIRIFIXOPdf(); }",
      "            return;",
      "        }",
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
    output = output.replace(/versionCode\s+\d+/, "versionCode 4");
  } else if (/versionCode\s*=\s*\d+/.test(output)) {
    output = output.replace(/versionCode\s*=\s*\d+/, "versionCode = 4");
  } else {
    throw new Error("Android versionCode declaration was not found");
  }
  if (/versionName\s+["'][^"']+["']/.test(output)) {
    output = output.replace(/versionName\s+["'][^"']+["']/, 'versionName "1.2.1"');
  } else if (/versionName\s*=\s*["'][^"']+["']/.test(output)) {
    output = output.replace(/versionName\s*=\s*["'][^"']+["']/, 'versionName = "1.2.1"');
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
