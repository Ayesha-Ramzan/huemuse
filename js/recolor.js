"use strict";
// Replace real colours inside a video or picture (no tint layer on top).

// Distance between two colours (0..1 values). Hue differences count more than brightness.
function shade(c) { const y = .299 * c[0] + .587 * c[1] + .114 * c[2]; return [y, (c[2] - y) * 1.13, (c[0] - y) * 1.43]; }
const unit = (hex) => rgb(hex).map((v) => v / 255);
const apart = (a, b) => { const x = shade(unit(a)), y = shade(unit(b)); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };

// ---------- Finding the colours ----------
function countColours(bins, source, w, h) {
  const c = document.createElement("canvas"); c.width = Math.min(360, w); c.height = Math.max(1, Math.round(c.width * h / w));
  const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(source, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 200) continue;
    const k = (d[i] >> 3) << 10 | (d[i + 1] >> 3) << 5 | d[i + 2] >> 3, b = bins.get(k) || [0, 0, 0, 0];
    b[0]++; b[1] += d[i]; b[2] += d[i + 1]; b[3] += d[i + 2]; bins.set(k, b);
  }
}
// Big areas first, but small vivid colours (buttons, headings) still make the list.
function mainColours(bins, max = 12) {
  const all = [...bins.values()].map((b) => ({ n: b[0], hex: hexOf([b[1] / b[0], b[2] / b[0], b[3] / b[0]]) }));
  const total = all.reduce((s, x) => s + x.n, 0) || 1, picked = [];
  all.filter((x) => x.n / total > .0004).sort((a, b) => b.n * (1 + sat(b.hex) / 25) - a.n * (1 + sat(a.hex) / 25)).forEach((x) => {
    if (picked.length < max && picked.every((p) => apart(p.hex, x.hex) > (sat(x.hex) > 40 ? .09 : .035))) picked.push({ hex: x.hex, n: 0 });
  });
  if (!picked.length) return [];
  all.forEach((x) => { let best = picked[0], d = Infinity; picked.forEach((p) => { const k = apart(p.hex, x.hex); if (k < d) { d = k; best = p; } }); if (d < .12) best.n += x.n; });
  return picked.sort((a, b) => b.n - a.n).map((p) => ({ from: p.hex, share: p.n / total, to: null, range: 0 }));
}
// How wide a replacement reaches before it would touch a neighbouring colour.
const defaultRange = (list, item) => Math.max(.03, Math.min(.16, .75 * Math.min(1, ...list.filter((x) => x !== item).map((x) => apart(x.from, item.from)))));

// ---------- Drawing with replaced colours ----------
const SLOTS = 16;
function painter(canvas) {
  const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true, premultipliedAlpha: false });
  if (!gl) return null;
  const make = (type, code) => { const s = gl.createShader(type); gl.shaderSource(s, code); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, make(gl.VERTEX_SHADER, "attribute vec2 p; varying vec2 uv; void main(){ uv = vec2(p.x+1.0, 1.0-p.y)*0.5; gl_Position = vec4(p,0.0,1.0); }"));
  gl.attachShader(prog, make(gl.FRAGMENT_SHADER, `precision mediump float; varying vec2 uv; uniform vec2 crop; uniform sampler2D img; uniform vec3 src[${SLOTS}]; uniform vec3 dst[${SLOTS}]; uniform float reach[${SLOTS}]; uniform vec4 adj;
    vec3 shade(vec3 c){ float y = dot(c, vec3(.299,.587,.114)); return vec3(y, (c.b-y)*1.13, (c.r-y)*1.43); }
    void main(){
      vec4 p = texture2D(img, (uv - 0.5) * crop + 0.5); vec3 add = vec3(0.0); float sum = 0.0;
      for (int i = 0; i < ${SLOTS}; i++) {
        if (reach[i] <= 0.0) continue;
        float w = 1.0 - smoothstep(reach[i]*0.65, reach[i]*1.35, distance(shade(p.rgb), shade(src[i])));
        add += w * (dst[i] - src[i]); sum += w;
      }
      vec3 c = clamp(p.rgb + add / max(sum, 1.0), 0.0, 1.0);
      c = (c * adj.x - 0.5) * adj.y + 0.5;
      c = mix(vec3(dot(c, vec3(.299,.587,.114))), c, adj.z);
      float edge = smoothstep(0.28, 0.75, distance(uv, vec2(0.5)));
      c = mix(c, vec3(adj.w > 0.0 ? 0.0 : 1.0), edge * abs(adj.w));
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), p.a);
    }`));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
  const loc = (n) => gl.getUniformLocation(prog, n), U = { src: loc("src"), dst: loc("dst"), reach: loc("reach"), adj: loc("adj"), crop: loc("crop") };
  return {
    draw(source, w, h, list, original) {
      // A chosen shape keeps the middle of the file and trims the rest, in downloads too.
      const want = window.Dock?.ratio(), own = w / h, cx = want && want < own ? want / own : 1, cy = want && want > own ? own / want : 1;
      const k = Math.min(1, 1920 / Math.max(w * cx, h * cy)), cw = Math.max(2, Math.round(w * cx * k / 2) * 2), ch = Math.max(2, Math.round(h * cy * k / 2) * 2);
      canvas.dataset.cx = cx; canvas.dataset.cy = cy; canvas.dataset.full = own;
      if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
      gl.viewport(0, 0, cw, ch);
      const src = new Float32Array(SLOTS * 3), dst = new Float32Array(SLOTS * 3), reach = new Float32Array(SLOTS);
      if (!original) list.filter((x) => x.to).slice(0, SLOTS).forEach((x, i) => { src.set(unit(x.from), i * 3); dst.set(unit(x.to), i * 3); reach[i] = x.range; });
      const a = original ? { brightness: 1, contrast: 1, saturation: 1, vignette: 0 } : Adjust.values();
      gl.uniform4f(U.adj, a.brightness, a.contrast, a.saturation, a.vignette);
      gl.uniform2f(U.crop, cx, cy);
      gl.uniform3fv(U.src, src); gl.uniform3fv(U.dst, dst); gl.uniform1fv(U.reach, reach);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    free() { gl.getExtension("WEBGL_lose_context")?.loseContext(); }
  };
}

// ---------- Shared "colours in this file" panel ----------
function colourPanel(box, state, kind, redraw) {
  const past = state.past || (state.past = []);
  const reset = () => { (state.colours || []).forEach((x) => { if (x.to) past.push([x, x.to]); x.to = null; }); render(); redraw(); };
  const undo = () => { const step = past.pop(); if (!step) return; step[0].to = step[1]; render(); redraw(); };
  const render = () => {
    const list = state.colours || [];
    box.innerHTML = `<div class="swap-head"><h4>Colours found in this ${kind}</h4>
        <button class="btn sm" type="button" data-s="orig" aria-pressed="${!!state.original}">${state.original ? "Showing original" : "Show original"}</button>
        <button class="btn sm" type="button" data-s="reset" ${list.some((x) => x.to) ? "" : "disabled"}>Reset colours</button>
        <button class="btn sm" type="button" data-s="save" ${list.length ? "" : "disabled"}>Save as palette</button></div>
      <p class="note">Pick a new colour in the bucket, then press <b>Replace</b> on a box, or click that colour right on the ${kind}.</p>
      <div class="swap-grid"></div>`;
    const grid = box.querySelector(".swap-grid");
    if (!state.colours) grid.append(note("Reading the colours…"));
    list.forEach((x, i) => {
      const card = document.createElement("div"); card.className = "swap-card" + (x.to ? " done" : "");
      const label = i === 0 ? "Background" : x.share >= .005 ? `${Math.round(x.share * 100)}% of picture` : "Small detail";
      card.innerHTML = `<div class="swap-chips"><i style="background:${x.from}"></i><span>→</span><i class="new" ${x.to ? `style="background:${x.to}"` : ""}>${x.to ? "" : "?"}</i></div>
        <b>${esc(Book.info(x.from).name)}</b><small>${label} · ${x.from}</small>${x.to ? `<small>now ${esc(Book.info(x.to).name)} · ${x.to}</small>
        <label>Similar shades <input type="range" min="2" max="35" value="${Math.round(x.range * 100)}"></label>` : ""}
        <div class="swap-acts"><button class="mini-btn" type="button" data-a="put">Replace</button><label class="mini-btn">Custom<input type="color" value="${(x.to || x.from).toLowerCase()}"></label>${x.to ? '<button class="mini-btn" type="button" data-a="undo">Undo</button>' : ""}</div>`;
      card.querySelector('[data-a="put"]').onclick = () => (S.bucket ? replace(x, S.bucket) : toast("First pick a colour in the bucket."));
      card.querySelector('input[type="color"]').onchange = (e) => replace(x, e.target.value);
      card.querySelector('[data-a="undo"]')?.addEventListener("click", () => { past.push([x, x.to]); x.to = null; render(); redraw(); });
      card.querySelector('input[type="range"]')?.addEventListener("input", (e) => { x.range = e.target.value / 100; redraw(); });
      card.ondragover = (e) => e.preventDefault();
      card.ondrop = (e) => { const hex = e.dataTransfer.getData("text/plain"); if (!/^#[0-9a-f]{6}$/i.test(hex)) return; e.preventDefault(); e.stopPropagation(); replace(x, hex); };
      grid.append(card);
    });
    queueMicrotask(() => { if (box.isConnected) { fillParts(); syncPaintUi(); window.Dock?.refresh(); } });
    box.querySelector('[data-s="orig"]').onclick = () => { state.original = !state.original; render(); redraw(); };
    box.querySelector('[data-s="reset"]').onclick = reset;
    box.querySelector('[data-s="save"]').onclick = () => savePalette(list.map((x) => x.to || x.from), state.name);
  };
  function replace(x, hex) {
    past.push([x, x.to]); x.to = hex.toUpperCase(); if (!x.range) x.range = defaultRange(state.colours, x);
    state.original = false; render(); redraw(); toast(`${Book.info(x.from).name} replaced with ${Book.info(x.to).name}`);
  }
  // A colour clicked on the picture itself.
  function clicked(hex) {
    const list = state.colours || [];
    let x = list.reduce((best, c) => (!best || apart(c.from, hex) < apart(best.from, hex) ? c : best), null);
    if (!x || apart(x.from, hex) > .045) { list.push(x = { from: hex, share: 0, to: null, range: 0 }); state.colours = list; }
    if (S.bucket) replace(x, S.bucket); else { render(); toast(`That is ${Book.info(x.from).name} ${x.from}. Pick a new colour in the bucket, then click again.`); }
  }
  const clear = (x) => { past.push([x, x.to]); x.to = null; render(); redraw(); };
  // Hand the colours out again: position i now shows colours[i].
  const arrange = (colours) => { state.colours.forEach((x, i) => { past.push([x, x.to]); x.to = colours[i] === x.from ? null : colours[i]; if (!x.range) x.range = defaultRange(state.colours, x); }); state.original = false; render(); redraw(); };
  const api = { render, clicked, replace, arrange, clear, undo, reset, canUndo: () => past.length > 0 };
  window.activeMedia = { box, state, panel: api };
  return api;
}
function savePalette(colours, fileName) {
  const list = [...new Set(colours)].slice(0, 8); if (!list.length) return;
  const roles = deriveRoles(list.length > 1 ? list : [list[0], "#FFFFFF"], false), name = fileName.replace(/\.[^.]+$/, "").slice(0, 40) || "My file";
  const p = { key: "media::" + name + list.join(""), section: "Imported", use: "From your file", name, mode: lum(roles.bg) < .2 ? "dark" : "light", moods: [], roles, colors: list, why: `Colours taken from ${fileName}.` };
  if (!isLiked(p)) S.likes.push(slim(p));
  saveLists(); updatePickCount(); S.tab = "picks"; renderSide(); show(p, [p]); toast("Saved in Favourites");
}
// Which pixel of the original sits under the pointer (the canvas is letter-boxed).
function pixelAt(e, canvas, source, w, h) {
  const r = canvas.getBoundingClientRect(), k = Math.min(r.width / canvas.width, r.height / canvas.height);
  const u = (e.clientX - r.left - (r.width - canvas.width * k) / 2) / (canvas.width * k), v = (e.clientY - r.top - (r.height - canvas.height * k) / 2) / (canvas.height * k);
  if (u < 0 || v < 0 || u >= 1 || v >= 1) return null;
  const x = w * ((u - .5) * (Number(canvas.dataset.cx) || 1) + .5), y = h * ((v - .5) * (Number(canvas.dataset.cy) || 1) + .5);
  const c = document.createElement("canvas"); c.width = c.height = 1; const g = c.getContext("2d"); g.drawImage(source, Math.floor(x), Math.floor(y), 1, 1, 0, 0, 1, 1);
  return hexOf([...g.getImageData(0, 0, 1, 1).data].slice(0, 3));
}
function wireCanvas(canvas, panel, source, size) {
  const hit = (e) => { const [w, h] = size(); return w ? pixelAt(e, canvas, source, w, h) : null; };
  canvas.onclick = (e) => { const hex = hit(e); if (hex) panel.clicked(hex); };
  canvas.ondragover = (e) => e.preventDefault();
  canvas.ondrop = (e) => { const hex = e.dataTransfer.getData("text/plain"), under = hit(e); if (!under || !/^#[0-9a-f]{6}$/i.test(hex)) return; e.preventDefault(); e.stopPropagation(); setBucket(hex); panel.clicked(under); };
}

// ---------- Video page ----------
// Look at several moments of the clip, using a second hidden player.
function scanVideo(url) {
  return new Promise((ok, no) => {
    const v = document.createElement("video"), bins = new Map(); v.muted = true; v.preload = "auto";
    let times = null;
    const next = () => (times.length ? (v.currentTime = times.shift()) : ok(mainColours(bins)));
    v.onloadeddata = () => { if (times) return; const d = isFinite(v.duration) ? v.duration : 0; times = d ? [.08, .3, .5, .72, .92].map((t) => t * d) : []; countColours(bins, v, v.videoWidth, v.videoHeight); next(); };
    v.onseeked = () => { countColours(bins, v, v.videoWidth, v.videoHeight); next(); };
    v.onerror = no; v.src = url;
  });
}
function setupVideo(root) {
  const player = root.querySelector(".player"); if (!player) return;
  const q = (s) => player.querySelector(s);
  const screen = q(".video"), own = q(".v-own"), vid = own.querySelector("video"), canvas = own.querySelector("canvas"), box = q(".swap");
  const play = q(".v-play"), seek = q(".v-seek"), remove = q(".v-remove"), save = q(".v-save"), has = !!videoState.url;
  screen.classList.toggle("own", has); own.hidden = !has; box.hidden = !has; remove.hidden = !has; save.hidden = !has; seek.hidden = !has;
  player.querySelectorAll(".v-scene, .v-rec, .v-sub, .v-lower, .v-time, .v-hint").forEach((x) => { x.hidden = has; });
  const label = () => { const paused = has ? vid.paused : videoState.paused; play.textContent = paused ? "▶ Play" : "❚❚ Pause"; player.classList.toggle("paused", videoState.paused); };
  q(".v-file").onchange = (e) => { if (e.target.files[0]) { setClip(e.target.files[0]); renderStage(); } };
  play.onclick = () => { videoState.paused = !videoState.paused; if (has) videoState.paused ? vid.pause() : vid.play().catch(() => {}); label(); };
  label();
  if (!has) return;
  const draw = painter(canvas);
  if (!draw) { box.hidden = true; return toast("This browser cannot recolour video (WebGL is off)."); }
  const panel = colourPanel(box, videoState, "video", () => {});
  let recorder = null, ready = false;
  vid.onloadedmetadata = () => { window.Dock?.fit(); vid.currentTime = videoState.time || 0; };
  vid.onloadeddata = () => { ready = true; if (!videoState.paused) vid.play().catch(() => {}); label(); };
  vid.onplay = vid.onpause = label;
  vid.onerror = () => toast("This browser cannot play that video format. Try MP4 or WebM.");
  vid.src = videoState.url;
  seek.oninput = () => { if (vid.duration) vid.currentTime = seek.value / 1000 * vid.duration; };
  let attached = false;
  (function frame() {
    if (canvas.isConnected) attached = true;
    else if (attached) { vid.pause(); recorder?.cancel(); draw.free(); return; }
    if (ready && vid.videoWidth && vid.readyState >= 2) {
      draw.draw(vid, vid.videoWidth, vid.videoHeight, videoState.colours || [], videoState.original && !recorder);
      if (!recorder) videoState.time = vid.currentTime;
      if (vid.duration && document.activeElement !== seek) seek.value = vid.currentTime / vid.duration * 1000;
      if (recorder) save.textContent = `● Recording ${Math.round(vid.currentTime / (vid.duration || 1) * 100)}% (click to cancel)`;
    }
    requestAnimationFrame(frame);
  })();
  wireCanvas(canvas, panel, vid, () => [vid.videoWidth, vid.videoHeight]);
  panel.render();
  if (!videoState.colours) {
    const url = videoState.url;
    scanVideo(url).then((c) => { if (videoState.url === url) { videoState.colours ||= c; if (box.isConnected) panel.render(); } }).catch(() => toast("Could not read colours from this video."));
  }
  // The new video is recorded while it plays once from the start.
  save.onclick = () => {
    if (recorder) return recorder.cancel();
    if (!window.MediaRecorder || !canvas.captureStream) return toast("This browser cannot record video.");
    const stream = canvas.captureStream(30);
    try { (vid.captureStream?.() || vid.mozCaptureStream?.())?.getAudioTracks().forEach((t) => stream.addTrack(t)); } catch {}
    const rec = new MediaRecorder(stream, { videoBitsPerSecond: 8e6 }), parts = [], name = videoState.name;
    let keep = true;
    const end = () => { if (rec.state !== "inactive") rec.stop(); };
    recorder = { cancel() { keep = false; end(); } };
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    rec.onstop = () => {
      recorder = null; vid.loop = true; vid.onended = null; save.textContent = "⤓ Download video";
      if (keep) { download(slug(name.replace(/\.[^.]+$/, "")) + "-recoloured.webm", new Blob(parts, { type: "video/webm" })); toast("Video saved"); }
      if (canvas.isConnected && !videoState.paused) vid.play().catch(() => {});
    };
    vid.pause(); vid.loop = false; vid.onended = end;
    vid.onseeked = () => { vid.onseeked = null; rec.start(500); vid.play().catch(() => { keep = false; end(); }); };
    vid.currentTime = 0.001;
    toast("Recording the new video. Keep this tab open until it finishes.");
  };
  remove.onclick = () => { recorder?.cancel(); URL.revokeObjectURL(videoState.url); Object.assign(videoState, { url: null, colours: null, time: 0, past: null }); renderStage(); };
}

// ---------- Image page ----------
function setupImage(root) {
  const box = root.querySelector(".shotter"); if (!box) return;
  const q = (s) => box.querySelector(s);
  const own = q(".i-own"), canvas = own.querySelector("canvas"), list = q(".swap"), has = !!imageState.url;
  own.hidden = !has; list.hidden = !has; q(".i-empty").hidden = has; q(".i-sample").style.display = has ? "none" : "";
  box.querySelectorAll(".i-save, .i-remove").forEach((x) => { x.hidden = !has; });
  q(".i-file").onchange = (e) => { if (e.target.files[0]) { setPicture(e.target.files[0]); renderStage(); } };
  q(".i-remove").onclick = () => { URL.revokeObjectURL(imageState.url); Object.assign(imageState, { url: null, colours: null, past: null }); renderStage(); };
  if (!has) return;
  const draw = painter(canvas);
  if (!draw) { list.hidden = true; return toast("This browser cannot recolour pictures (WebGL is off)."); }
  const img = new Image();
  const size = () => [img.naturalWidth || 1200, img.naturalHeight || 800];
  let source = img;
  const redraw = () => { if (img.complete && source) draw.draw(source, source.width || size()[0], source.height || size()[1], imageState.colours || [], imageState.original); };
  const panel = colourPanel(list, imageState, "image", redraw);
  window.activeMedia.redraw = redraw;
  img.onload = () => {
    const [w, h] = size(), k = Math.min(1, 2400 / Math.max(w, h));
    source = document.createElement("canvas"); source.width = Math.round(w * k); source.height = Math.round(h * k); source.getContext("2d").drawImage(img, 0, 0, source.width, source.height);
    if (!imageState.colours) { const bins = new Map(); countColours(bins, source, source.width, source.height); imageState.colours = mainColours(bins); }
    panel.render(); redraw(); window.Dock?.fit(); wireCanvas(canvas, panel, source, () => [source.width, source.height]);
  };
  img.onerror = () => toast("This browser cannot show that picture.");
  img.src = imageState.url;
  panel.render();
  q(".i-save").onclick = () => { redraw(); canvas.toBlob((b) => b && download(slug(imageState.name.replace(/\.[^.]+$/, "")) + "-recoloured.png", b)); };
}
