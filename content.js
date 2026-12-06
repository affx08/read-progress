(() => {
  // The bar shows the live scroll position. Separately we track which parts of the chat have been
  // on screen (merged pixel ranges), so the 100% celebration only fires once you've really scrolled
  // through everything, not just because the chat opened at the bottom.
  const keyNow = () => 'rp:' + location.host + location.pathname;
  let key = keyNow(), scroller = null, segs = [], H = 0, lastTop = 0, done = false;
  let resized = false, pending = 0, saveT = 0;

  // ---------- UI (shadow DOM so the sites' CSS can't touch it) ----------
  const host = document.createElement('div');
  host.style.cssText = 'all:initial;position:fixed;z-index:2147483647;top:0;left:0;width:0;height:0';
  const root = host.attachShadow({ mode: 'open' });
  root.innerHTML = `<style>
    :host{--c:hsl(0 85% 55%)}
    .bar{position:fixed;top:0;left:0;width:100vw;height:3px;pointer-events:none;opacity:0;transition:opacity .4s}
    .bar.on{opacity:1}
    .fill{height:100%;width:100%;transform-origin:left;transform:scaleX(0);background:var(--c);
      box-shadow:0 0 10px var(--c),0 0 2px var(--c);border-radius:0 2px 2px 0;
      transition:transform .35s cubic-bezier(.22,1,.36,1),background .5s,box-shadow .5s}
    .pill{position:fixed;top:50%;right:18px;display:flex;align-items:center;gap:7px;padding:5px 10px 5px 6px;
      border-radius:999px;background:rgba(18,18,20,.78);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
      color:#fff;font:600 12px/1 ui-sans-serif,system-ui,sans-serif;font-variant-numeric:tabular-nums;letter-spacing:.2px;
      box-shadow:0 4px 18px rgba(0,0,0,.25),inset 0 0 0 1px rgba(255,255,255,.08);pointer-events:none;
      opacity:0;transform:translate(8px,-50%) scale(.96);transition:opacity .3s,transform .35s cubic-bezier(.22,1,.36,1)}
    .pill.on{opacity:.95;transform:translate(0,-50%)}
    .ring{width:16px;height:16px;transform:rotate(-90deg)}
    .ring circle{fill:none;stroke-width:3}
    .ring .bg{stroke:rgba(255,255,255,.15)}
    .ring .fg{stroke:var(--c);stroke-linecap:round;stroke-dasharray:44;transition:stroke-dashoffset .35s,stroke .5s}

    .ov{position:fixed;inset:0;display:grid;place-items:center;background:rgba(8,10,12,.55);
      backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);animation:fade .35s ease both;cursor:pointer}
    .ov.out{animation:fadeout .45s ease both}
    canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}
    .card{position:relative;text-align:center;color:#fff;font-family:ui-sans-serif,system-ui,sans-serif;
      animation:pop .7s cubic-bezier(.34,1.56,.64,1) both}
    .badge{position:relative;width:132px;height:132px;margin:0 auto 22px}
    .badge svg{width:100%;height:100%}
    .badge .c{fill:none;stroke:#34d27a;stroke-width:5;stroke-linecap:round;stroke-dasharray:380;stroke-dashoffset:380;
      transform:rotate(-90deg);transform-origin:center;animation:draw .8s .15s cubic-bezier(.65,0,.35,1) forwards}
    .badge .k{fill:none;stroke:#fff;stroke-width:7;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:80;
      stroke-dashoffset:80;animation:draw .45s .8s cubic-bezier(.65,0,.35,1) forwards}
    .badge::before{content:"";position:absolute;inset:6px;border-radius:50%;background:radial-gradient(circle,#34d27a55,transparent 70%);
      animation:pulse 1.6s .9s ease-out infinite}
    .pct{font-size:64px;font-weight:800;letter-spacing:-2px;line-height:1;
      background:linear-gradient(90deg,#ff5f57,#ffb02e,#f4e04d,#34d27a);-webkit-background-clip:text;background-clip:text;color:transparent}
    h1{margin:12px 0 6px;font-size:26px;font-weight:700;letter-spacing:-.3px}
    p{margin:0;font-size:15px;opacity:.72}
    small{display:block;margin-top:26px;font-size:12px;opacity:.4}
    @keyframes fade{from{opacity:0}}
    @keyframes fadeout{to{opacity:0}}
    @keyframes pop{from{opacity:0;transform:scale(.6) translateY(20px)}}
    @keyframes draw{to{stroke-dashoffset:0}}
    @keyframes pulse{from{transform:scale(1);opacity:1}to{transform:scale(1.7);opacity:0}}
    @media (prefers-reduced-motion:reduce){*{animation-duration:.01s!important;transition:none!important}}
  </style>
  <div class="bar"><div class="fill"></div></div>
  <div class="pill"><svg class="ring" viewBox="0 0 18 18"><circle class="bg" cx="9" cy="9" r="7"/><circle class="fg" cx="9" cy="9" r="7"/></svg><span>0%</span></div>`;
  document.documentElement.appendChild(host);
  const $ = s => root.querySelector(s);
  const bar = $('.bar'), fill = $('.fill'), pill = $('.pill'), ringFg = $('.fg'), label = $('.pill span');

  function render(p) {
    const pct = Math.floor(p * 100);
    // red (0) -> orange -> yellow -> green (130)
    host.style.setProperty('--c', `hsl(${Math.round(p * 130)} 85% ${p > .99 ? 48 : 55}%)`);
    fill.style.transform = `scaleX(${p})`;
    ringFg.style.strokeDashoffset = 44 * (1 - p);
    label.textContent = pct + '%';
    bar.classList.add('on'); pill.classList.add('on');
  }
  // Keep our UI inside the chat's scroll area: the bar on its top edge, the pill on its right edge,
  // half way down, so neither sits on the site's header, sidebar or message box.
  function place() {
    const r = scroller === document.scrollingElement ? { top: 0, left: 0, width: innerWidth, height: innerHeight, right: innerWidth } : scroller.getBoundingClientRect();
    Object.assign(bar.style, { top: r.top + 'px', left: r.left + 'px', width: r.width + 'px' });
    Object.assign(pill.style, { top: r.top + r.height / 2 + 'px', right: innerWidth - r.right + 18 + 'px' });
  }
  const hide = () => { bar.classList.remove('on'); pill.classList.remove('on'); };

  // ---------- finding the chat's scroll container ----------
  // The chat is the big scrolling box with the most content. Layout wrappers that overflow by a few
  // pixels (common in narrow / split-view layouts) and sidebars must never win, or the bar freezes.
  const extra = el => el.scrollHeight - el.clientHeight;
  const scrollable = el => extra(el) > 20;
  const isChat = el => el?.isConnected && el.clientHeight > innerHeight * 0.4 && el.clientWidth > innerWidth * 0.3
    && extra(el) > Math.max(150, el.clientHeight * 0.15) && !el.closest('nav,aside,[role="navigation"],mat-sidenav,bard-sidenav')
    && (el === document.scrollingElement || /(auto|scroll|overlay)/.test(getComputedStyle(el).overflowY));
  function findScroller() {
    let best = null;
    for (const el of [document.scrollingElement, ...document.body.querySelectorAll('*')])
      if (el && scrollable(el) && (!best || extra(el) > extra(best)) && isChat(el)) best = el;
    if (best && best !== scroller) setScroller(best);
  }
  function setScroller(el) {
    scroller = el; H = 0; probe = null;
    rev = getComputedStyle(el).flexDirection === 'column-reverse';
    flip = [el, el.parentElement].some(e => e && /matrix\(\s*[^,]+,\s*[^,]+,\s*[^,]+,\s*-/.test(getComputedStyle(e).transform));
    lastTop = visualTop(el.scrollHeight, el.clientHeight); schedule();
  }

  // Chat UIs often anchor to the bottom: a column-reverse box (scrollTop is 0 at the bottom and goes
  // negative going up) or a box flipped upside down with CSS (scrollTop grows going up). This turns
  // either into "pixels from the top of the chat". If a flip isn't visible in the CSS we catch it from
  // the content moving the same way as scrollTop.
  let rev = false, flip = false, probe = null;
  function visualTop(h, c) {
    const raw = scroller.scrollTop;
    if (raw < -1) rev = true;
    let kid = null;
    for (const k of scroller.children) if (!kid || k.offsetHeight > kid.offsetHeight) kid = k;
    if (kid) {
      const y = kid.getBoundingClientRect().top;
      if (probe && Math.abs(raw - probe[0]) > 5 && Math.abs(y - probe[1]) > 5) {
        const f = (raw - probe[0]) * (y - probe[1]) > 0;
        if (f !== flip) { flip = f; segs = segs.map(([a, b]) => [h - b, h - a]); }
      }
      probe = [raw, y];
    }
    const t = rev ? raw + h - c : raw;
    return flip ? h - c - t : t;
  }

  addEventListener('scroll', e => {
    const t = e.target === document ? document.scrollingElement : e.target;
    if (t === scroller) return schedule();
    // the box you actually scroll takes over, unless it's a smaller box the chat scroll spilled into
    if (t instanceof Element && isChat(t) && (!isChat(scroller) || extra(t) > extra(scroller))) setScroller(t);
  }, { capture: true, passive: true });
  addEventListener('resize', () => { resized = true; schedule(); });

  // ---------- coverage math ----------
  function addSeg(a, b) {
    const out = [];
    for (const s of segs) {
      if (s[1] < a - 2 || s[0] > b + 2) out.push(s);
      else { a = Math.min(a, s[0]); b = Math.max(b, s[1]); }
    }
    out.push([a, b]);
    segs = out.sort((x, y) => x[0] - y[0]);
  }
  const shift = f => { segs = segs.map(([a, b]) => [f(a), f(b)]); };

  // setTimeout, not requestAnimationFrame: browsers can pause animation frames for tabs they think
  // aren't on screen (split view, side-by-side windows), which used to freeze the bar for good.
  function schedule() { if (!pending) pending = setTimeout(update, 16); }
  function update() {
    pending = 0;
    if (!scroller?.isConnected) return hide();
    const h = scroller.scrollHeight, c = scroller.clientHeight;
    if (h <= c + 20) return hide();
    const top = visualTop(h, c);
    if (H && h !== H) {
      if (resized) shift(v => v * h / H);
      // shortcut: older messages lazy-loaded at the top (Gemini) are detected as "grew while near the top
      // and the browser kept the view anchored"; if a site loads history differently, offsets may drift.
      else if (lastTop < c && Math.abs(top - lastTop - (h - H)) < 3) shift(v => v + (h - H));
    }
    resized = false; H = h; lastTop = top;
    addSeg(top, top + c);
    const covered = segs.reduce((s, [a, b]) => s + Math.max(0, Math.min(b, h) - Math.max(a, 0)), 0);
    const pos = top + c >= h - 2 ? 1 : Math.max(0, top / (h - c));
    place(); render(pos);
    if (pos >= 0.995 && covered / h >= 0.995 && !done && h > c * 1.5) { done = true; celebrate(); }
    clearTimeout(saveT); saveT = setTimeout(save, 800);
  }

  // ---------- persistence per chat ----------
  const save = () => chrome.storage.local.set({ [key]: { segs, h: H, done } });
  async function load() {
    const k = key, s = (await chrome.storage.local.get(k))[k];
    if (k !== key || !s) return;
    segs = s.segs; H = s.h; done = s.done;
    resized = true; // stored offsets came from a possibly different window size
    schedule();
  }
  load();

  setInterval(() => {
    if (keyNow() !== key) { save(); key = keyNow(); segs = []; H = 0; done = false; scroller = null; hide(); load(); }
    if (!isChat(scroller)) findScroller();
    schedule(); // catch streaming replies / layout changes without a scroll
  }, 1000);

  // ---------- 100% celebration ----------
  function celebrate() {
    try { chrome.runtime.sendMessage('chime'); } catch {}
    const ov = document.createElement('div');
    ov.className = 'ov';
    ov.innerHTML = `<canvas></canvas><div class="card">
      <div class="badge"><svg viewBox="0 0 132 132"><circle class="c" cx="66" cy="66" r="60"/><path class="k" d="M42 68 l16 16 l32 -34"/></svg></div>
      <div class="pct">100%</div><h1>Chat complete</h1><p>You read every last word.</p><small>click anywhere to close</small></div>`;
    root.appendChild(ov);
    let closed = false;
    const close = () => {
      if (closed) return; closed = true;
      ov.classList.add('out'); removeEventListener('keydown', onKey, true);
      setTimeout(() => ov.remove(), 450);
    };
    const onKey = e => { if (e.key === 'Escape') close(); };
    ov.addEventListener('click', close);
    addEventListener('keydown', onKey, true);
    setTimeout(close, 4500);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) confetti(ov.querySelector('canvas'), () => closed);
  }

  function confetti(cv, stop) {
    const dpr = devicePixelRatio || 1, W = innerWidth, Hh = innerHeight;
    cv.width = W * dpr; cv.height = Hh * dpr;
    const g = cv.getContext('2d'); g.scale(dpr, dpr);
    const colors = ['#ff5f57', '#ff9f2e', '#f4e04d', '#34d27a', '#4fc3f7', '#b48cff', '#ffffff'];
    const parts = [];
    const burst = (x, y, ang, spread, n, speed) => {
      for (let i = 0; i < n; i++) {
        const a = ang + (Math.random() - .5) * spread, v = speed * (.55 + Math.random() * .6);
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - .5) * .3,
          w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, c: colors[i % colors.length], t: Math.random() * 6, round: Math.random() < .25 });
      }
    };
    burst(0, Hh, -Math.PI / 3.2, .9, 110, Hh / 38);
    burst(W, Hh, -Math.PI + Math.PI / 3.2, .9, 110, Hh / 38);
    setTimeout(() => burst(W / 2, Hh * .42, -Math.PI / 2, Math.PI * 2, 90, 9), 380);
    const start = performance.now();
    (function frame(now) {
      const age = now - start;
      g.clearRect(0, 0, W, Hh);
      for (const p of parts) {
        p.vx *= .985; p.vy = p.vy * .985 + .32; p.x += p.vx + Math.sin(p.t += .08) * .6; p.y += p.vy; p.r += p.vr;
        g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.scale(1, Math.cos(p.t));
        g.globalAlpha = Math.max(0, Math.min(1, (5200 - age) / 800)); g.fillStyle = p.c;
        if (p.round) { g.beginPath(); g.arc(0, 0, p.w / 2, 0, 7); g.fill(); } else g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        g.restore();
      }
      if (age < 5200 && !stop()) requestAnimationFrame(frame);
    })(start);
  }
})();
