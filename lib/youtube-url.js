"use strict";

function parse(type, value) {
  if (type !== "video" && type !== "channel") throw Error("نوع الفحص يجب أن يكون video أو channel.");
  if (typeof value !== "string" || value.length > 2048) {
    throw Error("أدخل رابط YouTube صحيحاً لا يتجاوز 2048 حرفاً.");
  }
  let u;
  try { u = new URL(value); } catch { throw Error("الرابط غير صالح."); }
  const h = u.hostname.toLowerCase().replace(/^www\./, "");
  if (u.protocol !== "https:" || u.username || u.password || u.port ||
      !["youtube.com", "m.youtube.com", "youtu.be"].includes(h)) {
    throw Error("يسمح فقط بروابط YouTube الآمنة.");
  }
  if (type === "video") {
    const id = h === "youtu.be"
      ? u.pathname.split("/").filter(Boolean)[0] || ""
      : u.pathname === "/watch"
        ? u.searchParams.get("v") || ""
        : (u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/) || [])[1] || "";
    if (!/^[A-Za-z0-9_-]{11}$/.test(id)) throw Error("أدخل رابط فيديو YouTube صالحاً.");
    return { id };
  }
  if (h === "youtu.be") throw Error("أدخل رابط قناة وليس رابط فيديو.");
  let m = u.pathname.match(/^\/channel\/(UC[A-Za-z0-9_-]{22})\/?$/);
  if (m) return { id: m[1] };
  m = u.pathname.match(/^\/@([A-Za-z0-9._-]{3,})\/?$/);
  if (m) return { forHandle: m[1] };
  m = u.pathname.match(/^\/user\/([A-Za-z0-9._-]+)\/?$/);
  if (m) return { forUsername: m[1] };
  throw Error("يدعم فحص القنوات روابط /@handle أو /channel/UC… أو /user/username.");
}

module.exports = { parse };
