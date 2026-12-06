/* ============ THE ART LAB: the ✔ tick, the 🗑 bin, the Polaroid and the Library ============
   Jos (5 Dec 2026): "on every single one there's a little check and a trash symbol. It's not an
   emoji because I want an animation. When you hover over the check, it will shake and lines will
   come out of it. If you hover over the trashcan, the lid will open and a circle will go in and
   the lid will close. If you click check, then the screen will flash white and your drawing will
   go smaller and tilt sideways, kind of like you're taking a picture with a Polaroid camera, and
   it will say save? delete? add to library? or save and add to library. If you click save, it
   downloads it as a PNG. If you click add to library, it will go into your library, which is a
   button on the bottom right of the Art Lab home screen, and it will show your drawings."

   How a drawing page uses it:
     ArtLab.snap({
       name: 'free-draw',              // the start of the file name
       tool: '✏️ Free Draw',           // shown in the library
       canvas: () => myCanvas,         // the drawing to take a picture of
       clear: () => { ... },           // what the bin does
       compare: () => 'picture.jpg',   // (Memory Draw only) the real picture, shown beside yours
     });
   The library lives in this browser (IndexedDB), so it stays after you close the page.

   THE BIN (Jos, later the same day): "if you click the bin, it will do the Polaroid animation
   again, except once it puts it in place, it will split in half, and it will say delete, yes or
   no." Hover one way and the halves go back together (but you can't draw yet). Hover the other
   way and the paper crumples. Click to delete and it gets flicked up and falls off the screen.
   Stop hovering and it goes back to cracked.
   Jos said Yes = back together and No = crumple, but the question is "Delete?", so Carl
   guessed the words got swapped: hover ✅ Yes = crumple, click Yes = flick away (deleted);
   hover ❌ No = back together, click No = back to drawing. Swap them if Jos says so.

   SHAPES (same day): square, triangle, circle, pentagon, hexagon, octagon in every tool.
   Drag from one corner to the other to put one down. ArtLab.shapePoints does the maths. */
(function () {
'use strict';

/* ---------------- the library (stored in the browser) ---------------- */
const DB = 'jos-art-lab', STORE = 'drawings';
function db() {
  return new Promise((ok, bad) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => bad(r.error);
  });
}
async function run(mode, fn) {
  const d = await db();
  return new Promise((ok, bad) => {
    const t = d.transaction(STORE, mode), s = t.objectStore(STORE);
    const req = fn(s);
    t.oncomplete = () => ok(req && req.result);
    t.onerror = () => bad(t.error);
  });
}
const lib = {
  add: (blob, tool) => run('readwrite', s => s.add({ blob, tool, when: Date.now() })),
  all: () => run('readonly', s => s.getAll()).then(a => (a || []).sort((x, y) => y.when - x.when)),
  remove: id => run('readwrite', s => s.delete(id)),
};

/* ---------------- shapes ---------------- */
const SIDES = { triangle: 3, square: 4, pentagon: 5, hexagon: 6, octagon: 8, circle: 72 };
/* the corners of a shape that fits exactly in the box from (x0,y0) to (x1,y1) */
function shapePoints(type, x0, y0, x1, y1) {
  const n = SIDES[type] || 4;
  const turn = n % 2 ? -Math.PI / 2 : -Math.PI / 2 + Math.PI / n;   // pointy top for odd, flat top for even
  const unit = [];
  for (let i = 0; i < n; i++) { const a = turn + i * Math.PI * 2 / n; unit.push([Math.cos(a), Math.sin(a)]); }
  const xs = unit.map(p => p[0]), ys = unit.map(p => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const L = Math.min(x0, x1), T = Math.min(y0, y1), w = Math.abs(x1 - x0), h = Math.abs(y1 - y0);
  return unit.map(([x, y]) => [L + (x - minX) / (maxX - minX) * w, T + (y - minY) / (maxY - minY) * h]);
}
/* the six shape buttons, with a little drawing of each shape */
function shapeButtons(row) {
  ['square', 'triangle', 'circle', 'pentagon', 'hexagon', 'octagon'].forEach(t => {
    const b = document.createElement('button');
    b.className = 'tool shape'; b.dataset.tool = 'shape'; b.dataset.shape = t;
    b.title = t[0].toUpperCase() + t.slice(1);
    const pts = shapePoints(t, 3, 3, 23, 23).map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');
    b.innerHTML = `<svg viewBox="0 0 26 26"><polygon points="${pts}" fill="none" stroke="#fff" stroke-width="2.6" stroke-linejoin="round"/></svg>`;
    row.appendChild(b);
  });
}

/* ---------------- helpers ---------------- */
function stamp(t) {
  const d = new Date(t || Date.now()), two = n => String(n).padStart(2, '0');
  return d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()) + '-' + two(d.getHours()) + two(d.getMinutes()) + two(d.getSeconds());
}
function download(blob, file) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = file;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function toast(text) {
  let t = document.getElementById('alToast');
  if (!t) { t = document.createElement('div'); t.id = 'alToast'; document.body.appendChild(t); }
  t.textContent = text; t.classList.add('show');
  clearTimeout(t.timer); t.timer = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ---------------- the look ---------------- */
const css = document.createElement('style');
css.textContent = `
#alBtns { position: fixed; top: 14px; right: 16px; z-index: 9000; display: flex; gap: 10px; }
.alBtn { width: 66px; height: 66px; border: none; background: none; padding: 0; cursor: pointer !important; overflow: visible; }
.alBtn svg { width: 100%; height: 100%; overflow: visible; }

/* the tick: shakes, and lines shoot out */
#alCheck:hover .alTick { animation: alShake 0.45s ease-in-out; }
.alRays line { stroke: #22a35a; stroke-width: 5; stroke-linecap: round; opacity: 0; }
#alCheck:hover .alRays line { animation: alRay 0.55s ease-out forwards; }
@keyframes alShake {
  0%, 100% { transform: rotate(0); } 20% { transform: rotate(-14deg); } 40% { transform: rotate(12deg); }
  60% { transform: rotate(-8deg); } 80% { transform: rotate(5deg); }
}
@keyframes alRay {
  0% { opacity: 0; stroke-dasharray: 0 30; } 30% { opacity: 1; } 100% { opacity: 0; stroke-dasharray: 12 30; stroke-dashoffset: -12; }
}
.alTick { transform-box: fill-box; transform-origin: center; }

/* the bin: the lid opens, a ball drops in, the lid shuts */
.alLid { transform-box: fill-box; transform-origin: 0% 100%; }
.alBall { opacity: 0; }
#alBin:hover .alLid { animation: alLid 1.1s ease-in-out; }
#alBin:hover .alBall { animation: alBall 1.1s ease-in; }
@keyframes alLid { 0% { transform: rotate(0); } 18%, 62% { transform: rotate(-55deg); } 80%, 100% { transform: rotate(0); } }
@keyframes alBall {
  0%, 15% { opacity: 0; transform: translateY(-34px); } 22% { opacity: 1; transform: translateY(-34px); }
  58% { opacity: 1; transform: translateY(26px); } 60%, 100% { opacity: 0; transform: translateY(26px); }
}

#alFlash { position: fixed; inset: 0; background: #fff; z-index: 9500; pointer-events: none; opacity: 0; }
#alFlash.go { animation: alFlash 0.6s ease-out; }
@keyframes alFlash { 0% { opacity: 1; } 100% { opacity: 0; } }

#alPola {
  position: fixed; inset: 0; z-index: 9400; display: none; flex-direction: column;
  align-items: center; justify-content: center; background: rgba(20, 14, 40, 0.8);
  font-family: 'Nunito', Arial, sans-serif;
}
#alPola.show { display: flex; }
.alPhotos { display: flex; gap: 40px; align-items: center; justify-content: center; }
.alPhoto {
  background: #fff; padding: 14px 14px 52px; box-shadow: 0 14px 40px rgba(0,0,0,0.55);
  position: relative; transition: transform 0.7s cubic-bezier(.2,.9,.3,1.1);
}
.alPhoto img { display: block; max-width: min(38vw, 440px); max-height: 52vh; background: #fff; }
.alPhoto .cap {
  position: absolute; left: 0; right: 0; bottom: 12px; text-align: center;
  font-family: 'Fredoka One', cursive; font-size: 20px; color: #334;
}
#alPola .ask { color: #fff; font-family: 'Fredoka One', cursive; font-size: 26px; margin: 30px 0 14px; }
.alChoices { display: flex; gap: 12px; flex-wrap: wrap; justify-content: center; }
.alChoices button {
  font-family: 'Nunito', Arial, sans-serif; font-weight: 900; font-size: 18px; color: #fff;
  border: none; border-radius: 14px; padding: 12px 20px; cursor: pointer !important;
  box-shadow: 0 4px 12px rgba(0,0,0,0.35); transition: transform 0.12s;
}
.alChoices button:hover { transform: translateY(-3px) scale(1.04); }
.alSave { background: #22b0f0; } .alLib { background: #a259ff; }
.alBoth { background: linear-gradient(90deg, #22b0f0, #a259ff); } .alDel { background: #ff3b5c; }
#alPola .alBack { margin-top: 16px; background: none; border: none; color: #fff; opacity: 0.75;
  font-weight: 800; font-size: 16px; cursor: pointer !important; text-decoration: underline; font-family: inherit; }

/* the bin's Polaroid: it cracks in half */
.alTear { position: relative; transform: scale(1.9); transition: transform 0.7s cubic-bezier(.2,.9,.3,1.1), clip-path 0.45s ease; }
.alTear.placed { transform: rotate(-6deg); }
.alTear .alPhoto { transition: none; }
.alTear > .alPhoto { visibility: hidden; }                       /* only there to give the size */
.alHalf { position: absolute; inset: 0; transition: transform 0.4s cubic-bezier(.3,1.4,.5,1); }
.alHalf .alPhoto { position: absolute; inset: 0; box-shadow: none; }
.alHalf.L { clip-path: polygon(0 0, 52% 0, 47% 14%, 54% 29%, 45% 44%, 53% 58%, 46% 73%, 53% 87%, 49% 100%, 0 100%); }
.alHalf.R { clip-path: polygon(52% 0, 100% 0, 100% 100%, 49% 100%, 53% 87%, 46% 73%, 53% 58%, 45% 44%, 54% 29%, 47% 14%); }
.alTear.split .alHalf.L { transform: translateX(-20px) rotate(-4deg); }
.alTear.split .alHalf.R { transform: translateX(20px) rotate(4deg); }
.alTear.join .alHalf.L, .alTear.join .alHalf.R { transform: none; }
.alCreases { position: absolute; inset: 0; opacity: 0; transition: opacity 0.4s; pointer-events: none; }
/* crumpled: the halves join, the paper scrunches into a lumpy ball with creases */
.alTear.crumple { transform: rotate(-30deg) scale(0.55);
  clip-path: polygon(18% 12%, 40% 2%, 62% 10%, 86% 4%, 96% 30%, 88% 52%, 98% 74%, 80% 94%, 56% 88%, 32% 98%, 8% 86%, 12% 62%, 2% 40%); }
.alTear.crumple .alHalf.L, .alTear.crumple .alHalf.R { transform: none; }
.alTear.crumple .alCreases { opacity: 1; }
.alTear { clip-path: polygon(0% 0%, 33% 0%, 66% 0%, 100% 0%, 100% 33%, 100% 50%, 100% 66%, 100% 100%, 66% 100%, 33% 100%, 0% 100%, 0% 66%, 0% 33%); }
.alTear.flick { animation: alFlick 1.1s cubic-bezier(.3,.1,.7,1) forwards; }
@keyframes alFlick {
  0%   { transform: rotate(-30deg) scale(0.55) translateY(0); }
  28%  { transform: rotate(60deg) scale(0.55) translateY(-320px); }
  100% { transform: rotate(420deg) scale(0.55) translateY(160vh); }
}
#alPola.fadeOut { animation: alFade 0.35s forwards; }
@keyframes alFade { to { opacity: 0; } }
.alYes { background: #ff3b5c; } .alNo { background: #22a35a; }

#alToast {
  position: fixed; left: 50%; bottom: 30px; transform: translate(-50%, 140px); z-index: 9700;
  background: #a259ff; color: #fff; font-family: 'Nunito', Arial, sans-serif; font-weight: 900;
  font-size: 20px; padding: 12px 24px; border-radius: 14px; transition: transform 0.3s;
  box-shadow: 0 6px 18px rgba(0,0,0,0.35);
}
#alToast.show { transform: translate(-50%, 0); }

/* the library */
#alLibBtn {
  position: fixed; right: 20px; bottom: 96px; z-index: 9000; border: none; cursor: pointer;
  background: linear-gradient(135deg, #ffbe0b, #ff7a1b); color: #fff; font-family: 'Fredoka One', cursive;
  font-size: 22px; padding: 12px 22px; border-radius: 50px; box-shadow: 0 6px 18px rgba(0,0,0,0.4);
  transition: transform 0.15s;
}
#alLibBtn:hover { transform: scale(1.07); }
#alLibrary {
  position: fixed; inset: 0; z-index: 9300; display: none; flex-direction: column;
  background: rgba(20, 14, 40, 0.94); color: #fff; font-family: 'Nunito', Arial, sans-serif; padding: 24px 30px;
}
#alLibrary.show { display: flex; }
#alLibrary h2 { font-family: 'Fredoka One', cursive; font-size: 40px; text-align: center; }
#alLibrary .close { position: absolute; top: 18px; right: 26px; font-size: 34px; background: none; border: none; color: #fff; cursor: pointer; }
#alGrid { flex: 1; overflow-y: auto; display: flex; flex-wrap: wrap; gap: 30px; justify-content: center; align-content: flex-start; padding: 26px 10px; }
#alGrid .alPhoto { padding: 10px 10px 44px; cursor: pointer; }
#alGrid .alPhoto:hover { transform: rotate(0) scale(1.05) !important; }
#alGrid .alPhoto img { width: 200px; height: 160px; object-fit: contain; max-width: none; max-height: none; }
#alGrid .alPhoto .cap { font-size: 15px; bottom: 6px; line-height: 1.15; }
#alGrid .alPhoto .cap small { display: block; font-family: 'Nunito', Arial; font-weight: 800; font-size: 11px; opacity: 0.6; }
#alGrid .empty { font-size: 22px; font-weight: 800; opacity: 0.8; margin-top: 60px; text-align: center; }
`;
document.head.appendChild(css);

/* ---------------- the tick and bin pictures (drawn, not emojis) ---------------- */
const RAYS = [0, 45, 90, 135, 180, 225, 270, 315].map(a => {
  const r = a * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  return `<line x1="${50 + c * 40}" y1="${50 + s * 40}" x2="${50 + c * 62}" y2="${50 + s * 62}"/>`;
}).join('');
const CHECK_SVG = `<svg viewBox="0 0 100 100">
  <g class="alRays">${RAYS}</g>
  <g class="alTick">
    <circle cx="50" cy="50" r="34" fill="#22a35a" stroke="#fff" stroke-width="5"/>
    <path d="M33 51 L45 63 L68 38" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;
const BIN_SVG = `<svg viewBox="0 0 100 100">
  <circle class="alBall" cx="50" cy="40" r="9" fill="#ffbe0b" stroke="#fff" stroke-width="2"/>
  <path d="M26 36 L74 36 L69 88 Q68 92 64 92 L36 92 Q32 92 31 88 Z" fill="#ff3b5c" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>
  <line x1="41" y1="46" x2="42" y2="82" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.7"/>
  <line x1="50" y1="46" x2="50" y2="82" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.7"/>
  <line x1="59" y1="46" x2="58" y2="82" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity="0.7"/>
  <g class="alLid">
    <rect x="20" y="24" width="60" height="10" rx="4" fill="#ff3b5c" stroke="#fff" stroke-width="4"/>
    <rect x="41" y="15" width="18" height="10" rx="3" fill="none" stroke="#fff" stroke-width="4"/>
  </g>
</svg>`;

function photo(src, cap, tilt) {
  const p = document.createElement('div');
  p.className = 'alPhoto';
  p.innerHTML = `<img alt=""><div class="cap"></div>`;
  p.querySelector('img').src = src;
  p.querySelector('.cap').innerHTML = cap;
  p.style.transform = `rotate(${tilt}deg)`;
  return p;
}

/* ---------------- a drawing page: the tick, the bin, the Polaroid ---------------- */
function snap(cfg) {
  const btns = document.createElement('div');
  btns.id = 'alBtns';
  btns.innerHTML = `<button class="alBtn" id="alCheck" aria-label="Done">${CHECK_SVG}</button>` +
                   `<button class="alBtn" id="alBin" aria-label="Bin">${BIN_SVG}</button>`;
  document.body.appendChild(btns);
  const flash = document.createElement('div'); flash.id = 'alFlash'; document.body.appendChild(flash);
  const pola = document.createElement('div'); pola.id = 'alPola'; document.body.appendChild(pola);

  let blob = null;
  document.getElementById('alBin').addEventListener('click', binPolaroid);

  /* the bin: a Polaroid that cracks in half, then "Delete? Yes / No" */
  function binPolaroid() {
    const url = picture().toDataURL('image/png');
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    const one = () => photo(url, cfg.tool, 0).outerHTML;
    let creases = '';
    for (let i = 0; i < 14; i++) {
      const x = 5 + Math.random() * 90, y = 5 + Math.random() * 90, a = Math.random() * Math.PI, l = 15 + Math.random() * 30;
      creases += `<line x1="${x}" y1="${y}" x2="${x + Math.cos(a) * l}" y2="${y + Math.sin(a) * l}"/>`;
    }
    pola.className = '';
    pola.innerHTML = `<div class="alPhotos"><div class="alTear">${one()}
        <div class="alHalf L">${one()}</div><div class="alHalf R">${one()}</div>
        <svg class="alCreases" viewBox="0 0 100 100" preserveAspectRatio="none">
          <rect width="100" height="100" fill="rgba(0,0,0,0.12)"/>
          <g stroke="rgba(60,60,80,0.55)" stroke-width="0.8">${creases}</g></svg>
      </div></div>
      <div class="ask">Delete?</div>
      <div class="alChoices"><button class="alYes">✅ Yes</button><button class="alNo">❌ No</button></div>`;
    pola.querySelectorAll('.alPhoto img').forEach(i => { if (cfg.pixels) i.style.imageRendering = 'pixelated'; });
    const tear = pola.querySelector('.alTear');
    const btns = pola.querySelectorAll('.alChoices button');
    btns.forEach(b => (b.disabled = true));
    pola.classList.add('show');
    requestAnimationFrame(() => requestAnimationFrame(() => tear.classList.add('placed')));       // shrink and tilt…
    setTimeout(() => { tear.classList.add('split'); btns.forEach(b => (b.disabled = false)); }, 800);   // …then crack!
    let busy = false;
    const yes = pola.querySelector('.alYes'), no = pola.querySelector('.alNo');
    yes.onmouseenter = () => { if (!busy) tear.classList.add('crumple'); };
    yes.onmouseleave = () => { if (!busy) tear.classList.remove('crumple'); };
    no.onmouseenter = () => { if (!busy) tear.classList.add('join'); };
    no.onmouseleave = () => { if (!busy) tear.classList.remove('join'); };
    yes.onclick = () => {
      busy = true;
      tear.classList.remove('join'); tear.classList.add('crumple');
      setTimeout(() => tear.classList.add('flick'), 250);                 // flicked up… and off the screen
      setTimeout(() => { cfg.clear(); closeBin(); }, 1350);
    };
    no.onclick = () => {
      busy = true;
      tear.classList.remove('crumple'); tear.classList.add('join');
      setTimeout(closeBin, 450);
    };
  }
  function closeBin() {
    pola.classList.add('fadeOut');
    setTimeout(() => { pola.className = ''; pola.innerHTML = ''; }, 350);
  }
  /* the drawing on a white background */
  function picture() {
    const cv = cfg.canvas();
    const out = document.createElement('canvas');
    out.width = cv.width; out.height = cv.height;
    const o = out.getContext('2d');
    o.fillStyle = '#fff'; o.fillRect(0, 0, out.width, out.height);
    o.imageSmoothingEnabled = !cfg.pixels;
    o.drawImage(cv, 0, 0);
    return out;
  }
  document.getElementById('alCheck').addEventListener('click', () => {
    picture().toBlob(b => {
      blob = b;
      flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');   // 📸 flash!
      show(URL.createObjectURL(b));
    }, 'image/png');
  });

  function show(url) {
    pola.innerHTML = `<div class="alPhotos"></div><div class="ask">Save? Delete? Add to library?</div>
      <div class="alChoices">
        <button class="alSave">💾 Save</button>
        <button class="alDel">🗑️ Delete</button>
        <button class="alLib">📚 Add to library</button>
        <button class="alBoth">💾📚 Save and add to library</button>
      </div>
      <button class="alBack">↩ Keep drawing</button>`;
    const row = pola.querySelector('.alPhotos');
    const mine = photo(url, cfg.compare ? 'Yours' : cfg.tool, 0);
    mine.style.transform = 'scale(1.9)';                       // starts big, like the whole screen…
    if (cfg.pixels) mine.querySelector('img').style.imageRendering = 'pixelated';
    row.appendChild(mine);
    if (cfg.compare) {
      const real = photo(cfg.compare(), 'The real one', 0);
      real.style.transform = 'scale(0.6)'; real.style.opacity = 0;
      row.appendChild(real);
      setTimeout(() => { real.style.transition += ', opacity 0.7s'; real.style.opacity = 1; real.style.transform = 'rotate(5deg)'; }, 350);
    }
    pola.classList.add('show');
    requestAnimationFrame(() => requestAnimationFrame(() => { mine.style.transform = 'rotate(-6deg)'; }));   // …then shrinks and tilts

    const close = () => { pola.classList.remove('show'); URL.revokeObjectURL(url); };
    const save = () => download(blob, cfg.name + '-' + stamp() + '.png');
    const addLib = () => lib.add(blob, cfg.tool).then(() => toast('📚 Added to your library!'))
                              .catch(() => toast('Sorry! The library could not save it.'));
    pola.querySelector('.alSave').onclick = () => { save(); close(); };
    pola.querySelector('.alLib').onclick = () => { addLib(); close(); };
    pola.querySelector('.alBoth').onclick = () => { save(); addLib(); close(); };
    pola.querySelector('.alDel').onclick = () => { cfg.clear(); close(); };
    pola.querySelector('.alBack').onclick = close;
  }
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !pola.classList.contains('show')) return;
    const b = pola.querySelector('.alBack, .alNo');
    if (b && !b.disabled) b.click();
  });
}

/* ---------------- the Art Lab home page: the Library button ---------------- */
function libraryButton() {
  const b = document.createElement('button');
  b.id = 'alLibBtn'; b.textContent = '📚 Library';
  document.body.appendChild(b);
  const box = document.createElement('div');
  box.id = 'alLibrary';
  box.innerHTML = `<button class="close" aria-label="Close">✕</button><h2>📚 My Library</h2><div id="alGrid"></div>`;
  document.body.appendChild(box);
  const pola = document.createElement('div'); pola.id = 'alPola'; document.body.appendChild(pola);
  const urls = [];

  async function fill() {
    const grid = box.querySelector('#alGrid');
    urls.splice(0).forEach(u => URL.revokeObjectURL(u));
    grid.innerHTML = '';
    let all = [];
    try { all = await lib.all(); } catch (e) { /* no library in this browser */ }
    if (!all.length) {
      grid.innerHTML = '<div class="empty">No drawings yet!<br>Press the green tick on a drawing, then 📚 Add to library.</div>';
      return;
    }
    all.forEach((d, i) => {
      const u = URL.createObjectURL(d.blob); urls.push(u);
      const when = new Date(d.when).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
      const p = photo(u, `${d.tool}<small>${when}</small>`, (i % 2 ? 1 : -1) * (2 + (i * 7) % 5));
      p.addEventListener('click', () => open(d, u));
      grid.appendChild(p);
    });
  }
  function open(d, u) {
    pola.innerHTML = `<div class="alPhotos"></div><div class="ask"></div>
      <div class="alChoices"><button class="alSave">💾 Save</button><button class="alDel">🗑️ Delete from library</button></div>
      <button class="alBack">↩ Back to library</button>`;
    pola.querySelector('.alPhotos').appendChild(photo(u, d.tool, -4));
    pola.classList.add('show');
    pola.querySelector('.alSave').onclick = () => download(d.blob, 'art-lab-' + stamp(d.when) + '.png');
    pola.querySelector('.alDel').onclick = () => {
      if (!confirm('Delete this drawing from your library?')) return;
      lib.remove(d.id).then(() => { pola.classList.remove('show'); fill(); });
    };
    pola.querySelector('.alBack').onclick = () => pola.classList.remove('show');
  }
  b.addEventListener('click', () => { box.classList.add('show'); fill(); });
  box.querySelector('.close').addEventListener('click', () => box.classList.remove('show'));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (pola.classList.contains('show')) pola.classList.remove('show');
    else box.classList.remove('show');
  });
}

window.ArtLab = { snap, libraryButton, lib, toast, shapePoints, shapeButtons };
})();
