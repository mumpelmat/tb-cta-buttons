"use strict";

var I18N = (() => {
  const message = (key, substitutions) => messenger.i18n.getMessage(key, substitutions);

  function localizeDocument(root = document) {
    // Use the resolved catalog language, including the English fallback.
    root.documentElement.lang = message("locale");
    root.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = message(el.dataset.i18n);
    });
    for (const attr of ["placeholder", "aria-label"]) {
      root.querySelectorAll(`[data-i18n-${attr}]`).forEach((el) => {
        el.setAttribute(attr, message(el.getAttribute(`data-i18n-${attr}`)));
      });
    }
  }

  return { message, localizeDocument };
})();
