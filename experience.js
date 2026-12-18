// experience page: jobs on the left, ascii globe on the right that flies to whichever one is open.
// globe is ascii-globe by jcubic (vendor/, MIT), entries live in experience-bank.js

const GLOBE_SIZE = 1.6;
const IDLE_SPEED = 9;      // degrees per second
const IDLE_TILT = 16;      // looking a little down at the northern hemisphere
const FLY = 3.2;           // higher = snappier
const PULSE_MS = 1500;

const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];
const wrap180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180;

const listEl = document.getElementById("jobs");
const titleEl = document.getElementById("title");
const globeEl = document.getElementById("globe");
const wrapEl = document.getElementById("globe-wrap");
const coordsEl = document.getElementById("coords");
const labelEl = document.getElementById("label");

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

const GLYPHS = "░▒▓█▌▐#@%&*+=<>/\\|{}[]01";
function scrambleTo(el, text, { delay = 0, base = 200, per = 30 } = {}) {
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
        if (ch === " ") { out += ch; return; }
        if (now - t0 >= base + i * per) out += ch;
        else { done = false; out += now < t0 ? " " : pickOne(GLYPHS); }
      });
      el.textContent = out;
      if (done) return;
    }
    requestAnimationFrame(tick);
  })();
}

// ---- pics ----

// a row of photos under the text, each a little tilted. clicking one opens it big
function pics(job, i) {
  if (!job.pics || !job.pics.length) return "";
  return `<div class="pics">${job.pics.map(([src, cap], k) => `
    <button type="button" class="pic" data-job="${i}" data-k="${k}" style="--t:${(k % 2 ? 1 : -1) * (1 + (k * 7) % 3)}deg">
      <img src="${esc(src)}" alt="${esc(cap)}" loading="lazy" decoding="async">
      <span>${esc(cap)}</span>
    </button>`).join("")}</div>`;
}

const look = document.getElementById("look");
const lookImg = look.querySelector("img");
const lookCap = look.querySelector("figcaption");
let showing = null;   // [job, k]

function show(j, k) {
  const list = JOBS[j].pics;
  k = (k + list.length) % list.length;
  showing = [j, k];
  lookImg.src = list[k][0];
  lookImg.alt = list[k][1];
  lookCap.textContent = `${list[k][1]}  ·  ${k + 1}/${list.length}`;
  if (!look.open) look.showModal();
}
look.addEventListener("click", (e) => {
  const step = e.target.closest("[data-step]");
  if (step) return show(showing[0], showing[1] + +step.dataset.step);
  if (e.target === look || e.target.closest("[data-close]")) look.close();
});
look.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") show(showing[0], showing[1] + 1);
  if (e.key === "ArrowLeft") show(showing[0], showing[1] - 1);
});

// ---- list ----

const items = JOBS.map((job, i) => {
  const li = document.createElement("li");
  li.className = "job";
  li.id = slug(job.name);
  li.style.setProperty("--i", i);
  const meta = [job.role, job.when].filter(Boolean).map(esc).join(" · ");
  li.innerHTML = `
    <button type="button" aria-expanded="false" aria-controls="${li.id}-body">
      <span class="num">${String(i + 1).padStart(2, "0")}</span>
      <span class="name">${esc(job.name)}</span>
      <span class="sign" aria-hidden="true">+</span>
      <span class="place">${esc(job.place)}</span>
    </button>
    <div class="body" id="${li.id}-body" inert>
      <div><div class="inner">${meta ? `<p class="meta">${meta}</p>` : ""}${toHtml(job.text || "")}${pics(job, i)}</div></div>
    </div>`;
  listEl.appendChild(li);
  const btn = li.querySelector("button");
  btn.addEventListener("click", () => openJob(active === i ? -1 : i));
  li.querySelectorAll(".pic").forEach((el) => el.addEventListener("click", () => show(+el.dataset.job, +el.dataset.k)));
  return { li, btn, body: li.querySelector(".body"), name: li.querySelector(".name") };
});

// ---- globe ----

// pins are checked in order and the first hit wins, so stacking three at one spot makes a ping:
// the dot, a faint disc inside the pulse, and the pulse's bright outer band. then every job, dimmed
const core = { lat: 0, long: 0, size: 0 };
const halo = { lat: 0, long: 0, size: 0 };
const ring = { lat: 0, long: 0, size: 0 };
const pins = [core, halo, ring, ...JOBS.map((j) => ({ lat: j.lat, long: j.long, size: 0.9 }))];

// with padding + border on: 0 background, 1 border, 2 padding, 3 water, 4 land, 5 core, 6 halo, 7 ring, 8+ the rest
const LOOK = { 1: ["·", "b"], 3: ["-", "w"], 4: ["=", "l"], 5: ["@", "hot"], 6: ["·", "halo"], 7: ["o", "ring"] };
const globe = new Globe({
  size: GLOBE_SIZE,
  padding: 2,
  borderWidth: 1,
  pins,
  format(type, n) {
    if (type === 0 || type === 2) return " ".repeat(n);
    const [ch, cls] = LOOK[type] || ["+", "p"];
    return `<span class="${cls}">${ch.repeat(n)}</span>`;
  },
});

let rotH = -90 + 100, rotV = IDLE_TILT;   // start looking at the americas
let target = null;
let active = -1;

function openJob(i) {
  active = i;
  items.forEach((it, k) => {
    const on = k === i;
    it.li.classList.toggle("open", on);
    it.btn.setAttribute("aria-expanded", on);
    it.body.inert = !on;
  });
  if (i < 0) {
    core.size = halo.size = ring.size = 0;
    target = null;
    scrambleTo(labelEl, "soaring...");
    history.replaceState(null, "", location.pathname);
    return;
  }
  const job = JOBS[i];
  core.lat = halo.lat = ring.lat = job.lat;
  core.long = halo.long = ring.long = job.long;
  core.size = 1.3;
  target = { h: -90 - job.long, v: job.lat };
  if (calm) { rotH = target.h; rotV = target.v; }
  scrambleTo(items[i].name, job.name.toLowerCase(), { base: 80, per: 25 });
  scrambleTo(labelEl, job.place.toLowerCase());
  history.replaceState(null, "", "#" + items[i].li.id);
}

// fit the globe into its half of the screen. JetBrains Mono is 0.6em wide, lines are 1.2em: a 1:2 cell
function fit() {
  const lines = globe.render([rotH, rotV]).split("\n");
  const cols = lines[0].replace(/<[^>]+>/g, "").length, rows = lines.length;
  const w = wrapEl.clientWidth * 0.86, h = wrapEl.clientHeight * (wrapEl.clientHeight < 600 ? 0.66 : 0.76);
  globeEl.style.fontSize = `${Math.min(w / (cols * 0.6), h / (rows * 1.2)).toFixed(2)}px`;
}

function fmt(v, pos, neg) {
  return `${Math.abs(v).toFixed(2).padStart(6, "0")}°${v >= 0 ? pos : neg}`;
}

// ---- loop ----

let last = performance.now(), lastReadout = 0;
function step(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (target) {
    const k = 1 - Math.exp(-FLY * dt);
    rotH += wrap180(target.h - rotH) * k;
    rotV += (target.v - rotV) * k;
  } else {
    if (!calm) rotH += IDLE_SPEED * dt;
    rotV += (IDLE_TILT - rotV) * (1 - Math.exp(-1.5 * dt));
  }

  if (active >= 0 && !calm) {
    const p = (now % PULSE_MS) / PULSE_MS;
    const e = 1 - Math.pow(1 - p, 2);
    ring.size = 1.8 + 4.2 * e;
    halo.size = Math.max(0, ring.size - 1.5);
    globeEl.style.setProperty("--ring", (0.9 * (1 - p)).toFixed(2));
    core.size = 1.2 + 0.25 * Math.sin(p * Math.PI * 2);
  } else {
    ring.size = active >= 0 ? 3 : 0;
    halo.size = active >= 0 ? 1.5 : 0;
    globeEl.style.setProperty("--ring", active >= 0 ? 0.5 : 0);
  }

  globeEl.innerHTML = globe.render([rotH, rotV]);

  if (now - lastReadout > 90) {
    lastReadout = now;
    coordsEl.textContent = `${fmt(rotV, "N", "S")}   ${fmt(wrap180(-90 - rotH), "E", "W")}`;
  }

  requestAnimationFrame(step);
}

// ---- go ----

if (!window.ARRIVED) scrambleTo(titleEl, "experience", { delay: 150, base: 300, per: 60 });
labelEl.textContent = "soaring...";
fit();
window.addEventListener("resize", fit);
document.fonts.load('400 12px "JetBrains Mono"').then(fit);
requestAnimationFrame((t) => { last = t; globeEl.classList.add("ready"); step(t); });

const fromHash = items.findIndex((it) => "#" + it.li.id === location.hash);
if (fromHash >= 0) openJob(fromHash);
