"use strict";

/*
 * CTA-Buttons – Kern: Normalisierung, HTML-Erzeugung, Vorlagen.
 *
 * Der Button ist ein einzelner <a>-Link mit Inline-Styles (display:inline-block,
 * Padding, Hintergrund) in einem <div> für die Ausrichtung. Keine Tabellen, damit
 * er sich im Thunderbird-Editor wie normaler Text handhaben lässt.
 */
var CTA = (() => {
  const FONTS = {
    "Arial": "Arial, Helvetica, sans-serif",
    "Helvetica": "Helvetica, Arial, sans-serif",
    "Verdana": "Verdana, Geneva, sans-serif",
    "Tahoma": "Tahoma, Geneva, sans-serif",
    "Trebuchet MS": "'Trebuchet MS', Helvetica, sans-serif",
    "Segoe UI": "'Segoe UI', Tahoma, Arial, sans-serif",
    "Georgia": "Georgia, 'Times New Roman', serif",
    "Times New Roman": "'Times New Roman', Times, serif",
    "Courier New": "'Courier New', Courier, monospace",
  };

  const ENUMS = {
    iconPos: ["left", "right"],
    fill: ["solid", "gradient", "none"],
    gradDir: ["to bottom", "to right", "135deg"],
    bs: ["solid", "dashed", "dotted", "double"],
    weight: ["normal", "bold"],
    align: ["left", "center", "right"],
  };

  const DEFAULTS = {
    text: "Discover now",
    url: "",
    icon: "",
    iconPos: "left",
    fill: "solid",
    bg: "#2563eb",
    bg2: "#60a5fa",
    gradDir: "135deg",
    color: "#ffffff",
    bw: 0,
    bc: "#2563eb",
    bs: "solid",
    radius: 6,
    font: "Arial",
    size: 16,
    weight: "bold",
    uppercase: false,
    spacing: 0,
    padY: 12,
    padX: 28,
    full: false,
    align: "left",
    bcSame: false,
    bt: true,
    br: true,
    bb: true,
    bl: true,
    shOn: false,
    shX: 0,
    shY: 4,
    shBlur: 12,
    shSpread: 0,
    shColor: "#000000",
    shAlpha: 25,
  };

  const clamp = (v, min, max, d) => {
    v = Number(v);
    return Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : d;
  };
  const hex = (v, d) =>
    typeof v === "string" && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.trim()) ? v.trim() : d;
  const pick = (v, list, d) => (list.includes(v) ? v : d);

  function normalize(c) {
    c = c || {};
    // Ältere Daten kannten nur "soft"/"hard"/"none" als Schatten.
    if (c.shOn === undefined && c.shadow) {
      if (c.shadow === "soft") c = { ...c, shOn: true, shX: 0, shY: 4, shBlur: 12, shSpread: 0, shAlpha: 25 };
      else if (c.shadow === "hard") c = { ...c, shOn: true, shX: 0, shY: 4, shBlur: 0, shSpread: 0, shAlpha: 30 };
    }
    const D = DEFAULTS;
    return {
      text: String(c.text ?? D.text).slice(0, 80),
      url: String(c.url ?? "").trim().slice(0, 2000),
      icon: Array.from(String(c.icon ?? "").trim()).slice(0, 3).join(""),
      iconPos: pick(c.iconPos, ENUMS.iconPos, D.iconPos),
      fill: pick(c.fill, ENUMS.fill, D.fill),
      bg: hex(c.bg, D.bg),
      bg2: hex(c.bg2, D.bg2),
      gradDir: pick(c.gradDir, ENUMS.gradDir, D.gradDir),
      color: hex(c.color, D.color),
      bw: clamp(c.bw, 0, 12, D.bw),
      bc: hex(c.bc, D.bc),
      bcSame: !!c.bcSame,
      bt: c.bt !== false,
      br: c.br !== false,
      bb: c.bb !== false,
      bl: c.bl !== false,
      bs: pick(c.bs, ENUMS.bs, D.bs),
      radius: clamp(c.radius, 0, 60, D.radius),
      font: Object.prototype.hasOwnProperty.call(FONTS, c.font) ? c.font : D.font,
      size: clamp(c.size, 10, 36, D.size),
      weight: pick(c.weight, ENUMS.weight, D.weight),
      uppercase: !!c.uppercase,
      spacing: clamp(c.spacing, 0, 5, D.spacing),
      padY: clamp(c.padY, 4, 40, D.padY),
      padX: clamp(c.padX, 8, 80, D.padX),
      full: !!c.full,
      align: pick(c.align, ENUMS.align, D.align),
      shOn: !!c.shOn,
      shX: clamp(c.shX, -30, 30, D.shX),
      shY: clamp(c.shY, -30, 30, D.shY),
      shBlur: clamp(c.shBlur, 0, 60, D.shBlur),
      shSpread: clamp(c.shSpread, -10, 30, D.shSpread),
      shColor: hex(c.shColor, D.shColor),
      shAlpha: clamp(c.shAlpha, 0, 100, D.shAlpha),
    };
  }

  function rgba(hexColor, alphaPct) {
    let h = hexColor.slice(1);
    if (h.length === 3) h = h.split("").map((x) => x + x).join("");
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${(alphaPct / 100).toFixed(2)})`;
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Nur http(s), mailto und tel. Ohne Schema wird https:// ergänzt.
  function safeUrl(raw) {
    raw = String(raw || "").trim();
    if (!raw) return null;
    if (/^(https?:\/\/|mailto:|tel:)/i.test(raw)) return /\s/.test(raw) ? null : raw;
    if (/^[a-z][a-z0-9+.\-]*:/i.test(raw)) return null; // fremdes Schema (javascript:, data: …)
    if (/\s/.test(raw)) return null;
    return "https://" + raw;
  }

  function buildHtml(cfg, opts) {
    const c = normalize(cfg);
    const preview = !!(opts && opts.preview);
    const href = preview ? "#" : esc(safeUrl(c.url) || "#");
    const font = FONTS[c.font];

    let label = c.uppercase ? c.text.toUpperCase() : c.text;
    label = esc(label);
    if (c.icon) {
      const icon = esc(c.icon);
      label = c.iconPos === "left" ? `${icon}&nbsp;&nbsp;${label}` : `${label}&nbsp;&nbsp;${icon}`;
    }

    const bgColor = c.fill === "none" ? "transparent" : c.bg;
    const a = [
      `display:${c.full ? "block" : "inline-block"}`,
      `padding:${c.padY}px ${c.padX}px`,
      `font-family:${font}`,
      `font-size:${c.size}px`,
      `font-weight:${c.weight}`,
      "line-height:1.2",
      `color:${c.color}`,
      "text-decoration:none",
      "text-align:center",
      `background-color:${bgColor}`,
    ];
    if (c.fill === "gradient") {
      a.push(`background-image:linear-gradient(${c.gradDir},${c.bg},${c.bg2})`);
    }
    if (c.bw > 0) {
      const spec = `${c.bw}px ${c.bs} ${c.bcSame ? c.color : c.bc}`;
      if (c.bt && c.br && c.bb && c.bl) a.push(`border:${spec}`);
      else {
        if (c.bt) a.push(`border-top:${spec}`);
        if (c.br) a.push(`border-right:${spec}`);
        if (c.bb) a.push(`border-bottom:${spec}`);
        if (c.bl) a.push(`border-left:${spec}`);
      }
    }
    if (c.radius > 0) a.push(`border-radius:${c.radius}px`);
    if (c.spacing > 0) a.push(`letter-spacing:${c.spacing}px`);
    if (c.shOn) {
      a.push(`box-shadow:${c.shX}px ${c.shY}px ${c.shBlur}px ${c.shSpread}px ${rgba(c.shColor, c.shAlpha)}`);
    }

    // Ein einzelner, gestylter Link in einem Absatz – keine Tabellen.
    // Die Ausrichtung übernimmt das umgebende div (text-align).
    return (
      `<div style="text-align:${c.align};margin:6px 0;">` +
      `<a href="${href}" target="_blank" rel="noopener" style="${a.join(";")};">${label}</a>` +
      `</div>`
    );
  }

  function buildPlainText(cfg) {
    const c = normalize(cfg);
    return `${c.text}: ${safeUrl(c.url) || ""}`;
  }

  // ---------------------------------------------------------------- Vorlagen
  const P = (categoryKey, id, name, cfg) => ({ categoryKey, cat: categoryKey, id, name, cfg });

  const PRESETS = [
    // Einfarbig
    P("solid", "blau", "Blue", { text: "Discover now", bg: "#2563eb", radius: 6 }),
    P("solid", "gruen", "Green", { text: "Try for free", bg: "#16a34a", radius: 8 }),
    P("solid", "orange", "Orange", { text: "Get the offer", bg: "#f97316", radius: 4 }),
    P("solid", "rot", "Red", { text: "Act now", bg: "#dc2626", radius: 6 }),
    P("solid", "schwarz", "Black, square", { text: "Learn more", bg: "#111827", radius: 0, uppercase: true, spacing: 1, padX: 32 }),
    P("solid", "pill", "Purple pill", { text: "Let's go", bg: "#7c3aed", radius: 50, padX: 34 }),
    P("solid", "grau", "Light gray", { text: "View overview", bg: "#e5e7eb", color: "#111827", radius: 6 }),
    P("solid", "3d", "Hard shadow", { text: "Get started", bg: "#2563eb", radius: 8, shOn: true, shX: 0, shY: 4, shBlur: 0, shSpread: 0, shAlpha: 30 }),
    P("solid", "weich", "Soft shadow", { text: "Get started", bg: "#16a34a", radius: 8, shOn: true, shX: 0, shY: 6, shBlur: 16, shSpread: 0, shAlpha: 30 }),

    // Verlauf
    P("gradient", "sunset", "Sunset", { text: "Book now", fill: "gradient", bg: "#f12711", bg2: "#f5af19", gradDir: "to right", radius: 8, bc: "#f12711" }),
    P("gradient", "ozean", "Ocean", { text: "Learn more", fill: "gradient", bg: "#0ea5e9", bg2: "#2563eb", gradDir: "to bottom", radius: 6 }),
    P("gradient", "berry", "Berry", { text: "Get it now", fill: "gradient", bg: "#7c3aed", bg2: "#db2777", gradDir: "135deg", radius: 50, padX: 34 }),
    P("gradient", "minze", "Mint", { text: "Try it out", fill: "gradient", bg: "#059669", bg2: "#34d399", gradDir: "to right", radius: 6 }),

    // Outline
    P("outline", "o-blau", "Blue outline", { text: "View details", fill: "none", color: "#2563eb", bw: 2, bc: "#2563eb", radius: 6 }),
    P("outline", "o-dunkel", "Pill outline", { text: "Learn more", fill: "none", color: "#111827", bw: 2, bc: "#111827", radius: 50, padX: 32 }),
    P("outline", "o-gestrichelt", "Dashed", { text: "Sign up now", fill: "none", color: "#16a34a", bw: 2, bc: "#16a34a", bs: "dashed", radius: 4 }),
    P("outline", "o-doppelt", "Double border", { text: "View invitation", fill: "none", color: "#7c3aed", bw: 4, bc: "#7c3aed", bs: "double", radius: 4 }),

    // Mit Icon
    P("icon", "i-kaufen", "Buy", { text: "Buy now", icon: "🛒", bg: "#f97316", radius: 6 }),
    P("icon", "i-termin", "Appointment", { text: "Schedule an appointment", icon: "📅", bg: "#2563eb", radius: 6 }),
    P("icon", "i-mail", "Message", { text: "Send a message", icon: "✉", bg: "#0f766e", radius: 6 }),
    P("icon", "i-download", "Download", { text: "Download", icon: "⬇", bg: "#16a34a", radius: 6 }),
    P("icon", "i-anruf", "Call", { text: "Call now", icon: "☎", bg: "#111827", radius: 6 }),
    P("icon", "i-weiter", "Next ➜", { text: "Learn more", icon: "➜", iconPos: "right", bg: "#7c3aed", radius: 50, padX: 32 }),
    P("icon", "i-ok", "Confirm", { text: "Confirm", icon: "✓", bg: "#16a34a", radius: 6 }),
    P("icon", "i-stern", "Rate", { text: "Rate now", icon: "★", bg: "#eab308", color: "#111827", radius: 6 }),

    // Vollbreite
    P("full", "v-blau", "Full width blue", { text: "Confirm appointment", full: true, align: "center", bg: "#2563eb", radius: 6, padY: 14 }),
    P("full", "v-verlauf", "Full width gradient", { text: "Sign up now", icon: "➜", iconPos: "right", full: true, align: "center", fill: "gradient", bg: "#7c3aed", bg2: "#db2777", gradDir: "to right", radius: 8, padY: 14 }),
  ];

  // Localize only built-in content; custom templates and last-used text are user data.
  function localize(getMessage) {
    DEFAULTS.text = getMessage("defaultText");
    for (const preset of PRESETS) {
      const key = "preset_" + preset.id.replace(/-/g, "_");
      preset.cat = getMessage("category_" + preset.categoryKey);
      preset.name = getMessage(key + "_name");
      preset.cfg.text = getMessage(key + "_text");
    }
  }

  const ICONS = ["✓", "✔", "➜", "➤", "▶", "★", "♥", "✉", "☎", "⬇", "⬆", "🛒", "📅", "🔗", "🎁", "📞", "💬", "🔒", "👉", "✨"];

  return { FONTS, DEFAULTS, PRESETS, ICONS, localize, normalize, buildHtml, buildPlainText, safeUrl, esc };
})();

if (typeof module !== "undefined") module.exports = CTA;
