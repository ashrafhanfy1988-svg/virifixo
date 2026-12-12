"use strict";

async function captureVideoFrames(video, canvas, seek = (source, targetTime) => window.seekVideoTo(source, targetTime)) {
  if (!video || !canvas || typeof seek !== "function") {
    throw new TypeError("A video, canvas, and seek function are required.");
  }
  if (!Number.isFinite(video.duration) || video.duration <= 0) {
    throw new TypeError("A finite positive video duration is required.");
  }
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D context is unavailable.");

  const originalTime = video.currentTime;
  const frames = [];
  let extractionError = null;
  let restorationError = null;

  try {
    for (let index = 1; index <= 5; index += 1) {
      const time = video.duration * index / 6;
      await seek(video, time);
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const image = canvas.toDataURL("image/jpeg", 0.85);
      if (typeof image !== "string" || !image.startsWith("data:image/")) {
        throw new Error("Canvas did not produce a valid image data URL.");
      }
      frames.push({ time, image });
    }
  } catch (error) {
    extractionError = error;
  } finally {
    if (Number.isFinite(originalTime)) {
      try {
        await seek(video, originalTime);
      } catch (error) {
        restorationError = error;
      }
    }
  }

  if (extractionError && restorationError) {
    throw new AggregateError(
      [extractionError, restorationError],
      "Frame extraction failed and the original playback position could not be restored."
    );
  }
  if (extractionError) throw extractionError;
  if (restorationError) {
    throw new Error("Frames were captured, but the original playback position could not be restored: " + restorationError.message);
  }
  return frames;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { captureVideoFrames };
} else if (typeof window !== "undefined") {
  window.captureVideoFrames = captureVideoFrames;
}
