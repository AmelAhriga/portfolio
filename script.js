const revealItems = document.querySelectorAll(".reveal");

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  {
    threshold: 0.16,
  }
);

revealItems.forEach((item) => revealObserver.observe(item));

// Header: show its white bar only once the page is scrolled.
const siteHeader = document.querySelector(".site-header");

if (siteHeader) {
  const updateHeader = () => {
    siteHeader.classList.toggle("is-scrolled", window.scrollY > 8);
  };
  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });
}

// Home: brand mark and any [data-open-home] element go to the homepage.
document.querySelectorAll("[data-open-home]").forEach((el) => {
  el.addEventListener("click", (event) => {
    event.preventDefault();
    if (document.querySelector("[data-home-view]")) {
      history.replaceState(null, "", window.location.pathname);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.location.href = "/";
    }
  });
});

// Nav links that scroll to a section (e.g. "Mijn projecten"). They are real
// links (href="/#projects") so search engines can follow them. When the
// section is on the current page, scroll smoothly instead of reloading.
document.querySelectorAll("[data-scroll-to]").forEach((link) => {
  link.addEventListener("click", (event) => {
    const id = link.dataset.scrollTo;
    const target = document.getElementById(id);
    if (!target) return; // follow the href to the homepage section
    event.preventDefault();
    history.replaceState(null, "", `#${id}`);
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  });
});

// Back button on a project page returns to where the visitor came from on
// this site (homepage or projects.html), or to all projects otherwise.
document.querySelectorAll("[data-back-to-projects]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const cameFromSite =
      document.referrer &&
      new URL(document.referrer).origin === window.location.origin;
    if (cameFromSite && history.length > 1) {
      history.back();
    } else {
      window.location.href = "projects.html";
    }
  });
});

// ---------------------------------------------------------------------------
// Figma prototype: switch between the desktop and phone views. Each button
// loads its own prototype through data-prototype-src.
// ---------------------------------------------------------------------------
document.querySelectorAll("[data-prototype-switch]").forEach((group) => {
  const frame = group
    .closest(".detail-section")
    .querySelector("[data-prototype]");
  const iframe = frame.querySelector("iframe");
  const buttons = group.querySelectorAll("[data-prototype-view]");

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      frame.dataset.view = button.dataset.prototypeView;
      const src = button.dataset.prototypeSrc;
      if (src && iframe.getAttribute("src") !== src) {
        iframe.setAttribute("src", src);
      }
      buttons.forEach((other) => {
        other.setAttribute("aria-pressed", String(other === button));
      });
    });
  });
});

// ---------------------------------------------------------------------------
// Screenshot prototype: hotspots with data-go switch to another page. The
// other pages load the first time the visitor points at or focuses the frame.
// ---------------------------------------------------------------------------
document.querySelectorAll("[data-site-proto]").forEach((proto) => {
  const screen = proto.querySelector("[data-site-proto-screen]");
  const img = proto.querySelector("[data-site-proto-img]");
  const title = proto.querySelector("[data-site-proto-title]");
  const layers = proto.querySelectorAll(".site-proto-layer");
  const navs = proto.querySelectorAll(".site-proto-nav");

  const show = (page) => {
    layers.forEach((layer) => {
      const active = layer.dataset.page === page;
      layer.hidden = !active;
      if (active) {
        img.src = layer.dataset.src;
        title.textContent = layer.dataset.title;
      }
    });
    navs.forEach((nav) => {
      if (nav.dataset.go === page) nav.setAttribute("aria-current", "page");
      else nav.removeAttribute("aria-current");
    });
    screen.scrollTop = 0;
  };

  const preload = () => {
    layers.forEach((layer) => {
      new Image().src = layer.dataset.src;
    });
  };
  proto.addEventListener("pointerenter", preload, { once: true });
  proto.addEventListener("focusin", preload, { once: true });

  proto.addEventListener("click", (event) => {
    const target = event.target.closest("[data-go]");
    if (target) show(target.dataset.go);
  });
});

// ---------------------------------------------------------------------------
// Newsletter: send the form to Brevo and show the answer on the page. Brevo
// then mails a link to confirm (double opt-in).
// ---------------------------------------------------------------------------
document.querySelectorAll("[data-newsletter]").forEach((form) => {
  const status = form.querySelector("[data-newsletter-status]");
  const button = form.querySelector('button[type="submit"]');

  const showStatus = (key) => {
    // data-i18n keeps the message right when the visitor switches language.
    status.dataset.i18n = key;
    status.textContent =
      translations[document.documentElement.lang]?.[key] ?? translations.nl[key];
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    button.disabled = true;
    try {
      const response = await fetch(`${form.action}?isAjax=1`, {
        method: "POST",
        body: new FormData(form),
      });
      const result = await response.json();
      if (!result.success) throw new Error(result.message);
      form.reset();
      showStatus("newsletter.success");
    } catch (error) {
      showStatus("newsletter.error");
    } finally {
      button.disabled = false;
    }
  });
});

// ---------------------------------------------------------------------------
// Contact: current year in the footer.
// ---------------------------------------------------------------------------
document.querySelectorAll("[data-year]").forEach((el) => {
  el.textContent = new Date().getFullYear();
});

// ---------------------------------------------------------------------------
// Cookie notice: shown until the visitor chooses, and again through the
// "Cookies" button in the footer. The choice itself is handled in consent.js.
// ---------------------------------------------------------------------------
const cookieNotice = document.createElement("section");
cookieNotice.className = "cookie-notice";
cookieNotice.dataset.i18nAria = "cookies.title";
cookieNotice.hidden = cookieConsent.get() !== null;
cookieNotice.innerHTML = `
  <p class="cookie-notice-title" data-i18n="cookies.title"></p>
  <p class="cookie-notice-text" data-i18n="cookies.text"></p>
  <div class="cookie-notice-actions">
    <button class="button button-ghost" type="button" data-cookie-choice="denied" data-i18n="cookies.decline"></button>
    <button class="button button-ghost" type="button" data-cookie-choice="granted" data-i18n="cookies.accept"></button>
  </div>`;
siteHeader.after(cookieNotice);

cookieNotice.querySelectorAll("[data-cookie-choice]").forEach((button) => {
  button.addEventListener("click", () => {
    cookieNotice.hidden = true;
    cookieConsent.save(button.dataset.cookieChoice);
  });
});

document.querySelectorAll("[data-cookie-settings]").forEach((button) => {
  button.addEventListener("click", () => {
    cookieNotice.hidden = false;
    // On a phone the notice is at the top of the page: focus scrolls to it.
    cookieNotice.querySelector("button").focus();
  });
});

// ---------------------------------------------------------------------------
// Language switcher (NL is the main language, FR is optional).
// ---------------------------------------------------------------------------
const supportedLanguages = ["nl", "fr"];
const defaultLanguage = "nl";

const getSavedLanguage = () => {
  try {
    return localStorage.getItem("portfolio-lang");
  } catch (error) {
    return null;
  }
};

const saveLanguage = (lang) => {
  try {
    localStorage.setItem("portfolio-lang", lang);
  } catch (error) {
    // Storage can be blocked (private mode); the page still works.
  }
};

const applyLanguage = (lang) => {
  const dictionary = translations[lang] || translations[defaultLanguage];
  const translate = (key) => dictionary[key] ?? translations[defaultLanguage][key];

  document.documentElement.lang = lang;

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const value = translate(el.dataset.i18n);
    if (value !== undefined) el.textContent = value;
  });
  // Only used for our own strings that contain simple markup (<em>).
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    const value = translate(el.dataset.i18nHtml);
    if (value !== undefined) el.innerHTML = value;
  });
  document.querySelectorAll("[data-i18n-alt]").forEach((el) => {
    const value = translate(el.dataset.i18nAlt);
    if (value !== undefined) el.alt = value;
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
    const value = translate(el.dataset.i18nAria);
    if (value !== undefined) el.setAttribute("aria-label", value);
  });
  document.querySelectorAll("[data-i18n-content]").forEach((el) => {
    const value = translate(el.dataset.i18nContent);
    if (value !== undefined) el.setAttribute("content", value);
  });

  document.dispatchEvent(new CustomEvent("portfolio:lang", { detail: lang }));

  document.querySelectorAll("[data-set-lang]").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.setLang === lang)
    );
  });
};

document.querySelectorAll("[data-set-lang]").forEach((button) => {
  button.addEventListener("click", () => {
    const lang = button.dataset.setLang;
    saveLanguage(lang);
    applyLanguage(lang);
  });
});

const savedLanguage = getSavedLanguage();
applyLanguage(
  supportedLanguages.includes(savedLanguage) ? savedLanguage : defaultLanguage
);
