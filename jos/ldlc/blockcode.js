/* ===== LDLC — your own blocks, in the game =====
   Jos (26 Nov): in the Block creator, when you've tested your block, press "Add to game" and it goes into the level
   creator, under your blocks, and its code really runs when you TEST or PLAY.
   This file is what the level creator uses: the list of your blocks, their costumes, and a little machine that runs
   their code (one for each of your blocks in the level).
   (The Block creator's own little stage still has its own copy of the code machine. They do the same things.) */
const LDLC_MY = (() => {
  'use strict';
  const KEY = 'ldlc-myblocks-v1';
  function list() { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function add(made) {                                   // put a block into the game (or update it, if it's already there)
    const all = list(), copy = JSON.parse(JSON.stringify(made)), i = all.findIndex(b => b.uid === made.uid);
    if (i >= 0) all[i] = copy; else all.push(copy);
    localStorage.setItem(KEY, JSON.stringify(all));
    return i < 0;
  }
  function remove(uid) { localStorage.setItem(KEY, JSON.stringify(list().filter(b => b.uid !== uid))); }
  const byType = {};
  list().forEach(b => { byType['my-' + b.uid] = b; });

  /* ---------- costumes ---------- */
  const BLOCKPICS = [['Tile', 0, 0], ['Trigger', 0, 1], ['Door', 0, 2], ['Text block', 0, 3], ['Follow', 1, 0],
                     ['Shake', 1, 1], ['Glitch', 1, 2], ['Camera', 1, 3], ['Repeating trigger', 2, 0], ['Edit controls', 2, 1]];
  const faces = new Image(); faces.src = 'block-creator-faces.png';
  const painted = {};
  function paintedImg(data) { if (!painted[data]) { const im = new Image(); im.src = data; painted[data] = im; } return painted[data]; }
  function drawCostume(c, m, i, x, y, s) {
    const cos = m.costumes[i] || m.costumes[0];
    if (!cos) return;
    if (cos.k === 'paint') { const im = paintedImg(cos.data); if (im.complete && im.naturalWidth) c.drawImage(im, x, y, s, s); return; }
    const [, face, k] = BLOCKPICS[cos.b] || BLOCKPICS[0];
    if (!faces.complete || !faces.naturalWidth) { c.fillStyle = '#ff2a3d'; c.fillRect(x, y, s, s); return; }
    c.drawImage(faces, face * 200 + 12 + (k % 2) * 92, 12 + Math.floor(k / 2) * 92, 84, 84, x, y, s, s);
  }
  function costumeCanvas(m, i, s) {
    const cv = document.createElement('canvas'); cv.width = cv.height = Math.max(4, Math.round(s));
    drawCostume(cv.getContext('2d'), m, i, 0, 0, cv.width); return cv;
  }
  function shapePath(c, sh, x, y, s) {
    c.beginPath();
    if (sh === 'circle') c.arc(x + s / 2, y + s / 2, s / 2, 0, Math.PI * 2);
    else if (sh === 'triangle') { c.moveTo(x + s / 2, y); c.lineTo(x + s, y + s); c.lineTo(x, y + s); c.closePath(); }
    else if (sh === 'slope') { c.moveTo(x, y + s); c.lineTo(x + s, y); c.lineTo(x + s, y + s); c.closePath(); }
    else if (sh === 'diamond') { c.moveTo(x + s / 2, y); c.lineTo(x + s, y + s / 2); c.lineTo(x + s / 2, y + s); c.lineTo(x, y + s / 2); c.closePath(); }
    else if (sh === 'star') { for (let i = 0; i < 10; i++) { const r = i % 2 ? s * .22 : s / 2, an = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(x + s / 2 + Math.cos(an) * r, y + s / 2 + Math.sin(an) * r); } c.closePath(); }
    else c.rect(x, y, s, s);
  }
  const staticCv = document.createElement('canvas'); staticCv.width = staticCv.height = 28;
  const rnd2 = (i, j) => { const v = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; return v - Math.floor(v); };
  function drawKill(c, m, cos, name, k, cx, cy, base) {
    const h = base / 2;
    if (name === 'explode') {
      if (k < .15) { c.save(); c.globalAlpha = 1 - k * 4; c.translate(cx, cy); c.scale(1 + k * 2, 1 + k * 2); drawCostume(c, m, cos, -h, -h, base); c.restore(); return; }
      for (let i = 0; i < 24; i++) { const an = i * 2.4, r = k * base * 3; c.fillStyle = ['#ff2a3d', '#ffd23f', '#fff'][i % 3]; c.globalAlpha = Math.max(0, 1 - k);
                                     c.fillRect(cx + Math.cos(an) * r * (.5 + (i % 5) / 8), cy + Math.sin(an) * r * (.5 + (i % 4) / 6), base * .16, base * .16); }
      c.globalAlpha = 1; return;
    }
    const pic = costumeCanvas(m, cos, base), n = pic.width;
    if (name === 'glitch away') {
      const tick = Math.floor(performance.now() / 100);
      c.save(); c.globalAlpha = Math.max(0, 1 - k);
      for (let i = 0; i < 6; i++) c.drawImage(pic, 0, i * n / 6, n, n / 6, cx - h + (rnd2(i, tick) - .5) * base * .5 * (.3 + k), cy - h + i * base / 6, base, base / 6 + .5);
      const sc = staticCv.getContext('2d'), im = sc.createImageData(28, 28);
      for (let p = 0; p < im.data.length; p += 4) { const v = Math.random() * 255; im.data[p] = im.data[p + 1] = im.data[p + 2] = v; im.data[p + 3] = 255; }
      sc.putImageData(im, 0, 0);
      c.globalAlpha = Math.max(0, (.35 + k * .55) * (1 - k * .9));
      c.imageSmoothingEnabled = false; c.drawImage(staticCv, cx - h, cy - h, base, base); c.imageSmoothingEnabled = true;
      c.restore(); return;
    }
    if (name === 'fall apart') {
      const t = k * 1.1, grav = base * 9;
      for (let i = 0; i < 16; i++) {
        const gx = i % 4, gy = Math.floor(i / 4), q = base / 4;
        const vx = (rnd2(i, 1) - .5) * base * 2.5 + (gx - 1.5) * base * .4, vy = -rnd2(i, 2) * base * 2.2;
        c.save(); c.globalAlpha = Math.max(0, 1 - Math.max(0, k - .6) / .4);
        c.translate(cx - h + gx * q + q / 2 + vx * t, cy - h + gy * q + q / 2 + vy * t + .5 * grav * t * t); c.rotate((rnd2(i, 3) - .5) * 8 * t);
        c.drawImage(pic, gx * n / 4, gy * n / 4, n / 4, n / 4, -q / 2, -q / 2, q + .5, q + .5);
        c.restore();
      }
      return;
    }
    let sx = 1, sy = 1, rot = 0, oy = 0;
    if (name === 'shrink away') sx = sy = 1 - k;
    if (name === 'spin away') { rot = k * 12; sx = sy = 1 - k; }
    if (name === 'melt') { sy = 1 - k * .9; oy = base * k * .45; sx = 1 + k * .6; }
    c.save(); c.translate(cx, cy + oy); c.rotate(rot); c.scale(Math.max(.001, sx), Math.max(.001, sy)); drawCostume(c, m, cos, -h, -h, base); c.restore();
  }
  const ANIM_LEN = { run:1, spin:.8, bounce:.6, wobble:.7, pulse:.6, shake:.5, glitch:.6, squash:.5, jump:.6, flip:.6 };

  /* ---------------------------------------------------------------------------------------------
     One of your blocks, alive in a level. x, y = its top-left square, in blocks (like every block in the game).
     env tells it about the level: where the hero is, which keys are down, how big the level is, and how to tell
     your other blocks about a message.
     --------------------------------------------------------------------------------------------- */
  function Sprite(m, x, y, env) {
    const sp = { x, y, tilt:(m.props && m.props.tilt) || 0, size:100, shown:!m.props || m.props.visible !== false, cos:m.costume || 0,
                 anims:[], fx:{ colour:0, ghost:0, glitch:0, pixelate:0 }, follow:(m.props && m.props.follow !== 'nothing' && m.props.follow) || null,
                 fspeed:(m.props && m.props.followSpeed) || 3, aspeed:100, shape:'square', dead:null, gone:false,
                 vars:Object.fromEntries((m.vars || []).map(v => [v, 0])), seen:new Set(), touchWas:false, startT:performance.now() };
    let threads = [];
    const now = () => performance.now() / 1000;
    const num = v => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
    const clamp = () => { sp.x = Math.max(0, Math.min(env.cols - 1, sp.x)); sp.y = Math.max(0, Math.min(env.rows - 1, sp.y)); };
    function start(op, test) {
      (m.scripts || []).forEach(s => { const h = s.list[0]; if (h && h.op === op && (!test || test(h))) threads.push({ gen:runList(s.list.slice(1)) }); });
    }
    function val(v) {
      if (v === null || v === undefined) return '';
      if (typeof v !== 'object') return v;
      const a = k => val(v.a[k]), hero = env.hero();
      switch (v.op) {
        case 'var': return sp.vars[v.name] === undefined ? 0 : sp.vars[v.name];
        case 'xPos': return Math.round(sp.x * 100) / 100;
        case 'yPos': return Math.round(sp.y * 100) / 100;
        case 'tilt': return sp.tilt;
        case 'size': return Math.round(sp.size);
        case 'cosNum': return sp.cos + 1;
        case 'bgNum': return 1;
        case 'touching': return a('what') === 'hero' ? env.touchingHero(sp) : a('what') === 'edge' ? (sp.x <= 0 || sp.y <= 0 || sp.x >= env.cols - 1 || sp.y >= env.rows - 1) : false;
        case 'keyDown': return a('k') === 'any' ? env.keys.size > 0 : env.keys.has(a('k'));
        case 'ground': return env.heroOnGround();
        case 'dist': return a('what') === 'hero' ? Math.round(Math.hypot(hero.x - sp.x, hero.y - sp.y) * 100) / 100 : 0;
        case 'heroX': return Math.round(hero.x * 100) / 100;
        case 'heroY': return Math.round(hero.y * 100) / 100;
        case 'timer': return Math.round((performance.now() - sp.startT) / 100) / 10;
        case 'add': return num(a('a')) + num(a('b'));
        case 'sub': return num(a('a')) - num(a('b'));
        case 'mul': return num(a('a')) * num(a('b'));
        case 'div': return num(a('b')) === 0 ? 0 : num(a('a')) / num(a('b'));
        case 'mod': { const b = num(a('b')); return b === 0 ? 0 : ((num(a('a')) % b) + b) % b; }
        case 'round': return Math.round(num(a('a')));
        case 'rand': { const lo = num(a('a')), hi = num(a('b')); return Number.isInteger(lo) && Number.isInteger(hi) ? lo + Math.floor(Math.random() * (hi - lo + 1)) : lo + Math.random() * (hi - lo); }
        case 'gt': return num(a('a')) > num(a('b'));
        case 'lt': return num(a('a')) < num(a('b'));
        case 'eq': return String(a('a')).toLowerCase() === String(a('b')).toLowerCase();
        case 'and': return !!a('a') && !!a('b');
        case 'or': return !!a('a') || !!a('b');
        case 'not': return !a('a');
        case 'join': return String(a('a')) + String(a('b'));
      }
      return '';
    }
    const STOP = {};
    function* waitSecs(s) { const end = now() + s; while (now() < end) yield; }
    function* runList(list) { for (const b of list || []) { const r = yield* runBlock(b); if (r === STOP) return STOP; } }
    function* runBlock(b) {
      const a = k => val(b.a[k]), hero = env.hero();
      switch (b.op) {
        case 'move': { const n = num(a('n')), t = sp.tilt * Math.PI / 180, dir = a('dir');
                       if (dir === 'up') sp.y -= n; else if (dir === 'down') sp.y += n; else { const k = dir === 'backward' ? -n : n; sp.x += Math.cos(t) * k; sp.y += Math.sin(t) * k; }
                       clamp(); break; }
        case 'turnR': sp.tilt = (sp.tilt + num(a('n'))) % 360; break;
        case 'turnL': sp.tilt = (sp.tilt - num(a('n'))) % 360; break;
        case 'tiltTo': sp.tilt = num(a('n')); break;
        case 'goTo': { const w = a('where'); if (w === 'hero') { sp.x = hero.x; sp.y = hero.y; } else if (w === 'middle') { sp.x = (env.cols - 1) / 2; sp.y = (env.rows - 1) / 2; }
                       else { sp.x = Math.floor(Math.random() * env.cols); sp.y = Math.floor(Math.random() * env.rows); } break; }
        case 'goXY': sp.x = num(a('x')); sp.y = num(a('y')); clamp(); break;
        case 'glide': { const x0 = sp.x, y0 = sp.y, x1 = num(a('x')), y1 = num(a('y')), s = Math.max(.01, num(a('s'))), t0 = now();
                        while (now() < t0 + s) { const k = (now() - t0) / s; sp.x = x0 + (x1 - x0) * k; sp.y = y0 + (y1 - y0) * k; yield; }
                        sp.x = x1; sp.y = y1; clamp(); break; }
        case 'follow': sp.follow = a('who') === 'hero' ? 'hero' : null; sp.fspeed = num(a('n')); break;
        case 'unfollow': sp.follow = null; break;
        case 'pointAt': sp.tilt = Math.round(Math.atan2(hero.y - sp.y, hero.x - sp.x) * 180 / Math.PI); break;
        case 'chX': sp.x += num(a('n')); clamp(); break;
        case 'setX': sp.x = num(a('n')); clamp(); break;
        case 'chY': sp.y += num(a('n')); clamp(); break;
        case 'setY': sp.y = num(a('n')); clamp(); break;
        case 'edge': if (sp.x <= 0 || sp.x >= env.cols - 1) sp.tilt = 180 - sp.tilt; if (sp.y <= 0 || sp.y >= env.rows - 1) sp.tilt = -sp.tilt; clamp(); break;
        case 'play': sp.anims.push({ n:a('a'), t:0, len:ANIM_LEN[a('a')] || .6 }); break;
        case 'playDone': { const an = { n:a('a'), t:0, len:ANIM_LEN[a('a')] || .6 }; sp.anims.push(an); while (sp.anims.includes(an)) yield; break; }
        case 'stopAnims': sp.anims = []; break;
        case 'kill': sp.dead = { n:a('k'), t:0 }; yield* waitSecs(1.1); sp.shown = false; sp.gone = true; sp.dead = null; break;
        case 'aSpeed': sp.aspeed = Math.max(1, num(a('n'))); break;
        case 'chSize': sp.size = Math.max(5, sp.size + num(a('n'))); break;
        case 'setSize': sp.size = Math.max(5, num(a('n'))); break;
        case 'show': sp.shown = true; sp.gone = false; break;
        case 'hide': sp.shown = false; break;
        case 'setFx': sp.fx[a('fx')] = num(a('n')); break;
        case 'chFx': sp.fx[a('fx')] = (sp.fx[a('fx')] || 0) + num(a('n')); break;
        case 'clearFx': sp.fx = { colour:0, ghost:0, glitch:0, pixelate:0 }; break;
        case 'nextCos': sp.cos = (sp.cos + 1) % m.costumes.length; break;
        case 'setCos': { const i = m.costumes.findIndex(c => c.name === a('c')); if (i >= 0) sp.cos = i; break; }
        case 'setShape': sp.shape = a('sh'); break;
        case 'send': env.send(a('m')); break;
        case 'sendWait': env.send(a('m')); yield; break;
        case 'wait': yield* waitSecs(num(a('n'))); break;
        case 'repeat': { const n = Math.round(num(a('n'))); for (let i = 0; i < n; i++) { if ((yield* runList(b.inner)) === STOP) return STOP; yield; } break; }
        case 'forever': for (;;) { if ((yield* runList(b.inner)) === STOP) return STOP; yield; }
        case 'if': if (val(b.a.b)) { if ((yield* runList(b.inner)) === STOP) return STOP; } break;
        case 'ifElse': if ((yield* runList(val(b.a.b) ? b.inner : b.inner2)) === STOP) return STOP; break;
        case 'waitUntil': while (!val(b.a.b)) yield; break;
        case 'repUntil': while (!val(b.a.b)) { if ((yield* runList(b.inner)) === STOP) return STOP; yield; } break;
        case 'stop': if (a('what') === 'all') threads = []; return STOP;
        case 'delCopy': return STOP;
        case 'resetT': sp.startT = performance.now(); break;
        case 'setVar': sp.vars[a('v')] = isNaN(a('n')) || a('n') === '' ? a('n') : num(a('n')); break;
        case 'chVar': sp.vars[a('v')] = num(sp.vars[a('v')]) + num(a('n')); break;
        case 'showVar': sp.seen.add(a('v')); break;
        case 'hideVar': sp.seen.delete(a('v')); break;
      }
    }
    function step(dt) {
      if (sp.follow === 'hero') {
        const h = env.hero(), dx = h.x - sp.x, dy = h.y - sp.y, d = Math.hypot(dx, dy), st = sp.fspeed * dt;
        if (d > .02) { sp.x += dx / d * Math.min(st, d); sp.y += dy / d * Math.min(st, d); }
      }
      const t = !sp.gone && env.touchingHero(sp);
      if (t && !sp.touchWas) start('whenTouch');
      sp.touchWas = t;
      const these = threads;
      these.forEach(th => {
        if (th.done || !threads.includes(th)) return;
        try { if (th.gen.next().done) th.done = true; } catch (err) { th.done = true; console.error(err); }
      });
      threads = threads.filter(th => !th.done);
      sp.anims.forEach(an => { an.t += dt * sp.aspeed / 100; });
      sp.anims = sp.anims.filter(an => an.t < an.len);
      if (sp.dead) sp.dead.t += dt;
    }
    /* draw it: X, Y = the top-left of its square on the canvas, S = one square, in pixels */
    function draw(c, X, Y, S) {
      if (!sp.shown && !sp.dead) return;
      const base = S * sp.size / 100;
      let ox = 0, oy = 0, rot = sp.tilt * Math.PI / 180, sx = 1, sy = 1, alpha = 1 - Math.min(100, Math.max(0, sp.fx.ghost)) / 100, glitch = sp.fx.glitch;
      sp.anims.forEach(an => {
        const k = an.t / an.len, w = Math.sin(k * Math.PI);
        if (an.n === 'spin') rot += k * Math.PI * 2;
        if (an.n === 'bounce') oy -= Math.abs(Math.sin(k * Math.PI * 2)) * base * .5;
        if (an.n === 'jump') oy -= w * base * 1.2;
        if (an.n === 'wobble') rot += Math.sin(k * Math.PI * 6) * .3 * (1 - k);
        if (an.n === 'pulse') { sx *= 1 + w * .35; sy *= 1 + w * .35; }
        if (an.n === 'shake') ox += Math.sin(k * 60) * base * .12;
        if (an.n === 'squash') { sx *= 1 + w * .4; sy *= 1 - w * .35; }
        if (an.n === 'flip') sx *= Math.cos(k * Math.PI * 2);
        if (an.n === 'glitch') glitch = Math.max(glitch, 60 * (1 - k));
      });
      const run = sp.anims.find(an => an.n === 'run'), cos = run ? (sp.cos + Math.floor(run.t * 8)) % m.costumes.length : sp.cos;
      const cx = X + S / 2 + ox, cy = Y + S / 2 + oy;
      if (sp.dead) { drawKill(c, m, cos, sp.dead.n, Math.min(1, sp.dead.t), cx, cy, base); return; }
      c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(sx, sy); c.globalAlpha *= Math.max(0, alpha);
      if (sp.fx.colour) c.filter = 'hue-rotate(' + Math.round(sp.fx.colour * 3.6) + 'deg)';
      shapePath(c, sp.shape, -base / 2, -base / 2, base); c.clip();
      const px = Math.max(0, sp.fx.pixelate);
      if (px > 0) {
        const n = Math.max(2, Math.round(84 / (1 + px / 6))), tmp = costumeCanvas(m, cos, n);
        c.imageSmoothingEnabled = false; c.drawImage(tmp, -base / 2, -base / 2, base, base); c.imageSmoothingEnabled = true;
      } else drawCostume(c, m, cos, -base / 2, -base / 2, base);
      if (glitch > 0) {                                  // red one way, blue the other. Changes slowly: no flashing
        const o = glitch / 100 * base * .25 * (Math.floor(now() * 3) % 2 ? 1 : -1);
        c.globalCompositeOperation = 'lighter'; c.globalAlpha *= .5;
        c.fillStyle = '#ff0000'; c.fillRect(-base / 2 + o, -base / 2 + o, base, base);
        c.fillStyle = '#0000ff'; c.fillRect(-base / 2 - o, -base / 2 - o, base, base);
        c.globalCompositeOperation = 'source-over';
      }
      c.restore();
      let vy = 0;                                        // variables it shows, above it
      sp.seen.forEach(v => {
        const t = v + ': ' + (sp.vars[v] === undefined ? 0 : sp.vars[v]);
        c.font = '800 ' + Math.round(S * .35) + 'px Nunito, sans-serif'; const w = c.measureText(t).width + S * .3;
        c.fillStyle = '#000a'; c.fillRect(X, Y - S * .55 - vy, w, S * .5); c.fillStyle = '#fff'; c.fillText(t, X + S * .15, Y - S * .18 - vy); vy += S * .55;
      });
    }
    return { sp, start, step, draw, key:k => start('whenKey', h => h.a.k === k || h.a.k === 'any'), message:msg => start('whenGet', h => h.a.m === msg) };
  }
  return { KEY, list, add, remove, byType, drawCostume, Sprite };
})();
