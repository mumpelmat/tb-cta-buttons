"use strict";

// Läuft im Editor des Nachrichtenfensters.
// Merkt sich die letzte Cursorposition, weil das Popup den Fokus übernimmt.
(() => {
  if (window.__ctaButtonsLoaded) return;
  window.__ctaButtonsLoaded = true;

  let lastRange = null;

  document.addEventListener("selectionchange", () => {
    const sel = document.getSelection();
    if (sel && sel.rangeCount && document.body && document.body.contains(sel.anchorNode)) {
      lastRange = sel.getRangeAt(0).cloneRange();
    }
  });

  function restoreCaret() {
    const body = document.body;
    body.focus();
    const sel = document.getSelection();
    sel.removeAllRanges();
    if (lastRange && body.contains(lastRange.startContainer)) {
      sel.addRange(lastRange);
    } else {
      // Kein Cursor bekannt: an den Anfang der Nachricht (oberhalb von Zitat/Signatur).
      const r = document.createRange();
      r.selectNodeContents(body);
      r.collapse(true);
      sel.addRange(r);
    }
  }

  messenger.runtime.onMessage.addListener((msg) => {
    if (!msg || typeof msg.type !== "string") return;

    if (msg.type === "cta-insert-html") {
      restoreCaret();
      // Leerzeile nach dem Button, damit man dahinter weiterschreiben kann.
      const ok = document.execCommand("insertHTML", false, msg.html + "<div><br></div>");
      return Promise.resolve({ ok });
    }

    if (msg.type === "cta-insert-text") {
      restoreCaret();
      const ok = document.execCommand("insertText", false, msg.text);
      return Promise.resolve({ ok });
    }
  });
})();
