"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");

test("YouTube integration concept page hands the URL to VIRIFIXO without making a request", async () => {
  const page = await fs.readFile(path.join(process.cwd(), "public", "youtube-integration-demo.html"), "utf8");
  assert.match(page, /Content-Security-Policy/);
  assert.match(page, /connect-src 'none'/);
  assert.match(page, /<form action="index\.html#workspace" method="get">/);
  assert.match(page, /<input id="video" name="video" type="url"/);
  assert.match(page, /Check with VIRIFIXO/);
  assert.match(page, /not affiliated with or endorsed by YouTube or Google/i);
  assert.match(page, /no check starts automatically/i);
  assert.doesNotMatch(page, /<script|fetch\s*\(|XMLHttpRequest|sendBeacon/i);
});
