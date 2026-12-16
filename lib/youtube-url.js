"use strict";

/**
 * Validate and normalize supported public YouTube URLs.
 * This module deliberately performs URL validation only; it does not fetch
 * page content or scrape YouTube.
 */
function parseYouTubeUrl(type, value) {
  if (typeof value !== "string" || value.length > 2048) {
    throw Error("أدخل رابط YouTube صحيحاً لا يتجاوز 2048 حرفاً.");
  }

  let url;
  try {
    url = new URL(value);
  } catch {
    throw Error("الرابط غير صالح.");
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port ||
    !["youtube.com", "m.youtube.com", "youtu.be", "youtube-nocookie.com"].includes(host)
  ) {
    throw Error("يسمح فقط بروابط YouTube الآمنة.");
  }

  if (type === "video") {
    if (host === "youtube-nocookie.com" && !/^\/embed\/[A-Za-z0-9_-]{11}\/?$/.test(url.pathname)) {
      throw Error("أدخل رابط تضمين فيديو YouTube صالحاً.");
    }
    let id = "";
    if (host === "youtu.be") {
      const match = url.pathname.match(/^\/([A-Za-z0-9_-]{11})\/?$/);
      id = match ? match[1] : "";
    } else if (url.pathname === "/watch") {
      id = url.searchParams.get("v") || "";
    } else {
      const match = url.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/);
      id = match ? match[1] : "";
    }

    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) {
      throw Error("أدخل رابط فيديو YouTube صالحاً.");
    }
    return { id };
  }

  if (type !== "channel") {
    throw Error("نوع الفحص يجب أن يكون video أو channel.");
  }

  if (host === "youtu.be" || host === "youtube-nocookie.com") {
    throw Error("أدخل رابط قناة وليس رابط فيديو.");
  }

  let match = url.pathname.match(/^\/channel\/(UC[A-Za-z0-9_-]{22})\/?$/);
  if (match) return { id: match[1] };

  match = url.pathname.match(/^\/@([A-Za-z0-9._-]{3,})\/?$/);
  if (match) return { forHandle: match[1] };

  match = url.pathname.match(/^\/user\/([A-Za-z0-9._-]+)\/?$/);
  if (match) return { forUsername: match[1] };

  throw Error("يدعم فحص القنوات روابط /@handle أو /channel/UC… أو /user/username.");
}

module.exports = { parseYouTubeUrl };
