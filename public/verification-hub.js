"use strict";

(() => {
  const hub = document.getElementById("verificationHub");
  const openButton = document.getElementById("openVerificationHub");
  const closeButton = document.getElementById("closeVerificationHub");
  const note = document.getElementById("verificationHubNote");
  if (!hub || !openButton || !closeButton || !note) return;

  const channelField = document.getElementById("channel");
  const videoField = document.getElementById("video");
  const channelWrap = channelField && channelField.closest(".url-field");
  const videoWrap = videoField && videoField.closest(".url-field");
  const youtubePanel = document.getElementById("workspace");
  const fileInput = document.getElementById("file");
  const filePanel = fileInput && fileInput.closest(".panel");

  function revealHub() {
    hub.classList.remove("hidden");
    hub.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function showYoutubeInput(type) {
    if (!channelWrap || !videoWrap || !youtubePanel) {
      note.textContent = "The YouTube verification form is unavailable. | نموذج فحص YouTube غير متاح.";
      return;
    }
    youtubePanel.classList.remove("hidden");
    const isChannel = type === "channel-link";
    channelWrap.classList.toggle("hidden", !isChannel);
    videoWrap.classList.toggle("hidden", isChannel);
    if (channelField) channelField.value = "";
    if (videoField) videoField.value = "";
    const selected = isChannel ? channelField : videoField;
    note.textContent = isChannel
      ? "Enter the public YouTube channel URL. Review the terms and consent checkbox before starting. | أدخل رابط قناة YouTube العام، ثم راجع الشروط وحدد الموافقة قبل بدء الفحص."
      : "Enter the public YouTube video URL. Review the terms and consent checkbox before starting. | أدخل رابط فيديو YouTube العام، ثم راجع الشروط وحدد الموافقة قبل بدء الفحص.";
    hub.classList.add("hidden");
    youtubePanel.scrollIntoView({ behavior: "smooth", block: "start" });
    selected.focus({ preventScroll: true });
  }

  function chooseFile(type) {
    if (!fileInput || !filePanel) {
      note.textContent = "The file analysis tool is unavailable. | أداة تحليل الملفات غير متاحة.";
      return;
    }
    filePanel.classList.remove("hidden");
    fileInput.value = "";
    fileInput.accept = type === "image-file"
      ? "image/jpeg,image/png,image/webp"
      : "video/*";
    note.textContent = type === "image-file"
      ? "Choose an image. The current demo previews it locally and reads available EXIF metadata. | اختر صورة؛ النسخة الحالية تعاينها محلياً وتقرأ بيانات EXIF المتاحة."
      : "Choose a video. The current demo previews it locally and can extract sample frames. | اختر فيديو؛ النسخة الحالية تعاينه محلياً ويمكنها استخراج إطارات منه.";
    hub.classList.add("hidden");
    filePanel.scrollIntoView({ behavior: "smooth", block: "start" });
    fileInput.click();
  }

  openButton.addEventListener("click", revealHub);
  closeButton.addEventListener("click", () => {
    hub.classList.add("hidden");
    openButton.focus();
  });

  hub.querySelectorAll("[data-verify-type]").forEach(button => {
    button.addEventListener("click", () => {
      const type = button.dataset.verifyType;
      if (type === "video-link" || type === "channel-link") {
        showYoutubeInput(type);
      } else if (type === "image-file" || type === "video-file") {
        chooseFile(type);
      }
    });
  });

  // Keep the original full workspace available through direct navigation.
  const workspaceLink = document.querySelector('a[href="#workspace"]');
  if (workspaceLink) {
    workspaceLink.addEventListener("click", () => {
      if (channelWrap) channelWrap.classList.remove("hidden");
      if (videoWrap) videoWrap.classList.remove("hidden");
      if (fileInput) fileInput.accept = "video/*,image/jpeg,image/png,image/webp";
    });
  }
})();
