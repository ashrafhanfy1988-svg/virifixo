"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { captureVideoFrames } = require("../public/video-frames");

function makeVideo(duration = 12, currentTime = 7) {
  return { duration, currentTime };
}
function makeCanvas({ failDrawAt = 0, failDataAt = 0 } = {}) {
  let draws = 0;
  let encodes = 0;
  return {
    width: 320,
    height: 180,
    getContext(type) {
      assert.equal(type, "2d");
      return {
        drawImage() {
          draws += 1;
          if (draws === failDrawAt) throw new Error("draw failed");
        }
      };
    },
    toDataURL() {
      encodes += 1;
      if (encodes === failDataAt) throw new Error("encode failed");
      return "data:image/jpeg;base64,frame" + encodes;
    }
  };
}
function makeSeek({ failAt = 0, failRestore = false, failRestoreAt = 6 } = {}) {
  const calls = [];
  const seek = async (video, time) => {
    calls.push(time);
    if ((failAt && calls.length === failAt) || (failRestore && calls.length === failRestoreAt)) {
      throw new Error("seek failed");
    }
    video.currentTime = time;
  };
  seek.calls = calls;
  return seek;
}

test("captures five frames at evenly spaced sample times and restores playback position", async () => {
  const video = makeVideo();
  const seek = makeSeek();
  const frames = await captureVideoFrames(video, makeCanvas(), seek);
  assert.deepEqual(frames.map(frame => frame.time), [2, 4, 6, 8, 10]);
  assert.equal(frames.length, 5);
  assert.equal(video.currentTime, 7);
  assert.equal(seek.calls.length, 6);
  assert.equal(seek.calls[5], 7);
  assert.ok(frames.every(frame => frame.image.startsWith("data:image/")));
});

test("restores playback position when seeking to a frame fails", async () => {
  const video = makeVideo();
  const seek = makeSeek({ failAt: 3 });
  await assert.rejects(captureVideoFrames(video, makeCanvas(), seek), /seek failed/);
  assert.equal(video.currentTime, 7);
  assert.equal(seek.calls.at(-1), 7);
});

test("restores playback position when canvas drawing fails", async () => {
  const video = makeVideo();
  const seek = makeSeek();
  await assert.rejects(captureVideoFrames(video, makeCanvas({ failDrawAt: 2 }), seek), /draw failed/);
  assert.equal(video.currentTime, 7);
  assert.equal(seek.calls.at(-1), 7);
});

test("restores playback position when canvas encoding fails", async () => {
  const video = makeVideo();
  const seek = makeSeek();
  await assert.rejects(captureVideoFrames(video, makeCanvas({ failDataAt: 1 }), seek), /encode failed/);
  assert.equal(video.currentTime, 7);
});

test("reports restoration failure after successful frame capture", async () => {
  const video = makeVideo();
  const seek = makeSeek({ failRestore: true });
  await assert.rejects(captureVideoFrames(video, makeCanvas(), seek), /could not be restored/);
  assert.equal(seek.calls.length, 6);
});

test("reports both extraction and restoration failures", async () => {
  const video = makeVideo();
  const seek = makeSeek({ failAt: 2, failRestore: true, failRestoreAt: 3 });
  await assert.rejects(captureVideoFrames(video, makeCanvas(), seek), error => {
    assert.ok(error instanceof AggregateError);
    assert.equal(error.errors.length, 2);
    return true;
  });
});

test("rejects missing canvas context", async () => {
  const canvas = { getContext: () => null };
  await assert.rejects(captureVideoFrames(makeVideo(), canvas), /context is unavailable/);
});

test("rejects invalid video duration", async () => {
  await assert.rejects(captureVideoFrames(makeVideo(0), makeCanvas()), /duration/);
});
