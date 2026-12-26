// Halo - screen annotation overlay (dependency-free: Tauri global API + canvas).
const T = window.__TAURI__;
const { getCurrentWindow } = T.window;
const { invoke } = T.core;
const { listen } = T.event;
const { register, unregister } = T.globalShortcut;
const win = getCurrentWindow();

// ───────────────────────── Translations ─────────────────────────
const I18N = {
  en: {
    "tool.pen": "Pen", "tool.marker": "Highlighter", "tool.arrow": "Arrow", "tool.rect": "Rectangle",
    "tool.text": "Text", "tool.step": "Numbered step", "tool.blur": "Hide an area (pixelate)",
    "tool.spotlight": "Spotlight (wheel: size)", "tool.laser": "Laser pointer", "tool.magnifier": "Magnifier (wheel: zoom)",
    "action.draw": "Toggle drawing", "action.laser": "Laser pointer", "action.spotlight": "Spotlight",
    "action.magnifier": "Magnifier", "action.board": "White / black board", "action.capture": "Annotated screenshot",
    "action.quit": "Quit Halo",
    "dock.color": "Color {0}", "dock.size": "Thickness: {0}", "size.0": "thin", "size.1": "medium", "size.2": "thick",
    "fade.on": "Self-erasing strokes: on ({0} s)", "fade.off": "Self-erasing strokes: off",
    "dock.board": "White / black board", "dock.undo": "Undo (Ctrl+Z)", "dock.clear": "Clear all (Del)",
    "dock.capture": "Annotated screenshot", "dock.settings": "Settings", "dock.done": "Done (Esc)",
    "dock.label": "Annotation tools",
    "panel.settings": "Settings", "panel.shortcuts": "Global shortcuts", "panel.listening": "Press the combination…",
    "panel.display": "Display", "panel.spot": "Spotlight size", "panel.zoom": "Magnifier zoom",
    "panel.fade": "Delay before strokes fade", "panel.halo": "Halo and ripples around the cursor",
    "panel.autostart": "Start Halo with Windows", "panel.screen": "Screen", "panel.screenSel": "Annotated screen",
    "panel.reset": "Restore default shortcuts", "panel.about": "About Halo", "panel.language": "Language",
    "display.item": "Display {0} — {1}×{2}", "secs": "{0} s",
    "about.tag": "Open-source screen annotation", "about.version": "Version", "about.date": "Build date",
    "about.author": "Author", "about.license": "License", "about.back": "Back to settings", "about.close": "Close",
    "toast.shot": "Screenshot copied and saved: {0}", "toast.shotFail": "Capture failed: {0}",
    "toast.zone": "Area too small or capture unavailable",
    "toast.shortcutUnavailable": "Shortcut unavailable: {0}",
    "toast.shortcutNeed": "Add at least Ctrl, Alt or Shift, then a letter, a digit or F1–F12",
    "toast.shortcutDup": "Already used by: {0}", "toast.oneDisplay": "Only one display detected",
    "toast.display": "Display {0}", "toast.startupBlocked": "Blocked by Windows: Settings → Apps → Startup.",
    "toast.startupFail": "Auto-start unavailable: {0}",
  },
  fr: {
    "tool.pen": "Stylo", "tool.marker": "Surligneur", "tool.arrow": "Flèche", "tool.rect": "Rectangle",
    "tool.text": "Texte", "tool.step": "Étape numérotée", "tool.blur": "Masquer une zone (pixelisation)",
    "tool.spotlight": "Spotlight (molette : taille)", "tool.laser": "Pointeur laser", "tool.magnifier": "Loupe (molette : zoom)",
    "action.draw": "Activer / désactiver le dessin", "action.laser": "Pointeur laser", "action.spotlight": "Spotlight",
    "action.magnifier": "Loupe", "action.board": "Tableau blanc / noir", "action.capture": "Capture annotée",
    "action.quit": "Quitter Halo",
    "dock.color": "Couleur {0}", "dock.size": "Épaisseur : {0}", "size.0": "fine", "size.1": "moyenne", "size.2": "épaisse",
    "fade.on": "Traits éphémères : activés ({0} s)", "fade.off": "Traits éphémères : désactivés",
    "dock.board": "Tableau blanc / noir", "dock.undo": "Annuler (Ctrl+Z)", "dock.clear": "Tout effacer (Suppr)",
    "dock.capture": "Capture annotée", "dock.settings": "Réglages", "dock.done": "Terminer (Échap)",
    "dock.label": "Outils d'annotation",
    "panel.settings": "Réglages", "panel.shortcuts": "Raccourcis globaux", "panel.listening": "Appuyez sur la combinaison…",
    "panel.display": "Affichage", "panel.spot": "Taille du spotlight", "panel.zoom": "Zoom de la loupe",
    "panel.fade": "Durée avant effacement des traits", "panel.halo": "Halo et ondes autour du curseur",
    "panel.autostart": "Lancer Halo au démarrage de Windows", "panel.screen": "Écran", "panel.screenSel": "Écran annoté",
    "panel.reset": "Rétablir les raccourcis par défaut", "panel.about": "À propos de Halo", "panel.language": "Langue",
    "display.item": "Écran {0} — {1}×{2}", "secs": "{0} s",
    "about.tag": "Annotation d'écran open source", "about.version": "Version", "about.date": "Date de compilation",
    "about.author": "Auteur", "about.license": "Licence", "about.back": "Retour aux réglages", "about.close": "Fermer",
    "toast.shot": "Capture copiée et enregistrée : {0}", "toast.shotFail": "Capture impossible : {0}",
    "toast.zone": "Zone trop petite ou capture indisponible",
    "toast.shortcutUnavailable": "Raccourci indisponible : {0}",
    "toast.shortcutNeed": "Ajoute au moins Ctrl, Alt ou Maj, puis une lettre, un chiffre ou F1–F12",
    "toast.shortcutDup": "Déjà utilisé par : {0}", "toast.oneDisplay": "Un seul écran détecté",
    "toast.display": "Écran {0}", "toast.startupBlocked": "Bloqué par Windows : Paramètres → Applications → Démarrage.",
    "toast.startupFail": "Démarrage automatique indisponible : {0}",
  },
};
const LANGS = { en: "English", fr: "Français" };
let LANG = "en";
const t = (key, ...args) => {
  let s = I18N[LANG]?.[key] ?? I18N.en[key] ?? key;
  args.forEach((a, i) => { s = s.replace(`{${i}}`, a); });
  return s;
};

// ───────────────────────── Constants ─────────────────────────
const INK_TOOLS = ["pen", "marker", "arrow", "rect", "text", "step", "blur"];
const POINTER_TOOLS = ["spotlight", "laser", "magnifier"];
const TOOLS = [
  ["pen", "1", '<path d="M4 20l1-4L16.5 4.5a2 2 0 013 3L8 19l-4 1z"/>'],
  ["marker", "2", '<path d="M9 3l6 6-7 7H4v-4l5-9zM4 21h16"/>'],
  ["arrow", "3", '<path d="M5 19L19 5M9 5h10v10"/>'],
  ["rect", "4", '<rect x="4" y="6" width="16" height="12" rx="1.5"/>'],
  ["text", "5", '<path d="M5 6V4h14v2M12 4v16M9 20h6"/>'],
  ["step", "6", '<circle cx="12" cy="12" r="8"/><path d="M10.5 10.5L12.5 9v6"/>'],
  ["blur", "7", '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>'],
  ["spotlight", "8", '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>'],
  ["laser", "9", '<circle cx="12" cy="12" r="2.5"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>'],
  ["magnifier", "0", '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5M10.5 8v5M8 10.5h5"/>'],
];
const KEY_TO_TOOL = Object.fromEntries(TOOLS.map(([id, key]) => [key, id]));
const WIDTHS = [3, 5, 9];
const FONT_SIZES = [20, 28, 42];
const STEP_RADIUS = [13, 17, 24];
const COLORS = ["#ff4d3d", "#ffc247", "#3ddc84", "#3fa7ff", "#ffffff"];
const FADE_MS = 900;       // final fade-out duration of self-erasing strokes
const LASER_MS = 700;      // laser trail persistence

const ACTIONS = {
  draw: "Ctrl+Shift+Space",
  laser: "Ctrl+Shift+L",
  spotlight: "Ctrl+Shift+S",
  magnifier: "Ctrl+Shift+M",
  board: "Ctrl+Shift+W",
  capture: "Ctrl+Shift+P",
  quit: "Ctrl+Shift+Q",
};

// ───────────────────────── Settings (persisted) ─────────────────────────
const DEFAULTS = {
  lang: "en", shortcuts: { ...ACTIONS },
  spotRadius: 140, zoom: 2, fadeSecs: 5, fadeOn: false, halo: false, width: 1,
};
function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem("halo.settings") || "{}");
    const sc = { ...DEFAULTS.shortcuts, ...(s.shortcuts || {}) };
    for (const k in sc) sc[k] = sc[k].replace("CommandOrControl", "Ctrl");
    return { ...DEFAULTS, ...s, lang: LANGS[s.lang] ? s.lang : "en", shortcuts: sc };
  } catch { return { ...DEFAULTS, shortcuts: { ...DEFAULTS.shortcuts } }; }
}
const S = loadSettings();
LANG = S.lang;
const saveSettings = () => { try { localStorage.setItem("halo.settings", JSON.stringify(S)); } catch {} };

// ───────────────────────── State ─────────────────────────
const state = {
  drawing: false, tool: "pen", lastInk: "pen", color: COLORS[0],
  strokes: [], current: null,
  mouse: { x: 0, y: 0 }, hasMouse: false, btn: { l: false, r: false },
  trail: [], ripples: [], snap: null, board: "none",
};
let textEl = null, capturing = null, snapping = false;

const $ = (id) => document.getElementById(id);
const ink = $("ink"), fx = $("fx"), dock = $("dock"), panel = $("panel"), toastEl = $("toast");
const ictx = ink.getContext("2d"), fctx = fx.getContext("2d");
const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const icon = (paths) => `<svg viewBox="0 0 24 24">${paths}</svg>`;

// ───────────────────────── Toast ─────────────────────────
let toastTimer;
function toast(msg, ms = 3200) {
  toastEl.textContent = msg; toastEl.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (toastEl.hidden = true), ms);
}

// ───────────────────────── Canvas / rendering ─────────────────────────
let dirtyInk = true, scheduled = false;
function request(inkChanged = false) {
  if (inkChanged) dirtyInk = true;
  if (scheduled) return;
  scheduled = true; requestAnimationFrame(frame);
}
function resize() {
  const dpr = window.devicePixelRatio || 1;
  for (const c of [ink, fx]) { c.width = Math.round(innerWidth * dpr); c.height = Math.round(innerHeight * dpr); }
  ictx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  request(true);
}
addEventListener("resize", resize);

function normRect(pts) {
  const a = pts[0], b = pts[pts.length - 1];
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(b.x - a.x), h: Math.abs(b.y - a.y) };
}
const lum = (hex) => { const n = parseInt(hex.slice(1), 16); return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255); };
const fontOf = (size) => `700 ${size}px "Segoe UI", system-ui, sans-serif`;

function paint(ctx, s, alpha = 1) {
  ctx.save();
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.strokeStyle = s.color; ctx.fillStyle = s.color;
  ctx.globalAlpha = alpha;
  const a = s.pts?.[0], b = s.pts?.[s.pts.length - 1];
  switch (s.tool) {
    case "pen":
    case "marker": {
      if (s.tool === "marker") { ctx.globalAlpha = alpha * 0.38; ctx.lineWidth = s.w * 5; ctx.lineCap = "butt"; }
      else ctx.lineWidth = s.w;
      if (s.tool === "pen" && s.pressure && s.pts.length > 1) {
        // Stylus: thickness follows pressure.
        for (let i = 1; i < s.pts.length; i++) {
          ctx.lineWidth = s.w * (0.25 + 1.5 * s.pts[i].p);
          ctx.beginPath(); ctx.moveTo(s.pts[i - 1].x, s.pts[i - 1].y); ctx.lineTo(s.pts[i].x, s.pts[i].y); ctx.stroke();
        }
      } else {
        ctx.beginPath(); ctx.moveTo(a.x, a.y);
        for (let i = 1; i < s.pts.length - 1; i++) {
          const m = { x: (s.pts[i].x + s.pts[i + 1].x) / 2, y: (s.pts[i].y + s.pts[i + 1].y) / 2 };
          ctx.quadraticCurveTo(s.pts[i].x, s.pts[i].y, m.x, m.y);
        }
        ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      break;
    }
    case "rect": {
      // Rounded corners: radius grows a little with thickness, never more than half the smaller side.
      const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y), w = Math.abs(b.x - a.x), hgt = Math.abs(b.y - a.y);
      const r = Math.min(10 + s.w * 2, w / 2, hgt / 2);
      ctx.lineWidth = s.w; ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, hgt, r);
      else {                                                         // fallback for older WebViews
        ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hgt, r); ctx.arcTo(x + w, y + hgt, x, y + hgt, r);
        ctx.arcTo(x, y + hgt, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
      }
      ctx.stroke();
      break;
    }
    case "arrow": {
      // Sharp arrow: narrow head with a slight notch; the shaft stops at the notch so nothing blunts the tip.
      const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
      if (len < 2) break;
      const ux = dx / len, uy = dy / len;                         // direction
      const head = Math.min(18 + s.w * 3, len * 0.7);             // head length
      const half = 0.3;                                           // half-angle (~17 degrees)
      const barb = head / Math.cos(half);
      const notch = { x: b.x - ux * head * 0.78, y: b.y - uy * head * 0.78 };
      ctx.lineWidth = s.w; ctx.lineCap = "butt";
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(notch.x, notch.y); ctx.stroke();
      const ang = Math.atan2(dy, dx);
      ctx.beginPath(); ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - barb * Math.cos(ang - half), b.y - barb * Math.sin(ang - half));
      ctx.lineTo(notch.x, notch.y);
      ctx.lineTo(b.x - barb * Math.cos(ang + half), b.y - barb * Math.sin(ang + half));
      ctx.closePath(); ctx.fill();
      break;
    }
    case "text":
      ctx.font = fontOf(s.size); ctx.textBaseline = "top";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,.55)"; ctx.strokeText(s.text, s.x, s.y);
      ctx.fillText(s.text, s.x, s.y);
      break;
    case "step": {
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = lum(s.color) > 150 ? "#1d1b19" : "#ffffff";
      ctx.font = fontOf(Math.round(s.r * 1.15)); ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(s.n), s.x, s.y + 1);
      break;
    }
    case "blur": {
      if (s.cache) { ctx.imageSmoothingEnabled = false; ctx.drawImage(s.cache, 0, 0, s.cache.width, s.cache.height, s.r.x, s.r.y, s.r.w, s.r.h); }
      else { const r = normRect(s.pts); ctx.setLineDash([6, 4]); ctx.lineWidth = 1.5; ctx.strokeStyle = "#fff"; ctx.strokeRect(r.x, r.y, r.w, r.h); }
      break;
    }
  }
  ctx.restore();
}

function renderInk(now) {
  ictx.clearRect(0, 0, innerWidth, innerHeight);
  state.strokes = state.strokes.filter((s) => !(s.fadeAt && now - s.fadeAt > FADE_MS));
  for (const s of state.strokes) {
    const a = s.fadeAt ? 1 - Math.min(1, Math.max(0, (now - s.fadeAt) / FADE_MS)) : 1;
    paint(ictx, s, a);
  }
  if (state.current) paint(ictx, state.current, 1);
}

function renderFx(now) {
  fctx.clearRect(0, 0, innerWidth, innerHeight);
  const { x, y } = state.mouse, tool = state.tool;

  // Spotlight: dimmed screen with a lit disc under the cursor.
  if (tool === "spotlight" && state.hasMouse) {
    const r = S.spotRadius;
    fctx.fillStyle = "rgba(0,0,0,0.72)"; fctx.fillRect(0, 0, innerWidth, innerHeight);
    fctx.globalCompositeOperation = "destination-out";
    const g = fctx.createRadialGradient(x, y, r * 0.85, x, y, r);
    g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(1, "rgba(0,0,0,0)");
    fctx.fillStyle = g; fctx.beginPath(); fctx.arc(x, y, r, 0, Math.PI * 2); fctx.fill();
    fctx.globalCompositeOperation = "source-over";
  }

  // Magnifier: frozen screen image, enlarged around the cursor.
  if (tool === "magnifier" && state.snap && state.hasMouse) {
    const r = 120, z = S.zoom, k = state.snap.width / innerWidth, d = window.devicePixelRatio || 1, sw = (2 * r) / z;
    fctx.save(); fctx.beginPath(); fctx.arc(x, y, r, 0, Math.PI * 2); fctx.clip();
    fctx.fillStyle = "#000"; fctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    fctx.drawImage(state.snap, (x - sw / 2) * k, (y - sw / 2) * k, sw * k, sw * k, x - r, y - r, 2 * r, 2 * r);
    fctx.drawImage(ink, (x - sw / 2) * d, (y - sw / 2) * d, sw * d, sw * d, x - r, y - r, 2 * r, 2 * r);
    fctx.restore();
    fctx.lineWidth = 3; fctx.strokeStyle = "#ffc247"; fctx.beginPath(); fctx.arc(x, y, r, 0, Math.PI * 2); fctx.stroke();
  }

  // Laser: glowing dot + self-fading trail.
  if (tool === "laser") {
    state.trail = state.trail.filter((p) => now - p.t < LASER_MS);
    fctx.lineCap = "round"; fctx.strokeStyle = state.color;
    for (let i = 1; i < state.trail.length; i++) {
      const k = 1 - (now - state.trail[i].t) / LASER_MS;
      fctx.globalAlpha = Math.max(0, k); fctx.lineWidth = 2 + 6 * k;
      fctx.beginPath(); fctx.moveTo(state.trail[i - 1].x, state.trail[i - 1].y); fctx.lineTo(state.trail[i].x, state.trail[i].y); fctx.stroke();
    }
    fctx.globalAlpha = 1;
    if (state.hasMouse) {
      const g = fctx.createRadialGradient(x, y, 0, x, y, 18);
      g.addColorStop(0, "#ffffff"); g.addColorStop(0.25, state.color); g.addColorStop(1, "rgba(255,0,0,0)");
      fctx.fillStyle = g; fctx.beginPath(); fctx.arc(x, y, 18, 0, Math.PI * 2); fctx.fill();
    }
  }

  // Cursor halo.
  if (S.halo && state.hasMouse && tool !== "laser") {
    fctx.beginPath(); fctx.arc(x, y, 26, 0, Math.PI * 2);
    fctx.fillStyle = "rgba(255,194,71,.18)"; fctx.fill();
    fctx.lineWidth = 3; fctx.strokeStyle = "rgba(255,194,71,.9)"; fctx.stroke();
  }

  // Click ripples.
  state.ripples = state.ripples.filter((r) => now - r.t < 520);
  for (const r of state.ripples) {
    const k = (now - r.t) / 520;
    fctx.globalAlpha = 1 - k; fctx.lineWidth = 4 * (1 - k) + 1; fctx.strokeStyle = r.color;
    fctx.beginPath(); fctx.arc(r.x, r.y, 12 + 50 * k, 0, Math.PI * 2); fctx.stroke();
  }
  fctx.globalAlpha = 1;
}

function animating(now) {
  return state.strokes.some((s) => s.fadeAt) || state.ripples.length > 0 ||
    (state.tool === "laser" && state.trail.length > 0 && now - state.trail[state.trail.length - 1].t < LASER_MS + 50);
}
function frame(now) {
  scheduled = false;
  if (dirtyInk || state.strokes.some((s) => s.fadeAt)) { renderInk(now); dirtyInk = false; }
  renderFx(now);
  if (animating(now)) request();
}

// ───────────────────────── Annotations ─────────────────────────
const nextStep = () => 1 + state.strokes.reduce((m, s) => (s.tool === "step" ? Math.max(m, s.n) : m), 0);

function pushStroke(s) {
  if (S.fadeOn && s.tool !== "blur") s.fadeAt = performance.now() + S.fadeSecs * 1000;
  state.strokes.push(s); request(true);
}
function makeBlurCache(s) {
  const r = normRect(s.pts);
  if (r.w < 6 || r.h < 6 || !state.snap) return false;
  const k = state.snap.width / innerWidth, bs = 10;
  const tw = Math.max(1, Math.round(r.w / bs)), th = Math.max(1, Math.round(r.h / bs));
  const c = document.createElement("canvas"); c.width = tw; c.height = th;
  c.getContext("2d").drawImage(state.snap, r.x * k, r.y * k, r.w * k, r.h * k, 0, 0, tw, th);
  s.cache = c; s.r = r; return true;
}

function openText(p) {
  commitText();
  const size = FONT_SIZES[S.width];
  const el = h("input", "textbox");
  el.type = "text"; el.style.left = p.x - 8 + "px"; el.style.top = p.y - 4 + "px";
  el.style.font = fontOf(size); el.style.color = state.color;
  el.dataset.x = p.x; el.dataset.y = p.y; el.dataset.size = size;
  el.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); commitText(); }
    else if (e.key === "Escape") { e.preventDefault(); const t0 = textEl; textEl = null; t0?.remove(); }
  });
  el.addEventListener("blur", () => commitText());
  document.body.appendChild(el); textEl = el;
  setTimeout(() => el.focus(), 0);
}
function commitText() {
  const el = textEl; if (!el) return;
  textEl = null;
  const text = el.value.trim();
  const s = { tool: "text", text, x: +el.dataset.x, y: +el.dataset.y, size: +el.dataset.size, color: state.color };
  el.remove();
  if (text) pushStroke(s);
}

// ───────────────────────── Input (drawing mode) ─────────────────────────
function ripple(x, y, color) { if (S.halo) { state.ripples.push({ x, y, t: performance.now(), color }); request(); } }

ink.addEventListener("pointerdown", (e) => {
  if (!state.drawing) return;
  e.preventDefault();
  ripple(e.clientX, e.clientY, e.button === 2 ? "#3fa7ff" : "#ffc247");
  const p = { x: e.clientX, y: e.clientY }, tool = state.tool;
  if (tool === "text") return openText(p);
  if (tool === "step") return pushStroke({ tool: "step", x: p.x, y: p.y, n: nextStep(), r: STEP_RADIUS[S.width], color: state.color });
  if (!INK_TOOLS.includes(tool)) return;
  ink.setPointerCapture(e.pointerId);
  const pen = e.pointerType === "pen";
  state.current = { tool, color: state.color, w: WIDTHS[S.width], pressure: pen, pts: [{ ...p, p: pen ? e.pressure : 0.5 }] };
});
ink.addEventListener("pointermove", (e) => {
  state.mouse = { x: e.clientX, y: e.clientY }; state.hasMouse = true;
  if (state.tool === "laser") state.trail.push({ x: e.clientX, y: e.clientY, t: performance.now() });
  const c = state.current;
  if (c) {
    const pt = { x: e.clientX, y: e.clientY, p: e.pointerType === "pen" ? e.pressure : 0.5 };
    if (c.tool === "pen" || c.tool === "marker") c.pts.push(pt); else c.pts[1] = pt;
    request(true);
  } else request();
});
ink.addEventListener("pointerup", () => {
  const c = state.current; state.current = null;
  if (c && c.pts.length > 1) {
    if (c.tool === "blur") { if (makeBlurCache(c)) pushStroke(c); else { toast(t("toast.zone")); request(true); } }
    else pushStroke(c);
  } else request(true);
});
addEventListener("wheel", (e) => {
  if (!state.drawing) return;
  const dir = -Math.sign(e.deltaY);
  if (state.tool === "spotlight") S.spotRadius = Math.min(500, Math.max(50, S.spotRadius + dir * 12));
  else if (state.tool === "magnifier") S.zoom = Math.min(5, Math.max(1.5, S.zoom + dir * 0.25));
  else return;
  saveSettings(); request();
}, { passive: true });

// Global cursor feed (Rust): effects keep working while clicks pass through the overlay.
listen("cursor", ({ payload: c }) => {
  if (state.drawing) return;                       // while drawing, pointer events are authoritative
  state.mouse = { x: c.x, y: c.y }; state.hasMouse = true;
  const pressed = (c.l && !state.btn.l) ? "#ffc247" : (c.r && !state.btn.r) ? "#3fa7ff" : null;
  state.btn = { l: c.l, r: c.r };
  if (pressed) ripple(c.x, c.y, pressed);
  if (state.tool === "laser") state.trail.push({ x: c.x, y: c.y, t: performance.now() });
  if (POINTER_TOOLS.includes(state.tool) || S.halo || pressed) request();
});

// ───────────────────────── Screen capture ─────────────────────────
async function takeSnapshot() {
  if (snapping) return; snapping = true;
  try {
    const b64 = await invoke("capture_screen");
    const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
    state.snap = img;
  } catch (err) { state.snap = null; toast(t("toast.shotFail", err)); }
  finally {
    snapping = false;
    await win.setIgnoreCursorEvents(!state.drawing);
    if (state.drawing) await win.setFocus();
    request();
  }
}

async function screenshot() {
  try {
    const W = ink.width, H = ink.height;
    const out = document.createElement("canvas"); out.width = W; out.height = H;
    const c = out.getContext("2d");
    if (state.board !== "none") { c.fillStyle = state.board === "white" ? "#fff" : "#141414"; c.fillRect(0, 0, W, H); }
    else {
      const b64 = await invoke("capture_screen");
      const img = new Image(); img.src = "data:image/png;base64," + b64; await img.decode();
      c.drawImage(img, 0, 0, W, H);
      await win.setIgnoreCursorEvents(!state.drawing);
    }
    renderInk(performance.now());                  // up-to-date state (self-erasing strokes included)
    c.drawImage(ink, 0, 0);
    const d = new Date(), pad = (n) => String(n).padStart(2, "0");
    const name = `halo-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.png`;
    const path = await invoke("save_and_copy", { pngBase64: out.toDataURL("image/png").split(",")[1], name });
    toast(t("toast.shot", path), 4500);
  } catch (err) { toast(t("toast.shotFail", err)); }
  finally { if (state.drawing) await win.setFocus(); }
}

// ───────────────────────── Tools / modes ─────────────────────────
async function setTool(tool) {
  commitText();
  state.tool = tool; if (INK_TOOLS.includes(tool)) state.lastInk = tool;
  state.trail = []; document.body.dataset.tool = tool; updateDock();
  request(true);
  if (tool === "magnifier" || tool === "blur") await takeSnapshot();
}
const toggleTool = (tool) => setTool(state.tool === tool ? state.lastInk : tool);

async function setDrawing(on) {
  if (!on) {
    commitText(); panel.hidden = true;
    if (state.board !== "none") { state.board = "none"; state.strokes = []; applyBoard(); }   // whatever was drawn on the board is discarded
  }
  state.drawing = on;
  document.body.classList.toggle("drawing", on);
  dock.hidden = !on;
  await win.setIgnoreCursorEvents(!on);
  if (on) await win.setFocus();
  request(true);
}

function applyBoard() {
  document.body.classList.toggle("board-white", state.board === "white");
  document.body.classList.toggle("board-black", state.board === "black");
  updateDock();
}
function cycleBoard() {
  state.board = { none: "white", white: "black", black: "none" }[state.board];
  applyBoard(); request(true);
}

async function nextMonitor() {
  const list = await invoke("list_monitors");
  if (list.length < 2) return toast(t("toast.oneDisplay"));
  const cur = await invoke("current_monitor_index");
  await moveMonitor((cur + 1) % list.length);
}
async function moveMonitor(i) {
  await invoke("move_to_monitor", { index: i });
  state.strokes = []; state.snap = null; state.hasMouse = false;
  await new Promise((r) => setTimeout(r, 300));    // let the window finish resizing
  if (state.tool === "magnifier" || state.tool === "blur") await takeSnapshot();
  request(true); toast(t("toast.display", i + 1));
}

async function run(action) {
  switch (action) {
    case "draw": return setDrawing(!state.drawing);
    case "laser": case "spotlight": case "magnifier": return toggleTool(action);
    case "board": if (!state.drawing) await setDrawing(true); return cycleBoard();
    case "capture": return screenshot();
    case "next_monitor": return nextMonitor();
    case "settings": if (!state.drawing) await setDrawing(true); return toggleSettings(true);
    case "about": if (!state.drawing) await setDrawing(true); return showAbout();
    case "quit": return win.close();
  }
}
listen("menu", ({ payload }) => run(payload));

// ───────────────────────── Toolbar ─────────────────────────
const btn = (html, title, onclick, cls) => {
  const b = h("button", cls || "", html); b.title = title; b.setAttribute("aria-label", title); b.addEventListener("click", onclick); return b;
};
let toolBtns = {}, sizeBtn, fadeBtn, boardBtn;

function buildDock() {
  dock.innerHTML = ""; toolBtns = {};
  dock.setAttribute("aria-label", t("dock.label"));
  const r1 = h("div", "row"), r2 = h("div", "row");
  TOOLS.forEach(([id, key, paths], i) => {
    if (i === 7) r1.appendChild(h("span", "sep"));
    const b = btn(icon(paths), `${t("tool." + id)} (${key})`, () => setTool(id));
    toolBtns[id] = b; r1.appendChild(b);
  });

  const colors = h("div", "colors");
  COLORS.forEach((c) => {
    const b = btn("", t("dock.color", c), () => { state.color = c; updateDock(); request(true); });
    b.style.background = c; b.dataset.color = c; colors.appendChild(b);
  });
  r2.appendChild(colors); r2.appendChild(h("span", "sep"));

  sizeBtn = btn("", "", () => { S.width = (S.width + 1) % 3; saveSettings(); updateDock(); });
  fadeBtn = btn(icon('<path d="M7 3h10M7 21h10M8 3v3l4 6 4-6V3M8 21v-3l4-6 4 6v3"/>'), "", () => { S.fadeOn = !S.fadeOn; saveSettings(); updateDock(); });
  r2.append(sizeBtn, fadeBtn, h("span", "sep"));

  boardBtn = btn(icon('<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M8 21l4-4 4 4"/>'), t("dock.board"), () => { cycleBoard(); });
  r2.append(
    btn(icon('<path d="M9 7L4 12l5 5M4 12h10a6 6 0 010 8"/>'), t("dock.undo"), undo),
    btn(icon('<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>'), t("dock.clear"), clearAll),
    boardBtn,
    btn(icon('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'), t("dock.capture"), screenshot),
    btn(icon('<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>'), t("dock.settings"), () => toggleSettings()),
    h("span", "sep"),
    btn(icon('<path d="M5 12l5 5 9-10"/>'), t("dock.done"), () => setDrawing(false)),
  );
  dock.append(r1, r2);
}
function updateDock() {
  for (const [id, b] of Object.entries(toolBtns)) b.classList.toggle("active", id === state.tool);
  dock.querySelectorAll(".colors button").forEach((b) => b.classList.toggle("active", b.dataset.color === state.color));
  const r = [3, 5, 8][S.width];
  sizeBtn.innerHTML = icon(`<circle cx="12" cy="12" r="${r}" fill="currentColor"/>`);
  sizeBtn.title = t("dock.size", t("size." + S.width));
  sizeBtn.setAttribute("aria-label", sizeBtn.title);
  fadeBtn.classList.toggle("active", S.fadeOn);
  fadeBtn.title = S.fadeOn ? t("fade.on", S.fadeSecs) : t("fade.off");
  fadeBtn.setAttribute("aria-label", fadeBtn.title);
  boardBtn.classList.toggle("active", state.board !== "none");
}
const undo = () => { state.strokes.pop(); request(true); };
const clearAll = () => { state.strokes = []; request(true); };

// ───────────────────────── Settings ─────────────────────────
const prettyAccel = (a) => {
  if (LANG === "fr") a = a.replace("Shift", "Maj").replace("Space", "Espace");
  return a.replace(/\+/g, " + ");
};
function accelFromEvent(e) {
  const mods = [];
  if (e.ctrlKey) mods.push("Ctrl");
  if (e.altKey) mods.push("Alt");
  if (e.shiftKey) mods.push("Shift");
  let k = e.code;
  if (/^Key[A-Z]$/.test(k)) k = k.slice(3);
  else if (/^Digit\d$/.test(k)) k = k.slice(5);
  else if (/^F\d{1,2}$/.test(k) || k === "Space") { /* as is */ }
  else if (k.startsWith("Arrow")) k = k.slice(5);
  else return null;
  return mods.length ? [...mods, k].join("+") : null;
}
async function bindShortcut(action, accel, previous) {
  try {
    if (previous && previous !== accel) await unregister(previous).catch(() => {});
    await register(accel, (ev) => { if (ev.state === "Pressed") run(action); });
    S.shortcuts[action] = accel; saveSettings(); return true;
  } catch {
    toast(t("toast.shortcutUnavailable", prettyAccel(accel)));
    if (previous && previous !== accel) { try { await register(previous, (ev) => { if (ev.state === "Pressed") run(action); }); } catch {} }
    return false;
  }
}

async function setLanguage(lang) {
  LANG = S.lang = lang; saveSettings();
  document.documentElement.lang = lang;
  panel.setAttribute("aria-label", t("panel.settings"));
  buildDock(); updateDock();
  try { await invoke("set_tray_language", { lang }); } catch {}
  renderPanel();
}

async function renderPanel() {
  panel.innerHTML = "";
  panel.append(h("h2", "", t("panel.shortcuts")));
  for (const action of Object.keys(ACTIONS)) {
    const line = h("div", "line"); line.append(h("span", "", t("action." + action)));
    const b = h("button", "keybtn" + (capturing === action ? " listening" : ""), capturing === action ? t("panel.listening") : prettyAccel(S.shortcuts[action]));
    b.addEventListener("click", () => { capturing = capturing === action ? null : action; renderPanel(); });
    line.append(b); panel.append(line);
  }

  panel.append(h("h2", "", t("panel.display")));
  const range = (label, min, max, step, get, set) => {
    const line = h("div", "line"); line.append(h("span", "", label));
    const i = h("input"); i.type = "range"; i.min = min; i.max = max; i.step = step; i.value = get();
    i.addEventListener("input", () => { set(+i.value); saveSettings(); request(); });
    line.append(i); panel.append(line);
  };
  range(t("panel.spot"), 60, 400, 10, () => S.spotRadius, (v) => (S.spotRadius = v));
  range(t("panel.zoom"), 1.5, 5, 0.25, () => S.zoom, (v) => (S.zoom = v));

  const fade = h("div", "line"); fade.append(h("span", "", t("panel.fade")));
  const sel = h("select");
  [3, 5, 8, 15].forEach((s) => sel.append(new Option(t("secs", s), s, false, s === S.fadeSecs)));
  sel.addEventListener("change", () => { S.fadeSecs = +sel.value; saveSettings(); updateDock(); });
  fade.append(sel); panel.append(fade);

  const check = (label, checked, onchange) => {
    const line = h("div", "line"); line.append(h("span", "", label));
    const i = h("input"); i.type = "checkbox"; i.checked = checked; i.addEventListener("change", () => onchange(i.checked));
    line.append(i); panel.append(line); return i;
  };
  check(t("panel.halo"), S.halo, (v) => { S.halo = v; saveSettings(); request(); });
  const auto = check(t("panel.autostart"), false, async (v) => {
    try {
      if ((await invoke("startup_state")) === "unpackaged") {
        await (v ? T.autostart.enable() : T.autostart.disable());      // classic install
      } else {
        const r = await invoke("startup_set", { enable: v });           // MSIX install
        if (v && r !== "enabled") { auto.checked = false; toast(t("toast.startupBlocked")); }
      }
    } catch (e) { auto.checked = false; toast(t("toast.startupFail", e)); }
  });
  try {
    const mode = await invoke("startup_state");
    auto.checked = mode === "unpackaged" ? await T.autostart.isEnabled() : mode === "enabled";
  } catch {}

  const lang = h("div", "line"); lang.append(h("span", "", t("panel.language")));
  const ls = h("select");
  Object.entries(LANGS).forEach(([code, name]) => ls.append(new Option(name, code, false, code === LANG)));
  ls.addEventListener("change", () => setLanguage(ls.value));
  lang.append(ls); panel.append(lang);

  try {
    const list = await invoke("list_monitors"), cur = await invoke("current_monitor_index");
    if (list.length > 1) {
      panel.append(h("h2", "", t("panel.screen")));
      const line = h("div", "line"); line.append(h("span", "", t("panel.screenSel")));
      const m = h("select");
      list.forEach(([w, hh], i) => m.append(new Option(t("display.item", i + 1, w, hh), i, false, i === cur)));
      m.addEventListener("change", () => moveMonitor(+m.value));
      line.append(m); panel.append(line);
    }
  } catch {}

  const reset = h("button", "link", t("panel.reset"));
  reset.addEventListener("click", async () => {
    for (const [a, def] of Object.entries(ACTIONS)) await bindShortcut(a, def, S.shortcuts[a]);
    renderPanel();
  });
  const about = h("button", "link", t("panel.about"));
  about.addEventListener("click", showAbout);
  panel.append(reset, about);
}
function toggleSettings(force) {
  const show = force ?? panel.hidden;
  panel.hidden = !show; capturing = null;
  if (show) renderPanel();
}

// ───────────────────────── About ─────────────────────────
function showAbout() { panel.hidden = false; capturing = null; renderAbout(); }

async function renderAbout() {
  panel.innerHTML = "";
  let info = { name: "Halo", version: "?", author: "Sébastien Roux", build_date: "", license: "MIT" };
  try { info = { ...info, ...(await invoke("about_info")) }; } catch {}
  const date = info.build_date
    ? new Date(info.build_date + "T00:00:00Z").toLocaleDateString(LANG === "fr" ? "fr-FR" : "en-GB", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
    : "—";

  const box = h("div", "about");
  box.append(h("div", "about-logo"));
  const title = h("h1"); title.textContent = info.name; box.append(title);
  const tag = h("p", "about-tag"); tag.textContent = t("about.tag"); box.append(tag);

  const list = h("dl");
  for (const [label, value] of [
    [t("about.version"), info.version],
    [t("about.date"), date],
    [t("about.author"), info.author],
    [t("about.license"), info.license],
  ]) {
    const dt = h("dt"), dd = h("dd");
    dt.textContent = label; dd.textContent = value; list.append(dt, dd);
  }
  box.append(list);

  const copy = h("p", "about-copy"); copy.textContent = `© ${new Date().getFullYear()} ${info.author}`; box.append(copy);
  const back = h("button", "link", t("about.back")); back.addEventListener("click", () => renderPanel());
  const close = h("button", "link", t("about.close")); close.addEventListener("click", () => toggleSettings(false));
  box.append(back, close);
  panel.append(box);
}

// ───────────────────────── Keyboard ─────────────────────────
addEventListener("keydown", async (e) => {
  if (capturing) {
    e.preventDefault(); e.stopPropagation();
    if (e.key === "Escape") { capturing = null; return renderPanel(); }
    if (["Control", "Shift", "Alt", "Meta"].includes(e.key)) return;
    const accel = accelFromEvent(e);
    if (!accel) return toast(t("toast.shortcutNeed"));
    const dup = Object.entries(S.shortcuts).find(([a, v]) => a !== capturing && v === accel);
    const action = capturing; capturing = null;
    if (dup) toast(t("toast.shortcutDup", t("action." + dup[0]))); else await bindShortcut(action, accel, S.shortcuts[action]);
    return renderPanel();
  }
  if (!state.drawing) return;
  const tag = e.target.tagName;
  if (tag === "INPUT" || tag === "SELECT") return;
  if (e.key === "Escape") { if (!panel.hidden) toggleSettings(false); else setDrawing(false); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") undo();
  else if (e.key === "Delete" || e.key === "Backspace") clearAll();
  else if (KEY_TO_TOOL[e.key] && !e.ctrlKey && !e.metaKey && !e.altKey) setTool(KEY_TO_TOOL[e.key]);
});

// ───────────────────────── Startup ─────────────────────────
async function boot() {
  document.documentElement.lang = LANG;
  panel.setAttribute("aria-label", t("panel.settings"));
  buildDock();
  resize();
  document.body.dataset.tool = state.tool;
  updateDock();
  await setDrawing(false);
  try { await invoke("set_tray_language", { lang: LANG }); } catch {}
  for (const [action, accel] of Object.entries(S.shortcuts)) await bindShortcut(action, accel, null);
}
boot();
