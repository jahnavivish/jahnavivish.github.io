// page-to-page transition: the next page opens in a circle from wherever you clicked, the old one
// sinks back a little, page titles float across, and a few sparkles pop out.
// browsers without cross-page view transitions get a quick fade instead.
// loaded in <head> so it's listening before the first paint

(() => {
  const KEY = "jv-nav";
  const EASE = "cubic-bezier(0.65, 0, 0.25, 1)";
  const MS = 950;
  const root = document.documentElement;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const crossPage = "CSSViewTransitionRule" in window;

  function takeOrigin() {
    let o = null;
    try { o = JSON.parse(sessionStorage.getItem(KEY)); } catch {}
    sessionStorage.removeItem(KEY);
    return o;
  }

  let origin = takeOrigin();
  const nav = performance.getEntriesByType("navigation")[0];
  window.ARRIVED = !!origin || (nav && nav.type === "back_forward");

  // remember where the click was, for the next page
  document.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.target || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || url.pathname === location.pathname) return;
    const r = a.getBoundingClientRect();
    const x = e.clientX || r.left + r.width / 2, y = e.clientY || r.top + r.height / 2;
    sessionStorage.setItem(KEY, JSON.stringify({ x: x / innerWidth, y: y / innerHeight }));
    if (crossPage || calm) return;
    e.preventDefault();
    root.classList.add("leaving");
    setTimeout(() => { location.href = a.href; }, 280);
  }, true);

  function sparkle(x, y) {
    const ink = getComputedStyle(root).getPropertyValue("--ink").trim() || "#fff";
    const glyphs = ["✦", "◆", "✧", "♡", "✦", "·", "◆", "✧", "♡", "✦", "·", "✧"];
    glyphs.forEach((g, i) => {
      const s = document.createElement("span");
      s.textContent = g;
      s.setAttribute("aria-hidden", "true");
      const a = (i / glyphs.length) * Math.PI * 2 + Math.random() * 0.5;
      const d = 70 + Math.random() * 110;
      const dx = Math.cos(a) * d, dy = Math.sin(a) * d;
      const spin = (Math.random() - 0.5) * 220;
      s.style.cssText = `position:fixed;left:${x}px;top:${y}px;z-index:100;pointer-events:none;color:${ink};` +
        `font:${11 + Math.random() * 13}px/1 "JetBrains Mono",monospace;text-shadow:0 0 10px ${ink};`;
      root.appendChild(s);
      s.animate([
        { transform: "translate(-50%, -50%) scale(0)", opacity: 1 },
        { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(${spin}deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(calc(-50% + ${dx * 1.2}px), calc(-50% + ${dy * 1.2 + 18}px)) scale(0.5) rotate(${spin * 1.4}deg)`, opacity: 0 },
      ], { duration: 1100 + Math.random() * 400, delay: 140 + Math.random() * 120, easing: "cubic-bezier(0.2, 0.7, 0.2, 1)", fill: "backwards" })
        .onfinish = () => s.remove();
    });
  }

  window.sparkle = sparkle;

  function where() {
    const o = origin || { x: 0.5, y: 0.5 };
    origin = null;
    return [o.x * innerWidth, o.y * innerHeight];
  }

  // coming back through the back/forward cache: no script re-run, so pick up the click again
  window.addEventListener("pageshow", (e) => { if (e.persisted) origin = takeOrigin(); });

  window.addEventListener("pagereveal", (e) => {
    const vt = e.viewTransition;
    if (!vt || calm) return;
    root.classList.add("vt");
    const [x, y] = where();
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    vt.ready.then(() => {
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: MS, easing: EASE, pseudoElement: "::view-transition-new(root)" });
      root.animate({ transform: ["scale(1)", "scale(0.93)"], filter: ["brightness(1)", "brightness(0.5)"] },
        { duration: MS, easing: EASE, pseudoElement: "::view-transition-old(root)" });
      sparkle(x, y);
    });
  });

  // fallback arrival
  if (!crossPage && window.ARRIVED && !calm) {
    root.classList.add("arriving");
    window.addEventListener("DOMContentLoaded", () => { const [x, y] = where(); sparkle(x, y); });
  }
})();
