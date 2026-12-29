import { build } from "esbuild";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
await build({
  stdin: {
    contents: "import { registerPlugin } from '@capacitor/core';\\nwindow.VIRIFIXOReport = registerPlugin('VIRIFIXOReport');\\n",
    resolveDir: root,
    sourcefile: "native-report-plugin-entry.js",
    loader: "js"
  },
  bundle: true,
  platform: "browser",
  format: "iife",
  target: ["es2020"],
  outfile: path.join(root, "www", "native-report-plugin.js"),
  legalComments: "none"
});
process.stdout.write("Capacitor report-save JavaScript bridge bundled.\\n");
