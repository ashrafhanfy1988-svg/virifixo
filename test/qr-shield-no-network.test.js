"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

test("QR Shield classification stays inert in a browser-like context", () => {
  const source = fs.readFileSync(
    path.join(__dirname, "../public/qr-shield.js"),
    "utf8"
  );
  const calls = [];
  const record = (name) => (...args) => {
    calls.push({ name, args: args.map(String) });
    throw new Error("Unexpected network or navigation side effect: " + name);
  };

  const location = {};
  for (const property of ["href", "assign", "replace"]) {
    Object.defineProperty(location, property, {
      configurable: true,
      get() { return undefined; },
      set: record("location." + property)
    });
  }

  const document = { location };
  const navigator = { sendBeacon: record("navigator.sendBeacon") };
  const sandbox = {
    URL,
    URLSearchParams,
    fetch: record("fetch"),
    XMLHttpRequest: function XMLHttpRequest() {
      calls.push({ name: "XMLHttpRequest" });
      throw new Error("Unexpected XMLHttpRequest construction");
    },
    WebSocket: function WebSocket() {
      calls.push({ name: "WebSocket" });
      throw new Error("Unexpected WebSocket construction");
    },
    open: record("window.open"),
    location,
    document,
    navigator
  };
  sandbox.window = sandbox;

  vm.runInNewContext(source, sandbox, {
    filename: "public/qr-shield.js",
    timeout: 1000
  });

  assert.ok(sandbox.VIRIFIXOQrShield);
  for (const payload of [
    "https://example.org/resource",
    "http://127.0.0.1/admin",
    "https://example.org/?next=https%3A%2F%2Fattacker.example",
    "WIFI:T:WPA;S:Office;P:do-not-leak;;"
  ]) {
    assert.doesNotThrow(() => sandbox.VIRIFIXOQrShield.analyzePayload(payload));
  }

  assert.deepEqual(calls, []);
});
