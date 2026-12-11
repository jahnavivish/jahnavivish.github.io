// "add to the bank" box. submissions go to my inbox through formspree

const DROP_URL = "https://formspree.io/f/xdezorge";

const addBtn = document.getElementById("add");
const drop = document.getElementById("drop");
const dropText = document.getElementById("drop-text");
const dropNote = document.getElementById("drop-note");
const sendBtn = drop.querySelector('button[type="submit"]');

function openDrop(open) {
  drop.hidden = !open;
  addBtn.setAttribute("aria-expanded", open);
  if (open) dropText.focus();
}

addBtn.addEventListener("click", () => openDrop(drop.hidden));

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !drop.hidden) { openDrop(false); addBtn.focus(); }
});

document.addEventListener("pointerdown", (e) => {
  if (!drop.hidden && !drop.contains(e.target) && !addBtn.contains(e.target)) openDrop(false);
});

drop.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!dropText.value.trim()) return;
  if (!DROP_URL) { dropNote.textContent = "not hooked up yet"; return; }

  sendBtn.disabled = true;
  dropNote.textContent = "sending...";
  try {
    const res = await fetch(DROP_URL, { method: "POST", body: new FormData(drop), headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(res.status);
    drop.reset();
    dropNote.textContent = "got it, thank you!";
  } catch {
    dropNote.textContent = "that didn't send, try again?";
  } finally {
    sendBtn.disabled = false;
  }
});
