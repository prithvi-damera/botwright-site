/* Botwright — the robot: assembly, brain switch, workshop, configurator, assembly line */
(function () {
  'use strict';
  var d = document, NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canAnim = !!(Element.prototype.animate) && !reduce;
  function $$(s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); }
  function key(p) { return p.getAttribute('data-sub') || p.getAttribute('data-part'); }

  /* where each part flies in from: dx, dy, rotate, scale */
  var FROM = {
    deploy: [0, 300, 0, 1], legs: [0, 240, 0, 1], torso: [0, -360, -8, 1], router: [0, -260, 0, 1],
    memory: [-360, 40, -120, .6], autopilot: [-320, 180, 60, .6], power: [360, -20, 24, 1], tools: [340, 140, 0, 1],
    email: [-340, -60, -38, 1], linkedin: [340, -60, 38, 1], sockets: [0, 0, 0, .01], brain: [0, -460, 12, 1],
    eyes: [0, -40, 0, .2], voice: [0, 40, 0, .3]
  };
  var ORDER = ['deploy', 'legs', 'torso', 'router', 'memory', 'autopilot', 'power', 'tools', 'email', 'linkedin', 'sockets', 'brain', 'eyes', 'voice'];
  /* exploded-view directions */
  var OUT = {
    deploy: [0, 46], legs: [0, 22], torso: [0, 0], router: [118, -16], memory: [-150, 8], autopilot: [-118, 78], power: [150, -4],
    tools: [0, 78], email: [-78, 12], linkedin: [78, 12], sockets: [0, 34], brain: [0, -74], eyes: [-130, -96], voice: [130, -70]
  };

  function center(el) {
    try { var b = el.getBBox(); return [b.x + b.width / 2, b.y + b.height / 2]; } catch (e) { return [320, 350]; }
  }
  function spark(svg, at, scale) {
    if (!canAnim) return;
    var host = svg.querySelector('.bot-body') || svg, g = d.createElementNS(NS, 'g');
    g.setAttribute('class', 'spark');
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * Math.PI * 2, l = d.createElementNS(NS, 'line');
      l.setAttribute('x1', at[0] + Math.cos(a) * 10); l.setAttribute('y1', at[1] + Math.sin(a) * 10);
      l.setAttribute('x2', at[0] + Math.cos(a) * 22); l.setAttribute('y2', at[1] + Math.sin(a) * 22);
      g.appendChild(l);
    }
    g.style.transformBox = 'view-box'; g.style.transformOrigin = at[0] + 'px ' + at[1] + 'px';
    host.appendChild(g);
    var an = g.animate([{ transform: 'scale(.4)', opacity: 1 }, { transform: 'scale(' + (scale || 1.5) + ')', opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
    an.onfinish = function () { g.remove(); };
  }
  function snap(p) { p.classList.remove('snap'); p.getBoundingClientRect(); p.classList.add('snap'); setTimeout(function () { p.classList.remove('snap'); }, 520); }

  /* fly every part in, in order */
  function assemble(svg, o) {
    o = o || {};
    var parts = $$('.part', svg).filter(function (p) { return !p.classList.contains('off'); });
    if (!canAnim) { svg.classList.add('alive'); return; }
    var step = o.step || 115, dur = o.dur || 760, base = o.delay || 0, last = 0;
    parts.sort(function (a, b) { return ORDER.indexOf(key(a)) - ORDER.indexOf(key(b)); });
    parts.forEach(function (p, i) {
      var f = FROM[key(p)] || [0, -200, 0, 1], delay = base + i * step;
      last = Math.max(last, delay + dur);
      var an = p.animate([
        { transform: 'translate(' + f[0] + 'px,' + f[1] + 'px) rotate(' + f[2] + 'deg) scale(' + f[3] + ')', opacity: 0 },
        { offset: .7, opacity: 1 },
        { transform: 'translate(0px,0px) rotate(0deg) scale(1)', opacity: 1 }
      ], { duration: dur, delay: delay, easing: 'cubic-bezier(.18,.9,.24,1.12)', fill: 'backwards' });
      an.onfinish = function () { snap(p); if (o.sparks !== false) spark(svg, center(p), 1.4); };
    });
    setTimeout(function () { svg.classList.add('alive'); if (o.done) o.done(); }, last + 120);
  }

  /* brain switch (hero + configurator labels) */
  var GL = '01<>/#=+*%&';
  function glitch(t, to) {
    if (!canAnim) { t.textContent = to; return; }
    var n = 0, max = 9, from = t.textContent;
    clearInterval(t._g);
    t._g = setInterval(function () {
      n++;
      var s = '';
      for (var i = 0; i < to.length; i++) s += (i < (n / max) * to.length) ? to[i] : GL[(Math.random() * GL.length) | 0];
      t.textContent = s;
      if (n >= max) { clearInterval(t._g); t.textContent = to; }
    }, 38);
  }
  function setBrain(v) {
    var card = d.querySelector('.agent-in');
    var swap = function () {
      $$('[data-brain-label]').forEach(function (t) { glitch(t, v); });
      $$('[data-brain-name]').forEach(function (e) { e.textContent = v; });
      if (window.bwAgentReplay) window.bwAgentReplay();
    };
    $$('.bot .part[data-part="eyes"], .bot .part[data-part="brain"]').forEach(snap);
    if (card && canAnim) {
      card.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(-90deg)', offset: .5 }, { transform: 'rotateY(0deg)' }], { duration: 900, easing: 'cubic-bezier(.65,0,.35,1)' });
      setTimeout(swap, 450);
    } else swap();
  }
  $$('[data-brain-ctl] input').forEach(function (inp) {
    inp.addEventListener('change', function () { if (inp.checked) setBrain(inp.value); });
  });

  /* hero */
  var hero = d.getElementById('hero-bot');
  if (hero) {
    if ('IntersectionObserver' in window && canAnim) assemble(hero, { delay: 350 });
    else hero.classList.add('alive');
  }

  /* 404 robot: just alive */
  var nf = d.getElementById('nf-bot');
  if (nf) nf.classList.add('alive');

  /* workshop: callouts highlight parts */
  var ws = d.getElementById('ws-bot');
  if (ws) {
    var btns = $$('[data-pbtn]'), arts = $$('[data-pa]'), sel = btns.length ? btns[0].getAttribute('data-pbtn') : null;
    var light = function (k) {
      if (!k) { ws.classList.remove('focus'); return; }
      ws.classList.add('focus');
      $$('.part', ws).forEach(function (p) { p.classList.toggle('hl', p.getAttribute('data-part') === k); });
    };
    var choose = function (k, focusPanel) {
      sel = k;
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-pbtn') === k)); });
      arts.forEach(function (a) { a.hidden = a.getAttribute('data-pa') !== k; });
      light(k);
      $$('.part', ws).forEach(function (p) { if (p.getAttribute('data-part') === k) { snap(p); spark(ws, center(p), 1.2); } });
      if (focusPanel) { var a = d.querySelector('[data-pa="' + k + '"]'); if (a) a.focus({ preventScroll: true }); }
    };
    btns.forEach(function (b) {
      b.addEventListener('click', function () { choose(b.getAttribute('data-pbtn')); });
      b.addEventListener('mouseenter', function () { light(b.getAttribute('data-pbtn')); });
      b.addEventListener('mouseleave', function () { light(sel); });
    });
    ws.addEventListener('click', function (e) {
      var t = e.target.closest('[data-part]'); if (!t) return;
      var k = t.getAttribute('data-part');
      if (btns.some(function (b) { return b.getAttribute('data-pbtn') === k; })) choose(k);
    });
    if (sel) {
      btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-pbtn') === sel)); });
      arts.forEach(function (a) { a.hidden = a.getAttribute('data-pa') !== sel; });
    }
    /* take it apart once when it comes into view, then show the selected part */
    var exploded = false;
    var explode = function () {
      if (exploded) return; exploded = true;
      ws.classList.add('alive');
      if (!canAnim) { light(sel); return; }
      $$('.part', ws).forEach(function (p, i) {
        var v = OUT[key(p)] || [0, 0];
        p.animate([{ transform: 'translate(0px,0px)' }, { transform: 'translate(' + v[0] + 'px,' + v[1] + 'px)', offset: .42 }, { transform: 'translate(' + v[0] + 'px,' + v[1] + 'px)', offset: .62 }, { transform: 'translate(0px,0px)' }],
          { duration: 2300, delay: i * 30, easing: 'cubic-bezier(.45,0,.2,1)' });
      });
      setTimeout(function () { light(sel); }, 2350);
    };
    if ('IntersectionObserver' in window) {
      var wio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { explode(); wio.disconnect(); } }); }, { threshold: .45 });
      wio.observe(ws);
    } else explode();
    var again = d.getElementById('ws-again');
    if (again) again.addEventListener('click', function () { exploded = false; ws.classList.remove('focus'); explode(); });
  }

  /* configurator */
  var form = d.getElementById('cfg-form'), cbot = d.getElementById('cfg-bot');
  if (form && cbot) {
    var MCP = 'MCP servers for your tools';
    var JOBS = {
      find: { l: 'Find buyers', p: 'eyes', f: 'b2bdata.tech' }, raise: { l: 'Raise a round', p: 'eyes', f: 'investorsdata.tech' },
      email: { l: 'Cold email', p: 'email', f: 'Coldemails' }, linkedin: { l: 'LinkedIn outreach', p: 'linkedin', f: 'OutreachLin' },
      calls: { l: 'Phone calls', p: 'voice', f: 'VoiceCab' }, social: { l: 'Social and ads', p: 'sockets', f: 'Pipey' },
      research: { l: 'Research and reports', p: 'tools', f: 'GTM Clutch' }, all: { l: 'Run all sales channels', p: 'autopilot', f: 'turgo' },
      support: { l: 'Answer customers', p: 'tools', f: MCP }, ops: { l: 'Operations and admin', p: 'tools', f: MCP },
      knowledge: { l: 'Team knowledge', p: 'tools', f: MCP }, custom: { l: 'Something else (we\u2019ll ask)', p: 'tools', f: MCP }
    };
    var ALWAYS = ['brain', 'router', 'memory', 'power', 'chassis', 'deploy'];
    var TXT = {
      brain: { claude: 'Claude', chatgpt: 'ChatGPT', both: 'Claude and ChatGPT' },
      free: { every: 'I approve every action', first: 'I approve the first of each kind', auto: 'Runs on its own within limits I set' },
      runs: { chat: 'In Claude or ChatGPT when we ask', schedule: 'On a schedule, by itself', both: 'In the chat and on a schedule' },
      dep: { mine: 'Deploy to our cloud account', care: 'Botwright runs it for us (monthly care)', unsure: 'Not sure yet: advise us' }
    };
    var email = form.getAttribute('data-email');
    var first = true, prevOn = {};
    var val = function (n) { var x = form.querySelector('input[name="' + n + '"]:checked'); return x ? x.value : ''; };
    var update = function () {
      var b = val('brain'), fr = val('free'), ru = val('runs'), de = val('dep');
      var jobs = $$('input[name="job"]:checked', form).map(function (i) { return i.value; });
      var on = {}; ALWAYS.forEach(function (k) { on[k] = 1; });
      jobs.forEach(function (j) { on[JOBS[j].p] = 1; });
      $$('.part', cbot).forEach(function (p) {
        var k = p.getAttribute('data-part'), isOn = !!on[k];
        p.classList.toggle('off', !isOn);
        if (isOn && !prevOn[k] && !first && canAnim) {
          p.animate([{ transform: 'scale(.55)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.9,.25,1.2)' });
          snap(p); spark(cbot, center(p), 1.5);
        }
      });
      prevOn = on; first = false;
      var label = TXT.brain[b] || 'Claude';
      $$('[data-brain-label]', cbot).forEach(function (t) { t.textContent = b === 'chatgpt' ? 'ChatGPT' : (b === 'both' ? 'Claude/ChatGPT' : 'Claude'); });
      var froms = ['LLM Router X', 'Memoryz', 'Credit wallet'];
      jobs.forEach(function (j) { if (froms.indexOf(JOBS[j].f) < 0) froms.push(JOBS[j].f); });
      var sig = [b, fr, ru, de].concat(jobs).join('|'), h = 0;
      for (var i = 0; i < sig.length; i++) h = (h * 31 + sig.charCodeAt(i)) >>> 0;
      var id = 'BW-' + (h % 0xFFFF).toString(16).toUpperCase().padStart(4, '0');
      var rows = {
        id: id, brain: label,
        jobs: jobs.length ? jobs.map(function (j) { return JOBS[j].l; }).join(', ') : 'Pick at least one job',
        parts: froms.join(', '), free: TXT.free[fr], runs: TXT.runs[ru], dep: TXT.dep[de]
      };
      Object.keys(rows).forEach(function (k) { var el = d.getElementById('sp-' + k); if (el) el.textContent = rows[k]; });
      var text = 'Agent spec ' + id + '\n' +
        'Brain: ' + rows.brain + '\n' + 'Jobs: ' + rows.jobs + '\n' + 'Built from: ' + rows.parts + '\n' +
        'Freedom: ' + rows.free + '\n' + 'Runs: ' + rows.runs + '\n' + 'Deployment: ' + rows.dep + '\n' +
        'Starting price: from $5,000, fixed quote after research\n' + 'Time to live: under 3 months\n\n' +
        'About us (company, website, tools we use):\n';
      var sheet = d.getElementById('spec'); if (sheet) sheet.setAttribute('data-text', text);
      var mail = d.getElementById('spec-mail');
      if (mail && email) mail.href = 'mailto:' + email + '?subject=' + encodeURIComponent('Agent spec ' + id) + '&body=' + encodeURIComponent(text);
    };
    form.addEventListener('change', update);
    update();
    if ('IntersectionObserver' in window && canAnim) {
      var cio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { assemble(cbot, { step: 70, dur: 620, sparks: false }); cio.disconnect(); } }); }, { threshold: .35 });
      cio.observe(cbot);
    } else cbot.classList.add('alive');
  }

  /* pause idle motion for robots that are off screen */
  if ('IntersectionObserver' in window) {
    var pio = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('paused', !e.isIntersecting); });
    });
    $$('svg.bot').forEach(function (s) { pio.observe(s); });
  }

  /* how page: assembly line driven by scroll */
  var al = d.querySelector('.al'), abot = d.getElementById('al-bot');
  if (al && abot) {
    var steps = $$('.al-step', al), track = al.querySelector('.al-track'), last = 0;
    var setStage = function (s) {
      if (s === last) return; last = s;
      abot.setAttribute('data-stage', String(s));
      steps.forEach(function (st, i) { st.classList.toggle('on', i === s - 1); st.classList.toggle('done', i < s - 1); });
      if (s >= 3) abot.classList.add('alive'); else abot.classList.remove('alive');
      if (s === 3 && canAnim) $$('.part', abot).forEach(function (p, i) { setTimeout(function () { snap(p); }, i * 40); });
    };
    if (reduce) { setStage(6); steps.forEach(function (st) { st.classList.add('on'); }); if (track) track.style.setProperty('--p', 1); }
    else {
      var wide = matchMedia('(min-width:1024px)');
      var onS = function () {
        if (wide.matches) {
          var r = al.getBoundingClientRect(), hdr = 64, total = al.offsetHeight - (innerHeight - hdr);
          var p = Math.min(1, Math.max(0, (hdr - r.top) / total));
          if (track) track.style.setProperty('--p', p.toFixed(3));
          setStage(Math.min(6, Math.floor(p * 6) + 1));
        }
      };
      addEventListener('scroll', onS, { passive: true }); addEventListener('resize', onS); onS();
      if ('IntersectionObserver' in window) {
        var sio = new IntersectionObserver(function (es) {
          if (wide.matches) return;
          es.forEach(function (e) { if (e.isIntersecting) { var i = steps.indexOf(e.target); setStage(i + 1); if (track) track.style.setProperty('--p', ((i + 1) / 6).toFixed(3)); } });
        }, { rootMargin: '-45% 0px -45% 0px' });
        steps.forEach(function (s) { sio.observe(s); });
      }
      if (!wide.matches) setStage(1);
    }
  }
})();
