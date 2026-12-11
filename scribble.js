// pen marks: wobbly svg underlines and circles drawn over an element, a little different every time.
// the element needs position: relative. strokes use the element's text colour

const NS = "http://www.w3.org/2000/svg";
const rand = (a, b) => a + Math.random() * (b - a);
const wob = (n) => rand(-n, n);

(() => {
  const style = document.createElement("style");
  style.textContent = `
    .scribble { position: absolute; pointer-events: none; overflow: visible; }
    .scribble path {
      fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round;
      stroke-dasharray: var(--len); stroke-dashoffset: var(--len);
      animation: scribble-draw var(--dur, 0.7s) ease-out var(--delay, 0.5s) forwards;
    }
    .scribble.still path { animation: none; stroke-dashoffset: 0; }
    @keyframes scribble-draw { to { stroke-dashoffset: 0; } }
    @media (prefers-reduced-motion: reduce) { .scribble path { animation: none; stroke-dashoffset: 0; } }`;
  document.head.appendChild(style);
})();

function pathFrom(points) {
  let d = `M${points[0][0].toFixed(1)},${points[0][1].toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {   // smooth through the points with midpoints as anchors
    const [x, y] = points[i], [nx, ny] = points[i + 1];
    d += ` Q${x.toFixed(1)},${y.toFixed(1)} ${((x + nx) / 2).toFixed(1)},${((y + ny) / 2).toFixed(1)}`;
  }
  const [lx, ly] = points[points.length - 1];
  return d + ` L${lx.toFixed(1)},${ly.toFixed(1)}`;
}

function ink(svg, d, { delay = 0.5, dur = 0.7, width } = {}) {
  const p = document.createElementNS(NS, "path");
  p.setAttribute("d", d);
  if (width) p.style.strokeWidth = width;
  svg.appendChild(p);
  const len = Math.ceil(p.getTotalLength()) + 2;
  p.style.setProperty("--len", len);
  p.style.setProperty("--delay", `${delay}s`);
  p.style.setProperty("--dur", `${dur}s`);
  return p;
}

function overlay(el, pad, still) {
  el.querySelectorAll(":scope > .scribble").forEach((s) => s.remove());
  const svg = document.createElementNS(NS, "svg");
  svg.classList.add("scribble");
  if (still) svg.classList.add("still");
  svg.setAttribute("aria-hidden", "true");
  const w = el.offsetWidth + pad * 2, h = el.offsetHeight + pad * 2;
  Object.assign(svg.style, { left: `${-pad}px`, top: `${-pad}px`, width: `${w}px`, height: `${h}px` });
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  el.appendChild(svg);
  return { svg, w, h };
}

// a wobbly line along the bottom. back: true scribbles back underneath it, like a quick double underline.
// length: how far it runs in px (default the element's width), for text that wraps
function underline(el, { back = true, delay = 0.5, dur = 0.8, width = 1.5, still = false, drop = 0, length = null } = {}) {
  const pad = 12;
  const { svg, w, h } = overlay(el, pad, still);
  const y = h - pad + 2 + drop, x0 = pad - rand(0, 6), x1 = (length == null ? w - pad : pad + length) + rand(-14, 4);
  const n = Math.max(6, Math.round((x1 - x0) / 40)), pts = [];
  for (let i = 0; i <= n; i++) pts.push([x0 + ((x1 - x0) * i) / n, y + wob(1.4) + Math.sin(i * 1.3 + rand(0, 3)) * 1.1]);
  if (back) {
    pts.push([x1 - rand(30, 60), y + rand(5, 8)]);
    pts.push([x0 + rand(10, 40), y + rand(7, 10)]);
  }
  ink(svg, pathFrom(pts), { delay, dur, width });
}

// a lopsided circle that doesn't quite close
function circle(el, { delay = 0.5, dur = 0.8, width = 1.6, still = false, loose = 1 } = {}) {
  const { svg, w, h } = overlay(el, 16 * loose, still);
  const cx = w / 2, cy = h / 2;
  const rx = el.offsetWidth / 2 + rand(7, 11) * loose, ry = el.offsetHeight / 2 + rand(3, 5) * loose, tilt = rand(-0.06, -0.02);
  const start = rand(2.4, 3.2), sweep = Math.PI * 2 + rand(0.35, 0.7), n = 28;
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = start + (sweep * i) / n, k = 1 + wob(0.03) + (i / n) * 0.06;   // spirals out a little as it goes round
    const x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
    pts.push([cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt)]);
  }
  ink(svg, pathFrom(pts), { delay, dur, width });
}
