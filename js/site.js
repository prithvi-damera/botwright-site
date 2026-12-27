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


  /* scroll helpers: one rAF loop for every scroll-linked effect */
  var fx = [];
  function onFx() { fx.forEach(function (f) { f(); }); }
  var ticking = false;
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; onFx(); }); } }, { passive: true });
  addEventListener('resize', onFx);
  function prog(el, start, end) { /* 0 when el's top reaches start*vh, 1 when its bottom reaches end*vh */
    var r = el.getBoundingClientRect(), vh = innerHeight;
    var a = vh * start - r.top, b = (vh * start - vh * end) + r.height;
    return Math.min(1, Math.max(0, a / b));
  }

  /* the statement: words turn ink as you read down */
  d.querySelectorAll('[data-words]').forEach(function (el) {
    var words = [];
    (function split(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = d.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { frag.appendChild(d.createTextNode(t)); return; }
            var w = d.createElement('span'); w.className = 'w'; w.textContent = t; frag.appendChild(w); words.push(w);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1 && !c.classList.contains('pill')) split(c);
        else if (c.nodeType === 1) words.push(c);
      });
    })(el);
    if (reduce) { words.forEach(function (w) { w.classList.add('on'); }); return; }
    fx.push(function () {
      var p = prog(el, .88, .42), n = Math.round(p * words.length);
      for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < n);
    });
  });

  /* footer wordmark fills letter by letter */
  var fm = d.querySelector('.ftr-mega');
  if (fm) {
    var letters = fm.querySelectorAll('span');
    if (reduce) letters.forEach(function (l) { l.classList.add('on'); });
    else fx.push(function () {
      var r = fm.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight - r.top) / (r.height * .95))), n = Math.round(p * letters.length);
      letters.forEach(function (l, i) { l.classList.toggle('on', i < n); });
    });
  }

  /* process line: the orange line follows you, steps light up */
  d.querySelectorAll('.line-h').forEach(function (line) {
    var sts = line.querySelectorAll('.st');
    if (reduce) { line.style.setProperty('--p', 1); sts.forEach(function (s) { s.classList.add('lit'); }); return; }
    fx.push(function () {
      var p = prog(line, .82, .5);
      line.style.setProperty('--p', p.toFixed(3));
      sts.forEach(function (s, i) { s.classList.toggle('lit', p >= i / Math.max(1, sts.length - 1) - .001 && p > 0); });
    });
  });

  /* the giant price drifts a little as you scroll */
  d.querySelectorAll('.giant').forEach(function (g) {
    if (reduce) return;
    fx.push(function () { var p = prog(g, 1, 0); g.style.transform = 'translateX(' + (3 - p * 6).toFixed(2) + '%)'; });
  });
  onFx();

  /* the example agent card: steps appear one by one, Approve finishes the job */
  var card = d.querySelector('.agent');
  if (card) {
    var steps = card.querySelectorAll('[data-step]'), last = d.getElementById('ag-last'), ap = card.querySelector('[data-approve]');
    var t = last && last.querySelector('[data-ag-t]'), sub = last && last.querySelector('[data-ag-s]'), caret = last && last.querySelector('.caret');
    var T0 = t ? t.textContent : '', S0 = sub ? sub.textContent : '';
    var timers = [];
    var play = function () {
      timers.forEach(clearTimeout); timers = [];
      if (last) { last.classList.remove('ok'); last.classList.add('wait'); }
      if (t) t.textContent = T0; if (sub) sub.textContent = S0; if (caret) caret.hidden = false;
      if (ap) { ap.disabled = false; ap.textContent = 'Approve'; }
      if (reduce) { steps.forEach(function (s) { s.classList.add('on'); }); return; }
      steps.forEach(function (s) { s.classList.remove('on'); });
      steps.forEach(function (s, i) { timers.push(setTimeout(function () { s.classList.add('on'); }, 900 + i * 750)); });
    };
    window.bwAgentReplay = play;
    play();
    if (ap) ap.addEventListener('click', function () {
      steps.forEach(function (s) { s.classList.add('on'); });
      if (last) { last.classList.remove('wait'); last.classList.add('ok'); }
      if (t) t.textContent = 'Approved.'; if (sub) sub.textContent = 'Sends go out paced, from your own mailbox'; if (caret) caret.hidden = true;
      ap.disabled = true; ap.textContent = 'Approved';
    });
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
