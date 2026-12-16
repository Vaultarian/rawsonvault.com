/* The Calendar's party: "It's <emoji> <name>!" and real confetti (paper that flips, curly ribbons).
   Used by the Calendar AND the home page, so on a big day (days.js) or the day of one of your events with Animation ticked,
   the party happens wherever you open first. Your events are in this browser's local storage ('jos-calendar-events'). */
(function () {
  var KEY = 'jos-calendar-events';
  var css = document.createElement('style');
  css.textContent = [
    '#confetti{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2000006}',
    '#party{position:fixed;inset:0;z-index:2000005;display:none;align-items:center;justify-content:center;background:#ffffff66;cursor:pointer}',
    '#party.on{display:flex}',
    '#partyCard{background:#fff;border-radius:28px;padding:30px 50px;text-align:center;box-shadow:0 20px 60px #24324f44;',
    '  border:5px solid #ffc94d;animation:calPopIn .7s cubic-bezier(.3,1.6,.5,1);max-width:90vw;font-family:Nunito,sans-serif}',
    '#partyEmoji{font-size:5rem;display:block;animation:calBob 1.4s ease-in-out infinite}',
    '#partyText{font-family:"Fredoka One",cursive;font-size:2.6rem}',
    '#partyText .em{font-family:"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif;margin:0 .15em}',
    '#partyText .g{background:linear-gradient(90deg,#ff7aa2,#ffb84d,#4fd1a5,#5ab8f5,#b28dff,#ff7aa2);background-size:300% 100%;',
    '  -webkit-background-clip:text;background-clip:text;color:transparent;animation:calShine 4s linear infinite}',
    '#partyTease{font-family:"Fredoka One",cursive;font-size:1.5rem;color:#5a6b94;margin-top:6px}',
    '#partyCard small{display:block;margin-top:10px;color:#7d8fb8;font-weight:900}',
    '@keyframes calPopIn{0%{transform:scale(0) rotate(-10deg)}100%{transform:scale(1) rotate(0)}}',
    '@keyframes calBob{50%{transform:translateY(-10px) rotate(6deg)}}',
    '@keyframes calShine{to{background-position:300% 0}}'
  ].join('\n');
  document.head.appendChild(css);

  var partyOn = false, confettiRunning = false;
  function els() {                                  /* the Calendar already has these; the home page gets them made here */
    if (!document.getElementById('party')) {
      var p = document.createElement('div'); p.id = 'party';
      p.innerHTML = '<div id="partyCard"><span id="partyEmoji"></span><div id="partyText"></div><div id="partyTease"></div><small>Click anywhere to close</small></div>';
      document.body.appendChild(p);
    }
    if (!document.getElementById('confetti')) { var c = document.createElement('canvas'); c.id = 'confetti'; document.body.appendChild(c); }
    var party = document.getElementById('party');
    party.onclick = function () { party.classList.remove('on'); partyOn = false; };   /* the confetti stops coming */
  }

  function party(list) {
    els();
    var e = list[0], names = list.map(function (x) { return x.name; });
    document.getElementById('partyEmoji').textContent = e.emoji || '🎉';
    var pt = document.getElementById('partyText'); pt.innerHTML = '';
    function bit(txt, cls) { var sp = document.createElement('span'); sp.className = cls; sp.textContent = txt; pt.appendChild(sp); }
    bit("It's", 'g'); if (e.emoji) bit(e.emoji, 'em'); else bit(' ', 'g'); bit(names.join(' and ') + '!', 'g');
    if (!document.getElementById('partyTease')) {                /* the Calendar's own card: add the teaser line */
      var tz = document.createElement('div'); tz.id = 'partyTease'; pt.parentNode.insertBefore(tz, pt.nextSibling);
    }
    var tease = list.map(function (x) { return x.tease; }).filter(Boolean)[0] || '';
    document.getElementById('partyTease').textContent = tease;
    document.getElementById('partyTease').style.display = tease ? '' : 'none';
    document.getElementById('party').classList.add('on');
    partyOn = true; if (!confettiRunning) confetti();
  }

  function confetti() {
    confettiRunning = true;
    var cv = document.getElementById('confetti'), cx = cv.getContext('2d'), W, H, bits = [], t0 = performance.now(), last = t0;
    function size() { W = cv.width = innerWidth * devicePixelRatio; H = cv.height = innerHeight * devicePixelRatio; }
    size();
    var COLS = [['#ff4d6d', '#c9184a'], ['#ffd23f', '#e0a800'], ['#3ddc97', '#1f9e6a'], ['#4cc9f0', '#1d8fb8'], ['#b28dff', '#7b4fd6'],
                ['#ff9f1c', '#d47500'], ['#ff7aa2', '#d94c7a']];
    var GOLD = ['#ffe08a', '#b8860b'], k = devicePixelRatio;
    function paper(delay) {
      var c = Math.random() < .15 ? GOLD : COLS[Math.floor(Math.random() * COLS.length)];
      return { kind: Math.random() < .25 ? 'round' : 'paper', x: Math.random() * W, y: -20 * k - Math.random() * 120 * k, delay: delay,
               w: (8 + Math.random() * 7) * k, h: (5 + Math.random() * 4) * k, vx: (Math.random() - .5) * 2.5 * k, vy: (1 + Math.random() * 2) * k,
               rot: Math.random() * 6.3, vr: (Math.random() - .5) * .25, flip: Math.random() * 6.3, vf: .08 + Math.random() * .12,
               sway: Math.random() * 6.3, vs: .02 + Math.random() * .04, c: c, gold: c === GOLD };
    }
    function streamer(delay) {
      var c = COLS[Math.floor(Math.random() * COLS.length)];
      return { kind: 'ribbon', x: Math.random() * W, y: -60 * k - Math.random() * 200 * k, delay: delay, vy: (2.6 + Math.random() * .8) * k,
               len: (60 + Math.random() * 60) * k, wid: (5 + Math.random() * 3) * k, ph: Math.random() * 6.3, vph: .06 + Math.random() * .05,
               amp: (8 + Math.random() * 10) * k, c: c };
    }
    for (var i = 0; i < 320; i++) { var pp = paper(Math.random() * 1500); if (i < 90) { pp.delay = 0; pp.y = Math.random() * H * .35; } bits.push(pp); }
    for (i = 0; i < 28; i++) { var rr = streamer(Math.random() * 1200); if (i < 8) { rr.delay = 0; rr.y = Math.random() * H * .3; } bits.push(rr); }
    function frame(now) {
      var dt = Math.min(2.5, (now - last) / 16.7), age = now - t0, alive = 0; last = now;
      cx.clearRect(0, 0, W, H);
      bits.forEach(function (b) {
        var gone = b.kind === 'ribbon' ? b.y - b.len > H : b.y > H + 20 * k;
        if (gone && partyOn) {                     /* fell off the bottom: while the message is open, send it round again from the top */
          var n = b.kind === 'ribbon' ? streamer(0) : paper(0); n.delay = age; n.y = -20 * k - Math.random() * 40 * k; bits[bits.indexOf(b)] = n; b = n;
        }
        if (age < b.delay || b.y > H + 200 * k) { if (age < b.delay) alive++; return; }
        alive++;
        if (b.kind === 'ribbon') {
          b.y += b.vy * dt; b.ph += b.vph * dt;
          cx.strokeStyle = b.c[0]; cx.lineWidth = b.wid; cx.lineCap = 'round'; cx.beginPath();
          for (var s = 0; s <= 14; s++) {                       /* a curly ribbon that wiggles as it falls */
            var yy = b.y - s * b.len / 14, xx = b.x + Math.sin(b.ph + s * .55) * b.amp;
            if (s === 0) cx.moveTo(xx, yy); else cx.lineTo(xx, yy);
          }
          cx.stroke(); return;
        }
        b.vy = Math.min(b.vy + .06 * k * dt, 3.2 * k);           /* gravity, but the air slows it down */
        b.vx *= Math.pow(.99, dt); b.sway += b.vs * dt; b.flip += b.vf * dt; b.rot += b.vr * dt;
        b.x += (b.vx + Math.sin(b.sway) * 1.2 * k) * dt; b.y += b.vy * dt;
        var f = Math.cos(b.flip);                                /* the paper flips over, so we see the front and the back */
        cx.save(); cx.translate(b.x, b.y); cx.rotate(b.rot); cx.scale(1, Math.max(.08, Math.abs(f)));
        cx.fillStyle = f > 0 ? b.c[0] : b.c[1];
        if (b.kind === 'round') { cx.beginPath(); cx.arc(0, 0, b.h * .8, 0, 6.3); cx.fill(); }
        else cx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        if (b.gold && f > .7) { cx.fillStyle = 'rgba(255,255,255,.75)'; cx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * .35); }  /* shiny flash */
        cx.restore();
      });
      if (alive) requestAnimationFrame(frame); else { cx.clearRect(0, 0, W, H); confettiRunning = false; }
    }
    requestAnimationFrame(frame);
  }

  /* today's big days (from days.js), then your own events that have Animation ticked */
  function dueToday() {
    var big = window.CalDays ? CalDays.bigToday() : [];
    return big.concat(mineToday());
  }
  function mineToday() {
    var mine = [], t = new Date();
    try { mine = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) {}
    return mine.filter(function (m) {
      return m.anim && m.m === t.getMonth() && m.d === t.getDate() && (m.every || m.y === t.getFullYear());
    }).map(function (m) { return { emoji: m.emoji || '', name: m.name }; });
  }

  window.CalParty = { party: party, dueToday: dueToday };

  /* On the home page: once the intro, the loading screen and the password lock are out of the way, party (once a day) */
  var me = document.currentScript;
  if (me && me.hasAttribute('data-home')) {
    (function wait() {
      var intro = document.getElementById('rawson-intro'), loader = document.getElementById('canvasContainer'),
          lock = document.getElementById('passLock');
      var busy = (intro && !intro.classList.contains('gone')) ||
                 (loader && document.contains(loader) && getComputedStyle(loader).display !== 'none') ||
                 (lock && !lock.hidden);
      if (busy || !document.body) return setTimeout(wait, 300);
      setTimeout(function () {
        if (lock && !lock.hidden) return wait();   /* the lock popped up after the loader: wait for it too */
        var due = dueToday(), t = new Date(), key = t.getFullYear() + '-' + t.getMonth() + '-' + t.getDate();
        if (!due.length || localStorage.getItem('jos-calendar-partied') === key) return;
        try { localStorage.setItem('jos-calendar-partied', key); } catch (e) {}
        party(due);
      }, 1800);
    })();
  }
})();
