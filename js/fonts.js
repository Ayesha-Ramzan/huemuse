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
      render(); toast(kept ? `${clean} added` : `${clean} added for now. It is too large to remember after a reload.`, 3000);
    } catch { toast("This file could not be read as a font."); }
  }
  function removeOwn(name) {
    mine = mine.filter((x) => x.name !== name);
    try { localStorage.setItem("pl3-fonts", JSON.stringify(mine)); } catch {}
    if (brand.font === name) { delete brand.font; saveBrand(); }
    render();
  }

  const state = { text: "", size: 44, group: "All" };
  function useInLogo(name) {
    if (name) brand.font = name; else delete brand.font;
    saveBrand(); go("logo"); renderStage();
    // An imported logo picture is never thrown away; the font applies to the drawn logo.
    if (brand.own) return toast("Font saved. Your logo is a picture, so press “Sample logo” to see the font.", 4500);
    toast(name ? `Logo now uses ${name}` : "Logo uses the normal font again");
  }
  const el = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls || "", textContent: text || "" });
  const button = (label, fn, cls = "btn sm") => { const b = el("button", cls, label); b.type = "button"; b.onclick = fn; return b; };
  function picker(label, fn) {
    const wrap = el("label", "btn sm", label), input = Object.assign(document.createElement("input"), { type: "file", accept: ".ttf,.otf,.woff,.woff2", hidden: true });
    input.onchange = () => { if (input.files[0]) fn(input.files[0]); input.value = ""; };
    wrap.append(input); return wrap;
  }
  function card({ name, css, note, actions, cssText }) {
    const c = el("article", "font-card");
    const sample = el("p", "font-sample", state.text || name); sample.style.fontFamily = `${css}, serif`;
    const head = el("div", "font-head");
    head.append(button(name, () => copy(name, `Copied ${name}`), "font-name"));
    const row = el("div", "font-actions");
    if (cssText) row.append(button("Copy CSS", () => copy(cssText, "CSS copied")));
    row.append(...actions);
    c.append(sample, head); if (note) c.append(el("p", "font-note", note)); c.append(row);
    return c;
  }
  const freeCard = (name, group) => card({ name, css: `'${name}'`, note: group + " · free, also for commercial work",
    cssText: `@import url("${sheetUrl([name])}");\nfont-family: "${name}", ${group === "Script" ? "cursive" : "serif"};`, actions: [button("Use in logo", () => useInLogo(name), "btn sm primary")] });

  function cards() {
    const out = document.getElementById("font-list"); out.innerHTML = "";
    const section = (title, hint, list) => { if (!list.length) return; const s = el("section", "sec"), g = el("div", "font-grid"); s.append(el("h3", "", title)); if (hint) s.append(el("p", "note", hint)); g.append(...list); s.append(g); out.append(s); };
    if (state.group === "All" || state.group === "From your video") section("From your video", "Fonts that look like a logo. Until you add the real file, each card shows a similar free font.", VIDEO.map((v) => {
      const have = own(v.name);
      const actions = have ? [button("Use in logo", () => useInLogo(v.name), "btn sm primary"), button("Remove file", () => removeOwn(v.name))]
        : [picker("⤒ Add the real file", (f) => addFile(f, v.name)), button("Use similar free font", () => useInLogo(v.like), "btn sm primary")];
      const find = Object.assign(el("a", "btn sm", "Find it ↗"), { href: "https://www.google.com/search?q=" + encodeURIComponent(v.name + " font official licence"), target: "_blank", rel: "noopener noreferrer" });
      return card({ name: v.name, css: have ? `'PL ${v.name}'` : `'${v.like}'`, note: (have ? "Your file. " : `Showing similar: ${v.like}. `) + v.licence, actions: [...actions, find] });
    }));
    const others = mine.filter((f) => !VIDEO.some((v) => v.name === f.name));
    if (state.group === "All" || state.group === "My fonts") section("My fonts", "", others.map((f) => card({ name: f.name, css: `'PL ${f.name}'`, note: "From your file", actions: [button("Use in logo", () => useInLogo(f.name), "btn sm primary"), button("Remove", () => removeOwn(f.name))] })));
    Object.entries(FREE).forEach(([group, list]) => { if (state.group === "All" || state.group === group) section(group, "", list.map((n) => freeCard(n, group))); });
    if (!out.children.length) out.append(el("p", "note", "No fonts here yet. Use “Import my font”."));
  }
  function render() {
    const view = document.getElementById("view-fonts"); if (!view) return;
    ensure(ALL_FREE);
    const r = S.cur.roles;
    Object.entries({ "--f-bg": r.bg, "--f-ink": r.text, "--f-main": r.primary }).forEach(([k, v]) => view.style.setProperty(k, v));
    view.style.setProperty("--f-size", state.size + "px");
    view.innerHTML = "";
    const top = el("section", "sec font-top"), title = el("div", "title");
    title.append(el("h3", "", "Fonts"), el("small", "", `${VIDEO.length} from your video · ${ALL_FREE.length} free logo fonts`));
    const text = Object.assign(el("input", "font-text"), { type: "text", placeholder: "Type your brand name to try it", value: state.text, maxLength: 60 });
    text.setAttribute("aria-label", "Preview text");
    text.oninput = () => { state.text = text.value; cards(); };
    const size = Object.assign(document.createElement("input"), { type: "range", min: 24, max: 80, value: state.size });
    size.setAttribute("aria-label", "Preview size");
    size.oninput = () => { state.size = Number(size.value); view.style.setProperty("--f-size", state.size + "px"); };
    const chips = el("div", "font-chips");
    ["All", "From your video", ...Object.keys(FREE), "My fonts"].forEach((g) => { const b = button(g, () => { state.group = g; chips.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); cards(); }, "chip"); b.setAttribute("aria-pressed", state.group === g); chips.append(b); });
    const bar = el("div", "font-bar"); bar.append(text, size, picker("⤒ Import my font", (f) => addFile(f)), button("Normal logo font", () => useInLogo(null)));
    top.append(title, bar, chips);
    const list = el("div"); list.id = "font-list";
    view.append(top, list); cards();
  }
  window.Fonts = { render, logoFont, embed, ensure, _free: ALL_FREE };
})();
