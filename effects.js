// effects pulled from dither lab: tone, dither, ascii, lines, glow, grain

// [shadow, light]
const PALETTES = {
  Mono:        ["#000000", "#ffffff"],
  Paper:       ["#151515", "#ecebe4"],
  Lotus:       ["#120a0d", "#f4a7c3"],
  Vapor:       ["#2b1cc4", "#a8fbff"],
  Ultraviolet: ["#0c0422", "#f3dcff"],
  Shringar:    ["#3a0430", "#ffc83d"],
  Y2K:         ["#06145e", "#7fb6ff"],
  Graphite:    ["#262626", "#eeeeee"],
  Jade:        ["#0f2a24", "#f2c9d4"],
};

const DEFAULTS = {
  mode: "dither",      // dither | lines | diamonds
  cell: 5,
  algo: "atkinson",    // fs | atkinson | bayer4 | bayer8 | threshold
  levels: 2,
  dir: "v",            // lines: v | h
  phrase: "jahnavi vishnubhotla · ",
  textStyle: "shape",  // ascii: shape | fade | size
  thresh: 0.35,
  flow: true,
  upper: false,
  bright: 0,
  contrast: 1.4,
  gamma: 1,
  invert: false,
  glow: 0,
  grain: 0,
  chroma: 0,
};

const clamp = (v) => Math.min(1, Math.max(0, v));

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function graphemes(text) {
  if (window.Intl && Intl.Segmenter) return Array.from(new Intl.Segmenter().segment(text), (p) => p.segment);
  return [...text];
}

function bayer(n) {
  let m = [[0]];
  while (m.length < n) {
    const s = m.length, r = [];
    for (let y = 0; y < 2 * s; y++) {
      r[y] = [];
      for (let x = 0; x < 2 * s; x++) {
        const q = y < s ? (x < s ? 0 : 2) : (x < s ? 3 : 1);
        r[y][x] = 4 * m[y % s][x % s] + q;
      }
    }
    m = r;
  }
  return m;
}
const B4 = bayer(4), B8 = bayer(8);

// brightness 0..1 per cell. shrinking the source to cols x rows does the averaging for us
function lumGrid(c, cols, rows) {
  if (c.lum.width !== cols) c.lum.width = cols;     // resizing a canvas reallocates it, so only when it changes
  if (c.lum.height !== rows) c.lum.height = rows;
  c.lctx.clearRect(0, 0, cols, rows);
  c.lctx.drawImage(c.src, 0, 0, cols, rows);
  const d = c.lctx.getImageData(0, 0, cols, rows).data;
  const { bright, contrast, gamma, invert } = c.set;
  const L = new Float32Array(cols * rows);
  for (let i = 0; i < L.length; i++) {
    let l = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255;
    l = Math.pow(clamp((l - 0.5) * contrast + 0.5 + bright), 1 / gamma);
    L[i] = invert ? 1 - l : l;
  }
  return L;
}

function renderDither(c, cols, rows, s) {
  const L = lumGrid(c, cols, rows);
  const n = c.set.levels - 1;
  const q = (v) => clamp(Math.round(v * n) / n);
  const res = new Float32Array(cols * rows);
  const algo = c.set.algo;

  if (algo === "threshold") {
    for (let i = 0; i < L.length; i++) res[i] = q(L[i]);
  } else if (algo === "bayer4" || algo === "bayer8") {
    const M = algo === "bayer4" ? B4 : B8, size = M.length;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const t = (M[y % size][x % size] + 0.5) / (size * size) - 0.5;
        res[y * cols + x] = clamp(Math.round(L[y * cols + x] * n + t) / n);
      }
    }
  } else {
    const buf = L.slice();
    const spread = (x, y, amount) => {
      if (x >= 0 && x < cols && y < rows) buf[y * cols + x] += amount;
    };
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const old = buf[y * cols + x];
        const val = q(old);
        const err = old - val;
        res[y * cols + x] = val;
        if (algo === "fs") {
          spread(x + 1, y,     err * 7 / 16);
          spread(x - 1, y + 1, err * 3 / 16);
          spread(x,     y + 1, err * 5 / 16);
          spread(x + 1, y + 1, err * 1 / 16);
        } else {   // atkinson drops 2/8 of the error, hence the contrast
          const e = err / 8;
          spread(x + 1, y, e);     spread(x + 2, y, e);
          spread(x - 1, y + 1, e); spread(x, y + 1, e); spread(x + 1, y + 1, e);
          spread(x, y + 2, e);
        }
      }
    }
  }

  const S = hex(c.set.shadow), Lt = hex(c.set.light);
  const img = c.lctx.createImageData(cols, rows);
  for (let i = 0; i < res.length; i++) {
    for (let k = 0; k < 3; k++) img.data[i * 4 + k] = S[k] + (Lt[k] - S[k]) * res[i];
    img.data[i * 4 + 3] = 255;
  }
  c.lctx.putImageData(img, 0, 0);
  c.ctx.imageSmoothingEnabled = false;
  c.ctx.drawImage(c.lum, 0, 0, cols * s, rows * s);
  c.ctx.imageSmoothingEnabled = true;
}

// fills the bright parts of the image with c.set.phrase, one letter per cell
function renderAscii(c, cols, rows, cw, ch) {
  const L = lumGrid(c, cols, rows);
  const { ctx } = c;
  const fontAt = (px) => `600 ${px}px "JetBrains Mono", monospace`;
  ctx.fillStyle = c.set.light;
  ctx.font = fontAt(ch * 0.92);
  ctx.textAlign = "center";
  ctx.textBaseline = "top";

  let phrase = c.set.phrase;
  if (c.set.upper) phrase = phrase.toUpperCase();
  const chars = graphemes(phrase);
  const style = c.set.textStyle;
  let k = 0, lastSize = 0;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const v = L[y * cols + x];
      const lit = style === "shape" ? v >= c.set.thresh : v >= c.set.thresh * 0.25;
      if (!lit) {
        if (!c.set.flow) k++;
        continue;
      }
      const letter = chars[k++ % chars.length];
      if (letter === " ") continue;
      if (style === "fade") {
        ctx.globalAlpha = Math.min(1, 0.15 + v);
      } else if (style === "size") {
        const sz = Math.max(3, Math.round(ch * 0.92 * (0.3 + 0.8 * v) * 4) / 4);
        if (sz !== lastSize) { ctx.font = fontAt(sz); lastSize = sz; }
      }
      ctx.fillText(letter, x * cw + cw / 2, y * ch + (style === "size" ? (ch - lastSize) / 2 : 0));
    }
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
}

function renderLines(c, s) {
  const step = 2;
  const vertical = c.set.dir === "v";
  const cols = vertical ? Math.ceil(c.W / s) : Math.ceil(c.W / step);
  const rows = vertical ? Math.ceil(c.H / step) : Math.ceil(c.H / s);
  const L = lumGrid(c, cols, rows);
  c.ctx.fillStyle = c.set.light;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const w = s * 0.95 * L[y * cols + x];
      if (w < 0.3) continue;
      if (vertical) c.ctx.fillRect(x * s + (s - w) / 2, y * step, w, step);
      else c.ctx.fillRect(x * step, y * s + (s - w) / 2, step, w);
    }
  }
}

// cheap blur: shrink way down and stretch back up, screened on top
function applyGlow(c, amount) {
  if (amount <= 0) return;
  const { ctx, W, H } = c;
  const k = Math.max(8, Math.round(W / 14));
  const sm = document.createElement("canvas");
  sm.width = Math.max(1, Math.round(W / k * 1.6));
  sm.height = Math.max(1, Math.round(H / k * 1.6));
  const sx = sm.getContext("2d");
  sx.imageSmoothingQuality = "high";
  sx.drawImage(c.canvas, 0, 0, sm.width, sm.height);
  const md = document.createElement("canvas");
  md.width = sm.width * 4;
  md.height = sm.height * 4;
  const mx = md.getContext("2d");
  mx.imageSmoothingQuality = "high";
  mx.drawImage(sm, 0, 0, md.width, md.height);
  ctx.save();
  ctx.globalCompositeOperation = "screen";
  ctx.globalAlpha = amount;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(md, 0, 0, W, H);
  ctx.globalAlpha = amount * 0.6;
  ctx.drawImage(sm, 0, 0, W, H);
  ctx.restore();
}

// grain + rgb split, done with canvas blending instead of looping over every pixel in js (that was
// most of the frame time). grain is two random tiles: one lightens a little, one darkens a little
function noiseTile() {
  const n = 256, c = document.createElement("canvas");
  c.width = c.height = n;
  const x = c.getContext("2d"), img = x.createImageData(n, n);
  for (let i = 0; i < n * n; i++) {
    const v = Math.random() * 255;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return c;
}
let grainUp = null, grainDown = null, splitA = null, splitB = null;

function applyGrainAndShift(c, grain, shift) {
  if (grain <= 0 && shift <= 0) return;
  const { ctx, W, H } = c;
  ctx.save();

  if (shift > 0) {
    if (!splitA || splitA.width !== W || splitA.height !== H) {
      splitA = document.createElement("canvas"); splitB = document.createElement("canvas");
      splitA.width = splitB.width = W; splitA.height = splitB.height = H;
    }
    const channel = (cv, dx, color) => {
      const x = cv.getContext("2d");
      x.globalCompositeOperation = "copy";
      x.drawImage(c.canvas, 0, 0);           // underneath, so the strip the shift uncovers isn't empty
      x.globalCompositeOperation = "source-over";
      x.drawImage(c.canvas, dx, 0);
      x.globalCompositeOperation = "multiply";
      x.fillStyle = color;
      x.fillRect(0, 0, W, H);
    };
    channel(splitA, -shift, "#f00");   // red from the right
    channel(splitB, shift, "#00f");    // blue from the left
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = "#0f0";
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = "lighter";
    ctx.drawImage(splitA, 0, 0);
    ctx.drawImage(splitB, 0, 0);
  }

  if (grain > 0) {
    if (!grainUp) { grainUp = ctx.createPattern(noiseTile(), "repeat"); grainDown = ctx.createPattern(noiseTile(), "repeat"); }
    const ox = -Math.random() * 256, oy = -Math.random() * 256;
    ctx.translate(ox, oy);
    ctx.globalAlpha = grain * 0.5;
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = grainUp;
    ctx.fillRect(0, 0, W + 256, H + 256);
    ctx.globalAlpha = grain * 0.9;
    ctx.globalCompositeOperation = "multiply";
    ctx.fillStyle = grainDown;
    ctx.fillRect(0, 0, W + 256, H + 256);
  }

  ctx.restore();
}

// drawn per pixel instead of as paths, paths were way too slow at this size
function renderDiamonds(c, s) {
  const { W, H } = c;
  const cols = Math.ceil(W / s), rows = Math.ceil(H / s);
  const L = lumGrid(c, cols, rows);
  const cover = new Float32Array(W * H);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const v = L[y * cols + x];
      if (v < 0.03) continue;
      const cx = x * s + s / 2, cy = y * s + s / 2, r = s * 0.7 * Math.sqrt(v);
      const x1 = Math.min(W, Math.ceil(cx + r)), y1 = Math.min(H, Math.ceil(cy + r));
      for (let py = Math.max(0, Math.floor(cy - r)); py < y1; py++) {
        for (let px = Math.max(0, Math.floor(cx - r)); px < x1; px++) {
          const a = r - Math.abs(px + 0.5 - cx) - Math.abs(py + 0.5 - cy) + 0.5;
          if (a > cover[py * W + px]) cover[py * W + px] = Math.min(1, a);
        }
      }
    }
  }
  const image = c.ctx.createImageData(W, H);
  const d = image.data, dark = hex(c.set.shadow), lite = hex(c.set.light);
  for (let i = 0; i < cover.length; i++) {
    for (let k = 0; k < 3; k++) d[i * 4 + k] = dark[k] + (lite[k] - dark[k]) * cover[i];
    d[i * 4 + 3] = 255;
  }
  c.ctx.putImageData(image, 0, 0);
}
