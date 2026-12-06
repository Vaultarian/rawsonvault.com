/* ===== LDLC — Jos's levels =====
   Every level you make is kept (they save themselves), so the levels page can list them
   and PLAY can use them all. Each level has its own blocks, edges and Start pos. */
const LDLC = (() => {
  const LIST = 'jos-ldlc-levels';
  const key = (what, id) => 'jos-ldlc-' + what + '-' + id;     // what = level, edges, start or beaten

  function read(k) {
    try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; }
  }
  function list() { return read(LIST) || []; }
  function keep(levels) { localStorage.setItem(LIST, JSON.stringify(levels)); }

  // the one level LDLC had before there were lots: it becomes Level 1
  function moveOldLevel() {
    if (localStorage.getItem(LIST) !== null) return;
    const old = read('jos-ldlc-level');
    if (!Array.isArray(old) || !old.some(r => r && r.some(Boolean))) { keep([]); return; }
    keep([{ id:'L1', n:1, name:'Level 1', made:Date.now() }]);
    localStorage.setItem(key('level', 'L1'), JSON.stringify(old));
    ['edges', 'start'].forEach(w => {
      const v = localStorage.getItem('jos-ldlc-' + w);
      if (v !== null) localStorage.setItem(key(w, 'L1'), v);
    });
  }

  function make() {
    const levels = list();
    const n = levels.reduce((m, l) => Math.max(m, l.n || 0), 0) + 1;
    const level = { id:'L' + Date.now().toString(36), n, name:'Level ' + n, made:Date.now() };
    levels.push(level);
    keep(levels);
    return level;
  }
  // a level opened by its id that isn't in the list yet goes in the list
  function ensure(id) {
    if (!id || list().some(l => l.id === id)) return;
    const levels = list();
    const n = levels.reduce((m, l) => Math.max(m, l.n || 0), 0) + 1;
    levels.push({ id, n, name:'Level ' + n, made:Date.now() });
    keep(levels);
  }

  // PLAY can use a level once it has a Hero and a Door
  function playable(id) {
    const g = read(key('level', id));
    const all = [];
    if (Array.isArray(g)) g.flat().forEach(c => { for (let k = 0; c && k < 10000; c = c.inner, k++) all.push(c); });   // Jos (25 Nov): as many inside as you like
    return ['hero', 'door'].every(t => all.some(c => c && c.t === t));
  }

  // Jos: right-click a level to rename it or delete it
  function rename(id, name) {
    keep(list().map(l => l.id === id ? Object.assign(l, { name }) : l));
  }
  /* Jos (8 Nov): Beginner, Regular or Advanced, chosen when you create the level. null = an older level (the editor works it out) */
  const DIFFICULTIES = ['beginner', 'regular', 'advanced'];
  function difficulty(id) { const d = localStorage.getItem(key('difficulty', id)); return DIFFICULTIES.includes(d) ? d : null; }
  function setDifficulty(id, d) { if (DIFFICULTIES.includes(d)) localStorage.setItem(key('difficulty', id), d); }
  function remove(id) {
    keep(list().filter(l => l.id !== id));
    ['level', 'edges', 'start', 'beaten', 'size', 'difficulty'].forEach(w => localStorage.removeItem(key(w, id)));
  }

  /* Jos: you can only send a level you have beaten. Beating it saves a fingerprint of the level;
     change anything and the fingerprint doesn't match any more, so you have to beat it again. */
  function fingerprint(id) {
    const s = (localStorage.getItem(key('level', id)) || '') + '|' + (localStorage.getItem(key('edges', id)) || '') ;
    const sz = localStorage.getItem(key('size', id));
    const t = sz ? s + '|' + sz : s;           // an older level has no size, so its fingerprint stays what it was
    let h = 2166136261;
    for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(16) + '-' + t.length;
  }
  const beaten = id => localStorage.getItem(key('beaten', id)) === fingerprint(id);
  function markBeaten(id) { try { localStorage.setItem(key('beaten', id), fingerprint(id)); } catch (e) {} }

  /* ---------- sharing a level ----------
     A level becomes a code: LDLC1. + the level, squashed small. It travels as plain text, so it can go in
     a link or in Dad's Google Form. Coming back in, a code is only ever read as blocks: anything that
     isn't a known block, switch or number is thrown away, and nothing in it is ever run. */
  const KINDS = ['tile', 'hero', 'door', 'spike', 'smallspike', 'sawblade', 'spring', 'coin', 'oneway',
                 'portal', 'trigger', 'button', 'controls', 'dashorb', 'ball', 'hill', 'camera', 'repeater', 'checkpoint', 'textblock', 'devil', 'device',
                 'glideportal', 'heroportal', 'follow', 'air', 'shake', 'glitch'];   // Jos (25 Nov): these were missing, so a level code lost them
  const SWITCH = ['collision', 'deadly', 'visible', 'action', 'disguise', 'needed', 'gravity', 'crush', 'triggers', 'attraction', 'devilmax', 'destroy'];
  const WAYS = ['up', 'down', 'left', 'right'];
  const num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
  const text = (v, most) => typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, '').trim().slice(0, most) : '';
  const keyList = v => Array.isArray(v) ? v.filter(k => typeof k === 'string' && /^[A-Za-z0-9]{1,20}$/.test(k)).slice(0, 8) : [];

  function cleanAction(a) {
    if (!a || typeof a !== 'object') return null;
    const out = { do:['', 'size', 'move', 'props', 'text', 'tilt', 'collision'].includes(a.do) ? a.do : '' };
    if (a.size !== undefined) out.size = num(a.size, .5, 6, 2);
    if (WAYS.includes(a.dir)) out.dir = a.dir;
    if (a.n !== undefined) out.n = num(a.n, 0, 31, 1);
    if (a.chSpeed === true) { out.chSpeed = true; out.speedBy = num(a.speedBy, -50, 50, 1); }      // Movement: Change speed
    if (['set', 'add'].includes(a.nmode)) out.nmode = a.nmode;                                        // Change text/number
    if (a.num !== undefined) out.num = num(a.num, -999999, 999999, 0);
    if (a.sentence !== undefined) out.sentence = text(a.sentence, 60);
    if (a.splash === true) out.splash = true;
    if (typeof a.col === 'boolean') out.col = a.col;                                                  // Change collision
    if (['all', 'player', 'devil'].includes(a.ctype)) out.ctype = a.ctype;
    if (['to', 'by'].includes(a.tmode)) out.tmode = a.tmode;                                          // Tilt
    if (a.deg !== undefined) out.deg = num(a.deg, -720, 720, 90);
    if (a.secs !== undefined) out.secs = num(a.secs, 0, 30, .5);
    if (a.speed !== undefined) out.speed = num(a.speed, 1, 50, 1);
    if (a.wait !== undefined) out.wait = num(a.wait, 0, 30, 0);
    if (a.props && typeof a.props === 'object') {
      out.props = {};
      SWITCH.forEach(k => { if (typeof a.props[k] === 'boolean') out.props[k] = a.props[k]; });
    }
    return out;
  }
  function cleanCell(c, inside) {
    if (!c || typeof c !== 'object' || !KINDS.includes(c.t)) return null;
    const out = { t:c.t, id:Math.round(num(c.id, 1, 1e6, 1)) };
    if (c.p && typeof c.p === 'object') {
      out.p = {};
      SWITCH.forEach(k => { if (typeof c.p[k] === 'boolean') out.p[k] = c.p[k]; });
      if (c.p.strength !== undefined) out.p.strength = num(c.p.strength, 1, 100, 5);
    }
    if (KINDS.includes(c.as) || c.as === 'neededcoin') out.as = c.as;
    if (c.r !== undefined) out.r = Math.round(num(c.r, 0, 3, 0));
    if (c.way === 'down') out.way = 'down';                                // Jos (25 Nov): a one way can be Down
    if (c.tilt !== undefined) out.tilt = num(c.tilt, -720, 720, 0);                                   // Tilt
    if (['player', 'devil'].includes(c.ctype)) out.ctype = c.ctype;                                   // Collision type: only player / only devil
    if (c.vis !== undefined) out.vis = num(c.vis, 0, 100, 100);                                       // Visibility %
    // Jos (25 Nov): group IDs, colour and the Follow block go in a level code too
    const ints = (v, most) => Array.isArray(v) ? v.filter(n => Number.isInteger(n) && n >= 0 && n <= 1e6).slice(0, most) : [];
    if (ints(c.g, 50).length) out.g = ints(c.g, 50);
    if (Number.isInteger(c.grp) && c.grp > 0 && c.grp < 1e6) out.grp = c.grp;                          // Jos (25 Nov): Group
    if (c.col && typeof c.col === 'object') out.col = { h:num(c.col.h, 0, 1, 0), s:num(c.col.s, 0, 1, 0), v:num(c.col.v, 0, 1, 1) };
    if (c.t === 'follow') {
      ['ftid', 'ffid'].forEach(k => { if (c[k] !== undefined) out[k] = Math.round(num(c[k], 0, 1e6, 0)); });
      ['fhero', 'fplus', 'fthero', 'fx', 'fy', 'frot'].forEach(k => { if (c[k] === true) out[k] = true; });
      if (ints(c.fh, 50).length) out.fh = ints(c.fh, 50);
      ['fdelay', 'fmax', 'fmatch', 'fstart', 'facc', 'ffric', 'fsteer', 'fease', 'frad', 'foff'].forEach(k => { if (c[k] !== undefined) out[k] = num(c[k], 0, 1000, 0); });
    }
    if (c.t === 'shake' || c.t === 'glitch') {                                                                             // Jos (26 Nov): the Shake block
      if (c.smode === 'touch') out.smode = 'touch';
      if (c.sstr !== undefined) out.sstr = num(c.sstr, 1, 50, 1);
      if (c.slen !== undefined) out.slen = num(c.slen, .1, 1e6, 1);
      if (c.slenInf === true) out.slenInf = true;
      if (c.t === 'glitch' && c.sstrInf === true) out.sstrInf = true;
    }
    if (c.t === 'hero' && c.view === 'top') out.view = 'top';                                         // Jos (25 Nov): top view hero
    if (c.t === 'textblock') {                                                                         // Text block
      if (['text', 'number'].includes(c.tm)) out.tm = c.tm;
      if (c.tt !== undefined) out.tt = text(c.tt, 60);
      if (typeof c.tn === 'number') out.tn = num(c.tn, -999999, 999999, 0);
      if (c.ts !== undefined) out.ts = num(c.ts, 20, 500, 100);
    }
    if (c.t === 'trigger') {                                                                           // Repeat type
      if (['once', 'enter', 'inside'].includes(c.rep)) out.rep = c.rep;
      if (c.repEvery !== undefined) out.repEvery = num(c.repEvery, .1, 30, 1);
      if (c.by === 'group') { out.by = 'group'; out.byg = Math.round(num(c.byg, 0, 1e6, 0)); }       // Jos (25 Nov): Set off by a group ID
    }
    if (c.t === 'device' && c.dmax !== undefined) out.dmax = num(c.dmax, 1, 99, 3);
    if (c.t === 'devil') {                                                                              // Devil: Attraction, Destroying time, Movement
      if (['type', 'block'].includes(c.attm)) out.attm = c.attm;
      if (typeof c.atype === 'string' && (c.atype === 'player' || c.atype === 'anything' || KINDS.includes(c.atype))) out.atype = c.atype;
      if (c.dtime !== undefined) out.dtime = num(c.dtime, .1, 120, 2);
      if (['platformer', 'top'].includes(c.view)) out.view = c.view;
      if (c.jumpH !== undefined) out.jumpH = num(c.jumpH, .5, 20, 3);
      if (c.speed !== undefined) out.speed = num(c.speed, 10, 300, 100);
    }
    if (c.t === 'devil' && c.att != null) out.att = Math.round(num(c.att, 1, 1e6, 1));                 // Attraction = Block n
    if (WAYS.includes(c.out)) out.out = c.out;
    if (c.pair != null) out.pair = Math.round(num(c.pair, 1, 1e6, 1));
    if (Array.isArray(c.links)) out.links = c.links.slice(0, 300).filter(l => l && typeof l === 'object').map(l => ({
      id:Math.round(num(l.id, 1, 1e6, 1)), delay:num(l.delay, 0, 30, 0),
      actions:(Array.isArray(l.actions) ? l.actions.slice(0, 20) : []).map(cleanAction).filter(Boolean) }));
    if (c.controls && typeof c.controls === 'object') out.controls = {
      left:keyList(c.controls.left), right:keyList(c.controls.right), up:keyList(c.controls.up),
      auto:[-1, 0, 1].includes(c.controls.auto) ? c.controls.auto : 0 };
    if (out.controls && c.controls.jumpH !== undefined) out.controls.jumpH = num(c.controls.jumpH, .5, 20, 2);
    if (out.controls && c.controls.speed !== undefined) out.controls.speed = num(c.controls.speed, 10, 300, 100);
    if (c.t === 'hero') {          // the hero's own Jump power (blocks high) and Speed (% of normal)
      if (c.jumpH !== undefined) out.jumpH = num(c.jumpH, .5, 20, 2);
      if (c.speed !== undefined) out.speed = num(c.speed, 10, 300, 100);

      if (WAYS.includes(c.gravity)) out.gravity = c.gravity;     // which way gravity pulls him from the start
    }
    if (c.t === 'camera') {          // Camera position: the spot, and Moving (way, speed, and the off screen switch)
      if (c.cam && typeof c.cam === 'object') out.cam = { x:Math.round(num(c.cam.x, 0, 159, 0)), y:Math.round(num(c.cam.y, 0, 89, 0)) };
      if (c.cmoving === true) { out.cmoving = true; out.cdir = WAYS.includes(c.cdir) ? c.cdir : 'right'; out.cspeed = num(c.cspeed, .5, 30, 3); }
      if (c.coff === true) out.coff = true;
    }
    if (Array.isArray(c.does)) out.does = c.does.slice(0, 20).filter(a => a && typeof a === 'object').map(a => {
      if (a.do === 'gravity') return { do:'gravity', dir:WAYS.includes(a.dir) ? a.dir : 'down' };
      if (a.do === 'controls') {
        const o = { do:'controls', left:keyList(a.left), right:keyList(a.right), up:keyList(a.up), auto:[-1, 0, 1].includes(a.auto) ? a.auto : 0 };
        if (a.jumpH !== undefined) o.jumpH = num(a.jumpH, .5, 20, 2);
        if (a.speed !== undefined) o.speed = num(a.speed, 10, 300, 100);
        return o;
      }
      return { do:'' };
    });
    const depth = inside === true ? 1 : (inside || 0);                       // Jos (25 Nov): as many blocks inside as you like
    if (depth < 500 && c.inner) { const i = cleanCell(c.inner, depth + 1); if (i) out.inner = i; }
    return out;
  }
  function cleanLevel(o) {
    if (!o || typeof o !== 'object' || o.v !== 1 || !Array.isArray(o.grid)) return null;
    // any size from 12 by 8 to 160 by 90 (Jos: you choose your grid size)
    if (o.grid.length < 8 || o.grid.length > 90) return null;
    if (!o.grid.every(r => Array.isArray(r) && r.length === o.grid[0].length) || o.grid[0].length < 12 || o.grid[0].length > 160) return null;
    const edges = {};
    ['top', 'bottom', 'left', 'right'].forEach(k => { if (['solid', 'edge'].includes(o.edges && o.edges[k])) edges[k] = o.edges[k]; });
    return { name:text(o.name, 40) || 'Shared level', by:text(o.by, 40), difficulty:DIFFICULTIES.includes(o.difficulty) ? o.difficulty : undefined,
             grid:o.grid.map(r => r.map(c => cleanCell(c, false))), edges };
  }

  async function pack(id, name, by) {
    const level = { v:1, name, by, grid:read(key('level', id)), edges:read(key('edges', id)) || {}, difficulty:difficulty(id) || undefined };
    const squashed = new Blob([JSON.stringify(level)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
    const bytes = new Uint8Array(await new Response(squashed).arrayBuffer());
    let bin = '';
    bytes.forEach(b => { bin += String.fromCharCode(b); });
    return 'LDLC1.' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  async function unpack(code) {
    try {
      if (typeof code !== 'string' || !code.startsWith('LDLC1.') || code.length > 100000) return null;
      const bin = atob(code.slice(6).replace(/-/g, '+').replace(/_/g, '/'));
      const bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
      const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const parts = [];
      let size = 0;
      for (;;) {                    // a small code can't be made to unsquash into something enormous
        const { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 1e6) { reader.cancel(); return null; }
        parts.push(value);
      }
      return cleanLevel(JSON.parse(await new Blob(parts).text()));
    } catch (e) { return null; }
  }
  // a shared level goes into My levels as a new level of your own
  function addShared(level) {
    const l = make();
    rename(l.id, level.name);
    if (level.by) keep(list().map(x => x.id === l.id ? Object.assign(x, { by:level.by }) : x));
    localStorage.setItem(key('level', l.id), JSON.stringify(level.grid));
    localStorage.setItem(key('edges', l.id), JSON.stringify(level.edges));
    localStorage.setItem(key('size', l.id), JSON.stringify({ cols:level.grid[0].length, rows:level.grid.length }));
    if (level.difficulty) setDifficulty(l.id, level.difficulty);
    return l;
  }

  moveOldLevel();
  return { list, make, ensure, key, read, playable, difficulty, setDifficulty, rename, remove, beaten, markBeaten, pack, unpack, addShared };
})();
