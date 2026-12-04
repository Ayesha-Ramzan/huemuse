"use strict";
// Downloads, the video player and the sample brand logo.

const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "palette";
function download(name, data, type = "text/plain;charset=utf-8") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
  a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
const coloursOf = (p) => [...new Set([...Object.values(p.roles), ...(p.colors || [])])];
const likedText = (list) => list.map((p) => `${p.name}: ${coloursOf(p).join(", ")}`).join("\n");

function downloadPalettes(list, kind, file) {
  if (kind === "json") return download(`${file}.json`, JSON.stringify(list.map((p) => ({ name: p.name, roles: p.roles, colors: coloursOf(p) })), null, 2));
  if (kind === "css") return download(`${file}.css`, list.map((p, i) => `/* ${p.name.replace(/\*\//g, "")} */\n${i ? `.theme-${slug(p.name)}` : ":root"} {\n${Object.entries(p.roles).map(([k, v]) => `  --${k}: ${v};`).join("\n")}\n}`).join("\n\n") + "\n");
  // PNG card: one row of swatches per palette
  const rows = list.slice(0, 40), W = 1200, H = 220, c = document.createElement("canvas");
  c.width = W; c.height = H * rows.length;
  const g = c.getContext("2d");
  rows.forEach((p, r) => {
    const y = r * H, cols = coloursOf(p), w = (W - 60) / cols.length;
    g.fillStyle = "#FFFEFB"; g.fillRect(0, y, W, H);
    g.fillStyle = "#1D1A16"; g.font = "600 30px Georgia, serif"; g.fillText(p.name, 30, y + 46);
    cols.forEach((hex, i) => {
      g.fillStyle = hex; g.fillRect(30 + i * w, y + 66, w - 6, 130);
      g.fillStyle = onColor(hex); g.font = `600 ${Math.min(20, w / 6)}px monospace`; g.fillText(hex, 38 + i * w, y + 182);
    });
  });
  c.toBlob((b) => b && download(`${file}.png`, b));
}

// ---------- Colours from a picture or video ----------
// Main colours, most common first, skipping near-duplicates.
function pickColours(source, w, h) {
  const c = document.createElement("canvas"); c.width = 90; c.height = Math.max(1, Math.round(90 * h / w)) || 90;
  const g = c.getContext("2d"); g.drawImage(source, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data, bins = new Map();
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue;
    const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | d[i + 2] >> 4, b = bins.get(k) || [0, 0, 0, 0];
    b[0]++; b[1] += d[i]; b[2] += d[i + 1]; b[3] += d[i + 2]; bins.set(k, b);
  }
  const out = [];
  [...bins.values()].sort((a, b) => b[0] - a[0]).forEach((b) => {
    const hex = hexOf([b[1] / b[0], b[2] / b[0], b[3] / b[0]]);
    if (out.length < 6 && out.every((o) => Math.hypot(...rgb(o).map((v, i) => v - rgb(hex)[i])) > 48)) out.push(hex);
  });
  return out;
}
// Turns them into a palette, keeps it in Picks and shows it.
function paletteFromSource(source, w, h, fileName) {
  const colours = pickColours(source, w, h);
  if (!colours.length) return toast("No colours could be read from that file.");
  const roles = deriveRoles(colours.length > 1 ? colours : [colours[0], "#FFFFFF"], false), name = fileName.replace(/\.[^.]+$/, "").slice(0, 40) || "My file";
  const p = { key: "media::" + name + colours.join(""), section: "Imported", use: "From your file", name, mode: lum(roles.bg) < .2 ? "dark" : "light", moods: [], roles, colors: colours, why: `Colours taken from ${fileName}.` };
  if (!isLiked(p)) S.likes.push(slim(p));
  saveLists(); updatePickCount(); S.tab = "picks"; renderSide(); show(p, [p]); toast(`${colours.length} colours taken, saved in Favourites`);
}

// ---------- Video (videos only) ----------
const videoState = { url: null, name: "", paused: false, time: 0, colours: null, original: false };
function setClip(f) {
  if (!f.type.startsWith("video/")) return toast("The Video page takes video files only.");
  if (videoState.url) URL.revokeObjectURL(videoState.url);
  Object.assign(videoState, { url: URL.createObjectURL(f), name: f.name, paused: false, time: 0, colours: null, original: false, past: null });
}

// ---------- Image (pictures only) ----------
const imageState = { url: null, name: "", colours: null, original: false };
function setPicture(f) {
  if (!f.type.startsWith("image/")) return toast("The Image page takes pictures only.");
  if (imageState.url) URL.revokeObjectURL(imageState.url);
  Object.assign(imageState, { url: URL.createObjectURL(f), name: f.name, colours: null, original: false, past: null });
}

// ---------- Brand logo ----------
const brand = (() => { try { const v = JSON.parse(localStorage.getItem("pl3-brand")); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; } catch { return {}; } })(); // loads before app.js, so no store helper here
if (!["crest", "gem", "orbit"].includes(brand.style)) delete brand.style;
["name", "tag", "ownName", "font", "fontRow"].forEach((k) => { if (typeof brand[k] !== "string") delete brand[k]; });
if (brand.own && !String(brand.own).startsWith("data:image/")) delete brand.own;
if (brand.own) brand.ownName ??= "logo";
brand.style ||= "crest"; brand.name ??= "Maison Aurelle"; brand.tag ??= "Fine goods · Est. 2026";
const saveBrand = () => { try { localStorage.setItem("pl3-brand", JSON.stringify(brand)); } catch { toast("This logo is too large to remember after a reload."); } };
// Your logo is scaled down and kept as a PNG, so transparency stays.
function setLogo(f, done) {
  if (!f.type.startsWith("image/")) return toast("The Logo page takes pictures only.");
  const url = URL.createObjectURL(f), img = new Image();
  img.onload = () => {
    const w = img.naturalWidth || 600, h = img.naturalHeight || 600, k = Math.min(1, 900 / Math.max(w, h)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url); brand.own = c.toDataURL("image/png"); brand.ownName = f.name; brand.mono = false; saveBrand(); done();
  };
  img.onerror = () => { URL.revokeObjectURL(url); toast("This browser cannot show that picture."); };
  img.src = url;
}
function ownLogoPng(colour) {
  const img = new Image();
  img.onload = () => {
    const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
    const g = c.getContext("2d"); g.drawImage(img, 0, 0);
    if (colour) { g.globalCompositeOperation = "source-in"; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height); }
    c.toBlob((b) => b && download(slug(brand.ownName.replace(/\.[^.]+$/, "")) + "-logo.png", b));
  };
  img.src = brand.own;
}
const MARKS = {
  crest: (l) => `<g data-part="Logo mark"><g class="lg-mark"><path d="M260 18c44 0 74 30 74 76v70H186V94c0-46 30-76 74-76z"/></g></g>
    <g data-part="Logo detail"><g class="lg-accent"><path d="M260 28c38 0 64 27 64 67v59H196V95c0-40 26-67 64-67zm0 3c-36 0-61 25-61 64v56h122V95c0-39-25-64-61-64z" fill-rule="evenodd"/><path d="M260 38l5 8-5 8-5-8z"/></g></g>
    <g data-part="Logo letter"><g class="lg-letter"><text x="260" y="127" text-anchor="middle" font-size="76">${l}</text></g></g>`,
  gem: (l) => `<g data-part="Logo mark"><g class="lg-mark"><path d="M260 16l78 78-78 78-78-78z"/></g></g>
    <g data-part="Logo detail"><g class="lg-accent"><path d="M260 16l78 78h-14l-64-64-64 64h-14z"/><circle cx="260" cy="150" r="4"/></g></g>
    <g data-part="Logo letter"><g class="lg-letter"><text x="260" y="119" text-anchor="middle" font-size="72">${l}</text></g></g>`,
  orbit: (l) => `<g data-part="Logo mark"><g class="lg-mark"><circle cx="260" cy="94" r="62"/></g></g>
    <g data-part="Logo detail"><g class="lg-accent"><path d="M165 94c0-17 43-31 95-31s95 14 95 31-43 31-95 31-95-14-95-31zm5 3c4 13 43 24 90 24s90-12 90-27-40-27-90-27-90 12-90 30z" transform="rotate(-18 260 94)"/><circle cx="329" cy="53" r="8"/></g></g>
    <g data-part="Logo letter"><g class="lg-letter"><text x="260" y="118" text-anchor="middle" font-size="70">${l}</text></g></g>`
};
function logoSvg() {
  const name = brand.name.trim() || "Brandname", letter = esc(Array.from(name)[0].toUpperCase());
  const font = window.Fonts?.logoFont(brand.font), script = !!font?.script;
  const size = Math.min(script ? 56 : 40, (script ? 900 : 600) / Math.max(8, name.length));
  const family = (font ? font.css + ", " : "") + "Georgia, 'Times New Roman', serif";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 270" role="img" aria-label="${esc(name)} logo" font-family="${family}">${MARKS[brand.style](letter)}
    <g data-part="Brand name"><g class="lg-name"><text x="260" y="222" text-anchor="middle" font-size="${size}" letter-spacing="${script ? 0 : 4}">${esc(script ? name : name.toUpperCase())}</text></g></g>
    <g data-part="Tagline"><g class="lg-tag"><text x="260" y="251" text-anchor="middle" font-size="14" letter-spacing="3" font-family="Arial, sans-serif">${esc(brand.tag.toUpperCase())}</text></g></g></svg>`;
}
// Painting a logo part sets fill on the outer group; the inner group must inherit it.
function setupBrand(root) {
  const box = root.querySelector(".br-logo"); if (!box) return;
  const draw = () => {
    if (!brand.own) box.innerHTML = logoSvg();
    else box.innerHTML = brand.mono ? `<div class="own-mono" data-part="Logo colour" role="img" aria-label="Your logo"></div>` : `<img class="own-logo" alt="Your logo">`;
    if (brand.own) {
      const el = box.firstElementChild;
      if (brand.mono) { el.style.maskImage = el.style.webkitMaskImage = `url("${brand.own}")`; } else el.src = brand.own;
    }
    root.querySelectorAll(".br-own").forEach((b) => { b.hidden = !brand.own; });
    root.querySelectorAll(".br-sample").forEach((x) => { x.hidden = !!brand.own; });
    root.querySelector('[data-own="mono"]').setAttribute("aria-pressed", !!brand.mono);
    const name = brand.name.trim() || "Brandname";
    const mini = root.querySelector(".br-mini"), chosen = window.Fonts?.logoFont(brand.font);
    mini.style.fontFamily = chosen ? chosen.css + ", serif" : "";
    mini.textContent = brand.own ? "" : Array.from(name)[0].toUpperCase();
    if (brand.own) mini.append(Object.assign(new Image(), { src: brand.own, alt: "" }));
    root.querySelector(".br-mail").textContent = `hello@${slug(name).replace(/-/g, "")}.com`;
    root.querySelectorAll("[data-logo]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.logo === brand.style));
  };
  const save = () => { saveBrand(); draw(); };
  root.querySelector(".br-file").onchange = (e) => { if (e.target.files[0]) setLogo(e.target.files[0], renderStage); };
  root.querySelector('[data-own="mono"]').onclick = () => { brand.mono = !brand.mono; save(); renderStage(); };
  root.querySelector('[data-own="remove"]').onclick = () => { delete brand.own; brand.mono = false; save(); renderStage(); };
  root.querySelector('[data-own="colours"]').onclick = () => { const i = new Image(); i.onload = () => paletteFromSource(i, i.width, i.height, brand.ownName); i.src = brand.own; };
  const nm = root.querySelector(".br-name"), tg = root.querySelector(".br-tag");
  nm.value = brand.name; tg.value = brand.tag;
  nm.oninput = () => { brand.name = nm.value; save(); };
  tg.oninput = () => { brand.tag = tg.value; save(); };
  root.querySelectorAll("[data-logo]").forEach((b) => { b.onclick = () => { brand.style = b.dataset.logo; save(); }; });
  root.querySelectorAll("[data-logodl]").forEach((b) => { b.onclick = () => (brand.own ? ownLogoPng(brand.mono ? getComputedStyle(box.firstElementChild).backgroundColor : null) : exportLogo(box.querySelector("svg"), b.dataset.logodl)); });
  draw();
}
async function exportLogo(svg, kind) {
  const copySvg = svg.cloneNode(true), from = svg.querySelectorAll("path,circle,text"), to = copySvg.querySelectorAll("path,circle,text");
  // Bake the on-screen colours into the file so it looks the same anywhere.
  from.forEach((el, i) => {
    const probe = document.createElement("canvas").getContext("2d"), fill = getComputedStyle(el).fill;
    probe.fillStyle = fill; to[i].setAttribute("fill", fill.startsWith("rgb") ? fill : probe.fillStyle);
  });
  copySvg.querySelectorAll("[class],[style],[data-part]").forEach((el) => { el.removeAttribute("class"); el.removeAttribute("style"); el.removeAttribute("data-part"); el.removeAttribute("data-pbg"); });
  copySvg.setAttribute("width", 1040); copySvg.setAttribute("height", 540);
  if (window.Fonts?.logoFont(brand.font)) {
    try {
      const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
      style.textContent = await window.Fonts.embed(brand.font, [...copySvg.querySelectorAll("text")].map((t) => t.textContent).join(""));
      copySvg.prepend(style);
    } catch { toast("The font could not be packed into the file (no internet?). It may look different elsewhere.", 4000); }
  }
  const text = new XMLSerializer().serializeToString(copySvg), file = slug(brand.name) + "-logo";
  if (kind === "svg") return download(file + ".svg", text, "image/svg+xml");
  const img = new Image();
  img.onload = () => setTimeout(() => { const c = document.createElement("canvas"); c.width = 1040; c.height = 540; c.getContext("2d").drawImage(img, 0, 0); c.toBlob((b) => b && download(file + ".png", b)); }, 150); // a packed font needs a moment
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(text);
}

// Import buttons sit in the middle of the area that receives the file.
function centreImport(root) {
  const put = (input, into, how) => {
    const label = root.querySelector(input)?.parentElement, box = root.querySelector(into);
    if (!label || !box) return;
    label.classList.add("mid-import"); label.setAttribute("data-ui", ""); box[how](label);
  };
  if (!videoState.url) put(".v-file", ".video", "append");
  if (!imageState.url) { put(".i-file", ".i-empty", "append"); const tools = root.querySelector(".i-tools"); if (tools) tools.hidden = true; }
  put(".br-file", ".br-logo", "after");
}
function decorate(root) { setupVideo(root); setupImage(root); setupBrand(root); centreImport(root); }

// ---------- ZIP (stored, no compression) ----------
function zip(files) {
  const table = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
  const crc = (d) => { let c = ~0; for (const b of d) c = table[(c ^ b) & 255] ^ (c >>> 8); return ~c >>> 0; };
  const u16 = (v) => [v & 255, (v >> 8) & 255], u32 = (v) => [...u16(v & 65535), ...u16(v >>> 16)];
  const enc = new TextEncoder(), parts = [], dir = []; let offset = 0;
  files.forEach(([name, text]) => {
    const n = enc.encode(name), d = typeof text === "string" ? enc.encode(text) : text;
    const common = [...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(crc(d)), ...u32(d.length), ...u32(d.length), ...u16(n.length), ...u16(0)];
    const local = new Uint8Array([...u32(0x04034b50), ...common]);
    parts.push(local, n, d);
    dir.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...common, ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(offset)]), n);
    offset += local.length + n.length + d.length;
  });
  const size = dir.reduce((s, x) => s + x.length, 0);
  const end = new Uint8Array([...u32(0x06054b50), ...u32(0), ...u16(files.length), ...u16(files.length), ...u32(size), ...u32(offset), ...u16(0)]);
  return new Blob([...parts, ...dir, end], { type: "application/zip" });
}
