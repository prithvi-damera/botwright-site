/* Botwright — shared page behaviour */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  root.classList.add('js');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* header shadow */
  var hdr = d.querySelector('.hdr');
  function onScroll() { if (hdr) hdr.classList.toggle('sc', scrollY > 8); }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* phone menu */
  var burger = d.querySelector('.burger'), mnav = d.getElementById('mnav');
  if (burger && mnav) {
    burger.addEventListener('click', function () {
      var open = burger.getAttribute('aria-expanded') === 'true';
      burger.setAttribute('aria-expanded', String(!open));
      mnav.hidden = open;
      d.body.style.overflow = open ? '' : 'hidden';
      burger.querySelector('.i-open').style.display = open ? '' : 'none';
      burger.querySelector('.i-close').style.display = open ? 'none' : '';
    });
    mnav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { burger.click(); }
    });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && !mnav.hidden) burger.click(); });
    addEventListener('resize', function () { if (innerWidth > 1023 && !mnav.hidden) burger.click(); });
  }

  /* reveal on scroll */
  var rs = d.querySelectorAll('[data-r]');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rs.forEach(function (el) { io.observe(el); });
  } else rs.forEach(function (el) { el.classList.add('in'); });

  /* number counters: data-count="451.7" data-suf="M+" data-dec="1" */
  var cs = d.querySelectorAll('[data-count]');
  function runCount(el) {
    var end = parseFloat(el.getAttribute('data-count')), dec = +(el.getAttribute('data-dec') || 0),
      pre = el.getAttribute('data-pre') || '', suf = el.getAttribute('data-suf') || '', t0 = null, dur = 1400;
    function fmt(v) { var s = v.toFixed(dec); if (!dec) s = Number(s).toLocaleString('en-US'); return pre + s + suf; }
    if (reduce) { el.textContent = fmt(end); return; }
    function step(t) { if (!t0) t0 = t; var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(end * e); if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  if ('IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { runCount(e.target); co.unobserve(e.target); } });
    }, { threshold: 0.4 });
    cs.forEach(function (el) { co.observe(el); });
  }

  /* toast */
  var toast;
  function say(msg) {
    if (!toast) { toast = d.createElement('div'); toast.className = 'toast'; toast.setAttribute('role', 'status'); d.body.appendChild(toast); }
    toast.textContent = msg; toast.classList.add('on');
    clearTimeout(say.t); say.t = setTimeout(function () { toast.classList.remove('on'); }, 2200);
  }
  window.bwSay = say;

  /* copy buttons: data-copy="text" or data-copy-from="#id" */
  function selectText(node) {
    try { var r = d.createRange(); r.selectNodeContents(node); var s = getSelection(); s.removeAllRanges(); s.addRange(r); } catch (e) {}
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest('[data-copy],[data-copy-from]');
    if (!b) return;
    var src = b.getAttribute('data-copy-from'), node = src ? d.querySelector(src) : null;
    var text = node ? (node.getAttribute('data-text') || node.innerText) : b.getAttribute('data-copy');
    var done = function () { say(b.getAttribute('data-ok') || 'Copied'); };
    var fail = function () { if (node) selectText(node); say('Press Ctrl+C or ⌘C to copy'); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fail);
      else fail();
    } catch (err) { fail(); }
  });

  /* agents page filter */
  var flt = d.querySelector('.flt');
  if (flt) {
    flt.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      flt.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      var f = b.getAttribute('data-f');
      d.querySelectorAll('.unit').forEach(function (u) {
        var tags = (u.getAttribute('data-tags') || '').split(' ');
        u.hidden = !(f === 'all' || tags.indexOf(f) > -1);
      });
      var n = d.querySelectorAll('.unit:not([hidden])').length, out = d.getElementById('flt-n');
      if (out) out.textContent = n + (n === 1 ? ' build' : ' builds');
    });
  }

  /* legal table of contents: mark the section in view */
  var toc = d.querySelector('.toc');
  if (toc && 'IntersectionObserver' in window) {
    var links = {}, secs = [];
    toc.querySelectorAll('a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    d.querySelectorAll('.doc-b section[id]').forEach(function (s) { secs.push(s); });
    var cur = null;
    var to = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) cur = e.target.id; });
      Object.keys(links).forEach(function (k) { links[k].classList.toggle('on', k === cur); });
    }, { rootMargin: '-20% 0px -70% 0px' });
    secs.forEach(function (s) { to.observe(s); });
  }
})();
