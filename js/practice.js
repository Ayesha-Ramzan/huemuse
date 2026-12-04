"use strict";
// My Page: practise colours on your own app (many HTML, CSS and JS files). Works on copies only.
(() => {
  const KINDS = ["html", "css", "js"];
  const DEF = { html: "index.html", css: "style.css", js: "script.js" };
  const kindOf = (n) => /\.html?$/i.test(n) ? "html" : /\.css$/i.test(n) ? "css" : /\.m?js$/i.test(n) ? "js" : null;
  const fresh = () => ({ files: [], page: "", map: {}, over: [] });
  const saved = store.get("pl3-lab", null);
  const L = Object.assign(fresh(), saved?.files ? saved : {});
  // Files saved by the earlier one-page version.
  if (saved?.src) L.files = KINDS.filter((k) => saved.src[k]).map((k) => ({ name: saved.names?.[k] || DEF[k], text: saved.src[k] }));
  const history = [];
  let showOriginal = false, painting = false, allPages = false, scroll = [0, 0], editing = "";
  // Dotted boxes: every section and every piece of text gets its own box you can pick and paint.
  let boxChain = [], boxAt = 0;

  const of = (kind) => L.files.filter((f) => kindOf(f.name) === kind);
  const file = (name) => L.files.find((f) => f.name === name);
  const current = () => file(L.page) || of("html").find((f) => /(^|\/)index\.html?$/i.test(f.name)) || of("html")[0];

  // ---------- Finding and replacing colours ----------
  const probe = document.createElement("canvas").getContext("2d");
  function named(word) {
    if (/^(transparent|currentcolor|inherit|initial|unset|none)$/i.test(word) || !CSS.supports("color", word)) return null;
    probe.fillStyle = "#010203"; probe.fillStyle = word;
    return /^#[0-9a-f]{6}$/i.test(probe.fillStyle) && probe.fillStyle !== "#010203" ? probe.fillStyle.toUpperCase() : null;
  }
  // Returns { key: "#RRGGBB", alpha } or null.
  function parse(tok) {
    if (tok[0] === "#") {
      let h = tok.slice(1);
      if (![3, 4, 6, 8].includes(h.length)) return null;
      if (h.length < 5) h = [...h].map((c) => c + c).join("");
      return { key: "#" + h.slice(0, 6).toUpperCase(), alpha: h.length === 8 ? parseInt(h.slice(6), 16) / 255 : 1 };
    }
    const m = tok.match(/^(rgb|hsl)a?\(([^()]*)\)$/i);
    if (!m) { const k = named(tok); return k && { key: k, alpha: 1 }; }
    const v = m[2].trim().split(/[\s,\/]+/);
    if (v.length < 3 || v.some((x) => !/^-?[\d.]+(%|deg)?$/.test(x))) return null;
    const num = (x, full) => x.endsWith("%") ? parseFloat(x) / 100 * full : parseFloat(x);
    const key = m[1].toLowerCase() === "rgb" ? hexOf(v.slice(0, 3).map((x) => num(x, 255))) : hsl2hex(parseFloat(v[0]), parseFloat(v[1]) / 100, parseFloat(v[2]) / 100);
    return { key, alpha: v[3] === undefined ? 1 : num(v[3], 1) };
  }
  const TOKEN = /#[0-9a-fA-F]{3,8}(?![\w-])|(?:rgb|hsl)a?\([^()]*\)/;
  // visit(key, property) returns a replacement hex or undefined.
  function swapToken(tok, prop, visit) {
    const c = parse(tok); if (!c) return tok;
    const next = visit(c.key, prop); if (!next) return tok;
    return c.alpha >= 1 ? next : `rgba(${rgb(next).join(", ")}, ${+c.alpha.toFixed(3)})`;
  }
  function swapValue(value, prop, visit) {
    const words = /color|background|border|outline|shadow|fill|stroke|^--/i.test(prop);
    const re = new RegExp(`("(?:\\\\.|[^"\\\\])*"|'(?:\\\\.|[^'\\\\])*'|url\\([^)]*\\)|var\\(\\s*--[\\w-]+)|(${TOKEN.source})${words ? "|(?<![\\w#.-])([a-zA-Z]{3,})(?![\\w(-])" : ""}`, "g");
    return value.replace(re, (all, skip, tok, word) => skip ? all : swapToken(tok || word, prop, visit));
  }
  function swapDecl(seg, visit) {
    const m = seg.match(/^((?:\s|\/\*[\s\S]*?\*\/)*)([-\w]+)(\s*:)([\s\S]*)$/);
    return m ? m[1] + m[2] + m[3] + swapValue(m[4], m[2], visit) : seg;
  }
  // Split CSS into segments; a segment followed by "{" is a selector, everything else is a declaration.
  function swapCss(css, visit) {
    const re = /\/\*[\s\S]*?(?:\*\/|$)|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\(|\)|[{};]/g;
    let out = "", start = 0, depth = 0, m;
    while ((m = re.exec(css))) {
      const t = m[0];
      if (t === "(") depth++; else if (t === ")") depth = Math.max(0, depth - 1);
      else if (t.length === 1 && "{};".includes(t) && (!depth || t !== ";")) {
        const seg = css.slice(start, m.index);
        out += (t === "{" ? seg : swapDecl(seg, visit)) + t; start = re.lastIndex; depth = 0;
      }
    }
    return out + swapDecl(css.slice(start), visit);
  }
  function swapJs(js, visit) {
    return js.replace(/(["'`])(#[0-9a-fA-F]{3,8}|(?:rgb|hsl)a?\([^()"'`]*\))\1/g, (all, q, tok, at) =>
      /(querySelector(All)?|closest|matches|\$)\s*\(\s*$/.test(js.slice(Math.max(0, at - 30), at)) ? all : q + swapToken(tok, "js", visit) + q);
  }
  function swapHtml(html, visit) {
    return html.replace(/(<!--[\s\S]*?-->)|(<style\b[^>]*>)([\s\S]*?)(<\/style>)|(<script\b[^>]*>)([\s\S]*?)(<\/script>)|(<[a-zA-Z](?:"[^"]*"|'[^']*'|[^'">])*>)/gi,
      (all, comment, so, css, sc, jo, js, jc, tag) => {
        if (comment) return all;
        if (so) return so + swapCss(css, visit) + sc;
        if (jo) return jo + swapJs(js, visit) + jc;
        return tag.replace(/(\s)(style|fill|stroke|color|bgcolor|stop-color)(\s*=\s*)(["'])([\s\S]*?)\4/gi, (x, sp, attr, eq, q, val) =>
          sp + attr + eq + q + (attr.toLowerCase() === "style" ? val.split(";").map((d) => swapDecl(d, visit)).join(";") : swapValue(val, attr, visit)) + q);
      });
  }
  const swapFile = (f, visit) => ({ css: swapCss, html: swapHtml, js: swapJs })[kindOf(f.name)](f.text, visit);
  function scan() {
    const found = new Map();
    const visit = (key, prop) => {
      const c = found.get(key) || { key, n: 0, bg: 0 };
      c.n++; if (/background/i.test(prop)) c.bg++;
      found.set(key, c);
    };
    L.files.forEach((f) => swapFile(f, visit));
    return [...found.values()].sort((a, b) => b.n - a.n);
  }

  // ---------- Building the practice copy ----------
  const isLocal = (url) => !/^([a-z]+:)?\/\//i.test(url) && !/^data:/i.test(url);
  const base = (url) => url.split(/[?#]/)[0].split("/").pop();
  const before = (html, tag, add) => { const i = html.toLowerCase().lastIndexOf(tag); return i < 0 ? html + add : html.slice(0, i) + add + html.slice(i); };
  const inHead = (html, add) => /<\/head>/i.test(html) ? before(html, "</head>", add) : html.replace(/^(\s*<!doctype[^>]*>)?/i, (d) => d + add);
  const rules = (list) => list.map((o) => `${o.sel} { ${o.prop}: ${o.value || o.color} !important; }`).join("\n");
  const recolour = (f) => swapFile(f, (k) => L.map[k]);
  // Which of your files does a link inside a page point to?
  function target(page, url) {
    if (!url || !isLocal(url)) return null;
    let path; try { path = decodeURIComponent(new URL(url, "http://app/" + page).pathname.slice(1)); } catch { return null; }
    return file(path) || L.files.find((f) => base(f.name) === base(path)) || null;
  }
  const LINK = /<link\b[^>]*>/gi, SCRIPT = /<script\b([^>]*)>\s*<\/script>/gi;
  const attr = (tag, name) => tag.match(new RegExp(`\\s${name}\\s*=\\s*["']([^"']+)`, "i"))?.[1];
  const referenced = () => new Set(of("html").flatMap((p) => [
    ...(p.text.match(LINK) || []).map((t) => target(p.name, attr(t, "href"))?.name),
    ...(p.text.match(SCRIPT) || []).map((t) => target(p.name, attr(t, "src"))?.name)]));
  // Files no page links to are still applied to every page.
  const loose = (kind) => { const used = referenced(); return of(kind).filter((f) => !used.has(f.name)); };
  // Painted parts: page-specific ones go into that page, general ones into the CSS.
  const pageRules = (name) => rules(L.over.filter((o) => o.page === name));
  const appRules = () => rules(L.over.filter((o) => !o.page));

  // Runs inside the sandboxed preview. It can only talk to Palette Lab through messages.
  function helper(paint, at, cursor, probes, boxes, picked) {
    let on = paint, last = null;
    // ----- Dotted boxes -----
    const TEXT_TAGS = /^(h[1-6]|p|a|button|li|label|span|small|b|strong|em|td|th|summary|blockquote|dt|dd|figcaption|caption|legend|q|cite|code)$/;
    const BOX_TAGS = /^(header|nav|main|section|article|aside|footer|form|table|details|figure|ul|ol|input|select|textarea)$/;
    const NAMES = { header: "Top bar", nav: "Menu", main: "Main area", section: "Section", article: "Card", aside: "Side panel", footer: "Footer", form: "Form", table: "Table", details: "Question box", figure: "Figure", ul: "List", ol: "List", input: "Input box", select: "Dropdown", textarea: "Text area",
      h1: "Heading", h2: "Heading", h3: "Heading", h4: "Heading", h5: "Heading", h6: "Heading", p: "Text", a: "Link", button: "Button", li: "List item", label: "Label", span: "Text", small: "Small text", b: "Bold text", strong: "Bold text", em: "Italic text", td: "Table cell", th: "Table heading", summary: "Question", blockquote: "Quote", div: "Box" };
    const hasText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const painted = (cs) => (cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent") || parseFloat(cs.borderTopWidth) > 0 || parseFloat(cs.borderLeftWidth) > 0 || cs.boxShadow !== "none";
    const kindOf = (el) => {
      if (el === document.body || el === document.documentElement || el.id === "pl-boxes") return "";
      const t = el.localName, r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 8) return "";
      if (TEXT_TAGS.test(t) && hasText(el)) return "text";
      if (t === "button" || t === "a") return "text";
      if (BOX_TAGS.test(t)) return "box";
      if (t === "div" || t === "span" || t === "i") { const cs = getComputedStyle(el); if (painted(cs)) return "box"; if (hasText(el)) return "text"; }
      return "";
    };
    const nameOf = (el) => {
      let n = NAMES[el.localName] || el.localName;
      const cls = [...el.classList].find((c) => !/^(active|on|is-|has-)/.test(c));
      if (cls) n += " ." + cls;
      const words = hasText(el) ? el.textContent.trim().replace(/\s+/g, " ") : "";
      if (words) n += " “" + (words.length > 26 ? words.slice(0, 24) + "…" : words) + "”";
      return n;
    };
    const hex = (c) => { const m = c.match(/[\d.]+/g); if (!m || (m.length > 3 && +m[3] === 0)) return ""; return "#" + m.slice(0, 3).map((v) => (+v).toString(16).padStart(2, "0")).join("").toUpperCase(); };
    let layer = null, chosen = picked;
    const draw = () => {
      layer?.remove(); layer = null; if (!boxes) return;
      layer = document.createElement("div"); layer.id = "pl-boxes";
      layer.style.cssText = "position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:2147483646";
      const sx = scrollX, sy = scrollY;
      document.body.querySelectorAll("*").forEach((el) => {
        const k = kindOf(el); if (!k) return;
        const r = el.getBoundingClientRect(), d = document.createElement("div"), me = sel(el) === chosen;
        d.style.cssText = `position:absolute;left:${r.left + sx}px;top:${r.top + sy}px;width:${r.width}px;height:${r.height}px;box-sizing:border-box;border-radius:4px;` +
          (me ? "outline:2.5px solid #1F1C18;outline-offset:2px;box-shadow:0 0 0 5px rgba(255,255,255,.85)" : k === "box" ? "border:1.5px dashed rgba(166,124,48,.85)" : "border:1px dotted rgba(59,107,219,.9)");
        if (me) { const tag = document.createElement("span"); tag.textContent = nameOf(el); tag.style.cssText = "position:absolute;left:-2px;top:-24px;white-space:nowrap;background:#1F1C18;color:#fff;font:600 11px/1 system-ui,sans-serif;padding:5px 8px;border-radius:6px"; if (r.top + sy < 30) tag.style.top = "4px"; d.append(tag); }
        layer.append(d);
      });
      document.body.append(layer);
    };
    const chainOf = (el) => {
      const out = [];
      for (let x = el; x && x !== document.documentElement; x = x.parentElement) {
        const k = x === document.body ? "box" : kindOf(x); if (!k) continue;
        const cs = getComputedStyle(x);
        out.push({ sel: sel(x), kind: k, name: x === document.body ? "Whole page" : nameOf(x), bg: hex(cs.backgroundColor), color: hex(cs.color), border: parseFloat(cs.borderTopWidth) > 0 ? hex(cs.borderTopColor) : "" });
      }
      return out;
    };
    let timer = 0; const later = () => { clearTimeout(timer); timer = setTimeout(draw, 120); };
    addEventListener("resize", later);
    addEventListener("message", (e) => {
      if (e.source !== parent || !e.data) return;
      if (e.data.pl === "boxes") { boxes = e.data.on; draw(); }
      if (e.data.pl === "choose") { chosen = e.data.sel || ""; draw(); }
    });
    const pointer = document.createElement("style");
    const point = (c) => { pointer.textContent = on && c ? "*{cursor:" + c + " !important}" : ""; if (!pointer.isConnected) document.documentElement.append(pointer); };
    point(cursor);
    // Tell Palette Lab which parts this page has, for "Paint a part".
    const parts = () => {
      const list = [["Page background", "body"]];
      [["Top bar", "header, nav"], ["Headings", "h1, h2, h3, h4, h5, h6"], ["Paragraph text", "p, li"], ["Links", "a"], ["Buttons", "button, input[type=submit], input[type=button]"],
        ["Input boxes", "input, select, textarea"], ["Sections", "main, section"], ["Cards", "article, [class*=card]"], ["Side panel", "aside"], ["Tables", "table, th, td"], ["Footer", "footer"]]
        .forEach((p) => { if (document.querySelector(p[1])) list.push(p); });
      const count = new Map();
      document.body.querySelectorAll("[class]").forEach((el) => el.classList.forEach((c) => count.set(c, (count.get(c) || 0) + 1)));
      [...count].sort((a, b) => b[1] - a[1]).slice(0, 40).forEach(([c, n]) => list.push(["." + c + " (" + n + ")", "." + CSS.escape(c)]));
      const found = probes.filter(([, q]) => { try { return [...document.querySelectorAll(q)].some((el) => el === document.body || el.getClientRects().length); } catch { return false; } }).map(([id]) => id);
      parent.postMessage({ pl: "parts", list, found }, "*");
    };
    const sel = (el) => {
      const path = [];
      while (el && el.nodeType === 1 && el !== document.body && el !== document.documentElement) {
        if (el.id) { path.unshift("#" + CSS.escape(el.id)); return path.join(" > "); }
        let n = 1, s = el; while ((s = s.previousElementSibling)) if (s.localName === el.localName) n++;
        path.unshift(CSS.escape(el.localName) + ":nth-of-type(" + n + ")"); el = el.parentElement;
      }
      return ["body", ...path].join(" > ");
    };
    const clear = () => { if (last) { last.style.outline = last.dataset.plOutline || ""; delete last.dataset.plOutline; } last = null; };
    addEventListener("message", (e) => { if (e.source === parent && e.data && e.data.pl === "paint") { on = e.data.on; if (!on) clear(); point(e.data.cursor); } });
    addEventListener("mouseover", (e) => { if (!on) return; clear(); last = e.target; last.dataset.plOutline = last.style.outline; last.style.outline = "2px dashed #8A6A2F"; }, true);
    addEventListener("click", (e) => {
      if (boxes) {
        e.preventDefault(); e.stopImmediatePropagation();
        let el = e.target; while (el && el !== document.body && !kindOf(el)) el = el.parentElement;
        if (!el) return;
        chosen = sel(el); draw(); parent.postMessage({ pl: "box", chain: chainOf(el) }, "*"); return;
      }
      if (on) { e.preventDefault(); e.stopImmediatePropagation(); clear(); parent.postMessage({ pl: "pick", sel: sel(e.target) }, "*"); return; }
      const a = e.target.closest && e.target.closest("a[href]"); if (!a) return;
      const href = a.getAttribute("href"); if (/^javascript:/i.test(href)) return;
      e.preventDefault();
      if (href[0] === "#") { const t = href.length > 1 && document.getElementById(href.slice(1)); if (t) t.scrollIntoView(); }
      else parent.postMessage({ pl: "nav", href }, "*");
    }, true);
    // A colour dragged from Palette Lab and dropped on the page.
    addEventListener("dragover", (e) => e.preventDefault(), true);
    addEventListener("drop", (e) => { e.preventDefault(); const c = e.dataTransfer.getData("text/plain"); if (/^#[0-9a-f]{6}$/i.test(c)) parent.postMessage({ pl: "drop", sel: sel(e.target), color: c }, "*"); }, true);
    addEventListener("scroll", () => parent.postMessage({ pl: "scroll", x: scrollX, y: scrollY }, "*"));
    addEventListener("load", () => { scrollTo(at[0], at[1]); parts(); draw(); setTimeout(() => { parts(); draw(); }, 800); });
  }
  function previewDoc(page, original = showOriginal, live = true) {
    const text = (f) => original ? f.text : recolour(f);
    const style = (css) => `<style>\n${css.replace(/<\/style/gi, "<\\/style")}\n</style>`;
    const script = (code, type = "") => `<script${type}>\n${code.replace(/<\/script/gi, "<\\/script")}\n<\/script>`;
    const asModule = (tag) => /type\s*=\s*["']module/i.test(tag) ? ' type="module"' : "";
    const later = [];
    let h = page ? text(page) : "<body></body>";
    h = h.replace(LINK, (t) => { const f = /stylesheet/i.test(t) && target(page?.name || "", attr(t, "href")); return f ? style(text(f)) : t; });
    h = h.replace(SCRIPT, (t) => {
      const f = target(page?.name || "", attr(t, "src")); if (!f) return t;
      // Deferred and module scripts run after the page is built, so move them to the end.
      if (/\s(defer|type\s*=\s*["']module)/i.test(t)) { later.push(script(text(f), asModule(t))); return ""; }
      return script(text(f));
    });
    h = inHead(h, loose("css").map((f) => style(text(f))).join(""));
    if (!original) { const extra = [appRules(), pageRules(page?.name)].filter(Boolean).join("\n"); if (extra) h = before(h, "</body>", style(extra)); }
    return before(h, "</body>", later.join("") + loose("js").map((f) => script(text(f))).join("") + (live ? script(`(${helper})(${painting}, ${JSON.stringify(scroll)}, ${JSON.stringify(bucketCursor())}, ${JSON.stringify(window.Dock?.probes() || [])}, ${L.boxes !== false}, ${JSON.stringify(boxChain[boxAt]?.sel || "")})`) : ""));
  }
  // Files as downloaded: your own names and folders, with the new colours.
  function outputs() {
    const css = loose("css"), js = loose("js"), general = appRules(), out = [];
    const lastCss = of("css").at(-1)?.name, newCss = general && !lastCss && !of("html").length ? "palette-paint.css" : null;
    L.files.forEach((f) => {
      let t = recolour(f);
      const kind = kindOf(f.name);
      if (kind === "html") {
        const up = "../".repeat(f.name.split("/").length - 1);
        const add = [...css.map((c) => c.name), ...(newCss ? [newCss] : [])].map((n) => `<link rel="stylesheet" href="${esc(up + n)}">\n`).join("");
        if (add) t = inHead(t, add);
        const painted = [lastCss ? "" : general, pageRules(f.name)].filter(Boolean).join("\n");
        if (painted) t = before(t, "</body>", `<style>\n/* Painted in Palette Lab */\n${painted}\n</style>\n`);
        if (js.length) t = before(t, "</body>", js.map((s) => `<script src="${esc(up + s.name)}"><\/script>\n`).join(""));
      }
      if (f.name === lastCss && general) t += `\n\n/* Painted in Palette Lab */\n${general}\n`;
      out.push([f.name, t]);
    });
    if (newCss) out.push([newCss, general + "\n"]);
    return out;
  }
  const myColours = () => [...new Set([...scan().map((c) => L.map[c.key] || c.key), ...L.over.map((o) => o.color)])];
  const coloursCss = () => `:root {\n${myColours().map((c, i) => `  --colour-${i + 1}: ${c};`).join("\n")}\n}\n`;

  // ---------- UI ----------
  let frame = $("lab-frame");
  const save = () => store.set("pl3-lab", L); // if it is too large to remember, it still works until reload
  function remember() { history.push(JSON.stringify({ map: L.map, over: L.over })); if (history.length > 60) history.shift(); }
  function refresh() { save(); renderBar(); renderPreview(); renderColourList(); renderEditor(); syncPaintUi(); }
  function renderBar() {
    const has = !!L.files.length;
    ["lab-zip", "lab-apply", "lab-copy-colours", "lab-dl-colours", "lab-paint", "lab-all"].forEach((id) => { $(id).disabled = !has; });
    $("lab-reset").disabled = !Object.keys(L.map).length && !L.over.length;
    document.querySelectorAll("[data-dlk]").forEach((b) => {
      const n = of(b.dataset.dlk).length; b.disabled = !n;
      b.textContent = `⤓ ${b.dataset.dlk.toUpperCase()}${n > 1 ? ` (${n})` : ""}`;
    });
    const box = $("lab-pal"); box.innerHTML = "";
    [...new Set(Object.values(S.cur.roles))].forEach((c) => box.append(colourButton(c, "mini", c.slice(1))));
    const tabs = $("lab-pages"); tabs.innerHTML = "";
    of("html").forEach((p) => {
      const b = document.createElement("button"); b.className = "chip"; b.textContent = p.name;
      b.setAttribute("aria-pressed", !allPages && p === current());
      b.onclick = () => openPage(p.name);
      tabs.append(b);
    });
  }
  function openPage(name) { boxChain = []; boxAt = 0; L.page = name; allPages = false; scroll = [0, 0]; save(); renderBar(); renderPreview(); }
  function renderPreview() {
    const has = !!L.files.length;
    $("lab-empty").hidden = has && !L.sample; $("lab-empty").classList.toggle("over-sample", !!L.sample);
    $("lab-all").setAttribute("aria-pressed", allPages);
    $("lab-wrap").hidden = allPages; const grid = $("lab-grid"); grid.hidden = !allPages; grid.innerHTML = "";
    // A fresh iframe each time, so redrawing the preview does not fill the browser's Back history.
    const next = frame.cloneNode(); next.srcdoc = has && !allPages ? previewDoc(current()) : "";
    frame.replaceWith(next); frame = next;
    if (allPages) of("html").forEach((p) => {
      const card = document.createElement("button"); card.className = "shot"; card.title = `Open ${p.name}`;
      const view = document.createElement("iframe"); view.setAttribute("sandbox", ""); view.tabIndex = -1; view.title = p.name; view.srcdoc = previewDoc(p, showOriginal, false);
      const holder = document.createElement("span"); holder.append(view);
      card.append(holder, Object.assign(document.createElement("b"), { textContent: p.name }));
      card.onclick = () => openPage(p.name);
      grid.append(card);
    });
    $("lab-edited").setAttribute("aria-pressed", !showOriginal); $("lab-original").setAttribute("aria-pressed", showOriginal);
  }
  function renderColourList() {
    const box = $("lab-colours"), list = scan(); box.innerHTML = "";
    $("lab-colour-box").hidden = !L.files.length;
    $("lab-count").textContent = list.length;
    if (!list.length) box.append(note("No colours are written in these files. Apply a palette, or paint parts of the page."));
    const set = (key, hex) => { remember(); if (!hex || hex === key) delete L.map[key]; else L.map[key] = hex.toUpperCase(); showOriginal = false; refresh(); };
    list.forEach((c) => {
      const now = L.map[c.key] || c.key, row = document.createElement("div");
      row.className = "fc" + (L.map[c.key] ? " changed" : "");
      row.innerHTML = `<i style="background:${c.key}" title="Original ${c.key}"></i><span>→</span><input type="color" value="${now.toLowerCase()}" aria-label="New colour for ${c.key}">
        <code>${now}<small>was ${c.key}</small></code><button class="mini-btn" data-a="b" title="Use bucket colour" ${S.bucket ? "" : "disabled"}>🪣</button><button class="mini-btn" data-a="c">Copy</button>`;
      row.querySelector("input").onchange = (e) => set(c.key, e.target.value.toUpperCase());
      row.querySelector('[data-a="b"]').onclick = () => set(c.key, S.bucket);
      row.querySelector('[data-a="c"]').onclick = () => copy(now, `Copied ${now}`);
      box.append(row);
    });
    const ov = $("lab-overrides"); ov.innerHTML = ""; ov.className = "ov";
    if (L.over.length) ov.append(Object.assign(document.createElement("span"), { className: "note", textContent: "Painted parts (click to remove):" }));
    L.over.forEach((o, i) => {
      const b = document.createElement("button"); b.className = "mini"; b.style.background = o.color; b.style.color = onColor(o.color);
      b.textContent = `${o.page ? o.page + ": " : ""}${o.fid ? o.prop + " · " : ""}${o.sel.split(" > ").pop()} ✕`;
      b.onclick = () => { remember(); L.over.splice(i, 1); refresh(); };
      ov.append(b);
    });
  }
  function renderEditor() {
    const sel = $("lab-file");
    if (!editing.startsWith("+") && !file(editing)) editing = current()?.name || L.files[0]?.name || "+html";
    sel.innerHTML = L.files.map((f) => `<option value="${esc(f.name)}">${esc(f.name)}</option>`).join("") + KINDS.map((k) => `<option value="+${k}">+ New ${k.toUpperCase()} file</option>`).join("");
    sel.value = editing;
    $("lab-code").value = file(editing)?.text || "";
    ["lab-dl-file", "lab-remove", "lab-copy-code"].forEach((id) => { $(id).disabled = !file(editing); });
  }

  // ---------- Adding files ----------
  const reset = () => { L.map = {}; L.over = []; history.length = 0; scroll = [0, 0]; showOriginal = false; };
  // New files replace the old files of the same kind; the other kinds stay.
  function add(list, replaceAll = false) {
    if (L.sample) { replaceAll = true; L.sample = false; }
    const kinds = new Set(list.map((f) => kindOf(f.name)));
    L.files = (replaceAll ? [] : L.files.filter((f) => !kinds.has(kindOf(f.name)))).concat(list);
    if (!file(L.page)) L.page = "";
    editing = ""; allPages = false; reset(); refresh();
  }
  async function importCode(files, folder = false) {
    const list = []; let skipped = 0, size = 0;
    for (const f of files) {
      let name = f.webkitRelativePath || f.name;
      if (folder) name = name.split("/").slice(1).join("/") || f.name;
      if (!kindOf(name) || /(^|\/)(node_modules|\.[^/]+)\//.test(name)) continue;
      if (f.size > 2e6 || size + f.size > 8e6 || list.length >= 80) { skipped++; continue; }
      size += f.size; list.push({ name, text: await f.text() });
    }
    if (!list.length) return toast("My Page takes code only: HTML, CSS and JS files.");
    list.sort((a, b) => a.name.localeCompare(b.name));
    add(list, folder);
    toast(`${list.length} file${list.length > 1 ? "s" : ""} imported${skipped ? `, ${skipped} too large and skipped` : ""}`);
  }
  const input = $("lab-input");
  document.querySelectorAll("[data-imp]").forEach((b) => { b.onclick = () => {
    const k = b.dataset.imp;
    input.webkitdirectory = k === "folder"; input.multiple = true; input.dataset.kind = k;
    input.accept = { html: ".html,.htm", css: ".css", js: ".js,.mjs", all: ".html,.htm,.css,.js,.mjs", folder: "" }[k];
    input.click();
  }; });
  input.onchange = () => { const files = [...input.files]; input.value = ""; if (files.length) importCode(files, input.dataset.kind === "folder"); };

  // ---------- Colouring ----------
  // Map the colours found in your files onto the current palette.
  function applyPalette(quiet) {
    if (!L.files.length) return;
    const r = S.cur.roles, list = scan(); remember(); showOriginal = false;
    if (!list.length) {
      L.over = L.over.filter((o) => o.page).concat([["body", "background", r.bg], ["body", "color", r.text], ["a", "color", r.primary], ["button", "background", r.primary], ["button", "color", onColor(r.primary)]]
        .map(([sel, prop, color]) => ({ page: "", sel, prop, color })));
    } else {
      const L1 = (h) => rgb2hsl(h)[2];
      const isNeutral = (h) => sat(h) < 45 || L1(h) > .93 || L1(h) < .12;
      const neutrals = list.filter((c) => isNeutral(c.key)), vivid = list.filter((c) => !isNeutral(c.key));
      const map = {};
      if (neutrals.length) {
        const ground = neutrals.slice().sort((a, b) => b.bg - a.bg || L1(b.key) - L1(a.key))[0];
        const g = L1(ground.key) > .5 ? Math.max(...neutrals.map((c) => L1(c.key))) : Math.min(...neutrals.map((c) => L1(c.key)));
        const far = Math.max(.001, ...neutrals.map((c) => Math.abs(L1(c.key) - g)));
        neutrals.forEach((c) => {
          const t = Math.abs(L1(c.key) - g) / far;
          map[c.key] = c === ground || (t < .02 && c.bg) ? r.bg : t < .15 ? (c.bg ? r.surface : mix(r.bg, r.text, .12)) : t > .6 ? mix(r.text, r.bg, (1 - t) * .5) : mix(r.bg, r.text, t);
        });
      }
      const slots = [r.primary, r.accent], groups = [];
      const gap = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
      vivid.forEach((c) => {
        const h = rgb2hsl(c.key)[0];
        let i = groups.findIndex((x) => gap(x.h, h) < 30);
        if (i < 0 && groups.length < slots.length) i = groups.push({ h, l: L1(c.key) }) - 1;
        if (i < 0) i = gap(groups[0].h, h) <= gap(groups[1].h, h) ? 0 : 1;
        const diff = L1(c.key) - groups[i].l;
        map[c.key] = Math.abs(diff) < .04 ? slots[i] : mix(slots[i], diff > 0 ? "#FFFFFF" : "#000000", Math.min(.8, Math.abs(diff) * 1.6));
      });
      L.map = map; L.over = L.over.filter((o) => o.page);
    }
    refresh(); if (!quiet) toast(`“${S.cur.name}” applied to your app`);
  }
  let pageParts = [], pageFound = [];
  const safeSelector = (s) => typeof s === "string" && s.length <= 600 && !/[{}<;@]/.test(s);
  function override(page, sel, prop) {
    remember(); L.over = L.over.filter((o) => !(o.page === page && o.sel === sel && o.prop === prop)); L.over.push({ page, sel, prop, color: S.bucket }); showOriginal = false; refresh();
  }
  addEventListener("message", (e) => {
    if (e.source !== frame.contentWindow || !e.data) return;
    if (e.data.pl === "parts" && Array.isArray(e.data.list)) {
      pageParts = e.data.list.filter((x) => Array.isArray(x) && typeof x[0] === "string" && safeSelector(x[1])).slice(0, 60);
      if (S.page === "lab") fillParts();
      if (Array.isArray(e.data.found)) { const next = e.data.found.filter((x) => typeof x === "string"); if (next.join() !== pageFound.join()) { pageFound = next; window.Dock?.found(); } }
    }
    if (e.data.pl === "box" && Array.isArray(e.data.chain)) {
      boxChain = e.data.chain.filter((b) => b && safeSelector(b.sel) && typeof b.name === "string").slice(0, 12).map((b) => ({ sel: b.sel, kind: b.kind === "text" ? "text" : "box", name: String(b.name).slice(0, 80),
        bg: /^#[0-9A-F]{6}$/.test(b.bg) ? b.bg : "", color: /^#[0-9A-F]{6}$/.test(b.color) ? b.color : "", border: /^#[0-9A-F]{6}$/.test(b.border) ? b.border : "", page: current()?.name || "" }));
      boxAt = 0; window.Dock?.pickBox();
    }
    if (e.data.pl === "scroll") scroll = [Number(e.data.x) || 0, Number(e.data.y) || 0];
    if (e.data.pl === "nav" && typeof e.data.href === "string") {
      const f = target(current()?.name || "", e.data.href.split(/[?#]/)[0]);
      if (f && kindOf(f.name) === "html") openPage(f.name); else toast("That link goes outside the files you added.");
    }
    if (e.data.pl === "drop" && typeof e.data.sel === "string" && /^#[0-9a-f]{6}$/i.test(e.data.color) && safeSelector(e.data.sel)) { setBucket(e.data.color); override(current()?.name || "", e.data.sel, S.mode === "text" ? "color" : "background"); }
    if (e.data.pl === "pick" && painting && S.bucket && typeof e.data.sel === "string") {
      const sel = e.data.sel, page = current()?.name || "";
      if (safeSelector(sel)) override(page, sel, S.mode === "text" ? "color" : "background");
    }
  });
  function setPaint(on) {
    painting = on; $("lab-paint").setAttribute("aria-pressed", on);
    frame.contentWindow?.postMessage({ pl: "paint", on, cursor: bucketCursor() }, "*");
  }
  function setFull(on) { $("lab-view").classList.toggle("full", on); $("lab-full").setAttribute("aria-pressed", on); $("lab-full").textContent = on ? "✕ Close full screen" : "⛶ Full screen"; }
  $("lab-paint").onclick = () => { if (!painting && !S.bucket) setBucket(S.cur.roles.primary); setPaint(!painting); if (painting) { if (allPages) openPage(current()?.name); toast("Click any part of your page to paint it"); } };
  $("lab-full").onclick = () => setFull(!$("lab-view").classList.contains("full"));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setFull(false); });
  addEventListener("hashchange", () => setFull(false));
  $("lab-all").onclick = () => { allPages = !allPages; if (allPages) setPaint(false); renderBar(); renderPreview(); };
  $("lab-edited").onclick = () => { showOriginal = false; renderPreview(); };
  $("lab-original").onclick = () => { showOriginal = true; renderPreview(); };
  document.querySelectorAll("[data-w]").forEach((b) => { b.onclick = () => { frame.style.width = b.dataset.w; document.querySelectorAll("[data-w]").forEach((x) => x.setAttribute("aria-pressed", x === b)); }; });
  $("lab-apply").onclick = () => applyPalette();
  $("lab-reset").onclick = () => { remember(); L.map = {}; L.over = []; refresh(); };
  $("lab-clear").onclick = () => { if (!confirm("Remove the files from this practice page? Your real files are not touched.")) return; Object.assign(L, fresh()); history.length = 0; editing = ""; allPages = false; refresh(); loadSample(); };
  // The sample app: shown whenever no code of your own is here. Importing your code replaces it.
  function loadSample() { add(window.SAMPLE_APP.map((f) => ({ ...f })), true); L.sample = true; L.page = "index.html"; save(); renderPreview(); }
  $("lab-sample").onclick = () => { if (L.files.length && !L.sample && !confirm("Replace the files here with the sample app?")) return; loadSample(); };
  // ---------- Downloading ----------
  function downloadKind(kind) {
    const list = outputs().filter(([n]) => kindOf(n) === kind);
    if (list.length === 1) download(base(list[0][0]), list[0][1]); else if (list.length) download(`my-${kind}-files.zip`, zip(list));
  }
  document.querySelectorAll("[data-dlk]").forEach((b) => { b.onclick = () => downloadKind(b.dataset.dlk); });
  $("lab-zip").onclick = () => download("my-app-recoloured.zip", zip([...outputs(), ["palette-lab-colours.css", coloursCss()]]));
  $("lab-copy-colours").onclick = () => { const c = myColours(); copy(c.join("\n"), `${c.length} colours copied`); };
  $("lab-dl-colours").onclick = () => download("my-colours.css", coloursCss());
  // ---------- Code editor ----------
  $("lab-file").onchange = (e) => { editing = e.target.value; renderEditor(); };
  $("lab-save").onclick = () => {
    const text = $("lab-code").value;
    let f = file(editing);
    if (!f) {
      if (!text.trim()) return toast("Paste some code first.");
      const kind = editing.slice(1); let name = DEF[kind], n = 2;
      while (file(name)) name = DEF[kind].replace(".", `-${n++}.`);
      L.files.push(f = { name, text }); editing = name;
    } else f.text = text;
    reset(); refresh(); toast(`${f.name} saved in the practice copy`);
  };
  $("lab-copy-code").onclick = () => { const o = outputs().find(([n]) => n === editing); if (o) copy(o[1], "Recoloured code copied"); };
  $("lab-dl-file").onclick = () => { const o = outputs().find(([n]) => n === editing); if (o) download(base(o[0]), o[1]); };
  $("lab-remove").onclick = () => { L.files = L.files.filter((f) => f.name !== editing); editing = ""; reset(); refresh(); };

  window.Lab = {
    redraw: () => { if (L.files.length) renderPreview(); },
    importCode,
    has: (id) => !!L.files.length && pageFound.includes(id),
    snapshot: () => JSON.parse(JSON.stringify({ map: L.map, over: L.over })),
    restore(s) { if (!L.files.length) return; remember(); L.map = { ...s.map }; L.over = s.over.map((o) => ({ ...o })); showOriginal = false; refresh(); },
    counts: () => ({ html: of("html").length, css: of("css").length, js: of("js").length, all: L.files.length }),
    // The colours of your app in their places, so they can trade places.
    positions() {
      const keys = scan().map((c) => c.key);
      return { list: keys.map((k, i) => [`Place ${i + 1} (was ${k})`, L.map[k] || k]),
        apply(colours) { remember(); keys.forEach((k, i) => { if (colours[i] === k) delete L.map[k]; else L.map[k] = colours[i]; }); showOriginal = false; refresh(); } };
    },
    // The open page with its styles and scripts inside, ready to double-click.
    single() { const page = current(); if (page) download(base(page.name).replace(/\.html?$/i, "") + "-recoloured.html", previewDoc(page, false, false), "text/html"); },
    hasFiles: () => !!L.files.length,
    isSample: () => !!L.sample,
    // ----- Dotted boxes -----
    boxesOn: () => L.boxes !== false,
    showBoxes(on) { L.boxes = !!on; save(); if (!on) { boxChain = []; } frame.contentWindow?.postMessage({ pl: "boxes", on: !!on }, "*"); frame.contentWindow?.postMessage({ pl: "choose", sel: "" }, "*"); },
    box: () => (boxChain[boxAt] && boxChain[boxAt].page === (current()?.name || "") ? boxChain[boxAt] : null),
    boxBigger() { if (boxAt < boxChain.length - 1) boxAt++; frame.contentWindow?.postMessage({ pl: "choose", sel: boxChain[boxAt].sel }, "*"); },
    boxSmaller() { if (boxAt > 0) boxAt--; frame.contentWindow?.postMessage({ pl: "choose", sel: boxChain[boxAt].sel }, "*"); },
    boxDone() { boxChain = []; boxAt = 0; frame.contentWindow?.postMessage({ pl: "choose", sel: "" }, "*"); },
    // One colour on one box only. "inside" text reaches every word inside the box.
    boxColour(sel, prop) { return L.over.find((o) => o.page === (current()?.name || "") && o.sel === sel && o.prop === prop)?.color; },
    boxSet(sel, prop, color) {
      const page = current()?.name || ""; remember(); L.over = L.over.filter((o) => !(o.page === page && o.sel === sel && o.prop === prop));
      if (color) L.over.push({ page, sel, prop, color: color.toUpperCase() }); showOriginal = false; refresh();
    },
    originals: () => scan().map((c) => c.key),
    current: () => (L.files.length ? myColours() : []),
    featureColour: (id) => L.over.find((o) => o.fid === id)?.color,
    // One feature (text shadow, button border, ...) painted across the whole app.
    setFeature(f, color, value) {
      if (!L.files.length) return toast("Import your code first.");
      remember(); L.over = L.over.filter((o) => o.fid !== f[0]);
      if (color) L.over.push({ page: "", sel: f[2], prop: f[3], color: color.toUpperCase(), value, fid: f[0] });
      showOriginal = false; refresh();
    },
    parts: () => (L.files.length ? pageParts.map(([label, sel]) => [sel, label]) : []),
    // Text-like parts get a text colour; everything else is filled.
    paintPart(sel) {
      if (!safeSelector(sel)) return;
      const textual = /^(h1,|p, li|a$)/.test(sel);
      override(current()?.name || "", sel, S.mode === "text" || textual ? "color" : "background");
      toast("Part painted. Press Undo to take it back.");
    },
    canUndo: () => history.length > 0,
    undo() { const h = history.pop(); if (h) { Object.assign(L, JSON.parse(h)); refresh(); } },
    resetPaint() { remember(); L.map = {}; L.over = []; refresh(); },
    // A single colour chosen anywhere: get ready to paint with it.
    bucketChanged() {
      document.querySelectorAll('.fc [data-a="b"]').forEach((b) => { b.disabled = !S.bucket; });
      if (S.page !== "lab" || !L.files.length) return;
      if (!S.bucket) return setPaint(false);
      if (allPages) openPage(current()?.name);
      setPaint(true);
    },
    // A palette chosen in the side panel: recolour the whole app with it.
    usePalette() { setPaint(false); applyPalette(); renderBar(); },
    enter() { renderBar(); },
    paletteChanged() {},
    _test: { swapCss, swapHtml, swapJs, scan, outputs, applyPalette, add, L }
  };
  $("lab-reset").after(Object.assign(document.createElement("span"), { className: "spacer" }), $("lab-sample"), $("lab-clear"));
  // The old three-page "Atelier" sample, saved by an earlier version, is swapped for the new one.
  const oldSample = L.files.length && L.files.every((f) => ["index.html", "shop.html", "about.html", "style.css", "script.js"].includes(f.name)) && /<nav><b>Atelier<\/b>/.test(file("index.html")?.text || "");
  if (!L.files.length || oldSample) loadSample(); else refresh();
})();
