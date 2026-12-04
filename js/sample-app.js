"use strict";
// The sample app shown on My Page until you import your own code: four pages, one stylesheet, one script.
window.SAMPLE_APP = (() => {
  const nav = (here) => `  <header class="topbar">
    <a class="brand" href="index.html"><span class="logo">L</span> Lumen</a>
    <nav>${[["index.html", "Home"], ["shop.html", "Shop"], ["dashboard.html", "Dashboard"], ["contact.html", "Contact"]].map(([href, label]) => `<a href="${href}"${href === here ? ' class="active"' : ""}>${label}</a>`).join("")}</nav>
    <a class="btn btn-small" href="contact.html">Get started</a>
  </header>`;
  const page = (file, title, body) => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · Lumen</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
${nav(file)}
  <main>
${body}
  </main>
  <footer class="footer">
    <div><a class="brand" href="index.html"><span class="logo">L</span> Lumen</a><p>Calm tools for small teams.</p></div>
    <div><h4>Product</h4><a href="shop.html">Shop</a><a href="dashboard.html">Dashboard</a></div>
    <div><h4>Company</h4><a href="contact.html">Contact</a><a href="#">Careers</a></div>
    <small>© 2026 Lumen Studio</small>
  </footer>
  <script src="script.js"></script>
</body>
</html>
`;
  // Pictures and a video drawn as SVG, so the sample needs no extra files.
  const svg = (w, h, body) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`);
  const board = svg(640, 400, `<rect width="640" height="400" fill="#eef1fb"/><rect x="30" y="30" width="180" height="340" rx="16" fill="#ffffff"/><rect x="230" y="30" width="180" height="340" rx="16" fill="#ffffff"/><rect x="430" y="30" width="180" height="340" rx="16" fill="#ffffff"/>${[0, 1, 2].map((c) => [0, 1, 2].map((r) => `<rect x="${46 + c * 200}" y="${74 + r * 96}" width="148" height="78" rx="10" fill="${["#dbe4ff", "#fff3d6", "#e3f6e8"][(c + r) % 3]}"/>`).join("")).join("")}<rect x="46" y="44" width="90" height="14" rx="7" fill="#3b5bdb"/><rect x="246" y="44" width="90" height="14" rx="7" fill="#f59f00"/><rect x="446" y="44" width="90" height="14" rx="7" fill="#2f9e44"/>`);
  const poster = svg(640, 360, `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b5bdb"/><stop offset="1" stop-color="#151922"/></linearGradient></defs><rect width="640" height="360" fill="url(#g)"/><circle cx="320" cy="180" r="46" fill="#ffffff" opacity=".92"/><path d="M306 156 L344 180 L306 204 Z" fill="#3b5bdb"/><text x="32" y="322" font-family="sans-serif" font-size="24" font-weight="700" fill="#ffffff">Lumen · 2 minute tour</text>`);
  const avatar = (i, c) => svg(80, 80, `<rect width="80" height="80" rx="40" fill="${c}"/><circle cx="40" cy="32" r="14" fill="#ffffff" opacity=".9"/><path d="M14 70 Q40 40 66 70" fill="#ffffff" opacity=".9"/>`);
  const home = `    <section class="hero">
      <div>
        <span class="badge">New · Version 2.0</span>
        <h1>Plan your week without the noise</h1>
        <p class="lead">Lumen keeps your tasks, notes and team in one quiet place, so you can focus on the work that matters.</p>
        <div class="actions"><a class="btn" href="shop.html">Start free trial</a><a class="btn btn-ghost" href="dashboard.html">See the dashboard</a></div>
        <ul class="ticks"><li>No card needed</li><li>Cancel any time</li></ul>
      </div>
      <div class="hero-card">
        <div class="card-head"><b>Today</b><span class="pill pill-green">On track</span></div>
        <div class="task done"><i></i>Review design brief</div>
        <div class="task"><i></i>Call with Sara at 14:00</div>
        <div class="task"><i></i>Send invoice to Northwind</div>
        <div class="progress"><span style="width:68%"></span></div>
        <small>68% of today done</small>
      </div>
    </section>
    <section class="stats">
      <div><b>12k+</b><span>Teams</span></div><div><b>4.9</b><span>Average rating</span></div><div><b>99.9%</b><span>Uptime</span></div><div><b>38</b><span>Countries</span></div>
    </section>
    <section>
      <h2>Everything in one place</h2>
      <p class="sub">Small, careful features that work together.</p>
      <div class="grid-3">
        <article class="card"><span class="icon">✓</span><h3>Tasks</h3><p>Drag, sort and finish your work with a single click.</p><a href="#">Learn more →</a></article>
        <article class="card"><span class="icon">✎</span><h3>Notes</h3><p>Write next to your tasks and find any note in a second.</p><a href="#">Learn more →</a></article>
        <article class="card"><span class="icon">☺</span><h3>Team</h3><p>Share boards, leave comments and see who is doing what.</p><a href="#">Learn more →</a></article>
      </div>
    </section>
    <section class="media-row">
      <figure class="shot"><img src="${board}" alt="Board view"><figcaption>The board view</figcaption></figure>
      <figure class="shot"><video controls preload="none" poster="${poster}" aria-label="Product tour"></video><figcaption>Watch the two-minute tour</figcaption></figure>
    </section>
    <section class="quote">
      <blockquote>“We moved our whole studio to Lumen in a weekend. It is the first tool everyone actually likes.”</blockquote>
      <div class="person"><img class="face" src="${avatar(1, "#f59f00")}" alt="Amna Khan"><div><b>Amna Khan</b><small>Founder, Northwind Studio</small></div></div>
    </section>
    <section>
      <h2>Simple pricing</h2>
      <div class="grid-3 pricing">
        <article class="card"><h3>Starter</h3><p class="price">$0<small>/month</small></p><ul><li>3 boards</li><li>1 member</li></ul><a class="btn btn-ghost" href="#">Choose</a></article>
        <article class="card featured"><span class="badge">Most popular</span><h3>Team</h3><p class="price">$12<small>/month</small></p><ul><li>Unlimited boards</li><li>10 members</li><li>Comments</li></ul><a class="btn" href="#">Choose</a></article>
        <article class="card"><h3>Studio</h3><p class="price">$29<small>/month</small></p><ul><li>Everything in Team</li><li>Unlimited members</li></ul><a class="btn btn-ghost" href="#">Choose</a></article>
      </div>
    </section>
    <section class="newsletter">
      <div><h2>Get one useful tip a week</h2><p>No spam. Leave whenever you like.</p></div>
      <form class="inline-form"><input type="email" placeholder="you@example.com" aria-label="Email"><button type="submit" class="btn">Subscribe</button></form>
    </section>`;
  const products = [["Linen notebook", "$18", "New", 5], ["Desk lamp", "$64", "", 4], ["Ceramic mug", "$22", "Sale", 5], ["Wool throw", "$89", "", 4], ["Pen set", "$14", "", 5], ["Planner 2027", "$26", "New", 4]];
  const shop = `    <section class="page-head"><h1>Shop</h1><p class="sub">Calm things for your desk.</p>
      <div class="chips"><button class="chip active">All</button><button class="chip">Paper</button><button class="chip">Desk</button><button class="chip">Home</button></div>
    </section>
    <section class="grid-3 products">
${products.map(([name, price, tag, stars], i) => `      <article class="card product"><div class="thumb thumb-${i % 3 + 1}">${tag ? `<span class="tag">${tag}</span>` : ""}</div><h3>${name}</h3><p class="stars">${"★".repeat(stars)}${"☆".repeat(5 - stars)}</p><div class="row"><b class="price">${price}</b><button class="btn btn-small add">Add to cart</button></div></article>`).join("\n")}
    </section>`;
  const rows = [["#1042", "Northwind Studio", "Paid", "$1,240"], ["#1041", "Blue Harbour", "Pending", "$860"], ["#1040", "Cedar & Co", "Paid", "$2,100"], ["#1039", "Atlas Print", "Overdue", "$430"]];
  const dashboard = `    <section class="dash">
      <aside class="side">
        <b>Workspace</b><a class="active" href="#">Overview</a><a href="#">Projects</a><a href="#">Invoices</a><a href="#">Team</a><a href="#">Settings</a>
      </aside>
      <div class="dash-main">
        <div class="page-head row"><h1>Overview</h1><button class="btn btn-small">+ New project</button></div>
        <div class="grid-4">
          <div class="card stat"><small>Revenue</small><b>$24,580</b><span class="up">▲ 12%</span></div>
          <div class="card stat"><small>Projects</small><b>18</b><span class="up">▲ 3</span></div>
          <div class="card stat"><small>Hours</small><b>326</b><span class="down">▼ 4%</span></div>
          <div class="card stat"><small>Clients</small><b>42</b><span class="up">▲ 6</span></div>
        </div>
        <div class="grid-2">
          <div class="card"><div class="card-head"><b>Weekly hours</b><small>This month</small></div>
            <div class="bars">${[46, 72, 58, 90, 64, 80, 52].map((h, i) => `<div><span style="height:${h}%"></span><small>${"MTWTFSS"[i]}</small></div>`).join("")}</div></div>
          <div class="card"><div class="card-head"><b>Goals</b></div>
            <p>Website launch</p><div class="progress"><span style="width:82%"></span></div>
            <p>New clients</p><div class="progress"><span style="width:54%"></span></div>
            <p>Team hiring</p><div class="progress"><span style="width:30%"></span></div></div>
        </div>
        <div class="card"><div class="card-head"><b>Recent invoices</b><a href="#">View all</a></div>
          <table><thead><tr><th>Invoice</th><th>Client</th><th>Status</th><th>Amount</th></tr></thead><tbody>
${rows.map(([id, client, status, amount]) => `            <tr><td>${id}</td><td>${client}</td><td><span class="pill ${status === "Paid" ? "pill-green" : status === "Pending" ? "pill-amber" : "pill-red"}">${status}</span></td><td>${amount}</td></tr>`).join("\n")}
          </tbody></table></div>
      </div>
    </section>`;
  const contact = `    <section class="grid-2 contact">
      <div>
        <h1>Let's talk</h1><p class="lead">Tell us about your team and we will reply within a day.</p>
        <div class="alert">✓ Most questions are answered in under 4 hours.</div>
        <details open><summary>Is there a free plan?</summary><p>Yes, Starter is free for one person forever.</p></details>
        <details><summary>Can I import my tasks?</summary><p>You can bring tasks from a CSV file or from most other apps.</p></details>
      </div>
      <form class="card form">
        <label>Full name<input type="text" placeholder="Amna Khan"></label>
        <label>Email<input type="email" placeholder="you@example.com"></label>
        <label>Team size<select><option>1 to 5</option><option>6 to 20</option><option>More than 20</option></select></label>
        <label>Message<textarea rows="4" placeholder="How can we help?"></textarea></label>
        <label class="check"><input type="checkbox" checked> Send me product news</label>
        <button type="submit" class="btn">Send message</button>
      </form>
    </section>`;
  const css = `* { box-sizing: border-box; }
body { margin: 0; font-family: Inter, "Segoe UI", system-ui, sans-serif; background: #f7f6f3; color: #1f2430; line-height: 1.55; }
a { color: #3b5bdb; text-decoration: none; }
a:hover { text-decoration: underline; }
h1, h2, h3 { color: #151922; line-height: 1.2; margin: 0 0 10px; }
h1 { font-size: 46px; letter-spacing: -0.02em; }
h2 { font-size: 30px; text-align: center; }
h3 { font-size: 18px; }
p { color: #5b6170; margin: 0 0 12px; }
small { color: #8a8f9c; }

.topbar { position: sticky; top: 0; z-index: 5; display: flex; align-items: center; gap: 28px; padding: 14px 40px; background: #ffffff; border-bottom: 1px solid #e7e5df; }
.brand { display: flex; align-items: center; gap: 9px; font-weight: 700; font-size: 18px; color: #151922; }
.logo { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 9px; background: #3b5bdb; color: #ffffff; }
.topbar nav { display: flex; gap: 22px; margin-right: auto; }
.topbar nav a { color: #5b6170; font-weight: 500; }
.topbar nav a.active { color: #151922; font-weight: 700; }

main { max-width: 1120px; margin: 0 auto; padding: 0 32px; }
section { padding: 56px 0; }
.btn { display: inline-block; background: #3b5bdb; color: #ffffff; border: 0; border-radius: 10px; padding: 12px 22px; font: 600 15px Inter, system-ui, sans-serif; cursor: pointer; box-shadow: 0 6px 16px rgba(59, 91, 219, 0.25); }
.btn:hover { background: #2f4bc0; text-decoration: none; }
.btn-ghost { background: #ffffff; color: #1f2430; border: 1px solid #d9d6ce; box-shadow: none; }
.btn-ghost:hover { background: #f1efea; }
.btn-small { padding: 8px 14px; font-size: 13px; }

.hero { display: grid; grid-template-columns: 1.2fr 1fr; gap: 48px; align-items: center; padding-top: 72px; }
.badge { display: inline-block; background: #fff3d6; color: #9a6500; border-radius: 99px; padding: 5px 12px; font-size: 13px; font-weight: 600; margin-bottom: 16px; }
.lead { font-size: 19px; }
.actions { display: flex; gap: 12px; margin: 26px 0 18px; }
.ticks { display: flex; gap: 18px; padding: 0; margin: 0; list-style: none; color: #5b6170; font-size: 14px; }
.ticks li::before { content: "✓ "; color: #2f9e44; font-weight: 700; }
.hero-card, .card { background: #ffffff; border: 1px solid #e7e5df; border-radius: 16px; padding: 22px; box-shadow: 0 10px 30px rgba(20, 24, 40, 0.06); }
.card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
.task { display: flex; gap: 10px; align-items: center; padding: 10px 0; border-bottom: 1px solid #f0eee9; }
.task i { width: 18px; height: 18px; border-radius: 6px; border: 2px solid #c9c6bd; }
.task.done { color: #8a8f9c; text-decoration: line-through; }
.task.done i { background: #2f9e44; border-color: #2f9e44; }
.progress { height: 8px; border-radius: 99px; background: #eceae4; overflow: hidden; margin: 14px 0 8px; }
.progress span { display: block; height: 100%; background: #3b5bdb; border-radius: 99px; }
.pill { display: inline-block; border-radius: 99px; padding: 3px 10px; font-size: 12px; font-weight: 600; }
.pill-green { background: #e3f6e8; color: #237a35; }
.pill-amber { background: #fff3d6; color: #9a6500; }
.pill-red { background: #fde4e4; color: #b42318; }

.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; padding: 28px 0; border-top: 1px solid #e7e5df; border-bottom: 1px solid #e7e5df; text-align: center; }
.stats b { display: block; font-size: 30px; color: #151922; }
.stats span { color: #8a8f9c; font-size: 14px; }
.sub { text-align: center; margin-bottom: 30px; }
.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
.grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 20px; }
.icon { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 12px; background: #e8edff; color: #3b5bdb; font-size: 20px; margin-bottom: 14px; }

.media-row { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; padding-top: 0; }
.shot { margin: 0; background: #ffffff; border: 1px solid #e7e5df; border-radius: 16px; padding: 12px; }
.shot img, .shot video { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; border-radius: 10px; background: #151922; }
.shot figcaption { padding: 10px 4px 2px; color: #5b6170; font-size: 14px; }
.face { width: 44px; height: 44px; border-radius: 50%; }
.quote { text-align: center; max-width: 760px; margin: 0 auto; }
blockquote { font-size: 24px; color: #151922; margin: 0 0 20px; font-style: italic; }
.person { display: inline-flex; gap: 12px; align-items: center; text-align: left; }
.person small { display: block; }
.avatar { display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: #f59f00; color: #ffffff; font-weight: 700; }

.pricing .card { text-align: center; position: relative; }
.pricing ul { list-style: none; padding: 0; margin: 0 0 22px; color: #5b6170; }
.pricing li { padding: 4px 0; }
.price { font-size: 38px; font-weight: 700; color: #151922; margin: 6px 0 14px; }
.price small { font-size: 14px; font-weight: 400; }
.featured { border: 2px solid #3b5bdb; transform: translateY(-8px); }
.featured .badge { position: absolute; top: -14px; left: 50%; transform: translateX(-50%); margin: 0; }

.newsletter { display: flex; justify-content: space-between; align-items: center; gap: 24px; background: #151922; border-radius: 20px; padding: 36px 40px; margin-bottom: 56px; }
.newsletter h2 { color: #ffffff; text-align: left; font-size: 24px; }
.newsletter p { color: #b8bdc9; margin: 0; }
.inline-form { display: flex; gap: 10px; }
input, select, textarea { width: 100%; font: inherit; color: #1f2430; background: #ffffff; border: 1px solid #d9d6ce; border-radius: 10px; padding: 11px 13px; margin-top: 6px; }
input:focus, select:focus, textarea:focus { outline: 2px solid #3b5bdb; border-color: #3b5bdb; }
.inline-form input { width: 260px; margin: 0; }

.page-head { padding: 48px 0 24px; }
.page-head.row { display: flex; justify-content: space-between; align-items: center; padding: 0 0 20px; }
.chips { display: flex; gap: 8px; margin-top: 18px; }
.chip { background: #ffffff; color: #5b6170; border: 1px solid #d9d6ce; border-radius: 99px; padding: 7px 16px; font: 500 14px Inter, system-ui, sans-serif; cursor: pointer; }
.chip.active { background: #151922; color: #ffffff; border-color: #151922; }
.products { padding-top: 0; }
.thumb { position: relative; height: 170px; border-radius: 12px; margin-bottom: 14px; }
.thumb-1 { background: #e8edff; }
.thumb-2 { background: #fff3d6; }
.thumb-3 { background: #e3f6e8; }
.tag { position: absolute; top: 12px; left: 12px; background: #f59f00; color: #ffffff; border-radius: 8px; padding: 3px 9px; font-size: 12px; font-weight: 700; }
.stars { color: #f59f00; letter-spacing: 2px; }
.row { display: flex; justify-content: space-between; align-items: center; }
.product .price { font-size: 20px; margin: 0; }

.dash { display: grid; grid-template-columns: 200px 1fr; gap: 28px; }
.side { display: flex; flex-direction: column; gap: 4px; }
.side b { margin-bottom: 10px; color: #151922; }
.side a { color: #5b6170; padding: 9px 12px; border-radius: 9px; }
.side a.active { background: #e8edff; color: #3b5bdb; font-weight: 600; }
.stat b { display: block; font-size: 26px; color: #151922; margin: 4px 0; }
.up { color: #2f9e44; font-size: 13px; font-weight: 600; }
.down { color: #b42318; font-size: 13px; font-weight: 600; }
.bars { display: flex; align-items: flex-end; gap: 12px; height: 160px; }
.bars div { flex: 1; height: 100%; display: flex; flex-direction: column; justify-content: flex-end; align-items: center; gap: 6px; }
.bars span { width: 100%; background: #3b5bdb; border-radius: 6px 6px 2px 2px; }
.bars div:nth-child(4) span { background: #f59f00; }
table { width: 100%; border-collapse: collapse; }
th { text-align: left; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; color: #8a8f9c; padding: 10px 8px; border-bottom: 1px solid #e7e5df; }
td { padding: 12px 8px; border-bottom: 1px solid #f0eee9; }
tr:hover td { background: #faf9f6; }

.contact { align-items: start; padding-top: 64px; }
.alert { background: #e3f6e8; color: #237a35; border-left: 4px solid #2f9e44; border-radius: 10px; padding: 12px 16px; margin: 20px 0; }
details { background: #ffffff; border: 1px solid #e7e5df; border-radius: 12px; padding: 14px 18px; margin-bottom: 10px; }
summary { font-weight: 600; cursor: pointer; color: #151922; }
details p { margin: 10px 0 0; }
.form { display: grid; gap: 14px; }
.form label { font-weight: 600; font-size: 14px; color: #1f2430; }
.check { display: flex; gap: 10px; align-items: center; }
.check input { width: auto; margin: 0; accent-color: #3b5bdb; }

.footer { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 24px; padding: 40px; background: #ffffff; border-top: 1px solid #e7e5df; }
.footer h4 { margin: 0 0 8px; color: #151922; }
.footer a { display: block; color: #5b6170; padding: 3px 0; }
.footer small { grid-column: 1 / -1; padding-top: 16px; border-top: 1px solid #f0eee9; }

@media (max-width: 860px) {
  .topbar { padding: 12px 18px; gap: 14px; flex-wrap: wrap; }
  .topbar nav { order: 3; width: 100%; overflow-x: auto; }
  h1 { font-size: 34px; }
  .hero, .grid-2, .grid-3, .dash, .footer, .media-row { grid-template-columns: 1fr; }
  .grid-4, .stats { grid-template-columns: repeat(2, 1fr); }
  .newsletter, .inline-form { flex-direction: column; align-items: stretch; }
  .inline-form input { width: 100%; }
  main { padding: 0 18px; }
}
`;
  const js = `// Small touches so the sample feels real.
document.querySelectorAll(".add").forEach((b) => b.addEventListener("click", () => { b.textContent = "Added ✓"; }));
document.querySelectorAll(".chip").forEach((c) => c.addEventListener("click", () => {
  document.querySelectorAll(".chip").forEach((x) => x.classList.toggle("active", x === c));
}));
document.querySelectorAll("form").forEach((f) => f.addEventListener("submit", (e) => {
  e.preventDefault();
  const b = f.querySelector("button[type=submit]");
  if (b) b.textContent = "Thank you ✓";
}));
`;
  return [
    { name: "index.html", text: page("index.html", "Home", home) },
    { name: "shop.html", text: page("shop.html", "Shop", shop) },
    { name: "dashboard.html", text: page("dashboard.html", "Dashboard", dashboard) },
    { name: "contact.html", text: page("contact.html", "Contact", contact) },
    { name: "style.css", text: css },
    { name: "script.js", text: js }
  ];
})();
