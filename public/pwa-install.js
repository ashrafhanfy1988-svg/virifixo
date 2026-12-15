(() => {
  "use strict";
  const installButton = document.getElementById("installVIRIFIXO");
  const installStatus = document.getElementById("installStatus");
  const installHelp = document.getElementById("installHelp");
  if (!installButton || !installStatus) return;
  let deferredPrompt = null;
  const isInstalled = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    window.navigator.standalone === true;
  const showInstalled = () => {
    installButton.hidden = true;
    installStatus.textContent = "VIRIFIXO is installed and ready. | تم تثبيت VIRIFIXO وهو جاهز للاستخدام.";
    if (installHelp) installHelp.hidden = true;
  };
  if (isInstalled()) { showInstalled(); return; }
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferredPrompt = event;
    installButton.hidden = false;
    if (installHelp) installHelp.hidden = true;
    installStatus.textContent = "";
  });
  installButton.addEventListener("click", async () => {
    if (!deferredPrompt) return;
    installButton.disabled = true;
    try {
      deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      installStatus.textContent = choice && choice.outcome === "accepted"
        ? "Installation accepted. Follow the browser confirmation. | تمت الموافقة على التثبيت؛ أكمل تأكيد المتصفح."
        : "No problem. You can install later from the browser menu. | لا مشكلة، يمكنك التثبيت لاحقاً من قائمة المتصفح.";
      if (choice && choice.outcome !== "accepted" && installHelp) installHelp.hidden = false;
    } catch (_) {
      installStatus.textContent = "Use the browser menu and choose Install app. | استخدم قائمة المتصفح واختر تثبيت التطبيق.";
      if (installHelp) installHelp.hidden = false;
    } finally {
      deferredPrompt = null;
      installButton.hidden = true;
      installButton.disabled = false;
    }
  });
  window.addEventListener("appinstalled", showInstalled);
})();