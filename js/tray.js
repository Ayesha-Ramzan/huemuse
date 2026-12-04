"use strict";
// Swipeable colour tray inside the paint bucket.
(() => {
  const bucket = $("bucket"), swatch = $("bswatch");
  const tray = document.createElement("div"); tray.className = "tray";
  tray.innerHTML = `<div class="tray-top">
      <div class="tray-groups" role="group" aria-label="Colour family"></div>
      <button class="btn sm" type="button" data-t="eye" title="Pick up any colour you can see on the screen">💧 Screen</button>
      <button class="btn sm" type="button" data-t="mix" title="Surprise me: a random colour">⤮ Random</button>
    </div>
    <div class="tray-row">
      <button class="tray-arrow" type="button" data-t="prev" aria-label="Swipe back">‹</button>
      <div class="tray-strip" tabindex="0" aria-label="All colours. Swipe or scroll."></div>
      <button class="tray-arrow" type="button" data-t="next" aria-label="Swipe forward">›</button>
    </div>
    <p class="tray-name" aria-live="polite"></p>`;
  bucket.append(tray);
  const strip = tray.querySelector(".tray-strip"), label = tray.querySelector(".tray-name"), q = (t) => tray.querySelector(`[data-t="${t}"]`);
  let group = "all", open = store.get("pl3-tray", true);

  const describe = (hex) => { const c = Book.info(hex); return `${c.name}${c.no ? " · " + c.no : ""} · ${c.hex}`; };
  function mark(reveal = false) {
    strip.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.hex === S.bucket));
    label.textContent = S.bucket ? `In your bucket: ${describe(S.bucket)}` : "Swipe, then click a colour to put it in the bucket.";
    if (reveal) strip.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  }
  function fill() {
    strip.innerHTML = "";
    const list = Book.catalogue().colours.filter((c) => group === "all" || c.group === group);
    const part = document.createDocumentFragment();
    list.forEach((c) => {
      const b = document.createElement("button"); b.type = "button"; b.dataset.hex = c.hex; b.draggable = false;
      b.title = describe(c.hex); b.innerHTML = `<i style="background:${c.hex}"></i><span>${esc(c.name)}</span>`;
      b.onclick = () => setBucket(c.hex);
      part.append(b);
    });
    strip.append(part); strip.scrollLeft = 0; mark();
  }
  function groups() {
    const box = tray.querySelector(".tray-groups"); box.innerHTML = "";
    ["all", ...COLOUR_GROUPS].forEach((g) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "chip"; b.textContent = g === "all" ? "All" : g;
      b.setAttribute("aria-pressed", g === group); b.onclick = () => { group = g; groups(); fill(); }; box.append(b);
    });
  }
  function setOpen(on) {
    open = on; tray.hidden = !on; store.set("pl3-tray", on);
    swatch.setAttribute("aria-expanded", on);
    swatch.title = on ? "Close the colour tray" : "Open all colours";
    if (on && !strip.children.length) { groups(); fill(); }
  }
  swatch.setAttribute("aria-label", "Bucket: open or close all colours");
  swatch.textContent = "🪣";
  swatch.onclick = () => setOpen(!open);

  // Swipe: arrows, mouse wheel, finger (native) and mouse drag.
  const move = (d) => strip.scrollBy({ left: d * strip.clientWidth * .85, behavior: "smooth" });
  q("prev").onclick = () => move(-1);
  q("next").onclick = () => move(1);
  strip.addEventListener("wheel", (e) => { if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; e.preventDefault(); strip.scrollLeft += e.deltaY * (e.deltaMode ? 30 : 1); }, { passive: false });
  let from = null, dragged = false;
  strip.addEventListener("pointerdown", (e) => { dragged = false; if (e.pointerType === "mouse" && e.button === 0) from = { x: e.clientX, left: strip.scrollLeft }; });
  addEventListener("pointermove", (e) => {
    if (!from) return;
    if (!e.buttons) { from = null; return; }
    const d = e.clientX - from.x;
    if (Math.abs(d) > 5) { dragged = true; strip.classList.add("dragging"); }
    if (dragged) strip.scrollLeft = from.left - d;
  });
  addEventListener("pointerup", () => { from = null; strip.classList.remove("dragging"); });
  // A swipe must not also pick the colour under the pointer.
  strip.addEventListener("click", (e) => { if (dragged) { e.stopPropagation(); e.preventDefault(); dragged = false; } }, true);
  strip.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); move(d / 3); });

  q("mix").onclick = () => { const all = [...strip.children]; if (!all.length) return; setBucket(all[Math.floor(Math.random() * all.length)].dataset.hex); mark(true); };
  q("eye").hidden = !window.EyeDropper;
  q("eye").onclick = async () => { try { const r = await new EyeDropper().open(); setBucket(r.sRGBHex); toast(`Picked ${r.sRGBHex.toUpperCase()}`); } catch {} };

  window.Tray = { mark: () => mark() };
  setOpen(open);
})();
