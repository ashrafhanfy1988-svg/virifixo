"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { seekVideoTo } = require("../public/video-seek");

function makeVideo({ behavior = "seeked" } = {}) {
  const listeners = new Map();
  let time = 0;
  const video = {
    seeking: false,
    addEventListener(name, callback) {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name).add(callback);
    },
    removeEventListener(name, callback) {
      listeners.get(name)?.delete(callback);
    },
    dispatch(name) {
      for (const callback of [...(listeners.get(name) || [])]) callback();
    },
    listenerCount(name) {
      return listeners.get(name)?.size || 0;
    }
  };
  Object.defineProperty(video, "currentTime", {
    get: () => time,
    set: value => {
      time = value;
      video.seeking = behavior === "seeked" || behavior === "error";
      if (behavior === "seeked") {
        setTimeout(() => {
          video.seeking = false;
          video.dispatch("seeked");
        }, 0);
      } else if (behavior === "error") {
        setTimeout(() => video.dispatch("error"), 0);
      }
    }
  });
  return video;
}

test("seek resolves after seeked and removes listeners", async () => {
  const video = makeVideo();
  await seekVideoTo(video, 4.25, 100);
  assert.equal(video.currentTime, 4.25);
  assert.equal(video.listenerCount("seeked"), 0);
  assert.equal(video.listenerCount("error"), 0);
});

test("seek rejects on media error and cleans up listeners", async () => {
  const video = makeVideo({ behavior: "error" });
  await assert.rejects(seekVideoTo(video, 2, 100), /Video seek failed/);
  assert.equal(video.listenerCount("seeked"), 0);
  assert.equal(video.listenerCount("error"), 0);
});

test("seek rejects on timeout and cleans up listeners", async () => {
  const video = makeVideo({ behavior: "never" });
  await assert.rejects(seekVideoTo(video, 3, 15), /Video seek timed out/);
  assert.equal(video.listenerCount("seeked"), 0);
  assert.equal(video.listenerCount("error"), 0);
});

test("seek rejects invalid target times", async () => {
  const video = makeVideo();
  await assert.rejects(seekVideoTo(video, -1, 15), /valid video/);
});
