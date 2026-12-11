// projects page: projects on the left (from projects-bank.js), the lotus in bayer on the right (lotus.js).
// pointing at or opening a project swaps the lotus for that project's screenshot, dithered the same way,
// and hovering it shows the real colours through a wobbly lens

const LOOK = { mode: "dither", algo: "bayer4", levels: 4, cell: 3, contrast: 1.3, bright: 0.05, glow: 0.25, grain: 0.12, chroma: 3 };
const [SHADOW, LIGHT] = PALETTES.Shringar;
const LENS = 95;   // css px

const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const art = document.getElementById("art");
const listEl = document.getElementById("list");
const lotusEl = document.getElementById("lotus");
const shotEl = document.getElementById("shot");
const capEl = document.getElementById("cap");

const lotus = startLotus({ canvas: lotusEl, box: art, look: LOOK, pal: PALETTES.Shringar });

// ---- text ----

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const inline = (s) => esc(s).replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

// blank line = new paragraph, "- " lines = bullets
function toHtml(text) {
  return text.trim().split(/\n\s*\n/).map((block) => {
    let html = "", para = [], items = [];
    const flush = () => {
      if (para.length) html += `<p>${para.map(inline).join("<br>")}</p>`;
      if (items.length) html += `<ul>${items.map((l) => `<li>${inline(l)}</li>`).join("")}</ul>`;
      para = []; items = [];
    };
    for (const raw of block.split("\n")) {
      const l = raw.trim();
      if (!l) continue;
      if (l.startsWith("- ")) { if (para.length) flush(); items.push(l.slice(2)); }
      else { if (items.length) flush(); para.push(l); }
    }
    flush();
    return html;
  }).join("");
}

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// ---- list ----

const items = PROJECTS.map((p, i) => {
  const li = document.createElement("li");
  li.className = "proj";
  li.id = slug(p.name);
  li.style.setProperty("--i", i);
  const links = (p.links || []).map(([label, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(label)} ↗</a>`).join("");
  li.innerHTML = `
    <button type="button" class="head" aria-expanded="false" aria-controls="${li.id}-body">
      <span class="no">no.${i + 1}</span><br>
      <span class="name">${esc(p.name)}</span>
      <span class="blurb">${esc(p.blurb || "")}</span>
    </button>
    <div class="body" id="${li.id}-body" inert>
      <div><div class="inner">
        ${p.when ? `<p class="when">${esc(p.when)}</p>` : ""}
        ${toHtml(p.text || "")}
        ${p.made ? `<p class="made"><span>made with</span> ${esc(p.made)}</p>` : ""}
        ${links ? `<div class="links">${links}</div>` : ""}
      </div></div>
    </div>`;
  li.querySelector(".name").style.setProperty("--rot", `${(i % 2 ? 1 : -1) * rand(0.8, 2.2)}deg`);
  listEl.appendChild(li);

  const head = li.querySelector(".head");
  head.addEventListener("click", () => openProj(active === i ? -1 : i));
  head.addEventListener("pointerenter", () => show(i));
  head.addEventListener("pointerleave", () => show(active));
  head.addEventListener("focus", () => show(i));
  head.addEventListener("blur", () => show(active));
  return { li, head, body: li.querySelector(".body"), name: li.querySelector(".name"), links: li.querySelectorAll(".links a") };
});

let active = -1;

// width of the last line of a heading that wraps, so its underline only runs under the words
function lastLine(el) {
  const range = document.createRange();
  range.selectNodeContents(el.firstChild);
  const rects = range.getClientRects();
  return rects.length ? rects[rects.length - 1].right - el.getBoundingClientRect().left : null;
}

function openProj(i) {
  active = i;
  items.forEach((it, k) => {
    const on = k === i;
    it.li.classList.toggle("open", on);
    it.head.setAttribute("aria-expanded", on);
    it.body.inert = !on;
    it.name.querySelectorAll(".scribble").forEach((s) => s.remove());
    it.links.forEach((a) => a.querySelectorAll(".scribble").forEach((s) => s.remove()));
    if (!on) return;
    underline(it.name, { delay: 0.1, dur: 0.6, width: 1.7, length: lastLine(it.name) });
    it.links.forEach((a, n) => underline(a, { back: false, delay: 0.45 + n * 0.2, dur: 0.4, width: 1.3, drop: -6 }));
  });
  show(i);
  history.replaceState(null, "", i < 0 ? location.pathname : "#" + items[i].li.id);
}

// ---- the screenshot, dithered like the lotus ----

const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const shots = PROJECTS.map((p) => {
  const img = new Image();
  img.src = p.shot;
  img.onload = () => { if (showing === PROJECTS.indexOf(p)) show(showing, true); };
  return img;
});
const sctx = shotEl.getContext("2d");
const cache = new Map();   // index -> { dith, real } for the current size
let showing = -1, W = 0, H = 0, dpr = 1;

function sizeUp() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = Math.max(1, Math.round(art.clientWidth * dpr));
  H = Math.max(1, Math.round(art.clientHeight * dpr));
  shotEl.width = W; shotEl.height = H;
  cache.clear();
}

// the screenshot sits a little crooked in the middle, then the whole thing goes through the effect.
// "real" is the same layout in full colour, for the lens
function build(i) {
  const img = shots[i];
  if (!img.complete || !img.naturalWidth) return null;
  const k = Math.min((W * 0.8) / img.naturalWidth, (H * 0.66) / img.naturalHeight);
  const w = img.naturalWidth * k, h = img.naturalHeight * k, tilt = (i % 2 ? 1 : -1) * rand(1.2, 2.6) * (Math.PI / 180);
  const place = (x, bg) => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H);
    x.save(); x.translate(W * 0.53, H * 0.46); x.rotate(tilt); x.drawImage(img, -w / 2, -h / 2, w, h); x.restore();
  };
  const src = mk(W, H), real = mk(W, H), dith = mk(W, H), lum = mk(1, 1);
  const sx = src.getContext("2d");
  place(sx, "#000");
  place(real.getContext("2d"), SHADOW);
  const c = { canvas: dith, src, lum, W, H, ctx: dith.getContext("2d"), sctx: sx,
              lctx: lum.getContext("2d", { willReadFrequently: true }),
              set: { ...DEFAULTS, ...LOOK, shadow: SHADOW, light: LIGHT } };
  const s = Math.round(LOOK.cell * dpr);
  c.ctx.fillStyle = SHADOW;
  c.ctx.fillRect(0, 0, W, H);
  renderDither(c, Math.ceil(W / s), Math.ceil(H / s), s);
  applyGlow(c, LOOK.glow);
  applyGrainAndShift(c, LOOK.grain, Math.round(LOOK.chroma * dpr));
  return { dith, real };
}

let hideTimer;
function show(i, force) {
  if (i === showing && !force) return;
  showing = i;
  clearTimeout(hideTimer);
  if (i < 0) {
    shotEl.classList.remove("on");
    capEl.classList.remove("on");
    lotusEl.classList.remove("away");
    lotus.pause(false);
    return;
  }
  if (!cache.has(i)) { const b = build(i); if (!b) return; cache.set(i, b); }
  paint();
  shotEl.classList.add("on");
  capEl.classList.add("on");
  lotusEl.classList.add("away");
  hideTimer = setTimeout(() => lotus.pause(true), 700);   // once it's faded out
}

// ---- the lens ----

const lens = { x: 0, y: 0, tx: 0, ty: 0, r: 0, tr: 0, ph: [rand(0, 6), rand(0, 6)] };
let looping = false;

// a lopsided ring: the radius breathes a little at a couple of frequencies
const edge = (a, t) => 1 + 0.045 * Math.sin(a * 3 + t * 1.4 + lens.ph[0]) + 0.03 * Math.sin(a * 5 - t * 0.9 + lens.ph[1]);

function paint(t = performance.now() / 1000) {
  const b = cache.get(showing);
  if (!b) return;
  sctx.drawImage(b.dith, 0, 0);
  if (lens.r < 1) return;
  const n = 48;
  sctx.save();
  sctx.beginPath();
  for (let k = 0; k <= n; k++) {
    const a = (k / n) * Math.PI * 2, r = lens.r * edge(a, t);
    sctx[k ? "lineTo" : "moveTo"](lens.x + Math.cos(a) * r, lens.y + Math.sin(a) * r);
  }
  sctx.clip();
  sctx.drawImage(b.real, 0, 0);
  sctx.restore();
  // the pen ring goes round a bit more than once and spirals out, like it was drawn quickly
  sctx.beginPath();
  const start = 2.6, sweep = Math.PI * 2 + 0.5;
  for (let k = 0; k <= n + 6; k++) {
    const f = k / (n + 6), a = start + f * sweep, r = lens.r * edge(a, t) * (1 + f * 0.07);
    sctx[k ? "lineTo" : "moveTo"](lens.x + Math.cos(a) * r, lens.y + Math.sin(a) * r);
  }
  sctx.strokeStyle = LIGHT;
  sctx.lineWidth = 1.8 * dpr;
  sctx.lineJoin = sctx.lineCap = "round";
  sctx.stroke();
}

function loop(now) {
  const t = now / 1000;
  const ease = calm ? 1 : 0.22;
  lens.x += (lens.tx - lens.x) * ease;
  lens.y += (lens.ty - lens.y) * ease;
  lens.r += (lens.tr - lens.r) * (calm ? 1 : 0.16);
  if (showing >= 0) paint(t);
  if (lens.tr === 0 && lens.r < 0.5) { lens.r = 0; looping = false; if (showing >= 0) paint(t); return; }
  requestAnimationFrame(loop);
}

art.addEventListener("pointermove", (e) => {
  if (showing < 0) return;
  const r = art.getBoundingClientRect();
  lens.tx = (e.clientX - r.left) * dpr;
  lens.ty = (e.clientY - r.top) * dpr;
  if (lens.r === 0) { lens.x = lens.tx; lens.y = lens.ty; }
  lens.tr = LENS * dpr;
  capEl.classList.remove("on");
  if (!looping) { looping = true; requestAnimationFrame(loop); }
});
art.addEventListener("pointerleave", () => { lens.tr = 0; });

// ---- go ----

sizeUp();
let resizeTimer;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    sizeUp();
    if (showing >= 0) show(showing, true);
    if (active >= 0) openProj(active);
  }, 150);
});

const fromHash = items.findIndex((it) => "#" + it.li.id === location.hash);
document.fonts.ready.then(() => { if (fromHash >= 0) openProj(fromHash); });
