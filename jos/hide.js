/* hide.js — Jos's idea (8 Dec 2026).
   In every game, press H to hide the extra buttons (Mods, Language, the
   cursors box) so they don't get in the way of playing. Press H again to
   bring them all back. The home button does not go away: it turns into a
   small circle with a back arrow in it (drawn, not an emoji).
   A small box at the top says "Press H to hide extra buttons". */
(function () {
  'use strict';

  var HIDE = ['#modsBtn', '#modsPanel', '#langBtn', '#langPanel', '#cursorBox', '#estFps', '#acBtn', '#acPanel'];
  var ARROW = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">' +
    '<path d="M15 5 L8 12 L15 19" fill="none" stroke="currentColor" stroke-width="3" ' +
    'stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var css = document.createElement('style');
  css.textContent =
    '#hideTip{position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:100001;' +
    'background:rgba(0,0,0,.55);color:#fff;font:600 12px Nunito,Arial,sans-serif;' +
    'padding:4px 10px;border-radius:8px;pointer-events:none;white-space:nowrap}' +
    'body.hz-hidden #hideTip{display:none}' +
    HIDE.map(function (s) { return 'body.hz-hidden ' + s; }).join(',') + '{display:none!important}' +
    'body.hz-hidden .hz-home{width:40px!important;height:40px!important;padding:0!important;' +
    'border-radius:50%!important;display:flex!important;align-items:center!important;' +
    'justify-content:center!important;font-size:0!important;line-height:0!important}' +
    'body.hz-hidden .hz-home svg{display:block}';
  document.head.appendChild(css);

  /* the home button: a link that goes back to Jos's home page */
  function homeLinks() {
    return Array.prototype.filter.call(document.querySelectorAll('a[href]'), function (a) {
      var h = a.getAttribute('href');
      if (!(h === '../' || h === '..' || h === '../index.html' || h === './')) return false;
      var pos = getComputedStyle(a).position;   // only the button stuck to the screen, not links inside menus
      return a.dataset.hzText !== undefined || pos === 'fixed' || pos === 'absolute';
    });
  }

  var hidden = false;
  function setHidden(on) {
    hidden = on;
    document.body.classList.toggle('hz-hidden', on);
    homeLinks().forEach(function (a) {
      if (on) {
        if (a.dataset.hzText === undefined) a.dataset.hzText = a.innerHTML;
        a.classList.add('hz-home');
        a.setAttribute('aria-label', 'Home');
        a.innerHTML = ARROW;
      } else if (a.dataset.hzText !== undefined) {
        a.innerHTML = a.dataset.hzText;
        delete a.dataset.hzText;
        a.classList.remove('hz-home');
      }
    });
  }

  window.addEventListener('keydown', function (e) {
    if (e.key !== 'h' && e.key !== 'H') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    setHidden(!hidden);
  }, true);

  function start() {
    var tip = document.createElement('div');
    tip.id = 'hideTip';
    tip.textContent = 'Press H to hide extra buttons';
    document.body.appendChild(tip);
  }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
