// home page: the lotus clip scrubs with the cursor, each quadrant restyles the whole page on hover,
// name up top, ticker along the bottom. words live in bank.js, effects in effects.js

const FOLDER = "frames";
const FRAME_COUNT = 144;
const NAME = "jahnavi vishnubhotla";

const RIPPLE_MS = 900;
const FEATHER = 90;
const LENS_R = 190;
const LENS_CELL = 24;
const ASCII_CELL = 15;
const MAX_LAYER_W = 1600;   // effects render at most this wide, then get stretched

const PLAIN = ["#120a0d", "#f6efe9"];

// top-left, top-right, bottom-left, bottom-right
const QUADS = [
  { word: "PROJECTS", alt: "take a look", pal: PALETTES.Shringar,
    set: { mode: "dither", algo: "bayer4", levels: 4, cell: 3, contrast: 1.3, bright: 0.05, glow: 0.25, grain: 0.12, chroma: 3 } },
  { word: "EXPERIENCE", alt: "explore", pal: PALETTES.Y2K,
    set: { mode: "lines", dir: "h", cell: 6, contrast: 1.5, glow: 0.3 } },
  { word: "ABOUT ME", alt: "who am i?", pal: PALETTES.Jade,
    set: { mode: "diamonds", cell: 3, contrast: 1.5 } },
  { word: "RESUME / CONTACT", alt: "say hi!", pal: PALETTES.Graphite,
    set: { mode: "dither", algo: "fs", levels: 5, cell: 2, contrast: 1.2, gamma: 1.2, glow: 0.3, grain: 0.08 } },
];

const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const rand = (a, b) => a + Math.random() * (b - a);
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

const stage = document.getElementById("stage");
const sctx = stage.getContext("2d");
const nameEl = document.getElementById("name");
// first and last name are separate so each can be hovered on its own
const [FIRST, LAST] = NAME.split(" ");
const firstEl = nameEl.appendChild(document.createElement("span"));
nameEl.append(" ");
const lastEl = nameEl.appendChild(document.createElement("span"));
const quadEls = [...document.querySelectorAll(".quad")];
const wordEls = quadEls.map((q) => q.querySelector(".word"));
const navEls = [...document.querySelectorAll("#nav a")];
const track = document.getElementById("track");
const root = document.documentElement;

const frames = Array.from({ length: FRAME_COUNT }, (_, i) => {
  const img = new Image();
  img.src = `${FOLDER}/frame_${String(i + 1).padStart(3, "0")}.jpg`;
  return img;
});

const CPU = { willReadFrequently: true };
const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

function makeC(W, H) {
  const canvas = mk(W, H), src = mk(W, H), lum = mk(1, 1);
  return { canvas, src, lum, W, H, set: null,
           ctx: canvas.getContext("2d"),       // only drawn onto, so it can live on the gpu
           sctx: src.getContext("2d", CPU),
           lctx: lum.getContext("2d", CPU) };
}

// ---- canvases ----

let dpr = 1, W = 0, H = 0, DW = 0, DH = 0;
let full, page, snap, tmp, fullCtx, pageCtx, snapCtx, tmpCtx;
let layers = [], asc = [], lens;
let shownFrame = -1;
let ripple = null;

function resize() {
  dpr = Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1)));
  W = window.innerWidth; H = window.innerHeight;
  DW = Math.round(W * dpr); DH = Math.round(H * dpr);
  stage.width = DW; stage.height = DH;

  // full = current frame, page = what's on screen, snap = page when the last ripple started
  [full, page, snap, tmp] = [0, 0, 0, 0].map(() => mk(DW, DH));
  // the effects read pixels, so they and the frame they start from stay on the cpu (reading back from the gpu
  // stalls every frame). only the finished layers go to the gpu canvases below
  fullCtx = full.getContext("2d", CPU);
  [pageCtx, snapCtx, tmpCtx] = [page, snap, tmp].map((c) => c.getContext("2d"));

  const ls = Math.min(1, MAX_LAYER_W / W);
  layers = QUADS.map(() => ({ c: makeC(Math.round(W * ls), Math.round(H * ls)), frame: -1 }));
  asc = QUADS.map((_, k) => { const r = quadRect(k); return { c: makeC(r.w, r.h), frame: -1 }; });
  const side = Math.round(LENS_R * 2 * dpr);
  lens = makeC(side, side);
  shownFrame = -1;
  ripple = null;
}

function quadRect(k) {
  const x0 = k % 2 ? Math.round(DW / 2) : 0, y0 = k > 1 ? Math.round(DH / 2) : 0;
  return { x: x0, y: y0, w: (k % 2 ? DW - x0 : Math.round(DW / 2)), h: (k > 1 ? DH - y0 : Math.round(DH / 2)) };
}

function drawFull(img) {
  const scale = Math.max(DW / img.naturalWidth, DH / img.naturalHeight);
  const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
  fullCtx.drawImage(img, (DW - w) / 2, (DH - h) / 2, w, h);
}

// ---- page looks ----

function renderLayer(k) {
  const q = QUADS[k], L = layers[k], c = L.c;
  c.set = { ...DEFAULTS, ...q.set, shadow: q.pal[0], light: q.pal[1] };
  c.sctx.drawImage(full, 0, 0, full.width, full.height, 0, 0, c.W, c.H);
  c.ctx.fillStyle = c.set.shadow;
  c.ctx.fillRect(0, 0, c.W, c.H);
  const s = c.set.cell;
  if (c.set.mode === "dither")   renderDither(c, Math.ceil(c.W / s), Math.ceil(c.H / s), s);
  if (c.set.mode === "lines")    renderLines(c, s);
  if (c.set.mode === "diamonds") renderDiamonds(c, s);
  applyGlow(c, c.set.glow);
  applyGrainAndShift(c, c.set.grain, Math.round(c.set.chroma));
  L.frame = shownFrame;
}

// the hovered quadrant turns into its own word, in letters
function renderAsciiQuad(k) {
  const q = QUADS[k], A = asc[k], c = A.c, r = quadRect(k);
  c.set = { ...DEFAULTS, textStyle: "fade", upper: true, thresh: 0.2, contrast: 1.5,
            phrase: q.word.replace(/\s*\/\s*/, " · ") + " · ", shadow: q.pal[0], light: q.pal[1] };
  c.sctx.drawImage(full, r.x, r.y, r.w, r.h, 0, 0, c.W, c.H);
  c.ctx.fillStyle = c.set.shadow;
  c.ctx.fillRect(0, 0, c.W, c.H);
  const cw = ASCII_CELL * dpr, ch = Math.round(cw * 1.7);
  renderAscii(c, Math.ceil(c.W / cw), Math.ceil(c.H / ch), cw, ch);

  // fade out on the two inner edges so there's no hard border
  const f = FEATHER * dpr * 1.3;
  const fade = (x0, y0, x1, y1) => {
    const g = c.ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "#000");
    c.ctx.fillStyle = g;
    c.ctx.fillRect(0, 0, c.W, c.H);
  };
  c.ctx.globalCompositeOperation = "destination-in";
  if (k % 2 === 0) fade(c.W, 0, c.W - f, 0);
  else             fade(0, 0, f, 0);
  if (k < 2)       fade(0, c.H, 0, c.H - f);
  else             fade(0, 0, 0, f);
  c.ctx.globalCompositeOperation = "source-over";
  A.frame = shownFrame;
}

// circle around the cursor with the quadrant's alt text in it
function renderLens(k, mx, my) {
  const q = QUADS[k], c = lens, side = c.W, ctx = c.ctx;
  const ox = mx * dpr - side / 2, oy = my * dpr - side / 2;
  c.set = { ...DEFAULTS, contrast: 1.3 };
  c.sctx.clearRect(0, 0, side, side);
  c.sctx.drawImage(full, ox, oy, side, side, 0, 0, side, side);
  const cw = LENS_CELL * dpr, ch = Math.round(cw * 1.5);
  const cols = Math.ceil(side / cw) + 1, rows = Math.ceil(side / ch) + 1;
  const L = lumGrid(c, cols, rows);

  ctx.clearRect(0, 0, side, side);
  ctx.globalAlpha = 0.82;
  ctx.fillStyle = q.pal[0];
  ctx.fillRect(0, 0, side, side);
  ctx.globalAlpha = 1;

  // letters are pinned to the page grid, so the lens slides over them
  const chars = graphemes(q.alt + " · ");
  const gx0 = Math.floor(ox / cw), gy0 = Math.floor(oy / ch);
  ctx.fillStyle = q.pal[1];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let lastSize = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const gx = gx0 + x, gy = gy0 + y;
      const letter = chars[(((gx + gy * 5) % chars.length) + chars.length) % chars.length];
      if (letter === " ") continue;
      const size = Math.max(12, Math.round(ch * 0.95 * (0.75 + 0.45 * L[y * cols + x]) * 2) / 2);
      if (size !== lastSize) { ctx.font = `600 ${size}px "JetBrains Mono", monospace`; lastSize = size; }
      ctx.fillText(letter, gx * cw + cw / 2 - ox, gy * ch + ch / 2 - oy);
    }
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  const g = ctx.createRadialGradient(side / 2, side / 2, side * 0.28, side / 2, side / 2, side / 2);
  g.addColorStop(0, "#000");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, side, side);
  ctx.globalCompositeOperation = "source-over";
}

// ---- scramble text ----

const GLYPHS = "░▒▓█▌▐#@%&*+=<>/\\|{}[]01";
function scrambleTo(el, text, { delay = 0, base = 350, per = 45 } = {}) {
  const tok = (el._tok = {});
  if (calm) { el.textContent = text; return; }
  const chars = [...text], t0 = performance.now() + delay;
  let last = -1e9;
  (function tick() {
    if (el._tok !== tok) return;
    const now = performance.now();
    if (now - last >= 50) {
      last = now;
      let out = "", done = true;
      chars.forEach((ch, i) => {
        if (ch === " " || ch === "\n") { out += ch; return; }
        if (now - t0 >= base + i * per) out += ch;
        else { done = false; out += now < t0 ? " " : pickOne(GLYPHS); }
      });
      el.textContent = out;
      if (done) return;
    }
    requestAnimationFrame(tick);
  })();
}

// ---- hover ----

let cur = -1;        // which look the page has, -1 = plain lotus
let hovered = -1;
let viaNav = false;  // hovering a side nav link: colour only, no words or lens
let idle = !calm;    // clip plays on its own until the cursor shows up
let target = (FRAME_COUNT - 1) / 2;
const mouse = { x: 0, y: 0, in: false };
const qAlpha = [0, 0, 0, 0];

function setInk(pal) {
  root.style.setProperty("--ink", pal[1]);
  root.style.setProperty("--ink-bg", pal[0]);
}

function setLook(k, x, y) {
  if (k === cur) return;
  snapCtx.clearRect(0, 0, DW, DH);
  snapCtx.drawImage(page, 0, 0);
  cur = k;
  setInk(k < 0 ? PLAIN : QUADS[k].pal);
  if (calm) { ripple = null; return; }
  const px = x * dpr, py = y * dpr;
  const max = Math.max(Math.hypot(px, py), Math.hypot(DW - px, py), Math.hypot(px, DH - py), Math.hypot(DW - px, DH - py));
  ripple = { x: px, y: py, t0: performance.now(), max: max + FEATHER * dpr };
}

function hover(k, x, y, nav = false) {
  if (k === hovered && nav === viaNav) return;
  hovered = k;
  viaNav = nav;
  quadEls.forEach((el, i) => el.classList.toggle("on", i === k && !nav));
  navEls.forEach((el, i) => el.classList.toggle("on", i === k));
  if (k >= 0 && !nav) scrambleTo(wordEls[k], QUADS[k].word, { base: 120, per: 40 });
  setLook(k, x, y);
}

window.addEventListener("pointermove", (e) => {
  idle = false;
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true;
  target = Math.min(1, Math.max(0, e.clientX / W)) * (FRAME_COUNT - 1);
  const link = e.target.closest && e.target.closest("#nav a");
  // once the name has moved up, the strip around it stays plain
  const inHeader = !nameEl.classList.contains("landing") && e.clientY < Math.max(130, H * 0.19);
  const quad = (e.clientY > H / 2 ? 2 : 0) + (e.clientX > W / 2 ? 1 : 0);
  hover(link ? +link.dataset.k : inHeader ? -1 : quad, e.clientX, e.clientY, !!link);
});
document.documentElement.addEventListener("mouseleave", () => {
  mouse.in = false;
  hover(-1, mouse.x, mouse.y);
});
navEls.forEach((el) => el.addEventListener("focus", () => {
  idle = false;
  hover(+el.dataset.k, 40, H / 2, true);
}));
quadEls.forEach((el, k) => el.addEventListener("focus", () => {
  idle = false;
  const r = quadRect(k);
  hover(k, (r.x + r.w / 2) / dpr, (r.y + r.h / 2) / dpr);
}));

// ---- name ----

const say = (el, text) => scrambleTo(el, text, { base: 120, per: 35 });
firstEl.addEventListener("mouseenter", () => say(firstEl, PRONUNCIATION.first));
firstEl.addEventListener("mouseleave", () => say(firstEl, FIRST));
lastEl.addEventListener("mouseenter", () => say(lastEl, PRONUNCIATION.last));
lastEl.addEventListener("mouseleave", () => say(lastEl, LAST));
// keyboard: both at once, a bit smaller so they fit
nameEl.addEventListener("focus", () => { nameEl.classList.add("say"); say(firstEl, PRONUNCIATION.first); say(lastEl, PRONUNCIATION.last); });
nameEl.addEventListener("blur", () => { nameEl.classList.remove("say"); say(firstEl, FIRST); say(lastEl, LAST); });
if (window.ARRIVED) {
  // coming back from another page: skip the intro, the name is already up top
  nameEl.style.transition = "none";
  nameEl.classList.remove("landing");
  firstEl.textContent = FIRST;
  lastEl.textContent = LAST;
  nameEl.offsetHeight;
  nameEl.style.transition = "";
} else {
  scrambleTo(firstEl, FIRST, { delay: 400, base: 500, per: 70 });
  scrambleTo(lastEl, LAST, { delay: 400, base: 500 + (FIRST.length + 1) * 70, per: 70 });
  setTimeout(() => nameEl.classList.remove("landing"), calm ? 0 : 2900);
}

// ---- glitch: every couple of seconds a few bands slide sideways ----

const burst = { until: 0, next: 1500, strips: [] };
function updateBurst(now) {
  if (calm) return;
  if (burst.strips.length && now > burst.until) {
    burst.strips = [];
    nameEl.classList.remove("glitch");
    wordEls.forEach((w) => w.classList.remove("glitch"));
  }
  if (now > burst.next) {
    burst.until = now + rand(110, 200);
    burst.next = now + rand(1200, 3400);
    burst.strips = Array.from({ length: Math.floor(rand(3, 7)) }, () =>
      ({ y: Math.random(), h: rand(0.015, 0.09), dx: (Math.random() < 0.5 ? -1 : 1) * rand(0.015, 0.06) }));
    nameEl.classList.add("glitch");
    if (hovered >= 0) wordEls[hovered].classList.add("glitch");
  }
}

function drawGlitched(ctx, img, x, y, alpha) {
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, x, y);
  for (const s of burst.strips) {
    const sy = Math.floor(s.y * img.height), sh = Math.max(2, Math.floor(s.h * img.height));
    ctx.drawImage(img, 0, sy, img.width, sh, x + s.dx * img.width, y + sy, img.width, sh);
  }
  ctx.globalAlpha = 1;
}

// ---- compose ----

function drawLook(ctx, k) {
  if (k < 0) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(full, 0, 0);
    return;
  }
  if (layers[k].frame !== shownFrame) renderLayer(k);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(layers[k].c.canvas, 0, 0, DW, DH);
  ctx.imageSmoothingEnabled = true;
}

function compose(now) {
  if (ripple) {
    // new look spreads out from the cursor in a soft-edged circle
    const t = Math.min(1, Math.max(0, (now - ripple.t0) / RIPPLE_MS));
    const r = (1 - Math.pow(1 - t, 3)) * ripple.max;
    pageCtx.drawImage(snap, 0, 0);
    tmpCtx.clearRect(0, 0, DW, DH);
    drawLook(tmpCtx, cur);
    const g = tmpCtx.createRadialGradient(ripple.x, ripple.y, Math.max(0, r - FEATHER * dpr), ripple.x, ripple.y, r + 1);
    g.addColorStop(0, "#000");
    g.addColorStop(1, "rgba(0,0,0,0)");
    tmpCtx.globalCompositeOperation = "destination-in";
    tmpCtx.fillStyle = g;
    tmpCtx.fillRect(0, 0, DW, DH);
    tmpCtx.globalCompositeOperation = "source-over";
    pageCtx.drawImage(tmp, 0, 0);
    if (t >= 1) ripple = null;
  } else {
    drawLook(pageCtx, cur);
  }

  sctx.drawImage(page, 0, 0);

  for (let k = 0; k < 4; k++) {
    if (qAlpha[k] < 0.01) continue;
    if (asc[k].frame !== shownFrame) renderAsciiQuad(k);
    const r = quadRect(k);
    drawGlitched(sctx, asc[k].c.canvas, r.x, r.y, qAlpha[k]);
  }

  if (mouse.in && hovered >= 0 && !viaNav) {
    renderLens(hovered, mouse.x, mouse.y);
    sctx.drawImage(lens.canvas, mouse.x * dpr - lens.W / 2, mouse.y * dpr - lens.H / 2);
  }
}

// ---- ticker ----

const recent = [];
function nextItem() {
  let t;
  do { t = pickOne(TICKER); } while (TICKER.length > 4 && recent.includes(t));
  recent.push(t);
  if (recent.length > 4) recent.shift();
  const el = document.createElement("span");
  el.className = "item";
  el.textContent = t;
  track.appendChild(el);
}

let tickX = 0;
function fillTicker() {
  while (track.scrollWidth < window.innerWidth * 2) nextItem();
}
function stepTicker(dt) {
  if (calm) return;
  tickX -= 55 * dt;
  let first = track.firstElementChild;
  while (first && -tickX >= first.offsetWidth) {
    tickX += first.offsetWidth;
    first.remove();
    nextItem();
    first = track.firstElementChild;
  }
  track.style.transform = `translateX(${tickX}px)`;
}

// ---- loop ----

// coming back from another page, start with the flower already open
let current = target, idlePos = window.ARRIVED ? Math.round(FRAME_COUNT * 0.72) : 0, idleDir = 1, last = performance.now();

function step() {
  const now = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (idle) {
    idlePos += idleDir * 24 * dt;
    if (idlePos > FRAME_COUNT - 1) { idlePos = FRAME_COUNT - 1; idleDir = -1; }
    if (idlePos < 0) { idlePos = 0; idleDir = 1; }
    current = target = idlePos;
  } else {
    current += (target - current) * 0.18;
  }
  const idx = Math.round(current);
  if (idx !== shownFrame) {
    const img = frames[idx];
    if (img.complete && img.naturalWidth) {
      drawFull(img);
      if (shownFrame < 0) stage.classList.add("ready");
      shownFrame = idx;
    }
  }
  for (let k = 0; k < 4; k++) qAlpha[k] += ((hovered === k && !viaNav ? 1 : 0) - qAlpha[k]) * (calm ? 1 : 0.2);
  updateBurst(now);
  if (shownFrame >= 0) compose(now);
  stepTicker(dt);
  requestAnimationFrame(step);
}

resize();
fillTicker();
window.addEventListener("resize", () => { resize(); fillTicker(); });
document.fonts.load('600 20px "JetBrains Mono"').then(() => { shownFrame = -1; });   // redraw once the font is in
requestAnimationFrame(step);
