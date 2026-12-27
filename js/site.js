/* Botwright — shared page behavior */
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
  function onFx() { var w = fx.map(function (f) { return f(); }); w.forEach(function (g) { if (g) g(); }); } /* all reads, then all writes */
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
      var n = Math.round(prog(el, .88, .42) * words.length);
      return function () { for (var i = 0; i < words.length; i++) words[i].classList.toggle('on', i < n); };
    });
  });

  /* footer wordmark fills letter by letter */
  var fm = d.querySelector('.ftr-mega');
  if (fm) {
    var letters = fm.querySelectorAll('span');
    if (reduce) letters.forEach(function (l) { l.classList.add('on'); });
    else fx.push(function () {
      var r = fm.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight - r.top) / (r.height * .95))), n = Math.round(p * letters.length);
      return function () { letters.forEach(function (l, i) { l.classList.toggle('on', i < n); }); };
    });
  }

  /* process line: the orange line follows you, steps light up */
  d.querySelectorAll('.line-h').forEach(function (line) {
    var sts = line.querySelectorAll('.st');
    if (reduce) { line.style.setProperty('--p', 1); sts.forEach(function (s) { s.classList.add('lit'); }); return; }
    fx.push(function () {
      var p = prog(line, .82, .5);
      return function () {
        line.style.setProperty('--p', p.toFixed(3));
        sts.forEach(function (s, i) { s.classList.toggle('lit', p >= i / Math.max(1, sts.length - 1) - .001 && p > 0); });
      };
    });
  });

  /* the giant price drifts a little as you scroll */
  d.querySelectorAll('.giant').forEach(function (g) {
    if (reduce) return;
    fx.push(function () { var p = prog(g, 1, 0); return function () { g.style.transform = 'translateX(' + (3 - p * 6).toFixed(2) + '%)'; }; });
  });
  requestAnimationFrame(onFx); /* after the first layout, not during it */

  /* the example agent card: three example jobs, steps appear one by one, Approve finishes the job */
  var card = d.querySelector('.agent');
  if (card) {
    var EX = [
      { n: 'Sales agent', ask: 'Find heads of sales at Series A fintechs in London and draft an intro to each.',
        s1: '43 people found', s1s: 'b2bdata.tech · names, roles, work emails', s2: '43 intros written in your voice', s2s: 'Coldemails · from your own mailbox',
        w: 'Waiting for your approval', ws: 'Nothing sends until you say so', ok: 'Approved.', oks: 'Sends go out paced, from your own mailbox' },
      { n: 'Support agent', ask: 'Answer this week\u2019s refund questions from our policy, and flag anything unusual.',
        s1: '28 tickets read', s1s: 'Your help desk · last 7 days', s2: '24 replies drafted, 4 flagged for you', s2s: 'Your refund policy · each answer cites it',
        w: 'Waiting for your approval', ws: 'Replies post after you check them', ok: 'Approved.', oks: '24 replies posted, 4 tickets left for your team' },
      { n: 'Reporting agent', ask: 'Every Monday, send me last week\u2019s pipeline and ad spend, and tell me what changed.',
        s1: 'Pipeline and ad spend pulled', s1s: 'Your CRM and ad accounts · read only', s2: 'Report written, 3 big changes found', s2s: 'Your spreadsheet · charts with sources',
        w: 'Waiting for your approval', ws: 'It runs on schedule once you approve', ok: 'Approved.', oks: 'Scheduled for Mondays at 9:00, sent by email' }
    ];
    var q = function (sel) { return card.querySelector(sel); };
    var steps = card.querySelectorAll('[data-step]'), last = d.getElementById('ag-last'), ap = q('[data-approve]'), log = q('.agent-log');
    var t = last && last.querySelector('[data-ag-t]'), sub = last && last.querySelector('[data-ag-s]'), caret = last && last.querySelector('.caret');
    var F = { n: q('[data-ag-name]'), ask: q('[data-ag-ask]'), s1: q('[data-ag-1]'), s1s: q('[data-ag-1s]'), s2: q('[data-ag-2]'), s2s: q('[data-ag-2s]') };
    var dots = card.querySelectorAll('[data-ag-go]'), cur = 0, timers = [], auto = !reduce, seen = true, rot;
    var fill = function () {
      var e = EX[cur];
      Object.keys(F).forEach(function (k) { if (F[k]) F[k].textContent = e[k]; });
      dots.forEach(function (b, i) { b.setAttribute('aria-pressed', i === cur ? 'true' : 'false'); });
    };
    var play = function () {
      timers.forEach(clearTimeout); timers = [];
      var e = EX[cur];
      if (last) { last.classList.remove('ok'); last.classList.add('wait'); }
      if (t) t.textContent = e.w; if (sub) sub.textContent = e.ws; if (caret) caret.hidden = false;
      if (ap) { ap.disabled = false; ap.textContent = 'Approve'; }
      if (reduce) { steps.forEach(function (s) { s.classList.add('on'); }); return; }
      steps.forEach(function (s) { s.classList.remove('on'); });
      steps.forEach(function (s, i) { timers.push(setTimeout(function () { s.classList.add('on'); }, 900 + i * 750)); });
    };
    var show = function (i, anim) {
      cur = (i + EX.length) % EX.length;
      if (anim && log && log.animate && !reduce) {
        log.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-8px)' }], { duration: 220, easing: 'ease-in', fill: 'forwards' });
        setTimeout(function () { fill(); play(); log.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' }); }, 220);
      } else { fill(); play(); }
    };
    var stop = function () { auto = false; clearInterval(rot); };
    var tick = function () { if (auto && seen && !d.hidden) show(cur + 1, true); };
    if (auto) rot = setInterval(tick, 9000);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { seen = es[0].isIntersecting; }).observe(card);
    ['pointerdown', 'focusin'].forEach(function (ev) { card.addEventListener(ev, stop); });
    dots.forEach(function (b) { b.addEventListener('click', function () { stop(); show(+b.getAttribute('data-ag-go'), true); }); });
    window.bwAgentReplay = function () { stop(); play(); };
    window.bwAgentShow = function (i) { stop(); show(i, false); };
    show(0, false);
    if (ap) ap.addEventListener('click', function () {
      stop();
      timers.forEach(clearTimeout); timers = [];
      steps.forEach(function (s) { s.classList.add('on'); });
      if (last) { last.classList.remove('wait'); last.classList.add('ok'); }
      if (t) t.textContent = EX[cur].ok; if (sub) sub.textContent = EX[cur].oks; if (caret) caret.hidden = true;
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
