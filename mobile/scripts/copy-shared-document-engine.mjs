import { mkdir, copyFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const source = resolve(root, "shared/document-verification");
const destination = resolve(root, "mobile/www/shared/document-verification");
await mkdir(destination, { recursive: true });
for (const file of ["profiles.js", "engine.js"]) {
  await copyFile(resolve(source, file), resolve(destination, file));
}
process.stdout.write("Shared document verification engine copied into Capacitor web assets.\n");
