"use strict";
// Fonts page: the fonts from the reference video, free logo fonts, and your own font files.
// Loaded before app.js (the logo needs it), so nothing from app.js is used until a function is called.
(() => {
  const FREE = {
    "Luxury serif": ["Italiana", "Cormorant Garamond", "Bellefair", "Marcellus", "Forum", "Gloock", "Prata", "Playfair Display", "DM Serif Display", "Bodoni Moda", "Fraunces", "Castoro", "Cinzel", "Cinzel Decorative", "Yeseva One", "Rozha One"],
    "Unique display": ["Poiret One", "Limelight", "Federo", "Julius Sans One", "Megrim", "Syne", "Unbounded", "Monoton", "Bungee Shade", "Major Mono Display"],
    "Script": ["Great Vibes", "Parisienne", "Allura", "Pinyon Script", "Italianno", "Sacramento", "Tangerine", "Dancing Script"],
    "Clean modern": ["Tenor Sans", "Josefin Sans", "Outfit", "Urbanist", "Space Grotesk", "Montserrat", "Poppins"]
  };
  const ALL_FREE = Object.values(FREE).flat();
  // The five names shown in the reference video. Their files are not shipped with the app: see the licence note.
  const VIDEO = [
    { name: "Blore", like: "Gloock", licence: "Listed as free for personal use only. Commercial use needs a licence from the designer." },
    { name: "Fugi", like: "Forum", licence: "No official source found. Check who made it before using it." },
    { name: "Listian", like: "Italiana", licence: "Mostly listed as personal use only (sites disagree). Check before commercial use." },
    { name: "Kaftan", like: "Marcellus", licence: "Listed as free for personal use only. Commercial licence from the designer." },
    { name: "Qwergi", like: "Bellefair", licence: "Listed as free for personal use only. Commercial licence needed for client work." }
  ];
  const sheetUrl = (families, text) => "https://fonts.googleapis.com/css2?" + families.map((f) => "family=" + f.replace(/ /g, "+")).join("&") + (text ? "&text=" + encodeURIComponent(text) : "") + "&display=swap";

  // Fonts from your own files, kept in this browser.
  let mine = [];
  try { const v = JSON.parse(localStorage.getItem("pl3-fonts")); if (Array.isArray(v)) mine = v.filter((f) => f && typeof f.name === "string" && /^[\w -]+$/.test(f.name) && String(f.data).startsWith("data:")); } catch {}
  const own = (name) => mine.find((f) => f.name === name);
  const register = async (f) => { const face = new FontFace("PL " + f.name, `url(${f.data})`); await face.load(); document.fonts.add(face); };
  mine.forEach((f) => register(f).catch(() => {}));

  const loaded = new Set();
  function ensure(families) {
    const need = families.filter((f) => ALL_FREE.includes(f) && !loaded.has(f));
    if (!need.length) return;
    need.forEach((f) => loaded.add(f));
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: sheetUrl(need) });
    link.onerror = () => { need.forEach((f) => loaded.delete(f)); link.remove(); window.toast?.("Free fonts need the internet. Check your connection.", 3000); };
    document.head.append(link);
  }
  // What the logo should use for a saved choice; null means the app's normal serif.
  function logoFont(choice) {
    if (own(choice)) return { name: choice, css: `'PL ${choice}'`, script: false, own: true };
    if (!ALL_FREE.includes(choice)) return null;
    ensure([choice]);
    return { name: choice, css: `'${choice}'`, script: FREE.Script.includes(choice), own: false };
  }
  const asData = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
  // The @font-face rule with the font inside it, so a downloaded logo looks the same on any computer.
  async function embed(choice, text) {
    const f = logoFont(choice); if (!f) return "";
    if (f.own) return `@font-face{font-family:'PL ${f.name}';src:url(${own(f.name).data})}`;
    const res = await fetch(sheetUrl([f.name], text)); if (!res.ok) throw new Error("font");
    let css = await res.text();
    for (const [, url] of [...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)]) {
      const file = await fetch(url); if (!file.ok) throw new Error("font");
      css = css.split(url).join(await asData(await file.blob()));
    }
    return css;
  }

  async function addFile(file, name) {
    if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) return toast("Choose a font file: .ttf, .otf, .woff or .woff2");
    if (file.size > 2e6) return toast("That font file is larger than 2 MB.");
    const clean = (name || file.name.replace(/\.[^.]+$/, "")).replace(/[^\w -]+/g, " ").trim().slice(0, 40) || "My font";
    try {
      const f = { name: clean, data: await asData(file) };
      await register(f);
      mine = [...mine.filter((x) => x.name !== clean), f];
      let kept = true; try { localStorage.setItem("pl3-fonts", JSON.stringify(mine)); } catch { kept = false; }
      apply({ id: clean, font: clean }); if (S.page === "fonts") render();
      if (!kept) toast(`${clean} added for now. It is too large to remember after a reload.`, 3500);
    } catch { toast("This file could not be read as a font."); }
  }
  function removeOwn(name) {
    mine = mine.filter((x) => x.name !== name);
    try { localStorage.setItem("pl3-fonts", JSON.stringify(mine)); } catch {}
    if (brand.font === name) apply(null);
    render();
  }

  const state = { text: "", size: 44, group: "All" };
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || "", textContent: text || "" });
  const button = (label, fn, cls = "btn sm") => { const b = el("button", cls, label); b.type = "button"; b.onclick = fn; return b; };
  function picker(label, fn, cls = "btn sm") {
    const wrap = el("label", cls, label), input = Object.assign(document.createElement("input"), { type: "file", accept: ".ttf,.otf,.woff,.woff2", hidden: true });
    input.onchange = () => { if (input.files[0]) fn(input.files[0]); input.value = ""; };
    wrap.append(input); return wrap;
  }
  const groupOfFont = (name) => Object.keys(FREE).find((g) => FREE[g].includes(name));
  // Every row of the list: what it is called, and which font it really puts on the page.
  function rows() {
    const video = VIDEO.map((v) => ({ id: v.name, group: "From your video", font: own(v.name) ? v.name : v.like, video: v, hint: own(v.name) ? "your file" : `similar: ${v.like}` }));
    const others = mine.filter((f) => !VIDEO.some((v) => v.name === f.name)).map((f) => ({ id: f.name, group: "My fonts", font: f.name, mine: true, hint: "your file" }));
    return [...video, ...others, ...Object.entries(FREE).flatMap(([group, list]) => list.map((n) => ({ id: n, group, font: n, hint: "free" })))];
  }
  const current = () => (logoFont(brand.font) ? rows().find((r) => r.id === brand.fontRow && r.font === brand.font) || rows().find((r) => r.font === brand.font) : null);

  // ----- Putting the chosen font on the work -----
  // Script and decorative fonts are only readable large, so they go on headings; the others go on all the text.
  const headingsOnly = (name) => ["Script", "Unique display"].includes(groupOfFont(name));
  const stack = (f) => `${f.css}, ${f.script ? "cursive" : "serif"}`;
  const sheet = document.head.appendChild(document.createElement("style"));
  function paintStage() {
    const f = logoFont(brand.font);
    if (!f) { sheet.textContent = ""; return; }
    const heads = "h1, h2, h3, h4, b";
    const pick = headingsOnly(f.name)
      ? `#stage .pv:not(.i-frame) :is(${heads}):not([data-ui] *), #stage .video :is(.v-lower b)`
      : `#stage .pv:not(.i-frame), #stage .pv:not(.i-frame) *:not(svg *):not([data-ui]):not([data-ui] *), #stage .video .v-lower *, #stage .video .v-sub`;
    sheet.textContent = `${pick} { font-family:${stack(f)} !important; }`;
  }
  // CSS that puts the font into an imported app (My Page and its downloads). The original files are never edited.
  function pageCss() {
    const f = logoFont(brand.font); if (!f) return null;
    const mineFile = own(f.name);
    const load = f.own ? `@font-face { font-family:'PL ${f.name}'; src:url(${mineFile.data}); }` : `@import url("${sheetUrl([f.name])}");`;
    const pick = headingsOnly(f.name) ? "h1, h2, h3, h4, h5, h6" : "body, body *:not(i):not(svg *):not(code):not(pre):not([class*=icon]):not([class*=fa-])";
    return { load, rule: `${pick} { font-family:${stack(f)} !important; }`, own: f.own };
  }
  // Click a font and it is added; a font that is already there is replaced.
  function apply(row) {
    if (row) { brand.font = row.font; brand.fontRow = row.id; } else { delete brand.font; delete brand.fontRow; }
    saveBrand(); paintStage();
    window.Lab?.fontChanged();
    if (S.page === "logo") renderStage();
    mark(); window.Dock?.refresh();
    toast(row ? `${row.id} added${brand.own && S.page === "logo" ? " (your logo is a picture, so it keeps its own letters)" : ""}` : "Font removed", 2200);
  }

  // ----- The vertical list, used by the Fonts page and by the Font tool -----
  function list(rowsShown, withTools) {
    const box = el("div", "font-list"); let group = "";
    rowsShown.forEach((r) => {
      if (r.group !== group) box.append(el("h4", "font-group", group = r.group));
      const line = el("div", "font-row"); line.dataset.font = r.id;
      const main = button("", () => apply(r), "font-pick"), f = logoFont(r.font);
      const name = el("span", "font-name", r.id); name.style.fontFamily = stack(f);
      main.append(name, el("small", "", r.hint), el("em", "", "✓"));
      line.append(main);
      if (withTools) {
        const tools = el("div", "font-tools");
        const css = f.own ? null : `@import url("${sheetUrl([r.font])}");\nfont-family: "${r.font}", ${f.script ? "cursive" : "serif"};`;
        if (css) { const c = button("CSS", () => copy(css, "CSS copied"), "font-tool"); c.title = `Copy the CSS for ${r.font}`; tools.append(c); }
        if (r.video && !own(r.id)) {
          const add = picker("⤒", (file) => addFile(file, r.id), "font-tool"); add.title = "Add the real font file. " + r.video.licence; add.setAttribute("aria-label", `Add the ${r.id} font file`);
          const find = Object.assign(el("a", "font-tool", "↗"), { href: "https://www.google.com/search?q=" + encodeURIComponent(r.id + " font official licence"), target: "_blank", rel: "noopener noreferrer", title: "Find it. " + r.video.licence });
          find.setAttribute("aria-label", `Search for the ${r.id} font`); tools.append(add, find);
        }
        if (own(r.id)) { const x = button("✕", () => removeOwn(r.id), "font-tool"); x.title = "Remove this file"; x.setAttribute("aria-label", `Remove ${r.id}`); tools.append(x); }
        line.append(tools);
      }
      box.append(line);
    });
    return box;
  }
  function mark() {
    const now = current();
    document.querySelectorAll(".font-row").forEach((x) => { const on = x.dataset.font === now?.id; x.classList.toggle("on", on); x.querySelector(".font-pick").setAttribute("aria-pressed", on); });
    sample();
  }
  function sample() {
    const box = document.getElementById("font-preview"); if (!box) return;
    const now = current(), f = now && logoFont(now.font), r = S.cur.roles;
    box.style.setProperty("--f-bg", r.bg);
    box.style.setProperty("--f-ink", fixContrast(r.text, r.bg, 7));
    box.style.setProperty("--f-main", fixContrast(r.primary, r.bg, 4.5));
    box.style.setProperty("--f-btn", r.primary); box.style.setProperty("--f-on", onColor(r.primary));
    const family = f ? stack(f) : "Georgia, serif", bodyFamily = f && !headingsOnly(f.name) ? family : "system-ui, sans-serif";
    box.innerHTML = "";
    const big = el("p", "fp-big", state.text || "Maison Aurelle"); big.style.fontFamily = family;
    const text = el("div", "fp-text"); text.style.fontFamily = bodyFamily;
    text.append(el("p", "", "Fine goods, made slowly. The quick brown fox jumps over the lazy dog. 0123456789"), el("span", "fp-btn", "Shop the collection"));
    box.append(big, text);
    const note = el("p", "font-note", now ? `Added: ${now.id}${now.id !== now.font ? ` (shown with ${now.font})` : ""}. It is on your designs, logo and My Page.${headingsOnly(now.font) ? " This style goes on headings only." : ""}` : "Click a font in the list to add it. Click another to replace it.");
    if (now?.video) note.textContent += " " + now.video.licence;
    const actions = el("div", "font-actions");
    actions.append(button("See on design", () => go("preview")), button("See on logo", () => go("logo")), button("See on My Page", () => go("lab")), button("Remove font", () => apply(null)));
    actions.lastChild.disabled = !now;
    box.parentElement.querySelectorAll(".font-note, .font-actions").forEach((x) => x.remove());
    box.after(note, actions);
  }
  function cards() {
    const out = document.getElementById("font-column"); out.innerHTML = "";
    const shown = rows().filter((r) => state.group === "All" || r.group === state.group);
    out.append(shown.length ? list(shown, true) : el("p", "note", "No fonts here yet. Use “Import my font”."));
    mark();
  }
  function render() {
    const view = document.getElementById("view-fonts"); if (!view) return;
    ensure(ALL_FREE);
    view.style.setProperty("--f-size", state.size + "px");
    view.innerHTML = "";
    const top = el("section", "sec font-top"), title = el("div", "title");
    title.append(el("h3", "", "Fonts"), el("small", "", `${VIDEO.length} from your video · ${ALL_FREE.length} free logo fonts · click one to add it`));
    const text = Object.assign(el("input", "font-text"), { type: "text", placeholder: "Type your brand name to try it", value: state.text, maxLength: 60 });
    text.setAttribute("aria-label", "Preview text");
    text.oninput = () => { state.text = text.value; sample(); };
    const size = Object.assign(document.createElement("input"), { type: "range", min: 28, max: 96, value: state.size });
    size.setAttribute("aria-label", "Preview size");
    size.oninput = () => { state.size = Number(size.value); view.style.setProperty("--f-size", state.size + "px"); };
    const chips = el("div", "font-chips");
    ["All", "From your video", ...Object.keys(FREE), "My fonts"].forEach((g) => { const b = button(g, () => { state.group = g; chips.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); cards(); }, "chip"); b.setAttribute("aria-pressed", state.group === g); chips.append(b); });
    const bar = el("div", "font-bar"); bar.append(text, size, picker("⤒ Import my font", (f) => addFile(f)));
    top.append(title, bar, chips);
    const split = el("div", "font-split"), column = el("section", "sec"), side = el("section", "sec font-side"), preview = el("div");
    column.id = "font-column"; preview.id = "font-preview"; side.append(preview);
    split.append(column, side); view.append(top, split); cards();
  }
  // The same list inside the Font tool, so it can be tried while looking at your work.
  function toolList() { ensure(ALL_FREE); const box = list(rows(), false); queueMicrotask(mark); return box; }
  // The Font tab of the side panel.
  function sideList() {
    const box = el("div"), bar = el("div", "font-actions");
    bar.append(button("Remove font", () => apply(null)), button("All fonts and import…", () => go("fonts")));
    box.append(bar, toolList()); return box;
  }
  paintStage();
  window.Fonts = { sideList, render, logoFont, embed, ensure, pageCss, toolList, apply, repaint: paintStage, chosen: () => current(), _free: ALL_FREE };
})();
