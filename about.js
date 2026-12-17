// about me page: the lotus in diamonds on the right (lotus.js), with the words from bank.js scribbled
// (pen marks come from scribble.js)
// over it like margin notes, each with a wobbly arrow at a petal. the pen marks are a bit different every load

startLotus({
  canvas: document.getElementById("lotus"),
  box: document.getElementById("art"),
  look: { mode: "diamonds", cell: 3, contrast: 1.5 },
  pal: PALETTES.Jade,
});

const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const narrow = window.matchMedia("(max-width: 860px)");
const art = document.getElementById("art");
const wordsEl = document.getElementById("words");
const arrowsEl = document.getElementById("arrows");
// ---- words ----

const FONTS = ['"3Dumb"', '"Jahnavi Hand", "2Dumb"'];
const SIZES = [1.25, 0.85, 1.05, 0.75, 1.15, 0.95];

const items = ME.map((word, i) => {
  const li = document.createElement("li");
  li.style.setProperty("--i", i);
  li.style.setProperty("--rot", `${(i % 2 ? 1 : -1) * rand(3, 11)}deg`);
  const span = li.appendChild(document.createElement("span"));
  span.textContent = word;
  span.style.setProperty("--font", FONTS[i % 3 === 1 ? 1 : 0]);
  li._size = SIZES[i % SIZES.length] * rand(0.92, 1.08);
  li._jitter = [wob(0.35), rand(0.82, 1.12)];   // angle wobble (radians), how far out

  let lastPop = 0;
  span.addEventListener("mouseenter", () => {
    const now = performance.now();
    if (calm || !window.sparkle || now - lastPop < 700) return;
    lastPop = now;
    const r = span.getBoundingClientRect();
    window.sparkle(r.left + r.width / 2, r.top + r.height / 2);
  });
  wordsEl.appendChild(li);
  return li;
});

let firstDraw = true;
function place() {
  arrowsEl.replaceChildren();
  if (narrow.matches) return;   // css piles them up under the flower instead
  const W = art.clientWidth, H = art.clientHeight, pad = 16, gap = 10;
  const base = Math.max(22, Math.min(46, W / 19));
  items.forEach((li) => li.firstChild.style.setProperty("--size", `${Math.round(base * li._size)}px`));

  // scattered loosely around the flower, then nudged apart wherever two touch
  const box = items.map((li, i) => {
    const a = (-90 + (i * 360) / items.length) * (Math.PI / 180) + li._jitter[0];
    const r = li._jitter[1];
    const rot = parseFloat(li.style.getPropertyValue("--rot")) * (Math.PI / 180);
    const ow = li.offsetWidth, oh = li.offsetHeight, c = Math.abs(Math.cos(rot)), s = Math.abs(Math.sin(rot));
    return { li, w: ow * c + oh * s, h: ow * s + oh * c, a, x: W / 2 + Math.cos(a) * W * 0.3 * r, y: H / 2 + Math.sin(a) * H * 0.3 * r };
  });
  const keepIn = (b) => {
    b.x = Math.min(W - b.w / 2 - pad, Math.max(b.w / 2 + pad, b.x));
    b.y = Math.min(H - b.h / 2 - pad, Math.max(b.h / 2 + pad, b.y));
  };
  for (let round = 0; round < 30; round++) {
    let moved = false;
    box.forEach(keepIn);
    for (let i = 0; i < box.length; i++) {
      for (let j = i + 1; j < box.length; j++) {
        const a = box[i], b = box[j];
        const ox = (a.w + b.w) / 2 + gap - Math.abs(a.x - b.x);
        const oy = (a.h + b.h) / 2 + gap - Math.abs(a.y - b.y);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        if (ox < oy) { const s = (a.x < b.x ? -1 : 1) * ox / 2; a.x += s; b.x -= s; }
        else         { const s = (a.y < b.y ? -1 : 1) * oy / 2; a.y += s; b.y -= s; }
      }
    }
    if (!moved) break;
  }

  arrowsEl.setAttribute("viewBox", `0 0 ${W} ${H}`);
  arrowsEl.classList.toggle("still", !firstDraw || calm);
  box.forEach((b, i) => {
    keepIn(b);
    b.li.style.setProperty("--x", `${b.x}px`);
    b.li.style.setProperty("--y", `${b.y}px`);
    if (!b.li._reach) b.li._reach = [rand(70, 130), wob(0.45)];   // how far it jabs, and how far off-centre it aims
    const toC = Math.atan2(H / 2 - b.y, W / 2 - b.x) + b.li._reach[1];
    const out = Math.min(b.w, b.h * 2) / 2 + 12;
    arrow(b, b.x + Math.cos(toC) * (out + b.li._reach[0]), b.y + Math.sin(toC) * (out + b.li._reach[0]), 0.75 + i * 0.16);
  });
  firstDraw = false;
}

// from just outside the word to near the target, bowing to one side, with a two-stroke head
function arrow(b, tx, ty, delay) {
  const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy);
  if (d < 40) return;
  const ux = dx / d, uy = dy / d;
  const out = Math.min(b.w / 2 / Math.max(Math.abs(ux), 0.01), b.h / 2 / Math.max(Math.abs(uy), 0.01)) + rand(8, 14);
  const sx = b.x + ux * out, sy = b.y + uy * out;
  const ex = tx, ey = ty;
  const len = Math.hypot(ex - sx, ey - sy);
  if (len < 24) return;
  const bow = (Math.random() < 0.5 ? -1 : 1) * len * rand(0.15, 0.32);
  const n = 5, pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, s = Math.sin(t * Math.PI);
    pts.push([sx + (ex - sx) * t - uy * bow * s + wob(1.3), sy + (ey - sy) * t + ux * bow * s + wob(1.3)]);
  }
  ink(arrowsEl, pathFrom(pts), { delay, dur: 0.55 });

  const [px, py] = pts[n - 1], ang = Math.atan2(ey - py, ex - px), head = rand(9, 13);
  const side = (k) => `M${(ex + Math.cos(ang + Math.PI + k) * head).toFixed(1)},${(ey + Math.sin(ang + Math.PI + k) * head).toFixed(1)} L${ex.toFixed(1)},${ey.toFixed(1)}`;
  ink(arrowsEl, `${side(rand(0.35, 0.55))} ${side(-rand(0.35, 0.55))}`, { delay: delay + 0.5, dur: 0.2 });
}

function go() {
  place();
  if (!document.querySelector("h2 .scribble")) underline(document.querySelector("h2"), { delay: 0.7, dur: 0.9, width: 1.5 });
  if (!document.querySelector(".circled .scribble")) circle(document.querySelector(".circled"), { delay: 1.1, dur: 0.8, width: 1.6 });
}

document.fonts.ready.then(go);
window.addEventListener("resize", place);
