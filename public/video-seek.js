"use strict";

function seekVideoTo(video, targetTime, timeoutMs = 10000) {
  if (!video || !Number.isFinite(targetTime) || targetTime < 0) {
    return Promise.reject(new TypeError("A valid video and non-negative seek time are required."));
  }
  return new Promise((resolve, reject) => {
    let settled = false;
    const cleanup = () => {
      clearTimeout(timeout);
      video.removeEventListener("seeked", done);
      video.removeEventListener("error", failed);
    };
    const finish = error => {
      if (settled) return;
      settled = true;
      cleanup();
      if (error) reject(error);
      else resolve();
    };
    const done = () => finish();
    const failed = () => finish(new Error("Video seek failed. | تعذر الانتقال إلى موضع الفيديو."));
    const timeout = setTimeout(
      () => finish(new Error("Video seek timed out. | انتهت مهلة الانتقال داخل الفيديو.")),
      timeoutMs
    );
    video.addEventListener("seeked", done, {once:true});
    video.addEventListener("error", failed, {once:true});
    try {
      video.currentTime = targetTime;
      if (Math.abs(video.currentTime - targetTime) < 0.01 && !video.seeking) finish();
    } catch (error) {
      finish(error);
    }
  });
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { seekVideoTo };
} else if (typeof window !== "undefined") {
  window.seekVideoTo = seekVideoTo;
}
