import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { resolve } from "node:path";
import * as ort from "onnxruntime-web";

const modelPath = resolve(process.env.DETECTRA_MODEL_PATH || "./model.onnx");
const expectedSha = "1414b9aafaa01a644ed706224973f09b53a1388282104409862df9893b1b962b";
const modelStat = await stat(modelPath);
assert.ok(modelStat.size > 40_000_000 && modelStat.size < 50_000_000, "unexpected model file size (check pinned revision)");
const modelBytes = await readFile(modelPath);
const digest = await crypto.subtle.digest("SHA-256", modelBytes);
const sha = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
assert.equal(sha, expectedSha, "model SHA-256 does not match the reviewed immutable artifact");

// This harness deliberately uses the WASM CPU provider. It does not fetch,
// upload, or otherwise access any user media or image URL.
ort.env.wasm.numThreads = 1;
ort.env.wasm.proxy = false;
const session = await ort.InferenceSession.create(modelBytes, {
  executionProviders: ["wasm"],
  graphOptimizationLevel: "all",
});
assert.equal(session.inputNames.length, 1, "unexpected model input count");
assert.equal(session.outputNames.length, 1, "unexpected model output count");

const inputName = session.inputNames[0];
const outputName = session.outputNames[0];
assert.equal(inputName, "pixel_values", "unexpected model input name");
const side = 384;
const values = new Float32Array(3 * side * side);
// A deterministic normalized mid-grey tensor. This is a runtime smoke input,
// not an accuracy test and not a real image classification example.
const mean = [0.485, 0.456, 0.406];
const std = [0.229, 0.224, 0.225];
const plane = side * side;
for (let i = 0; i < plane; i++) {
  values[i] = (0.5 - mean[0]) / std[0];
  values[plane + i] = (0.5 - mean[1]) / std[1];
  values[2 * plane + i] = (0.5 - mean[2]) / std[2];
}
const input = new ort.Tensor("float32", values, [1, 3, side, side]);
const started = performance.now();
const outputs = await session.run({ [inputName]: input });
const elapsedMs = Math.round(performance.now() - started);
const output = outputs[outputName];
assert.ok(output && output.data && output.data.length === 1, "unexpected model output shape");
const logit = Number(output.data[0]);
assert.ok(Number.isFinite(logit), "model returned a non-finite logit");
const rawScore = 1 / (1 + Math.exp(-logit));
assert.ok(Number.isFinite(rawScore) && rawScore >= 0 && rawScore <= 1, "invalid sigmoid score");

console.log(JSON.stringify({
  status: "PASS",
  provider: "wasm",
  modelBytes: modelStat.size,
  modelSha256: sha,
  inputName,
  inputShape: [1, 3, side, side],
  outputName,
  logit,
  rawScore,
  inferenceMs: elapsedMs,
  note: "Synthetic tensor smoke test only; no accuracy, calibration, image preprocessing, or device-performance claim."
}, null, 2));
await session.release();
