// the lotus clip drawn in one of the effects, filling a box. used by the inner pages.
// it sways between half and fully open by itself, then follows the cursor once it moves.
// needs effects.js loaded first. returns { pause(true/false) }

function startLotus({ canvas, box, look, pal, range = [0.4, 1] }) {
  const FOLDER = "frames", FRAME_COUNT = 144;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mk = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

  const frames = Array.from({ length: FRAME_COUNT }, (_, i) => {
    const img = new Image();
    img.src = `${FOLDER}/frame_${String(i + 1).padStart(3, "0")}.jpg`;
    return img;
  });

  let c = null, shown = -1, paused = false;
  function resize() {
    const W = Math.max(1, Math.round(box.clientWidth)), H = Math.max(1, Math.round(box.clientHeight));
    canvas.width = W; canvas.height = H;
    const src = mk(W, H), lum = mk(1, 1);
    c = { canvas, src, lum, W, H,
          ctx: canvas.getContext("2d"),
          sctx: src.getContext("2d", { willReadFrequently: true }),
          lctx: lum.getContext("2d", { willReadFrequently: true }),
          set: { ...DEFAULTS, ...look, shadow: pal[0], light: pal[1] } };
    shown = -1;
  }

  function render(img) {
    const scale = Math.max(c.W / img.naturalWidth, c.H / img.naturalHeight);
    const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
    c.sctx.drawImage(img, (c.W - w) / 2, (c.H - h) / 2, w, h);
    c.ctx.fillStyle = c.set.shadow;
    c.ctx.fillRect(0, 0, c.W, c.H);
    const s = c.set.cell;
    if (c.set.mode === "dither")   renderDither(c, Math.ceil(c.W / s), Math.ceil(c.H / s), s);
    if (c.set.mode === "lines")    renderLines(c, s);
    if (c.set.mode === "diamonds") renderDiamonds(c, s);
    applyGlow(c, c.set.glow);
    applyGrainAndShift(c, c.set.grain, Math.round(c.set.chroma));
  }

  const lo = range[0] * (FRAME_COUNT - 1), hi = range[1] * (FRAME_COUNT - 1);
  let target = hi * 0.9, current = target, idle = !calm, swayDir = -1, last = performance.now();

  window.addEventListener("pointermove", (e) => {
    idle = false;
    target = lo + Math.min(1, Math.max(0, e.clientX / window.innerWidth)) * (hi - lo);
  });

  function step(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (paused) { requestAnimationFrame(step); return; }
    if (idle) {
      current += swayDir * 10 * dt;
      if (current < lo + (hi - lo) * 0.45) swayDir = 1;
      if (current > hi) { current = hi; swayDir = -1; }
    } else {
      current += (target - current) * 0.16;
    }
    const idx = Math.round(current);
    const img = frames[idx];
    if (idx !== shown && img.complete && img.naturalWidth) {
      render(img);
      if (shown < 0) canvas.classList.add("ready");
      shown = idx;
    }
    requestAnimationFrame(step);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame((t) => { last = t; step(t); });
  return { pause(v) { paused = v; } };   // e.g. while something covers it
}
