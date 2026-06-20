/*
 * Shorts Block — content script.
 *
 * Runs at document_start. CSS in blocker.css does the bulk of the flash-free
 * hiding; this script handles everything CSS can't:
 *   - activating/deactivating the stylesheet via the html.sb-active class
 *   - redirecting /shorts/<id> URLs to the normal /watch player (SPA-aware)
 *   - text-based removal of "Shorts" chips/tabs/buttons that have no stable
 *     href or attribute hook
 *   - a MutationObserver so newly streamed-in feed items get caught instantly
 *
 * Uses the `chrome.*` namespace, which both Chrome and Firefox (MV3) expose.
 */
(function () {
  "use strict";

  const ROOT = document.documentElement;

  // Settings with sensible aggressive defaults.
  let settings = { enabled: true, redirect: true };

  // ----- activation -------------------------------------------------------
  function applyActivation() {
    ROOT.classList.toggle("sb-active", settings.enabled);
  }

  // Optimistically activate immediately (default is on) so there's no flash,
  // then reconcile once storage is read.
  applyActivation();

  function loadSettings() {
    try {
      chrome.storage.sync.get(settings, (stored) => {
        if (chrome.runtime.lastError) {
          // Fall back to local if sync is unavailable.
          chrome.storage.local.get(settings, (loc) => {
            settings = Object.assign(settings, loc);
            onSettings();
          });
          return;
        }
        settings = Object.assign(settings, stored);
        onSettings();
      });
    } catch (e) {
      onSettings();
    }
  }

  function onSettings() {
    applyActivation();
    if (settings.enabled) {
      redirectIfShorts();
      sweep();
    }
  }

  // React live to popup toggles.
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync" && area !== "local") return;
    if ("enabled" in changes) settings.enabled = changes.enabled.newValue;
    if ("redirect" in changes) settings.redirect = changes.redirect.newValue;
    onSettings();
  });

  // ----- redirect Shorts -> normal watch page -----------------------------
  function redirectIfShorts() {
    if (!settings.enabled || !settings.redirect) return;
    const m = location.pathname.match(/^\/shorts\/([\w-]+)/);
    if (m && m[1]) {
      const search = location.search ? location.search.replace(/^\?/, "&") : "";
      location.replace(`${location.origin}/watch?v=${m[1]}${search}`);
      return true;
    }
    return false;
  }

  // ----- text-based removal (chips / tabs / nav buttons) ------------------
  const SHORTS_WORD = /^\s*shorts\s*$/i;

  function removeTextMatches() {
    if (!settings.enabled) return;

    // Pivot/guide nav links pointing at /shorts.
    document
      .querySelectorAll('a[href="/shorts"], a[href^="/shorts?"]')
      .forEach((a) => {
        const host = a.closest(
          "ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer, " +
            "yt-tab-shape, tp-yt-paper-tab, ytd-rich-section-renderer"
        );
        if (host) host.style.setProperty("display", "none", "important");
      });

    // Filter chips whose only label is "Shorts" (search & home chip bars).
    document
      .querySelectorAll(
        "yt-chip-cloud-chip-renderer, ytd-feed-filter-chip-bar-renderer yt-chip-cloud-chip-renderer"
      )
      .forEach((chip) => {
        const label = (chip.textContent || "").trim();
        if (SHORTS_WORD.test(label)) {
          chip.style.setProperty("display", "none", "important");
        }
      });

    // Channel page tabs labelled "Shorts".
    document
      .querySelectorAll("yt-tab-shape, tp-yt-paper-tab")
      .forEach((tab) => {
        const label = (tab.getAttribute("tab-title") || tab.textContent || "").trim();
        if (SHORTS_WORD.test(label)) {
          tab.style.setProperty("display", "none", "important");
        }
      });
  }

  function sweep() {
    if (!settings.enabled) return;
    removeTextMatches();
  }

  // ----- observe dynamic content -----------------------------------------
  let scheduled = false;
  function scheduleSweep() {
    if (scheduled || !settings.enabled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      sweep();
    });
  }

  const observer = new MutationObserver(scheduleSweep);
  function startObserver() {
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  if (document.body) {
    startObserver();
  } else {
    document.addEventListener("DOMContentLoaded", startObserver, { once: true });
  }

  // YouTube is a single-page app: catch its internal navigations.
  window.addEventListener("yt-navigate-finish", () => {
    redirectIfShorts();
    scheduleSweep();
  });
  window.addEventListener("yt-page-data-updated", scheduleSweep);

  // Catch history-based URL changes for the redirect too.
  let lastPath = location.pathname;
  setInterval(() => {
    if (location.pathname !== lastPath) {
      lastPath = location.pathname;
      redirectIfShorts();
    }
  }, 500);

  // ----- go ---------------------------------------------------------------
  redirectIfShorts();
  loadSettings();
})();
