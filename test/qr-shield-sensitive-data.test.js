"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const qrShield = require("../public/qr-shield.js");

test("QR Shield does not echo Wi-Fi passwords or URL credentials", () => {
  const wifiPassword = "VIRIFIXO_TEST_WIFI_SECRET_91";
  const wifiResult = qrShield.analyzePayload(
    "WIFI:T:WPA;S:OfficeNetwork;P:" + wifiPassword + ";;"
  );
  assert.equal(wifiResult.ok, true);
  assert.equal(wifiResult.type, "WIFI_CONFIGURATION");
  assert.equal(wifiResult.sensitive, true);
  assert.equal(JSON.stringify(wifiResult).includes(wifiPassword), false);

  const urlUsername = "private-user-virifixo";
  const urlPassword = "VIRIFIXO_TEST_URL_SECRET_27";
  const credentialResult = qrShield.analyzePayload(
    "https://" + urlUsername + ":" + urlPassword + "@example.org/account"
  );
  assert.equal(credentialResult.ok, true);
  assert.equal(credentialResult.verdict, "HIGH_RISK");
  assert.equal(credentialResult.host, "example.org");
  const serialized = JSON.stringify(credentialResult);
  assert.equal(serialized.includes(urlUsername), false);
  assert.equal(serialized.includes(urlPassword), false);
});
