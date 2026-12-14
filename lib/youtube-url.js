"use strict";

/**
 * Validate and normalize supported public YouTube URLs.
 * This module deliberately performs URL validation only; it does not fetch
 * page content or scrape YouTube.
 */
function parseYouTubeUrl(type, value) {
  if (type !== "video" && type !== "channel") {
    throw Error("نوع الفحص يجب أن يكون video أو channel.");
  }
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
    !["youtube.com", "m.youtube.com", "youtu.be"].includes(host)
  ) {
    throw Error("يسمح فقط بروابط YouTube الآمنة.");
  }

  if (type === "video") {
    let id = "";
    if (host === "youtu.be") {
      id = (url.pathname.match(/^\/([A-Za-z0-9_-]{11})\/?$/) || [])[1] || "";
    } else if (url.pathname === "/watch") {
      id = url.searchParams.get("v") || "";
    } else {
      id = (url.pathname.match(/^\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{11})\/?$/) || [])[1] || "";
    }

    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) {
      throw Error("أدخل رابط فيديو YouTube صالحاً.");
    }
    return { id };
  }

  if (host === "youtu.be") {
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
