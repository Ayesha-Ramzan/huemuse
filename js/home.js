"use strict";
// Home page: a showcase of the current palette, featured palettes and the studios.
(() => {
  const view = $("view-home");
  const featured = () => ALL.filter((p) => p.section === "Luxury").filter((p, i) => i % 4 === 0).slice(0, 8);
  const ICONS = {
    book: "M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6",
    preview: "M3 4h18v14H3zM8 21h8M3 9h18",
    image: "M3 4h18v16H3zM4 18l5-5 4 4 3-3 4 4",
    video: "M3 5h18v14H3zM10 9l5 3-5 3z",
    logo: "M12 3l9 9-9 9-9-9zM12 8l4 4-4 4-4-4z",
    lab: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"
  };
  // A small picture for each studio, drawn in that card's own palette.
  const MINIS = {
    book: `<div class="m-book">${"<i></i>".repeat(10)}</div>`,
    preview: `<div class="m-web"><b></b><span></span><span></span><em></em><u></u><u></u></div>`,
    image: `<div class="m-img"><i></i><b></b><span></span></div>`,
    video: `<div class="m-vid"><i></i><b>▶</b><span></span></div>`,
    logo: `<div class="m-logo"><b>M</b><span>MAISON</span></div>`,
    lab: `<div class="m-code"><i></i><i></i><i></i><i></i><i></i></div>`
  };
  const STUDIOS = [
    ["preview", "Preview", "See colours on a website, landing page, app or thumbnail."],
    ["image", "Image", "Find the colours inside your picture and replace them."],
    ["video", "Video", "Change the colours inside your own video."],
    ["logo", "Logo", "Try a sample logo, or bring your own."],
    ["lab", "My Page", "Practise on your own HTML, CSS and JS."],
    ["book", "Colour Book", "Every colour and palette with its name and number."]
  ];
  function art(box) {
    const svg = $("tpl-image").content.querySelector(".i-sample").cloneNode(true);
    svg.querySelectorAll("[id]").forEach((el) => { el.id = "home-" + el.id; });
    svg.querySelectorAll("[clip-path], [fill^='url']").forEach((el) => ["clip-path", "fill"].forEach((a) => { const v = el.getAttribute(a); if (v?.startsWith("url(#")) el.setAttribute(a, v.replace("url(#", "url(#home-")); }));
    box.prepend(svg);
  }
  function render() {
    const p = S.cur, list = featured();
    view.innerHTML = `<div class="home">
      <section class="home-hero">
        <div class="home-copy">
          <small>PALETTE LAB</small>
          <h2>Find colours<br>you <em>love</em></h2>
          <p>Choose a palette, try it on a real design, your picture, video or code, then take it with you.</p>
          <div class="home-cta"><button class="home-btn solid" type="button" data-to="preview">Start choosing colours →</button><button class="home-btn" type="button" data-to="book">Open the Colour Book</button></div>
          <dl><div><dt>${Book.catalogue().colours.length}</dt><dd>colours</dd></div><div><dt>${ALL.length}</dt><dd>palettes</dd></div><div><dt>${ALL.filter((x) => x.section === "Luxury").length}</dt><dd>light luxury</dd></div></dl>
        </div>
        <div class="home-art"><div class="home-tag"><b>${esc(p.name)}</b><span>${Object.values(p.roles).map((c) => `<i style="background:${c}" title="${c}"></i>`).join("")}</span></div></div>
      </section>
      <div class="home-label"><h3>Featured palettes</h3><small>Click one to dress the whole page in it</small></div>
      <div class="home-pals"></div>
      <div class="home-label"><h3>Studios</h3><small>Where do you want to try your colours?</small></div>
      <div class="home-studios"></div>
    </div>`;
    const hero = view.querySelector(".home-art"); setVars(hero, p.roles); art(hero);
    setVars(view.querySelector(".home"), p.roles);
    const pals = view.querySelector(".home-pals");
    list.forEach((q) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "home-pal"; b.setAttribute("aria-pressed", q.key === p.key);
      b.innerHTML = `<span>${barColours(q).map(([c, f]) => `<i style="background:${c};flex:${f}"></i>`).join("")}</span><b>${esc(q.name)}</b><small>${Book.paletteNo(q) || ""}</small>`;
      b.onclick = () => { const y = document.querySelector("main").scrollTop; show(q, list); render(); document.querySelector("main").scrollTop = y; };
      pals.append(b);
    });
    const grid = view.querySelector(".home-studios");
    STUDIOS.forEach(([id, name, text], i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "studio"; b.dataset.to = id;
      b.innerHTML = `<div class="studio-art">${MINIS[id]}</div><div class="studio-text"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[id]}"/></svg><b>${name}</b><span>${text}</span><em>Open →</em></div>`;
      setVars(b.querySelector(".studio-art"), list[(i + 1) % list.length].roles);
      grid.append(b);
    });
    view.querySelectorAll("[data-to]").forEach((b) => { b.onclick = () => go(b.dataset.to); });
  }
  window.Home = { render };
  render();
})();
