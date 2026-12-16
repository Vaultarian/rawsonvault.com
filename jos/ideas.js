/* Jos's IDEAS button (home page only), under MODS.
   Click it: blocks fall from the top of the screen, slow down as they land in their place,
   and join together into one big box: Ideas! with every idea Jos has had (from ideas-list.js).
   The + shakes the screen, small cubes fly in from the edges and build the Add an idea box.
   Ideas people send go to Jos's Google Form ("add an idea!"); they come back in ideas-submitted.json. */
(function () {
  var COLS = 8, ROWS = 6;

  var css = document.createElement('style');
  css.textContent = [
    '#ideasBtn{position:fixed;top:10.8rem;right:1rem;z-index:499;border:none;cursor:pointer;',
    '  font-family:"Fredoka One",cursive;font-size:1rem;letter-spacing:.05em;color:#fff;',
    '  background:linear-gradient(90deg,#f2b134,#d9643a);padding:.7rem 1.35rem;border-radius:50px;',
    '  box-shadow:0 4px 14px rgba(0,0,0,.25);transition:transform .12s,box-shadow .12s}',
    '#ideasBtn:hover{transform:scale(1.06);box-shadow:0 8px 22px rgba(0,0,0,.3)}',
    'body.mods-open #ideasBtn{display:none}',
    '@media (max-width:600px){#ideasBtn{font-size:.8rem;padding:.55rem 1rem;top:9.2rem;right:.6rem}}',
    '#ideasShade{position:fixed;inset:0;z-index:1000010;background:rgba(10,14,30,0);pointer-events:none;transition:background .5s}',
    '#ideasShade.on{background:rgba(10,14,30,.45);pointer-events:auto}',
    '#ideasArea{position:fixed;z-index:1000011;pointer-events:none}',
    /* the cursor (and the mod sparkles, rings and mouse buddy) stay in front of the box */
    'body.ideas-open #cursorFire,body.ideas-open .mod-spark,body.ideas-open .mod-ring,body.ideas-open .mod-fwdot,body.ideas-open #modBuddy{z-index:1000020!important}',
    '.ideaBlock{position:absolute;overflow:hidden;will-change:transform}',
    '.ideasFace{border-radius:22px;background:#fffdf7;border:6px solid #3d9595;box-sizing:border-box;',
    '  display:flex;flex-direction:column;padding:14px 26px 12px;font-family:Nunito,sans-serif;color:#24324f;overflow:hidden}',
    '.ideasFace h2{font-family:"Fredoka One",cursive;font-size:3rem;text-align:center;line-height:1.1;margin:0 0 4px;',
    '  background:linear-gradient(90deg,#3d9595,#7a4fb5,#d9643a,#f2b134);-webkit-background-clip:text;background-clip:text;color:transparent}',
    '.ideasKey{display:flex;gap:18px;justify-content:center;flex-wrap:wrap;font-weight:800;font-size:.9rem;color:#5a6a8f;margin-bottom:8px}',
    '.ideasKey span{display:flex;align-items:center;gap:6px}',
    '.ideasKey .stat{width:24px;height:24px;border-radius:6px}',
    '.ideasKey .stat svg{width:18px;height:18px}',
    '.ideasList{flex:1;overflow-y:auto;padding:2px 8px 6px 2px;scrollbar-color:#3d9595 #e6f2f2}',
    '.ideaRow{display:flex;align-items:center;gap:14px;background:#fff;border:3px solid #d6ebea;border-radius:14px;',
    '  padding:9px 12px 9px 16px;margin-bottom:8px;min-height:56px}',
    '.ideaRow .num{font-family:"Fredoka One",cursive;color:#a9bcd6;font-size:1rem;min-width:34px}',
    '.ideaRow .txt{flex:1;font-weight:800;font-size:1.08rem;line-height:1.25}',
    '.ideaRow .when{font-weight:800;font-size:.9rem;color:#7d8fb8;white-space:nowrap;text-align:right}',
    '.stat{width:40px;height:40px;min-width:40px;border-radius:10px;border:3px solid #d9e0ea;background:#fff;',
    '  display:flex;align-items:center;justify-content:center}',
    '.stat svg{width:28px;height:28px;fill:none;stroke-linecap:round;stroke-linejoin:round}',
    '.ideasPlusRow{display:flex;justify-content:center;padding-top:6px}',
    '.ideasPlus{width:120px;height:86px;border:none;background:none;cursor:pointer;padding:0}',
    '.ideasPlus svg{width:100%;height:100%;overflow:visible}',
    '.ideasPlus:hover svg{animation:ideasBuzz .35s}',
    '@keyframes ideasBuzz{25%{transform:rotate(-6deg)}50%{transform:rotate(6deg)}75%{transform:rotate(-3deg)}}',
    '#ideasBox{position:absolute;inset:0;box-shadow:0 20px 60px rgba(0,0,0,.35);opacity:0;pointer-events:none}',
    '.ideaBlock .ideasFace{position:absolute}',
    '#ideasBox.on{pointer-events:auto}',
    '.ideasCloseBtn{position:absolute;top:10px;right:12px;width:40px;height:40px;border-radius:50%;border:none;cursor:pointer;',
    '  background:#e0607e;color:#fff;font-size:1.3rem;font-weight:900}',
    /* ideas people sent: a See description button, their nickname, and the description that opens below */
    '.ideaRow.sent{flex-wrap:wrap;background:#fffef2;border-color:#efe3a6}',
    '.ideaSub{display:flex;align-items:center;gap:10px;margin-top:5px}',
    '.seeDesc{font-family:"Fredoka One",cursive;font-size:.85rem;color:#fff;background:#d9a400;border:none;border-radius:50px;padding:4px 12px;cursor:pointer}',
    '.seeDesc:hover{background:#c08f00}',
    '.ideaSub .by{font-weight:800;font-size:.88rem;color:#a08a3c}',
    '.ideaDesc{display:none;flex-basis:100%;margin:8px 0 2px 48px;padding:10px 14px;background:#fff;border:2px dashed #efe3a6;border-radius:10px;',
    '  font-weight:700;font-size:1rem;line-height:1.4;white-space:pre-wrap}',
    '.ideaRow.open .ideaDesc{display:block}',
    '.ideaSlot{overflow:hidden}',
    /* the Add an idea box (a smaller box inside the big one) */
    '.iaDim{position:absolute;inset:0;border-radius:22px;background:rgba(36,50,79,.28);opacity:0;pointer-events:auto}',
    '.ideasAddFace{position:absolute;box-sizing:border-box;background:#fffdf7;border:5px solid #d9b98c;border-radius:18px;',
    '  padding:16px 22px 14px;font-family:Nunito,sans-serif;color:#24324f;overflow:hidden;box-shadow:0 14px 40px rgba(36,50,79,.3)}',
    '.ideaCube{position:absolute;overflow:hidden;will-change:transform}',
    '.ideaCube .ideasAddFace{box-shadow:none}',
    '.ideasAddFace h3{font-family:"Fredoka One",cursive;font-size:1.6rem;color:#3a4f7a;margin:0 0 4px}',
    '.ideasAddFace label{display:block;font-weight:900;font-size:1.1rem;color:#3a4f7a;margin:8px 0 4px}',
    '.ideasAddFace label i{font-weight:700;color:#7d8fb8}',
    '.iaField input,.iaField textarea{width:100%;box-sizing:border-box;font:inherit;font-size:1.05rem;font-weight:700;padding:9px 12px;border-radius:12px;',
    '  border:3px solid #d9e6f5;background:#fff;color:#24324f;outline:none}',
    '.iaField textarea{height:118px;resize:none}',
    '.iaField input:focus,.iaField textarea:focus{border-color:#5ab8f5}',
    '.iaField.bad input,.iaField.bad textarea{background:#ffe3e3;border-color:#ff9c9c}',
    '.iaCnt{text-align:right;font-weight:900;font-size:.9rem;color:#7d8fb8;margin-top:2px}',
    '.iaCnt.full{color:#e0607e}',
    '.iaRules{list-style:none;margin:6px 0 0;padding:0;font-size:.95rem}',
    '.iaRules li{padding:1px 0;color:#7d8fb8;font-weight:700}',
    '.iaRules li.ok{color:#2aa877}.iaRules li.no{color:#e0607e}',
    '.iaBottom{display:flex;align-items:center;gap:10px;margin-top:8px}',
    '#iaInvalid{flex:1;color:#e0607e;font-family:"Fredoka One",cursive;font-size:1.35rem}',
    '.iaBottom button,.iaPw button{font-family:"Fredoka One",cursive;font-size:1.1rem;border:none;border-radius:50px;cursor:pointer;padding:8px 20px}',
    '.iaCancel{background:#e6ecf5;color:#3a4f7a}.iaSave{background:#2aa877;color:#fff}',
    /* right-click menu and the master password box */
    '.iaMenu{position:fixed;z-index:1000030;background:#fff;border:3px solid #d9e0ea;border-radius:12px;padding:5px;box-shadow:0 8px 24px rgba(0,0,0,.25)}',
    '.iaMenu button{font-family:"Fredoka One",cursive;font-size:1rem;color:#fff;background:#e0485e;border:none;border-radius:8px;padding:7px 16px;cursor:pointer}',
    '.iaPw{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:360px;box-sizing:border-box;background:#fffdf7;border:5px solid #e0485e;',
    '  border-radius:18px;padding:16px 20px;font-family:Nunito,sans-serif;color:#24324f;pointer-events:auto;box-shadow:0 14px 40px rgba(0,0,0,.35)}',
    '.iaPw h4{font-family:"Fredoka One",cursive;font-size:1.3rem;color:#3a4f7a;margin:0 0 8px}',
    '.iaPw input{width:100%;box-sizing:border-box;font:inherit;font-size:1.2rem;padding:8px 12px;border-radius:12px;border:3px solid #d9e6f5;outline:none;letter-spacing:.2em}',
    '.iaPw .msg{font-weight:800;font-size:.95rem;color:#5a6a8f;margin:8px 0;min-height:1.2em}',
    '.iaPw .btns{display:flex;gap:10px;justify-content:flex-end}',
    '.iaPw .ok{background:#e0485e;color:#fff}'
  ].join('\n');
  document.head.appendChild(css);


  /* the four status boxes, drawn (not emojis) */
  var ICON = {
    done:   '<svg viewBox="0 0 28 28"><path d="M6 14.5 L11.5 20 L22 8" stroke="#2aa877" stroke-width="4"/></svg>',
    doing:  '<svg viewBox="0 0 28 28"><circle cx="7" cy="14" r="2.6" fill="#9aa3b2"/><circle cx="14" cy="14" r="2.6" fill="#9aa3b2"/><circle cx="21" cy="14" r="2.6" fill="#9aa3b2"/></svg>',
    todo:   '<svg viewBox="0 0 28 28"><path d="M5 14 H21 M15 8 L21.5 14 L15 20" stroke="#3a7bd5" stroke-width="3.8"/></svg>',
    pending: '<svg viewBox="0 0 28 28"><path d="M14 2.8C9.3 2.8 6.2 6.3 6.2 10.4c0 2.8 1.5 4.6 3.2 6.2.8.8 1 1.6 1 2.6h7.2c0-1 .2-1.8 1-2.6 1.7-1.6 3.2-3.4 3.2-6.2C21.8 6.3 18.7 2.8 14 2.8Z" fill="#ffe45c" stroke="#c9a200" stroke-width="1.4"/><rect x="10.4" y="19.6" width="7.2" height="2.2" rx=".8" fill="#9aa3b2"/><rect x="11" y="22.1" width="6" height="2" rx=".8" fill="#7d8697"/><path d="M12.4 24.9h3.2" stroke="#7d8697" stroke-width="1.6"/><path d="M10.2 6.2q1.6-1.4 3.6-1.5" stroke="#fff" stroke-width="1.4"/></svg>',
    cancelled: '<svg viewBox="0 0 28 28"><path d="M14 2.8C9.3 2.8 6.2 6.3 6.2 10.4c0 2.8 1.5 4.6 3.2 6.2.8.8 1 1.6 1 2.6h7.2c0-1 .2-1.8 1-2.6 1.7-1.6 3.2-3.4 3.2-6.2C21.8 6.3 18.7 2.8 14 2.8Z" fill="#f1f1ec" stroke="#a6a69a" stroke-width="1.4"/><rect x="10.4" y="19.6" width="7.2" height="2.2" rx=".8" fill="#9aa3b2"/><rect x="11" y="22.1" width="6" height="2" rx=".8" fill="#7d8697"/><path d="M12.4 24.9h3.2" stroke="#7d8697" stroke-width="1.6"/><path d="M5.5 5.5L22.5 22.5M22.5 5.5L5.5 22.5" stroke="#e0485e" stroke-width="3"/></svg>',
    no:     '<svg viewBox="0 0 28 28"><path d="M7.5 7.5 L20.5 20.5 M20.5 7.5 L7.5 20.5" stroke="#e0485e" stroke-width="4"/></svg>',
    gaveup: '<svg viewBox="0 0 28 28"><path d="M5 15 L10.5 20.5 L23 6" stroke="#2aa877" stroke-width="3.6"/>' +
            '<path d="M13.5 9.5 L20.5 16.5 M20.5 9.5 L13.5 16.5" stroke="#e0485e" stroke-width="3"/></svg>'
  };
  var NAMES = { done: 'Done', doing: 'Working on it', todo: "Haven't done yet", pending: 'Idea pending', cancelled: 'Idea cancelled (by Jos)', no: 'Never made', gaveup: 'Started, then gave up' };
  var PLUS = '<svg viewBox="0 0 120 86"><defs><radialGradient id="ideasPlusG" cx="50%" cy="50%" r="55%">' +
    '<stop offset="0" stop-color="#4f7a4c"/><stop offset="1" stop-color="#7fa877"/></radialGradient></defs>' +
    '<g fill="none" stroke="#555" stroke-width="1.4" stroke-linecap="round">' +
    '<path d="M22 18 Q8 43 22 68"/><path d="M15 13 Q-1 43 15 73"/><path d="M8 9 Q-10 43 8 77"/>' +
    '<path d="M98 18 Q112 43 98 68"/><path d="M105 13 Q121 43 105 73"/><path d="M112 9 Q130 43 112 77"/></g>' +
    '<circle cx="60" cy="43" r="34" fill="url(#ideasPlusG)" stroke="#444" stroke-width="1"/>' +
    '<path d="M54 24 H66 V37 H79 V49 H66 V62 H54 V49 H41 V37 H54 Z" fill="#000" stroke="#d11" stroke-width="1"/></svg>';
  var MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function nice(when) {               /* "2026-05-16 14:44" -> "16 May 2026, 2:44 pm" */
    var d = when.split(' ')[0].split('-'), t = when.split(' ')[1].split(':'), h = +t[0];
    return (+d[2]) + ' ' + MON[+d[1] - 1] + ' ' + d[0] + ', ' + ((h % 12) || 12) + ':' + t[1] + (h < 12 ? ' am' : ' pm');
  }
  function esc(t) { var e = document.createElement('div'); e.textContent = t; return e.innerHTML; }
  /* ---------- ideas people send with the + ---------- */
  var FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSfFhVb3srqJ8SkXW8CLGYpa4a2bR0Wz5-Z1G6LE5u7aTGmfsQ/formResponse';
  var ENTRY = { idea: 'entry.538908949', desc: 'entry.478096343', nick: 'entry.813751620' };
  var SENT = [];                                   /* from ideas-submitted.json (Alfred reads the form) */
  function mine() { try { return JSON.parse(localStorage.getItem('josIdeasMine') || '[]'); } catch (e) { return []; } }
  function saveMine(a) { try { localStorage.setItem('josIdeasMine', JSON.stringify(a)); } catch (e) {} }
  function low(t) { return String(t || '').trim().toLowerCase(); }
  function same(a, b) { return low(a.text) === low(b.text) && low(a.desc) === low(b.desc); }
  /* ideas cancelled with the master password: crossed bulb at once, gone after 2 days */
  var TWO_DAYS = 2 * 24 * 60 * 60 * 1000;
  function cancels() { try { return JSON.parse(localStorage.getItem('josIdeasCancelled') || '{}'); } catch (e) { return {}; } }
  function cancelKey(it) { return low(it.text) + '|' + low(it.desc); }
  function allIdeas() {
    var a = (window.JOS_IDEAS || []).slice(), cx = cancels(), now = Date.now();
    SENT.forEach(function (x) { a.push(x); });
    mine().forEach(function (m) { if (!SENT.some(function (x) { return same(x, m); })) a.push(m); });   /* sent from this computer, not back yet */
    a = a.filter(function (x) {
      var c = x.sent && cx[cancelKey(x)];
      if (!c) return true;
      if (now - c > TWO_DAYS) return false;            /* cancelled more than 2 days ago: it disappears */
      x.status = 'cancelled'; return true;
    });
    a.forEach(function (x, i) { x._i = i; });
    a.sort(function (x, y) { return x.when < y.when ? -1 : x.when > y.when ? 1 : x._i - y._i; });
    return a;
  }
  function send(fields) {
    var body = new URLSearchParams();
    Object.keys(fields).forEach(function (k) { if (fields[k]) body.append(ENTRY[k], fields[k]); });
    try { fetch(FORM, { method: 'POST', mode: 'no-cors', body: body }).catch(function () {}); } catch (e) {}
  }
  function nowWhen() {
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function rowHTML(it, n) {
    var h = '<div class="ideaRow' + (it.sent ? ' sent' : '') + '"' + (it.sent ? ' data-id="' + String(it.id).replace(/[^\w-]/g, '') + '"' : '') + '>' +
            '<span class="num">' + n + '</span><span class="txt">' + esc(it.text);
    if (it.sent) h += '<span class="ideaSub"><button class="seeDesc">See description</button>' + (it.nick ? '<span class="by">by ' + esc(it.nick) + '</span>' : '') + '</span>';
    h += '</span><span class="when">' + nice(it.when) + '</span><span class="stat" title="' + NAMES[it.status] + '">' + (ICON[it.status] || '') + '</span>';
    if (it.sent) h += '<div class="ideaDesc">' + esc(it.desc || '') + '</div>';
    return h + '</div>';
  }
  function listHTML() {
    var a = allIdeas(), h = '';
    for (var i = a.length - 1; i >= 0; i--) h += rowHTML(a[i], i + 1);   /* newest at the top, the very first idea at the bottom */
    return h;
  }
  function refreshList() { var L = box.querySelector('.ideasList'), y = L.scrollTop; L.innerHTML = listHTML(); L.scrollTop = y; }
  function loadSent() {
    if (location.protocol === 'file:') return;
    fetch('ideas-submitted.json?t=' + Date.now()).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d || !d.ideas) return;
      SENT = d.ideas.map(function (x) { x.sent = true; x.desc = x.desc || ''; return x; });
      saveMine(mine().filter(function (m) { return !SENT.some(function (x) { return same(x, m); }); }));
      if (box && !busy) refreshList();
    }).catch(function () {});
  }

  /* everything inside the box */
  function fill(el) {
    var h = '';
    h += '<button class="ideasCloseBtn" id="ideasClose" title="Close">✕</button>';
    h += '<h2>Ideas!</h2><div class="ideasKey">';
    ['done', 'doing', 'todo', 'pending', 'cancelled', 'no', 'gaveup'].forEach(function (k) { h += '<span><span class="stat">' + ICON[k] + '</span>' + NAMES[k] + '</span>'; });
    h += '</div><div class="ideasList">' + listHTML() + '</div>';
    h += '<div class="ideasPlusRow"><button class="ideasPlus" title="Add an idea">' + PLUS + '</button></div>';
    el.innerHTML = h;
  }

  var btn, shade, area, box, blocks = [], busy = false, open = false;

  function build() {
    btn = document.createElement('button'); btn.id = 'ideasBtn'; btn.textContent = '💡 IDEAS';
    btn.onclick = function () { if (!busy) (open ? closeIt : openIt)(); };
    shade = document.createElement('div'); shade.id = 'ideasShade';
    shade.onclick = function () { if (!busy && open) closeIt(); };
    area = document.createElement('div'); area.id = 'ideasArea';
    box = document.createElement('div'); box.id = 'ideasBox'; box.className = 'ideasFace';
    fill(box);
    box.querySelector('.ideasCloseBtn').onclick = function () { if (!busy) closeIt(); };
    box.addEventListener('click', function (e) {
      var sd = e.target.closest('.seeDesc');
      if (sd) { var r = sd.closest('.ideaRow'); r.classList.toggle('open'); sd.textContent = r.classList.contains('open') ? 'Hide description' : 'See description'; return; }
      if (e.target.closest('.ideasPlus') && !busy && !addOpen) openAdd();
    });
    box.addEventListener('contextmenu', function (e) {             /* right-click an idea someone sent -> Delete */
      var r = e.target.closest('.ideaRow.sent'); if (!r) return;
      e.preventDefault(); showMenu(r, e.clientX, e.clientY);
    });
    loadSent();
    document.body.appendChild(btn); document.body.appendChild(shade); document.body.appendChild(area);
  }

  /* where the big box goes, and the size of each block */
  function layout() {
    var w = Math.min(1300, innerWidth * 0.94), h = Math.min(860, innerHeight * 0.88);
    area.style.width = w + 'px'; area.style.height = h + 'px';
    area.style.left = (innerWidth - w) / 2 + 'px'; area.style.top = (innerHeight - h) / 2 + 'px';
    return { w: w, h: h, top: (innerHeight - h) / 2 };
  }

  /* a little animation engine: run step(t) for ms milliseconds, t goes 0 -> 1 */
  function animate(ms, step, done) {
    var t0 = performance.now();
    (function frame(now) {
      var t = Math.min(1, (now - t0) / ms); step(t);
      if (t < 1) requestAnimationFrame(frame); else if (done) done();
    })(t0);
  }
  function easeOut(t) { return 1 - Math.pow(1 - t, 4); }     /* fast at first, then slowing right down */

  function openIt() {
    busy = true; open = true; document.body.classList.add('ideas-open');
    var L = layout(), bw = L.w / COLS, bh = L.h / ROWS, last = 0;
    area.innerHTML = ''; area.appendChild(box); box.classList.remove('on'); box.style.opacity = 0; blocks = [];
    shade.classList.add('on');
    for (var r = 0; r < ROWS; r++) {
      for (var c = 0; c < COLS; c++) {
        var b = document.createElement('div'); b.className = 'ideaBlock';
        b.style.left = c * bw + 'px'; b.style.top = r * bh + 'px';
        b.style.width = Math.ceil(bw) + 1 + 'px'; b.style.height = Math.ceil(bh) + 1 + 'px';
        /* each block is a real piece of the box: a window onto a copy of the whole box, moved so only its own piece shows */
        var face = box.cloneNode(true); face.removeAttribute('id'); face.style.opacity = 1; face.style.boxShadow = 'none';
        face.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
        face.querySelectorAll('radialGradient').forEach(function (g, gi) { g.id = 'ideasPlusG' + r + '_' + c; });
        face.querySelectorAll('circle[fill^="url"]').forEach(function (cc) { cc.setAttribute('fill', 'url(#ideasPlusG' + r + '_' + c + ')'); });
        face.style.width = L.w + 'px'; face.style.height = L.h + 'px';
        face.style.left = -c * bw + 'px'; face.style.top = -r * bh + 'px';
        b.appendChild(face);
        /* each block starts above the top of the screen */
        b.startY = -(L.top + (r + 1) * bh + 40 + Math.random() * 160);
        /* the bottom row lands first, then the rows on top of it, like stacking */
        b.delay = (ROWS - 1 - r) * 140 + Math.random() * 220; b.dur = 900 + Math.random() * 300;
        b.style.transform = 'translateY(' + b.startY + 'px)';
        last = Math.max(last, b.delay + b.dur);
        area.appendChild(b); blocks.push(b);
      }
    }
    animate(last, function (t) {
      var now = t * last;
      blocks.forEach(function (b) {
        var k = Math.max(0, Math.min(1, (now - b.delay) / b.dur));
        b.style.transform = 'translateY(' + (b.startY * (1 - easeOut(k))) + 'px)';
      });
    }, function () {
      /* every piece has landed: swap them for the real box (it looks the same), and its shadow fades in */
      box.style.opacity = 1; box.style.boxShadow = 'none';
      blocks.forEach(function (b) { b.remove(); }); blocks = [];
      box.classList.add('on');
      animate(350, function (t) { box.style.boxShadow = '0 20px 60px rgba(0,0,0,' + (.35 * t) + ')'; }, function () { busy = false; });
    });
  }

  /* ---------- the + : the screen shakes, then small cubes fly in from the edges and build the Add an idea box ---------- */
  var ADD_HTML = '<h3>💡 Add an idea</h3>' +
    '<label for="iaTitle">Title</label><div class="iaField" id="iaTitleF"><input type="text" id="iaTitle" maxlength="30" autocomplete="off"></div><div class="iaCnt" id="iaTCnt">0/30</div>' +
    '<label for="iaDesc">Description</label><div class="iaField" id="iaDescF"><textarea id="iaDesc"></textarea></div><div class="iaCnt" id="iaDCnt">0/100 W</div>' +
    '<label for="iaNick">Add a nickname! <i>(optional)</i></label><div class="iaField"><input type="text" id="iaNick" maxlength="12" autocomplete="off"></div>' +
    '<ul class="iaRules"><li data-r="min">More than two words</li><li data-r="two">One or more sentences</li>' +
    '<li data-r="max">Less than 15 sentences</li><li data-r="words">Less than 100 words</li><li data-r="rep">No repeating words</li>' +
    '<li data-r="clean">No bad language</li></ul>' +
    '<div class="iaBottom"><div id="iaInvalid"></div><button class="iaCancel">Cancel</button><button class="iaSave">Add ✓</button></div>';
  var addEl, dimEl, addOpen = false;
  function $(id) { return document.getElementById(id); }

  /* Jos's rules, the same as the Calendar's */
  var SMALL = ('a an the and or but so to of in on at by for with from up is am are was were be been it its i me my we us our ' +
               'you your he him his she her they them their this that these those there then than as if not no do did has have had will can').split(' ');
  function wordsOf(t) { return (t.toLowerCase().match(/[a-z0-9']+/g) || []); }
  function sentencesOf(t) { return t.split(/[.!?]+/).filter(function (x) { return wordsOf(x).length > 0; }).length; }
  function rules() {
    var w = wordsOf($('iaDesc').value), n = sentencesOf($('iaDesc').value), seen = {}, rep = false;
    w.forEach(function (x, i) {
      if (i > 0 && w[i - 1] === x) rep = true;
      if (SMALL.indexOf(x) < 0) { seen[x] = (seen[x] || 0) + 1; if (seen[x] > 2) rep = true; }
    });
    var t = wordsOf($('iaTitle').value).concat(w), tl = {};   /* the title's words count too: "food" + "food food food" is not allowed */
    t.forEach(function (x) { if (SMALL.indexOf(x) < 0) { tl[x] = (tl[x] || 0) + 1; if (tl[x] > 2) rep = true; } });
    return { min: w.length > 2, two: n >= 1, max: n < 15, words: w.length < 100, rep: !rep, clean: !rude($('iaTitle').value + ' ' + $('iaDesc').value + ' ' + $('iaNick').value), count: w.length };
  }
  /* No bad language: the same word list Alfred uses on the Mac (number-for-letter swaps like sh1t are undone first) */
  var RUDE = ["fuck", "fuk", "shit", "shite", "bitch", "bastard", "cunt", "dick", "cock", "penis", "vagina", "pussy", "arse", "ass", "wank", "twat", "prick", "slut", "whore", "piss", "bollock", "tit", "boob", "sex", "porn", "nazi", "hitler", "nigg", "nig", "fag", "retard", "spaz", "kill", "die", "poo", "pee", "butt", "crap", "damn", "hell", "suck", "stupid", "idiot", "dumb", "loser", "hate", "kys", "wtf", "stfu", "gay", "paki"];
  function rude(t) {
    var low = t.toLowerCase().replace(/\b(\w)[ ._-](?=\w\b)/g, '$1'), flat = low.replace(/[0-9@$!]/g, function (c) { return {'0':'o','1':'i','2':'z','3':'e','4':'a','5':'s','6':'g','7':'t','8':'b','9':'g','@':'a','$':'s','!':'i'}[c]; }).replace(/(.)\1+/g, '$1');
    /* short words only count as whole words (so "assassin" and "skill" are fine), longer ones also inside a word */
    return RUDE.some(function (w) { var re = new RegExp('\\b' + w + (w.length <= 4 ? '(s|es|ed|ing|er|y)?\\b' : '')); return re.test(low) || re.test(flat); });
  }
  function showRules(final) {
    var title = $('iaTitle').value, r = rules(), started = $('iaDesc').value.trim().length > 0 || !r.clean || final, allOk = true;
    $('iaTCnt').textContent = title.length + '/30'; $('iaTCnt').className = 'iaCnt' + (title.length >= 30 ? ' full' : '');
    $('iaDCnt').textContent = r.count + '/100 W'; $('iaDCnt').className = 'iaCnt' + (r.count >= 100 ? ' full' : '');
    addEl.querySelectorAll('.iaRules li').forEach(function (li) {
      var ok = r[li.dataset.r]; if (!ok) allOk = false;
      li.className = started ? (ok ? 'ok' : 'no') : '';
      li.textContent = (started ? (ok ? '✓ ' : '✗ ') : '') + li.textContent.replace(/^[✓✗] /, '');
    });
    var titleOk = title.trim().length > 0;
    $('iaDescF').className = 'iaField' + (started && !allOk ? ' bad' : '');
    $('iaTitleF').className = 'iaField' + (final && !titleOk ? ' bad' : '');
    $('iaInvalid').textContent = (started && !allOk) || (final && !titleOk) ? 'Invalid' : '';
    return allOk && titleOk;
  }
  function wireAdd() {
    ['iaTitle', 'iaDesc', 'iaNick'].forEach(function (id) { $(id).addEventListener('input', function () { showRules(false); }); });
    $('iaTitle').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('iaDesc').focus(); });
    addEl.addEventListener('keydown', function (e) {              /* typing here must not set off the page's own keys */
      e.stopPropagation(); if (e.key === 'Escape' && !busy) closeAdd();
    });
    addEl.querySelector('.iaCancel').onclick = function () { if (!busy) closeAdd(); };
    addEl.querySelector('.iaSave').onclick = function () { if (!busy && showRules(true)) addIdea(); };
  }
  function openAdd() {
    busy = true; addOpen = true;
    var W = area.offsetWidth, H = area.offsetHeight, pw = Math.min(620, W - 80), ph = Math.min(660, H - 30), px = (W - pw) / 2, py = (H - ph) / 2;
    if (!addEl) { addEl = document.createElement('div'); addEl.id = 'ideasAdd'; addEl.className = 'ideasAddFace'; addEl.innerHTML = ADD_HTML; area.appendChild(addEl); wireAdd(); }
    dimEl = document.createElement('div'); dimEl.className = 'iaDim'; dimEl.onclick = function () { if (!busy) closeAdd(); };
    area.appendChild(dimEl); area.appendChild(addEl);
    $('iaTitle').value = ''; $('iaDesc').value = ''; $('iaNick').value = ''; showRules(false);
    addEl.style.cssText = 'left:0;top:0;width:' + pw + 'px;opacity:0;pointer-events:none';     /* measure how tall it needs to be */
    ph = Math.min(addEl.offsetHeight, H - 30); py = (H - ph) / 2;
    addEl.style.cssText = 'left:' + px + 'px;top:' + py + 'px;width:' + pw + 'px;height:' + ph + 'px;opacity:0;pointer-events:none';
    animate(520, function (t) {                                    /* 1. the screen shakes */
      var a = 16 * (1 - t);
      area.style.transform = 'translate(' + (Math.random() * 2 - 1) * a + 'px,' + (Math.random() * 2 - 1) * a + 'px) rotate(' + (Math.random() * 2 - 1) * a * .06 + 'deg)';
      dimEl.style.opacity = t;
    }, function () { area.style.transform = ''; cubes(px, py, pw, ph); });
  }
  function cubes(px, py, pw, ph) {                                 /* 2. small cubes fly in from all four edges and lock together */
    var C = 10, R = 10, cw = pw / C, ch = ph / R, ax = parseFloat(area.style.left), ay = parseFloat(area.style.top), list = [], last = 0;
    for (var r = 0; r < R; r++) for (var c = 0; c < C; c++) {
      var b = document.createElement('div'), x = px + c * cw, y = py + r * ch, sx, sy, side = Math.floor(Math.random() * 4);
      b.className = 'ideaCube';
      b.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + (Math.ceil(cw) + 1) + 'px;height:' + (Math.ceil(ch) + 1) + 'px';
      var f = addEl.cloneNode(true); f.removeAttribute('id'); f.querySelectorAll('[id]').forEach(function (n) { n.removeAttribute('id'); });
      f.style.cssText = 'left:' + (-c * cw) + 'px;top:' + (-r * ch) + 'px;width:' + pw + 'px;height:' + ph + 'px';
      b.appendChild(f);
      if (side === 0) { sx = -cw - 20 - Math.random() * 90; sy = Math.random() * innerHeight; }
      else if (side === 1) { sx = innerWidth + 20 + Math.random() * 90; sy = Math.random() * innerHeight; }
      else if (side === 2) { sx = Math.random() * innerWidth; sy = -ch - 20 - Math.random() * 90; }
      else { sx = Math.random() * innerWidth; sy = innerHeight + 20 + Math.random() * 90; }
      b.dx = sx - (ax + x); b.dy = sy - (ay + y); b.rot = (Math.random() * 2 - 1) * 280;
      b.delay = Math.random() * 450; b.dur = 750 + Math.random() * 350; last = Math.max(last, b.delay + b.dur);
      b.style.transform = 'translate(' + b.dx + 'px,' + b.dy + 'px) rotate(' + b.rot + 'deg) scale(.45)';
      area.appendChild(b); list.push(b);
    }
    animate(last, function (t) {
      var now = t * last;
      list.forEach(function (b) {
        var e = easeOut(Math.max(0, Math.min(1, (now - b.delay) / b.dur)));
        b.style.transform = 'translate(' + b.dx * (1 - e) + 'px,' + b.dy * (1 - e) + 'px) rotate(' + b.rot * (1 - e) + 'deg) scale(' + (.45 + .55 * e) + ')';
        b.style.borderRadius = 8 * (1 - e) + 'px';
      });
    }, function () {
      addEl.style.opacity = 1; addEl.style.pointerEvents = 'auto';
      list.forEach(function (b) { b.remove(); });
      busy = false; $('iaTitle').focus();
    });
  }
  function closeAdd(after) {
    busy = true;
    animate(300, function (t) { addEl.style.opacity = 1 - t; dimEl.style.opacity = 1 - t; }, function () {
      addEl.style.pointerEvents = 'none'; addEl.remove(); dimEl.remove(); addOpen = false; busy = false;
      if (after) after();
    });
  }
  function addIdea() {                                             /* send it to Jos's form, keep a copy here, then slide it into the list */
    var it = { id: 'L' + Date.now(), when: nowWhen(), text: $('iaTitle').value.trim(), desc: $('iaDesc').value.trim(),
               nick: $('iaNick').value.trim().slice(0, 12), status: 'pending', sent: true };
    send({ idea: it.text, desc: it.desc, nick: it.nick });
    var m = mine(); m.push(it); saveMine(m);
    closeAdd(slideIn);
  }
  function slideIn() {                                             /* the list slides down, and your idea fades in at the top */
    busy = true;
    var L = box.querySelector('.ideasList'), y0 = L.scrollTop;
    animate(y0 > 0 ? 350 : 1, function (t) { L.scrollTop = y0 * (1 - easeOut(t)); }, function () {
      L.innerHTML = listHTML(); L.scrollTop = 0;
      var row = L.firstElementChild, slot = document.createElement('div');
      slot.className = 'ideaSlot'; L.insertBefore(slot, row); slot.appendChild(row);
      var h = row.offsetHeight + 8; row.style.opacity = 0; slot.style.height = '0px';
      animate(600, function (t) { slot.style.height = h * easeOut(t) + 'px'; }, function () {
        animate(700, function (t) { row.style.opacity = t; row.style.transform = 'scale(' + (1.06 - .06 * t) + ')'; }, function () {
          L.insertBefore(row, slot); slot.remove(); row.style.transform = ''; busy = false;
        });
      });
    });
  }

  /* ---------- right-click -> Delete -> master password ---------- */
  var menuEl, pwEl;
  /* The page only keeps a scrambled fingerprint of the master password (PBKDF2, 150,000 rounds), never the password itself. */
  var PW_HASH = '0ff481521eedc89bc4f77ded417e038e86771f6bd8590d141e6b44a0ecc3a844';
  function checkPassword(t) {
    try {
      var enc = new TextEncoder();
      return crypto.subtle.importKey('raw', enc.encode(t), 'PBKDF2', false, ['deriveBits']).then(function (k) {
        return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('jos-ideas-box'), iterations: 150000 }, k, 256);
      }).then(function (b) {
        return Array.prototype.map.call(new Uint8Array(b), function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('') === PW_HASH;
      });
    } catch (e) { return Promise.resolve(false); }
  }
  function hideMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } }
  function showMenu(row, x, y) {
    hideMenu();
    menuEl = document.createElement('div'); menuEl.className = 'iaMenu'; menuEl.innerHTML = '<button>Delete</button>';
    menuEl.style.left = x + 'px'; menuEl.style.top = y + 'px';
    document.body.appendChild(menuEl);
    menuEl.firstChild.onclick = function () { hideMenu(); askPassword(row); };
  }
  document.addEventListener('mousedown', function (e) { if (menuEl && !menuEl.contains(e.target)) hideMenu(); }, true);
  function askPassword(row) {
    if (pwEl) pwEl.remove();
    pwEl = document.createElement('div'); pwEl.className = 'iaPw';
    pwEl.innerHTML = '<h4>Enter master password</h4><input type="password" autocomplete="off"><div class="msg"></div>' +
                     '<div class="btns"><button class="iaCancel">Cancel</button><button class="ok">Delete</button></div>';
    area.appendChild(pwEl);
    var inp = pwEl.querySelector('input'), msg = pwEl.querySelector('.msg'), el = pwEl;
    function done() { el.remove(); if (pwEl === el) pwEl = null; }
    function go() {
      var typed = inp.value; if (!typed) return;
      checkPassword(typed).then(function (ok) {
        if (!ok) {                                     /* wrong: say so, wobble, try again */
          msg.textContent = 'Wrong password'; msg.style.color = '#e0485e'; inp.value = ''; inp.focus();
          animate(400, function (t) { el.style.transform = 'translate(calc(-50% + ' + Math.sin(t * 30) * 10 * (1 - t) + 'px),-50%)'; });
          return;
        }
        /* right: the idea is cancelled now, and Alfred is told too so it is cancelled for everyone */
        var text = row.querySelector('.txt').firstChild.textContent, desc = row.querySelector('.ideaDesc').textContent;
        send({ idea: '#DELETE ' + row.dataset.id + ' | ' + text, desc: typed });
        var cx = cancels(), key = low(text) + '|' + low(desc), again = !!cx[key];
        cx[key] = again ? 1 : Date.now();               /* the second time: as if it was cancelled long ago, so it goes now */
        try { localStorage.setItem('josIdeasCancelled', JSON.stringify(cx)); } catch (e) {}
        done();
        if (again) {                                     /* already cancelled: it disappears straight away */
          var h = row.offsetHeight + 8; row.style.overflow = 'hidden';
          animate(450, function (t) {
            row.style.opacity = 1 - t; row.style.height = (h - 8) * (1 - t) + 'px'; row.style.marginBottom = 8 * (1 - t) + 'px';
            row.style.paddingTop = row.style.paddingBottom = 9 * (1 - t) + 'px'; row.style.borderWidth = 3 * (1 - t) + 'px';
          }, function () { row.remove(); });
          return;
        }
        var st = row.querySelector('.stat');
        animate(250, function (t) { st.style.transform = 'scale(' + (1 - t) + ')'; }, function () {
          st.innerHTML = ICON.cancelled; st.title = NAMES.cancelled;
          animate(350, function (t) { st.style.transform = 'scale(' + (1 + .25 * Math.sin(t * Math.PI) ) * t + ')'; }, function () { st.style.transform = ''; });
        });
      });
    }
    pwEl.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'Escape') done(); });
    pwEl.querySelector('.iaCancel').onclick = done;
    pwEl.querySelector('.ok').onclick = go;
    inp.focus();
  }

  function closeIt() {
    hideMenu(); addOpen = false; pwEl = null;
    busy = true; open = false; box.classList.remove('on'); shade.classList.remove('on');
    setTimeout(function () { document.body.classList.remove('ideas-open'); }, 400);
    animate(400, function (t) { box.style.opacity = 1 - t; }, function () { area.innerHTML = ''; busy = false; });
  }

  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && open && !busy) closeIt(); });
  if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
  window.__ideas = { open: function () { openIt(); }, close: function () { closeIt(); }, busy: function () { return busy; }, adding: function () { return addOpen; } };
})();
