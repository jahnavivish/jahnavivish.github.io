// resume / contact page: message form on the left, the lotus in floyd-steinberg on the right
// (lotus.js) with the resume badge sitting on it. messages go to my inbox through formsubmit.co.
// INBOX is formsubmit's alias for the address, so the real email isn't sitting in the page source

const INBOX = "71f68767312e8cee1252c1e5edcd8202";

startLotus({
  canvas: document.getElementById("lotus"),
  box: document.getElementById("art"),
  look: { mode: "dither", algo: "fs", levels: 5, cell: 2, contrast: 1.2, gamma: 1.2, glow: 0.3, grain: 0.08 },
  pal: PALETTES.Graphite,
});

const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---- mail ----

const form = document.getElementById("mail");
const statusEl = document.getElementById("status");
const sendBtn = form.querySelector('button[type="submit"]');

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const email = data.email.trim(), subject = data.subject.trim(), message = data.message.trim();

  if (!subject) { statusEl.textContent = "what's it about?"; form.subject.focus(); return; }
  if (!message) { statusEl.textContent = "write a little something first"; form.message.focus(); return; }
  if (!email) { statusEl.textContent = "sign it with your email so i can write back"; form.email.focus(); return; }
  if (!form.email.checkValidity()) { statusEl.textContent = "that email doesn't look right"; form.email.focus(); return; }

  sendBtn.disabled = true;
  statusEl.textContent = "sending...";
  try {
    if (!data._honey) {
      const res = await fetch(`https://formsubmit.co/ajax/${INBOX}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          email, subject, message,
          _subject: `portfolio: ${subject}`,
          _replyto: email,
          _template: "box",
          _captcha: "false",
        }),
      });
      const out = await res.json().catch(() => ({}));
      if (!res.ok || String(out.success) !== "true") throw new Error(out.message || res.status);
    }
    form.reset();
    statusEl.textContent = "sent! i'll get back to you soon ♡";
    const r = sendBtn.getBoundingClientRect();
    if (window.sparkle && !calm) window.sparkle(r.left + r.width / 2, r.top + r.height / 2);
  } catch (err) {
    console.warn("contact form:", err.message);
    statusEl.textContent = "that didn't send, try again?";
  } finally {
    sendBtn.disabled = false;
  }
});

// ---- pen marks (scribble.js) ----

function pens(first) {
  const still = !first;
  document.querySelectorAll(".line").forEach((el, i) => underline(el, { back: false, delay: 0.4 + i * 0.35, dur: 0.6, width: 1.4, still }));
  circle(sendBtn, { delay: 1.2, dur: 0.7, width: 1.7, still, loose: 0.6 });
  document.querySelectorAll(".elsewhere a").forEach((el, i) => underline(el, { back: false, delay: 1.5 + i * 0.2, dur: 0.4, width: 1.2, still, drop: -6 }));
}
document.fonts.ready.then(() => pens(true));
let penTimer;
window.addEventListener("resize", () => { clearTimeout(penTimer); penTimer = setTimeout(() => pens(false), 150); });
