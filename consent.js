// ---------------------------------------------------------------------------
// Cookie choice. This file loads in the <head>, before Google Tag Manager, so
// no measuring tool can start before the visitor has said yes.
//
// No choice yet or "denied": Google Analytics, Clarity and Contentsquare stay
// off. "granted": they start, also on the next pages. Ads are always off.
// The notice itself is made in script.js.
// ---------------------------------------------------------------------------
window.dataLayer = window.dataLayer || [];

// Google and Clarity read the raw "arguments" object, not an array.
function gtag() {
  window.dataLayer.push(arguments);
}

window.clarity =
  window.clarity ||
  function () {
    (window.clarity.q = window.clarity.q || []).push(arguments);
  };

const cookieConsent = {
  key: "portfolio-cookies",

  // "granted", "denied" or null (no choice yet)
  get() {
    try {
      return localStorage.getItem(this.key);
    } catch (error) {
      return null;
    }
  },

  // Tell Google Tag Manager and Clarity that measuring is allowed, and load
  // Contentsquare (the only tool that does not run through Tag Manager).
  start() {
    gtag("consent", "update", { analytics_storage: "granted" });
    window.clarity("consentv2", {
      ad_Storage: "denied",
      analytics_Storage: "granted",
    });
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://t.contentsquare.net/uxa/a9d3de7e5d348.js";
    document.head.append(script);
  },

  save(choice) {
    const wasOn = this.get() === "granted";
    try {
      localStorage.setItem(this.key, choice);
    } catch (error) {
      // Storage can be blocked (private mode); the choice then counts for this page.
    }

    if (choice === "granted" && !wasOn) {
      this.start();
      // Trigger in Tag Manager, so this first page is measured too.
      window.dataLayer.push({ event: "cookies_akkoord" });
    }

    if (choice === "denied") {
      gtag("consent", "update", { analytics_storage: "denied" });
      this.clean();
      // Tools that already run only stop completely after a reload.
      if (wasOn) window.location.reload();
    }
  },

  // Remove what the tools have left in the browser.
  clean() {
    const ours = /^(_ga|_cl(ck|sk)$|_cs_|_vwo|_vis_opt|_wingify)/;
    document.cookie.split("; ").forEach((cookie) => {
      const name = cookie.split("=")[0];
      if (!ours.test(name)) return;
      ["", `; domain=${window.location.hostname}`].forEach((domain) => {
        document.cookie = `${name}=; path=/; max-age=0${domain}`;
      });
    });
    try {
      Object.keys(localStorage)
        .filter((name) => /^_?(debug_)?wingify|^_cs_/.test(name))
        .forEach((name) => localStorage.removeItem(name));
    } catch (error) {
      // Storage is blocked, so there is nothing to remove.
    }
  },
};

gtag("consent", "default", {
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
  analytics_storage: "denied",
});

if (cookieConsent.get() === "granted") cookieConsent.start();
