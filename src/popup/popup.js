"use strict";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

let state = CTA.normalize({ ...CTA.PRESETS[0].cfg });
let custom = [];
let composeTab = null;
let isPlainText = false;

// ------------------------------------------------------------------ Hilfen
function setStatus(msg, isError) {
  const el = $("#status");
  el.textContent = msg || "";
  el.classList.toggle("error", !!isError);
}

let saveTimer = null;
function persistLast() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    messenger.storage.local.set({ last: { ...state, url: "" } }).catch(() => {});
  }, 300);
}

// Konstante, vertrauenswürdige SVG-Strings → DOM-Knoten
function svgNode(inner) {
  const src =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16" fill="none" ' +
    'stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + inner + "</svg>";
  return document.importNode(new DOMParser().parseFromString(src, "image/svg+xml").documentElement, true);
}
const txt = (t, style) => {
  const s = document.createElement("span");
  s.textContent = t;
  if (style) s.style.cssText = style;
  return s;
};

// ------------------------------------------------------------------ Icon-Schalter
const IC = {
  solid: () => svgNode('<rect x="2" y="4" width="12" height="8" rx="2" fill="currentColor" stroke="none"/>'),
  grad: () => svgNode(
    '<g stroke="none" fill="currentColor"><rect x="2" y="4" width="3" height="8" opacity=".2"/><rect x="5" y="4" width="3" height="8" opacity=".45"/>' +
    '<rect x="8" y="4" width="3" height="8" opacity=".7"/><rect x="11" y="4" width="3" height="8"/></g>'),
  outline: () => svgNode('<rect x="2.5" y="4.5" width="11" height="7" rx="2"/>'),
  posLeft: () => svgNode('<rect x="2" y="5" width="5" height="6" rx="1" fill="currentColor" stroke="none"/><path d="M9.5 8H14"/>'),
  posRight: () => svgNode('<path d="M2 8h4.5"/><rect x="9" y="5" width="5" height="6" rx="1" fill="currentColor" stroke="none"/>'),
  bsSolid: () => svgNode('<path d="M2 8h12"/>'),
  bsDashed: () => svgNode('<path d="M2 8h3M6.5 8h3M11 8h3"/>'),
  bsDotted: () => svgNode('<path d="M3 8h.01M6 8h.01M9 8h.01M12 8h.01" stroke-width="2.6"/>'),
  bsDouble: () => svgNode('<path d="M2 6.5h12M2 9.5h12"/>'),
  alLeft: () => svgNode('<path d="M2 4h12M2 8h7M2 12h10"/>'),
  alCenter: () => svgNode('<path d="M2 4h12M4.5 8h7M3 12h10"/>'),
  alRight: () => svgNode('<path d="M2 4h12M7 8h7M4 12h10"/>'),
  sideT: () => svgNode('<rect x="3" y="3" width="10" height="10" rx="1" opacity=".3"/><path d="M3 3h10" stroke-width="2.6"/>'),
  sideR: () => svgNode('<rect x="3" y="3" width="10" height="10" rx="1" opacity=".3"/><path d="M13 3v10" stroke-width="2.6"/>'),
  sideB: () => svgNode('<rect x="3" y="3" width="10" height="10" rx="1" opacity=".3"/><path d="M3 13h10" stroke-width="2.6"/>'),
  sideL: () => svgNode('<rect x="3" y="3" width="10" height="10" rx="1" opacity=".3"/><path d="M3 3v10" stroke-width="2.6"/>'),
  full: () => svgNode('<path d="M2 3v10M14 3v10M4.5 8h7M4.5 8l2-2M4.5 8l2 2M11.5 8l-2-2M11.5 8l-2 2"/>'),
  shadow: () => svgNode('<rect x="2.5" y="2.5" width="8" height="8" rx="1.5"/><path d="M5 13.5h8.5V5" opacity=".55"/>'),
  sameColor: () => svgNode('<rect x="2.5" y="4.5" width="11" height="7" rx="2"/><path d="M5.5 8h5"/>'),
};

// Einfachauswahl: key → [wert, Tooltip, Inhalt]
const SEGS = {
  iconPos: [["left", "Icon links vom Text", IC.posLeft], ["right", "Icon rechts vom Text", IC.posRight]],
  fill: [["solid", "Einfarbig", IC.solid], ["gradient", "Farbverlauf", IC.grad], ["none", "Transparent (Outline)", IC.outline]],
  gradDir: [["to bottom", "Senkrecht", () => txt("↓")], ["to right", "Waagerecht", () => txt("→")], ["135deg", "Diagonal", () => txt("↘")]],
  bs: [["solid", "Durchgezogen", IC.bsSolid], ["dashed", "Gestrichelt", IC.bsDashed], ["dotted", "Gepunktet", IC.bsDotted], ["double", "Doppelt (ab 3 px)", IC.bsDouble]],
  weight: [["normal", "Normal", () => txt("Aa")], ["bold", "Fett", () => txt("Aa", "font-weight:700")]],
  align: [["left", "Linksbündig", IC.alLeft], ["center", "Zentriert", IC.alCenter], ["right", "Rechtsbündig", IC.alRight]],
};

// Ein/Aus-Schalter: key → [Tooltip, Inhalt]
const TOGS = {
  bt: ["Rahmen oben", IC.sideT],
  br: ["Rahmen rechts", IC.sideR],
  bb: ["Rahmen unten", IC.sideB],
  bl: ["Rahmen links", IC.sideL],
  bcSame: ["Rahmenfarbe = Textfarbe", IC.sameColor],
  uppercase: ["Großbuchstaben", () => txt("AA", "font-weight:600;font-size:11px")],
  full: ["Volle Breite", IC.full],
  shOn: ["Schatten ein/aus", IC.shadow],
};

const segButtons = new Map(); // key -> [{btn, value}]
const togButtons = new Map(); // key -> btn

function onKeyChanged(key) {
  // Komfort: Wer auf "Transparent" wechselt, will einen Rahmen sehen.
  if (key === "fill" && state.fill === "none" && state.bw === 0) {
    state.bw = 2;
    state.bcSame = true;
  }
}

function makeBtn(cls, tip, content) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.title = tip;
  b.setAttribute("aria-label", tip);
  b.append(content());
  return b;
}

function buildSeg(host) {
  const key = host.dataset.seg;
  const list = [];
  SEGS[key].forEach(([value, tip, content]) => {
    const b = makeBtn("segBtn", tip, content);
    b.addEventListener("click", () => {
      state[key] = value;
      onKeyChanged(key);
      setStatus("");
      update(false);
    });
    host.append(b);
    list.push({ btn: b, value });
  });
  segButtons.set(key, list);
}

function buildTog(host, key) {
  const [tip, content] = TOGS[key];
  const b = makeBtn("togBtn", tip, content);
  b.addEventListener("click", () => {
    state[key] = !state[key];
    setStatus("");
    update(false);
  });
  host.append(b);
  togButtons.set(key, b);
}

// ------------------------------------------------------------------ Eigener Farbwähler
// Der native <input type="color"> öffnet einen Systemdialog und nimmt dem Popup den
// Fokus – Thunderbird schließt es dann. Daher ein Farbwähler direkt im Popup.
const SWATCHES = [
  "#000000", "#111827", "#374151", "#6b7280", "#e5e7eb", "#ffffff", "#dc2626", "#f12711",
  "#f97316", "#f5af19", "#eab308", "#84cc16", "#16a34a", "#34d399", "#0f766e", "#14b8a6",
  "#0ea5e9", "#60a5fa", "#2563eb", "#7c3aed", "#a855f7", "#db2777", "#ec4899", "#fb7185",
];
const colorFields = new Map(); // key -> { set(hex) }
let openPanel = null;

function hexNorm(v) {
  v = String(v).trim();
  if (!v.startsWith("#")) v = "#" + v;
  if (/^#[0-9a-f]{3}$/i.test(v)) v = "#" + v.slice(1).split("").map((x) => x + x).join("");
  return /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : null;
}
function hexToHsl(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}
function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return "#" + [f(0), f(8), f(4)].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("");
}

function buildColorField(host) {
  const key = host.dataset.color;
  const mk = (tag, cls, t) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (t) e.textContent = t;
    return e;
  };

  const btn = mk("button", "swatchBtn");
  btn.type = "button";
  const sw = mk("span", "sw");
  const hexLbl = mk("span", "hexLbl");
  btn.append(sw, hexLbl);

  const panel = mk("div", "colorPanel");
  panel.hidden = true;

  const grid = mk("div", "swatches");
  SWATCHES.forEach((c) => {
    const b = mk("button", "swatch");
    b.type = "button";
    b.style.background = c;
    b.title = c;
    b.addEventListener("click", () => commit(c));
    grid.append(b);
  });

  const hexIn = mk("input");
  hexIn.type = "text";
  hexIn.maxLength = 7;
  hexIn.spellcheck = false;
  hexIn.className = "hexIn";
  hexIn.setAttribute("aria-label", "Hex-Farbwert");

  const mkSlider = (label, max) => {
    const row = mk("label", "sl");
    const t = mk("span", "", label);
    const r = document.createElement("input");
    r.type = "range"; r.min = 0; r.max = max;
    row.append(t, r);
    return { row, r };
  };
  const H = mkSlider("Farbton", 360), S = mkSlider("Sättigung", 100), L = mkSlider("Helligkeit", 100);
  H.r.classList.add("hue");
  const fromSliders = () => commit(hslToHex(+H.r.value, +S.r.value, +L.r.value), true);
  [H, S, L].forEach((x) => x.r.addEventListener("input", fromSliders));

  hexIn.addEventListener("input", () => {
    const v = hexNorm(hexIn.value);
    if (v) commit(v, false, true);
  });

  panel.append(grid, hexIn, H.row, S.row, L.row);
  host.append(btn, panel);

  function paint(hex, keepHexField, keepSliders) {
    sw.style.background = hex;
    hexLbl.textContent = hex;
    if (!keepHexField) hexIn.value = hex;
    const [h, s, l] = hexToHsl(hex);
    if (!keepSliders) { H.r.value = h; S.r.value = s; L.r.value = l; }
    S.r.style.background = `linear-gradient(to right, ${hslToHex(+H.r.value, 0, +L.r.value)}, ${hslToHex(+H.r.value, 100, +L.r.value)})`;
    L.r.style.background = `linear-gradient(to right, #000, ${hslToHex(+H.r.value, +S.r.value, 50)}, #fff)`;
  }
  function commit(hex, fromSlider, fromHexField) {
    state[key] = hex;
    paint(hex, !!fromHexField, !!fromSlider);
    setStatus("");
    update(true);
  }

  btn.addEventListener("click", () => {
    const willOpen = panel.hidden;
    if (openPanel && openPanel !== panel) openPanel.hidden = true;
    panel.hidden = !willOpen;
    openPanel = willOpen ? panel : null;
  });

  colorFields.set(key, { set: (hex) => paint(hex) });
}

document.addEventListener("click", (e) => {
  if (openPanel && !openPanel.parentElement.contains(e.target)) {
    openPanel.hidden = true;
    openPanel = null;
  }
});

// ------------------------------------------------------------------ Vorschau & Formular
function renderPreview() {
  const box = $("#preview");
  // Inhalt stammt ausschließlich aus CTA.buildHtml (escaped) – kein fremdes HTML.
  const doc = new DOMParser().parseFromString(CTA.buildHtml(state, { preview: true }), "text/html");
  box.replaceChildren(...Array.from(doc.body.childNodes));
}

// "key=wert", "key!=wert", "key>zahl"; mehrere Bedingungen mit ";" (alle müssen zutreffen)
function condMatches(expr) {
  return expr.split(";").every((part) => {
    const m = /^(\w+)(!=|=|>)(.+)$/.exec(part.trim());
    if (!m) return true;
    const [, key, op, val] = m;
    const cur = state[key];
    if (op === "=") return String(cur) === val;
    if (op === "!=") return String(cur) !== val;
    return Number(cur) > Number(val);
  });
}

// Alles, was sich bei jeder Änderung mitbewegt (Werte, Sichtbarkeit, aktive Schalter)
function refreshDerived() {
  $$("output[data-o]").forEach((o) => {
    o.textContent = state[o.dataset.o] + (o.dataset.u ?? " px");
  });
  $$("[data-show]").forEach((el) => { el.hidden = !condMatches(el.dataset.show); });
  $$("[data-hide-when]").forEach((el) => { el.hidden = !!state[el.dataset.hideWhen]; });
  segButtons.forEach((list, key) => {
    list.forEach(({ btn, value }) => btn.setAttribute("aria-pressed", String(state[key] === value)));
  });
  togButtons.forEach((btn, key) => btn.setAttribute("aria-pressed", String(!!state[key])));
  const bcField = $('.colorField[data-color="bc"]');
  if (bcField) bcField.classList.toggle("off", !!state.bcSame);
}

function syncForm() {
  $$("[data-k]").forEach((el) => {
    const v = state[el.dataset.k];
    if (el.type === "checkbox") el.checked = !!v;
    else el.value = v;
  });
  colorFields.forEach((f, k) => f.set(state[k]));
  refreshDerived();
}

function update(fromForm) {
  state = CTA.normalize(state);
  if (fromForm) refreshDerived();
  else syncForm();
  renderPreview();
  persistLast();
}

// ------------------------------------------------------------------ Vorlagen-Galerie
function makeCard(preset, deletable) {
  const card = document.createElement("div");
  card.className = "card";
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", "Vorlage " + preset.name);

  const thumb = document.createElement("div");
  thumb.className = "thumb";
  const doc = new DOMParser().parseFromString(
    CTA.buildHtml(preset.cfg, { preview: true }), "text/html");
  thumb.replaceChildren(...Array.from(doc.body.childNodes));

  const name = document.createElement("div");
  name.className = "name";
  name.textContent = preset.name;

  card.append(thumb, name);

  const apply = () => applyPreset(preset);
  card.addEventListener("click", apply);
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); apply(); }
  });

  if (deletable) {
    const del = document.createElement("button");
    del.type = "button";
    del.className = "del";
    del.title = "Vorlage löschen";
    del.textContent = "×";
    del.addEventListener("click", async (e) => {
      e.stopPropagation();
      custom = custom.filter((p) => p.id !== preset.id);
      await messenger.storage.local.set({ custom });
      renderGallery();
    });
    card.append(del);
  }
  return card;
}

function renderGallery() {
  const root = $("#tab-presets");
  root.replaceChildren();

  const groups = new Map();
  for (const p of CTA.PRESETS) {
    if (!groups.has(p.cat)) groups.set(p.cat, []);
    groups.get(p.cat).push(p);
  }
  for (const [cat, items] of groups) {
    const h = document.createElement("div");
    h.className = "cat";
    h.textContent = cat;
    const g = document.createElement("div");
    g.className = "grid";
    items.forEach((p) => g.append(makeCard(p, false)));
    root.append(h, g);
  }

  const h = document.createElement("div");
  h.className = "cat";
  h.textContent = "Eigene Vorlagen";
  root.append(h);
  if (custom.length === 0) {
    const e = document.createElement("div");
    e.className = "empty";
    e.textContent = "Noch keine. Unter „Anpassen“ lässt sich der aktuelle Button als Vorlage speichern.";
    root.append(e);
  } else {
    const g = document.createElement("div");
    g.className = "grid";
    custom.forEach((p) => g.append(makeCard(p, true)));
    root.append(g);
  }
}

function applyPreset(preset) {
  const keepUrl = state.url;
  state = CTA.normalize({ ...CTA.DEFAULTS, ...preset.cfg, url: keepUrl });
  update(false);
  showTab("editor");
  $("#url").focus();
  $("#url").select();
}

// ------------------------------------------------------------------ Tabs
function showTab(name) {
  $$(".tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  $("#tab-presets").hidden = name !== "presets";
  $("#tab-editor").hidden = name !== "editor";
}

// ------------------------------------------------------------------ Einfügen
async function sendToCompose(msg) {
  try {
    return await messenger.tabs.sendMessage(composeTab.id, msg);
  } catch (e) {
    // Compose-Skript fehlt (z. B. Fenster war schon vor dem Start der Erweiterung offen).
    await messenger.tabs.executeScript(composeTab.id, { file: "/compose/compose.js" });
    return await messenger.tabs.sendMessage(composeTab.id, msg);
  }
}

async function fallbackAppend(html, text) {
  const d = await messenger.compose.getComposeDetails(composeTab.id);
  if (d.isPlainText) {
    await messenger.compose.setComposeDetails(composeTab.id, {
      plainTextBody: (d.plainTextBody || "") + "\n" + text + "\n",
    });
  } else {
    const doc = new DOMParser().parseFromString(d.body, "text/html");
    const wrap = new DOMParser().parseFromString(html + "<div><br></div>", "text/html");
    doc.body.append(...Array.from(wrap.body.childNodes));
    await messenger.compose.setComposeDetails(composeTab.id, {
      body: new XMLSerializer().serializeToString(doc),
    });
  }
}

async function doInsert() {
  state = CTA.normalize(state);
  if (!state.text.trim()) {
    showTab("editor");
    $('[data-k="text"]').focus();
    return setStatus("Bitte eine Beschriftung eingeben.", true);
  }
  if (!CTA.safeUrl(state.url)) {
    showTab("editor");
    $("#url").focus();
    return setStatus("Bitte einen gültigen Link eingeben (http, https, mailto oder tel).", true);
  }
  if (!composeTab) return setStatus("Kein Nachrichtenfenster gefunden.", true);

  const html = CTA.buildHtml(state);
  const text = CTA.buildPlainText(state);
  const msg = isPlainText
    ? { type: "cta-insert-text", text: text + "\n" }
    : { type: "cta-insert-html", html };

  let ok = false;
  try {
    const res = await sendToCompose(msg);
    ok = !!(res && res.ok);
  } catch (e) {
    ok = false;
  }
  if (!ok) {
    try {
      await fallbackAppend(html, text);
      ok = true;
    } catch (e) {
      return setStatus("Einfügen fehlgeschlagen: " + (e && e.message ? e.message : e), true);
    }
  }
  await messenger.storage.local.set({ last: { ...state, url: "" } });
  window.close();
}

// ------------------------------------------------------------------ Start
async function init() {
  $$(".colorField").forEach(buildColorField);
  $$("[data-seg]").forEach(buildSeg);
  $$("[data-tog]").forEach((h) => buildTog(h, h.dataset.tog));
  // Rahmenseiten: vier Schalter in einer Gruppe
  $$("[data-sides]").forEach((host) => {
    ["bt", "br", "bb", "bl"].forEach((k) => {
      const [tip, content] = TOGS[k];
      const b = makeBtn("segBtn", tip, content);
      b.addEventListener("click", () => {
        state[k] = !state[k];
        update(false);
      });
      host.append(b);
      togButtons.set(k, b);
    });
  });
  // Tooltips der übrigen Schalter
  $$("[data-tip]").forEach((h) => { h.title = h.dataset.tip; });

  // Schriftarten
  const fontSel = $("#font");
  Object.keys(CTA.FONTS).forEach((f) => {
    const o = document.createElement("option");
    o.value = f;
    o.textContent = f;
    fontSel.append(o);
  });

  // Icon-Schnellauswahl
  const quick = $("#iconQuick");
  const none = document.createElement("button");
  none.type = "button";
  none.textContent = "∅";
  none.title = "Kein Icon";
  none.addEventListener("click", () => { state.icon = ""; update(false); });
  quick.append(none);
  CTA.ICONS.forEach((ic) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = ic;
    b.addEventListener("click", () => { state.icon = ic; update(false); });
    quick.append(b);
  });

  // Eingabefelder, Regler, Auswahl → State
  $$("[data-k]").forEach((el) => {
    el.addEventListener("input", () => {
      const k = el.dataset.k;
      if (el.type === "checkbox") state[k] = el.checked;
      else if (el.type === "range") state[k] = Number(el.value);
      else state[k] = el.value;
      setStatus("");
      update(true);
    });
  });

  $$(".tabs button").forEach((b) => b.addEventListener("click", () => showTab(b.dataset.tab)));
  $("#insert").addEventListener("click", doInsert);
  $("#reset").addEventListener("click", () => {
    state = CTA.normalize({ ...CTA.DEFAULTS, ...CTA.PRESETS[0].cfg, url: state.url });
    update(false);
    setStatus("");
  });
  $("#saveTpl").addEventListener("click", async () => {
    const name = $("#tplName").value.trim();
    if (!name) return setStatus("Bitte einen Namen für die Vorlage eingeben.", true);
    custom.push({ cat: "Eigene", id: "u" + Date.now(), name, cfg: { ...CTA.normalize(state), url: "" } });
    await messenger.storage.local.set({ custom });
    $("#tplName").value = "";
    renderGallery();
    setStatus("Vorlage „" + name + "“ gespeichert.");
  });
  // Enter im Linkfeld fügt direkt ein.
  $("#url").addEventListener("keydown", (e) => { if (e.key === "Enter") doInsert(); });

  // Gespeicherte Daten & Fenster
  try {
    const st = await messenger.storage.local.get(["last", "custom"]);
    if (Array.isArray(st.custom)) {
      custom = st.custom
        .filter((p) => p && typeof p.id === "string" && typeof p.name === "string")
        .map((p) => ({ cat: "Eigene", id: p.id, name: String(p.name).slice(0, 40), cfg: CTA.normalize(p.cfg) }));
    }
    if (st.last) state = CTA.normalize({ ...st.last, url: "" });
  } catch (e) { /* Standardwerte */ }

  try {
    const [tab] = await messenger.tabs.query({ active: true, currentWindow: true });
    composeTab = tab || null;
    if (composeTab) {
      const d = await messenger.compose.getComposeDetails(composeTab.id);
      isPlainText = !!d.isPlainText;
      $("#plainHint").hidden = !isPlainText;
    }
  } catch (e) { /* wird beim Einfügen gemeldet */ }

  renderGallery();
  update(false);
}

init();
