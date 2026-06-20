/* Popup controller for Shorts Block. Reads/writes settings to chrome.storage;
   the content script reacts to changes live via storage.onChanged. */
(function () {
  "use strict";

  const DEFAULTS = { enabled: true, redirect: true };
  const enabledEl = document.getElementById("enabled");
  const redirectEl = document.getElementById("redirect");
  const statusEl = document.getElementById("status");

  function store() {
    return chrome.storage.sync || chrome.storage.local;
  }

  function flash(msg) {
    statusEl.textContent = msg;
    clearTimeout(flash._t);
    flash._t = setTimeout(() => (statusEl.textContent = ""), 1400);
  }

  function render() {
    statusEl.textContent = enabledEl.checked
      ? "Blocking Shorts on YouTube."
      : "Blocking is off.";
    redirectEl.disabled = !enabledEl.checked;
  }

  store().get(DEFAULTS, (s) => {
    enabledEl.checked = !!s.enabled;
    redirectEl.checked = !!s.redirect;
    render();
  });

  enabledEl.addEventListener("change", () => {
    store().set({ enabled: enabledEl.checked });
    render();
    flash(enabledEl.checked ? "Enabled" : "Disabled");
  });

  redirectEl.addEventListener("change", () => {
    store().set({ redirect: redirectEl.checked });
    flash(redirectEl.checked ? "Redirect on" : "Redirect off");
  });
})();
