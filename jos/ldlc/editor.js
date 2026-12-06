/* ===== LDLC — Level Devil Level Creator: the editor =====
   Jos's design is in DESIGN.md. Blocks marked ready:true work; the rest are on his list
   and get built one at a time. */
'use strict';

/* ---------- numbers to tweak ---------- */
const T = {
  cols:       32,    // how wide a level is, in blocks
  rows:       18,    // how tall a level is, in blocks
  speed:      7,     // how fast the hero runs, blocks per second
  jump:       2,     // Jos: how high he jumps, in blocks. Every jump goes exactly this high
  gravity:    45,    // how fast he falls
  maxFall:    22,    // the fastest he can fall
  heroW:      0.36,  // how wide the hero is, in blocks
  heroH:      0.8,   // how tall the hero is, in blocks
  stride:     0.1,   // seconds per step of his running legs
  respawn:    0.6,   // seconds before he tries again
  choke:      3,     // Jos (25 Nov): seconds inside a block before he suffocates
  knockSlow:  30,    // how fast a sideways knock dies away
  portalSpit: 12,    // how hard a portal spits you out of its Output side
  sawSpin:    8,     // how fast a sawblade spins
  moveSpeed:  .22,   // Movement speed 1 = 0.22 blocks a second, measured from Jos's recording
  portalFlip: 0.30,  // Jos: the portal switches colours every 0.30 seconds
  glitchEvery: 340,  // Jos (26 Nov): the glitch changes at most 3 times a second, so it never flashes (epilepsy)
  glitchFast: 1000 / 15,   // Jos (26 Nov): the thin bits of the glitch change 15 times a second
  glitchBy:   0.25,  // Jos (26 Nov): Glitch strength 1 pulls the red and blue this many blocks apart (was 0.05: "10 should be 50")
  shakeBy:    0.05,  // Jos (26 Nov): Shake strength 1 moves the screen this many blocks (10 = half a block, 50 = 2.5 blocks)
  pickSwap:   0.9,   // two blocks in one square: keep the mouse still this long and it picks the other
  dash:       14,    // Jos's dash orb: how fast it shoots you, blocks per second
  glideFall:  1.5,   // Jos (24 Nov): on the hang glider you go down 1.5 blocks a second (0.2 was too slow)
  glideDrag:  8,     // Jos (24 Nov): let go of an arrow and you keep going a bit, then slow down and sink (blocks per second, per second)
  glideSpeed: 5,     // how fast the hang glider flies with the arrows, blocks per second (Carl's choice)
  glideCome:  1.0,   // seconds for the hang glider to fly down from the top corner to you
  glideLift:  0.5,   // seconds it lifts you back up into the air
  glideUp:    3      // how fast it lifts you, blocks per second (so about 1.5 blocks up)
};

/* Jos's list of blocks, in his order */
const JUMP_H = T.jump;   // the normal jump: 2 blocks high

const BLOCKS = [
  { id:'tile',       name:'Tile',          ready:true },
  { id:'hero',       name:'Hero',          ready:true },
  { id:'door',       name:'Door',          ready:true },
  { id:'spike',      name:'Spike',         ready:true },
  { id:'smallspike', name:'Small spike',   ready:true },
  { id:'sawblade',   name:'Sawblade',      ready:true },
  { id:'spring',     name:'Spring',        ready:true },
  { id:'coin',       name:'Coin',          ready:true },
  { id:'oneway',     name:'One way',       ready:true },
  { id:'portal',     name:'Portal',        ready:true },
  { id:'trigger',    name:'Trigger',       ready:true },
  { id:'button',     name:'Button',        ready:true },
  { id:'controls',   name:'Edit controls', ready:true },
  { id:'dashorb',    name:'Dash orb',      ready:true },   // Jos: the green dash orb from Geometry Dash
  { id:'glideportal', name:'Glider portal', ready:true },  // Jos (24 Nov): orange. Go through it and a hang glider picks you up
  { id:'heroportal', name:'Hero portal',   ready:true },   // Jos (24 Nov): blue. Go through it and the hang glider flies away
  { id:'ball',       name:'Ball',          ready:true },   // Jos (8 Nov): like a sawblade that doesn't spin
  { id:'hill',       name:'Hill',          ready:true },   // Jos (8 Nov): a slope the ball rolls down
  { id:'camera',     name:'Camera position', ready:true }, // Jos (8 Nov): moves the camera when the hero touches it
  { id:'repeater',   name:'Repeating trigger', ready:true }, // Jos (8 Nov): a trigger whose steps repeat over and over
  { id:'checkpoint', name:'Checkpoint',   ready:true },   // Jos (9 Nov): touch it and, if you die, you start again from here
  { id:'devil',      name:'Devil',         ready:true },   // Jos (12 Nov): a 😈 that chases you (or any block you choose) when you test
  { id:'device',     name:'Device',        ready:true },   // Jos (12 Nov): float it up, and any devil that touches you dies
  { id:'textblock',  name:'Text block',    ready:true },   // Jos (12 Nov): shows a word/sentence (blue) or a number (green); triggers can change it
  { id:'follow',     name:'Follow',        ready:true },
  { id:'air',        name:'Air',           ready:true },   // Jos (25 Nov): put it inside a block and that block turns into air   // Jos (23 Nov): blocks with one group ID follow blocks with another (or the hero)
  { id:'shake',      name:'Shake',         ready:true },   // Jos (26 Nov): shakes the screen, from the start or when you touch it
  { id:'glitch',     name:'Glitch',        ready:true },   // Jos (26 Nov): like Shake, but the screen glitches
  { id:'startpos',   name:'Start pos',     ready:true }    // Jos: an editor command, hidden without the secret word
];
/* Jos (26 Nov): your own blocks, from the Block creator ("Add to game"). They go at the end, before Start pos. */
LDLC_MY.list().forEach(m => BLOCKS.splice(BLOCKS.length - 1, 0, { id:'my-' + m.uid, name:m.name || 'My block', ready:true, my:true }));
const isMine = type => typeof type === 'string' && type.startsWith('my-');
const NAME = {};
BLOCKS.forEach(b => { NAME[b.id] = b.name; });

/* what each block does, until Block properties lets you change it.
   action = Jos's "Do action" switch: a spring boots you, a coin collects. */
const DEFAULTS = {
  tile:       { collision:true,  deadly:false },
  spike:      { collision:false, deadly:true  },
  smallspike: { collision:false, deadly:true  },
  sawblade:   { collision:false, deadly:true  },
  spring:     { collision:false, deadly:false, action:true, strength:5 },   // Jos: strength 5 = boots you 5 blocks
  coin:       { collision:false, deadly:false, action:true, needed:false },
  trigger:    { visible:false, action:true },   // Jos: invisible when you play, like G-dash
  controls:   { visible:false, action:true },   // Jos: like the trigger, but it changes the controls
  button:     { collision:false, deadly:false, action:true },
  portal:     { collision:false, deadly:false, action:true },
  dashorb:    { collision:false, deadly:false, action:true },
  glideportal:{ collision:false, deadly:false, action:true },
  heroportal: { collision:false, deadly:false, action:true },
  ball:       { collision:false, deadly:false, gravity:false, crush:false, triggers:false },   // Jos: only deadly if you turn it on
  hill:       { collision:true,  deadly:false },
  camera:     { visible:false, action:true },   // Jos: invisible when you play, like the trigger
  checkpoint: { collision:false, deadly:false, action:true },
  textblock:  { collision:false, deadly:false },
  devil:      { collision:false, deadly:false, attraction:true, destroy:false, triggers:false, dcollide:false },   // Jos (21 Nov): dcollide = Collision with other devils   // Jos (13 Nov): triggers = Go through portals and use triggers
  device:     { collision:false, deadly:false, action:true, devilmax:false },   // Jos (12 Nov): Devil max starts off   // Jos (12 Nov): Attraction is on by default
  repeater:   { visible:false, action:true },   // Jos: invisible when you play, like the trigger
  follow:     { visible:false, action:true },   // Jos (23 Nov): invisible when you play, like the trigger
  shake:      { visible:false, action:true },   // Jos (26 Nov): invisible when you play, like the Follow block
  glitch:     { visible:false, action:true },   // Jos (26 Nov): the same as Shake
  air:        { collision:false, deadly:false, visible:false, action:true }   // Jos (25 Nov): invisible in TEST and PLAY, you see it while you edit
};
LDLC_MY.list().forEach(m => {                       // Jos (26 Nov): your own blocks start with the properties you gave them
  const p = m.props || {};
  DEFAULTS['my-' + m.uid] = { collision:!!p.collision, deadly:!!p.deadly, visible:p.visible !== false, action:true };
});
/* the part of a deadly block that actually gets you, inside its square: x, y, width, height */
const HITBOX = {
  spike:      [.06, .68, .88, .32],
  smallspike: [.32, .7,  .36, .3]
};
/* Jos (23 Nov): COL. A block can be given any colour: hue, saturation and brightness (each 0 to 1).
   It is drawn through a filter, so every block keeps its own picture, in that colour. */
const BASIC = [['Red', { h:0, s:1, v:1 }], ['Orange', { h:.08, s:1, v:1 }], ['Yellow', { h:.15, s:1, v:1 }],
               ['Green', { h:.33, s:1, v:1 }], ['Blue', { h:.62, s:1, v:1 }], ['Purple', { h:.76, s:1, v:1 }]];
const OLD_NAMES = { red:0, orange:.08, yellow:.15, green:.33, cyan:.5, blue:.62, purple:.76, pink:.88 };
function hsvOf(col) {                         // colours from earlier on 23 Nov were names
  if (!col) return null;
  if (typeof col === 'object') return col;
  if (col === 'white') return { h:0, s:0, v:1 };
  if (col === 'black') return { h:0, s:0, v:.25 };
  return { h:OLD_NAMES[col] || 0, s:1, v:1 };
}
function hsvToRgb(h, s, v) {
  const i = Math.floor(h * 6) % 6, f = h * 6 - Math.floor(h * 6), p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  const [r, g, b] = [[v, t, p], [q, v, p], [p, v, t], [p, q, v], [t, p, v], [v, p, q]][i];
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}
function tint(col) {
  const c = hsvOf(col); if (!c) return 'none';
  return 'grayscale(1) sepia(1) saturate(' + (c.s * 7).toFixed(2) + ') hue-rotate(' + Math.round(c.h * 360 - 38) + 'deg) brightness(' +
         (c.v * (1 + (1 - c.s) * 1.4)).toFixed(2) + ')';
}
const ONLY_ONE = ['hero', 'door'];   // placing another one moves it

/* the normal controls. An Edit controls block swaps these for its own when you touch it.
   Jos: keys don't all have to be different, and the hero can be set to always go one way
   (auto: -1 = always left, 1 = always right). */
const CONTROLS = { left:['ArrowLeft', 'KeyA'], right:['ArrowRight', 'KeyD'],
                   up:['ArrowUp', 'Space', 'KeyW'], auto:0 };   // (the jump height and speed come from the hero, or from an Edit controls block)

/* ---------- the level ----------
   Jos: every level is kept (levels.js). editor.html?level=L… opens one of them. */
const params = new URLSearchParams(location.search);
// Jos: PLAY (editor.html?play) plays every level you made in a random order. At the end of the
// list it mixes them up again and keeps going. Right-click → Play (editor.html?play=L…) plays just
// that one level, then goes back to My levels.
const playAll = params.has('play'), playOne = params.get('play') || null;
let levelId = params.get('level'), queue = [];
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function nextLevel() {
  if (playOne) return LDLC.playable(playOne) ? playOne : null;
  if (!queue.length) {
    queue = shuffle(LDLC.list().map(l => l.id).filter(LDLC.playable));
    if (queue.length > 1 && queue[0] === levelId) queue.push(queue.shift());   // never the same one twice in a row
  }
  return queue.shift();
}
if (playAll) levelId = nextLevel();
if (!levelId) { location.replace(playAll && !playOne ? 'index.html' : 'levels.html'); throw new Error('no level: back to the levels page'); }
if (!playAll) LDLC.ensure(levelId);
/* Jos (8 Nov): every level has its own grid size. A brand-new level asks for it. Older levels were always 32 by 18.
   32 by 18 fits one screen. A bigger level scrolls: the camera follows the hero when you play. */
const SIZE = { minCols:12, maxCols:160, minRows:8, maxRows:90, oneScreen:[32, 18] };
let needSize = false;
function applySize(id) {                        // sets T.cols and T.rows for this level; false = it has no size yet
  const s = LDLC.read(LDLC.key('size', id));
  if (s && s.cols >= SIZE.minCols && s.cols <= SIZE.maxCols && s.rows >= SIZE.minRows && s.rows <= SIZE.maxRows) {
    T.cols = Math.round(s.cols); T.rows = Math.round(s.rows); return true;
  }
  T.cols = SIZE.oneScreen[0]; T.rows = SIZE.oneScreen[1];
  return localStorage.getItem(LDLC.key('level', id)) !== null;      // it has a level but no size: it is an older one
}
function saveSize() { if (playAll) return; try { localStorage.setItem(LDLC.key('size', levelId), JSON.stringify({ cols:T.cols, rows:T.rows })); } catch (e) {} }
needSize = !applySize(levelId) && !playAll;
/* Jos (8 Nov): every level has a difficulty, chosen when you create it.
   Beginner: the beginner guide is on and the advanced commands are off, and there is no Edit controls or Dash orb.
   Regular: the usual blocks, and you can turn the guide or the advanced commands on yourself.
   Advanced: the advanced commands are on, you also get Camera position, Hill and Ball, and you can put down
   more than one Hero and more than one Door (they all do the same). */
let difficulty = 'regular';
const BLOCK_NEEDS = { checkpoint:'regular', dashorb:'regular', glideportal:'regular', heroportal:'regular', controls:'regular', ball:'advanced', hill:'advanced', camera:'advanced', repeater:'advanced' };
function blockAllowed(id) {
  const need = BLOCK_NEEDS[id];
  return !need || (need === 'regular' ? difficulty !== 'beginner' : difficulty === 'advanced');
}
const onlyOne = type => ONLY_ONE.includes(type) && difficulty !== 'advanced';   // placing another Hero or Door moves it
function inferDifficulty() {                  // an older level has no difficulty: it is Regular, unless it already has advanced things
  const all = allBlocks().map(f => f.c.t);
  const adv = all.some(t => ['ball', 'hill', 'camera', 'repeater'].includes(t)) || all.filter(t => t === 'hero').length > 1 || all.filter(t => t === 'door').length > 1;
  return adv ? 'advanced' : 'regular';
}
let grid = emptyGrid();

function emptyGrid() {
  return Array.from({ length:T.rows }, () => Array(T.cols).fill(null));
}
function save() {
  fixPortals();
  if (playAll) return;              // PLAY never changes your levels
  try { localStorage.setItem(LDLC.key('level', levelId), JSON.stringify(grid)); } catch (e) {}
  refreshSend();
}
function load() {
  try {
    const g = JSON.parse(localStorage.getItem(LDLC.key('level', levelId)));
    if (Array.isArray(g) && g.length === T.rows && g[0].length === T.cols) grid = g;
  } catch (e) {}
}
function props(cell) {
  return Object.assign({ collision:false, deadly:false, visible:true, action:false, disguise:false },
                       DEFAULTS[cell.t] || {}, cell.p || {});
}
/* Jos: one block can go inside another, like a spring inside the floor.
   A square holds its block, and the block can hold one more inside it (.inner).
   Jos (25 Nov): as many blocks as you like can go inside one block: the real block, then .inner, then its .inner…
   You see the real block and the first three inside. Hover and the 4th time an arrow shows: click it for the rest. */
const STACK_MAX = Infinity, SHOWN_INSIDE = 3;
function stackAt(x, y) {
  const out = [];
  for (let c = grid[y][x]; c && out.length < 10000; c = c.inner) out.push(c);
  return out;
}
function allBlocks() {
  const out = [];
  for (let y = 0; y < T.rows; y++)
    for (let x = 0; x < T.cols; x++)
      stackAt(x, y).forEach((c, layer) => out.push({ x, y, c, layer }));
  return out;
}
function takeOut(x, y, id) {        // take one block out of its square (the inner one moves up)
  const c = grid[y][x];
  if (!c) return null;
  if (c.id === id) { grid[y][x] = c.inner || null; delete c.inner; return c; }
  for (let up = c; up.inner; up = up.inner) {
    if (up.inner.id === id) { const b = up.inner; if (b.inner) up.inner = b.inner; else delete up.inner; delete b.inner; return b; }
  }
  return null;
}
function putIn(x, y, b) {           // put a block into a square: on its own, or inside the last one there
  const s = stackAt(x, y);
  if (s.length) s[s.length - 1].inner = b; else grid[y][x] = b;
}
function find(type) {
  const f = allBlocks().find(f => f.c.t === type);
  return f ? { x:f.x, y:f.y, c:f.c } : null;
}

/* ---------- Jos (21 Nov): Crop and shape ----------
   A shaped block keeps a list of corners (green circles), in its own square: 0,0 is the top left and 1,1 the bottom right.
   A corner can go anywhere in the level (Jos, 21 Nov: no limit), so a block can be pulled huge as well as cut smaller.
   Each corner is Hard (a sharp point, like a triangle) or Curved (the line bends through it, like a bump). */
let shapeId = null, shapeDrag = null;        // the block being shaped, and the circle being dragged
let shapePick = null;                        // Jos (23 Nov): the circle with the Curved and Hard buttons under it
const SQUARE = () => [{ x:0, y:0, k:'hard' }, { x:1, y:0, k:'hard' }, { x:1, y:1, k:'hard' }, { x:0, y:1, k:'hard' }];
function shapeOutline(pts) {                // the outline as lots of short straight lines (a curve is 16 of them)
  const n = pts.length, out = [];
  pts.forEach((P, i) => {
    if (P.k !== 'curve') { out.push([P.x, P.y]); return; }
    const A = pts[(i + n - 1) % n], B = pts[(i + 1) % n];
    const qx = 2 * P.x - (A.x + B.x) / 2, qy = 2 * P.y - (A.y + B.y) / 2;        // so the curve goes right through the circle
    for (let k = 1; k < 16; k++) { const t = k / 16, u = 1 - t; out.push([u * u * A.x + 2 * u * t * qx + t * t * B.x, u * u * A.y + 2 * u * t * qy + t * t * B.y]); }
  });
  return out;
}
function outlineBounds(o) {
  return { x0:Math.min(...o.map(q => q[0])), y0:Math.min(...o.map(q => q[1])), x1:Math.max(...o.map(q => q[0])), y1:Math.max(...o.map(q => q[1])) };
}
/* Draw a block inside its shape: the picture is cut to the outline. Pulled bigger, the picture stretches to fill it. */
function withShape(c2, shape, X, Y, Sw, Sh, draw) {
  const o = shapeOutline(shape), b = outlineBounds(o);
  const rx0 = Math.min(0, b.x0), ry0 = Math.min(0, b.y0), rw = Math.max(1, b.x1) - rx0, rh = Math.max(1, b.y1) - ry0;
  c2.save();
  c2.beginPath(); o.forEach(([u, v], i) => c2[i ? 'lineTo' : 'moveTo'](X + u * Sw, Y + v * Sh)); c2.closePath(); c2.clip();
  c2.translate(X + rx0 * Sw, Y + ry0 * Sh); c2.scale(rw, rh); c2.translate(-X, -Y);
  draw();
  c2.restore();
}
function inPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function segBox(a, b, x, y, w, h) {         // does the line from a to b go through the inside of the box?
  let t0 = 0, t1 = 1; const dx = b[0] - a[0], dy = b[1] - a[1];
  const P = [-dx, dx, -dy, dy], Q = [a[0] - x, x + w - a[0], a[1] - y, y + h - a[1]];
  for (let i = 0; i < 4; i++) {
    if (P[i] === 0) { if (Q[i] <= 0) return false; continue; }
    const r = Q[i] / P[i];
    if (P[i] < 0) { if (r > t1) return false; if (r > t0) t0 = r; } else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return t1 - t0 > 1e-9;
}
function boxPoly(x, y, w, h, poly) {        // does a box overlap a shape? (just touching the edge doesn't count)
  const e = 1e-4; x += e; y += e; w -= 2 * e; h -= 2 * e;
  for (const [px, py] of poly) if (px > x && px < x + w && py > y && py < y + h) return true;
  for (const [cx, cy] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h], [x + w / 2, y + h / 2]]) if (inPoly(cx, cy, poly)) return true;
  for (let i = 0; i < poly.length; i++) if (segBox(poly[i], poly[(i + 1) % poly.length], x, y, w, h)) return true;
  return false;
}
function surfaceAt(poly, x, top) {          // the top (or bottom) of a shape straight above or below x; null if the shape isn't there
  let best = null;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    if (a[0] === b[0] || x < Math.min(a[0], b[0]) || x > Math.max(a[0], b[0])) continue;
    const y = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    if (best === null || (top ? y < best : y > best)) best = y;
  }
  return best;
}

/* ---------- drawing the blocks ----------
   Every block is Jos's own picture, in LDLC's colours. x, y = top-left corner, s = block size. */
const COL = {
  tile:'#ff2a3d', metal:'#ececf2', metalDark:'#9a9aa8', gold:'#ffd23f',
  doorIn:'#5a3d00', green:'#5dff8a', brown:'#9a6233', brownDark:'#5e3a1c'
};

/* Jos: a tile is a plain solid block. Tiles that touch join into one. */
function drawTile(c, x, y, s) {
  c.fillStyle = COL.tile;
  c.fillRect(x, y, s + .5, s + .5);           // the extra half pixel stops hairlines between tiles
}
function drawSpikes(c, x, y, s, count, w, h) {
  c.fillStyle = COL.metal;
  const total = w * s, left = x + (s - total) / 2, each = total / count;
  c.fillRect(left, y + s - s * .06, total, s * .06);          // the little base
  for (let i = 0; i < count; i++) {
    c.beginPath();
    c.moveTo(left + i * each, y + s);
    c.lineTo(left + i * each + each / 2, y + s - h * s);
    c.lineTo(left + (i + 1) * each, y + s);
    c.fill();
  }
}
const drawSpike      = (c, x, y, s) => drawSpikes(c, x, y, s, 3, .94, .32);  // Jos: shorter
const drawSmallSpike = (c, x, y, s) => drawSpikes(c, x, y, s, 1, .4,  .3);
function drawSaw(c, x, y, s, time) {
  /* Jos's sawblade: a big round blade with a square hole. It really spins. */
  const r = s * .46;
  c.save();
  c.translate(x + s / 2, y + s / 2);
  c.rotate(time * T.sawSpin);
  c.fillStyle = COL.metal;
  c.beginPath();
  const teeth = 12;
  for (let i = 0; i < teeth; i++) {          // little hooked teeth, so you can see it turning
    const a = i / teeth * Math.PI * 2, b = (i + .7) / teeth * Math.PI * 2;
    c.lineTo(Math.cos(a) * r * .86, Math.sin(a) * r * .86);
    c.lineTo(Math.cos(b) * r, Math.sin(b) * r);
  }
  c.closePath(); c.fill();
  c.strokeStyle = COL.metalDark; c.lineWidth = Math.max(1, s * .04);
  c.beginPath(); c.arc(0, 0, r * .55, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#12000a';
  c.fillRect(-s * .07, -s * .07, s * .14, s * .14);
  c.restore();
}
function drawBall(c, x, y, s) {
  /* Jos's ball: like the sawblade, but it doesn't spin. A smooth round ball with a ring and a square hole. */
  const r = s * .42, cx = x + s / 2, cy = y + s / 2;
  const g = c.createRadialGradient(cx - r * .35, cy - r * .35, r * .1, cx, cy, r);
  g.addColorStop(0, '#9fd2ff'); g.addColorStop(.5, '#2f8cff'); g.addColorStop(1, '#1556b8');   // Jos: the ball is blue
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#0d3f8f'; c.lineWidth = Math.max(1, s * .04);
  c.beginPath(); c.arc(cx, cy, r * .55, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#12000a'; c.fillRect(cx - s * .07, cy - s * .07, s * .14, s * .14);
}
function drawHill(c, x, y, s) {
  /* Jos's hill: a slope, a block cut corner to corner. Turned 0 it rises to the right. */
  c.fillStyle = COL.tile;
  c.beginPath(); c.moveTo(x, y + s + .5); c.lineTo(x + s + .5, y + s + .5); c.lineTo(x + s + .5, y); c.closePath(); c.fill();
}
function drawSpring(c, x, y, s, ext) {
  /* Jos's spring: a flat slab on a little bar. When you land on it the bar shoots up
     (ext goes 0 → 1) and boots you. */
  const slabW = s * .84, slabH = s * .1, barW = s * .26;
  const restTop = y + s * .8, upTop = y + s * .25;
  const top = restTop - (restTop - upTop) * (ext || 0);
  c.fillStyle = COL.metalDark;
  c.fillRect(x + (s - barW) / 2, top + slabH, barW, y + s - top - slabH);
  c.fillStyle = COL.gold;
  roundRect(c, x + (s - slabW) / 2, top, slabW, slabH, slabH * .4); c.fill();
}
function drawCoin(c, x, y, s, time) {
  const r = s * .2, squish = Math.max(.18, Math.abs(Math.cos(time * 3)));
  c.save();
  c.translate(x + s / 2, y + s / 2);
  c.scale(squish, 1);                        // turning round and round
  c.fillStyle = COL.gold;
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff3b0';
  c.beginPath(); c.arc(-r * .3, -r * .3, r * .3, 0, Math.PI * 2); c.fill();
  c.restore();
}
/* Jos: a coin that is Needed for finish has a green circle with spikes going round it */
function drawNeededRing(c, x, y, s, time) {
  const r = s * .4, n = 10;
  c.save();
  c.translate(x + s / 2, y + s / 2);
  c.rotate(time * 1.5);
  c.strokeStyle = c.fillStyle = COL.green;
  c.lineWidth = Math.max(1.5, s * .05);
  c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, w = Math.PI / n * .55;
    c.beginPath();
    c.moveTo(Math.cos(a - w) * r, Math.sin(a - w) * r);
    c.lineTo(Math.cos(a) * r * 1.22, Math.sin(a) * r * 1.22);
    c.lineTo(Math.cos(a + w) * r, Math.sin(a + w) * r);
    c.fill();
  }
  c.restore();
}
/* Jos's Start pos: a green flag where the hero starts when you TEST */
function drawStartPos(c, x, y, s) {
  c.fillStyle = COL.metal;
  c.fillRect(x + s * .22, y + s * .1, s * .08, s * .9);           // the pole
  c.fillStyle = COL.green;
  c.beginPath(); c.moveTo(x + s * .3, y + s * .1); c.lineTo(x + s * .86, y + s * .3); c.lineTo(x + s * .3, y + s * .5); c.fill();
  c.fillStyle = '#12000a';                                       // a go arrow on the flag
  c.beginPath(); c.moveTo(x + s * .4, y + s * .2); c.lineTo(x + s * .56, y + s * .3); c.lineTo(x + s * .4, y + s * .4); c.fill();
}
function drawOneWay(c, x, y, s) {
  /* Jos: three short dashes along the top. Jump up through it, land on top of it. */
  c.fillStyle = COL.metal;
  const w = s * .26, gap = (s - 3 * w) / 4;
  for (let i = 0; i < 3; i++) c.fillRect(x + gap + i * (w + gap), y + s * .1, w, s * .1);
}
/* Jos (25 Nov): the air block. Light grey with dark grey stripes going across it diagonally, and they move,
   like the spinning red and white pole outside a barber's shop, but flat. */
function drawAir(c, x, y, s, time) {
  c.save();
  c.beginPath(); c.rect(x, y, s, s); c.clip();
  c.fillStyle = '#d6d6dc'; c.fillRect(x, y, s, s);
  c.fillStyle = '#6e6e78';
  const gap = s * .5, band = s * .2, slide = (time * s * .6) % gap;
  for (let k = -3; k < 4; k++) {
    const x0 = x + k * gap + slide;
    c.beginPath(); c.moveTo(x0, y + s); c.lineTo(x0 + band, y + s); c.lineTo(x0 + band + s, y); c.lineTo(x0 + s, y); c.closePath(); c.fill();
  }
  c.restore();
}
function drawTrigger(c, x, y, s) {
  /* green square with a black "!" — only in the creator, never when you play */
  c.fillStyle = COL.green;
  roundRect(c, x + s * .08, y + s * .08, s * .84, s * .84, s * .12); c.fill();
  c.fillStyle = '#000';
  c.beginPath();
  c.moveTo(x + s * .38, y + s * .2); c.lineTo(x + s * .62, y + s * .2);
  c.lineTo(x + s * .54, y + s * .6); c.lineTo(x + s * .46, y + s * .6);
  c.fill();
  c.fillRect(x + s * .44, y + s * .67, s * .12, s * .12);
}
/* Jos (23 Nov): the Follow block. Green like the trigger, with a little square following a big one. */
function drawFollow(c, x, y, s) {
  c.fillStyle = COL.green;
  roundRect(c, x + s * .08, y + s * .08, s * .84, s * .84, s * .12); c.fill();
  c.fillStyle = '#000';
  c.fillRect(x + s * .56, y + s * .3, s * .24, s * .24);                 // the one in front
  c.fillRect(x + s * .2, y + s * .5, s * .15, s * .15);                  // the one following it
  c.strokeStyle = '#000'; c.lineWidth = Math.max(1, s * .05); c.lineCap = 'round';
  c.beginPath(); c.moveTo(x + s * .38, y + s * .56); c.lineTo(x + s * .52, y + s * .46); c.stroke();
  c.beginPath(); c.moveTo(x + s * .44, y + s * .43); c.lineTo(x + s * .52, y + s * .46); c.lineTo(x + s * .5, y + s * .54); c.stroke();
  c.lineCap = 'butt';
}
/* Jos (26 Nov): one of your own blocks. While you play, it draws itself (its costume, animations, effects);
   in the creator it shows the costume it starts as. A block you took out of the game shows a grey "?". */
function drawMine(c, type, x, y, s, d) {
  if (d && d.mine) { d.mine.draw(c, x, y, s); return; }
  const m = LDLC_MY.byType[type];
  if (!m) { c.fillStyle = '#555'; c.fillRect(x + s * .1, y + s * .1, s * .8, s * .8); c.fillStyle = '#fff'; c.font = '900 ' + Math.round(s * .5) + 'px Nunito'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', x + s / 2, y + s / 2); c.textAlign = 'start'; c.textBaseline = 'alphabetic'; return; }
  LDLC_MY.drawCostume(c, m, m.costume || 0, x, y, s);
}
/* Jos (26 Nov): the Shake block. Green like the Follow block, with a black line like a heartbeat:
   flat in the middle, down to the bottom, up to the top, down to the middle, and flat again. */
function drawShake(c, x, y, s) {
  c.fillStyle = COL.green;
  roundRect(c, x + s * .08, y + s * .08, s * .84, s * .84, s * .12); c.fill();
  c.strokeStyle = '#000'; c.lineWidth = Math.max(1, s * .07); c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x + s * .18, y + s * .5); c.lineTo(x + s * .36, y + s * .5);   // flat
  c.lineTo(x + s * .45, y + s * .76);                                     // down to the bottom
  c.lineTo(x + s * .56, y + s * .24);                                     // up to the top
  c.lineTo(x + s * .65, y + s * .5);                                      // down to the middle
  c.lineTo(x + s * .82, y + s * .5);                                      // flat
  c.stroke();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
/* Jos (26 Nov): the Glitch block. Black and white squares, with red coming off the lower right corner
   and blue coming off the upper left corner. */
function drawGlitchBlock(c, x, y, s) {
  const a = x + s * .14, b = y + s * .14, w = s * .72, k = s * .07;
  c.fillStyle = '#ff2a3d'; c.fillRect(a + k, b + k, w, w);                // red, out of the lower right
  c.fillStyle = '#2a7bff'; c.fillRect(a - k, b - k, w, w);                // blue, out of the upper left
  const n = 4, q = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    c.fillStyle = (i + j) % 2 ? '#000' : '#fff';
    c.fillRect(a + i * q, b + j * q, q + .5, q + .5);
  }
}
function drawRepeater(c, x, y, s) {
  /* Jos (8 Nov): the repeating trigger: the trigger's "!" with arrows curling round it. Drawn, not an emoji. Only in the creator. */
  c.fillStyle = COL.green;
  roundRect(c, x + s * .08, y + s * .08, s * .84, s * .84, s * .12); c.fill();
  c.fillStyle = '#000'; c.strokeStyle = '#000'; c.lineWidth = s * .075; c.lineCap = 'round';
  const cx = x + s / 2, cy = y + s / 2, r = s * .33;
  const head = a => {                              // an arrowhead at angle a, pointing round clockwise
    const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r, tx = -Math.sin(a), ty = Math.cos(a), nx = Math.cos(a), ny = Math.sin(a), k = s * .1;
    c.beginPath();
    c.moveTo(px + tx * k, py + ty * k);
    c.lineTo(px - tx * k * .3 + nx * k, py - ty * k * .3 + ny * k);
    c.lineTo(px - tx * k * .3 - nx * k, py - ty * k * .3 - ny * k);
    c.closePath(); c.fill();
  };
  [[-Math.PI * .88, -Math.PI * .12], [Math.PI * .12, Math.PI * .88]].forEach(([a0, a1]) => {   // one over the top, one under the bottom
    c.beginPath(); c.arc(cx, cy, r, a0, a1 - .12); c.stroke(); head(a1 - .08);
  });
  c.beginPath();                                   // the small "!" in the middle
  c.moveTo(cx - s * .045, cy - s * .2); c.lineTo(cx + s * .045, cy - s * .2); c.lineTo(cx + s * .03, cy + s * .06); c.lineTo(cx - s * .03, cy + s * .06); c.fill();
  c.fillRect(cx - s * .04, cy + s * .13, s * .08, s * .08);
}
/* Jos (9 Nov): the checkpoint, a cracked kite. Grey with a glowing green edge. When the hero touches it, a green lightning bolt
   comes down from the ceiling and strikes it, the cracks go, and it turns into the green diamond from The Sims (flat, 2D:
   black edge, white band, a light green top and a bright green bottom). age = null (not touched yet) or the seconds since it was struck. */
function drawCheckpoint(c, x, y, s, time, age) {
  const on = age !== null && age >= 0;
  const k = on ? Math.min(1, Math.max(0, (age - .12) / .3)) : 0;               // 0 = grey, 1 = finished
  const shape = (cx, top, hw, mid, bot) => { c.beginPath(); c.moveTo(x + s * cx, y + s * top); c.lineTo(x + s * (cx + hw), y + s * mid);
                                              c.lineTo(x + s * cx, y + s * bot); c.lineTo(x + s * (cx - hw), y + s * mid); c.closePath(); };
  c.save();
  c.lineJoin = 'round';
  if (k < 1) {                                                                  // the broken grey kite
    c.globalAlpha = 1 - k;
    c.shadowColor = '#3dff6a'; c.shadowBlur = s * .3;
    /* Jos (12 Nov): not just cracks, the kite is split apart into 4 pieces with gaps between them. They slide back together as it turns into the diamond. */
    const gap = s * .045 * (1 - k);
    [[.5, .02, .46, .28, .28, .36],                                  // top left tip
     [.28, .36, .46, .28, .54, .46, .47, .66, .5, .98, .23, .44],    // left body
     [.5, .02, .77, .44, .54, .46, .46, .28],                        // top right
     [.54, .46, .77, .44, .5, .98, .47, .66]                         // bottom right
    ].forEach(p => {
      let mx = 0, my = 0;
      const n = p.length / 2;
      for (let q = 0; q < p.length; q += 2) { mx += p[q] / n; my += p[q + 1] / n; }
      const dx = mx - .5, dy = my - .5, d = Math.hypot(dx, dy) || 1, ox = x + dx / d * gap, oy = y + dy / d * gap;
      c.beginPath(); c.moveTo(ox + s * p[0], oy + s * p[1]);
      for (let q = 2; q < p.length; q += 2) c.lineTo(ox + s * p[q], oy + s * p[q + 1]);
      c.closePath();
      c.fillStyle = '#585860'; c.fill();
      c.strokeStyle = '#3dff6a'; c.lineWidth = s * .04; c.stroke();
    });
    c.shadowBlur = 0;
  }
  if (k > 0) {                                                                  // the green diamond
    c.globalAlpha = k;
    c.shadowColor = '#3dff6a'; c.shadowBlur = s * (.35 + .15 * Math.sin(time * 3));
    c.fillStyle = '#000'; shape(.5, .0, .3, .44, 1); c.fill();                  // black edge
    c.shadowBlur = 0;
    c.fillStyle = '#fff'; shape(.5, .05, .26, .44, .95); c.fill();              // white band
    c.fillStyle = '#000'; shape(.5, .16, .19, .44, .84); c.fill();              // thin black line
    c.fillStyle = '#8df08a'; c.beginPath();                                      // light green top half
    c.moveTo(x + s * .5, y + s * .185); c.lineTo(x + s * .685, y + s * .44); c.lineTo(x + s * .315, y + s * .44); c.closePath(); c.fill();
    c.fillStyle = '#00ff1e'; c.beginPath();                                      // bright green bottom half
    c.moveTo(x + s * .315, y + s * .44); c.lineTo(x + s * .685, y + s * .44); c.lineTo(x + s * .5, y + s * .815); c.closePath(); c.fill();
  }
  c.globalAlpha = 1;
  if (on && age < .12) { c.fillStyle = 'rgba(255,255,255,' + (.85 * (1 - age / .12)) + ')'; shape(.5, .02, .27, .44, .98); c.fill(); }   // the flash
  if (on && age < .5 && (age < .15 || Math.floor(age * 40) % 2 === 0)) {                                       // the lightning bolt, from the ceiling (the top of the level is y = 0)
    const x0 = x + s * .5, n = Math.max(4, Math.round(y / (s * .55))), y1 = y + s * .12, pts = [];
    for (let q = 0; q <= n; q++) {
      const f = q / n, jag = q === 0 || q === n ? 0 : (q % 2 ? 1 : -1) * s * (.05 + .04 * Math.abs(Math.sin(q * 7.3)));
      pts.push([x0 + jag, y1 * f]);
    }
    const bolt = () => { c.beginPath(); pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); };
    c.lineCap = 'round';
    c.strokeStyle = '#3dff6a'; c.lineWidth = s * .08; bolt(); c.stroke();
    c.strokeStyle = '#eaffee'; c.lineWidth = s * .03; bolt(); c.stroke();
  }
  c.restore();
}
function drawCameraBlock(c, x, y, s) {
  /* Jos (8 Nov): the camera position block: like the trigger, with a little camera on it. Only in the creator. */
  c.fillStyle = COL.green;
  roundRect(c, x + s * .08, y + s * .08, s * .84, s * .84, s * .12); c.fill();
  c.fillStyle = '#000';
  roundRect(c, x + s * .2, y + s * .34, s * .46, s * .34, s * .05); c.fill();          // the body
  c.beginPath(); c.moveTo(x + s * .66, y + s * .46); c.lineTo(x + s * .8, y + s * .38);     // the lens, opening out
  c.lineTo(x + s * .8, y + s * .64); c.lineTo(x + s * .66, y + s * .56); c.closePath(); c.fill();
  c.fillRect(x + s * .27, y + s * .27, s * .14, s * .09);                                  // the top bump
}
function drawControls(c, x, y, s) {
  /* Jos: like the trigger, but with left, right, up and down arrows instead of the "!" */
  c.fillStyle = COL.green;
  roundRect(c, x + s * .08, y + s * .08, s * .84, s * .84, s * .12); c.fill();
  c.fillStyle = '#000';
  const m = .5, a = .13, d = .3;            // middle, arrow size, how far out each arrow sits
  const tri = (x1, y1, x2, y2, x3, y3) => {
    c.beginPath();
    c.moveTo(x + s * x1, y + s * y1); c.lineTo(x + s * x2, y + s * y2); c.lineTo(x + s * x3, y + s * y3);
    c.fill();
  };
  tri(m, m - d, m - a, m - d + a, m + a, m - d + a);   // up
  tri(m, m + d, m - a, m + d - a, m + a, m + d - a);   // down
  tri(m - d, m, m - d + a, m - a, m - d + a, m + a);   // left
  tri(m + d, m, m + d - a, m - a, m + d - a, m + a);   // right
}
function drawButton(c, x, y, s, pressed) {
  /* Jos's button: a dome on a base. Brown, not green. It squashes down when you stand on it. */
  const top = pressed ? .8 : .58;
  c.fillStyle = COL.brownDark;
  c.fillRect(x + s * .05, y + s * .9, s * .9, s * .1);
  c.fillStyle = COL.brown;
  c.beginPath();
  c.moveTo(x + s * .14, y + s * .9);
  c.quadraticCurveTo(x + s * .18, y + s * top, x + s * .5, y + s * top);
  c.quadraticCurveTo(x + s * .82, y + s * top, x + s * .86, y + s * .9);
  c.fill();
}
function doorPath(c, x, y, s) {
  /* Jos's door: a tall doorway with rounded top corners */
  const w = s * .82, h = s * .96, dx = x + (s - w) / 2, dy = y + s - h, r = w * .22;
  c.beginPath();
  c.moveTo(dx, y + s);
  c.lineTo(dx, dy + r);
  c.arcTo(dx, dy, dx + r, dy, r);
  c.lineTo(dx + w - r, dy);
  c.arcTo(dx + w, dy, dx + w, dy + r, r);
  c.lineTo(dx + w, y + s);
  return { w, h, dx, dy };
}
function drawDoor(c, x, y, s) {
  c.fillStyle = COL.doorIn;
  c.strokeStyle = COL.gold;
  c.lineWidth = Math.max(2, s * .12);
  doorPath(c, x, y, s);
  c.fill(); c.stroke();
}
/* Jos's door: it pulls you into the middle, a shutter comes down over you,
   then the whole door sinks into the ground. t = seconds since you touched it. */
const DOOR = { shut:0.35, sink:0.5 };
/* Jos (8 Nov): a Needed hero goes in, but not all the Needed heroes are in yet. The door closes and opens again, but it is
   RED inside, not black. A second later it shakes and goes back to black. (It keeps the hero inside, waiting.) */
const DOOR_WAIT = { shut:DOOR.shut, open:.35, hold:1, shake:.4 };
const DOOR_WAIT_END = DOOR_WAIT.shut + DOOR_WAIT.open + DOOR_WAIT.hold + DOOR_WAIT.shake;
function drawDoorWaiting(c, x, y, s, t) {
  const W = DOOR_WAIT, opened = t >= W.shut + 0.0001;
  const f = t < W.shut ? t / W.shut : t < W.shut + W.open ? 1 - (t - W.shut) / W.open : 0;     // the shutter goes down, then up again
  const k = Math.max(0, Math.min(1, (t - W.shut - W.open - W.hold) / W.shake));              // 0 = steady red, 1 = back to black
  const shaking = t > W.shut + W.open + W.hold;
  c.save();
  if (shaking) c.translate(Math.sin(t * 70) * s * .045 * (1 - k * .5), 0);
  const { w, h, dx, dy } = doorPath(c, x, y, s);
  c.fillStyle = COL.doorIn; c.fill();
  if (opened) { c.globalAlpha = 1 - k; c.fillStyle = COL.tile; doorPath(c, x, y, s); c.fill(); c.globalAlpha = 1; }
  if (f > 0) {
    c.save(); doorPath(c, x, y, s); c.clip();
    c.fillStyle = COL.gold; c.strokeStyle = COL.gold;
    c.fillRect(dx, dy, w, h * f * .25 + 1);
    c.lineWidth = Math.max(1.5, s * .06);
    for (let i = 1; i < 4; i++) { const bx = dx + w * i / 4; c.beginPath(); c.moveTo(bx, dy); c.lineTo(bx, dy + h * f); c.stroke(); }
    c.restore();
  }
  c.strokeStyle = COL.gold; c.lineWidth = Math.max(2, s * .12);
  doorPath(c, x, y, s); c.stroke();
  c.restore();
}
function drawDoorClosing(c, x, y, s, t, heroDraw) {
  const down = Math.max(0, Math.min(1, (t - DOOR.shut) / DOOR.sink)) * s;
  c.save();
  c.beginPath(); c.rect(x - s, y - s, s * 3, s * 2); c.clip();   // nothing shows below the ground
  c.translate(0, down);
  c.fillStyle = COL.doorIn;
  const { w, h, dx, dy } = doorPath(c, x, y, s);
  c.fill();
  heroDraw();
  const f = Math.min(1, t / DOOR.shut);                          // the shutter coming down
  c.save();
  doorPath(c, x, y, s); c.clip();
  c.fillStyle = COL.gold; c.strokeStyle = COL.gold;
  c.fillRect(dx, dy, w, h * f * .25 + 1);
  c.lineWidth = Math.max(1.5, s * .06);
  for (let i = 1; i < 4; i++) {
    const bx = dx + w * i / 4;
    c.beginPath(); c.moveTo(bx, dy); c.lineTo(bx, dy + h * f); c.stroke();
  }
  c.restore();
  c.strokeStyle = COL.gold; c.lineWidth = Math.max(2, s * .12);
  doorPath(c, x, y, s); c.stroke();
  c.restore();
}
/* Jos: while a Needed coin is left, the door waits under the ground. k = 0 up, 1 all the way down */
function drawSunk(c, x, y, s, k, draw) {
  c.save();
  c.beginPath(); c.rect(x - s, y - s, s * 3, s * 2); c.clip();   // nothing shows below the ground
  c.translate(0, k * s * 1.1);                                    // a bit extra, so the gold edge goes too
  draw();
  c.restore();
}
const RED_HERO = '#ff1a1a';
function drawHero(c, x, y, h, face, frame, red) {   // Jos (25 Nov): red = all red except his black eye
  /* Jos's hero: a little blocky person — head, body, two legs — with tiny devil horns.
     frame 0 = legs together, frame 1 = legs wide apart (running, like Jos's video).
     x, y = top-left of his box, h = how tall he is. */
  const u = h / 23, w = 9 * u, f = face || 1;
  c.save();
  c.translate(x + w / 2, y);
  c.scale(f, 1);                              // face the way he's going
  const drop = frame ? u : 0;                 // he dips a bit mid-stride
  c.fillStyle = red ? RED_HERO : COL.tile;    // horns
  c.beginPath();
  c.moveTo(-2.5 * u, drop + u);     c.lineTo(-2 * u, drop - 1.5 * u); c.lineTo(-1 * u, drop + u);
  c.moveTo(1 * u, drop + u);        c.lineTo(2 * u, drop - 1.5 * u);  c.lineTo(2.5 * u, drop + u);
  c.fill();
  c.fillStyle = red ? RED_HERO : '#fff';
  c.fillRect(-2.5 * u, drop, 5 * u, 5 * u);   // head
  c.fillRect(-4.5 * u, drop + 5 * u, 9 * u, 13 * u);   // body
  if (frame) {                                // legs wide apart
    c.fillRect(-6.5 * u, 18 * u, 4 * u, 5 * u);
    c.fillRect(2.5 * u, 18 * u, 4 * u, 5 * u);
  } else {                                    // legs together
    c.fillRect(-4.5 * u, 18 * u, 3.5 * u, 5 * u);
    c.fillRect(1 * u, 18 * u, 3.5 * u, 5 * u);
  }
  c.fillStyle = '#12000a';                    // one eye, looking where he's going
  c.fillRect(.5 * u, drop + 1.5 * u, 1.3 * u, 1.6 * u);
  c.restore();
}
function drawPortal(c, x, y, s, time) {
  /* Jos's own drawing: black ring, white gap, smaller black ring, white middle.
     It swaps its black and white every 0.30 seconds. */
  const flip = Math.floor(time / T.portalFlip) % 2 === 1;
  const a = flip ? '#fff' : '#000', b = flip ? '#000' : '#fff';
  const rings = [[.08, .14, a], [.2, .26, b], [.3, .36, a], [.39, .44, b]];
  rings.forEach(([ix, iy, col]) => {
    c.fillStyle = col;
    c.fillRect(x + s * ix, y + s * iy, s * (1 - 2 * ix), s * (1 - 2 * iy));
  });
}
function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
/* Jos: the dash orb, from Geometry Dash. A green orb with a white arrow. Touch it and press jump:
   you shoot the way the arrow points, in a straight line, for as long as you hold jump. */
function drawDashOrb(c, x, y, s, time) {
  const m = x + s / 2, n = y + s / 2, R = s * .38;
  c.strokeStyle = 'rgba(125, 255, 106, .5)'; c.lineWidth = s * .05;      // the ring round it, breathing
  c.beginPath(); c.arc(m, n, R * (1.2 + .06 * Math.sin(time * 6)), 0, Math.PI * 2); c.stroke();
  const g = c.createRadialGradient(m - R * .3, n - R * .3, R * .1, m, n, R);
  g.addColorStop(0, '#a6ff80'); g.addColorStop(1, '#22b02e');
  c.fillStyle = g; c.beginPath(); c.arc(m, n, R, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#0d5a16'; c.lineWidth = s * .05; c.stroke();
  c.lineJoin = 'round'; c.lineCap = 'round';                             // the arrow, pointing right
  c.beginPath(); c.moveTo(m - R * .28, n - R * .48); c.lineTo(m + R * .36, n); c.lineTo(m - R * .28, n + R * .48);
  c.strokeStyle = '#0d5a16'; c.lineWidth = s * .2; c.stroke();
  c.strokeStyle = '#fff'; c.lineWidth = s * .11; c.stroke();
}

/* Jos (24 Nov): the glider portal (orange) and the hero portal (blue).
   An oval, with a circle above it. The circle has a little picture in it: a hang glider, or the hero.
   The oval has rings that go inside one another, getting smaller, and they go back and forth. */
const MODE_COL = { glider:['#ffb347', '#ff7a00', '#7a3300'], hero:['#8cc4ff', '#2f7bff', '#0d2f73'] };   // light, main, dark
function drawModePortal(c, x, y, s, time, kind) {
  const [light, main, dark] = MODE_COL[kind];
  const cx = x + s / 2, oy = y + s * .66, rx = s * .27, ry = s * .32;   // the oval
  const by = y + s * .17, br = s * .15;                                // the circle above it
  // the oval: a dark middle, then rings that go in and out
  c.fillStyle = dark; c.beginPath(); c.ellipse(cx, oy, rx, ry, 0, 0, Math.PI * 2); c.fill();
  const swing = (Math.sin(time * 2.5) + 1) / 2;                       // 0 to 1 and back: the back and forth
  for (let k = 0; k < 4; k++) {
    const f = 1 - (k + swing) / 4.4;                                   // each ring smaller than the one outside it
    c.strokeStyle = k % 2 ? light : main; c.lineWidth = Math.max(1, s * .045);
    c.beginPath(); c.ellipse(cx, oy, rx * f, ry * f, 0, 0, Math.PI * 2); c.stroke();
  }
  c.strokeStyle = main; c.lineWidth = Math.max(1, s * .06);           // the edge of the oval
  c.beginPath(); c.ellipse(cx, oy, rx, ry, 0, 0, Math.PI * 2); c.stroke();
  // the circle above, with its picture
  c.fillStyle = light; c.beginPath(); c.arc(cx, by, br, 0, Math.PI * 2); c.fill();
  c.strokeStyle = main; c.lineWidth = Math.max(1, s * .04); c.stroke();
  if (kind === 'glider') drawGliderIcon(c, cx, by, br * 1.5, dark);
  else { const h = br * 1.55; drawHero(c, cx - h * 9 / 46, by - h / 2, h, 1, 0); }
}
/* a little hang glider, seen from above: a wide triangle wing with a line down the middle */
function drawGliderIcon(c, cx, cy, w, col) {
  c.fillStyle = col;
  c.beginPath(); c.moveTo(cx, cy - w * .32); c.lineTo(cx + w * .5, cy + w * .22); c.lineTo(cx, cy + w * .1); c.lineTo(cx - w * .5, cy + w * .22); c.closePath(); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = Math.max(1, w * .06);
  c.beginPath(); c.moveTo(cx, cy - w * .26); c.lineTo(cx, cy + w * .08); c.stroke();
}
/* the real hang glider in the level, seen from the side. x, y = the middle of the bar the hero holds.
   face = which way it flies. It is about 1.7 blocks wide. */
function drawHangGlider(c, x, y, face, tilt) {
  const u = cell;
  c.save();
  c.translate(x, y); c.scale(face || 1, 1); c.rotate(tilt || 0);
  // the A frame: two lines from the wing down to the bar, and the bar
  c.strokeStyle = '#e8e8e8'; c.lineWidth = Math.max(1, u * .04); c.lineCap = 'round';
  c.beginPath(); c.moveTo(-u * .22, 0); c.lineTo(0, -u * .55); c.lineTo(u * .22, 0); c.lineTo(-u * .22, 0); c.stroke();
  // the wing: long and thin, the front a bit higher
  c.fillStyle = '#ff7a00';
  c.beginPath();
  c.moveTo(u * .9, -u * .68);
  c.quadraticCurveTo(0, -u * .82, -u * .85, -u * .5);
  c.lineTo(-u * .85, -u * .44);
  c.quadraticCurveTo(0, -u * .6, u * .9, -u * .6);
  c.closePath(); c.fill();
  c.fillStyle = '#ffe066';                                             // a yellow stripe along it
  c.beginPath();
  c.moveTo(u * .9, -u * .68); c.quadraticCurveTo(0, -u * .82, -u * .85, -u * .5);
  c.lineTo(-u * .85, -u * .53); c.quadraticCurveTo(0, -u * .86, u * .9, -u * .72);
  c.closePath(); c.fill();
  c.restore();
}

/* ---------- turning blocks ----------
   Jos: blocks that look the same whichever way round they are (tile, sawblade, coin, portal)
   don't turn. r = how many quarter turns clockwise: 0 up, 1 right, 2 down, 3 left. */
const TURNS = ['spike', 'smallspike', 'spring', 'oneway', 'button', 'dashorb', 'hill'];
const FACING = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const FACE_NAME = ['Up', 'Right', 'Down', 'Left'];
// the dash orb's arrow starts pointing right (Jos's picture), so it is one turn ahead
const facing = c => ((c.r || 0) + (c.t === 'dashorb' ? 1 : 0)) % 4;
function turn(c, x, y, s, r, draw) {
  if (!r) { draw(); return; }
  c.save();
  c.translate(x + s / 2, y + s / 2); c.rotate(r * Math.PI / 2); c.translate(-x - s / 2, -y - s / 2);
  draw();
  c.restore();
}
/* a box inside a block's square (x, y, width, height, from 0 to 1), turned with the block,
   so a turned spike gets you on its new pointy side */
function turnBox(b, r) {
  const [x, y, w, h] = b;
  if (r === 1) return [1 - y - h, x, h, w];
  if (r === 2) return [1 - x - w, 1 - y - h, w, h];
  if (r === 3) return [y, 1 - x - w, h, w];
  return b;
}
/* Jos (12 Nov): the text block. Blue = it shows text, green = it shows a number. d = { tm:'text'|'number', tt:the text, tn:the number } */
function drawTextBlock(c, x, y, s, d) {
  /* Nothing typed yet: a blue (text) or green (number) square called "Text block". Once there is a word or a number,
     the square goes away and you see only the words, at full size (Size sets how big). */
  const num = !!d && d.tm === 'number';
  const [light, dark, glow] = num ? ['#6bf58a', '#0c8a2c', '#3dff6a'] : ['#74b2ff', '#1a4fd0', '#4a90ff'];
  const raw = num ? (d.tn === null || d.tn === undefined ? '' : String(Math.round(d.tn * 1000) / 1000)) : (d && d.tt ? d.tt : '');
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (raw === '') {
    const g = c.createLinearGradient(0, y, 0, y + s);
    g.addColorStop(0, light); g.addColorStop(1, dark);
    c.fillStyle = g; roundRect(c, x + s * .04, y + s * .04, s * .92, s * .92, s * .16); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = Math.max(1, s * .04);
    roundRect(c, x + s * .04, y + s * .04, s * .92, s * .92, s * .16); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.2)'; roundRect(c, x + s * .1, y + s * .09, s * .8, s * .3, s * .12); c.fill();   // a shine across the top
    c.font = s * .27 + 'px "Fredoka One", Nunito, sans-serif';
    c.fillStyle = '#fff'; c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = s * .05;
    c.fillText('Text', x + s / 2, y + s * .42); c.fillText('block', x + s / 2, y + s * .68);
    c.shadowBlur = 0;
  } else {
    const fs = s * .5 * ((d.ts || 100) / 100), cx = x + s / 2, cy = y + s / 2;
    c.font = fs + 'px "Fredoka One", Nunito, sans-serif';
    c.shadowColor = glow; c.shadowBlur = fs * .4;                                         // a soft glow in the block's colour
    c.strokeStyle = dark; c.lineWidth = fs * .2; c.strokeText(raw, cx, cy);                // a thick outline
    c.shadowBlur = 0;
    const g = c.createLinearGradient(0, cy - fs / 2, 0, cy + fs / 2);                     // white at the top, a touch of colour at the bottom
    g.addColorStop(0, '#fff'); g.addColorStop(1, light);
    c.fillStyle = g; c.fillText(raw, cx, cy);
  }
  c.textAlign = 'start'; c.textBaseline = 'alphabetic';
}
/* Jos (12 Nov): the device: a glowing circle with little lights that flash green and red. It bobs up and down. */
function drawDeviceBlock(c, x, y, s, time, bob) {
  time = time || 0;
  const cx = x + s / 2, cy = y + s / 2 + (bob ? Math.sin(time * 3) * s * .07 : 0), r = s * .3;
  const glow = c.createRadialGradient(cx, cy, r * .3, cx, cy, r * 2.1);
  glow.addColorStop(0, 'rgba(110,255,255,' + (.5 + .15 * Math.sin(time * 5)) + ')'); glow.addColorStop(1, 'rgba(110,255,255,0)');
  c.fillStyle = glow; c.beginPath(); c.arc(cx, cy, r * 2.1, 0, 7); c.fill();
  const body = c.createRadialGradient(cx - r * .3, cy - r * .35, r * .1, cx, cy, r);
  body.addColorStop(0, '#effcff'); body.addColorStop(.55, '#7fb8c8'); body.addColorStop(1, '#2b5566');
  c.fillStyle = body; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
  c.strokeStyle = '#bff6ff'; c.lineWidth = Math.max(1, s * .04); c.stroke();
  [[-.5, .05], [0, .5], [.5, .05], [0, -.45]].forEach(([lx, ly], i) => {   // the little lights slowly fade green to red and back, taking turns (no flashing)
    const k = (Math.sin(time * 2 + i * Math.PI) + 1) / 2;                      // 0 = green, 1 = red
    const col = 'rgb(' + Math.round(61 + (255 - 61) * k) + ',' + Math.round(255 + (59 - 255) * k) + ',' + Math.round(106 + (59 - 106) * k) + ')';
    c.fillStyle = col; c.shadowColor = col; c.shadowBlur = s * .12;
    c.beginPath(); c.arc(cx + lx * r, cy + ly * r, Math.max(1.2, s * .05), 0, 7); c.fill();
  });
  c.shadowBlur = 0;
}
/* Jos (12 Nov): the devil block is just a 😈 */
function drawDevilBlock(c, x, y, s) {
  c.font = Math.round(s * .82) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#fff';
  c.fillText('😈', x + s / 2, y + s / 2 + s * .04);
  c.textAlign = 'start'; c.textBaseline = 'alphabetic';
}
function drawBlock(c, type, x, y, s, time, r, d) {
  if (isMine(type)) { drawMine(c, type, x, y, s, d); return; }   // Jos (26 Nov): one of your own blocks
  if (r && TURNS.includes(type)) { turn(c, x, y, s, r, () => drawBlock(c, type, x, y, s, time)); return; }
  if (type === 'textblock') { drawTextBlock(c, x, y, s, d); return; }
  if (type === 'devil') { drawDevilBlock(c, x, y, s); return; }
  if (type === 'device') { drawDeviceBlock(c, x, y, s, time, !!d && d.t === 'device'); return; }
  if (type === 'tile') drawTile(c, x, y, s);
  else if (type === 'spike') drawSpike(c, x, y, s);
  else if (type === 'smallspike') drawSmallSpike(c, x, y, s);
  else if (type === 'sawblade') drawSaw(c, x, y, s, time);
  else if (type === 'spring') drawSpring(c, x, y, s, 0);
  else if (type === 'coin') drawCoin(c, x, y, s, time);
  else if (type === 'neededcoin') { drawCoin(c, x, y, s, time); drawNeededRing(c, x, y, s, time); }
  else if (type === 'oneway') drawOneWay(c, x, y, s);
  else if (type === 'trigger') drawTrigger(c, x, y, s);
  else if (type === 'controls') drawControls(c, x, y, s);
  else if (type === 'camera') drawCameraBlock(c, x, y, s);
  else if (type === 'checkpoint') drawCheckpoint(c, x, y, s, time || 0, null);
  else if (type === 'repeater') drawRepeater(c, x, y, s);
  else if (type === 'follow') drawFollow(c, x, y, s);
  else if (type === 'shake') drawShake(c, x, y, s);
  else if (type === 'glitch') drawGlitchBlock(c, x, y, s);
  else if (type === 'air') drawAir(c, x, y, s, time || 0);
  else if (type === 'button') drawButton(c, x, y, s);
  else if (type === 'door') drawDoor(c, x, y, s);
  else if (type === 'portal') drawPortal(c, x, y, s, time);
  else if (type === 'startpos') drawStartPos(c, x, y, s);
  else if (type === 'dashorb') drawDashOrb(c, x, y, s, time || 0);
  else if (type === 'glideportal') drawModePortal(c, x, y, s, time || 0, 'glider');
  else if (type === 'heroportal') drawModePortal(c, x, y, s, time || 0, 'hero');
  else if (type === 'ball') drawBall(c, x, y, s);
  else if (type === 'hill') drawHill(c, x, y, s);
  else if (type === 'hero') {
    const h = s * T.heroH;
    drawHero(c, x + (s - h * 9 / 23) / 2, y + s - h, h, 1, 0);
  }
}

/* ---------- Block properties: which switches each block has ----------
   Jos: "it's not always the same properties, so make the machine look what properties it has"
   Jos: every single block has Visible. */
const SWITCHES = {
  tile:       ['deadly', 'collision', 'visible', 'disguise'],
  spike:      ['deadly', 'collision', 'visible', 'disguise'],
  smallspike: ['deadly', 'collision', 'visible', 'disguise'],
  sawblade:   ['deadly', 'collision', 'visible', 'disguise'],
  oneway:     ['deadly', 'visible', 'disguise'],
  spring:     ['deadly', 'collision', 'visible', 'disguise', 'action'],
  coin:       ['deadly', 'collision', 'visible', 'disguise', 'action', 'needed'],   // Jos: Needed for finish
  dashorb:    ['deadly', 'collision', 'visible', 'disguise', 'action'],
  glideportal:['deadly', 'collision', 'visible', 'disguise', 'action'],
  heroportal: ['deadly', 'collision', 'visible', 'disguise', 'action'],
  button:     ['deadly', 'collision', 'visible', 'disguise', 'action'],
  portal:     ['deadly', 'collision', 'visible', 'disguise', 'action'],
  door:       ['visible', 'disguise'],
  hero:       ['visible', 'needed'],           // Jos (8 Nov): Needed for finish: every needed hero must go into a door
  trigger:    ['visible', 'action'],        // Jos: the trigger only has these two
  controls:   ['visible', 'action'],
  ball:       ['deadly', 'gravity', 'crush', 'triggers', 'visible', 'disguise'],      // Jos (8 Nov)
  hill:       ['collision', 'visible', 'disguise'],
  checkpoint: ['visible', 'action'],
  textblock:  ['collision', 'visible'],
  devil:      ['visible', 'dcollide', 'attraction', 'destroy', 'triggers'],
  device:     ['visible', 'action', 'devilmax'],
  camera:     ['visible', 'action'],          // Jos: the regular Visible and Do action, then its own camera settings
  repeater:   ['visible', 'action'],            // Jos: like the trigger
  follow:     ['visible', 'action'],            // Jos (23 Nov)
  shake:      ['visible', 'action'],            // Jos (26 Nov)
  glitch:     ['visible', 'action'],            // Jos (26 Nov)
  air:        ['visible', 'action']             // Jos (25 Nov): Do action off = it doesn't turn anything into air
};
LDLC_MY.list().forEach(m => { SWITCHES['my-' + m.uid] = ['deadly', 'collision', 'visible']; });   // Jos (26 Nov)
const LABEL = { deadly:'Deadly', collision:'Collision', disguise:'Disguise as block',
                action:'Do action', visible:'Visible', needed:'Needed for finish', attraction:'Attraction', destroy:'Destroy attraction', devilmax:'Devil max',
                gravity:'Gravity', crush:'Crush deadly', triggers:'Go through portals and use triggers', dcollide:'Collision' };
/* Jos: Crush deadly needs gravity, so turning it on turns Gravity on, and turning Gravity off turns it off */
function ballHasGravity(c) {
  const p = props(c);
  if (p.gravity || p.crush) return true;
  return linksTo(c.id).some(f => (f.l.actions || []).some(a => a.do === 'props' && a.props && a.props.gravity === true));
}
function tieBall(p, k, v) {
  if (k === 'crush' && v) p.gravity = true;
  if (k === 'gravity' && !v) p.crush = false;
}
// what a block can be disguised as. Jos: a Coin for finish too (a coin with the green spiky circle)
const DISGUISES_ALL = BLOCKS.filter(b => b.id !== 'startpos').map(b => [b.id, b.name])
                        .concat([['neededcoin', 'Coin for finish']]);
const disguises = () => DISGUISES_ALL.filter(d => d[0] === 'neededcoin' || blockAllowed(d[0]));
const LINKERS = ['trigger', 'button', 'repeater'];
const BIG_BOX = ['follow', 'shake', 'glitch'];   // Jos (26 Nov): like a trigger, a click only selects them; Edit object opens their box
/* Jos (25 Nov): a one way is Up (go up through it and stay on top) or Down (drop down through it, and you can't go back up).
   Down doesn't flip it over: the dashes stay where they are, only the way you can go through changes. */    // the blocks you can connect to other blocks
const KEYS = [['ArrowLeft', '← arrow'], ['ArrowRight', '→ arrow'], ['ArrowUp', '↑ arrow'],
              ['ArrowDown', '↓ arrow'], ['Space', 'Space'], ['KeyA', 'A'], ['KeyD', 'D'],
              ['KeyW', 'W'], ['KeyS', 'S']];
/* a new Edit controls block starts with Jos's example: left = ←, right = →, up = Space or ↑ */
const BLOCK_CONTROLS = { left:['ArrowLeft'], right:['ArrowRight'], up:['Space', 'ArrowUp'], auto:0, jumpH:2, speed:100 };
const DIRS = { left:[-1, 0], right:[1, 0], up:[0, -1], down:[0, 1] };

/* every block gets its own number, so connections still work after a block is moved */
let nextId = 1;
function giveIds() {
  allBlocks().forEach(({ c }) => { if (c.id) nextId = Math.max(nextId, c.id + 1); });
  allBlocks().forEach(({ c }) => { if (!c.id) c.id = nextId++; });
}
function byId(id) {
  return allBlocks().find(f => f.c.id === id) || null;
}
function forgetLinksTo(ids) {
  allBlocks().forEach(({ c }) => { if (c.links) c.links = c.links.filter(l => !ids.has(l.id)); });
}
/* two blocks in one square: the name shows, and if you keep the mouse still it swaps to the other */
let hoverSince = 0;
let chosenIn = null;                 // Jos (25 Nov): a block picked from the rise bar: { x, y, id }, until the mouse leaves its square
function pickStep(x, y, s) {         // 0 = on top, 1 to 3 = inside, 4 = the arrow (only when more than 3 are inside)
  const held = hover && hover.x === x && hover.y === y ? (performance.now() - hoverSince) / 1000 : 0;
  const steps = Math.min(s.length, SHOWN_INSIDE + 1) + (s.length > SHOWN_INSIDE + 1 ? 1 : 0);
  return Math.floor(held / T.pickSwap) % steps;
}
function pickAt(x, y) {
  const s = stackAt(x, y);
  if (s.length < 2) return s[0] || null;
  if (chosenIn && chosenIn.x === x && chosenIn.y === y) { const b = s.find(c => c.id === chosenIn.id); if (b) return b; }
  // Jos's editor command: Trigger to block always picks the inside block, or always the outside one
  if (editorOn && tool === 'link') return s[editorPick === 'in' ? 1 : 0];
  const k = pickStep(x, y, s);
  return s[k > SHOWN_INSIDE ? 0 : k];    // Jos (25 Nov): it goes round all of them
}
function moreAt(x, y) {              // the arrow is showing on this square right now
  const s = stackAt(x, y);
  if (s.length <= SHOWN_INSIDE + 1 || (editorOn && tool === 'link')) return false;
  if (chosenIn && chosenIn.x === x && chosenIn.y === y) return false;
  return pickStep(x, y, s) > SHOWN_INSIDE;
}
function squareOnScreen(x, y) {      // where a square is on the screen
  const r = cv.getBoundingClientRect(), c = camNow(), z = c.z || 1;
  return { left:r.left + (x - c.x) * cell * z, top:r.top + (y - c.y) * cell * z, size:cell * z };
}
const atTopOfScreen = (x, y) => squareOnScreen(x, y).top < innerHeight * .3;   // Jos: at the top it drops down instead
/* Jos (25 Nov): click the arrow and the rest of the blocks inside come up in a rise bar (a drop bar at the top of the screen) */
function stackList(a) {
  const s = stackAt(a.x, a.y), q = squareOnScreen(a.x, a.y);
  const items = s.slice(SHOWN_INSIDE + 1).map((c, i) => ({ value:c.id, label:NAME[c.t] + ' (inside ' + (i + SHOWN_INSIDE + 1) + ')', block:c }));
  openDrop({ left:q.left, top:q.top, right:q.left + q.size, bottom:q.top + q.size }, items, id => {
    chosenIn = { x:a.x, y:a.y, id };
    const f = byId(id); if (!f) return;
    if (tool === 'cursor') {
      if (openId && openId !== id) closePanel();
      picked = id;
      if (!(LINKERS.includes(f.c.t) || BIG_BOX.includes(f.c.t))) openPanel(id); else if (openId === id) renderPanel();
    } else if (tool === 'link') linkClick(f.c, stackAt(a.x, a.y));
    else say('Now click it ' + NAME[f.c.t]);
  }, atTopOfScreen(a.x, a.y) ? 'down' : 'up');
}
/* Jos (12 Nov): every block on the board has a number (Block 1, Block 2, ...), shown on the board while you choose what the devil is attracted to */
let showNums = false;
function blockNumbers() { const m = new Map(); let n = 0; allBlocks().forEach(f => { m.set(f.c.id, ++n); }); return m; }
function drawBlockNumbers() {
  const nums = blockNumbers();
  allBlocks().forEach(f => {
    if (f.layer > SHOWN_INSIDE) return;                       // hidden in the rise bar
    const sp = INNER_SPOT[f.layer], r = cell * (f.layer ? .17 : .27);
    const cx = (f.x + (sp ? sp[0] + INNER_SIZE / 2 : .5)) * cell, cy = (f.y + (sp ? sp[1] + INNER_SIZE / 2 : .5)) * cell;
    ctx.fillStyle = 'rgba(18,0,10,.88)'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '800 ' + Math.round(r * 1.2) + 'px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(nums.get(f.c.id)), cx, cy + 1);
  });
  ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
}
function looksLike(c) { return props(c).disguise ? (c.as || 'tile') : c.t; }

/* ---------- the blocks bar ---------- */
const palette = document.getElementById('palette');
const icons = [];
let chosen = 'tile', tool = 'place';
let chosenTurn = 0, turnTold = false;    // which way round new blocks go down (R turns it)

function drawIcon(c, type, time, r) {
  c.clearRect(0, 0, 80, 80);
  if (type === 'hero') drawHero(c, 31, 12, 60, 1, Math.floor(time / .25) % 2);   // running on the spot
  else drawBlock(c, type, 8, 8, 64, time, r);
}

BLOCKS.forEach(b => {
  const btn = document.createElement('button');
  btn.className = 'block';
  btn.dataset.id = b.id;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 80;
  btn.appendChild(cv);
  btn.appendChild(document.createTextNode(b.name));
  btn.addEventListener('click', () => {
    if (chosen !== b.id) chosenTurn = 0;
    chosen = b.id; setTool('place');
    if (TURNS.includes(b.id) && !turnTold) { say('Press R to turn it ↻'); turnTold = true; }
    if (b.id === 'startpos') say('Click where the hero starts when you TEST');
  });
  palette.appendChild(btn);
  icons.push({ id:b.id, cv });
});
function drawIcons(time) {
  icons.forEach(({ id, cv }) => drawIcon(cv.getContext('2d'), id, time, id === chosen ? chosenTurn : 0));
}

document.querySelectorAll('.tool[data-tool]').forEach(btn => {
  btn.addEventListener('click', () => setTool(btn.dataset.tool));
});
/* ---------- Jos (23 Nov): the bar along the bottom ----------
   Always there while you build: COL, Deselect, Copy, Paste, Copy and paste, Group ID (squares, no emoji, Jos 23 Nov).
   They are greyed out until a block is selected (Paste only needs something copied). */
const barEl = document.getElementById('editBar');
let barKey = '', pasteMode = false, groupBoxOpen = false, groupN = 0, barPop = null;
let picked = null;                 // Jos (23 Nov): the block the Cursor selected (Edit object opens its properties)
const pasted = new Set();          // Jos (23 Nov): blocks just made by Copy and paste: highlighted blue until you deselect them
function barIds() {
  if (tool === 'select') return new Set(sel);
  if (tool === 'cursor') return openIds ? new Set(openIds) : picked ? groupOf(picked) : openId ? new Set([openId]) : new Set();
  return new Set();
}
function closeBarPop() { if (barPop) { barPop.remove(); barPop = null; } groupBoxOpen = false; }
function endPaste() { if (pasteMode) { pasteMode = false; hideBanner(); if (tool === 'select') selectionBanner(); } }
function updateBar() {
  updateGroupBtn();
  const show = !play;                          // Jos (23 Nov): the bar stays there the whole time
  const ids = barIds();
  const key = show + '|' + tool + '|' + [...ids].join() + '|' + !!blockClip;
  if (key === barKey) return;
  const idsChanged = barKey.split('|')[2] !== [...ids].join();
  barKey = key;
  barEl.hidden = !show;
  if (!show || idsChanged) closeBarPop();
  if (idsChanged && pasted.size && ![...ids].every(id => pasted.has(id))) pasted.clear();   // deselected: not blue any more
  barEl.querySelectorAll('button').forEach(b => { b.disabled = b.dataset.bar === 'paste' ? !blockClip : !ids.size; });
}
function copyIds(ids) {
  const list = allBlocks().filter(f => ids.has(f.c.id));
  if (!list.length) return false;
  if (list.length === 1) copyBlock(list[0].c);
  else copyMany(ids, { x:Math.min(...list.map(f => f.x)), y:Math.min(...list.map(f => f.y)) });
  return true;
}
/* Jos (23 Nov): Edit object. A trigger (or a button or repeating trigger) shows all its properties in a big box.
   Any other block shows them on the side, like before. */
function editObject() {
  const ids = barIds(); if (!ids.size) return;
  if (oneGroup(ids)) { openGroup(ids); return; }          // Jos (25 Nov): every block in the group, one under another
  if (ids.size === 1) openPanel([...ids][0]); else openSelection(ids);
  const cells = panelCells();
  if (cells.length && cells.every(c => LINKERS.includes(c.t) || BIG_BOX.includes(c.t))) panel.classList.add('big');
  else panel.classList.remove('big');
}
/* Jos (23 Nov): Copy and paste copies the block and pastes it straight away, in the nearest empty space next to it.
   The new block is selected and highlighted blue until you deselect it. */
function copyAndPaste(ids) {
  const list = allBlocks().filter(f => ids.has(f.c.id));
  if (!list.length) return;
  const x0 = Math.min(...list.map(f => f.x)), y0 = Math.min(...list.map(f => f.y));
  const w = Math.max(...list.map(f => f.x)) - x0 + 1, h = Math.max(...list.map(f => f.y)) - y0 + 1;
  const fits = (ox, oy) => list.every(f => { const x = f.x + ox, y = f.y + oy; return x >= 0 && y >= 0 && x < T.cols && y < T.rows && !stackAt(x, y).length; });
  const tries = [[w, 0], [0, h], [-w, 0], [0, -h]];
  for (let r = 1; r < Math.max(T.cols, T.rows); r++)
    for (let oy = -r; oy <= r; oy++) for (let ox = -r; ox <= r; ox++) if (Math.max(Math.abs(ox), Math.abs(oy)) === r) tries.push([ox, oy]);
  const spot = tries.find(([ox, oy]) => fits(ox, oy));
  if (!spot) { say('There is no room to paste it 😈'); return; }
  const before = new Set(allBlocks().map(f => f.c.id));
  copyIds(ids);
  const at = { x:x0 + spot[0], y:y0 + spot[1] };
  if (blockClip.many) pasteMany(at); else pasteAt(at);
  const made = allBlocks().filter(f => !before.has(f.c.id)).map(f => f.c.id);
  if (!made.length) return;
  closePanel(); pasted.clear(); made.forEach(id => pasted.add(id));
  if (tool === 'select') { sel.clear(); made.forEach(id => sel.add(id)); selectionBanner(); }
  else if (tool === 'cursor') picked = made[0];
  barKey = '';
}
function startPaste() {
  if (!blockClip) return;
  closeBarPop(); pasteMode = true;
  banner('Click an empty square to paste', [['Cancel', endPaste]]);
}
function popAbove(btn, kids) {
  closeBarPop();
  barPop = el('div', { className:'bar-pop' }, kids);
  document.body.append(barPop);
  const r = btn.getBoundingClientRect();
  barPop.style.left = Math.max(8, Math.min(innerWidth - barPop.offsetWidth - 8, r.left + r.width / 2 - barPop.offsetWidth / 2)) + 'px';
  barPop.style.top = (r.top - barPop.offsetHeight - 10) + 'px';
}
/* Jos (23 Nov): COL is a big box (not the whole screen). A colour wheel with a dot you drag, a slider up and down for
   brightness, Basic colours on the side, and HSV at the bottom: Hue, Saturation and Brightness as numbers, with sliders. */
let colView = 'wheel', colSaveT = null;
function colourPop() {
  const ids = barIds();
  const mine = () => allBlocks().filter(f => ids.has(f.c.id)).map(f => f.c);
  const first = mine().map(c => hsvOf(c.col)).find(Boolean);
  const cur = first ? Object.assign({}, first) : { h:1, s:1, v:1 };
  const apply = () => {
    mine().forEach(c => { c.col = { h:Math.round(cur.h * 1000) / 1000, s:Math.round(cur.s * 1000) / 1000, v:Math.round(cur.v * 1000) / 1000 }; });
    clearTimeout(colSaveT); colSaveT = setTimeout(save, 250);
    show();
  };
  const W = 220, R = W / 2;
  const wheel = el('canvas', { width:W, height:W, className:'col-wheel' }), wctx = wheel.getContext('2d');
  const paintWheel = () => {
    const img = wctx.createImageData(W, W);
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const dx = x - R + .5, dy = y - R + .5, d = Math.hypot(dx, dy), k = (y * W + x) * 4;
      if (d > R) continue;
      const [r, g, b] = hsvToRgb((Math.atan2(-dy, dx) / (2 * Math.PI) + 1) % 1, d / R, cur.v);
      img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = d > R - 1 ? 120 : 255;
    }
    wctx.putImageData(img, 0, 0);
    const a = cur.h * 2 * Math.PI, px = R + Math.cos(a) * cur.s * R, py = R - Math.sin(a) * cur.s * R;   // the little dot
    wctx.lineWidth = 3; wctx.strokeStyle = '#000'; wctx.beginPath(); wctx.arc(px, py, 8, 0, 7); wctx.stroke();
    wctx.lineWidth = 2; wctx.strokeStyle = '#fff'; wctx.beginPath(); wctx.arc(px, py, 8, 0, 7); wctx.stroke();
  };
  let dragging = false;
  const fromMouse = e => {
    const r = wheel.getBoundingClientRect(), dx = (e.clientX - r.left) * W / r.width - R, dy = (e.clientY - r.top) * W / r.height - R;
    cur.h = (Math.atan2(-dy, dx) / (2 * Math.PI) + 1) % 1; cur.s = Math.min(1, Math.hypot(dx, dy) / R); apply();
  };
  wheel.addEventListener('pointerdown', e => { dragging = true; wheel.setPointerCapture(e.pointerId); fromMouse(e); });
  wheel.addEventListener('pointermove', e => { if (dragging) fromMouse(e); });
  wheel.addEventListener('pointerup', () => { dragging = false; });
  const slider = (key, vertical) => {
    const r = el('input', { type:'range', min:0, max:1, step:.01, value:cur[key], className:vertical ? 'col-vslide' : 'col-hslide' });
    r.addEventListener('input', () => { cur[key] = parseFloat(r.value); apply(); });
    return r;
  };
  const preview = el('div', { className:'col-preview' });
  const area = el('div', { className:'col-area' });
  const viewBtn = el('button', { className:'col-btn' });
  const show = () => {
    const [r, g, b] = hsvToRgb(cur.h % 1, cur.s, cur.v);
    preview.style.background = 'rgb(' + r + ',' + g + ',' + b + ')';
    viewBtn.textContent = colView === 'wheel' ? 'HSV' : 'Wheel';
    if (colView === 'wheel') { if (!area.contains(wheel)) build(); paintWheel(); }
    else area.querySelectorAll('.hsv-num').forEach(n => { n.textContent = cur[n.dataset.k].toFixed(2); });
  };
  const build = () => {
    area.innerHTML = '';
    if (colView === 'wheel') area.append(el('div', { className:'col-wheelrow' }, [wheel, slider('v', true)]));
    else area.append(el('div', { className:'hsv-rows' }, [['h', 'Hue'], ['s', 'Saturation'], ['v', 'Brightness']].map(([k, name]) =>
      el('div', { className:'hsv-row' }, [el('span', { className:'hsv-name', textContent:name }),
                                          (n => { n.dataset.k = k; return n; })(el('span', { className:'hsv-num', textContent:cur[k].toFixed(2) })), slider(k, false)]))));
  };
  viewBtn.onclick = () => { colView = colView === 'wheel' ? 'hsv' : 'wheel'; build(); show(); };
  const basics = el('div', { className:'col-basics' }, [el('div', { className:'col-sub', textContent:'Basic colours' })].concat(
    BASIC.map(([name, c]) => { const [r, g, b] = hsvToRgb(c.h, c.s, c.v);
      return el('button', { className:'col-basic', onclick:() => { Object.assign(cur, c); build(); apply(); } },
                [el('span', { className:'col-dot', style:'background:rgb(' + r + ',' + g + ',' + b + ')' }), el('span', { textContent:name })]); })));
  const card = el('div', { className:'col-card' }, [
    el('button', { className:'grp-close', textContent:'✕', title:'Close', onclick:closeBarPop }),
    el('div', { className:'bar-title', textContent:'COL' }),
    el('div', { className:'col-main' }, [area, basics]),
    el('div', { className:'col-bottom' }, [viewBtn, preview,
      el('button', { className:'col-btn col-none', textContent:'No colour', onclick:() => { mine().forEach(c => { delete c.col; }); save(); say('Back to its own colour'); } })])
  ]);
  closeBarPop();
  barPop = el('div', { className:'col-full' }, [card]);
  barPop.addEventListener('pointerdown', e => { if (e.target === barPop) closeBarPop(); });   // click outside the box to close it
  document.body.append(barPop); barPop.dataset.for = 'col';
  build(); show();
}
/* Jos (25 Nov): Up by one. Drag over the selected blocks (as many drags as you like, in different places).
   Press Done and the first one you dragged over gets group ID 1, the next 2, then 3… */
let groupOrder = null;              // { ids: the blocks you can drag over, order: the ones dragged over, in order, dragging, ask, done }
function startGroupOrder(ids) {
  closeBarPop();
  groupOrder = { ids, order:[], dragging:false, ask:'Drag over the blocks in order: 1, 2, 3…', done:numberInOrder };
  groupOrderBanner();
}
function groupOrderBanner() {
  const n = groupOrder.order.length;
  banner(n ? n + ' in order · drag more, or press Done' : groupOrder.ask,
         [['✅ Done', finishGroupOrder], ['✕ Cancel', endGroupOrder]]);
}
function groupOrderAdd(a) {
  if (!a) return;
  const f = stackAt(a.x, a.y).find(c => groupOrder.ids.has(c.id));
  if (!f || groupOrder.order.includes(f.id)) return;
  groupOrder.order.push(f.id); groupOrderBanner();
}
function finishGroupOrder() {
  const o = groupOrder; if (!o) return;
  if (!o.order.length) { say('You did not drag over any blocks 😈'); return; }
  endGroupOrder();
  o.done(o.order);
}
function numberInOrder(order) {
  order.forEach((id, i) => { const f = byId(id); if (f) f.c.g = [...new Set((f.c.g || []).concat([i + 1]))].sort((a, b) => a - b); });
  save(); say('Group IDs 1 to ' + order.length + ' added');
}
/* Jos (25 Nov): Up by one under Target ID and under Follow ID in the Follow block.
   First drag over blocks with group IDs (they are purple), in order, and press Done. Then drag over the Follow blocks you
   selected, in order, and press Done. The first Follow block gets the first block's group ID, the next gets the next one… */
function startFollowOrder(key, follows) {
  const withIds = new Set(allBlocks().filter(f => f.c.g && f.c.g.length).map(f => f.c.id));
  if (!withIds.size) { say('No blocks have a group ID yet 😈'); return; }
  const label = key === 'ftid' ? 'Target ID' : 'Follow ID';
  closePanel();
  const give = (blocks, order) => {
    const n = Math.min(blocks.length, order.length);
    for (let i = 0; i < n; i++) {
      const b = byId(blocks[i]), f = byId(order[i]);
      if (b && f) f.c[key] = b.c.g[0];                    // a block with lots of group IDs gives its first one
    }
    save();
    say(n + ' Follow block' + (n === 1 ? '' : 's') + ' got a ' + label +
        (blocks.length !== order.length ? ' (you chose ' + blocks.length + ' blocks and ' + order.length + ' Follow blocks)' : ''));
  };
  groupOrder = { ids:withIds, order:[], dragging:false, ask:'What blocks do you want, in order? Drag over them', done:blocks => {
    if (follows.length === 1) { give(blocks, follows); return; }
    groupOrder = { ids:new Set(follows), order:[], dragging:false, ask:'What order do you want the Follow blocks in? Drag over them',
                   done:order => give(blocks, order) };
    groupOrderBanner();
  } };
  groupOrderBanner();
}
function endGroupOrder() { groupOrder = null; hideBanner(); if (tool === 'select' && sel.size) selectionBanner(); }
function groupPop(btn) {
  const ids = barIds();
  const draw = () => {
    const mine = allBlocks().filter(f => ids.has(f.c.id));        // Jos (25 Nov): the Hero can have a group ID too
    const have = [...new Set(mine.flatMap(f => f.c.g || []))].sort((a, b) => a - b);
    const kids = [el('div', { className:'bar-title', textContent:'Add group ID' }),
      el('div', { className:'grp-row' }, [
        stepper(groupN, v => { groupN = v; draw(); }),
        el('button', { className:'grp-add', textContent:'Add', onclick:() => {
          if (!mine.length) return;
          mine.forEach(f => { f.c.g = [...new Set((f.c.g || []).concat([groupN]))].sort((a, b) => a - b); }); save(); draw();
        } }),
        el('button', { className:'grp-add', textContent:'Up by one', title:'Drag over the blocks in order: 1, 2, 3…', onclick:() => {
          if (!mine.length) return;
          startGroupOrder(new Set(mine.map(f => f.c.id)));
        } })]),
      el('div', { className:'grp-box' }, have.length ? have.map(n => el('button', { className:'grp-chip', textContent:String(n), title:'Take group ID ' + n + ' away',
        onclick:() => { mine.forEach(f => { f.c.g = (f.c.g || []).filter(x => x !== n); if (!f.c.g.length) delete f.c.g; }); save(); draw(); } }))
        : [el('span', { className:'grp-empty', textContent:'No group IDs yet' })])];
    // Jos (23 Nov): the Group ID box fills the whole screen, and the box at the bottom is really big
    closeBarPop();
    kids.unshift(el('button', { className:'grp-close', textContent:'✕', title:'Close', onclick:closeBarPop }));
    barPop = el('div', { className:'grp-full' }, [el('div', { className:'grp-card' }, kids)]);
    document.body.append(barPop); groupBoxOpen = true; barPop.dataset.for = 'group';
  };
  draw();
}
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (barPop) closeBarPop(); else if (panel.classList.contains('big')) closePanel(); });
barEl.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  const ids = barIds(), what = b.dataset.bar;
  if (what !== 'col' && what !== 'group') closeBarPop();
  if (what === 'deselect') pasted.clear();
  if (what === 'col') colourPop();
  if (what === 'edit') editObject();
  if (what === 'group') { if (barPop && barPop.dataset.for === 'group') { closeBarPop(); return; } groupPop(b); barPop.dataset.for = 'group'; }
  if (what === 'deselect') { sel.clear(); closePanel(); picked = null; if (tool === 'select') selectionBanner(); }
  if (what === 'copy') copyIds(ids);
  if (what === 'paste') startPaste();
  if (what === 'copypaste') copyAndPaste(ids);
});
function setTool(t) {
  tool = t; groupOrder = null;
  closeBarPop(); pasteMode = false; picked = null; pasted.clear();
  sel.clear(); boxDrag = moveDrag = null;
  linkFrom = []; linking = false;
  hideBanner();
  if (t !== 'cursor' || openIds) closePanel();
  if (t === 'select') banner('Click and drag to make a box round the blocks you want');
  if (t === 'link') linkBanner();
  shapeId = null; shapeDrag = null; shapePick = null;
  if (t === 'shape') shapeBanner();
  cv.style.cursor = t === 'select' || t === 'shape' ? 'crosshair' : t === 'cursor' || t === 'link' ? 'pointer' : 'default';
  refreshButtons();
}
function applyDifficulty() {                  // the palette shows only what this level's difficulty has
  document.querySelectorAll('.block[data-id]').forEach(b => {
    if (b.dataset.id !== 'startpos') b.style.display = blockAllowed(b.dataset.id) ? '' : 'none';
  });
  if (!blockAllowed(chosen)) { chosen = 'tile'; tool = tool === 'place' ? 'place' : tool; }
  refreshButtons();
}
function refreshButtons() {
  document.querySelectorAll('.block').forEach(b =>
    b.classList.toggle('on', tool === 'place' && b.dataset.id === chosen));
  document.querySelectorAll('.tool[data-tool]').forEach(b =>
    b.classList.toggle('on', tool === b.dataset.tool));
}

document.getElementById('clearBtn').addEventListener('click', () => {
  if (!confirm('Clear the whole level?')) return;
  grid = emptyGrid(); save(); closePanel(); sel.clear();
  edges = Object.assign({}, EDGE_START); saveEdges();
  startPos = null; saveStart();
});

/* ---------- the level canvas ---------- */
const cv = document.getElementById('level');
const ctx = cv.getContext('2d');
const wrap = document.getElementById('stageWrap');
let cell = 30, hover = null, painting = false;

/* The camera (Jos, 8 Nov). A block is always the same size on the screen (the size that fits 32 by 18 blocks).
   A level that is smaller than that is blown up to fit, and one that is bigger scrolls. edCam is where the
   creator's view is, in blocks; when you play, the camera follows the hero (play.cam). */
let edCam = { x:0, y:0 };
let viewW = 32, viewH = 18, viewPx = { w:0, h:0 };       // how much of the level fits on the screen, in blocks and in pixels
const camNow = () => (play && play.cam) || edCam;
function clampCam(c) {
  const z = c.z || 1;                                   // z < 1: zoomed out, so more of the level is on the screen
  c.x = Math.max(0, Math.min(c.x, Math.max(0, T.cols - viewW / z)));
  c.y = Math.max(0, Math.min(c.y, Math.max(0, T.rows - viewH / z)));
}
/* Jos (8 Nov): zoom. 1 is the normal size; smaller shows more of a big level. Only in the creator: when you play it is normal. */
let zoom = 1;
let zoomInfo = { base:13, whole:13 };          // the normal block size, and the block size that shows the whole level
function fit() {
  const r = wrap.getBoundingClientRect();
  const testing = document.body.classList.contains('testing');
  const padX = testing ? 0 : 104, padY = testing ? 0 : 262;   // room round the level for the ✏️ edge buttons (and Jos's bar along the bottom, 23 Nov)
  const availW = Math.max(40, r.width - padX), availH = Math.max(40, r.height - padY);
  const oneScreen = Math.floor(Math.min(availW / SIZE.oneScreen[0], availH / SIZE.oneScreen[1]));
  const whole = Math.floor(Math.min(availW / T.cols, availH / T.rows));
  const base = Math.max(10, oneScreen, whole);
  zoomInfo = { base, whole };
  cell = Math.max(3, Math.floor(base * (testing ? 1 : zoom)));
  const cw = Math.min(cell * T.cols, Math.floor(availW)), ch = Math.min(cell * T.rows, Math.floor(availH));
  viewW = cw / cell; viewH = ch / cell; viewPx = { w:cw, h:ch };
  const dpr = window.devicePixelRatio || 1;
  cv.style.width = cw + 'px';
  cv.style.height = ch + 'px';
  cv.width = cw * dpr;
  cv.height = ch * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  clampCam(edCam);
  if (play && play.cam) { clampCam(play.cam); play.cam.snap = 3; }
  placeBanner();
}
window.addEventListener('resize', fit);

function setZoom(z) {                            // keeps the middle of the screen where it is
  const cx = edCam.x + viewW / 2, cy = edCam.y + viewH / 2;
  zoom = z; fit();
  edCam.x = cx - viewW / 2; edCam.y = cy - viewH / 2; clampCam(edCam);
}
let zoomBoxEl = null;
function closeZoom() { if (zoomBoxEl) { zoomBoxEl.remove(); zoomBoxEl = null; } }
function openZoom() {
  closeZoom();
  const fitZ = Math.min(1, zoomInfo.whole / zoomInfo.base);               // the zoom that shows the whole level
  const min = Math.max(.05, Math.min(.5, fitZ));
  const slider = el('input', { type:'range', min, max:2, step:.01, value:zoom });
  const pct = el('span', { className:'zm-pct', textContent:Math.round(zoom * 100) + '%' });
  const set = z => { setZoom(z); slider.value = z; pct.textContent = Math.round(z * 100) + '%'; };
  slider.addEventListener('input', () => set(+slider.value));
  const box = zoomBoxEl = el('div', { id:'zoomBox' }, [
    el('div', { className:'zm-title', textContent:'Zoom' }),
    el('div', { className:'zm-row' }, [el('span', { textContent:'out' }), slider, el('span', { textContent:'in' })]),
    pct,
    el('div', { className:'zm-buttons' }, [
      el('button', { className:'zm-fit', textContent:'Zoom to fit', onclick:() => set(fitZ) }),
      el('button', { className:'zm-100', textContent:'100%', onclick:() => set(1) })])]);
  document.body.append(box);
  const b = document.getElementById('zoomBtn').getBoundingClientRect();
  box.style.left = Math.max(8, Math.min(innerWidth - 260, b.left)) + 'px'; box.style.top = (b.bottom + 6) + 'px';
}
document.getElementById('zoomBtn')?.addEventListener('click', e => {
  e.stopPropagation(); e.currentTarget.blur();
  if (play || chomp) return;
  if (zoomBoxEl) closeZoom(); else openZoom();
});
document.addEventListener('pointerdown', e => { if (zoomBoxEl && !zoomBoxEl.contains(e.target) && e.target.id !== 'zoomBtn') closeZoom(); });
function pointAt(e) {
  const r = cv.getBoundingClientRect(), c = camNow();
  return { x:(e.clientX - r.left) / cell + c.x, y:(e.clientY - r.top) / cell + c.y };
}
function cellAt(e) {
  const p = pointAt(e), x = Math.floor(p.x), y = Math.floor(p.y);
  return (x >= 0 && y >= 0 && x < T.cols && y < T.rows) ? { x, y } : null;
}
let stroke = new Set();   // squares already done in this click-and-drag
function paint(a, click) {
  if (!a || play || chomp) return;
  const here = stackAt(a.x, a.y);
  const k = a.x + ',' + a.y;
  if (stroke.has(k)) return;                     // one square once each time you click or drag
  stroke.add(k);
  const startHere = editorOn && startPos && startPos.x === a.x && startPos.y === a.y;
  if (tool === 'erase') {                        // the eraser clears the whole square
    if (startHere) { startPos = null; saveStart(); return; }   // the Start pos goes first
    if (here.length) { grid[a.y][a.x] = null; forgetLinksTo(new Set(here.map(b => b.id))); save(); }
    return;
  }
  if (tool !== 'place') return;
  if (chosen === 'startpos') {                   // only one: the old one goes, the new one appears
    startPos = { x:a.x, y:a.y }; saveStart(); return;
  }
  const same = here.find(b => b.t === chosen);
  // Jos: a click puts a block inside the same block (a tile inside a tile).
  // Dragging over the same block leaves it be, like before.
  if (same && (!click || onlyOne(chosen))) {   // just turn it to match
    const r = TURNS.includes(chosen) ? chosenTurn : 0;
    if ((same.r || 0) !== r) { same.r = r; save(); }
    return;
  }
  if (here.length >= STACK_MAX) { say('That square already has ' + STACK_MAX + ' blocks in it 😈'); return; }
  if (onlyOne(chosen)) {
    const was = find(chosen);
    if (was) takeOut(was.x, was.y, was.c.id);
  }
  const b = { t:chosen, id:nextId++ };
  if (TURNS.includes(chosen) && chosenTurn) b.r = chosenTurn;
  putIn(a.x, a.y, b);                            // Jos: on an empty square, or inside the block there
  save();
}
/* R turns whatever you're working with: the block you're about to put down,
   the blocks you've selected, or the block whose properties are open */
function turnKey() {
  if (tool === 'place') {
    if (!TURNS.includes(chosen)) { say(NAME[chosen] + " doesn't turn"); return; }
    chosenTurn = (chosenTurn + 1) % 4;
    return;
  }
  const ids = tool === 'select' ? [...sel] : tool === 'cursor' && (picked || openId) ? [picked || openId] : [];
  let turned = 0;
  ids.forEach(id => {
    const f = byId(id);
    if (f && TURNS.includes(f.c.t)) { f.c.r = ((f.c.r || 0) + 1) % 4; turned++; }
  });
  if (turned) { save(); if (openId || openIds) renderPanel(); }
}

/* Jos (8 Nov): hold Space and drag to move around a big level, whatever you are holding (you won't put a block down).
   With the Cursor, dragging on empty space moves around too. The mouse wheel does as well. */
let panning = null;
function panBy(dx, dy) { edCam.x += dx; edCam.y += dy; clampCam(edCam); }
cv.addEventListener('wheel', e => {
  if (play || chomp) return;
  e.preventDefault();
  panBy((e.deltaX || (e.shiftKey ? e.deltaY : 0)) / cell, (e.shiftKey ? 0 : e.deltaY) / cell);
}, { passive:false });
cv.addEventListener('pointerdown', e => {
  if (play || chomp) return;
  if (e.button === 2) return;                   // Jos (12 Nov): a right click opens the Copy / Paste menu, it doesn't select or drag
  const a = cellAt(e), c = a && pickAt(a.x, a.y);
  if (groupOrder) { groupOrder.dragging = true; groupOrderAdd(a); return; }   // Jos (25 Nov): Up by one
  if (a && (tool === 'cursor' || tool === 'link' || tool === 'shape') && moreAt(a.x, a.y)) { stackList(a); return; }
  if (pasteMode) {                              // Jos (23 Nov): Paste from the bar: the next click pastes
    if (!a || stackAt(a.x, a.y).length) { say('Click an EMPTY square to paste 😈'); return; }
    pasteMode = false; hideBanner(); pasteAt(a); return;
  }
  cv.setPointerCapture(e.pointerId);
  if (camPick && !keys.Space) {                 // choosing where the camera goes
    if (a) { camPick.ids.forEach(id => { const f = byId(id); if (f) f.c.cam = { x:a.x, y:a.y }; }); save(); endCamPick(); }
    return;
  }
  if (keys.Space || (tool === 'cursor' && !c)) {
    panning = { x:e.clientX, y:e.clientY, cx:edCam.x, cy:edCam.y, moved:false, closeIfClick:!keys.Space };
    return;
  }
  if (tool === 'place' || tool === 'erase') { painting = true; stroke = new Set(); paint(a, true); return; }
  if (tool === 'shape') { shapeDown(e, a, c); return; }
  if (tool === 'cursor') {
    // Jos: the cursor shows a block's properties, and can drag that one block somewhere else.
    // The properties open when you let go: opening them makes the level smaller, which would
    // move the blocks out from under the mouse in the middle of a drag.
    if (c) moveDrag = { from:a, off:{ x:0, y:0 }, ids:groupOf(c.id), open:c.id };     // Jos (25 Nov): drag one of a group and they all move
    else { closePanel(); picked = null; }
    return;
  }
  if (tool === 'link') {
    if (linking) { const p = pointAt(e); boxDrag = { x0:p.x, y0:p.y, x1:p.x, y1:p.y, block:c, stack:a && stackAt(a.x, a.y), link:true }; return; }   // Jos (9 Nov): drag a box round blocks to connect them all
    linkClick(c, a && stackAt(a.x, a.y)); return;
  }
  if (tool === 'select') {
    // Jos: click one of the selected blocks (without dragging) to change all their properties
    if (c && stackAt(a.x, a.y).some(b => sel.has(b.id))) moveDrag = { from:a, off:{ x:0, y:0 }, ids:sel, click:true };
    // Jos: another box, or a click on another block, adds to what's already selected
    else { closePanel(); const p = pointAt(e); boxDrag = { x0:p.x, y0:p.y, x1:p.x, y1:p.y, block:c }; }
  }
});
cv.addEventListener('pointermove', e => {
  if (panning) {
    if (Math.abs(e.clientX - panning.x) + Math.abs(e.clientY - panning.y) > 4) panning.moved = true;
    edCam.x = panning.cx - (e.clientX - panning.x) / cell; edCam.y = panning.cy - (e.clientY - panning.y) / cell; clampCam(edCam);
  }
  const h = cellAt(e);
  if (!h || !hover || h.x !== hover.x || h.y !== hover.y) { hoverSince = performance.now(); chosenIn = null; }
  hover = h;
  if (groupOrder) { if (groupOrder.dragging) groupOrderAdd(h); return; }
  if (painting && !onlyOne(chosen)) paint(hover);
  if (boxDrag) { const p = pointAt(e); boxDrag.x1 = p.x; boxDrag.y1 = p.y; }
  if (moveDrag && hover) moveDrag.off = { x:hover.x - moveDrag.from.x, y:hover.y - moveDrag.from.y };
  if (shapeDrag !== null) shapeMove(e);
});
cv.addEventListener('pointerup', () => {
  painting = false;
  if (groupOrder) { groupOrder.dragging = false; return; }
  if (shapeDrag !== null) { shapeDrag = null; save(); }
  if (panning) { if (!panning.moved && panning.closeIfClick) { closePanel(); picked = null; } panning = null; return; }
  if (boxDrag) { finishBox(); boxDrag = null; }
  if (moveDrag) {
    const still = !moveDrag.off.x && !moveDrag.off.y;
    moveBlocks(moveDrag.ids, moveDrag.off);
    // Jos (23 Nov): a click selects the block. Jos (25 Nov): a regular block shows its properties straight away.
    // A trigger (or a button, repeating trigger or Follow block) only gets selected: use the buttons, and Edit object opens its big box.
    if (moveDrag.open) {
      if (openId && openId !== moveDrag.open) closePanel();
      picked = moveDrag.open;
      const f = byId(picked), big = f && (LINKERS.includes(f.c.t) || BIG_BOX.includes(f.c.t));
      if (still && f && f.c.grp && groupOf(picked).size > 1) openGroup(groupOf(picked));    // Jos (25 Nov): a group shows all its blocks
      else if (still && f && !big) openPanel(picked);
      else if (openId === picked) renderPanel();
    }
    moveDrag = null;
  }
});
cv.addEventListener('pointerleave', () => { hover = null; });

/* ---------- Jos (21 Nov): the Crop and shape tool ----------
   Click a block: green circles show its corners. Drag a circle and the two lines joined to it follow.
   Click on a line where there is no circle: a new circle goes there, with two buttons under it, Curved and Hard (Jos, 23 Nov).
   Curved: drag it and the line bends into a bump. Hard: drag it and the line makes a sharp point, like a triangle.
   Right-click a circle to take it away. Back to how it was (Jos, 23 Nov: not 'Back to a square', a block might not be a square) takes the shape away, so the block is its own size and shape again. */
const shapeOf = c => c.shape || SQUARE();
function shapeBanner() {
  if (tool !== 'shape') return;
  const f = shapeId && byId(shapeId);
  if (!f) { banner('Click a block to crop and shape it'); return; }
  banner('Drag a green circle · click a line to add a circle · right-click a circle to take it away',
         [['↩️ Back to how it was', () => { delete f.c.shape; shapePick = null; save(); shapeBanner(); }]]);
}
function shapeLocal(e, f) { const p = pointAt(e); return { x:p.x - f.x, y:p.y - f.y }; }
function shapeHitCircle(f, q) {             // which circle is under the mouse (or -1)
  const pts = shapeOf(f.c); let best = -1, far = .2;
  pts.forEach((P, i) => { const d = Math.hypot(P.x - q.x, P.y - q.y); if (d < far) { far = d; best = i; } });
  return best;
}
function shapeDown(e, a, c) {
  const f = shapeId && byId(shapeId);
  if (f) {
    const b = shapeButtonAt(f, e);
    if (b) { f.c.shape = shapeOf(f.c); const P = f.c.shape[shapePick]; if (P) { P.k = b; save(); } return; }
    const q = shapeLocal(e, f), i = shapeHitCircle(f, q);
    if (i >= 0) { f.c.shape = shapeOf(f.c); shapeDrag = i; shapePick = i; return; }
    // near a line: a new circle there, then Curved or Hard
    const o = shapeOutline(shapeOf(f.c)); let near = Infinity, at = null;
    for (let k = 0; k < o.length; k++) {
      const A = o[k], B = o[(k + 1) % o.length], abx = B[0] - A[0], aby = B[1] - A[1];
      const t = Math.max(0, Math.min(1, ((q.x - A[0]) * abx + (q.y - A[1]) * aby) / (abx * abx + aby * aby || 1)));
      const px = A[0] + abx * t, py = A[1] + aby * t, d = Math.hypot(q.x - px, q.y - py);
      if (d < near) { near = d; at = { x:px, y:py }; }
    }
    if (near < .25) { addShapeCircle(f, at, e); return; }
  }
  // not near the block you are shaping: choose the block you clicked (or nothing)
  shapeId = c && c.t !== 'hero' ? c.id : null; shapeDrag = null; shapePick = null;
  if (c && c.t === 'hero') say("The Hero can't be shaped 😈");
  shapeBanner();
}
function addShapeCircle(f, at, e) {
  const pts = f.c.shape = shapeOf(f.c).slice(), n = pts.length;
  let best = 0, cost = Infinity;                       // it goes between the two circles it is closest to being on the line between
  for (let i = 0; i < n; i++) {
    const A = pts[i], B = pts[(i + 1) % n];
    const k = Math.hypot(A.x - at.x, A.y - at.y) + Math.hypot(B.x - at.x, B.y - at.y) - Math.hypot(A.x - B.x, A.y - B.y);
    if (k < cost) { cost = k; best = i; }
  }
  const P = { x:Math.round(at.x * 100) / 100, y:Math.round(at.y * 100) / 100, k:'hard' };
  pts.splice(best + 1, 0, P); save();
  shapePick = best + 1;                                // Jos (23 Nov): the Curved and Hard buttons show under the new circle
}
/* Jos (23 Nov): two little buttons under the circle you added (or clicked): Curved and Hard.
   The one it is now glows purple; the other one is green. Click the green one to swap. */
function shapeButtons(f) {
  const P = shapePick !== null && shapeOf(f.c)[shapePick]; if (!P) return [];
  const cx = (f.x + P.x) * cell, cy = (f.y + P.y) * cell, r = Math.max(5, cell * .11) * 1.3;
  const bottom = (f.y + outlineBounds(shapeOutline(shapeOf(f.c))).y1) * cell;   // under the whole shape, so they never cover a line you want to click
  const w = 62, h = 24, gap = 6, y = Math.max(cy + r, bottom) + 8;
  return [{ k:'curve', label:'Curved', x:cx - w - gap / 2, y, w, h }, { k:'hard', label:'Hard', x:cx + gap / 2, y, w, h }];
}
function shapeButtonAt(f, e) {
  const p = pointAt(e), px = p.x * cell, py = p.y * cell;
  const hit = shapeButtons(f).find(B => px >= B.x && px <= B.x + B.w && py >= B.y && py <= B.y + B.h);
  return hit ? hit.k : null;
}
function drawShapeButtons(f) {
  const P = shapePick !== null && shapeOf(f.c)[shapePick]; if (!P) return;
  shapeButtons(f).forEach(B => {
    const on = (P.k === 'curve') === (B.k === 'curve');
    ctx.save();
    if (on) { ctx.shadowColor = '#c56bff'; ctx.shadowBlur = 16; }
    ctx.fillStyle = on ? '#a43dff' : COL.green; roundRect(ctx, B.x, B.y, B.w, B.h, B.h / 2); ctx.fill();
    ctx.shadowBlur = 0; ctx.lineWidth = 2; ctx.strokeStyle = on ? '#e9c8ff' : '#1d7a3c'; roundRect(ctx, B.x, B.y, B.w, B.h, B.h / 2); ctx.stroke();
    ctx.fillStyle = on ? '#fff' : '#0b3a1b'; ctx.font = '800 13px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(B.label, B.x + B.w / 2, B.y + B.h / 2 + 1);
    ctx.restore();
  });
}
function shapeMove(e) {
  const f = byId(shapeId); if (!f || !f.c.shape) return;
  const q = shapeLocal(e, f), P = f.c.shape[shapeDrag]; if (!P) return;
  // Jos (21 Nov): no limit. A circle can go as far as you like, right to the edges of the level (it snaps to twentieths of a block)
  const snap = (v, lo, hi) => Math.round(Math.max(lo, Math.min(hi, v)) * 20) / 20;
  P.x = snap(q.x, -f.x, T.cols - f.x); P.y = snap(q.y, -f.y, T.rows - f.y);
}
function shapeRightClick(e) {
  const f = shapeId && byId(shapeId); if (!f) return;
  const i = shapeHitCircle(f, shapeLocal(e, f)); if (i < 0) return;
  const pts = shapeOf(f.c);
  if (pts.length <= 3) { say('A shape needs at least 3 circles 😈'); return; }
  f.c.shape = pts.filter((_, k) => k !== i); shapePick = null; save();
}
function drawShapeTool(time) {               // the shape's outline and its green circles
  const f = shapeId && byId(shapeId); if (!f) return;
  const pts = shapeOf(f.c), o = shapeOutline(pts), X = f.x * cell, Y = f.y * cell;
  ctx.setLineDash([5, 4]); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; ctx.strokeRect(X, Y, cell, cell); ctx.setLineDash([]);
  ctx.strokeStyle = COL.green; ctx.lineWidth = 2; ctx.beginPath();
  o.forEach(([u, v], i) => ctx[i ? 'lineTo' : 'moveTo'](X + u * cell, Y + v * cell)); ctx.closePath(); ctx.stroke();
  pts.forEach((P, i) => {
    const r = Math.max(5, cell * .11) * (i === shapeDrag ? 1.3 : 1);
    ctx.beginPath(); ctx.arc(X + P.x * cell, Y + P.y * cell, r, 0, Math.PI * 2);
    ctx.fillStyle = P.k === 'curve' ? '#fff' : COL.green; ctx.fill();            // a Curved circle is white in the middle
    ctx.lineWidth = 2.5; ctx.strokeStyle = COL.green; ctx.stroke();
  });
  drawShapeButtons(f);
}

/* ---------- Jos (12 Nov): right-click a block (Cursor or Select blocks): Copy, Paste ----------
   Copy takes everything about the block: its properties, its text or number, what it does when a trigger fires, which
   triggers are connected to it and what they do to it, and the blocks it triggers. Paste makes a copy in an empty square you
   right-click. On a block, Paste is always greyed out; on an empty square, Copy is greyed out, and so is Paste until you have copied something. */
let blockClip = null;
try { blockClip = JSON.parse(sessionStorage.getItem('jos-ldlc-clip')); } catch (e) {}
const blockMenu = document.createElement('div');
blockMenu.style.cssText = 'position:fixed;z-index:40;display:none;flex-direction:column;min-width:170px;padding:6px;background:#1c0008;' +
                          'border:2px solid #ff2a3d;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.6)';
document.body.append(blockMenu);
const closeBlockMenu = () => { blockMenu.style.display = 'none'; };
function menuButton(label, enabled, go) {
  const b = el('button', { textContent:label, disabled:!enabled, style:'font-family:"Fredoka One",cursive;font-size:1.05rem;color:' +
    (enabled ? '#fff' : '#ffffff55') + ';background:none;border:none;text-align:left;padding:.5rem .8rem;border-radius:8px;cursor:' + (enabled ? 'pointer' : 'default') });
  if (enabled) {
    b.addEventListener('mouseenter', () => { b.style.background = '#ff2a3d33'; });
    b.addEventListener('mouseleave', () => { b.style.background = 'none'; });
    b.addEventListener('click', () => { closeBlockMenu(); go(); });
  }
  return b;
}
function copyBlock(c) {
  const one = JSON.parse(JSON.stringify(c));
  delete one.id; delete one.inner; delete one.pair; delete one.grp;    // its own number, the block inside it, its portal partner and its group stay out
  blockClip = { block:one, from:linksTo(c.id).map(f => ({ trigger:f.c.id, link:JSON.parse(JSON.stringify(f.l)) })) };
  try { sessionStorage.setItem('jos-ldlc-clip', JSON.stringify(blockClip)); } catch (e) {}
  say('📋 Copied ' + NAME[c.t]);
}
/* Jos (21 Nov): select lots of blocks, right-click one of them and Copy: it copies ALL of them, and Paste puts them all back
   in the same pattern. The block you right-clicked goes in the square you paste on, and the others go round it, the same
   distance away as before. Triggers in the copy work their own copied blocks; portals copied together stay partners. */
function copyMany(ids, at) {
  const list = allBlocks().filter(f => ids.has(f.c.id));
  const items = list.map(f => {
    const one = JSON.parse(JSON.stringify(f.c));
    delete one.inner;                                            // the block inside it is in the copy on its own (if it was selected)
    if (one.pair && !ids.has(one.pair)) delete one.pair;         // a portal copied without its partner gets a new partner later
    return { dx:f.x - at.x, dy:f.y - at.y, layer:f.layer, block:one };
  });
  // triggers that are NOT in the copy, but are connected to blocks in it: they connect to the pasted blocks too (like one block)
  const from = [];
  list.forEach(f => linksTo(f.c.id).forEach(g => { if (!ids.has(g.c.id)) from.push({ trigger:g.c.id, old:f.c.id, link:JSON.parse(JSON.stringify(g.l)) }); }));
  blockClip = { many:items, from };
  try { sessionStorage.setItem('jos-ldlc-clip', JSON.stringify(blockClip)); } catch (e) {}
  say('📋 Copied ' + items.length + ' blocks');
}
function pasteMany(a) {
  const items = blockClip.many.filter(it => {
    if (ONLY_ONE.includes(it.block.t) && find(it.block.t)) return false;     // there can only be one hero and one door: they stay out
    return blockAllowed(it.block.t);
  });
  const left = blockClip.many.length - items.length;
  if (!items.length) { say('None of those blocks can go in again 😈'); return; }
  // every square they go in has to be on the level and empty (the inside blocks go inside the copied ones)
  const clash = items.some(it => {
    const x = a.x + it.dx, y = a.y + it.dy;
    return x < 0 || y < 0 || x >= T.cols || y >= T.rows || stackAt(x, y).length;
  });
  if (clash) { say('There isn\'t room for all ' + items.length + ' blocks there. Try somewhere with more empty squares 😈'); return; }
  const newId = {}, newGrp = new Map();
  items.forEach(it => { newId[it.block.id] = nextId++; });
  const made = [];
  items.slice().sort((p, q) => p.layer - q.layer).forEach(it => {                 // the outside blocks first, then the ones inside them
    const t = Object.assign(JSON.parse(JSON.stringify(it.block)), { id:newId[it.block.id] });
    if (t.links) t.links = t.links.map(l => newId[l.id] ? Object.assign(l, { id:newId[l.id] }) : l);   // a copied trigger works the copied blocks
    if (t.pair) { if (newId[t.pair]) t.pair = newId[t.pair]; else delete t.pair; }
    if (t.grp) { if (!newGrp.has(t.grp)) newGrp.set(t.grp, nextGrp()); t.grp = newGrp.get(t.grp); }   // Jos (25 Nov): a pasted group is a new group
    putIn(a.x + it.dx, a.y + it.dy, t); made.push(t.id);
  });
  blockClip.from.forEach(f => {
    const trig = byId(f.trigger);
    if (trig && newId[f.old]) trig.c.links = (trig.c.links || []).concat([Object.assign(JSON.parse(JSON.stringify(f.link)), { id:newId[f.old] })]);
  });
  save();
  sel.clear(); made.forEach(id => sel.add(id));                                   // the pasted blocks are selected, so you can drag them straight away
  if (tool === 'select') selectionBanner();
  say('📋 Pasted ' + made.length + ' blocks' + (left ? ' (' + left + ' could not go in again)' : ''));
}
/* Jos (12 Nov): Paste only goes into an EMPTY square, and makes a new block there, so you never paste over a block. */
function pasteAt(a) {
  if (!blockClip || !a || stackAt(a.x, a.y).length) return;
  if (blockClip.many) { pasteMany(a); return; }
  const b = blockClip.block;
  if (ONLY_ONE.includes(b.t) && find(b.t)) { say('There can only be one ' + NAME[b.t] + ' 😈'); return; }
  if (!blockAllowed(b.t)) { say('This level can\'t have a ' + NAME[b.t]); return; }
  const t = Object.assign(JSON.parse(JSON.stringify(b)), { id:nextId++ });
  putIn(a.x, a.y, t);
  blockClip.from.forEach(f => {                                  // the triggers that were connected to the copied block connect to this one too
    const trig = byId(f.trigger);
    if (trig) trig.c.links = (trig.c.links || []).concat([Object.assign(JSON.parse(JSON.stringify(f.link)), { id:t.id })]);
  });
  save();
  say('📋 Pasted ' + NAME[t.t]);
}
cv.addEventListener('contextmenu', e => {
  e.preventDefault();
  closeBlockMenu();
  if (!play && !chomp && tool === 'shape') { shapeRightClick(e); return; }
  if (play || chomp || (tool !== 'cursor' && tool !== 'select')) return;
  const a = cellAt(e), c = a && pickAt(a.x, a.y);
  if (!a) return;
  blockMenu.innerHTML = '';
  // on a block: Copy, and Paste greyed out (you don't paste over a block). On an empty square: Copy greyed out, Paste if you have copied something.
  const many = c && sel.size > 1 && sel.has(c.id);              // Jos (21 Nov): right-click one of lots of selected blocks: copy them all
  const n = blockClip && blockClip.many ? blockClip.many.length : 0;
  blockMenu.append(menuButton(many ? 'Copy ' + sel.size + ' blocks' : 'Copy', !!c, () => many ? copyMany(new Set(sel), a) : copyBlock(c)),
                   menuButton(n ? 'Paste ' + n + ' blocks' : 'Paste', !c && !!blockClip, () => pasteAt(a)));
  blockMenu.style.display = 'flex';
  blockMenu.style.left = Math.min(e.clientX, innerWidth - 200) + 'px';
  blockMenu.style.top = Math.min(e.clientY, innerHeight - 110) + 'px';
});
/* Jos (12 Nov): copy and paste actions. Right-click a trigger's card (or one of its actions) in the Block properties and
   every action in it gets a tick box, with Done at the top of the screen. Done opens Copy actions / Paste actions. Copy takes
   the ticked ones (greyed out if none are ticked). Paste adds the copied actions to the card you right-clicked, so another
   block can do the same thing (greyed out until you have copied some). */
let actPick = null;                      // { link, ticked:the numbers of the ticked actions }
let actClip = null;
try { actClip = JSON.parse(sessionStorage.getItem('jos-ldlc-actclip')); } catch (e) {}
function startActPick(l) {
  actPick = { link:l, ticked:new Set() };
  closeBlockMenu();
  banner('Tick the actions you want', [['Done', finishActPick], ['Cancel', endActPick]]);
  renderPanel();
}
function endActPick() { actPick = null; closeBlockMenu(); hideBanner(); if (panel.classList.contains('open')) renderPanel(); }
function finishActPick() {
  const p = actPick;
  if (!p) return;
  const r = bannerEl.getBoundingClientRect();
  blockMenu.innerHTML = '';
  blockMenu.append(
    menuButton('Copy actions', p.ticked.size > 0, () => {
      const acts = p.link.actions || [];
      actClip = [...p.ticked].sort((a, b) => a - b).map(j => JSON.parse(JSON.stringify(acts[j])));
      try { sessionStorage.setItem('jos-ldlc-actclip', JSON.stringify(actClip)); } catch (e) {}
      say('📋 Copied ' + actClip.length + (actClip.length === 1 ? ' action' : ' actions'));
      endActPick();
    }),
    menuButton('Paste actions', !!(actClip && actClip.length), () => {
      p.link.actions = (p.link.actions || []).concat(JSON.parse(JSON.stringify(actClip)));
      save();
      say('📋 Pasted ' + actClip.length + (actClip.length === 1 ? ' action' : ' actions'));
      endActPick();
    }));
  blockMenu.style.display = 'flex';
  blockMenu.style.left = Math.max(8, r.left + r.width / 2 - 90) + 'px';
  blockMenu.style.top = (r.bottom + 8) + 'px';
}
addEventListener('pointerdown', e => { if (!blockMenu.contains(e.target)) closeBlockMenu(); });
addEventListener('keydown', e => { if (e.code === 'Escape') { if (actPick) endActPick(); else closeBlockMenu(); } });
addEventListener('blur', closeBlockMenu);

/* ---------- Select blocks: drag a dotted box, then move or delete what's in it ---------- */
const sel = new Set();
let boxDrag = null, moveDrag = null;

function finishBox() {
  if (boxDrag.link) { finishLinkBox(); return; }
  const x0 = Math.min(boxDrag.x0, boxDrag.x1), x1 = Math.max(boxDrag.x0, boxDrag.x1);
  const y0 = Math.min(boxDrag.y0, boxDrag.y1), y1 = Math.max(boxDrag.y0, boxDrag.y1);
  if (x1 - x0 < .2 && y1 - y0 < .2) {           // a click, not a box
    if (boxDrag.block) sel.add(boxDrag.block.id);   // only that block
    else sel.clear();                             // a click on nothing: nothing selected
  } else {
    for (let y = 0; y < T.rows; y++)
      for (let x = 0; x < T.cols; x++)
        if (x < x1 && x + 1 > x0 && y < y1 && y + 1 > y0) stackAt(x, y).forEach(b => sel.add(b.id));
  }
  withGroups(sel).forEach(id => sel.add(id));      // Jos (25 Nov): a block in a group brings its whole group
  selectionBanner();
}
function selectionBanner() {
  if (!sel.size) { banner('Click and drag to make a box round the blocks you want'); return; }
  // Jos: blocks with blocks inside them: choose the inside ones, all of them, or the outside ones
  const layers = selLayer(1).size && [['Select inside blocks', () => openSelection(selLayer(1))],
                                      ['Select all blocks', () => openSelection(sel)],
                                      ['Select outside blocks', () => openSelection(selLayer(0))]];
  banner(sel.size + (sel.size === 1 ? ' block' : ' blocks') + ' selected · drag them to move',
         [['🗑 Delete', deleteSelected]], layers || null);
}
function selLayer(layer) {          // 0 = the block in the square, 1 = the block inside it
  return new Set(allBlocks().filter(f => f.layer === layer && sel.has(f.c.id)).map(f => f.c.id));
}
function moveBlocks(ids, off) {
  if (!off.x && !off.y) return;
  const moving = allBlocks().filter(f => ids.has(f.c.id));
  if (moving.some(m => m.x + off.x < 0 || m.y + off.y < 0 ||
                       m.x + off.x >= T.cols || m.y + off.y >= T.rows)) {
    say('That would go off the edge 😈'); return;
  }
  moving.sort((a, b) => b.layer - a.layer).forEach(m => takeOut(m.x, m.y, m.c.id));
  moving.sort((a, b) => a.layer - b.layer);      // put them back down outer first, so they stay stacked
  // a square only holds STACK_MAX blocks (Jos, 25 Nov: the real one and 3 inside): if there isn't room, what was there gets squashed
  const coming = {};
  moving.forEach(m => { const k = (m.x + off.x) + ',' + (m.y + off.y); coming[k] = (coming[k] || 0) + 1; });
  const squashed = new Set();
  Object.keys(coming).forEach(k => {
    const [x, y] = k.split(',').map(Number);
    if (stackAt(x, y).length + coming[k] > STACK_MAX) { stackAt(x, y).forEach(b => squashed.add(b.id)); grid[y][x] = null; }
  });
  moving.forEach(m => putIn(m.x + off.x, m.y + off.y, m.c));
  if (squashed.size) forgetLinksTo(squashed);
  save();
}
function deleteSelected() {
  allBlocks().filter(f => sel.has(f.c.id)).sort((a, b) => b.layer - a.layer)
    .forEach(f => takeOut(f.x, f.y, f.c.id));
  forgetLinksTo(sel);
  if (sel.has(openId) || openIds) closePanel();
  sel.clear();
  save();
  selectionBanner();
}

/* ---------- the edges of the level ----------
   Jos: each edge has an edit button. The floor, walls and roof can be solid (you stand on them,
   bump into them) or the edge of the screen (go onto it and you die). */
const EDGE_NAME = { top:'roof', bottom:'floor', left:'wall', right:'wall' };
const EDGE_START = { top:'solid', bottom:'edge', left:'solid', right:'solid' };   // what LDLC did before
let edges = Object.assign({}, EDGE_START);
function loadEdges() { edges = Object.assign({}, EDGE_START, LDLC.read(LDLC.key('edges', levelId)) || {}); }
function saveEdges() { if (playAll) return; try { localStorage.setItem(LDLC.key('edges', levelId), JSON.stringify(edges)); } catch (e) {} refreshSend(); }
loadEdges();
document.querySelectorAll('.edgeBtn').forEach(b => b.addEventListener('click', () => {
  const k = b.dataset.edge;
  edges[k] = edges[k] === 'solid' ? 'edge' : 'solid';
  saveEdges();
  say(edges[k] === 'solid' ? 'Switched to ' + EDGE_NAME[k] : 'Changed to edge of screen');
  b.blur();
}));
function drawEdges() {
  const W = cell * T.cols, H = cell * T.rows;
  [['top', 0, 1.5, W, 1.5], ['bottom', 0, H - 1.5, W, H - 1.5],
   ['left', 1.5, 0, 1.5, H], ['right', W - 1.5, 0, W - 1.5, H]].forEach(([k, x1, y1, x2, y2]) => {
    if (edges[k] === 'solid') { ctx.strokeStyle = COL.metal; ctx.lineWidth = 3; ctx.setLineDash([]); }
    else { ctx.strokeStyle = COL.tile; ctx.lineWidth = 3; ctx.setLineDash([8, 6]); }
    line(x1, y1, x2, y2);
  });
  ctx.setLineDash([]);
}

/* ---------- Trigger to block ---------- */
let linkFrom = [];     // the triggers (or buttons) being connected. Jos: you can choose lots
let linking = false;   // false while you're choosing them, true once you're clicking blocks
let linkedLast = null; // the last block they were connected to
function linkClick(c, stack) {
  if (!linking) {
    // a trigger with something else in its square (like the hero) still counts
    const tr = c && LINKERS.includes(c.t) ? c : (stack || []).find(b => LINKERS.includes(b.t));
    if (tr) {
      // Jos: click more triggers or buttons to connect them all at once (click one again to drop it)
      linkFrom = linkFrom.includes(tr.id) ? linkFrom.filter(id => id !== tr.id) : linkFrom.concat(tr.id);
      linkBanner();
      return;
    }
    if (!linkFrom.length) { say('Click on one of your triggers (or a button) 😈'); return; }
    say('Press Done first 😈'); return;            // Jos (9 Nov): Done starts the connecting, nothing starts it by itself
  }
  if (!c || linkFrom.includes(c.id) || c.t === 'hero') return;
  linkMany([c]);
}
function linkMany(list) {
  if (!list.length) return;
  const trs = linkFrom.map(byId).filter(Boolean).map(f => f.c);
  const had = list.every(c => trs.every(tr => (tr.links || []).some(l => l.id === c.id)));
  list.forEach(c => trs.forEach(tr => {
    tr.links = tr.links || [];
    if (had) tr.links = tr.links.filter(l => l.id !== c.id);   // click a connected block again to undo it
    else if (!tr.links.some(l => l.id === c.id)) tr.links.push({ id:c.id, actions:[] });
  }));
  if (!had) linkedLast = list[list.length - 1].id;
  save();
  linkBanner();
}
function finishLinkBox() {
  const b = boxDrag;
  const x0 = Math.min(b.x0, b.x1), x1 = Math.max(b.x0, b.x1), y0 = Math.min(b.y0, b.y1), y1 = Math.max(b.y0, b.y1);
  if (x1 - x0 < .2 && y1 - y0 < .2) { linkClick(b.block, b.stack); return; }     // a click, not a box
  const list = [];
  for (let y = 0; y < T.rows; y++)
    for (let x = 0; x < T.cols; x++)
      if (x < x1 && x + 1 > x0 && y < y1 && y + 1 > y0) stackAt(x, y).forEach(c => { if (!linkFrom.includes(c.id) && c.t !== 'hero') list.push(c); });
  linkMany(list);
}
function linkBanner() {
  const n = linkFrom.length;
  if (!linking) {
    // Jos (9 Nov): it says how many are chosen, and you press Done when you have them all
    banner(!n ? 'Choose a trigger or button' : n + (n === 1 ? ' trigger' : ' triggers') + ' selected',
           n ? [['Done', () => { linking = true; linkBanner(); }]] : []);
    return;
  }
  const any = linkFrom.some(id => (byId(id)?.c.links || []).length);
  banner('Click on a block/blocks', any ? [['Done', finishLinking]] : []);
}
function finishLinking() {
  // Jos: the Add is in the connected block, so Done opens the block you just connected
  const id = linkedLast && byId(linkedLast) ? linkedLast : linkFrom[0];
  setTool('cursor');
  openPanel(id);
}
/* every trigger or button connected to this block */
function linksTo(id) {
  const out = [];
  allBlocks().forEach(({ x, y, c }) => {
    if (c.links) c.links.forEach(l => { if (l.id === id) out.push({ x, y, c, l }); });
  });
  return out;
}

/* ---------- the message bar at the top ---------- */
const bannerEl = document.getElementById('banner');
function banner(text, buttons, row2) {
  bannerEl.innerHTML = '';
  bannerEl.append(el('span', { textContent:text }));
  const button = ([label, fn]) => el('button', { textContent:label, onclick:fn });
  (buttons || []).forEach(b => bannerEl.append(button(b)));
  if (row2) bannerEl.append(el('div', { className:'row2' }, row2.map(button)));
  bannerEl.classList.toggle('tall', !!row2);
  bannerEl.classList.add('show');
  placeBanner();
}
function placeBanner() {            // over the middle of the level, so it doesn't cover the panel
  const r = wrap.getBoundingClientRect();
  document.getElementById('banner').style.left = r.left + r.width / 2 + 'px';
}
function hideBanner() { bannerEl.classList.remove('show'); }

/* ---------- the Block properties panel ---------- */
let panel = document.getElementById('panel');
let openId = null, openIds = null, hoverLink = null;
let groupView = null, groupRendering = false;   // Jos (25 Nov): a group's blocks, shown one under another
let copyFrom = null;   // Do same with other triggers: { id:the block, l:the one being copied, to:the ticked ones }   // openIds = lots of selected blocks at once

function el(tag, attrs, kids) {
  const e = Object.assign(document.createElement(tag), attrs || {});
  (kids || []).forEach(k => e.append(k));
  return e;
}
function row(label, ...kids) {
  return el('div', { className:'p-row' }, [el('span', { className:'p-label', textContent:label }), ...kids]);
}
function toggle(label, on, change) {
  const box = el('input', { type:'checkbox', checked:!!on });
  if (on === null) box.indeterminate = true;   // Jos: some on, some off: the switch sits in the middle
  box.addEventListener('change', () => change(box.checked));
  return el('label', { className:'p-row p-switch' },
            [el('span', { className:'p-label', textContent:label }), box, el('span', { className:'knob' })]);
}
/* Jos (25 Nov): every drop bar is an LDLC one, not the computer's. It drops down, or rises up if there's no room
   underneath, and if there still isn't enough room it goes across. */
function pick(options, value, change) {
  let cur = value;
  const label = () => { const o = options.find(([v]) => String(v) === String(cur)); return cur === null ? 'Mixed' : o ? o[1] : '—'; };
  const b = el('button', { className:'ldd', type:'button' });
  const show = () => { b.textContent = ''; b.append(el('span', { className:'ldd-text', textContent:label() }), el('span', { className:'ldd-arrow', textContent:'▾' })); };
  show();
  b.addEventListener('click', () => {
    const r = b.getBoundingClientRect();
    b.dispatchEvent(new Event('focus'));
    openDrop(r, options.map(([v, t]) => ({ value:v, label:t, on:String(v) === String(cur) })), v => { cur = v; show(); change(v); },
             innerHeight - r.bottom < Math.min(260, r.top) ? 'up' : 'down', () => b.dispatchEvent(new Event('blur')));
  });
  return b;
}
let dropEl = null, dropClosed = null;
function closeDrop() { if (dropEl) { dropEl.remove(); dropEl = null; const f = dropClosed; dropClosed = null; if (f) f(); } }
function openDrop(r, items, choose, way, closed) {
  closeDrop();
  const ITEM = 34, pad = 12, room = Math.max(ITEM, (way === 'up' ? r.top : innerHeight - r.bottom) - pad * 2);
  const rows = Math.max(1, Math.min(items.length, Math.floor(room / ITEM)));
  dropEl = el('div', { className:'ldd-pop' + (way === 'up' ? ' up' : '') });
  dropEl.style.gridTemplateRows = 'repeat(' + rows + ', ' + ITEM + 'px)';
  dropClosed = closed || null;
  items.forEach(it => {
    const row = el('button', { className:'ldd-item' + (it.on ? ' on' : ''), type:'button', onclick:e => { e.stopPropagation(); closeDrop(); choose(it.value); } });
    if (it.block) {                                          // a little picture of the block
      const ic = el('canvas', { width:44, height:44, className:'ldd-icon' });
      drawBlock(ic.getContext('2d'), looksLike(it.block), 2, 2, 40, clock, it.block.r);
      row.append(ic);
    }
    row.append(el('span', { textContent:it.label }));
    dropEl.append(row);
  });
  document.body.append(dropEl);
  const w = dropEl.offsetWidth, h = dropEl.offsetHeight;
  dropEl.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px';
  dropEl.style.top = Math.max(8, way === 'up' ? r.top - h - 4 : Math.min(innerHeight - h - 8, r.bottom + 4)) + 'px';
}
addEventListener('pointerdown', e => { if (dropEl && !dropEl.contains(e.target)) closeDrop(); }, true);
addEventListener('keydown', e => { if (e.key === 'Escape' && dropEl) { e.stopPropagation(); closeDrop(); } }, true);
addEventListener('wheel', e => { if (dropEl && !dropEl.contains(e.target)) closeDrop(); }, { passive:true });
function number(value, min, max, step, change) {
  const n = el('input', { type:'number', min, max, step, value:value === null ? '' : value });
  if (value === null) n.placeholder = 'Mixed';
  n.addEventListener('input', () => {
    const v = parseFloat(n.value);
    if (!isNaN(v)) change(Math.max(min, Math.min(max, v)));
  });
  n.addEventListener('change', () => {            // Jos: if you type more than the most it can be, the box shows the real number
    const v = parseFloat(n.value);
    if (!isNaN(v)) n.value = Math.max(min, Math.min(max, v));
  });
  return n;
}

/* Jos (21 Nov): a Tilt number can be infinity. Click in the box and a message says Press I. Press I and it becomes ∞
   (or -∞ if the number was below 0, so it turns the other way). Click the ∞ to go back to a number. */
function tiltNumber(value, inf, change, setInf) {
  if (inf) {
    const b = el('button', { className:'p-cmd', textContent:inf < 0 ? '-∞' : '∞', title:'Click to go back to a number',
                             style:'font-size:1.2rem;min-width:3.2rem', onclick:() => setInf(0) });
    return b;
  }
  const n = number(value, -720, 720, 5, change);
  n.addEventListener('focus', () => say('Press I to turn it to infinity ∞'));
  n.addEventListener('keydown', e => {
    if (e.code !== 'KeyI') return;
    e.preventDefault(); e.stopPropagation();
    setInf(parseFloat(n.value) < 0 ? -1 : 1);
  });
  return n;
}
function openPanel(id) { groupView = null; if (id !== openId) followPage = 1; openId = id; openIds = null; copyFrom = null; if (tool === 'cursor') picked = id; panel.classList.remove('big'); renderPanel(); }
/* Jos: the selected blocks' properties, all at once. Only if they all have the same properties. */
function openSelection(ids = sel) {
  groupView = null;
  if (ids.size === 1) { openPanel([...ids][0]); return; }
  const cells = [...ids].map(byId).filter(Boolean).map(f => f.c);
  const list = c => (SWITCHES[c.t] || []).join();
  if (!cells.every(c => list(c) === list(cells[0]))) {
    say('These blocks have different properties 😈'); return;
  }
  openId = null; openIds = new Set(ids); copyFrom = null; renderPanel();
}
function panelCells() {
  if (openIds) return [...openIds].map(byId).filter(Boolean).map(f => f.c);
  const f = byId(openId);
  return f ? [f.c] : [];
}
/* the same for every block → that; different → null, which shows as "in the middle" or Mixed */
function common(vals) { return vals.every(v => v === vals[0]) ? vals[0] : null; }
function closePanel() {
  panel.classList.remove('big');
  if (!panel.classList.contains('open')) return;
  openId = null; openIds = null; hoverLink = null; copyFrom = null; groupView = null;
  panel.classList.remove('open');
  panel.innerHTML = '';
  fit();
}
/* ---------- Jos (25 Nov): Group ----------
   Select lots of blocks and press Group (next to Crop and shape): they become one group, outlined in green.
   Click one and you get all of them, drag one and they all move. Ungroup splits them up again.
   Edit object on a group shows every block, one under another: "This block: Tile", its properties, then the next. */
function nextGrp() { return allBlocks().reduce((m, f) => Math.max(m, f.c.grp || 0), 0) + 1; }
function groupOf(id) {                  // the block and every block in its group
  const f = byId(id), g = f && f.c.grp;
  return g ? new Set(allBlocks().filter(b => b.c.grp === g).map(b => b.c.id)) : new Set([id]);
}
function withGroups(ids) { const out = new Set(); ids.forEach(id => groupOf(id).forEach(i => out.add(i))); return out; }
function oneGroup(ids) {                // is this exactly one whole group?
  const list = [...ids].map(byId).filter(Boolean), g = list.length > 1 && list[0].c.grp;
  return !!g && list.every(f => f.c.grp === g) && groupOf(list[0].c.id).size === list.length;
}
function openGroup(ids) {
  openId = null; openIds = new Set(ids); copyFrom = null; groupView = [...ids]; panel.classList.remove('big'); renderPanel();
}
const groupBtn = document.getElementById('groupBtn');
function updateGroupBtn() {
  const ids = tool === 'select' ? sel : new Set();
  const can = ids.size > 1, grouped = can && oneGroup(ids);
  const key = can + '|' + grouped;
  if (groupBtn.dataset.k === key) return;
  groupBtn.dataset.k = key;
  groupBtn.disabled = !can;
  groupBtn.title = !can ? 'Select lots of blocks first' : grouped ? 'Split them up again' : 'Make them one group';
  groupBtn.innerHTML = (grouped ? GROUP_ICON.apart : GROUP_ICON.together) + '<span>' + (grouped ? 'Ungroup' : 'Group') + '</span>';
}
const GROUP_ICON = {   // Jos: a circle top left and a square bottom right, together; apart, with little lines coming out
  together:'<svg class="grp-ic" viewBox="0 0 24 24"><circle cx="9" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="10" y="10" width="11" height="11" rx="1" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>',
  apart:'<svg class="grp-ic" viewBox="0 0 24 24"><circle cx="6.5" cy="6.5" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><rect x="13" y="13" width="9" height="9" rx="1" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10.5 13.5l-2 2M13.5 10.5l2-2M12 12l1.5-1.5M12 12l-1.5 1.5M3 14l2-1M14 3l-1 2" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'
};
groupBtn.addEventListener('click', () => {
  if (groupBtn.disabled) return;
  if (oneGroup(sel)) { allBlocks().forEach(f => { if (sel.has(f.c.id)) delete f.c.grp; }); say('Ungrouped'); }
  else { const g = nextGrp(); allBlocks().forEach(f => { if (sel.has(f.c.id)) f.c.grp = g; }); say('Grouped ' + sel.size + ' blocks'); }
  save(); groupBtn.dataset.k = '';
});
function renderPanel() {
  if (!groupView) { renderPanelOne(); return; }
  const ids = groupView.filter(id => byId(id));
  if (!ids.length) { closePanel(); return; }
  const real = panel, scroll = real.scrollTop, wasOpen = real.classList.contains('open');
  const parts = [];
  groupRendering = true;
  try {
    ids.forEach(id => {
      openId = id; openIds = null; panel = el('div');
      renderPanelOne();
      const head = panel.querySelector('.p-head');
      if (head) { const t = head.querySelector('.p-title'); if (t) t.textContent = 'This block: ' + NAME[byId(id).c.t]; const x = head.querySelector('.p-close'); if (x) x.remove(); }
      parts.push(el('div', { className:'grp-part' }, [...panel.childNodes]));
    });
  } finally { panel = real; groupRendering = false; }
  openId = null; openIds = new Set(ids);
  real.innerHTML = ''; real.classList.add('open'); real.classList.remove('follow', 'big');
  real.append(el('div', { className:'p-head' }, [el('span', { className:'p-title', textContent:'Group · ' + ids.length + ' blocks' }),
                                                el('button', { className:'p-close', textContent:'✕', title:'Close', onclick:closePanel })]));
  const sc = el('div', { className:'grp-scroll' }, parts);
  real.append(sc); real.scrollTop = scroll;
  if (!wasOpen) fit();
}
function renderPanelOne() {
  const cells = panelCells();
  if (!cells.length) { closePanel(); return; }
  const c = cells[0], many = cells.length > 1, wasOpen = panel.classList.contains('open');
  const inner = panel.querySelector('.p-scroll'), scroll = inner ? inner.scrollTop : panel.scrollTop;
  panel.innerHTML = '';
  panel.classList.add('open');
  const isFollow = cells.every(x => x.t === 'follow');
  panel.classList.toggle('follow', isFollow);

  const icon = el('canvas', { width:80, height:80, className:'p-icon' });
  drawIcon(icon.getContext('2d'), c.t, 0, many ? 0 : c.r);
  panel.append(el('div', { className:'p-head' }, [
    icon, el('span', { className:'p-title', textContent:many ? cells.length + ' blocks' : NAME[c.t] }),
    el('button', { className:'p-close', textContent:'✕', title:'Close', onclick:closePanel })
  ]));
  if (isFollow && followPage === 2) { followPage2(cells); followArrows(); if (inner) panel.querySelector('.p-scroll').scrollTop = scroll; if (!wasOpen && !groupRendering) fit(); return; }

  panel.append(el('div', { className:'p-sub', textContent:'Block properties' }));
  // Jos: turn one on and every selected block goes on; the same with off
  (SWITCHES[c.t] || []).forEach(k => {
    const on = common(cells.map(x => !!props(x)[k]));
    panel.append(toggle(LABEL[k], on, v => {
      cells.forEach(x => {
        x.p = Object.assign({}, x.p, { [k]:v });
        tieBall(x.p, k, v);
        if (k === 'disguise' && v && !x.as) x.as = 'tile';
      });
      save(); renderPanel();
    }));
    if (k === 'visible' && on === true) {                    // Jos (12 Nov): Visibility = ___ %, you choose how see-through it is
      panel.append(row('Visibility =', number(common(cells.map(x => x.vis === undefined ? 100 : x.vis)), 0, 100, 5,
                                              v => { cells.forEach(x => { x.vis = v; }); save(); }),
                       el('span', { className:'p-or', textContent:'%' })));
    }
    if (k === 'collision' && on === true) {                   // Jos (12 Nov): Collision Type: All, Only player, Only devil
      panel.append(row('Type', pick([['all', 'All'], ['player', 'Only player'], ['devil', 'Only devil']], common(cells.map(x => x.ctype || 'all')),
                                    v => { cells.forEach(x => { x.ctype = v === 'all' ? undefined : v; }); save(); })));
    }
    if (k === 'attraction' && on === true) attractionSection(cells);
    if (k === 'visible' && cells.every(x => x.t === 'oneway'))          // Jos (25 Nov): Up or Down, you can only choose one
      panel.append(row('Way', el('div', { className:'ldd-two' }, [['up', 'Up'], ['down', 'Down']].map(([v, t]) =>
        el('button', { type:'button', textContent:t, className:common(cells.map(x => x.way || 'up')) === v ? 'on' : '',
                       onclick:() => { cells.forEach(x => { x.way = v === 'up' ? undefined : v; }); save(); renderPanel(); } })))));
    if (k === 'destroy' && on === true) {                    // Jos (12 Nov): Destroying time = how long a block takes to go
      panel.append(row('Destroying time =', number(common(cells.map(x => x.dtime === undefined ? 2 : x.dtime)), .1, 120, .1,
                                                   v => { cells.forEach(x => { x.dtime = v; }); save(); }),
                       el('span', { className:'p-or', textContent:'seconds' })));
    }
    if (k === 'devilmax' && on === true) {                   // Jos (12 Nov): Devil max = how many devils it can kill, then it disappears
      panel.append(row('Devil max =', number(common(cells.map(x => x.dmax === undefined ? 3 : x.dmax)), 1, 99, 1,
                                             v => { cells.forEach(x => { x.dmax = v; }); save(); })));
    }
    if (k === 'disguise' && on === true) {
      panel.append(row('Block', pick(disguises(), common(cells.map(x => x.as || 'tile')),
                                     v => { cells.forEach(x => { x.as = v; }); save(); renderPanel(); })));
    }
  });

  /* Jos (12 Nov): Tilt: any angle, in degrees. + turns it clockwise, - anticlockwise. Every block has it except the Hero. */
  if (cells.every(x => x.t !== 'hero' && x.t !== 'startpos')) {
    const inf = common(cells.map(x => x.tiltInf || 0));
    panel.append(row('Tilt', tiltNumber(common(cells.map(x => x.tilt || 0)), inf, v => { cells.forEach(x => { x.tilt = v; }); save(); },
                                        v => { cells.forEach(x => { if (v) x.tiltInf = v; else delete x.tiltInf; }); save(); renderPanel(); }),
                     el('span', { className:'p-or', textContent:inf ? 'it keeps turning, half a turn a second' : 'degrees' })));
  }
  /* Jos (9 Nov): a ball that uses triggers and portals needs Gravity on, or a connected trigger that turns it on */
  if (cells.some(x => x.t === 'ball' && props(x).triggers && !ballHasGravity(x))) {
    panel.append(el('p', { className:'p-note', textContent:'Gravity must be on, or a trigger must turn it on (Change properties, Gravity).' }));
  }
  if (cells.every(x => TURNS.includes(x.t))) {
    const go = by => { cells.forEach(x => { x.r = ((x.r || 0) + by + 4) % 4; }); save(); renderPanel(); };
    const r = common(cells.map(facing));
    panel.append(row('Turn', el('span', { className:'p-face', textContent:r === null ? 'Mixed' : FACE_NAME[r] }),
      el('button', { className:'p-turn', textContent:'↺', title:'Turn left', onclick:() => go(-1) }),
      el('button', { className:'p-turn', textContent:'↻', title:'Turn right (R)', onclick:() => go(1) })));
  }
  if (cells.every(x => x.t === 'spring')) {
    // Jos: strength = how many blocks it boots you
    const n = common(cells.map(x => props(x).strength));
    panel.append(row('Strength', number(n, 1, 100, 1, v => {
      cells.forEach(x => { x.p = Object.assign({}, x.p, { strength:v }); }); save();
    })));
  }
  if (cells.every(x => x.t === 'portal')) {
    // Jos: Output = which way you come out of this portal
    const out = common(cells.map(x => x.out || ''));
    panel.append(row('Output =', pick([['', '—'], ['up', 'Up'], ['down', 'Down'], ['left', 'Left'], ['right', 'Right']],
                                      out, v => { cells.forEach(x => { x.out = v || undefined; }); save(); renderPanel(); })));
    if (out === '') panel.append(el('p', { className:'p-note',
      textContent:'— means: out of the bottom, or out of the side if there is a block under it.' }));
  }
  if (many) {
    panel.append(el('p', { className:'p-note', textContent:'Changing a switch changes all ' + cells.length + ' blocks.' }));
    if (cells.every(x => x.t === 'camera')) cameraSection(cells);
    if (cells.every(x => x.t === 'textblock')) textSection(cells);
    if (cells.every(x => x.t === 'devil')) devilSection(cells);
    if (cells.every(x => x.t === 'follow')) followSection(cells);
    if (cells.every(x => x.t === 'shake')) shakeSection(cells);
    if (cells.every(x => x.t === 'glitch')) shakeSection(cells, 'Glitch');
    manyTriggersSection(cells);
  } else {
    if (c.t === 'controls') controlsSection(c);
    if (c.t === 'textblock') textSection([c]);
    if (c.t === 'devil') devilSection([c]);
    if (c.t === 'trigger') repeatSection(c);
    if (c.t === 'camera') cameraSection([c]);
    if (c.t === 'follow') followSection([c]);
    if (c.t === 'shake') shakeSection([c]);
    if (c.t === 'glitch') shakeSection([c], 'Glitch');   // Jos (26 Nov): the Glitch block has the same box as Shake
    if (c.t === 'hero') heroSection(c);
    if (LINKERS.includes(c.t)) linksSection(c);
    triggersSection(c);
  }
  if (isFollow) { followArrows(); panel.querySelector('.p-scroll').scrollTop = scroll; }
  else panel.scrollTop = scroll;
  if (!wasOpen && !groupRendering) fit();
}
/* Jos (23 Nov): the Follow block has two pages. A green arrow on the left and on the right of the box goes between them. */
let followPage = 1;
function followArrows() {
  const wrap = el('div', { className:'p-scroll' }, [...panel.childNodes]);
  const arrow = (dir, to) => el('button', { className:'fol-arrow ' + dir, title:to === 2 ? 'Speed and moving' : 'Back to Follow',
    disabled:followPage === to, innerHTML:dir === 'left' ? '&#9664;' : '&#9654;', onclick:() => { followPage = to; renderPanel(); } });
  panel.append(arrow('left', 1), wrap, arrow('right', 2));
}

/* Jos (8 Nov): an Edit controls block has a Do list, like a trigger: Change controls, or Set gravity.
   Each one only shows its settings once you choose it. */
function controlsSection(c) {
  if (!c.does) {                                             // an older block: its controls become the first Do
    c.does = c.controls ? [Object.assign({ do:'controls' }, c.controls)] : [];
    delete c.controls; save();
  }
  panel.append(el('div', { className:'p-sub', textContent:'When touched' }));
  c.does.forEach((a, j) => panel.append(controlsDo(c, a, j)));
  panel.append(el('button', { className:'p-add', textContent:'+ Add',
                              onclick:() => { c.does.push({ do:'' }); save(); renderPanel(); } }));
}
function controlsDo(c, a, j) {
  const box = el('div', { className:'p-action' });
  box.append(row('Do', pick([['', '—'], ['controls', 'Change controls'], ['gravity', 'Set gravity']], a.do, v => {
      a.do = v;
      if (v === 'controls') Object.assign(a, JSON.parse(JSON.stringify(BLOCK_CONTROLS)));
      if (v === 'gravity' && !a.dir) a.dir = 'down';
      save(); renderPanel();
    }),
    el('button', { className:'p-x', textContent:'🗑', title:'Remove',
                   onclick:() => { c.does.splice(j, 1); save(); renderPanel(); } })));
  if (a.do === 'gravity') box.append(row('Set gravity', pick(GNAMES, a.dir || 'down', v => { a.dir = v; save(); })));
  if (a.do === 'controls') {
    [['left', 'Left ='], ['right', 'Right ='], ['up', 'Up =']].forEach(([k, label]) => {
      const first = pick(KEYS, a[k][0], v => { a[k][0] = v; save(); });
      const second = pick([['', '—']].concat(KEYS), a[k][1] || '',
                          v => { a[k] = [a[k][0]].concat(v ? [v] : []); save(); });
      box.append(row(label, first, el('span', { className:'p-or', textContent:'or' }), second));
    });
    box.append(row('Always going', pick([['0', 'No'], ['-1', 'Left'], ['1', 'Right']], String(a.auto || 0),
                                        v => { a.auto = +v; save(); })));
    /* Jos (8 Nov): jump power is how high he jumps, in blocks. Every jump goes exactly that high. */
    box.append(row('Jump power', number(a.jumpH === undefined ? JUMP_H : a.jumpH, .5, 20, .5, v => { a.jumpH = v; save(); }),
                   el('span', { className:'p-or', textContent:'blocks high' })));
    /* Jos (8 Nov): speed. 100 = normal running, 200 = twice as fast, 50 = half as fast. */
    box.append(row('Speed', number(a.speed === undefined ? 100 : a.speed, 10, 300, 10, v => { a.speed = v; save(); }),
                   el('span', { className:'p-or', textContent:'% (100 = normal)' })));
  }
  return box;
}

/* Jos (8 Nov): the Camera position block. Camera position has a Choose button: it takes the panel away and you click
   the spot the camera should go to. Moving is a switch: it says Camera moving, with a way (up, left, down, right) and a
   speed, and under that a switch: if the hero is off the screen, he dies. */
/* Jos (12 Nov): the Text block. One switch with Text on one side and Number on the other: left = blue = text, right = green = number.
   You can type both a text and a number; the one that shows is the one the switch is on. Letters in the number box do nothing. */
function textInput(value, change) {
  const i = el('input', { type:'text', value:value === null ? '' : value, maxLength:60 });
  if (value === null) i.placeholder = 'Mixed';
  i.addEventListener('input', () => change(i.value));
  return i;
}
function textSection(cells) {
  const mode = common(cells.map(x => x.tm || 'text')), isNum = mode === 'number';
  panel.append(el('div', { className:'p-sub', textContent:'Text or number' }));
  const knob = el('span', { style:'position:absolute;top:2px;width:22px;height:22px;border-radius:50%;background:#fff;transition:left .15s;left:' +
                                  (mode === null ? '19px' : isNum ? '36px' : '2px') });
  const sw = el('button', { type:'button', title:isNum ? 'Number' : 'Text',
    style:'position:relative;flex:none;width:64px;height:30px;box-sizing:border-box;border-radius:15px;border:2px solid #fff;cursor:pointer;padding:0;background:' +
          (mode === null ? '#888' : isNum ? '#25c24a' : '#2f7bff'),
    onclick:() => { const to = isNum ? 'text' : 'number'; cells.forEach(x => { x.tm = to; }); save(); renderPanel(); } }, [knob]);
  panel.append(el('div', { className:'p-row', style:'align-items:center;gap:10px' }, [
    el('span', { textContent:'Text', style:'font-weight:800;color:#6fa8ff' }), sw,
    el('span', { textContent:'Number', style:'font-weight:800;color:#4be06e' })]));
  // only the one that is switched on shows: Text when it is on text, Number when it is on number (both if the blocks are mixed)
  if (mode !== 'number') panel.append(row('Text', textInput(common(cells.map(x => x.tt || '')), v => { cells.forEach(x => { x.tt = v; }); save(); })));
  if (mode !== 'text') {
    const n = number(common(cells.map(x => x.tn === undefined || x.tn === null ? '' : x.tn)) === '' ? null
                     : common(cells.map(x => x.tn)), -999999, 999999, 'any', v => { cells.forEach(x => { x.tn = v; }); save(); });
    if (common(cells.map(x => x.tn === undefined || x.tn === null)) === true) n.placeholder = '';
    panel.append(row('Number', n));
  }
  panel.append(row('Size', number(common(cells.map(x => x.ts || 100)), 20, 500, 10, v => { cells.forEach(x => { x.ts = v; }); save(); }),
                   el('span', { className:'p-or', textContent:'%' })));   // Jos (12 Nov): how big the words are
  panel.append(el('p', { className:'p-note', textContent:'Type something and the blue (or green) square goes away.' }));
}
/* Jos (12 Nov): a trigger's Repeat type.
   Once: it goes off the first time he touches it, and that's it.
   Each time he goes in: it plays once when he goes in; go out and in again and it plays once more.
   While he is inside: it plays over and over, every Interval seconds, and stops when he goes out. */
function repeatSection(c) {
  /* Jos (25 Nov): Set off by. Hero: like always. Group ID: only blocks with that group ID set it off (not the hero),
     so a trigger can follow the hero and go off when the snake touches it. */
  panel.append(el('div', { className:'p-sub', textContent:'Set off by' }));
  panel.append(row('Set off by', pick([['hero', 'Hero'], ['group', 'Group ID']], c.by || 'hero',
    v => { if (v === 'group') c.by = 'group'; else { delete c.by; delete c.byg; } save(); renderPanel(); })));
  if (c.by === 'group') panel.append(row('Group ID', stepper(c.byg || 0, v => { c.byg = v; save(); })));
  panel.append(el('div', { className:'p-sub', textContent:'Repeat type' }));
  panel.append(row('Repeat', pick([['once', 'Once'], ['enter', 'Each time he goes in'], ['inside', 'While he is inside']], c.rep || 'once',
    v => { c.rep = v; if (v === 'inside' && !c.repEvery) c.repEvery = 1; save(); renderPanel(); })));
  if (c.rep === 'inside') {
    panel.append(row('Interval', number(c.repEvery || 1, .1, 30, .1, v => { c.repEvery = v; save(); }),
                     el('span', { className:'p-or', textContent:'seconds' })));
    panel.append(el('p', { className:'p-note', textContent:'It plays straight away, then again every interval, until he goes out.' }));
  }
  if (c.rep === 'enter') {
    panel.append(el('p', { className:'p-note', textContent:'Go in: plays once. Go out and in again: plays once more.' }));
  }
}
let camPick = null;                              // the block whose spot is being chosen
function cameraSection(cells) {                   // Jos (9 Nov): works for one camera block or lots selected together
  cells = [].concat(cells);
  const c = cells[0], lots = cells.length > 1;
  panel.append(el('div', { className:'p-sub', textContent:'Camera' }));
  const spots = common(cells.map(x => x.cam ? x.cam.x + ',' + x.cam.y : ''));
  const where = lots && spots === null ? 'different spots' : c.cam ? 'column ' + (c.cam.x + 1) + ', row ' + (c.cam.y + 1) : 'not chosen yet';
  panel.append(row('Camera position', el('span', { className:'p-face', textContent:where }),
    el('button', { className:'p-cmd', textContent:c.cam || lots ? 'Choose again' : 'Choose', onclick:() => startCamPick(cells.map(x => x.id)) })));
  panel.append(toggle('Moving', common(cells.map(x => !!x.cmoving)), v => {
    cells.forEach(x => { x.cmoving = v; if (v) { x.cdir = x.cdir || 'right'; x.cspeed = x.cspeed || 3; } }); save(); renderPanel();
  }));
  if (cells.every(x => x.cmoving)) {
    panel.append(el('div', { className:'p-sub', textContent:'Camera moving' }));
    panel.append(row('Go', pick([['up', 'Up'], ['left', 'Left'], ['down', 'Down'], ['right', 'Right']], c.cdir || 'right',
                                v => { cells.forEach(x => { x.cdir = v; }); save(); })));
    panel.append(row('Speed', number(c.cspeed || 3, .5, 30, .5, v => { cells.forEach(x => { x.cspeed = v; }); save(); }),
                    el('span', { className:'p-or', textContent:'blocks a second' })));
    panel.append(toggle('If off screen, die', common(cells.map(x => !!x.coff)), v => { cells.forEach(x => { x.coff = v; }); save(); }));
  }
  if (T.cols <= viewW && T.rows <= viewH) {
    panel.append(el('p', { className:'p-note', textContent:'The camera only moves in a level bigger than one screen.' }));
  }
}
function startCamPick(ids) {
  camPick = { ids };
  closePanel();
  banner('Click the spot the camera should go to', [['Cancel', endCamPick]]);
}
function endCamPick(open) {
  const ids = (camPick && camPick.ids || []).filter(byId); camPick = null; hideBanner();
  if (ids.length > 1) openSelection(new Set(ids)); else if (ids.length) openPanel(ids[0]);
}

/* Jos (8 Nov): the hero has Jump power and Speed too, so you can set them right from the start.
   An Edit controls block changes them later in the level. */
/* Jos (12 Nov): a devil has a Jump power and a Speed, like the hero. They start at 3 blocks and regular speed (100). */
/* Jos (12 Nov): Attraction has two ways: Attraction type (Player, Anything, or a kind of block) and Attraction block (one block, by its number). */
function attractionSection(cells) {
  const how = common(cells.map(x => x.attm || (x.att !== undefined ? 'block' : 'type')));
  panel.append(row('Attraction', pick([['type', 'Attraction type'], ['block', 'Attraction block']], how,
                                      v => { cells.forEach(x => { x.attm = v; }); save(); renderPanel(); })));
  if (how === 'type') {
    const kinds = BLOCKS.filter(b => !['hero', 'startpos', 'devil'].includes(b.id) && blockAllowed(b.id)).map(b => [b.id, b.name]);
    panel.append(row('Attraction type =', pick([['player', 'Player'], ['anything', 'Anything']].concat(kinds),
                                               common(cells.map(x => x.atype || 'player')),
                                               v => { cells.forEach(x => { x.atype = v; }); save(); })));
    if (cells.some(x => x.atype === 'anything')) {
      panel.append(el('p', { className:'p-note', textContent:'Anything: it goes for the nearest block. With Destroy attraction on, it slowly destroys the board.' }));
    }
  } else if (how === 'block') {
    const nums = blockNumbers(), mine = new Set(cells.map(x => x.id));
    const opts = [['', 'Choose a block']];
    allBlocks().forEach(f => { if (!mine.has(f.c.id)) opts.push([String(f.c.id), 'Block ' + nums.get(f.c.id)]); });
    const sel = pick(opts, common(cells.map(x => x.att === undefined ? '' : String(x.att))),
                     v => { cells.forEach(x => { x.att = v === '' ? undefined : Number(v); }); showNums = false; save(); renderPanel(); });
    sel.addEventListener('focus', () => { showNums = true; });          // every block shows its number while you choose
    sel.addEventListener('blur', () => { showNums = false; });
    panel.append(row('Attraction block =', sel));
  }
}
function devilSection(cells) {
  panel.append(el('div', { className:'p-sub', textContent:'Movement' }));
  const view = common(cells.map(x => x.view || 'platformer'));
  panel.append(row('Movement', pick([['platformer', 'Platformer'], ['top', 'Top view']], view,
                                    v => { cells.forEach(x => { x.view = v === 'platformer' ? undefined : v; }); save(); renderPanel(); })));
  if (view !== 'top') panel.append(row('Jump power', number(common(cells.map(x => x.jumpH === undefined ? 3 : x.jumpH)), .5, 20, .5, v => { cells.forEach(x => { x.jumpH = v; }); save(); }),
                                       el('span', { className:'p-or', textContent:'blocks high' })));
  panel.append(row('Speed', number(common(cells.map(x => x.speed === undefined ? 100 : x.speed)), 10, 300, 10, v => { cells.forEach(x => { x.speed = v; }); save(); }),
                   el('span', { className:'p-or', textContent:'% (100 = regular)' })));
}
/* Jos (23 Nov): a little box with a number in it, and a left and right arrow. It can't go below 0. */
function stepper(value, change) {
  const box = el('span', { className:'stp-num', textContent:value === null ? '–' : String(value) });
  const by = d => { const v = Math.max(0, (value || 0) + d); if (v !== value) change(v); };
  return el('span', { className:'stp' }, [
    el('button', { className:'stp-arrow', textContent:'◀', title:'Down one', disabled:value === 0, onclick:() => by(-1) }), box,
    el('button', { className:'stp-arrow', textContent:'▶', title:'Up one', onclick:() => by(1) })]);
}
function tickLabel(label, on, change) {
  const box = el('input', { type:'checkbox', checked:!!on });
  if (on === null) box.indeterminate = true;
  box.addEventListener('change', () => change(box.checked));
  return el('label', { className:'tick' }, [box, el('span', { textContent:label })]);
}
function slideRow(cells, key, name, def, min, max, step, unit, withBox) {
  const v = common(cells.map(x => x[key] === undefined ? def : x[key]));
  const show = val => (Math.round(val * 100) / 100) + (unit ? ' ' + unit : '');
  const range = el('input', { type:'range', min, max, step, value:v === null ? def : v, className:'fol-slide' });
  const out = withBox ? el('input', { type:'number', min, max, step, value:v === null ? '' : v, className:'fol-box' })
                      : el('span', { className:'fol-val', textContent:v === null ? 'Mixed' : show(v) });
  const set = val => { val = Math.max(min, Math.min(max, val)); cells.forEach(x => { if (val === def) delete x[key]; else x[key] = val; }); clearTimeout(colSaveT); colSaveT = setTimeout(save, 250); return val; };
  range.addEventListener('input', () => { const val = set(parseFloat(range.value)); if (withBox) out.value = val; else out.textContent = show(val); });
  if (withBox) out.addEventListener('input', () => { const n = parseFloat(out.value); if (!isNaN(n)) range.value = set(n); });
  return el('div', { className:'fol-row' }, [el('span', { className:'fol-name', textContent:name }), range, out].concat(withBox && unit ? [el('span', { className:'p-or', textContent:unit })] : []));
}
/* Jos (26 Nov): the Shake block. Two buttons, you can only choose one: Automatic (it shakes from the start) or
   Touch (it shakes when the hero touches it). One slider, Strength: 1.00 to 10.00. The box beside it shows the number,
   and you can type in it up to 50: the secret hack. */
const SHAKE_DEF = 1, SHAKE_SLIDE = 10, SHAKE_MOST = 50;
function shakeSection(cells, name) {
  name = name || 'Shake';
  panel.append(el('div', { className:'p-sub', textContent:name }));
  const mode = common(cells.map(x => x.smode || 'auto'));
  panel.append(row(name, el('div', { className:'ldd-two' }, [['auto', 'Automatic'], ['touch', 'Touch']].map(([v, t]) =>
    el('button', { type:'button', textContent:t, className:mode === v ? 'on' : '',
                   onclick:() => { cells.forEach(x => { x.smode = v === 'auto' ? undefined : v; }); save(); renderPanel(); } })))));
  const two = n => (Math.round(n * 100) / 100).toFixed(2);
  // Jos (26 Nov): Glitch only: press I in the Strength box for ∞, and it does PLEASE STAND BY
  const glitch = name === 'Glitch', sInf = glitch && common(cells.map(x => !!x.sstrInf)) === true;
  const setSInf = on => { cells.forEach(x => { if (on) x.sstrInf = true; else delete x.sstrInf; }); save(); renderPanel(); };
  if (sInf) {
    panel.append(el('div', { className:'fol-row' }, [el('span', { className:'fol-name', textContent:'Strength' }),
      el('button', { className:'p-cmd', textContent:'∞', title:'Click to go back to a number', style:'font-size:1.2rem;min-width:3.2rem', onclick:() => setSInf(false) }),
      el('span', { className:'p-or', textContent:'PLEASE STAND BY' })]));
    shakeLength(cells, two);
    return;
  }
  const v = common(cells.map(x => x.sstr === undefined ? SHAKE_DEF : x.sstr));
  const range = el('input', { type:'range', min:1, max:SHAKE_SLIDE, step:.01, value:v === null ? SHAKE_DEF : Math.min(SHAKE_SLIDE, v), className:'fol-slide' });
  const box = el('input', { type:'number', min:1, max:SHAKE_MOST, step:.01, value:v === null ? '' : two(v), className:'fol-box' });
  if (v === null) box.placeholder = 'Mixed';
  const set = n => { n = Math.max(1, Math.min(SHAKE_MOST, n)); cells.forEach(x => { if (n === SHAKE_DEF) delete x.sstr; else x.sstr = n; });
                     clearTimeout(colSaveT); colSaveT = setTimeout(save, 250); return n; };
  range.addEventListener('input', () => { box.value = two(set(parseFloat(range.value))); });
  box.addEventListener('input', () => { const n = parseFloat(box.value); if (!isNaN(n)) range.value = Math.min(SHAKE_SLIDE, set(n)); });
  box.addEventListener('change', () => { const n = parseFloat(box.value); if (!isNaN(n)) box.value = two(Math.max(1, Math.min(SHAKE_MOST, n))); });
  if (glitch) {
    box.addEventListener('focus', () => say('Press I to turn it to infinity ∞'));
    box.addEventListener('keydown', e => { if (e.code !== 'KeyI') return; e.preventDefault(); e.stopPropagation(); setSInf(true); });
  }
  panel.append(el('div', { className:'fol-row' }, [el('span', { className:'fol-name', textContent:'Strength' }), range, box]));
  shakeLength(cells, two);
}
/* Jos (26 Nov): Length = how many seconds it shakes. The slider goes up to 10, the box takes any number,
   and pressing I in the box makes it infinity: it shakes for ever. Click the ∞ to go back to a number. */
const SHAKE_LEN = 1, SHAKE_LEN_SLIDE = 10;
function shakeLength(cells, two) {
  const inf = common(cells.map(x => !!x.slenInf));
  const setInf = on => { cells.forEach(x => { if (on) x.slenInf = true; else delete x.slenInf; }); save(); renderPanel(); };
  if (inf === true) {
    panel.append(el('div', { className:'fol-row' }, [el('span', { className:'fol-name', textContent:'Length' }),
      el('button', { className:'p-cmd', textContent:'∞', title:'Click to go back to a number', style:'font-size:1.2rem;min-width:3.2rem', onclick:() => setInf(false) }),
      el('span', { className:'p-or', textContent:'it shakes for ever' })]));
    return;
  }
  const v = common(cells.map(x => x.slen === undefined ? SHAKE_LEN : x.slen));
  const range = el('input', { type:'range', min:.1, max:SHAKE_LEN_SLIDE, step:.01, value:v === null ? SHAKE_LEN : Math.min(SHAKE_LEN_SLIDE, v), className:'fol-slide' });
  const box = el('input', { type:'number', min:.1, step:.01, value:v === null ? '' : two(v), className:'fol-box' });
  if (v === null) box.placeholder = 'Mixed';
  const set = n => { n = Math.max(.1, n); cells.forEach(x => { if (n === SHAKE_LEN) delete x.slen; else x.slen = n; });
                     clearTimeout(colSaveT); colSaveT = setTimeout(save, 250); return n; };
  range.addEventListener('input', () => { box.value = two(set(parseFloat(range.value))); });
  box.addEventListener('input', () => { const n = parseFloat(box.value); if (!isNaN(n)) range.value = Math.min(SHAKE_LEN_SLIDE, set(n)); });
  box.addEventListener('change', () => { const n = parseFloat(box.value); if (!isNaN(n)) box.value = two(Math.max(.1, n)); });
  box.addEventListener('focus', () => say('Press I to turn it to infinity ∞'));
  box.addEventListener('keydown', e => { if (e.code !== 'KeyI') return; e.preventDefault(); e.stopPropagation(); setInf(true); });
  panel.append(el('div', { className:'fol-row' }, [el('span', { className:'fol-name', textContent:'Length' }), range, box,
                                                   el('span', { className:'p-or', textContent:'seconds' })]));
}
/* the Follow block's numbers, and what they start on */
const FOLLOW_DEF = { fdelay:0, fmax:3, fmatch:0, fstart:3, facc:0, ffric:0, fsteer:10, fease:0, frad:2, foff:0 };
function followPage2(cells) {
  panel.append(el('div', { className:'p-sub', textContent:'Speed and moving' }));
  panel.append(slideRow(cells, 'fdelay', 'Delay', 0, 0, 5, .1, 'seconds', true));
  panel.append(slideRow(cells, 'fmax', 'Max speed', 3, .5, 30, .5, 'blocks a second'));
  panel.append(slideRow(cells, 'fmatch', 'Match range', 0, 0, 10, .1, 'blocks'));
  panel.append(slideRow(cells, 'fstart', 'Start speed', 3, 0, 30, .5, 'blocks a second'));
  panel.append(slideRow(cells, 'facc', 'Acceleration', 0, 0, 50, .5, ''));
  panel.append(slideRow(cells, 'ffric', 'Friction', 0, 0, 10, .1, ''));
  panel.append(slideRow(cells, 'fsteer', 'Steer force', 10, .5, 20, .5, ''));
  panel.append(slideRow(cells, 'fease', 'Easing', 0, 0, 10, .1, 'blocks'));
  panel.append(el('p', { className:'p-note', textContent:'Delay: it goes where the block was that long ago. Match range: this close, it moves at the same speed as the block it follows. ' +
    'Start speed: how fast it starts. Acceleration: how fast it speeds up, up to Max speed (0 = Max speed straight away). Friction: slows it down. ' +
    'Steer force: how quickly it can turn. Easing: it slows down when it is this close.' }));
}
const heroList = () => allBlocks().filter(f => f.c.t === 'hero');      // Hero 1 is the top-left one, like the camera
/* Jos (23 Nov): the Follow block: Target ID follows Follow ID. Tick Hero and it follows the hero instead. */
function followSection(cells) {
  const upByOne = key => el('button', { className:'p-cmd', textContent:'Up by one', title:'Drag over blocks with group IDs, then the Follow blocks, in order',
                                        onclick:() => startFollowOrder(key, cells.map(x => x.id)) });   // Jos (25 Nov)
  const set = (k, v) => { cells.forEach(x => { if (v === 0 || v === false) delete x[k]; else x[k] = v; }); save(); renderPanel(); };
  const tid = common(cells.map(x => x.ftid || 0)), fid = common(cells.map(x => x.ffid || 0));
  const hero = common(cells.map(x => !!x.fhero)), fx = common(cells.map(x => !!x.fx)), fy = common(cells.map(x => !!x.fy));
  const thero = common(cells.map(x => !!x.fthero)), plus = common(cells.map(x => !!x.fplus));
  panel.append(el('div', { className:'p-sub', textContent:'Follow' }));
  // Jos (25 Nov): Hero is underneath Target ID (the hero gets moved) and underneath Follow ID (it goes to the hero).
  // + Hero, beside Follow ID: it goes to the blocks with the Follow ID AND the hero. Only when Follow ID is a block, not Hero.
  const plusBtn = el('button', { type:'button', className:'p-cmd fol-plus' + (plus ? ' on' : ''), textContent:'+ Hero', disabled:!!hero,
                                 title:hero ? 'Untick Hero to use + Hero' : 'Follow the blocks with the Follow ID and the hero',
                                 onclick:() => set('fplus', !plus) });
  const cols = el('div', { className:'fol-cols' }, [
    el('div', { className:'fol-col' }, [el('div', { className:'fol-label', textContent:'Target ID' }),
      thero ? el('span', { className:'stp-hero', textContent:'Hero' }) : stepper(tid, v => set('ftid', v)), thero ? null : upByOne('ftid'),
      tickLabel('Hero', thero, v => set('fthero', v))].filter(Boolean)),
    el('div', { className:'fol-col' }, [el('div', { className:'fol-label', textContent:'Follow ID' }),
      el('div', { className:'fol-idrow' }, [hero ? el('span', { className:'stp-hero', textContent:'Hero' }) : stepper(fid, v => set('ffid', v)), plusBtn]),
      hero ? null : upByOne('ffid'),
      tickLabel('Hero', hero, v => { cells.forEach(x => { if (v) { x.fhero = true; delete x.fplus; } else delete x.fhero; }); save(); renderPanel(); })].filter(Boolean))
  ]);
  panel.append(cols);
  panel.append(el('div', { className:'fol-ticks' }, [
    tickLabel('X only', fx, v => { cells.forEach(x => { if (v) { x.fx = true; delete x.fy; } else delete x.fx; }); save(); renderPanel(); }),
    tickLabel('Y only', fy, v => { cells.forEach(x => { if (v) { x.fy = true; delete x.fx; } else delete x.fy; }); save(); renderPanel(); })
  ]));
  const heroes = heroList();
  if ((hero || plus) && heroes.length > 1) {
    panel.append(el('p', { className:'p-note', textContent:'Each hero has a number on it. Tick the heroes to follow. None ticked = the nearest hero.' }));
    const fh = cells[0].fh || [];
    panel.append(el('div', { className:'fol-ticks' }, heroes.map((f, i) => tickLabel('Hero ' + (i + 1), fh.includes(f.c.id), v => {
      cells.forEach(x => { const now = new Set(x.fh || []); if (v) now.add(f.c.id); else now.delete(f.c.id); x.fh = [...now]; if (!x.fh.length) delete x.fh; });
      save(); renderPanel();
    }))));
  }
  const rot = common(cells.map(x => !!x.frot));
  panel.append(el('div', { className:'fol-ticks' }, [tickLabel('Rotate around', rot, v => {
    cells.forEach(x => { if (v) x.frot = true; else delete x.frot; }); save(); renderPanel(); })]));      // Jos (23 Nov)
  if (rot) panel.append(slideRow(cells, 'frad', 'Distance away', 2, .5, 10, .1, 'blocks'));
  panel.append(slideRow(cells, 'foff', 'Offset', 0, 0, 10, .1, 'blocks'));
  const n = id => allBlocks().filter(f => (f.c.g || []).includes(id)).length;
  const what = (thero ? 'The hero follows ' : (tid === null ? 'Blocks with the Target ID' : 'Blocks with group ID ' + tid) + ' follow ') +
               (hero ? 'the hero' : (fid === null ? 'blocks with the Follow ID' : 'blocks with group ID ' + fid) + (plus ? ' and the hero' : '')) +
               (fx ? ', left and right only.' : fy ? ', up and down only.' : '.') +
               (rot ? ' When it gets there, it goes round and round it.' : '') + ' The green arrow → has speed and moving.';
  panel.append(el('p', { className:'p-note', textContent:what }));
  if (!thero && tid !== null && !n(tid)) panel.append(el('p', { className:'p-note', textContent:'No blocks have group ID ' + tid + ' yet. Select them, then press Group ID at the bottom.' }));
}
function heroSection(c) {
  panel.append(el('div', { className:'p-sub', textContent:'Running and jumping' }));
  panel.append(row('Jump power', number(c.jumpH === undefined ? JUMP_H : c.jumpH, .5, 20, .5, v => { c.jumpH = v; save(); }),
                   el('span', { className:'p-or', textContent:'blocks high' })));
  panel.append(row('Speed', number(c.speed === undefined ? 100 : c.speed, 10, 300, 10, v => { c.speed = v; save(); }),
                   el('span', { className:'p-or', textContent:'% (100 = normal)' })));
  /* Jos (25 Nov): Platformer or Top view, like the devil. Top view: no gravity, the arrows move him up, down, left and right */
  panel.append(row('Movement', pick([['platformer', 'Platformer'], ['top', 'Top view']], c.view || 'platformer',
                                    v => { c.view = v === 'top' ? 'top' : undefined; save(); renderPanel(); })));
  /* Jos (8 Nov): which way gravity pulls him from the start */
  if (c.view !== 'top') panel.append(row('Set gravity', pick(GNAMES, c.gravity || 'down', v => { c.gravity = v === 'down' ? undefined : v; save(); })));
}

function linksSection(c) {
  panel.append(el('div', { className:'p-sub', textContent:'Connected blocks' }));
  const links = c.links || [];
  if (!links.length) {
    panel.append(el('p', { className:'p-note', textContent:'Use 🔗 Trigger to block to connect this to blocks.' }));
  }
  links.forEach(l => {
    const t = byId(l.id);
    if (!t) return;
    const card = el('div', { className:'p-card p-go', title:'Go to this block',
                             onclick:() => openPanel(l.id) });
    card.addEventListener('mouseenter', () => { hoverLink = l.id; });
    card.addEventListener('mouseleave', () => { hoverLink = null; });
    card.append(el('div', { className:'p-card-top' }, [
      el('span', { textContent:'→ ' + NAME[t.c.t] }),
      el('button', { className:'p-x', textContent:'✕', title:'Disconnect',
                     onclick:e => { e.stopPropagation(); c.links = c.links.filter(k => k !== l); save(); renderPanel(); } })
    ]));
    panel.append(card);
  });
  if (links.length) {
    panel.append(el('p', { className:'p-note', textContent:'Click a connected block to Add what it does.' }));
  }
}
/* Jos: the Add goes in the connected block, not in the trigger */
function triggersSection(c) {
  const from = linksTo(c.id);
  if (!from.length) return;
  panel.append(el('div', { className:'p-sub', textContent:'Connected triggers' }));
  const copying = copyFrom && copyFrom.id === c.id;
  from.forEach(f => {
    const l = f.l;
    const card = el('div', { className:'p-card' });
    const picking = actPick && actPick.link === l;
    card.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); startActPick(l); });   // Jos (12 Nov): right-click: tick actions to copy or paste
    card.addEventListener('mouseenter', () => { hoverLink = f.c.id; });
    card.addEventListener('mouseleave', () => { hoverLink = null; });
    card.append(el('div', { className:'p-card-top' }, [
      el('span', { textContent:'← ' + NAME[f.c.t] }),
      el('button', { className:'p-x', textContent:'✕', title:'Disconnect',
                     onclick:() => { f.c.links = f.c.links.filter(k => k !== l); save(); renderPanel(); } })
    ]));
    if (copying && copyFrom.l !== l) tickBox(card, l);
    card.append(row('Delay', number(l.delay || 0, 0, 30, .1, v => { l.delay = v; save(); }),
                    el('span', { className:'p-or', textContent:'seconds' })));
    l.actions = l.actions || [];
    const steps = f.c.t === 'repeater';          // a repeating trigger's actions are steps: numbered, and you drag them into order
    if (steps) card.append(el('p', { className:'p-note', textContent:'Steps: they go one after another, then start again, over and over. Drag ⠿ to change the order.' }));
    l.actions.forEach((a, j) => {
      const box = actionBox(l, a, j, c, save, steps);
      if (picking) {                                       // tick boxes while Copy / Paste actions is on
        const tick = el('input', { type:'checkbox', checked:actPick.ticked.has(j) });
        tick.addEventListener('change', () => { if (tick.checked) actPick.ticked.add(j); else actPick.ticked.delete(j); });
        box.prepend(el('label', { className:'p-row', style:'gap:8px;align-items:center;cursor:pointer;font-weight:800' },
                       [tick, el('span', { textContent:'Copy this one' })]));
      }
      card.append(box);
    });
    card.append(el('button', { className:'p-add', textContent:'+ Add',
                               onclick:() => { l.actions.push({ do:'' }); save(); renderPanel(); } }));
    // Jos's editor command: choose which other triggers connected to this block do what this one does
    if (editorOn && from.length > 1 && !copying) copyButton(card, { id:c.id, l });
    if (copying && copyFrom.l === l) copySource(card);
    panel.append(card);
  });
  // only this block's connections change, and their delays stay as they are
  if (copying) copyBar(() => copyFrom.to.forEach(o => { o.actions = JSON.parse(JSON.stringify(copyFrom.l.actions)); }));
}
/* the pieces of Do same with other triggers, for one block and for lots of blocks */
function copyButton(card, from) {
  card.append(el('button', { className:'p-cmd', textContent:'🛠 Do same with other triggers',
                             onclick:() => { copyFrom = Object.assign({ to:new Set() }, from); renderPanel(); } }));
}
function copySource(card) {
  card.classList.add('p-copying');
  card.append(el('p', { className:'p-note', textContent:'Tick the ones that should do the same as this one, then click Done.' }));
}
function tickBox(card, item) {      // Jos: a tick box on every other one
  const box = el('input', { type:'checkbox', checked:copyFrom.to.has(item) });
  box.addEventListener('change', () => { if (box.checked) copyFrom.to.add(item); else copyFrom.to.delete(item); });
  card.append(el('label', { className:'p-tick' }, [box, el('span', { textContent:'Do the same' })]));
}
function copyBar(done) {
  panel.append(el('div', { className:'p-copybar' }, [
    el('button', { className:'p-cmd', textContent:'Done', onclick:() => {
      const n = copyFrom.to.size;
      done();
      copyFrom = null; save(); renderPanel();
      say(n ? n + (n === 1 ? ' does' : ' do') + ' the same now' : 'Nothing was ticked');
    } }),
    el('button', { className:'p-cmd p-cancel', textContent:'Cancel', onclick:() => { copyFrom = null; renderPanel(); } })
  ]));
}
/* Jos's editor command: the first one you connected waits 0 s, the next 1 s, the next 2 s…
   Click again: start from 1 s, then 2 s. Two clicks inside one second turn it off.
   The 1 can be changed, like 0.1: 0, 0.1, 0.2… */
let upLast = { id:null, at:0 }, upStep = +localStorage.getItem('jos-ldlc-upstep') || 1;
const round2 = v => Math.round(v * 100) / 100;
const secs = v => v + (v === 1 ? ' second' : ' seconds');
function upPattern(links) {         // { start, step } when the delays go up evenly, or null
  if (links.length < 2) return null;
  const d = links.map(l => l.delay || 0), start = d[0], step = round2(d[1] - d[0]);
  if (step <= 0) return null;
  return d.every((v, i) => v === Math.min(30, round2(start + i * step))) ? { start, step } : null;
}
function upOneButton(card, links, tr) {
  const pat = upPattern(links);
  const apply = (from, by) => { links.forEach((l, i) => { l.delay = Math.min(30, round2(from + i * by)); }); save(); };
  const label = p => p ? '⏱ Up ' + p.step + ' · starting from ' + secs(p.start) : '⏱ Up ' + secs(upStep) + ' each';
  card.append(row('⏱ Up by', number(pat ? pat.step : upStep, .1, 30, .1, v => {
    upStep = v;
    localStorage.setItem('jos-ldlc-upstep', v);
    if (upPattern(links)) apply(0, v);          // Jos: a new number starts again from 0 seconds
    btn.textContent = label(upPattern(links));
  }), el('span', { className:'p-or', textContent:'seconds' })));
  const btn = el('button', { className:'p-cmd', textContent:label(pat), onclick:() => {
    const now = performance.now(), twice = upLast.id === tr.id && now - upLast.at < 1000;
    upLast = { id:tr.id, at:twice ? 0 : now };
    const p = upPattern(links);
    if (twice) apply(0, 0);
    else if (p) apply(Math.min(30, round2(p.start + p.step)), p.step);
    else apply(0, upStep);
    renderPanel();
  } });
  card.append(btn);
  if (pat) card.append(el('p', { className:'p-note',
    textContent:'Click again to start ' + secs(pat.step) + ' later. Double-click to turn it off.' }));
}
/* Jos: lots of blocks connected to the same trigger: one card changes all of them */
function manyTriggersSection(cells) {
  const ids = new Set(cells.map(x => x.id)), groups = new Map();
  allBlocks().forEach(({ c }) => (c.links || []).forEach(l => {
    if (!ids.has(l.id)) return;
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c).push(l);
  }));
  if (!groups.size) return;
  panel.append(el('div', { className:'p-sub', textContent:'Connected triggers' }));
  const copying = copyFrom && copyFrom.many && groups.has(copyFrom.tr);
  groups.forEach((links, tr) => {
    const card = el('div', { className:'p-card' });
    card.addEventListener('mouseenter', () => { hoverLink = tr.id; });
    card.addEventListener('mouseleave', () => { hoverLink = null; });
    const count = links.length + (links.length < cells.length ? ' of ' + cells.length : '') + ' blocks';
    card.append(el('div', { className:'p-card-top' }, [
      el('span', { textContent:'← ' + NAME[tr.t] + ' · ' + count }),
      el('button', { className:'p-x', textContent:'✕', title:'Disconnect all of them',
                     onclick:() => { tr.links = tr.links.filter(k => !links.includes(k)); save(); renderPanel(); } })
    ]));
    if (copying && copyFrom.tr !== tr) tickBox(card, tr);
    card.append(row('Delay', number(common(links.map(l => l.delay || 0)), 0, 30, .1,
                                    v => { links.forEach(l => { l.delay = v; }); save(); }),
                    el('span', { className:'p-or', textContent:'seconds' })));
    if (editorOn) upOneButton(card, links, tr);
    const same = common(links.map(l => JSON.stringify(l.actions || [])));
    if (same === null) {
      card.append(el('p', { className:'p-note', textContent:'These blocks do different things, so they can\'t be changed together 😈' }));
      panel.append(card);
      return;
    }
    // change one copy, then give every block its own copy of it
    const g = { actions:JSON.parse(same) };
    const saved = () => { links.forEach(l => { l.actions = JSON.parse(JSON.stringify(g.actions)); }); save(); };
    g.actions.forEach((a, j) => card.append(actionBox(g, a, j, cells[0], saved)));
    card.append(el('button', { className:'p-add', textContent:'+ Add',
                               onclick:() => { g.actions.push({ do:'' }); saved(); renderPanel(); } }));
    if (editorOn && groups.size > 1 && !copying) copyButton(card, { many:true, tr });
    if (copying && copyFrom.tr === tr) copySource(card);
    panel.append(card);
  });
  // Jos: the ticked triggers do the same to these blocks (their delays stay as they are)
  if (copying) copyBar(() => {
    const src = groups.get(copyFrom.tr)[0].actions || [];
    copyFrom.to.forEach(tr => groups.get(tr).forEach(l => { l.actions = JSON.parse(JSON.stringify(src)); }));
  });
}
let dragStep = null;
function actionBox(link, a, j, target, saved = save, steps = false) {
  const box = el('div', { className:'p-action' });
  if (steps) {                                   // Jos: drag the steps to choose what goes first, second, and so on
    box.addEventListener('dragover', e => { if (dragStep && dragStep.link === link) { e.preventDefault(); box.classList.add('drop'); } });
    box.addEventListener('dragleave', () => box.classList.remove('drop'));
    box.addEventListener('drop', e => {
      e.preventDefault(); box.classList.remove('drop');
      if (!dragStep || dragStep.link !== link || dragStep.j === j) return;
      const [moved] = link.actions.splice(dragStep.j, 1);
      link.actions.splice(j, 0, moved);
      dragStep = null; saved(); renderPanel();
    });
  }
  const doList = [['', '—'], ['size', 'Change size'], ['move', 'Movement'], ['props', 'Change properties']];
  if (target.t === 'textblock') doList.push(['text', 'Change text/number']);   // Jos (12 Nov)
  if (target.t !== 'hero') doList.push(['tilt', 'Tilt']);                     // Jos (12 Nov): turn the block by an angle
  if (target.t !== 'hero') doList.push(['collision', 'Change collision']);    // Jos (12 Nov): turn Collision on or off, and who it stops
  box.append(row(steps ? 'Step ' + (j + 1) : 'Do', pick(doList,
    a.do, v => {
      a.do = v;
      if (v === 'text' && a.nmode === undefined) a.nmode = 'set';
      if (v === 'tilt' && a.tmode === undefined) { a.tmode = 'to'; a.deg = 90; a.secs = .5; }
      if (v === 'collision' && a.col === undefined) { a.col = true; a.ctype = 'all'; }
      if (v === 'size' && a.size === undefined) a.size = 2;
      if (v === 'move') { a.dir = a.dir || 'up'; a.n = a.n || 1; a.speed = a.speed || 1; }   // Jos: starts on up, 1, speed 1
      if (v === 'props' && !a.props) {
        const tp = props(target);
        a.props = {};
        (SWITCHES[target.t] || []).filter(k => k !== 'disguise').forEach(k => { a.props[k] = !!tp[k]; });
      }
      saved(); renderPanel();
    }),
    el('button', { className:'p-x', textContent:'🗑', title:'Remove',
                   onclick:() => { link.actions.splice(j, 1); saved(); renderPanel(); } })));
  if (steps) {
    const grip = el('span', { className:'p-grip', textContent:'⠿', title:'Drag to change the order', draggable:true });
    grip.addEventListener('dragstart', e => { dragStep = { link, j }; e.dataTransfer.setData('text/plain', 'step'); e.dataTransfer.effectAllowed = 'move'; });
    grip.addEventListener('dragend', () => { dragStep = null; document.querySelectorAll('.p-action.drop').forEach(b => b.classList.remove('drop')); });
    box.firstChild.prepend(grip);
  }
  if (steps && a.do) box.append(row('Wait after', number(a.wait || 0, 0, 30, .1, v => { a.wait = v; saved(); }),
                                    el('span', { className:'p-or', textContent:'seconds' })));   // Jos (9 Nov): a delay between every step
  if (a.do === 'size') box.append(row('New size', number(a.size, 0, 6, .5, v => { a.size = v; saved(); })));
  if (a.do === 'move') {
    box.append(row('Go', pick([['left', 'Left'], ['right', 'Right'], ['up', 'Up'], ['down', 'Down']], a.dir,
                              v => { a.dir = v; saved(); })));
    box.append(row('How many blocks', number(a.n, a.chSpeed ? 0 : 1, 31, 1, v => { a.n = v; saved(); })));
    box.append(row('Speed', number(a.speed, 1, 100, 1, v => { a.speed = v; saved(); })));   // Jos (21 Nov): up to 100
    /* Jos (12 Nov): when another trigger is also connected to this block, its Movement can Change speed: the block speeds up
       (or slows down) by this much, decimals too. The ordinary Go / How many blocks / Speed still work beside it. */
    if (linksTo(target.id).length > 1 || a.chSpeed) {
      box.append(toggle('Change speed', a.chSpeed, v => {
        a.chSpeed = v;
        if (v && a.speedBy === undefined) a.speedBy = 1;
        saved(); renderPanel();
      }));
      if (a.chSpeed) {
        box.append(row('Change speed by', number(a.speedBy === undefined ? 1 : a.speedBy, -50, 50, .1, v => { a.speedBy = v; saved(); }),
                       el('span', { className:'p-or', textContent:'blocks' })));
        box.append(el('p', { className:'p-note', textContent:'Put How many blocks on 0 to only change the speed.' }));
      }
    }
  }
  if (a.do === 'collision') {
    box.append(toggle('Collision', a.col, v => { a.col = v; saved(); renderPanel(); }));
    if (a.col) box.append(row('Type', pick([['all', 'All'], ['player', 'Only player'], ['devil', 'Only devil']], a.ctype || 'all', v => { a.ctype = v; saved(); })));
  }
  if (a.do === 'tilt') {
    box.append(row('Do', pick([['to', 'Tilt to'], ['by', 'Tilt by']], a.tmode || 'to', v => { a.tmode = v; saved(); })));
    box.append(row(a.tmode === 'by' ? 'By' : 'To', tiltNumber(a.deg === undefined ? 90 : a.deg, a.inf || 0, v => { a.deg = v; saved(); },
                                                              v => { if (v) { a.inf = v; if (!(a.secs >= 1)) a.secs = 2; } else delete a.inf; saved(); renderPanel(); }),
                   el('span', { className:'p-or', textContent:a.inf ? 'it keeps tilting forever' : 'degrees' })));
    box.append(row(a.inf ? 'One turn takes' : 'Takes', number(a.secs === undefined ? .5 : a.secs, a.inf ? .1 : 0, 30, .1, v => { a.secs = v; saved(); }),
                   el('span', { className:'p-or', textContent:'seconds' })));
  }
  if (a.do === 'text') {
    if (target.tm === 'number') {                // a number block: set it, or change it by some
      box.append(row('Do', pick([['set', 'Set number to'], ['add', 'Change number by']], a.nmode || 'set', v => { a.nmode = v; saved(); })));
      box.append(row(a.nmode === 'add' ? 'By' : 'To', number(a.num === undefined ? 0 : a.num, -999999, 999999, 'any', v => { a.num = v; saved(); })));
    } else {                                     // a text block: a new sentence, and a splash word
      box.append(row('New sentence', textInput(a.sentence === undefined ? '' : a.sentence, v => { a.sentence = v; saved(); })));
      box.append(toggle('Splash word', a.splash, v => { a.splash = v; saved(); }));
    }
  }
  if (a.do === 'props') {
    box.append(el('div', { className:'p-mini', textContent:'New properties' }));
    const keys = Object.keys(a.props || {});
    if (!keys.length) box.append(el('p', { className:'p-note', textContent:'This block has no properties to change.' }));
    keys.forEach(k => box.append(toggle(LABEL[k], a.props[k], v => { a.props[k] = v; tieBall(a.props, k, v); saved(); renderPanel(); })));
  }
  return box;
}

/* ---------- keys ---------- */
const keys = {};
addEventListener('keydown', e => {
  const typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
  if (play && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
  if (!play && !typing && e.code === 'Space') e.preventDefault();
  if (play && e.code === 'Escape') playAll ? setPaused(!paused) : stopTest();
  if (!play && !playAll && !typing) {
    if (tool === 'select' && sel.size && (e.code === 'Delete' || e.code === 'Backspace')) {
      e.preventDefault(); deleteSelected();
    }
    if (e.code === 'Escape' && zoomBoxEl) closeZoom();
    else if (e.code === 'Escape' && camPick) endCamPick();
    else if (e.code === 'Escape') { if (sel.size || linkFrom.length) setTool(tool); else closePanel(); }
    const secret = secretKey(e);
    if (e.code === 'KeyR' && !e.metaKey && !e.ctrlKey && !secret) turnKey();
  }
  keys[e.code] = true;
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { Object.keys(keys).forEach(k => { keys[k] = false; }); });

/* ---------- Jos: a secret word. Type "advanced" (or "editor") to show the advanced commands ----------
   (they were called editor commands until 8 Nov). A Beginner level keeps them off and an Advanced level keeps them on. */
const SECRETS = ['advanced', 'editor'];
let typed = '', editorOn = localStorage.getItem('jos-ldlc-editor') === '1';
let startPos = LDLC.read(LDLC.key('start', levelId));   // Jos's Start pos (each level has its own)
function saveStart() { if (playAll) return; localStorage.setItem(LDLC.key('start', levelId), JSON.stringify(startPos)); }
function showEditor() {
  document.getElementById('editorCmds').hidden = !editorOn;
  document.getElementById('shapeBtn').hidden = !editorOn;              // Jos (21 Nov): Crop and shape is only in Advanced
  if (!editorOn && tool === 'shape') setTool('cursor');
  document.querySelector('.block[data-id=startpos]').style.display = editorOn ? '' : 'none';
  if (!editorOn && chosen === 'startpos') { chosen = 'tile'; refreshButtons(); }
  // Jos: off means off on the blocks too: the editor buttons in their properties go (and a
  // half-done Do same with other triggers is cancelled)
  if (!editorOn) copyFrom = null;
  if (openId || openIds) renderPanel();
}
function secretKey(e) {             // true when this key finishes the secret word
  if (e.key.length !== 1 || e.metaKey || e.ctrlKey) return false;
  typed = (typed + e.key.toLowerCase()).slice(-8);
  if (!SECRETS.some(w => typed.endsWith(w))) return false;
  typed = '';
  if (difficulty !== 'regular') {
    say(difficulty === 'beginner' ? 'Advanced commands are off in a Beginner level' : 'Advanced commands stay on in an Advanced level');
    return true;
  }
  editorOn = !editorOn;
  localStorage.setItem('jos-ldlc-editor', editorOn ? '1' : '');
  showEditor();
  say(editorOn ? '🛠 Advanced commands on' : 'Advanced commands off');
  return true;
}
let editorPick = localStorage.getItem('jos-ldlc-pick') || 'out';
const pickBtns = document.querySelectorAll('#pickInOut button');
function showPick() { pickBtns.forEach(b => b.classList.toggle('on', b.dataset.pick === editorPick)); }
pickBtns.forEach(b => b.addEventListener('click', () => {
  editorPick = b.dataset.pick;
  localStorage.setItem('jos-ldlc-pick', editorPick);
  showPick();
}));
showPick();
document.getElementById('editorBtn').addEventListener('click', () => {
  const list = document.getElementById('editorList');
  list.hidden = !list.hidden;
});
showEditor();

/* ---------- TEST: play your own level ---------- */
const testBtn = document.getElementById('testBtn');
const deathsEl = document.getElementById('deaths');
let play = null, deaths = 0, bits = [], splashes = [];   // splashes: Jos (12 Nov) a word that pops up over a text block

testBtn.addEventListener('click', () => { play ? stopTest() : startTest(); testBtn.blur(); });

function startTest() {
  if (chomp) return;
  if (!find('hero')) { say('Put a Hero in first 😈'); return; }
  // the devil closes his mouth over the creator, and opens it onto your level
  startChomp(() => {
    deaths = 0;
    deathsEl.textContent = '💀 0';
    hideBanner();
    cpRespawn = null;
    spawn();
    play.state = 'intro';         // nothing moves until his mouth is open
    document.body.classList.add('testing');
    fit();
  }, letsGo);
}
function letsGo() {
  if (!play) return;
  play.state = 'play';
  if (play.things.some(t => t.t === 'coin' && t.pr.needed)) play.devil = { t:0, words:'A coin is hidden' };
}
/* PLAY: you got to the door, so the devil's mouth closes and opens onto the next level */
function nextPlay() {
  if (chomp) return;
  if (playOne) { startChomp(() => { location.href = 'levels.html'; }); return; }   // just one level: done
  startChomp(() => {
    levelId = nextLevel();
    applySize(levelId);
    grid = emptyGrid(); load(); loadEdges(); giveIds(); fixPortals();
    deaths = 0;
    deathsEl.textContent = '💀 0';
    bits = [];
    cpRespawn = null;
    spawn();
    play.state = 'intro';
    fit();
  }, letsGo);
}
/* when you play, every block becomes a thing that can move, grow and change */
function makeThings() {
  const list = [];
  for (let y = 0; y < T.rows; y++)
    for (let x = 0; x < T.cols; x++)
      stackAt(x, y).reverse().forEach(c => {     // the inside block first, so it's drawn behind
        if (c.t === 'hero') return;
        const pr = props(c);
        list.push({ id:c.id, t:c.t, x, y, w:1, h:1, pr, as:pr.disguise ? (c.as || 'tile') : null,
                    cam:c.cam, cmoving:c.cmoving, cdir:c.cdir, cspeed:c.cspeed, coff:c.coff,
                    tm:c.tm || 'text', tt:c.tt || '', tn:c.tn === undefined ? null : c.tn, ts:c.ts || 100, ctype:c.ctype, att:c.att, attm:c.attm, atype:c.atype, dtime:c.dtime === undefined ? 2 : c.dtime, view:c.view || 'platformer', djump:c.jumpH === undefined ? 3 : c.jumpH, dspeed:c.speed === undefined ? 100 : c.speed, dmax:c.dmax === undefined ? 3 : c.dmax, shape:c.shape || null, tilt:c.tilt || 0, spin:c.tiltInf ? c.tiltInf * 180 : 0, vis:c.vis === undefined ? 100 : c.vis, rep:c.rep || 'once', repEvery:c.repEvery || 1, by:c.by || 'hero', byg:c.byg || 0,
                    g:c.g || [], col:c.col, ftid:c.ftid || 0, ffid:c.ffid || 0, fhero:!!c.fhero, fplus:!!c.fplus, fthero:!!c.fthero, fx:!!c.fx, fy:!!c.fy, fh:c.fh || [], frot:!!c.frot, fset:Object.fromEntries(Object.keys(FOLLOW_DEF).map(k => [k, c[k] === undefined ? FOLLOW_DEF[k] : c[k]])),
                    smode:c.smode || 'auto', sstr:c.sstrInf ? Infinity : (c.sstr === undefined ? SHAKE_DEF : c.sstr),
                    slen:c.slenInf ? Infinity : (c.slen === undefined ? SHAKE_LEN : c.slen), shakeT:0, shakeGo:false,   // Jos (26 Nov): the Shake block   // Jos (23 Nov): group IDs, colour, and the Follow block
                    links:c.links || [], does:c.does || (c.controls ? [Object.assign({ do:'controls' }, c.controls)] : []), pair:c.pair, r:c.r || 0, way:c.way || 'up', out:c.out || '',
                    dx:0, dy:0 });
      });
  return list;
}
/* one hero's own numbers: where he is, how fast, which way gravity pulls him, his controls... (Jos: in an Advanced
   level there can be lots of heroes, and they all do the same thing: press left and every one of them goes left) */
function heroState(cell, at) {
  // Jos: the hero starts with the gravity he was given (down, up, left or right), his feet on that side of his square
  const gd = GDIRS[cell.gravity] ? cell.gravity : 'down', [bw, bh] = heroBox({ gdir:gd });
  const px = gd === 'left' ? at.x : gd === 'right' ? at.x + 1 - bw : at.x + (1 - bw) / 2;
  const py = gd === 'up' ? at.y : gd === 'down' ? at.y + 1 - bh : at.y + (1 - bh) / 2;
  return { hidden:!props(cell).visible, needed:!!props(cell).needed, inDoor:null, x:px, y:py, vx:0, vy:0, kx:0, ky:0, gdir:gd, ctlHere:new Set(),
           ground:false, face:1, walkT:0, on:null,
           jumpH:cell.jumpH === undefined ? JUMP_H : cell.jumpH, speedPct:cell.speed === undefined ? 100 : cell.speed,
           vis:cell.vis === undefined ? 100 : cell.vis, col:cell.col, hid:cell.id, g:cell.g || [], view:cell.view === 'top' ? 'top' : 'platformer' };
}
/* Jos (9 Nov): a checkpoint. Once the hero has touched it, every time he dies he starts again from it (until he touches another,
   or presses Restart, or stops the test). A new try builds everything fresh, so the checkpoint is told it is already green. */
let cpRespawn = null;                        // { level, id }
function activateCheckpoint(t) {
  t.on = true; t.struckAt = performance.now() / 1000;
  cpRespawn = { level:levelId, id:t.id, save:takeCheckpointSave() };
  for (let k = 0; k < 14; k++) {
    bits.push({ x:t.x + .5, y:t.y + .5, vx:(Math.random() - .5) * 8, vy:-2 - Math.random() * 6, life:.7, col:'#3dff6a' });
  }
}
/* Jos (12 Nov): a checkpoint saves ALL your progress: the coins you got, the triggers that went off, blocks that moved or grew,
   the other heroes, the hero's own gravity and controls. When you die you come back to exactly that, not a fresh level.
   Cloned together in one go, so things that point at each other (a hero waiting in a door) still point at the right copy. */
function takeCheckpointSave() {
  try {
    const p = play;
    return structuredClone({ things:p.things, later:p.later, coins:p.coins, others:p.others, devil:p.devil || null, device:p.device || null,
                             hero:{ gdir:p.gdir, controls:p.controls, jumpH:p.jumpH, speedPct:p.speedPct, face:p.face } });
  } catch (e) { console.warn('checkpoint could not save everything', e); return null; }
}
function loadCheckpointSave(s) {
  const d = structuredClone(s);
  d.things.forEach(t => { t.dx = 0; t.dy = 0; });
  play.things = d.things; play.later = d.later; play.coins = d.coins; play.others = d.others;
  if (d.devil) play.devil = d.devil;
  play.device = d.device;
  setGravity(play, d.hero.gdir);
  play.controls = d.hero.controls; play.jumpH = d.hero.jumpH; play.speedPct = d.hero.speedPct; play.face = d.hero.face;
}
function spawn() {
  // every try starts fresh: coins come back, traps reset (unless a checkpoint saved them)
  const h = find('hero'), at = !playAll && editorOn && startPos ? startPos : h;   // Jos: the Start pos wins (not in PLAY)
  // the first hero is `play` itself (his numbers sit beside the level's own); any others are in play.others
  const cpf = cpRespawn && cpRespawn.level === levelId ? byId(cpRespawn.id) : null, cpAt = cpf && cpf.c.t === 'checkpoint' ? cpf : null;
  play = Object.assign(heroState(h.c, cpAt || at),
         { fromHero:at === h, state:'play', timer:0, coins:0, things:makeThings(), later:[], cam:{ x:0, y:0, z:1, snap:3 } });
  play.others = allBlocks().filter(f => f.c.t === 'hero' && f.c.id !== h.c.id).map(f => heroState(f.c, f));
  { const [cw, ch] = heroBox(play); play.cam.x = play.x + cw / 2 - viewW / 2; play.cam.y = play.y + ch / 2 - viewH / 2; clampCam(play.cam); }
  if (cpAt && cpRespawn.save) loadCheckpointSave(cpRespawn.save);     // Jos: the checkpoint remembers everything
  play.byId = {};
  play.things.forEach(t => { play.byId[t.id] = t; });
  if (cpAt && play.byId[cpAt.c.id]) { const t = play.byId[cpAt.c.id]; t.on = true; t.struckAt = -1e9; }   // already fixed
}

const coinSound = new Audio('sounds/coin.wav');   // Jos's coin sound
function playCoin() {
  try { const s = coinSound.cloneNode(); s.play().catch(() => {}); } catch (e) {}
}
function stopTest() {
  if (chomp) return;
  // and the same on the way back: he closes over the level and opens onto the creator
  startChomp(() => {
    play = null; bits = []; splashes = [];
    deathsEl.textContent = '';
    document.body.classList.remove('testing');
    fit();
    if (tool === 'select') selectionBanner();
    if (tool === 'link') setTool('link');
  }, () => {                         // back in the creator, the devil's mouth open: anything waiting?
    if (afterTest) { const f = afterTest; afterTest = null; f(); }
  });
}

/* ---------- Send to Jos (Dad's idea). Only a level you have beaten can go ----------
   Grey until you get to the door in TEST, starting from the Hero. Change anything and it is grey
   again. Beat it and, back in the creator, it asks "Would you like to send it to Jos?". */
// var, not let: save() can run before this part of the file has
var afterTest = null;                // something to do once you are back in the creator
var wasReady = null;
function refreshSend() {
  const b = document.getElementById('sendBtn');
  if (!b || playAll) return;
  const ready = LDLC.beaten(levelId);
  b.classList.toggle('off', !ready);
  b.parentNode.querySelector('.tip').classList.toggle('show', !ready);   // grey: a bubble on hover
  if (ready && wasReady === false) {                 // it just lit up: a little bounce so you notice
    b.classList.remove('ready'); void b.offsetWidth; b.classList.add('ready');
  }
  wasReady = ready;
}
const levelName = () => (LDLC.list().find(x => x.id === levelId) || { name:'' }).name;
/* Jos (9 Nov): Copy link, next to Test. It works even if the level hasn't been sent: the whole level is inside the link.
   Open it on another device and it asks to add the level to My levels. From localhost the link goes to the real site. */
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); }
  catch (err) { const t = document.createElement('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); }
}
document.getElementById('copyLinkBtn').addEventListener('click', async e => {
  e.currentTarget.blur();
  const code = await LDLC.pack(levelId, levelName(), '');
  const local = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);
  await copyText((local ? 'https://rawsonvault.com/jos/ldlc/levels.html' : new URL('levels.html', location.href).href) + '#get=' + code);
  say('🔗 Link copied! Paste it on another device');
});
document.getElementById('copyCodeBtn').addEventListener('click', async e => {   // the code on its own: Paste level code on My levels takes it
  e.currentTarget.blur();
  await copyText(await LDLC.pack(levelId, levelName(), ''));
  say('📋 Code copied! Use Paste level code on My levels');
});
document.getElementById('sendBtn').addEventListener('click', e => {
  e.currentTarget.blur();
  if (play || chomp) return;
  if (!LDLC.beaten(levelId)) { say('You have to beat it in order to send it 😈'); return; }
  LDLCSend.open(levelId, levelName(), refreshSend);
});
function beatLevel() {
  save(); saveEdges();               // what gets sent is exactly what you just beat
  const fresh = !LDLC.beaten(levelId);
  LDLC.markBeaten(levelId);
  refreshSend();
  // the first time since a change: ask (Jos: no LEVEL COMPLETE while you play, so it waits till you're back)
  if (fresh) afterTest = () => LDLCSend.wellDone(levelId, levelName(), refreshSend);
}
document.getElementById('editBtn').addEventListener('click', e => { stopTest(); e.target.blur(); });
document.getElementById('restartBtn').addEventListener('click', e => {
  if (play && !chomp) { cpRespawn = null; spawn(); }   // Restart goes right back to the start
  e.target.blur();
});

/* ---------- Jos: a Needed coin on the board, and the devil pops up over the whole board.
   Words fade in: A coin is hidden. When you get the coin he comes back: Noooooo ---------- */
const DEVIL = { pop:.3, words:.45, gone:2.3, done:2.6 };
// what he says when you get a Needed coin: a different one each time (the first three are Jos's)
const DEVIL_WORDS = ['Noooooo', 'My door!', 'The coin!', 'Give it back!', 'Not fair!',
                     'How did you find it?!', 'That was MY coin!', 'Grrrrr!', 'Impossible!', 'Next time…'];
let lastWords = '';
function devilWords() {             // never the same one twice in a row
  const choices = DEVIL_WORDS.filter(w => w !== lastWords);
  return lastWords = choices[Math.floor(Math.random() * choices.length)];
}
function drawDevil(c, d) {
  const W = viewPx.w, H = viewPx.h, t = d.t;
  const back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;      // a bit too big, then settles
  const k = t < DEVIL.pop ? back(t / DEVIL.pop) : t > DEVIL.gone ? 1 - (t - DEVIL.gone) / (DEVIL.done - DEVIL.gone) : 1;
  c.save();
  c.translate(W / 2, H / 2); c.scale(k, k); c.translate(-W / 2, -H / 2);
  c.fillStyle = '#3a000c'; c.fillRect(0, 0, W, H);
  c.fillStyle = COL.tile;                                              // horns
  [[.2, 1], [.8, -1]].forEach(([hx, f]) => {
    c.beginPath();
    c.moveTo(W * hx - f * W * .07, H * .2);
    c.quadraticCurveTo(W * hx - f * W * .06, H * .06, W * hx - f * W * .1, H * .02);
    c.quadraticCurveTo(W * hx + f * W * .03, H * .08, W * hx + f * W * .03, H * .2);
    c.fill();
  });
  [W * .32, W * .68].forEach((ex, i) => devilEye(c, ex, H * .26, W * .13, i));
  const mx = W * .22, mw = W * .56, my = H * .74, mh = H * .16, n = 8, tw = mw / n;   // the grin
  c.fillStyle = '#000'; roundRect(c, mx, my, mw, mh, mh * .3); c.fill();
  c.fillStyle = '#f2f2f2';
  for (let i = 0; i < n; i++) {
    c.beginPath(); c.moveTo(mx + i * tw, my); c.lineTo(mx + (i + .5) * tw, my + mh * .45); c.lineTo(mx + (i + 1) * tw, my); c.fill();
    c.beginPath(); c.moveTo(mx + i * tw, my + mh); c.lineTo(mx + (i + .5) * tw, my + mh * .55); c.lineTo(mx + (i + 1) * tw, my + mh); c.fill();
  }
  // the words fade in, as wide as they can go
  c.globalAlpha = Math.max(0, Math.min(1, (t - DEVIL.words) / .4));
  c.font = "100px 'Fredoka One', cursive";
  const size = Math.min(H * .24, 100 * W * .8 / c.measureText(d.words).width);
  c.font = size + "px 'Fredoka One', cursive";
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.shadowColor = '#ff2a3d'; c.shadowBlur = 24;
  c.fillStyle = '#fff'; c.fillText(d.words, W / 2, H * .55);
  c.restore();
}

/* ---------- the devil's mouth: closes, blinks, opens. Whatever is behind it changes while it's shut ---------- */
const mouth = document.getElementById('mouth');
const mctx = mouth.getContext('2d');
const CHOMP = { close:0.4, blinkOff:0.65, blinkOn:0.8, open:1.0, done:1.55 };
let chomp = null;

function startChomp(whenShut, whenOpen) {
  chomp = { t:0, whenShut, whenOpen, shut:false };
  sizeMouth();
  mouth.style.display = 'block';
}
function chompStep(dt) {
  chomp.t += dt;
  if (!chomp.shut && chomp.t >= CHOMP.close) {
    chomp.shut = true;
    if (chomp.whenShut) chomp.whenShut();
  }
  drawMouth(chomp.t);
  if (chomp.t > CHOMP.done) {
    const whenOpen = chomp.whenOpen;
    chomp = null;
    mouth.style.display = 'none';
    if (whenOpen) whenOpen();
  }
}

function sizeMouth() {
  const dpr = window.devicePixelRatio || 1;
  mouth.width = innerWidth * dpr;
  mouth.height = innerHeight * dpr;
  mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
function devilEye(c, x, y, ew, flip) {
  const eh = ew * .55;
  c.save();
  c.translate(x, y);
  c.scale(flip ? -1 : 1, 1);                  // the right eye is the left one flipped
  c.shadowColor = '#ff2a3d'; c.shadowBlur = 30;
  c.fillStyle = '#ff2a3d';
  c.beginPath();                              // an angry eye: flat bottom, slanted top
  c.moveTo(-ew / 2, -eh * .25);
  c.lineTo(ew / 2, eh * .35);
  c.quadraticCurveTo(ew / 2, eh, 0, eh);
  c.quadraticCurveTo(-ew / 2, eh, -ew / 2, -eh * .25);
  c.fill();
  c.restore();
}
function drawMouth(t) {
  const W = innerWidth, H = innerHeight, c = mctx;
  c.clearRect(0, 0, W, H);
  const tooth = Math.max(40, W / 22), toothH = tooth * .9;
  const wide = H / 2 + toothH;              // jaws this far apart = off the screen
  let gap = 0;
  if (t < CHOMP.close) {                    // closing: slow, then SNAP shut
    const k = t / CHOMP.close;
    gap = (1 - k * k) * wide;
  } else if (t > CHOMP.open) {              // opening: slow, then the jaws fly apart
    const k = Math.min(1, (t - CHOMP.open) / (CHOMP.done - CHOMP.open));
    gap = k * k * wide;
  }
  const mid = H / 2;

  // the two halves of the face
  c.fillStyle = '#3a000c';
  c.fillRect(0, 0, W, mid - gap);
  c.fillRect(0, mid + gap, W, H - mid - gap);

  // the eyes sit on the top half and go up with it
  const eyesOn = t < CHOMP.blinkOff || t > CHOMP.blinkOn;
  if (eyesOn) [W * .32, W * .68].forEach((ex, i) => devilEye(c, ex, H * .26 - gap, W * .13, i));

  // white fangs on the edge of each jaw, biting together in the middle
  {
    c.fillStyle = '#f2f2f2';
    for (let x = -tooth; x < W + tooth; x += tooth) {
      c.beginPath();                          // top teeth point down
      c.moveTo(x, mid - gap);
      c.lineTo(x + tooth / 2, mid - gap + toothH);
      c.lineTo(x + tooth, mid - gap);
      c.fill();
      const bx = x + tooth / 2;               // bottom teeth sit in the gaps
      c.beginPath();
      c.moveTo(bx, mid + gap);
      c.lineTo(bx + tooth / 2, mid + gap - toothH);
      c.lineTo(bx + tooth, mid + gap);
      c.fill();
    }
  }
}
window.addEventListener('resize', sizeMouth);

/* ---------- portals come in pairs ----------
   Jos: like Marble Run Builder, a portal needs a partner. The 1st and 2nd portals you put
   down are a pair, then the 3rd and 4th. Delete one and its partner waits for a new one. */
function fixPortals() {
  const portals = allBlocks().map(f => f.c).filter(c => c.t === 'portal').sort((a, b) => a.id - b.id);
  portals.forEach(c => {
    const q = portals.find(o => o.id === c.pair);
    if (!q || q.pair !== c.id) c.pair = null;
  });
  let waiting = null;
  portals.forEach(c => {
    if (c.pair) return;
    if (waiting) { waiting.pair = c.id; c.pair = waiting.id; waiting = null; }
    else waiting = c;
  });
}
/* Jos: Show trigger connections, right under Show portal connections */
const triggerSwitch = document.getElementById('triggerLinks');
try { triggerSwitch.checked = localStorage.getItem('jos-ldlc-trigger-links') === '1'; } catch (e) {}
triggerSwitch.addEventListener('change', () => {
  try { localStorage.setItem('jos-ldlc-trigger-links', triggerSwitch.checked ? '1' : '0'); } catch (e) {}
});
const portalSwitch = document.getElementById('portalLinks');
try { portalSwitch.checked = localStorage.getItem('jos-ldlc-portal-links') === '1'; } catch (e) {}
portalSwitch.addEventListener('change', () => {
  try { localStorage.setItem('jos-ldlc-portal-links', portalSwitch.checked ? '1' : '0'); } catch (e) {}
});

/* ---------- playing: blocks move, grow and change when a trigger fires ---------- */
function boxesTouch(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}
function touching(x, y, w, h, fn) {
  for (const t of play.things) if (!t.gone && !t.aired && thingTouch(x, y, w, h, t)) fn(t);
}
/* Jos (25 Nov): put an air block inside a block and that block turns into air. It is still there, but the air is in front
   of it, and it does nothing: no collision, not deadly, nothing happens when you touch it. The air can move (Follow), and
   whatever block it is over turns into air (the middle of the block has to be inside the air). */
function airPass() {
  const airs = play.things.filter(t => t.t === 'air' && !t.gone && t.pr.action);
  play.things.forEach(t => {
    t.aired = t.t !== 'air' && airs.length > 0 &&
              airs.some(a => boxesTouch(t.x + t.w * .25, t.y + t.h * .25, t.w * .5, t.h * .5, a.x, a.y, a.w, a.h));
  });
}
/* Jos (21 Nov): a shaped block only touches you where its shape is, not its whole square */
function shapePoly(t) {
  if (!t._o) t._o = shapeOutline(t.shape);
  return t._o.map(([u, v]) => [t.x + u * t.w, t.y + v * t.h]);
}
function thingTouch(x, y, w, h, t) { return t.shape ? boxPoly(x, y, w, h, shapePoly(t)) : boxesTouch(x, y, w, h, t.x, t.y, t.w, t.h); }
function shapeSurface(t, x, w, top) {         // the highest top (or lowest bottom) of a shape under a box from x to x + w
  const poly = shapePoly(t); let best = null;
  for (let k = 0; k <= 6; k++) {
    const y = surfaceAt(poly, x + .01 + (w - .02) * k / 6, top);
    if (y !== null && (best === null || (top ? y < best : y > best))) best = y;
  }
  return best;
}
function fire(t) {
  if (t.fired) return;            // a trigger goes off once per try (a trigger's Repeat type can let it go off again)
  t.fired = true;
  fireLinks(t);
}
/* Jos (12 Nov): Repeat type, once a frame. t.hit = the hero was in the trigger last frame.
   Each time he goes in / While he is inside: when he goes out it is ready again. While he is inside: it plays every Interval. */
/* Jos (12 Nov): the devil. No real AI: each frame it walks toward what it is attracted to (you, or the block you chose).
   If a block is in its way it jumps. When it touches you, the screen goes grey and it laughs, and then you start again. */
const CHASER = { size:.8, speed:2.8, jump:3, caught:2.8 };      // a tiny bit slower than before; Jos (12 Nov): it jumps 3 blocks high
/* Jos (12 Nov): Collision has a Type: All, Only player or Only devil. A block with Collision on stops whoever its Type lets it stop. */
/* Jos (25 Nov): balls and devils use one ways too. Going from the old box to the new one, does it go through a one way
   the way it can't? Gives back which way it gets pushed (nx, ny) and where the line is (at), or null. */
function oneWayLine(t) {        // y or x, where the dashes are, and dir: going that way (+1 or -1) is stopped
  const r = t.r || 0, flip = t.way === 'down' ? -1 : 1;
  if (r === 0) return { y:true,  at:t.y + .1 * t.h, dir: 1 * flip };
  if (r === 2) return { y:true,  at:t.y + .9 * t.h, dir:-1 * flip };
  if (r === 1) return { y:false, at:t.x + .9 * t.w, dir:-1 * flip };
  return               { y:false, at:t.x + .1 * t.w, dir: 1 * flip };
}
function crossesLine(L, o, n, size) {   // going from o to n (a box that long), does it cross the line the way it can't?
  if (L.dir > 0) return n > o && o + size <= L.at + .01 && n + size > L.at;
  return n < o && o >= L.at - .01 && n < L.at;
}
function oneWayStop(ox, oy, nx, ny, w, h) {
  for (const t of play.things) {
    if (t.gone || t.aired || t.t !== 'oneway') continue;
    const L = oneWayLine(t);
    if (L.y) { if (nx + w > t.x && nx < t.x + t.w && crossesLine(L, oy, ny, h)) return { nx:0, ny:-L.dir, at:L.at }; }
    else if (ny + h > t.y && ny < t.y + t.h && crossesLine(L, ox, nx, w)) return { nx:-L.dir, ny:0, at:L.at };
  }
  return null;
}
function blocks(t, who) { return !t.aired && !!t.pr.collision && (!t.ctype || t.ctype === 'all' || t.ctype === who); }
function solidHit(x, y, w, h, d) { return play.things.some(t => !t.gone && blocks(t, 'devil') && thingTouch(x, y, w, h, t)) || (!!d && devilHit(d, x, y, w, h)); }
/* Jos (21 Nov): a devil's Collision switch. Turn it on and that devil bumps into other devils: they can't go inside each other.
   It can stand on top of another devil, and it jumps when one is in its way, the same as a block.
   Two devils that are already inside each other (one came out of a portal onto the other) can still move apart. */
function devilHit(d, x, y, w, h) {
  return play.things.some(o => o !== d && o.t === 'devil' && !o.gone && o.started && (d.pr.dcollide || o.pr.dcollide) &&
                               boxesTouch(x, y, w, h, o.x, o.y, o.w, o.h) && !boxesTouch(d.x, d.y, d.w, d.h, o.x, o.y, o.w, o.h));
}
/* What the devil is going after right now: a block (a thing in the level) or, with null, the player.
   Attraction type: Player, Anything, or a kind of block (it goes for the nearest one). Attraction block: one block you chose. */
function devilTarget(d, p) {
  const how = d.attm || (d.att !== undefined ? 'block' : 'type');
  if (how === 'block') { const m = d.att !== undefined ? p.byId[d.att] : null; return m && !m.gone ? m : null; }
  const type = d.atype || 'player';
  if (type === 'player') return null;
  const cur = d.goalId !== undefined ? p.byId[d.goalId] : null;
  if (cur && !cur.gone && d.look > 0) return cur;                    // it looks for the nearest one a few times a second, not every frame
  let best = null, far = 1e9;
  const cx = d.x + d.w / 2, cy = d.y + d.h / 2;
  for (const t of p.things) {
    if (t.gone || t.t === 'devil' || !t.pr.visible) continue;
    if (type !== 'anything' && t.t !== type && (t.as || t.t) !== type) continue;
    const dist = Math.hypot(t.x + t.w / 2 - cx, t.y + t.h / 2 - cy);
    if (dist < far) { far = dist; best = t; }
  }
  d.goalId = best ? best.id : undefined; d.look = .3;
  return best;
}
function updateDevils(dt) {
  const p = play, [hw, hh] = heroBox(p);
  for (const d of p.things) {
    if (d.t !== 'devil' || d.gone) continue;
    if (!d.started) {                           // a little smaller than its square, standing on the floor of it
      d.started = true; d.w = d.h = CHASER.size; d.x += (1 - CHASER.size) / 2; d.y += 1 - CHASER.size; d.vy = 0; d.ground = false;
    }
    d.look = (d.look || 0) - dt;
    if (d.pr.triggers) ballUse(d);                 // Jos (13 Nov): Go through portals and use triggers, like a ball
    const mark = d.pr.attraction !== false ? devilTarget(d, p) : null;
    const goal = mark ? { x:mark.x + mark.w / 2, y:mark.y + mark.h / 2 } : { x:p.x + hw / 2, y:p.y + hh / 2 };
    // at the edge of its block: it stops there, and if Destroy attraction is on, the block starts to go
    const atEdge = !!mark && boxesTouch(d.x - .1, d.y - .1, d.w + .2, d.h + .2, mark.x, mark.y, mark.w, mark.h);
    if (atEdge && d.pr.destroy) {
      const g = d.destroying && d.destroying.id === mark.id ? d.destroying : (d.destroying = { id:mark.id, t:0, puff:0 });
      g.t += dt; g.puff += dt;
      while (g.puff > .03) {                    // white particles coming out of the block while it is being destroyed
        g.puff -= .03;
        bits.push({ x:mark.x + Math.random() * mark.w, y:mark.y + Math.random() * mark.h, vx:(Math.random() - .5) * 3, vy:-1 - Math.random() * 3, life:.45, col:'#fff' });
      }
      if (g.t >= (d.dtime === undefined ? 2 : d.dtime)) {    // destroyed: the same white burst as when you die
        mark.gone = true; d.destroying = null; d.goalId = undefined; d.look = 0;
        for (let k = 0; k < 12; k++) bits.push({ x:mark.x + mark.w / 2, y:mark.y + mark.h / 2, vx:(Math.random() - .5) * 10, vy:-4 - Math.random() * 8, life:.9, col:'#fff' });
      }
    } else d.destroying = null;
    const spd = CHASER.speed * ((d.dspeed === undefined ? 100 : d.dspeed) / 100);
    const attracted = d.pr.attraction !== false && !atEdge;
    if (d.view === 'top') {                     // Top view: no gravity, it goes straight at its goal, even through the air
      const gx = goal.x - (d.x + d.w / 2), gy = goal.y - (d.y + d.h / 2), dist = Math.hypot(gx, gy), step = spd * dt;
      let nx = d.x, ny = d.y;
      if (attracted && dist > .15) { nx += gx / dist * step; ny += gy / dist * step; }
      nx = Math.max(0, Math.min(T.cols - d.w, nx)); ny = Math.max(0, Math.min(T.rows - d.h, ny));
      if (solidHit(nx, d.y, d.w, d.h, d) || oneWayStop(d.x, d.y, nx, d.y, d.w, d.h)) nx = d.x;
      if (solidHit(d.x, ny, d.w, d.h, d) || oneWayStop(d.x, d.y, d.x, ny, d.w, d.h)) ny = d.y;
      d.x = nx; d.y = ny; d.vy = 0;
    } else {                                    // Platformer: gravity, walks along blocks and jumps
      let dir = 0;
      if (attracted) { const dx = goal.x - (d.x + d.w / 2); dir = Math.abs(dx) < .15 ? 0 : Math.sign(dx); }
      d.vy = Math.min(T.maxFall, d.vy + T.gravity * dt);
      let nx = Math.max(0, Math.min(T.cols - d.w, d.x + dir * spd * dt)), blocked = false;
      if (solidHit(nx, d.y, d.w, d.h, d) || oneWayStop(d.x, d.y, nx, d.y, d.w, d.h)) { nx = d.x; blocked = true; }
      d.x = nx;
      const above = goal.y < d.y - 1.2 && Math.abs(goal.x - (d.x + d.w / 2)) < 2;
      if (d.ground && dir !== 0 && (blocked || above)) { d.vy = -Math.sqrt(2 * T.gravity * (d.djump === undefined ? CHASER.jump : d.djump)); d.ground = false; }
      const ny = d.y + d.vy * dt, ow = oneWayStop(d.x, d.y, d.x, ny, d.w, d.h);   // Jos (25 Nov): it lands on a one way too
      if (solidHit(d.x, ny, d.w, d.h, d)) { d.ground = d.vy > 0; d.vy = 0; }
      else if (ow) { d.y = ow.ny < 0 ? ow.at - d.h : ow.at; d.ground = ow.ny < 0; d.vy = 0; }
      else { d.y = ny; d.ground = false; }
    }
    const dv = p.device;                                         // holding the device: a devil that touches you dies instantly
    if (dv && p.state === 'play' && !p.hidden &&
        (boxesTouch(p.x, p.y, hw, hh, d.x + .1, d.y + .1, d.w - .2, d.h - .2) ||
         boxesTouch(p.x + hw / 2 + p.face * .55 - .25, p.y + hh * .45 - .25, .5, .5, d.x, d.y, d.w, d.h))) {
      d.gone = true; dv.used++;
      for (let k = 0; k < 14; k++) bits.push({ x:d.x + d.w / 2, y:d.y + d.h / 2, vx:(Math.random() - .5) * 9, vy:-3 - Math.random() * 6, life:.7, col:k % 2 ? '#ff3b3b' : '#fff' });
      if (dv.max !== null && dv.used >= dv.max) p.device = null;      // it can only kill so many, then it disappears and does not come back
      continue;
    }
    const upInAir = p.view === 'top' && p.glide;              // Jos (25 Nov): on a glider in top view he is up in the air: devils can't get him
    if (p.state === 'play' && !p.hidden && !upInAir && boxesTouch(p.x, p.y, hw, hh, d.x + .1, d.y + .1, d.w - .2, d.h - .2)) {
      p.state = 'caught'; p.caught = { t:0, d }; p.vx = p.vy = p.kx = p.ky = 0;       // gotcha
    }
  }
}
/* Jos (12 Nov): when the devil catches you the screen goes grey, and then the grey fades away again. The devil that got you is not grey: the same
   little guy tips back and looks up, with jagged lines out of his mouth and little Ha's, right where he stands. */
function caughtGrey(k) {                                            // how grey the screen is: 0 to 1, in and then out
  const t = k.t, end = CHASER.caught;
  return Math.min(1, t / .25) * Math.min(1, Math.max(0, (end - t) / 1.1));
}
function drawGrey(k) {
  const g = caughtGrey(k);
  if (g <= 0) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.filter = 'grayscale(' + g + ') brightness(' + (1 - .3 * g) + ')'; ctx.drawImage(cv, 0, 0); ctx.filter = 'none';
  ctx.restore();
}
function drawLaughingDevil(k) {                                     // in level space, so it is the same little guy, same size, same place
  const d = k.d, t = k.t, S = d.w * cell, cx = (d.x + d.w / 2) * cell, cy = (d.y + d.h / 2) * cell;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-.5 * Math.min(1, t / .2) + Math.sin(t * 22) * .05);   // tipped back, looking up, shaking with laughter
  ctx.font = Math.round(S * .82) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff';
  ctx.fillText('😈', 0, S * .04);
  ctx.strokeStyle = '#ffe14a'; ctx.lineWidth = Math.max(2, S * .07); ctx.lineJoin = 'miter'; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {                                     // jagged lines out of his mouth
    const a = -.5 + i * .5 + Math.sin(t * 14 + i) * .08, len = S * (.75 + .25 * ((Math.floor(t * 12) + i) % 3));
    ctx.beginPath(); ctx.moveTo(S * .08, S * .18);
    for (let q = 1; q <= 5; q++) ctx.lineTo(S * .08 + Math.cos(a) * len * q / 5 - (q % 2 ? 1 : -1) * S * .08 * Math.sin(a), S * .18 + Math.sin(a) * len * q / 5 + (q % 2 ? 1 : -1) * S * .08 * Math.cos(a));
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ['Ha!', 'ha', 'HA!', 'ha ha'].forEach((w, i) => {                // little Ha's float up and away from him
    const ph = (t * 1.3 + i * .27) % 1, x = cx + S * (.9 + i * .55) , y = cy - S * .5 - ph * S * 1.8;
    ctx.globalAlpha = Math.max(0, Math.min(1, (1 - ph) * 2)) * Math.min(1, t * 4);
    ctx.font = Math.round(S * (.5 + .12 * (i % 2))) + 'px "Fredoka One", Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = S * .1; ctx.lineJoin = 'round'; ctx.strokeStyle = '#12000a'; ctx.strokeText(w, x, y);
    ctx.fillStyle = '#fff'; ctx.fillText(w, x, y);
  });
  ctx.restore();
}
function triggerPass(dt) {
  play.things.forEach(t => {
    if (t.t !== 'trigger') return;
    if (t.hit) {
      t.wasIn = true;
      if (t.rep === 'inside') {
        t.acc = (t.acc || 0) + dt;
        if (t.acc >= (t.repEvery || 1)) { t.acc -= t.repEvery || 1; fireLinks(t); }
      }
    } else if (t.wasIn) {
      t.wasIn = false; t.acc = 0;
      if (t.rep === 'enter' || t.rep === 'inside') t.fired = false;
    }
    t.hit = false;
  });
}
/* Jos (25 Nov): a trigger set off by a group ID goes off when a block (or hero) with that group ID touches it */
function groupTriggers() {
  const heroes = [play].concat(play.others || []);
  play.things.forEach(t => {
    if (t.t !== 'trigger' || t.gone || t.by !== 'group' || !t.pr.action) return;
    const by = play.things.some(b => b !== t && !b.gone && !b.aired && b.g.includes(t.byg) && boxesTouch(b.x, b.y, b.w, b.h, t.x, t.y, t.w, t.h)) ||
               heroes.some(h => !h.inDoor && h.g.includes(t.byg) && boxesTouch(h.x, h.y, ...heroBox(h), t.x, t.y, t.w, t.h));
    if (by) { t.hit = true; fire(t); }
  });
}
function fireLinks(t) {
  t.links.forEach(l => {
    // Jos: a delay, so a trap can go off a bit after you cross the trigger
    if (l.delay > 0) play.later.push({ left:l.delay, l });
    else doLink(l);
  });
}
function applyAction(g, a) {
  if (a.do === 'size') g.grow = { from:g.w, to:a.size === undefined ? 1 : Math.max(0, Number(a.size) || 0), t:0 };   // Jos (21 Nov): size 0 = so small you can't see it
  if (a.do === 'move') {
    // a distance to travel, not a spot to reach, so it still works if it grows too
    const d = DIRS[a.dir || 'up'];
    if (a.chSpeed) {                                          // Jos (12 Nov): Change speed. The block keeps the new speed for later moves too
      const by = Number(a.speedBy) || 0;
      g.spd = (g.spd || 0) + by;
      if (g.move) g.move.v = Math.max(.05, g.move.v / T.moveSpeed + by) * T.moveSpeed;   // already moving: it speeds up right now
    }
    const n = a.n === undefined ? 1 : a.n;
    if (!a.chSpeed || n > 0) g.move = { dx:d[0], dy:d[1], left:n || 1, v:Math.max(.05, (a.speed || 1) + (g.spd || 0)) * T.moveSpeed };
  }
  if (a.do === 'props') g.pr = Object.assign({}, g.pr, a.props || {});
  if (a.do === 'collision') {                                  // Jos (12 Nov): Change collision: on or off, and who it stops
    g.pr = Object.assign({}, g.pr, { collision:!!a.col });
    if (a.col) g.ctype = a.ctype || 'all';
  }
  if (a.do === 'tilt' && a.inf) {                             // Jos (21 Nov): tilt to infinity: it starts turning and never stops
    g.tilting = null; g.spin = a.inf * 360 / Math.max(.1, Number(a.secs) || 2);
  } else if (a.do === 'tilt') {                                // Jos (12 Nov): it turns smoothly, to an angle or by an angle
    g.spin = 0;                                                // (a normal tilt stops an infinity one)
    const from = g.tilt || 0, deg = a.deg === undefined ? 90 : Number(a.deg) || 0;
    g.tilting = { from, to:a.tmode === 'by' ? from + deg : deg, t:0, d:Math.max(.01, a.secs === undefined ? .5 : Number(a.secs) || 0) };
  }
  if (a.do === 'text') {                                       // Jos (12 Nov): a word on a text block, a number on a number block; the wrong kind does nothing
    if (g.tm === 'number') {
      if (a.num !== undefined || a.nmode === 'add') g.tn = a.nmode === 'add' ? (g.tn || 0) + (Number(a.num) || 0) : (Number(a.num) || 0);
    } else if (a.sentence !== undefined && a.sentence !== '') {
      g.tt = a.sentence;
      if (a.splash) splashes.push({ text:a.sentence, x:g.x + g.w / 2, y:g.y, life:1.3 });
    }
  }
}
function doLink(l) {
  const g = play.byId[l.id];
  if (!g) return;
  (l.actions || []).forEach(a => applyAction(g, a));
}
/* Jos (8 Nov): the repeating trigger. Its steps are done one after another, in the order you put them, and then it starts
   again from the first, over and over. A step is done when its block has finished moving or growing. Each connected block
   goes round on its own. A Change properties step takes half a second, so a loop of only those doesn't flicker. */
function fireRepeat(t) {
  if (t.fired) return;
  t.fired = true;
  t.links.forEach(l => {
    if (l.delay > 0) play.later.push({ left:l.delay, l, loop:true });
    else startLoop(l);
  });
}
function startLoop(l) {
  const g = play.byId[l.id], steps = (l.actions || []).filter(a => a.do);
  if (!g || !steps.length) return;
  g.loop = { steps, i:0, wait:0 };
  nextStep(g);
}
function nextStep(g) {
  const L = g.loop, a = L.steps[L.i];
  L.i = (L.i + 1) % L.steps.length;
  applyAction(g, a);
  L.wait = (a.do === 'props' || a.do === 'collision' || a.do === 'text' ? .5 : 0) + (a.wait || 0);   // Jos (9 Nov): each step can Wait before the next one starts
}
/* Jos (23 Nov): the Follow block. Every block with the Target ID moves towards the nearest block with the Follow ID
   (or the nearest hero). X only: it only moves left and right. Y only: only up and down.
   Page 2 (the green arrow): Delay, Max speed, Match range, Start speed, Acceleration, Friction, Steer force, Easing.
   Rotate around: once it gets there it goes round and round, Distance away from it. Offset: it stays that far away. */
function followPass(dt) {
  play.ftime = (play.ftime || 0) + dt; const now = play.ftime;
  if (!play.fhist) play.fhist = new Map();
  const record = (key, x, y) => {                      // where each block it follows has been, for Delay
    let h = play.fhist.get(key); if (!h) { h = []; play.fhist.set(key, h); }
    if (!h.length || h[h.length - 1].t !== now) h.push({ t:now, x, y });
    while (h.length > 2 && now - h[1].t > 6) h.shift();
    return h;
  };
  const back = (h, delay) => { for (let i = h.length - 1; i >= 0; i--) if (h[i].t <= now - delay + 1e-9) return h[i]; return h[0]; };
  const speedOf = h => { const a = h[h.length - 2], b = h[h.length - 1]; return a ? { x:(b.x - a.x) / ((b.t - a.t) || 1), y:(b.y - a.y) / ((b.t - a.t) || 1) } : { x:0, y:0 }; };
  const go = new Map();
  const heroes = [play].concat(play.others || []);
  const byG = new Map();                               // every block, by its group IDs (so a giant snake isn't slow)
  play.things.forEach(t => { if (!t.gone) t.g.forEach(n => { if (!byG.has(n)) byG.set(n, []); byG.get(n).push(t); }); });
  const inGroup = (n, not) => (byG.get(n) || []).filter(t => t !== not);
  play.things.forEach(f => {
    if (f.t !== 'follow' || f.gone || !f.pr.action) return;
    const S = f.fset;
    // Jos (25 Nov): the hero can be moved too (Hero under Target ID, or a hero with the Target group ID)
    const heroLead = h => { const [bw, bh] = heroBox(h); return { key:h, cx:h.x + bw / 2, cy:h.y + bh / 2 }; };
    const chosenHeroes = heroes.filter(h => !h.hidden && !h.inDoor && (!f.fh.length || f.fh.includes(h.hid)));
    const movers = f.fthero ? heroes.filter(h => !h.inDoor)
      : inGroup(f.ftid, f).concat(heroes.filter(h => !h.inDoor && h.g.includes(f.ftid)));
    const leaders = f.fhero ? chosenHeroes.map(heroLead)
      : inGroup(f.ffid, f).map(t => ({ key:t, cx:t.x + t.w / 2, cy:t.y + t.h / 2, t }))
          .concat((f.fplus ? chosenHeroes : heroes.filter(h => !h.hidden && h.g.includes(f.ffid))).map(heroLead));   // + Hero
    leaders.forEach(L => { L.h = record(L.key, L.cx, L.cy); });
    movers.forEach(m => {
      const [mw, mh] = heroes.includes(m) ? heroBox(m) : [m.w, m.h];
      const mx = m.x + mw / 2, my = m.y + mh / 2;
      let best = null, far = Infinity;
      leaders.forEach(L => { if (L.key === m) return; const d = Math.hypot(L.cx - mx, L.cy - my); if (d < far) { far = d; best = L; } });
      if (!best) return;
      const P = back(best.h, S.fdelay), lx = P.x, ly = P.y, lv = speedOf(best.h);
      const ax = f.fy ? 0 : 1, ay = f.fx ? 0 : 1;        // X only / Y only
      const ux = mx - lx, uy = my - ly, ud = Math.hypot(ux, uy);
      const st = m.fst || (m.fst = { vx:0, vy:0, sp:S.fstart, orbit:false });
      // Rotate around: on the circle, it goes round and round
      if (f.frot && ax && ay) {
        const R = Math.max(.1, S.frad);
        if (st.orbit && Math.abs(ud - R) < .8) {
          const ang = Math.atan2(uy, ux) + Math.max(.5, S.fmax) / R * dt;
          const nx = lx + Math.cos(ang) * R, ny = ly + Math.sin(ang) * R;
          go.set(m, { x:nx - mx, y:ny - my }); st.vx = (nx - mx) / dt; st.vy = (ny - my) / dt; return;
        }
        st.orbit = false;
      }
      // where it is heading: right to it, or Offset away from it, or onto the circle for Rotate around
      const keep = f.frot && ax && ay ? Math.max(.1, S.frad) : S.foff;
      let tx = lx, ty = ly;
      if (keep > 0) { if (ud > 1e-6) { tx = lx + ux / ud * keep; ty = ly + uy / ud * keep; } else { tx = lx + keep; } }
      if (!ax) tx = mx; if (!ay) ty = my;
      const dx = tx - mx, dy = ty - my, dist = Math.hypot(dx, dy);
      if (f.frot && ax && ay && dist < .3) st.orbit = true;
      if (S.fmatch > 0 && dist <= S.fmatch) { st.vx = lv.x * ax; st.vy = lv.y * ay; }     // Match range: the same speed as it
      else if (dist < .01) { st.vx = st.vy = 0; st.sp = S.fstart; }
      else {
        st.sp = S.facc > 0 ? Math.min(S.fmax, st.sp + S.facc * dt) : S.fmax;           // Acceleration, from Start speed up to Max speed (0 = Max speed straight away)
        if (S.ffric > 0) st.sp *= Math.max(0, 1 - S.ffric * dt);                       // Friction
        let sp = st.sp;
        if (S.fease > 0 && dist < S.fease) sp = Math.min(sp, Math.max(.3, S.fmax * dist / S.fease));   // Easing: slower when it is close
        const wx = dx / dist * sp, wy = dy / dist * sp, k = Math.min(1, S.fsteer * dt);              // Steer force: how fast it can turn
        st.vx += (wx - st.vx) * k; st.vy += (wy - st.vy) * k;
      }
      let gx = st.vx * dt * ax, gy = st.vy * dt * ay;
      const g = Math.hypot(gx, gy);
      if (!(S.fmatch > 0 && dist <= S.fmatch) && g > dist && g > 0) { gx *= dist / g; gy *= dist / g; }   // never goes past where it's heading
      go.set(m, { x:gx, y:gy });
    });
  });
  return go;
}
function moveThings(dt) {
  const follow = play.state === 'play' ? followPass(dt) : null;
  [play].concat(play.others || []).forEach(h => { h.fgo = (follow && follow.get(h)) || null; });   // Jos (25 Nov): heroStep moves him, so he still bumps into blocks
  play.things.forEach(t => {
    const ox = t.x, oy = t.y;
    const fg = follow && follow.get(t);
    if (fg) { t.x += fg.x; t.y += fg.y; }
    if (t.grow) {
      t.grow.t += dt;
      const k = Math.min(1, t.grow.t / .25), s = t.grow.from + (t.grow.to - t.grow.from) * k;
      const mid = t.x + t.w / 2, bottom = t.y + t.h;        // it grows from its bottom middle
      t.w = t.h = s; t.x = mid - s / 2; t.y = bottom - s;
      if (k >= 1) t.grow = null;
    }
    if (t.spin) t.tilt = ((t.tilt || 0) + t.spin * dt) % 360;   // Jos (21 Nov): tilting to infinity
    if (t.tilting) {
      t.tilting.t += dt;
      const k = Math.min(1, t.tilting.t / t.tilting.d), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;   // slow, fast, slow
      t.tilt = t.tilting.from + (t.tilting.to - t.tilting.from) * e;
      if (k >= 1) { t.tilt = t.tilting.to; t.tilting = null; }
    }
    if (t.move) {
      const go = Math.min(t.move.left, t.move.v * dt);
      t.x += t.move.dx * go; t.y += t.move.dy * go;
      t.move.left -= go;
      if (t.move.left <= 0) t.move = null;
    }
    if (t.loop && !t.move && !t.grow && !t.tilting) { if (t.loop.wait > 0) t.loop.wait -= dt; else nextStep(t); }   // the wait only counts once the step has finished   // the next step of a repeating trigger
    t.dx = t.x - ox; t.dy = t.y - oy;
    if (t.ext !== undefined) { t.ext += dt; if (t.ext > .5) t.ext = undefined; }
    if (t.wait) { t.wait.t += dt; if (t.wait.t > DOOR_WAIT_END) t.wait = null; }
  });
}

/* Jos (8 Nov): gravity can point down (normal), up, left or right.
   Sideways, the hero falls along x, runs along y (← runs up, → runs down) and jumps away from the wall.
   He is turned so his feet are on the floor, which means his box is wide and short the other way. */
const GDIRS = { down:[0, 1], up:[0, -1], left:[-1, 0], right:[1, 0] };
const GANGLE = { down:0, up:Math.PI, left:Math.PI / 2, right:-Math.PI / 2 };
const GNAMES = [['down', 'Down'], ['up', 'Up'], ['left', 'Left'], ['right', 'Right']];
function heroBox(p) {                         // [width, height] of his box in the level
  return p.gdir === 'left' || p.gdir === 'right' ? [T.heroH, T.heroW] : [T.heroW, T.heroH];
}
function setGravity(p, dir) {                 // he turns round the middle of his box, and stops
  if (p.gdir === dir) return;
  const [w0, h0] = heroBox(p), cx = p.x + w0 / 2, cy = p.y + h0 / 2;
  p.gdir = dir;
  const [w1, h1] = heroBox(p);
  p.x = cx - w1 / 2; p.y = cy - h1 / 2;
  p.vx = p.vy = 0; p.kx = p.ky = 0; p.ground = false; p.on = null; p.dash = null;
}
/* an Edit controls block does what its Do list says, once, when he touches it */
function applyDoes(p, does) {
  does.forEach(a => {
    if (a.do === 'controls') p.controls = Object.assign({}, BLOCK_CONTROLS, { jumpH:undefined, speed:undefined }, a);
    if (a.do === 'gravity' && GDIRS[a.dir]) setGravity(p, a.dir);
  });
}

/* ---------- Jos's ball and hill (8 Nov) ----------
   A ball with Gravity on falls the way the hero falls, bounces and rolls down hills. Without Gravity it just sits
   there (a trigger's Movement still carries it, and when that is over it falls). Crush deadly: if it falls on his
   head he dies; touching his side or top does nothing, it just bounces off him. */
const BALL_R = .42, BALL_BOUNCE = .5, BALL_FALL = 30;
function rectPoly(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
function hillPoly(t) {                       // a slope: half a block, cut corner to corner
  const x = t.x, y = t.y, w = t.w, h = t.h, r = t.r || 0;
  if (r === 1) return [[x, y + h], [x + w, y + h], [x, y]];
  if (r === 2) return [[x, y], [x + w, y], [x, y + h]];
  if (r === 3) return [[x, y], [x + w, y], [x + w, y + h]];
  return [[x, y + h], [x + w, y + h], [x + w, y]];
}
/* does a circle touch a flat-sided shape? { nx, ny, depth }: push it that way, that far, to get it out */
function circlePoly(cx, cy, r, poly) {
  const n = poly.length; let mx = 0, my = 0;
  poly.forEach(q => { mx += q[0] / n; my += q[1] / n; });
  let dmin = Infinity, qx = 0, qy = 0, ex = 0, ey = 0, inside = true;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], abx = b[0] - a[0], aby = b[1] - a[1];
    const k = Math.max(0, Math.min(1, ((cx - a[0]) * abx + (cy - a[1]) * aby) / (abx * abx + aby * aby || 1e-9)));
    const px = a[0] + abx * k, py = a[1] + aby * k, d = Math.hypot(cx - px, cy - py);
    let nx = aby, ny = -abx; const l = Math.hypot(nx, ny) || 1e-9; nx /= l; ny /= l;
    if (nx * (a[0] - mx) + ny * (a[1] - my) < 0) { nx = -nx; ny = -ny; }       // pointing out, away from the middle
    if ((cx - a[0]) * nx + (cy - a[1]) * ny > 0) inside = false;
    if (d < dmin) { dmin = d; qx = px; qy = py; ex = nx; ey = ny; }
  }
  if (inside) return { nx:ex, ny:ey, depth:r + dmin };
  if (dmin >= r) return null;
  return { nx:(cx - qx) / (dmin || 1e-9), ny:(cy - qy) / (dmin || 1e-9), depth:r - dmin };
}
/* Jos (9 Nov): a ball with "Go through portals and use triggers" on sets off triggers, repeating triggers and buttons, and
   goes in one portal and comes out of its partner (on the Output side, or out of the bottom) */
function ballUse(b) {
  let inP = null;
  play.things.forEach(t => {
    if (t === b || t.gone || !t.pr.action) return;
    if (t.t === 'trigger' && t.by !== 'group' && boxesTouch(b.x, b.y, b.w, b.h, t.x, t.y, t.w, t.h)) fire(t);
    if (t.t === 'repeater' && boxesTouch(b.x, b.y, b.w, b.h, t.x, t.y, t.w, t.h)) fireRepeat(t);
    if (t.t === 'button') {
      const pb = turnBox([.14, .5, .72, .5], t.r);
      if (pb && boxesTouch(b.x, b.y, b.w, b.h, t.x + pb[0] * t.w, t.y + pb[1] * t.h, pb[2] * t.w, pb[3] * t.h)) { t.pressed = true; fire(t); }
    }
    if (t.t === 'portal' && boxesTouch(b.x, b.y, b.w, b.h, t.x + .2 * t.w, t.y + .2 * t.h, .6 * t.w, .6 * t.h)) inP = t;
  });
  if (!inP) { b.portalLock = null; return; }
  if (inP.id === b.portalLock) return;
  const out = play.byId[inP.pair];
  if (!out) return;
  const dir = out.out || 'down', d = DIRS[dir] || DIRS.down;
  b.x = out.x + (out.w - b.w) / 2 + d[0] * (out.w + b.w) / 2;
  b.y = out.y + (out.h - b.h) / 2 + d[1] * (out.h + b.h) / 2;
  if (b.t === 'devil') { b.vy = d[1] * (dir === 'down' ? 0 : T.portalSpit); b.ground = false; }   // Jos (13 Nov): a devil comes out of the partner portal too
  else { b.bvx = d[0] * (dir === 'down' ? 0 : T.portalSpit); b.bvy = d[1] * (dir === 'down' ? 0 : T.portalSpit); }
  b.portalLock = out.id;
}
function stepBalls(dt) {                     // true if one of them killed the hero
  const p = play, G = GDIRS[p.gdir], heroes = [p].concat(p.others || []);
  const balls = p.things.filter(t => t.t === 'ball' && !t.gone);
  if (!balls.length) return false;
  let killed = false;
  balls.forEach(b => {
    if (killed) return;
    if (b.pr.triggers) ballUse(b);
    if (!(b.pr.gravity || b.pr.crush) || b.move) { b.bvx = b.bvy = 0; return; }   // Crush deadly means Gravity too
    b.bvx = b.bvx || 0; b.bvy = b.bvy || 0;
    const r = BALL_R * b.w;
    let cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const shapes = p.things.filter(t => t !== b && !t.gone && t.w > .01 && t.h > .01 && blocks(t, 'ball') && t.t !== 'ball')
                           .map(t => t.shape ? shapePoly(t) : t.t === 'hill' ? hillPoly(t) : rectPoly(t.x, t.y, t.w, t.h));
    const STEPS = 4, h = dt / STEPS;
    const bounce = vn => -vn > 2 ? BALL_BOUNCE : 0;                    // a gentle landing doesn't bounce
    for (let k = 0; k < STEPS && !killed; k++) {
      b.bvx += G[0] * T.gravity * h; b.bvy += G[1] * T.gravity * h;
      const along = b.bvx * G[0] + b.bvy * G[1];
      if (along > BALL_FALL) { b.bvx -= G[0] * (along - BALL_FALL); b.bvy -= G[1] * (along - BALL_FALL); }
      const px = cx, py = cy;
      cx += b.bvx * h; cy += b.bvy * h;
      let nx0 = 0, ny0 = 0, touched = false;
      const ow = oneWayStop(px - r, py - r, cx - r, cy - r, 2 * r, 2 * r);   // Jos (25 Nov): one ways
      if (ow) {
        if (ow.ny) cy = ow.at + ow.ny * r; else cx = ow.at + ow.nx * r;
        const vn = b.bvx * ow.nx + b.bvy * ow.ny;
        if (vn < 0) { const e = bounce(vn); b.bvx -= (1 + e) * vn * ow.nx; b.bvy -= (1 + e) * vn * ow.ny; }
        nx0 = ow.nx; ny0 = ow.ny; touched = true;
      }
      // the edges of the level: solid ones are walls, the others let it fall out of the level
      const wall = (solid, over, nx, ny, fix) => {
        if (over) { if (solid) { fix(); const vn = b.bvx * nx + b.bvy * ny; if (vn < 0) { const e = bounce(vn); b.bvx -= (1 + e) * vn * nx; b.bvy -= (1 + e) * vn * ny; } nx0 = nx; ny0 = ny; touched = true; } }
      };
      wall(edges.left === 'solid',   cx - r < 0,        1, 0, () => { cx = r; });
      wall(edges.right === 'solid',  cx + r > T.cols, -1, 0, () => { cx = T.cols - r; });
      wall(edges.top === 'solid',    cy - r < 0,        0, 1, () => { cy = r; });
      wall(edges.bottom === 'solid', cy + r > T.rows,   0, -1, () => { cy = T.rows - r; });
      if (cx < -r || cx > T.cols + r || cy < -r || cy > T.rows + r) { b.gone = true; return; }
      for (const shape of shapes) {
        const hit = circlePoly(cx, cy, r, shape);
        if (!hit) continue;
        cx += hit.nx * hit.depth; cy += hit.ny * hit.depth;
        const vn = b.bvx * hit.nx + b.bvy * hit.ny;
        if (vn < 0) { const e = bounce(vn); b.bvx -= (1 + e) * vn * hit.nx; b.bvy -= (1 + e) * vn * hit.ny; }
        nx0 = hit.nx; ny0 = hit.ny; touched = true;
      }
      if (touched) {                                                   // a little rolling friction along what it touches
        const vn = b.bvx * nx0 + b.bvy * ny0, f = Math.max(0, 1 - .6 * h);
        b.bvx = nx0 * vn + (b.bvx - nx0 * vn) * f; b.bvy = ny0 * vn + (b.bvy - ny0 * vn) * f;
      }
      // the hero: crush him from above, or just bounce off him
      for (const hp of heroes) {
        const [hw, hh] = heroBox(hp), hit = circlePoly(cx, cy, r, rectPoly(hp.x, hp.y, hw, hh));
        if (!hit) continue;
        const onHead = hit.nx * -G[0] + hit.ny * -G[1] > .5, falling = b.bvx * G[0] + b.bvy * G[1];
        if (b.pr.crush && onHead && falling > 1.5) { die(); killed = true; return; }
        cx += hit.nx * hit.depth; cy += hit.ny * hit.depth;
        const rx = b.bvx - (hp.vx + hp.kx), ry = b.bvy - (hp.vy + hp.ky), vn = rx * hit.nx + ry * hit.ny;
        if (vn < 0) { b.bvx -= (1 + BALL_BOUNCE) * vn * hit.nx; b.bvy -= (1 + BALL_BOUNCE) * vn * hit.ny; }
      }
    }
    b.x = cx - b.w / 2; b.y = cy - b.h / 2;
  });
  return killed;
}

/* the camera: it follows the hero and is kept inside the level, until he touches a Camera position block:
   - a position chosen: the camera glides over to it and stays there
   - Moving: the camera slides the way the block says, at its speed (and if "If off screen, die" is on, he dies off the screen)
   - nothing chosen and not moving: the camera goes back to following him
   It only matters in a level bigger than the screen: in a smaller one the whole level is already on the screen. */
function applyCamera(p, t) {
  const c = p.cam;
  if (t.cmoving) { c.mode = 'moving'; c.dir = t.cdir || 'right'; c.speed = t.cspeed || 3; c.offDie = !!t.coff; }
  else if (t.cam) { c.mode = 'point'; c.tx = t.cam.x + .5; c.ty = t.cam.y + .5; c.offDie = false; }
  else { c.mode = 'follow'; c.offDie = false; }
}
function updateCam(dt) {
  const p = play, c = p && p.cam;
  if (!c) return;
  const all = [p].concat(p.others || []), inPlay = all.filter(h => !h.inDoor), heroes = inPlay.length ? inPlay : all;
  const centre = h => { const [w, ht] = heroBox(h); return [h.x + w / 2, h.y + ht / 2]; };
  if (c.mode === 'moving') {
    const d = DIRS[c.dir] || DIRS.right, z = c.z || 1;
    c.z = z + (1 - z) * Math.min(1, dt * 4);
    c.x += d[0] * c.speed * dt; c.y += d[1] * c.speed * dt;
    clampCam(c);
    if (c.offDie && p.state === 'play' && all.some(h => {
      const [x, y] = centre(h);
      return x < c.x || x > c.x + viewW / c.z || y < c.y || y > c.y + viewH / c.z;
    })) die();
    return;
  }
  let tz = 1, tx, ty;
  if (c.mode === 'point') {
    tx = c.tx; ty = c.ty;
  } else {
    // Jos (8 Nov): with no Camera position, the camera follows the hero (or heroes), and zooms out if they spread out,
    // so they are all on the screen
    const pts = heroes.map(centre), xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pad = 2.5;
    const zMin = Math.min(1, viewW / T.cols, viewH / T.rows);                       // the whole level on the screen
    tz = Math.max(zMin, Math.min(1, viewW / (x1 - x0 + 2 * pad), viewH / (y1 - y0 + 2 * pad)));
    tx = (x0 + x1) / 2; ty = (y0 + y1) / 2;
  }
  const snap = c.snap > 0;
  c.z = snap ? tz : (c.z || 1) + (tz - (c.z || 1)) * Math.min(1, dt * 4);
  const vw = viewW / c.z, vh = viewH / c.z;
  const f = snap ? 1 : Math.min(1, dt * (c.mode === 'point' ? 3 : 8));
  if (snap) c.snap--;
  c.x += (tx - vw / 2 - c.x) * f; c.y += (ty - vh / 2 - c.y) * f;
  clampCam(c);
}

/* Jos (26 Nov): your own blocks come alive when you TEST or PLAY: each one runs its code (from the Block creator).
   It moves the block, so the hero still bumps into it, and Deadly still gets him. Bouncy boots him up when he lands on it. */
const myKeys = new Set();
const MY_ENV = {
  get cols() { return T.cols; }, get rows() { return T.rows; }, keys:myKeys,
  hero:() => { const [w, h] = heroBox(play); return { x:play.x + w / 2 - .5, y:play.y + h - 1 }; },      // the square he is in
  touchingHero:s => { const [w, h] = heroBox(play); return !play.inDoor && boxesTouch(play.x, play.y, w, h, s.x - .02, s.y - .02, 1.04, 1.04); },
  heroOnGround:() => !!play.ground,
  send:msg => play.things.forEach(t => { if (t.mine) t.mine.message(msg); })
};
function myPass(dt) {
  const p = play;
  p.things.forEach(t => {
    if (!isMine(t.t) || (t.gone && !t.mine)) return;
    const m = LDLC_MY.byType[t.t];
    if (!m) return;
    if (!t.mine) { t.mine = LDLC_MY.Sprite(m, t.x, t.y, MY_ENV); t.mine.start('whenStart'); }
    const s = t.mine.sp;
    t.mine.step(dt);
    t.x = s.x; t.y = s.y;
    t.gone = s.gone;
    t.pr.visible = s.shown || !!s.dead;
    const b = m.props || {};
    if (b.bouncy && p.state === 'play' && !s.gone) {             // Bouncy: he lands on top and it boots him up
      const [w, h] = heroBox(p);
      if (p.ground && Math.abs(p.y + h - t.y) < .1 && p.x + w > t.x + .05 && p.x < t.x + .95) {
        const n = 1 + (b.bounce === undefined ? 50 : b.bounce) / 100 * 7;
        p.vy = -Math.sqrt(2 * T.gravity * n); p.ground = false; p.booted = true;
      }
    }
  });
}
const myKeyName = e => e.key === ' ' ? 'space' : e.key.startsWith('Arrow') ? e.key.slice(5).toLowerCase() + ' arrow' : e.key.toLowerCase();
addEventListener('keydown', e => {
  if (!play) return;
  const k = myKeyName(e);
  if (!myKeys.has(k)) { myKeys.add(k); play.things.forEach(t => { if (t.mine) t.mine.key(k); }); }
});
addEventListener('keyup', e => myKeys.delete(myKeyName(e)));
addEventListener('blur', () => myKeys.clear());
/* Jos (26 Nov): how much the screen shakes now: the strongest Shake block that is going.
   Automatic ones go from the start; Touch ones go when the hero touches them. Each one shakes for its Length. */
function shakePass(dt) {
  let most = 0, glitch = 0, standby = false;
  play.things.forEach(t => {
    if ((t.t !== 'shake' && t.t !== 'glitch') || t.gone || !t.pr.action) return;
    if (t.smode !== 'touch' && !t.shakeGo) { t.shakeT = t.slen; t.shakeGo = true; }   // Automatic: from the start
    if (!(t.shakeT > 0)) return;
    if (play.state !== 'intro') t.shakeT -= dt;                // Infinity minus a bit is still infinity: it never stops
    if (t.t === 'glitch') glitch = Math.max(glitch, t.sstr); else most = Math.max(most, t.sstr);
    if (t.t === 'glitch' && t.sstr === Infinity) standby = true;   // Jos (26 Nov): Strength ∞ = PLEASE STAND BY
  });
  play.standby = play.state !== 'intro' && standby;
  play.shakeNow = play.state === 'intro' ? 0 : most;
  play.glitchNow = play.state === 'intro' ? 0 : glitch;   // Jos (26 Nov): the Glitch block
}
/* Jos (26 Nov): the screen glitches. The red is pulled down and right, the blue up and left (like the block),
   and some strips of the screen jump sideways. A bigger Strength pulls them further and makes more strips.
   Over 10 it gets crazier and crazier, and at 50 it is glitching like mad: the picture jumps and stretches,
   chunks get torn off, it breaks into big blocky pixels, rows smear across, the colours flip, lines of colour, scan lines.
   (Jos: not fire. It should look like it's actually glitching.) */
let glitchCopy = null, glitchTint = null, glitchSmall = null;
function drawGlitch(str) {
  const W = cv.width, H = cv.height, px = cell * (window.devicePixelRatio || 1);
  if (!W || !H) return;
  if (!glitchCopy) { glitchCopy = document.createElement('canvas'); glitchTint = document.createElement('canvas'); }
  if (glitchCopy.width !== W || glitchCopy.height !== H) { glitchCopy.width = glitchTint.width = W; glitchCopy.height = glitchTint.height = H; }
  const g = glitchCopy.getContext('2d'), tc = glitchTint.getContext('2d');
  g.globalCompositeOperation = 'copy'; g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-over';
  const crazy = Math.max(0, Math.min(1, (str - 10) / 40));       // 0 up to Strength 10, 1 at 50
  // Jos (26 Nov): no flashing (epilepsy). The glitch only changes 3 times a second, the safe most for flashing.
  const tick = Math.floor(performance.now() / T.glitchEvery);
  const rnd = n => { const v = Math.sin(tick * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
  // Jos (26 Nov): the thin bits (strips, smeared rows, lines of colour) change 15 times a second, and are kept thin so it can't flash.
  // The big bits (the whole picture jumping, the red and blue, the torn chunks, the blocky pixels) stay at 3, so it still doesn't flash.
  const fast = Math.floor(performance.now() / T.glitchFast);
  const rndF = n => { const v = Math.sin(fast * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
  const split = str * T.glitchBy * px * (.6 + rnd(0) * .8);
  const one = (col, dx, dy) => {                                 // only the red (or blue) of the screen, moved
    tc.globalCompositeOperation = 'copy'; tc.drawImage(glitchCopy, 0, 0);
    tc.globalCompositeOperation = 'multiply'; tc.fillStyle = col; tc.fillRect(0, 0, W, H);
    tc.globalCompositeOperation = 'source-over';
    ctx.drawImage(glitchTint, dx, dy);
  };
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (crazy > 0) {                                               // the whole picture jumps and stretches, like a broken video
    const zx = 1 + crazy * (rnd(90) - .3) * .3, zy = 1 + crazy * (rnd(94) - .3) * .2;
    ctx.translate(W / 2 + (rnd(92) - .5) * crazy * W * .12, H / 2 + (rnd(93) - .5) * crazy * H * .12);
    ctx.scale(zx, zy); ctx.translate(-W / 2, -H / 2);
    ctx.fillStyle = '#000'; ctx.fillRect(-W, -H, W * 3, H * 3);
    ctx.drawImage(glitchCopy, 0, 0);
  }
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#00ff00'; ctx.fillRect(-W, -H, W * 3, H * 3);   // keep only the green
  ctx.globalCompositeOperation = 'lighter';
  one('#ff0000', split, split);                                  // red: down and right
  one('#0000ff', -split, -split);                                // blue: up and left
  ctx.globalCompositeOperation = 'source-over';
  const strips = Math.min(14 + Math.round(crazy * 40), 1 + Math.round(str * 2.5));
  for (let i = 0; i < strips; i++) {
    if (rndF(i * 3 + 1) < .35) continue;                          // not every strip, every time
    const y = rndF(i * 3 + 2) * H, h = Math.max(2, rndF(i * 3 + 3) * H * .06), dx = (rndF(i * 3 + 4) - .5) * 2 * str * T.glitchBy * 3 * px;
    ctx.drawImage(glitchCopy, 0, y, W, h, dx, y, W, h);
  }
  if (crazy > 0) {
    for (let i = 0; i < Math.round(crazy * 30); i++) {           // chunks torn off and pasted somewhere else
      const w = (.05 + rnd(200 + i) * .3) * W, h = (.03 + rnd(300 + i) * .2) * H;
      ctx.drawImage(glitchCopy, rnd(400 + i) * (W - w), rnd(500 + i) * (H - h), w, h, rnd(600 + i) * W - w / 2, rnd(700 + i) * H - h / 2, w, h);
    }
    if (!glitchSmall) glitchSmall = document.createElement('canvas');
    const sc = glitchSmall.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < Math.round(crazy * 10); i++) {           // big blocky pixels, where the video broke up
      const w = (.1 + rnd(1300 + i) * .35) * W, h = (.08 + rnd(1400 + i) * .3) * H, x = rnd(1500 + i) * (W - w), y = rnd(1600 + i) * (H - h);
      const k = 6 + Math.floor(rnd(1700 + i) * 20);              // how blocky
      glitchSmall.width = Math.max(1, Math.round(w / k)); glitchSmall.height = Math.max(1, Math.round(h / k));
      sc.drawImage(glitchCopy, x, y, w, h, 0, 0, glitchSmall.width, glitchSmall.height);
      ctx.drawImage(glitchSmall, 0, 0, glitchSmall.width, glitchSmall.height, x + (rnd(1800 + i) - .5) * w * .4, y, w, h);
    }
    for (let i = 0; i < Math.round(crazy * 8); i++) {            // a row of pixels smeared right across
      const y = rndF(1900 + i) * H, h = 2 + rndF(2000 + i) * H * .04;
      ctx.drawImage(glitchCopy, rndF(2100 + i) * W, y, 2, h, 0, y, W, h);
    }
    ctx.imageSmoothingEnabled = true;
    for (let i = 0; i < Math.round(crazy * 25); i++) {           // thin lines of pure colour, like a broken signal
      ctx.globalAlpha = .4 + rndF(2200 + i) * .6;
      ctx.fillStyle = ['#00ffff', '#ff00ff', '#00ff00', '#ffffff', '#000000', '#ff0000', '#0000ff'][Math.floor(rndF(2300 + i) * 7)];
      ctx.fillRect(rndF(2400 + i) * W * .5, rndF(2500 + i) * H, (.2 + rndF(2600 + i) * .8) * W, 1 + rndF(2700 + i) * H * .012);
    }
    ctx.globalAlpha = crazy * .35; ctx.fillStyle = '#000';       // scan lines
    for (let y = Math.floor(rnd(2800) * 4); y < H; y += 4) ctx.fillRect(0, y, W, 2);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}
/* Jos (26 Nov): a Glitch block with Strength ∞: the TV breaks. The screen turns into PLEASE STAND BY,
   and the PLEASE STAND BY glitches too, at Strength 1.00. It lasts for the Length, like any glitch. */
function drawStandby() {
  const W = cv.width, H = cv.height;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const bar = (cols, y, h) => cols.forEach(([c, w], i, a) => {
    const x0 = a.slice(0, i).reduce((n, q) => n + q[1], 0);
    ctx.fillStyle = c; ctx.fillRect(Math.floor(x0 * W), y, Math.ceil(w * W) + 1, h);
  });
  const s7 = 1 / 7;
  bar([['#c0c0c0', s7], ['#ffff00', s7], ['#00ffff', s7], ['#00ff00', s7], ['#ff00ff', s7], ['#ff0000', s7], ['#0000ff', s7]], 0, H * .7);
  bar([['#0000ff', s7], ['#131313', s7], ['#ff00ff', s7], ['#131313', s7], ['#00ffff', s7], ['#131313', s7], ['#c0c0c0', s7]], H * .7, H * .1);
  bar([['#00214c', 5 / 28], ['#ffffff', 5 / 28], ['#32006a', 5 / 28], ['#131313', 5 / 28], ['#090909', 1 / 21], ['#131313', 1 / 21], ['#1d1d1d', 1 / 21], ['#131313', s7]], H * .8, H * .2);
  const fs = Math.round(Math.min(W / 13, H / 7));
  ctx.font = '900 ' + fs + 'px Nunito, Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const tw = ctx.measureText('PLEASE STAND BY').width;
  ctx.fillStyle = '#000'; ctx.fillRect(W / 2 - tw / 2 - fs * .3, H * .38 - fs * .7, tw + fs * .6, fs * 1.4);
  ctx.fillStyle = '#fff'; ctx.fillText('PLEASE STAND BY', W / 2, H * .38);
  ctx.restore();
}function shakeOffset() {                     // in blocks. Strength 1 = a little wobble, 10 = big, 50 = an earthquake
  const s = play && play.shakeNow;
  if (!s) return [0, 0];
  const t = performance.now() / 1000, a = s * T.shakeBy;
  return [a * (Math.sin(t * 61) * .6 + Math.sin(t * 37 + 1) * .4), a * (Math.sin(t * 53 + 2) * .6 + Math.sin(t * 29 + 3) * .4)];
}
function step(dt) {
  const p = play;
  if (p.devil) {                  // everything waits while the devil is on the screen
    p.devil.t += dt;
    if (p.devil.t > DEVIL.done) p.devil = null;
    return;
  }
  moveThings(dt);
  airPass();
  shakePass(dt);
  if (p.state === 'intro') return;
  myPass(dt);
  if (p.state === 'dead') {
    p.timer -= dt;
    if (p.timer <= 0) spawn();
    return;
  }
  if (p.state === 'caught') {                         // Jos (12 Nov): the devil caught you: everything waits while he laughs
    p.caught.t += dt;
    if (p.caught.t > CHASER.caught) { p.state = 'play'; die(); }
    return;
  }
  if (p.state === 'won') {
    p.wonT += dt;
    if (p.wonT > DOOR.shut + DOOR.sink + 0.3) playAll ? nextPlay() : stopTest();   // Jos: no LEVEL COMPLETE message
    return;
  }

  updateDevils(dt);
  groupTriggers();
  triggerPass(dt);
  // delayed connections go off when their time is up
  p.later =p.later.filter(d => { d.left -= dt; if (d.left > 0) return true; if (d.loop) startLoop(d.l); else doLink(d.l); return false; });
  // Jos: the door goes down at the start, and comes up again when the Needed coins are collected
  const locked = p.things.some(t => t.t === 'coin' && t.pr.needed && !t.gone);
  p.things.forEach(t => {
    if (t.t === 'door') t.sink = Math.max(0, Math.min(1, (t.sink || 0) + (locked ? dt : -dt) / DOOR.sink));
  });

  if (stepBalls(dt)) return;
  stepFlyAway(dt);
  heroStep(p, dt);
  (p.others || []).forEach(h => heroStep(h, dt));
}

/* one hero's turn. Everything shared (the things, the state, the door, the camera) is in `play`. */
function heroStep(p, dt) {
  if (play.state !== 'play' || p.inDoor) return;
  if (p.view === 'top' && p.glide) p.glide.state = 'air';   // Jos (25 Nov): top view: the glider does nothing, he is just up in the air
  if (p.glide && p.glide.state === 'coming') {     // Jos (24 Nov): the hang glider is flying down to you
    p.glide.t += dt;
    if (p.glide.t >= T.glideCome) {                // it has got you: it holds you, and goes back up
      if (p.gdir !== 'down') setGravity(p, 'down');
      p.glide = { state:'lift', t:0 }; p.dash = null; p.ground = false;
    }
  }
  const G = GDIRS[p.gdir], [W, H] = heroBox(p);
  // Jos's hill is a slope when gravity pulls down. Any other way (or a hill turned onto the ceiling), it is a plain block.
  const slopes = G[0] === 0 && G[1] > 0;
  const solid = t => blocks(t, 'player') && !t.shape && !(slopes && t.t === 'hill' && (t.r || 0) < 2);      // a shaped block has its own part below
  // ride along on whatever you're standing on
  if (p.on && p.ground) { p.x += p.on.dx; p.y += p.on.dy; }
  // a moving block that runs into you pushes you out of the way
  touching(p.x, p.y, W, H, t => {
    if (!solid(t)) return;
    const l = p.x + W - t.x, r = t.x + t.w - p.x, u = p.y + H - t.y, d = t.y + t.h - p.y;
    const m = Math.min(l, r, u, d);
    if (m === l) p.x -= l; else if (m === r) p.x += r; else if (m === u) p.y -= u; else p.y += d;
  });

  const ctl = p.controls || CONTROLS;
  const held  = list => list.some(k => keys[k]);
  const left  = held(ctl.left);
  const right = held(ctl.right);
  const up    = held(ctl.up);
  // sideways gravity: he falls along x and runs along y. gs = which way he falls along his falling axis.
  const horiz = G[0] !== 0, gs = horiz ? G[0] : G[1];
  const gravStep = p.gravStep; p.gravStep = false;

  const upNew = up && !p.upWas;      // jump pressed just now (a dash orb needs a new press)
  p.upWas = up;
  let run = 0;
  if (p.dash && !up) {               // Jos's dash orb: let go and you fall again, still flying a bit
    p.vy = p.dash[1] * T.dash * .5; p.kx = p.dash[0] * T.dash * .4; p.booted = true;
    p.dash = null;
  }
  if (p.view === 'top') {                         // Jos (25 Nov): top view: no gravity, ↑ ↓ ← → move him
    const down = held(['ArrowDown', 'KeyS']), sp = T.speed * (ctl.speed === undefined ? p.speedPct : ctl.speed) / 100;
    const sx = (right ? 1 : 0) - (left ? 1 : 0), sy = (down ? 1 : 0) - (up ? 1 : 0);
    p.vx = sx * sp; p.vy = sy * sp; p.kx = p.ky = 0; p.dash = null; p.gravStep = false;
    if (sx) p.face = sx;
    run = sx || sy;
  } else if (p.glide && p.glide.state !== 'coming') {   // Jos (24 Nov): on the hang glider
    const down = held(['ArrowDown', 'KeyS']);
    const sx = (right ? 1 : 0) - (left ? 1 : 0), sy = (down ? 1 : 0) - (up ? 1 : 0);
    p.vx = sx * T.glideSpeed; p.kx = 0; p.ky = 0; p.gravStep = false;
    if (sx) p.face = sx;
    if (p.glide.state === 'lift') {                // it lifts you back up into the air
      p.glide.t += dt; p.vy = -T.glideUp;
      if (p.glide.t >= T.glideLift) p.glide.state = 'fly';
    } else {                                       // up, down, left and right, and a little bit of gravity
      const want = sy * T.glideSpeed + T.glideFall;
      if (sy) p.vy = want;                         // pressing: straight away
      else {                                       // let go: you keep going, slow down, then sink (Jos: like real)
        const k = T.glideDrag * dt;
        p.vy = Math.abs(want - p.vy) <= k ? want : p.vy + Math.sign(want - p.vy) * k;
      }
    }
  } else if (p.dash) {                      // dashing: a straight line the way the arrow points, no falling
    p.vx = p.dash[0] * T.dash; p.vy = p.dash[1] * T.dash; p.kx = 0; p.ky = 0;
    if (p.vx) p.face = Math.sign(p.vx);
    bits.push({ x:p.x + W / 2, y:p.y + H / 2, vx:-p.vx * .1, vy:-p.vy * .1, life:.25, col:'#7dff6a' });
  } else {
    const speedPct = ctl.speed === undefined ? p.speedPct : ctl.speed;   // the hero's own Speed, or an Edit controls block's
    run = (ctl.auto || ((right ? 1 : 0) - (left ? 1 : 0))) * T.speed * speedPct / 100;
    if (horiz) p.vy = run; else p.vx = run;                            // the way he runs
    if (run) p.face = Math.sign(run);
    // Jos: Jump power is how high he jumps, in blocks, and every jump goes exactly that high (no smaller hops)
    const jumpH = ctl.jumpH === undefined ? p.jumpH : ctl.jumpH;
    if (up && p.ground) {                                              // straight away from the floor
      const v = Math.sqrt(2 * T.gravity * jumpH);
      if (horiz) p.vx = -G[0] * v; else p.vy = -G[1] * v;
      p.ground = false; p.booted = false;
    }
    const v0 = horiz ? p.vx : p.vy;
    let v1 = v0 + gs * T.gravity * dt;
    if (v1 * gs > T.maxFall) v1 = gs * T.maxFall;                      // the fastest he can fall
    p.gravStep = v1 === v0 + gs * T.gravity * dt;                      // falling normally this frame
    if (horiz) p.vx = v1; else p.vy = v1;
  }
  p.walkT = (run && (p.ground || p.view === 'top') && !p.dash) ? p.walkT + dt : 0;

  // a sideways spring or a portal knocks you along; it dies away
  if (p.kx) { const k = T.knockSlow * dt; p.kx = Math.abs(p.kx) <= k ? 0 : p.kx - Math.sign(p.kx) * k; }
  if (p.ky) { const k = T.knockSlow * dt; p.ky = Math.abs(p.ky) <= k ? 0 : p.ky - Math.sign(p.ky) * k; }
  const fgo = p.fgo; p.fgo = null;                    // Jos (25 Nov): a Follow block moving the hero
  const mx = p.vx + p.kx + (fgo ? fgo.x / dt : 0), oldX = p.x;
  const wasGround = p.ground;
  p.ground = false; p.on = null;
  // exact for gravity at any frame rate, so a 2 block jump is 2 blocks at 30 or 60 frames a second
  p.x += mx * dt - (horiz && gravStep ? gs * .5 * T.gravity * dt * dt : 0);
  // the walls: solid, or the edge of the screen (Jos: go onto it and you die)
  if (p.x < 0) {
    if (edges.left === 'solid') { p.x = 0; p.kx = 0; if (horiz) { p.vx = 0; if (G[0] < 0) p.ground = true; } }
    else { die(); return; }
  }
  if (p.x + W > T.cols) {
    if (edges.right === 'solid') { p.x = T.cols - W; p.kx = 0; if (horiz) { p.vx = 0; if (G[0] > 0) p.ground = true; } }
    else { die(); return; }
  }
  touching(p.x, p.y, W, H, t => {
    if (!solid(t)) return;
    if (slopes && wasGround && p.y + H - t.y > 0 && p.y + H - t.y <= .08) { p.y = t.y - H; return; }   // Jos (21 Nov): a tiny step (coming out of a dip) he just steps up
    if (mx > 0) { p.x = t.x - W; if (horiz) { p.vx = 0; if (G[0] > 0) { p.ground = true; p.on = t; } } }
    else if (mx < 0) { p.x = t.x + t.w; if (horiz) { p.vx = 0; if (G[0] < 0) { p.ground = true; p.on = t; } } }
    p.kx = 0;
  });
  // the straight side of a hill is a wall (the slope itself is walked up in the y part below)
  if (slopes) touching(p.x, p.y, W, H, t => {
    if (t.t !== 'hill' || t.shape || !blocks(t, 'player') || (t.r || 0) > 1) return;
    if (p.y + H <= t.y + .02 || p.y >= t.y + t.h) return;
    if (!t.r && mx < 0) { const wall = t.x + t.w; if (oldX >= wall - .01 && p.x < wall) p.x = wall; }
    if (t.r === 1 && mx > 0) { if (oldX + W <= t.x + .01 && p.x + W > t.x) p.x = t.x - W; }
  });
  // Jos (21 Nov): a shaped block. A gentle slope or a bump he walks up (in the y part below); a steep side is a wall.
  touching(p.x, p.y, W, H, t => {
    if (!t.shape || !blocks(t, 'player')) return;
    if (slopes) { const top = shapeSurface(t, p.x, W, true); if (top !== null && p.y + H - top <= Math.max(.1, Math.abs(p.x - oldX) * 2.6)) return; }   // not steeper than about 70 degrees
    p.x = oldX; p.kx = 0; if (horiz) p.vx = 0;
  });
  // a one way turned on its side: you go through one way, and it stops you coming back
  touching(p.x, p.y, W, H, t => {
    if (t.t !== 'oneway') return;
    const L = oneWayLine(t);
    if (L.y || mx * L.dir <= 0) return;
    if (L.dir > 0 ? oldX + W <= L.at + .01 && p.x + W >= L.at : oldX >= L.at - .01 && p.x <= L.at) {
      p.x = L.dir > 0 ? L.at - W : L.at; p.kx = 0;
      if (horiz) { p.vx = 0; if (G[0] === L.dir) { p.ground = true; p.on = t; } }
    }
  });

  const my = p.vy + p.ky + (fgo ? fgo.y / dt : 0);
  const oldBottom = p.y + H, oldTop = p.y;
  p.y += my * dt - (!horiz && gravStep ? gs * .5 * T.gravity * dt * dt : 0);
  // landing on the floor on the y axis: only counts as the floor when the floor is on the side gravity pulls toward
  const floorY = t => { if (horiz) p.ky = 0; else { p.vy = 0; if (G[1] > 0) { p.ground = true; p.on = t; } } };
  const ceilY  = t => { if (horiz) p.ky = 0; else { p.vy = 0; if (G[1] < 0) { p.ground = true; p.on = t; } } };
  if (p.y < 0) { if (edges.top === 'solid') { p.y = 0; ceilY(null); } else { die(); return; } }
  touching(p.x, p.y, W, H, t => {
    if (!solid(t)) return;
    if (my > 0) { p.y = t.y - H; floorY(t); }
    else if (my < 0) { p.y = t.y + t.h; ceilY(t); }
  });
  // Jos's hill: he walks up and down it. He keeps hold of the slope going downhill, and not when he jumps.
  if (slopes) touching(p.x, p.y, W, H, t => {
    if (t.t !== 'hill' || t.shape || !blocks(t, 'player') || (t.r || 0) > 1) return;
    const high = !t.r;                                           // turned 0: high on the right. Turned 1: high on the left
    const foot = high ? Math.min(p.x + W, t.x + t.w) : Math.max(p.x, t.x);   // the foot nearest the high side
    const k = (high ? foot - t.x : t.x + t.w - foot) / t.w;
    const surface = t.y + t.h - k * t.h;
    if (my < 0) { if (oldTop >= t.y + t.h - .05 && p.y < t.y + t.h) { p.y = t.y + t.h; p.vy = 0; } return; }   // bump the flat underside
    if (p.y + H > surface - (wasGround ? .25 : 0) && p.y < t.y + t.h) { p.y = surface - H; p.vy = 0; p.ground = true; p.on = t; }
  });
  // Jos (21 Nov): a shaped block: stand on its top (and keep hold of it going downhill), bump your head on its underneath
  for (const t of play.things) {
    if (t.gone || !t.shape || !blocks(t, 'player')) continue;
    if (!slopes) { if (thingTouch(p.x, p.y, W, H, t)) { p.y = oldTop; if (my > 0) floorY(t); else ceilY(t); } continue; }
    const top = shapeSurface(t, p.x, W, true);
    if (top === null) continue;
    if (my >= 0 && p.y + H > top - (wasGround ? .25 : 0) && oldBottom <= top + .5) { p.y = top - H; floorY(t); continue; }
    if (thingTouch(p.x, p.y, W, H, t)) {
      const bot = shapeSurface(t, p.x, W, false);
      if (my < 0 && bot !== null && oldTop >= bot - .1) { p.y = bot; ceilY(t); } else { p.y = oldTop; if (!horiz) p.vy = Math.max(0, p.vy); }
    }
  }
  // one way: Up, you only land on it coming down from above. Down (or upside down), you fall through it and bump your head on it going back up.
  touching(p.x, p.y, W, H, t => {
    if (t.t !== 'oneway') return;
    const L = oneWayLine(t);
    if (!L.y) return;
    if (L.dir > 0 && my >= 0 && oldBottom <= L.at + .01 && p.y + H >= L.at) { p.y = L.at - H; floorY(t); }
    if (L.dir < 0 && my < 0 && oldTop >= L.at - .01 && p.y <= L.at) { p.y = L.at; ceilY(t); }
  });

  if (p.y + H > T.rows && edges.bottom === 'solid') { p.y = T.rows - H; floorY(null); }
  if (p.y > T.rows) { die(); return; }
  // Jos (25 Nov): if even a tiny part of him is inside a block, he flashes red and regular for 3 seconds.
  // If he hasn't got out by then, he has suffocated and he dies.
  const IN = .03;                                  // just touching the side of a block doesn't count
  const stuck = play.things.some(t => !t.gone && solid(t) && t.t !== 'hill' &&
                                      boxesTouch(p.x + IN, p.y + IN, W - 2 * IN, H - 2 * IN, t.x, t.y, t.w, t.h));
  if (stuck) {
    p.choke = (p.choke || 0) + dt;
    if (p.choke >= T.choke) { p.choke = 0; die(); return; }
  } else p.choke = 0;
  // a dash that runs into something stops there
  if (p.dash && (p.x - oldX) * p.dash[0] + (p.y - oldTop) * p.dash[1] < T.dash * dt * .5) p.dash = null;

  let inPortal = null;
  p.ctlNow = new Set();
  touching(p.x, p.y, W, H, t => {
    if (play.state !== 'play') return;
    const pr = t.pr;

    if (pr.deadly) {
      let hit;
      if (t.shape) hit = true;                    // Jos (21 Nov): a shaped block only gets you where its shape is (touching already checked that)
      else if (t.t === 'sawblade' || t.t === 'ball') { // round: only the circle gets you
        const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
        const nx = Math.max(p.x, Math.min(cx, p.x + W)), ny = Math.max(p.y, Math.min(cy, p.y + H));
        hit = Math.hypot(nx - cx, ny - cy) < .42 * t.w;
      } else if (HITBOX[t.t]) {                   // a spike only gets you on the pointy part
        const [bx, by, bw, bh] = turnBox(HITBOX[t.t], t.r);
        hit = boxesTouch(p.x, p.y, W, H, t.x + bx * t.w, t.y + by * t.h, bw * t.w, bh * t.h);
      } else hit = true;
      if (hit) { die(); return; }
    }
    if (t.t === 'spring' && pr.action) {
      // hit the slab: the bar shoots out and boots you the way the spring is facing
      const f = FACING[t.r], [zx, zy, zw, zh] = turnBox([0, .75, 1, .25], t.r);
      const comingIn = (p.vx + p.kx) * f[0] + (p.vy + p.ky) * f[1] <= 0;
      if (comingIn && boxesTouch(p.x, p.y, W, H, t.x + zx * t.w, t.y + zy * t.h, zw * t.w, zh * t.h)) {
        // Jos: strength = how many blocks it boots you. Up or down: the speed that rises that high.
        // On its side: the knock that slides you that far.
        const n = Math.max(1, pr.strength || 5);
        // (with sideways gravity it is the other way round: a side spring boots, an up or down one knocks)
        if (f[1] && !horiz) { p.vy = f[1] * Math.sqrt(2 * T.gravity * n); p.ground = false; p.booted = true; }
        else if (f[1]) p.ky = f[1] * Math.sqrt(2 * T.knockSlow * n);
        else if (horiz) { p.vx = f[0] * Math.sqrt(2 * T.gravity * n); p.ground = false; p.booted = true; }
        else p.kx = f[0] * Math.sqrt(2 * T.knockSlow * n);   // Jos: on its side, it bounces you back
        t.ext = 0;
      }
    }
    if (t.t === 'coin' && pr.action && !t.gone &&
        boxesTouch(p.x, p.y, W, H, t.x + .3 * t.w, t.y + .3 * t.h, .4 * t.w, .4 * t.h)) {
      t.gone = true;
      playCoin();
      if (pr.needed) play.devil = { t:0, words:devilWords() };
      for (let k = 0; k < 8; k++) {
        bits.push({ x:t.x + t.w / 2, y:t.y + t.h / 2, vx:(Math.random() - .5) * 6,
                    vy:-3 - Math.random() * 4, life:.5, col:COL.gold });
      }
    }
    if (t.t === 'device' && pr.action && !t.gone &&                  // Jos (12 Nov): pick it up and it floats in front of you
        boxesTouch(p.x, p.y, W, H, t.x + .15 * t.w, t.y + .15 * t.h, .7 * t.w, .7 * t.h)) {
      t.gone = true;
      playCoin();
      play.device = { max:pr.devilmax ? Math.max(1, Math.round(t.dmax || 3)) : null, used:0 };   // max = null: it never runs out
      for (let k = 0; k < 10; k++) bits.push({ x:t.x + t.w / 2, y:t.y + t.h / 2, vx:(Math.random() - .5) * 6, vy:-3 - Math.random() * 4, life:.5, col:'#7ff6ff' });
    }
    if (t.t === 'controls' && pr.action) {
      if (!p.ctlHere.has(t.id)) applyDoes(p, t.does || []);      // Jos: once, when he touches it
      p.ctlNow.add(t.id);
    }
    if (t.t === 'camera' && pr.action) {
      if (!p.ctlHere.has(t.id)) applyCamera(play, t);                // once, when he touches it
      p.ctlNow.add(t.id);
    }
    if ((t.t === 'shake' || t.t === 'glitch') && pr.action && t.smode === 'touch') {      // Jos (26 Nov): touch it and it shakes for its Length
      if (!p.ctlHere.has(t.id)) { t.shakeT = t.slen; t.shakeGo = true; }
      p.ctlNow.add(t.id);
    }
    // Jos's dash orb: touch it and press jump
    if (t.t === 'dashorb' && pr.action && upNew && !p.dash &&
        boxesTouch(p.x, p.y, W, H, t.x + .1 * t.w, t.y + .1 * t.h, .8 * t.w, .8 * t.h)) {
      p.dash = FACING[facing(t)]; p.ground = false;
    }
    // Jos (24 Nov): the glider portal calls a hang glider down from the top corner of the screen.
    // Looking right, it comes from the left. Looking left, it comes from the right.
    if (t.t === 'glideportal' && pr.action && !p.glide &&
        boxesTouch(p.x, p.y, W, H, t.x + .2 * t.w, t.y + .3 * t.h, .6 * t.w, .7 * t.h)) {
      const cam = camNow(), z = cam.z || 1;
      p.glide = { state:'coming', t:0, sx:p.face > 0 ? cam.x - 1 : cam.x + viewW / z + 1, sy:cam.y - 1, face:p.face };
    }
    // the hero portal: the hang glider lets go and flies away, the way you are looking
    if (t.t === 'heroportal' && pr.action && p.glide &&
        boxesTouch(p.x, p.y, W, H, t.x + .2 * t.w, t.y + .3 * t.h, .6 * t.w, .7 * t.h)) {
      const g = gliderAt(p);
      if (p.view !== 'top') (play.flyAway = play.flyAway || []).push({ x:g.x, y:g.y, face:p.face, t:0 });
      p.glide = null; p.vy = 0;
    }
    if (t.t === 'trigger' && pr.action && t.by !== 'group') { t.hit = true; fire(t); }
    if (t.t === 'repeater' && pr.action) fireRepeat(t);
    if (t.t === 'checkpoint' && pr.action && !t.on) activateCheckpoint(t);
    const pb = t.t === 'button' && turnBox([.14, .5, .72, .5], t.r);
    if (pb && boxesTouch(p.x, p.y, W, H, t.x + pb[0] * t.w, t.y + pb[1] * t.h, pb[2] * t.w, pb[3] * t.h)) {
      t.pressed = true;                           // Jos: it goes down when you stand on it
      if (pr.action) fire(t);
    }
    if (t.t === 'portal' && pr.action &&
        boxesTouch(p.x, p.y, W, H, t.x + .2 * t.w, t.y + .2 * t.h, .6 * t.w, .6 * t.h)) inPortal = t;
    if (t.t === 'door' && !t.sink && boxesTouch(p.x, p.y, W, H, t.x + .2 * t.w, t.y + .2 * t.h, .6 * t.w, .8 * t.h)) {
      // Needed heroes: if any hero is marked Needed for finish, only those count, and ALL of them must be in a door.
      const everyone = [play].concat(play.others || []), needed = everyone.filter(h => h.needed);
      if (needed.length && !p.needed) return;                      // this one isn't wanted by the door
      if (needed.length && !needed.every(h => h === p || h.inDoor)) {
        p.inDoor = t; p.vx = p.vy = p.kx = p.ky = 0;                // he goes in and waits for the others
        p.x = t.x + (t.w - W) / 2; p.y = t.y + (t.h - H) / 2;
        t.wait = { t:0 };
        return;
      }
      // pulled into the middle of the door
      play.state = 'won'; play.wonT = 0; play.door = t; play.wonHero = p;   // any hero at any door finishes the level
      if (!playAll && play.fromHero) beatLevel();   // Jos: now it can be sent (not from a Start pos)
      p.gdir = 'down'; p.x = t.x + (t.w - T.heroW) / 2; p.y = t.y + t.h - T.heroH; p.vx = p.vy = 0;
    }
  });

  p.ctlHere = p.ctlNow;

  // portals: step in one, come out of its partner (and don't bounce straight back)
  if (play.state === 'play' && inPortal) {
    if (inPortal.id !== p.portalLock) {
      const out = play.byId[inPortal.pair];
      if (out) p.dash = null;
      if (out) { comeOut(p, out); p.portalLock = out.id; }
    }
  } else p.portalLock = null;
}

/* Jos: you come out of the other portal on its Output side. With no Output, you drop out of the
   bottom, or out of the side if there's a block under it (the way you were running, if it can). */
const G_HORIZ = p => p.gdir === 'left' || p.gdir === 'right';
function comeOut(p, out) {
  const [W, H] = heroBox(p);
  const solid = (x, y) => play.things.some(t => !t.gone && blocks(t, 'player') &&
                                           boxesTouch(x + .1, y + .1, .8, .8, t.x, t.y, t.w, t.h));
  let dir = out.out;
  if (!dir) {
    if (!solid(out.x, out.y + out.h)) dir = 'down';
    else {
      const ahead = p.face < 0 ? 'left' : 'right', back = p.face < 0 ? 'right' : 'left';
      dir = solid(out.x + (ahead === 'right' ? out.w : -1), out.y) ? back : ahead;
    }
  }
  p.x = out.x + (out.w - W) / 2;
  p.vx = p.vy = 0; p.kx = p.ky = 0; p.ground = false;
  if (dir === 'down') { p.y = out.y + out.h; }
  if (dir === 'up')   { p.y = out.y - H; if (G_HORIZ(p)) p.ky = -T.portalSpit; else p.vy = -T.portalSpit; p.booted = true; }
  if (dir === 'left' || dir === 'right') {
    const d = dir === 'right' ? 1 : -1;
    p.x = d > 0 ? out.x + out.w : out.x - W;
    p.y = out.y + out.h - H;
    p.kx = d * T.portalSpit; p.face = d;
  }
}

function die() {
  const p = play;
  p.state = 'dead'; p.timer = T.respawn;
  deaths++;
  deathsEl.textContent = '💀 ' + deaths;
  for (let k = 0; k < 12; k++) {
    bits.push({ x:p.x + T.heroW / 2, y:p.y + T.heroH / 2,
                vx:(Math.random() - .5) * 10, vy:-4 - Math.random() * 8, life:.9, col:'#fff' });
  }
}

/* ---------- draw everything, every frame ---------- */
function heroNow(p = play) {
  const h = T.heroH * cell;
  const frame = !(p.ground || p.view === 'top') ? 1 : (p.walkT ? Math.floor(p.walkT / T.stride) % 2 : 0);
  const [bw, bh] = heroBox(p);
  // turned round the middle of his box; he faces the way he runs, and turning upside down mirrors that
  ctx.save();
  ctx.globalAlpha = (p.vis === undefined ? 100 : p.vis) / 100;           // Jos (12 Nov): Visibility
  if (p.col) ctx.filter = tint(p.col);                                    // Jos (23 Nov): COL
  const red = p.choke > 0 && Math.floor(p.choke / .25) % 2 === 0;        // Jos (25 Nov): stuck in a block: red, regular, red, regular
  if (red) ctx.filter = 'none';
  ctx.translate((p.x + bw / 2) * cell, (p.y + bh / 2) * cell);
  ctx.rotate(GANGLE[p.gdir]);
  drawHero(ctx, -T.heroW * cell / 2, -T.heroH * cell / 2, h, (p.gdir === 'up' || p.gdir === 'right') ? -p.face : p.face, frame, red);
  ctx.restore();
}
function springExt(t) {
  if (t === undefined) return 0;
  if (t < .06) return t / .06;        // shoots up
  if (t < .16) return 1;              // holds
  return Math.max(0, 1 - (t - .16) / .3);   // settles back
}
function line(x1, y1, x2, y2) { ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
function outline(x, y, col, w) {
  ctx.strokeStyle = col; ctx.lineWidth = w || 2;
  ctx.strokeRect(x * cell + 1, y * cell + 1, cell - 2, cell - 2);
}

function render(time) {
  const cam = camNow();
  ctx.fillStyle = '#12000a'; ctx.fillRect(0, 0, viewPx.w, viewPx.h);
  ctx.save();
  const cz = cam.z || 1;
  ctx.scale(cz, cz);
  ctx.translate(-cam.x * cell, -cam.y * cell);              // from here on, everything is drawn where it is in the level
  const [shx, shy] = shakeOffset();                         // Jos (26 Nov): the Shake block wobbles the whole screen
  ctx.translate(shx * cell, shy * cell);
  ctx.fillStyle = '#12000a'; ctx.fillRect(0, 0, cell * T.cols, cell * T.rows);
  if (play) renderPlay(time); else { renderEditor(time); if (showNums) drawBlockNumbers(); }
  bits.forEach(b => {
    ctx.fillStyle = b.col || '#fff';
    ctx.globalAlpha = Math.max(0, b.life);
    ctx.fillRect(b.x * cell - cell * .08, b.y * cell - cell * .08, cell * .16, cell * .16);
  });
  ctx.globalAlpha = 1;
  splashes.forEach(s => {                        // the splash word floats up and fades
    const k = 1.3 - s.life;
    ctx.globalAlpha = Math.min(1, s.life / .5);
    ctx.font = '800 ' + Math.round(cell * .7) + 'px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = cell * .12; ctx.strokeStyle = '#12000a'; ctx.lineJoin = 'round';
    ctx.strokeText(s.text, s.x * cell, (s.y - .4 - k * 1.2) * cell);
    ctx.fillStyle = '#fff'; ctx.fillText(s.text, s.x * cell, (s.y - .4 - k * 1.2) * cell);
  });
  ctx.globalAlpha = 1; ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
  ctx.restore();
  if (play && play.standby) { drawStandby(); drawGlitch(1); }   // Jos (26 Nov): Glitch with Strength ∞: PLEASE STAND BY, glitching at 1.00
  else if (play && play.glitchNow) drawGlitch(play.glitchNow);    // Jos (26 Nov): the Glitch block
  if (play && play.state === 'caught') {
    drawGrey(play.caught);
    ctx.save(); ctx.scale(cz, cz); ctx.translate(-cam.x * cell, -cam.y * cell); drawLaughingDevil(play.caught); ctx.restore();
  }
  if (play && play.devil) drawDevil(ctx, play.devil);
}

function drawThing(t, time) {
    const X = t.x * cell, Y = t.y * cell, S = t.w * cell;
    if (play.state === 'won' && play.door === t) {
      drawDoorClosing(ctx, X, Y, S, play.wonT, play.wonHero.hidden ? () => {} : () => heroNow(play.wonHero)); return;
    }
    if (!t.as && t.t === 'spring') { turn(ctx, X, Y, S, t.r, () => drawSpring(ctx, X, Y, S, springExt(t.ext))); return; }
    if (!t.as && t.t === 'button') { turn(ctx, X, Y, S, t.r, () => drawButton(ctx, X, Y, S, t.pressed)); return; }
    if (!t.as && t.t === 'checkpoint') { drawCheckpoint(ctx, X, Y, S, time, t.on ? performance.now() / 1000 - t.struckAt : null); return; }
    if (t.t === 'door' && t.wait && !t.sink && !t.as) { drawDoorWaiting(ctx, X, Y, S, t.wait.t); return; }
    if (t.t === 'door' && t.sink) { drawSunk(ctx, X, Y, S, t.sink, () => drawBlock(ctx, t.as || t.t, X, Y, S, time, t.r)); return; }
    drawBlock(ctx, t.as || t.t, X, Y, S, time, t.r, t);
    if (t.t === 'coin' && t.pr.needed && !t.as) drawNeededRing(ctx, X, Y, S, time);
}
function drawShaped(t, time) {                    // Jos (21 Nov): a shaped block is drawn cut to its shape
  if (t.shape) withShape(ctx, t.shape, t.x * cell, t.y * cell, t.w * cell, t.h * cell, () => drawThing(t, time)); else drawThing(t, time);
}
/* Jos (24 Nov): where the hang glider is (the middle of its bar, in blocks), and which way it faces */
function gliderAt(p) {
  const [W] = heroBox(p), hx = p.x + W / 2, hy = p.y + .05;      // the bar sits at the top of his head
  const g = p.glide;
  if (!g || g.state !== 'coming') return { x:hx, y:hy, face:p.face, tilt:0 };
  const k = Math.min(1, g.t / T.glideCome), e = 1 - (1 - k) * (1 - k);   // slows down as it gets to you
  return { x:g.sx + (hx - g.sx) * e, y:g.sy + (hy - g.sy) * e, face:hx >= g.sx ? 1 : -1, tilt:.35 * (1 - k) };
}
function stepFlyAway(dt) {                         // a hang glider that let go flies off the way you were looking, and up
  if (!play.flyAway) return;
  play.flyAway.forEach(f => { f.t += dt; f.x += f.face * 7 * dt; f.y -= (1 + f.t * 3) * dt; });
  play.flyAway = play.flyAway.filter(f => f.t < 4);
}
function renderPlay(time) {
  const drawOne = t => {
    if (play.state === 'caught' && play.caught && play.caught.d === t) return;      // it is drawn laughing, on top of the grey
    ctx.globalAlpha = (t.vis === undefined ? 100 : t.vis) / 100;           // Jos (12 Nov): Visibility
    if (t.col) ctx.filter = tint(t.col);                                    // Jos (23 Nov): COL
    if (t.tilt) {                                 // Jos (12 Nov): Tilt turns it round its middle, by any angle (how it looks; it still hits like a square)
      const cx = (t.x + t.w / 2) * cell, cy = (t.y + t.h / 2) * cell;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(t.tilt * Math.PI / 180); ctx.translate(-cx, -cy);
      drawShaped(t, time);
      ctx.restore();
    } else drawShaped(t, time);
    ctx.globalAlpha = 1; ctx.filter = 'none';
  };
  const seen = play.things.filter(t => !t.gone && t.pr.visible);      // triggers can't be seen when you play
  seen.filter(t => t.t !== 'textblock' && t.t !== 'air').forEach(drawOne);
  seen.filter(t => t.t === 'air').forEach(drawOne);                   // Jos (25 Nov): the air is in front of the block it is in
  const heroes = [play].concat(play.others || []);
  if (play.state === 'play' || play.state === 'intro') heroes.forEach(h => { if (!h.hidden && !h.inDoor) heroNow(h); });
  else if (play.state === 'won') heroes.forEach(h => { if (h !== play.wonHero && !h.hidden && !h.inDoor) heroNow(h); });
  if (play.state === 'play') heroes.forEach(h => {                   // Jos (24 Nov): the hang glider, over the hero
    if (!h.glide || h.inDoor || h.view === 'top') return;
    const g = gliderAt(h);
    drawHangGlider(ctx, g.x * cell, g.y * cell, g.face, -g.tilt * g.face);
  });
  (play.flyAway || []).forEach(f => drawHangGlider(ctx, f.x * cell, f.y * cell, f.face, -.25));
  if (play.device && (play.state === 'play' || play.state === 'intro' || play.state === 'caught')) {     // Jos (12 Nov): the device floats in front of you
    const [hw, hh] = heroBox(play), s = cell * .55, cx = (play.x + hw / 2 + play.face * .55) * cell, cy = (play.y + hh * .45) * cell + Math.sin(time * 4) * cell * .05;
    drawDeviceBlock(ctx, cx - s / 2, cy - s / 2, s, time, false);
    if (play.device.max !== null) {
      ctx.font = '800 ' + Math.round(cell * .38) + 'px Nunito, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = cell * .08; ctx.strokeStyle = '#12000a'; ctx.strokeText('×' + (play.device.max - play.device.used), cx, cy - s * .75);
      ctx.fillStyle = '#7ff6ff'; ctx.fillText('×' + (play.device.max - play.device.used), cx, cy - s * .75);
      ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
    }
  }
  seen.filter(t => t.t === 'textblock').forEach(drawOne);              // Jos (12 Nov): text goes over everything, even the hero
}

function renderEditor(time) {
  const W = cell * T.cols, H = cell * T.rows;
  ctx.strokeStyle = 'rgba(255,255,255,.06)'; ctx.lineWidth = 1;    // faint grid while you build
  ctx.beginPath();
  for (let x = 1; x < T.cols; x++) { ctx.moveTo(x * cell + .5, 0); ctx.lineTo(x * cell + .5, H); }
  for (let y = 1; y < T.rows; y++) { ctx.moveTo(0, y * cell + .5); ctx.lineTo(W, y * cell + .5); }
  ctx.stroke();

  // blocks being dragged (or selected) are drawn on top, where the mouse has taken them
  const off = moveDrag ? moveDrag.off : { x:0, y:0 }, dragging = moveDrag ? moveDrag.ids : new Set();
  const drawn = [];
  for (let y = 0; y < T.rows; y++)
    for (let x = 0; x < T.cols; x++) {
      const s = stackAt(x, y);
      if (!s.length) continue;
      const going = s.filter(b => dragging.has(b.id)), staying = s.filter(b => !dragging.has(b.id));
      if (going.length) drawn.push({ x:x + off.x, y:y + off.y, s:going });
      if (staying.some(b => sel.has(b.id))) drawn.push({ x, y, s:staying });
      else if (staying.length) drawStack(staying, x, y, time);
    }
  drawn.forEach(d => {
    drawStack(d.s, d.x, d.y, time);
    if (d.s.some(b => sel.has(b.id))) {
      ctx.fillStyle = 'rgba(93,200,255,.22)'; ctx.fillRect(d.x * cell, d.y * cell, cell, cell);
      outline(d.x, d.y, '#5dc8ff');
    }
  });
  lateText.forEach(([c, x, y]) => drawCell(c, x, y, time, true));     // Jos (12 Nov): text goes over everything
  lateText.length = 0;

  if (boxDrag) {                                 // Jos: a dotted box
    ctx.setLineDash([6, 4]); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.strokeRect(Math.min(boxDrag.x0, boxDrag.x1) * cell, Math.min(boxDrag.y0, boxDrag.y1) * cell,
                   Math.abs(boxDrag.x1 - boxDrag.x0) * cell, Math.abs(boxDrag.y1 - boxDrag.y0) * cell);
    ctx.setLineDash([]);
  }

  // Jos: the spot each Camera position block points at, and while you are choosing, a pulsing green circle under the mouse
  const pulse = (x, y, strong) => {
    const k = (Math.sin(time * 6) + 1) / 2, cx = (x + .5) * cell, cy = (y + .5) * cell;
    ctx.strokeStyle = COL.green; ctx.lineWidth = 3; ctx.globalAlpha = strong ? 1 : .6;
    ctx.beginPath(); ctx.arc(cx, cy, cell * (.28 + .16 * k), 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = COL.green; ctx.beginPath(); ctx.arc(cx, cy, cell * .1, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  };
  allBlocks().forEach(f => {
    if (f.c.t !== 'camera' || !f.c.cam) return;
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(93,255,138,.55)'; ctx.lineWidth = 2;
    line((f.x + .5) * cell, (f.y + .5) * cell, (f.c.cam.x + .5) * cell, (f.c.cam.y + .5) * cell);
    ctx.setLineDash([]);
    pulse(f.c.cam.x, f.c.cam.y, f.c.id === openId);
  });
  if (camPick && hover) pulse(hover.x, hover.y, true);
  if (editorOn && startPos) drawBlock(ctx, 'startpos', startPos.x * cell, startPos.y * cell, cell, time);
  if (tool === 'shape') drawShapeTool(time);
  drawFollowHelp();
  drawEdges();
  if (portalSwitch.checked) drawPortalLinks();
  if (triggerSwitch.checked) drawAllLinks();

  const openOne = (tool === 'cursor' && picked) || openId, open = openOne && byId(openOne);
  if (open) {
    drawLinks(open, time);
    const o = dragging.has(openOne) ? off : { x:0, y:0 };
    if (pasted.has(openOne)) {                                   // Jos (23 Nov): just pasted: blue, not orange
      ctx.fillStyle = 'rgba(93,200,255,.22)'; ctx.fillRect((open.x + o.x) * cell, (open.y + o.y) * cell, cell, cell);
      outline(open.x + o.x, open.y + o.y, '#5dc8ff', 3);
    } else outline(open.x + o.x, open.y + o.y, COL.gold, 3);
  }
  linkFrom.map(byId).filter(Boolean).forEach(from => { drawLinks(from, time); outline(from.x, from.y, COL.green, 3); });
  allBlocks().forEach(f => { if (f.c.grp && !f.layer) outline(f.x, f.y, '#5dff8a', 2); });       // Jos (25 Nov): grouped = green

  if (hover) {                                   // what's under the mouse
    const hx = hover.x * cell, hy = hover.y * cell;
    if (tool === 'erase') outline(hover.x, hover.y, '#ff2a3d');
    else if (tool === 'place') { ctx.globalAlpha = .45; drawBlock(ctx, chosen, hx, hy, cell, time, chosenTurn); ctx.globalAlpha = 1; }
    else if ((tool === 'cursor' || tool === 'link' || (tool === 'shape' && !shapeId)) && grid[hover.y][hover.x] && !moveDrag) {
      const s = stackAt(hover.x, hover.y);
      if (s.length < 2) outline(hover.x, hover.y, '#fff');
      else {
        // Jos: it says which block; keep the mouse still and it changes to the next one.
        // Jos (25 Nov): first the block on top, then each block inside, and the inside one flashes tinted red
        const b = pickAt(hover.x, hover.y), k = s.indexOf(b), inner = k > 0;
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
        if (moreAt(hover.x, hover.y)) {                // the arrow: up, or down at the top of the screen
          outline(hover.x, hover.y, '#ff2a3d', 3);
          const down = atTopOfScreen(hover.x, hover.y), cx = (hover.x + .5) * cell;
          const tip = down ? (hover.y + 1.75) * cell : (hover.y - .75) * cell, base = down ? (hover.y + 1.1) * cell : (hover.y - .1) * cell;
          ctx.fillStyle = '#ff2a3d'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(cx, tip); ctx.lineTo(cx + cell * .35, base); ctx.lineTo(cx - cell * .35, base); ctx.closePath(); ctx.fill(); ctx.stroke();
          const more = s.length - SHOWN_INSIDE - 1;
          namePill('+' + more + ' more · click', cx, down ? (hover.y + 2.4) * cell : (hover.y - .85) * cell);
          return;
        }
        if (inner) {
          const X = (hover.x + INNER_SPOT[k][0]) * cell, Y = (hover.y + INNER_SPOT[k][1]) * cell, S = cell * INNER_SIZE;
          if (Math.floor(time / .25) % 2 === 0) { ctx.fillStyle = 'rgba(255,30,30,.5)'; roundRect(ctx, X - 1, Y - 1, S + 2, S + 2, 3); ctx.fill(); }
          ctx.strokeRect(X - 1, Y - 1, S + 2, S + 2);
        } else outline(hover.x, hover.y, '#fff');
        const name = inner ? NAME[b.t] + ' (inside)' : NAME[b.t] + ' (on top)';
        namePill(name, (hover.x + .5) * cell, hover.y * cell - 4);
      }
    }
  }
}
/* the little name that pops up over a square with two blocks in it */
/* Jos (23 Nov): while a Follow block with Hero ticked is open, every hero shows its number.
   While the Group ID box is open, every block with a group ID shows it. */
function drawFollowHelp() {
  const badge = (text, cx, cy, ring) => {
    ctx.font = '800 ' + Math.max(10, Math.round(cell * .32)) + 'px Nunito, sans-serif';
    const w = Math.max(cell * .44, ctx.measureText(text).width + 8), h = cell * .44;
    ctx.fillStyle = 'rgba(18,0,10,.9)'; roundRect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.fill();
    ctx.strokeStyle = ring; ctx.lineWidth = 2; roundRect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, cx, cy + 1);
    ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
  };
  const cells = panel.classList.contains('open') ? panelCells() : [];
  if (cells.length && cells.every(x => x.t === 'follow' && (x.fhero || x.fplus))) {
    heroList().forEach((f, i) => badge(String(i + 1), (f.x + .5) * cell, (f.y - .15) * cell, '#ffd23f'));
  }
  if (groupOrder) {                    // Jos (25 Nov): Up by one: the selected blocks glow, and the ones you dragged show their number
    allBlocks().forEach(f => {
      if (!groupOrder.ids.has(f.c.id)) return;
      const k = groupOrder.order.indexOf(f.c.id);
      if (k < 0) outline(f.x, f.y, '#a43dff', 2); else badge(String(k + 1), (f.x + .5) * cell, (f.y + .5) * cell, '#a43dff');
    });
  }
  if (groupBoxOpen) {
    allBlocks().forEach(f => { if (f.c.g && f.c.g.length) badge(f.c.g.join(' '), (f.x + .5) * cell, (f.y + .82) * cell, '#a43dff'); });
  }
}
function namePill(text, cx, bottom) {
  ctx.font = 'bold ' + Math.max(11, Math.round(cell * .4)) + 'px Nunito';
  const w = ctx.measureText(text).width + 14, h = Math.max(16, cell * .55);
  const x = Math.max(2, Math.min(cell * T.cols - w - 2, cx - w / 2)), y = Math.max(2, bottom - h);
  ctx.fillStyle = '#fff'; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  ctx.fillStyle = '#12000a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + h / 2 + 1);
  ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
}
/* a square in the creator: its block, and a small picture of each block inside it in a corner
   (Jos, 25 Nov: up to three inside: bottom right, then bottom left, then top right) */
const INNER_SPOT = [null, [.52, .52], [.02, .52], [.52, .02]], INNER_SIZE = .46;
function drawStack(s, x, y, time) {
  drawCell(s[0], x, y, time);
  if (s.length > SHOWN_INSIDE + 1) {             // Jos (25 Nov): more inside than you can see
    const n = '+' + (s.length - SHOWN_INSIDE - 1);
    ctx.font = '800 ' + Math.max(9, Math.round(cell * .26)) + 'px Nunito, sans-serif';
    const w = ctx.measureText(n).width + 6, h = cell * .3;
    ctx.fillStyle = '#ff2a3d'; roundRect(ctx, x * cell + 2, y * cell + 2, w, h, h / 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.fillText(n, x * cell + 5, y * cell + 2 + h / 2 + 1); ctx.textBaseline = 'alphabetic';
  }
  for (let k = 1; k < Math.min(s.length, SHOWN_INSIDE + 1); k++) {
    const X = (x + INNER_SPOT[k][0]) * cell, Y = (y + INNER_SPOT[k][1]) * cell, S = cell * INNER_SIZE;
    ctx.fillStyle = 'rgba(18,0,10,.85)'; roundRect(ctx, X - 1, Y - 1, S + 2, S + 2, 3); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; roundRect(ctx, X - 1, Y - 1, S + 2, S + 2, 3); ctx.stroke();
    drawBlock(ctx, looksLike(s[k]), X, Y, S, time, s[k].r);
  }
}
const lateText = [];
function drawCell(c, x, y, time, late) {
  if (c.t === 'textblock' && !late) { lateText.push([c, x, y]); return; }   // Jos (12 Nov): text goes over everything, so it is drawn last
  // a block with Visible off is see-through in the creator, so you can still find it
  // (triggers and Edit controls always look normal here: they start invisible)
  const faded = !props(c).visible && (DEFAULTS[c.t] || {}).visible !== false;
  const al = faded ? .35 : (c.vis === undefined ? 1 : c.vis / 100);        // Jos (12 Nov): Visibility = how see-through it is
  const paint0 = () => {
    drawBlock(ctx, looksLike(c), x * cell, y * cell, cell, time, c.r, { tm:c.tm, tt:c.tt, tn:c.tn === undefined ? null : c.tn, ts:c.ts });
    if (c.t === 'coin' && props(c).needed && !props(c).disguise) drawNeededRing(ctx, x * cell, y * cell, cell, time);
  };
  const paint = () => c.shape ? withShape(ctx, c.shape, x * cell, y * cell, cell, cell, paint0) : paint0();     // Jos (21 Nov): Crop and shape
  ctx.globalAlpha = al;
  if (c.col) ctx.filter = tint(c.col);                                     // Jos (23 Nov): COL
  paint();                                                                  // the regular block, as it is
  if (c.tilt || c.tiltInf) {                                               // Jos (12 Nov): Tilt: the tilted version is see-through on top of it
    const cx = (x + .5) * cell, cy = (y + .5) * cell, deg = (c.tilt || 0) + (c.tiltInf ? c.tiltInf * 180 * (time || 0) : 0);   // ∞: it shows it turning
    ctx.globalAlpha = al * .4; ctx.save(); ctx.translate(cx, cy); ctx.rotate(deg * Math.PI / 180); ctx.translate(-cx, -cy);
    paint();
    ctx.restore();
  }
  ctx.globalAlpha = 1; ctx.filter = 'none';
  if (c.t === 'portal' && c.out) drawOutput(c.out, x, y);
  if (props(c).disguise) {                       // a little mask, so you know it's in disguise
    ctx.font = Math.round(cell * .38) + 'px sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'top';
    ctx.fillText('🎭', (x + 1) * cell - 1, y * cell + 1);
    ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
  }
}
/* a little arrow on the portal's Output side, in the creator only */
function drawOutput(dir, x, y) {
  const d = { up:[0, -1], down:[0, 1], left:[-1, 0], right:[1, 0] }[dir];
  const cx = (x + .5 + d[0] * .62) * cell, cy = (y + .5 + d[1] * .62) * cell, a = cell * .16;
  ctx.fillStyle = '#5dc8ff';
  ctx.beginPath();
  ctx.moveTo(cx + d[0] * a, cy + d[1] * a);
  ctx.lineTo(cx - d[0] * a + d[1] * a, cy - d[1] * a + d[0] * a);
  ctx.lineTo(cx - d[0] * a - d[1] * a, cy - d[1] * a - d[0] * a);
  ctx.fill();
}
/* every trigger (and button) and the blocks it's connected to */
function drawAllLinks() {
  allBlocks().forEach(f => (f.c.links || []).forEach(l => {
    const t = byId(l.id);
    if (!t) return;
    ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(93,255,138,.7)'; ctx.lineWidth = 2;
    line((f.x + .5) * cell, (f.y + .5) * cell, (t.x + .5) * cell, (t.y + .5) * cell);
    ctx.setLineDash([]);
    ctx.fillStyle = COL.green;
    ctx.beginPath(); ctx.arc((t.x + .5) * cell, (t.y + .5) * cell, cell * .12, 0, Math.PI * 2); ctx.fill();
    delayTag(f, t, l);
  }));
}
/* a connection with a delay says how long, halfway along its line */
function delayTag(f, t, l) {
  if (!(l.delay > 0)) return;
  namePill('⏱ ' + (+l.delay.toFixed(1)) + 's', (f.x + t.x + 1) / 2 * cell, ((f.y + t.y + 1) / 2 + .27) * cell);
}
/* the open block's connections: to the blocks it sets off, and from the triggers that set it off */
function drawLinks(f, time) {
  (f.c.links || []).forEach(l => {
    const t = byId(l.id);
    if (t) drawLink(f, t, l, l.id === hoverLink, t, time);
  });
  linksTo(f.c.id).forEach(g => drawLink(g, f, g.l, g.c.id === hoverLink, g, time));
}
function drawLink(f, t, l, lit, mark, time) {
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = lit ? '#fff' : 'rgba(93,255,138,.85)'; ctx.lineWidth = 2;
  line((f.x + .5) * cell, (f.y + .5) * cell, (t.x + .5) * cell, (t.y + .5) * cell);
  ctx.setLineDash([]);
  delayTag(f, t, l);
  if (lit) {
    // Jos: hover over a connected block in the properties and it flashes red and green on the level
    const col = Math.floor(time / .15) % 2 ? COL.tile : COL.green;
    ctx.globalAlpha = .45; ctx.fillStyle = col; ctx.fillRect(mark.x * cell, mark.y * cell, cell, cell);
    ctx.globalAlpha = 1; outline(mark.x, mark.y, col, 3);
  } else outline(mark.x, mark.y, COL.green);
  (l.actions || []).forEach(a => {
    if (a.do === 'move') {
      // Jos: a little green dot where it will go, yellow lines going to it at its speed
      const d = DIRS[a.dir || 'up'], n = a.n || 1;
      const sx = (t.x + .5) * cell, sy = (t.y + .5) * cell;
      const ex = sx + d[0] * n * cell, ey = sy + d[1] * n * cell;
      ctx.strokeStyle = COL.gold; ctx.lineWidth = 3;
      ctx.setLineDash([cell * .22, cell * .18]);
      ctx.lineDashOffset = -time * (a.speed || 1) * T.moveSpeed * cell;
      line(sx, sy, ex, ey);
      ctx.setLineDash([]); ctx.lineDashOffset = 0;
      ctx.fillStyle = COL.green;
      ctx.beginPath(); ctx.arc(ex, ey, cell * .16, 0, Math.PI * 2); ctx.fill();
    }
    if (a.do === 'size') {                     // a dashed outline of its new size
      const s = (a.size === undefined ? 1 : a.size) * cell;
      ctx.strokeStyle = COL.gold; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
      ctx.strokeRect((t.x + .5) * cell - s / 2, (t.y + 1) * cell - s, s, s);
      ctx.setLineDash([]);
    }
  });
}
function drawPortalLinks() {
  const portals = allBlocks().filter(f => f.c.t === 'portal');
  const done = new Set();
  let n = 0;
  portals.sort((a, b) => a.c.id - b.c.id).forEach(a => {
    if (done.has(a.c.id)) return;
    const b = portals.find(q => q.c.id === a.c.pair);
    const label = b ? String(++n) : '?';
    [a, b].forEach(q => {
      if (!q) return;
      done.add(q.c.id);
      ctx.fillStyle = '#5dc8ff';
      ctx.beginPath(); ctx.arc((q.x + .85) * cell, (q.y + .15) * cell, cell * .2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000'; ctx.font = 'bold ' + Math.round(cell * .28) + 'px Nunito';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, (q.x + .85) * cell, (q.y + .15) * cell + 1);
      ctx.textAlign = 'start'; ctx.textBaseline = 'alphabetic';
    });
    if (b) {
      ctx.strokeStyle = '#5dc8ff'; ctx.lineWidth = 2; ctx.setLineDash([3, 5]);
      line((a.x + .5) * cell, (a.y + .5) * cell, (b.x + .5) * cell, (b.y + .5) * cell);
      ctx.setLineDash([]);
    }
  });
}

/* ---------- Jos: pause, in the top left corner. It stops everything: the hero, the triggers, the
   delays, the devil, the spinning saws. In the middle: ▶ to carry on, and the exit door ---------- */
let paused = false;
function setPaused(on) {
  paused = on;
  document.body.classList.toggle('paused', on);
}
document.getElementById('pauseBtn').addEventListener('click', e => { setPaused(!paused); e.currentTarget.blur(); });
document.getElementById('resumeBtn').addEventListener('click', () => setPaused(false));
document.getElementById('exitBtn').addEventListener('click', () => { location.href = playOne ? 'levels.html' : 'index.html'; });

let last = performance.now(), clock = 0;
function loop(now) {
  const dt = Math.min(1 / 30, (now - last) / 1000);
  last = now;
  if (!paused) {
    clock += dt;
    if (play) { step(dt); updateCam(dt); }
    if (chomp) chompStep(dt);
    bits = bits.filter(b => {
      b.life -= dt; b.vy += T.gravity * .6 * dt; b.x += b.vx * dt; b.y += b.vy * dt;
      return b.life > 0;
    });
    splashes = splashes.filter(s => { s.life -= dt; return s.life > 0; });
  }
  const time = clock;             // spinning and glowing stop too
  render(time);
  drawIcons(time);
  updateBar();
  requestAnimationFrame(loop);
}

/* ---------- messages ---------- */
const toast = document.getElementById('toast');
let toastTimer;
function say(msg, win) {
  toast.textContent = msg;
  toast.classList.toggle('win', !!win);
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
}

/* ---------- start ---------- */
load();
giveIds();
difficulty = LDLC.difficulty(levelId) || inferDifficulty();
if (difficulty === 'advanced') editorOn = true; else if (difficulty === 'beginner') editorOn = false;
showEditor(); applyDifficulty();
function newLevelStart() {
  // a brand-new level starts with a floor, the hero and the door, so TEST works straight away
  for (let x = 0; x < T.cols; x++) grid[T.rows - 1][x] = { t:'tile', id:nextId++ };
  grid[T.rows - 2][1] = { t:'hero', id:nextId++ };
  grid[T.rows - 2][T.cols - 2] = { t:'door', id:nextId++ };
  saveSize();
  save();                       // so a brand-new level is in the list straight away
}
/* Jos (8 Nov): a little red message when you first go into a new level: what do you want your grid size to be? */
function askSize(redo) {                         // redo: choosing again for a level that already has blocks in it
  const input = (v, lo, hi) => el('input', { type:'number', min:lo, max:hi, step:1, value:v });
  const wide = input(redo ? T.cols : SIZE.oneScreen[0], SIZE.minCols, SIZE.maxCols), tall = input(redo ? T.rows : SIZE.oneScreen[1], SIZE.minRows, SIZE.maxRows);
  const note = el('p', { className:'sz-note', textContent:redo
    ? 'The floor stays at the bottom. Any block that is outside the new size goes away.'
    : '32 by 18 is one screen. Bigger, and the camera follows you.' });
  const go = el('button', { className:'sz-go', textContent:'Continue' });
  const cancel = redo ? el('button', { className:'sz-cancel', textContent:'Cancel' }) : null;
  const box = el('div', { id:'sizeBox' }, [el('div', { className:'sz-card' }, [
    el('div', { className:'sz-title', textContent:'What do you want your grid size to be?' }),
    el('div', { className:'sz-row' }, [el('label', { textContent:'Wide' }), wide, el('span', { textContent:'blocks' })]),
    el('div', { className:'sz-row' }, [el('label', { textContent:'Tall' }), tall, el('span', { textContent:'blocks' })]),
    note, el('div', { className:'sz-buttons' }, cancel ? [cancel, go] : [go])])]);
  document.body.append(box);
  if (cancel) cancel.addEventListener('click', () => box.remove());
  const clamp = (n, lo, hi, d) => { n = Math.round(parseFloat(n)); return isNaN(n) ? d : Math.max(lo, Math.min(hi, n)); };
  go.addEventListener('click', () => {
    if (redo) {
      resizeLevel(clamp(wide.value, SIZE.minCols, SIZE.maxCols, T.cols), clamp(tall.value, SIZE.minRows, SIZE.maxRows, T.rows));
      box.remove(); return;
    }
    T.cols = clamp(wide.value, SIZE.minCols, SIZE.maxCols, 32);
    T.rows = clamp(tall.value, SIZE.minRows, SIZE.maxRows, 18);
    grid = emptyGrid(); edCam = { x:0, y:0 };
    newLevelStart();
    needSize = false; box.remove(); fit(); refreshSend();
    if (T.cols > viewW || T.rows > viewH) say('Hold Space and drag to move around 😈');
  });
}
/* Jos (8 Nov): the Rechoose size button. The blocks stay where they are on the floor: the bottom left corner stays put,
   so a taller level gets room above and a wider one gets room on the right. A smaller one loses what no longer fits. */
function resizeLevel(nc, nr) {
  if (nc === T.cols && nr === T.rows) return;
  const dy = nr - T.rows, old = grid, g = Array.from({ length:nr }, () => Array(nc).fill(null)), lost = new Set();
  for (let y = 0; y < T.rows; y++)
    for (let x = 0; x < T.cols; x++) {
      const c = old[y][x];
      if (!c) continue;
      if (x < nc && y + dy >= 0) g[y + dy][x] = c;
      else for (let b = c; b; b = b.inner) lost.add(b.id);
    }
  grid = g; T.cols = nc; T.rows = nr;
  if (lost.size) forgetLinksTo(lost);
  allBlocks().forEach(f => {                    // a Camera position block's chosen spot moves with the floor
    if (f.c.t !== 'camera' || !f.c.cam) return;
    const y = f.c.cam.y + dy;
    if (f.c.cam.x < nc && y >= 0 && y < nr) f.c.cam = { x:f.c.cam.x, y }; else delete f.c.cam;
  });
  if (startPos) { startPos = { x:startPos.x, y:startPos.y + dy }; if (startPos.x >= nc || startPos.y < 0) startPos = null; saveStart(); }
  closePanel(); sel.clear(); linkFrom = []; linking = false; camPick = null; hideBanner();
  saveSize(); save();
  edCam = { x:0, y:Math.max(0, nr - viewH) };
  fit(); refreshSend();
  if (tool === 'select') selectionBanner();
  say(lost.size ? lost.size + ' block' + (lost.size === 1 ? '' : 's') + ' did not fit and went away' : 'New size: ' + nc + ' by ' + nr);
}
document.getElementById('resizeBtn')?.addEventListener('click', e => {
  e.currentTarget.blur();
  if (play || chomp || document.getElementById('sizeBox')) return;
  askSize(true);
});
if (needSize) askSize();
else if (!playAll && !grid.some(r => r.some(Boolean))) newLevelStart();
fixPortals();
refreshSend();
refreshButtons();
if (playAll) {                  // PLAY: straight into the first level, the devil's mouth already shut
  document.body.classList.add('playall');
  startTest();
  if (chomp) chomp.t = CHOMP.close;
}
fit();
requestAnimationFrame(loop);
