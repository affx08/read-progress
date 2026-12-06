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
  // Build DOM with createElement, never innerHTML: Gemini enforces Trusted Types, which blocks HTML strings.
  const h = (tag, attrs = {}, ...kids) => {
    const el = /^(svg|circle|path)$/.test(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    el.append(...kids);
    return el;
  };
  const trackIcon = size => h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', style: 'flex:none' },
    h('circle', { cx: 12, cy: 12, r: 8.5, opacity: '.35' }), h('path', { d: 'M12 3.5a8.5 8.5 0 0 1 8.5 8.5' }));
  const css = document.createElement('style');
  css.textContent = `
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
    .pill .tag,.pill .x{display:none}
    .pill.trk .tag{display:inline;font-weight:500;opacity:.65}
    .pill.trk .x{display:inline-grid;place-items:center;pointer-events:auto;cursor:pointer;width:18px;height:18px;margin:-2px -4px -2px 0;
      border:0;border-radius:50%;background:none;color:inherit;font:inherit;font-size:14px;opacity:.6}
    .pill.trk .x:hover{opacity:1;background:rgba(255,255,255,.14)}
    .mark{position:fixed;width:3px;border-radius:2px;background:var(--c);box-shadow:0 0 8px var(--c);pointer-events:none;
      opacity:0;transition:opacity .3s,background .5s,box-shadow .5s}
    .mark.on{opacity:.9}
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
  `;
  root.append(css,
    h('div', { class: 'bar' }, h('div', { class: 'fill' })),
    h('div', { class: 'pill' },
      h('svg', { class: 'ring', viewBox: '0 0 18 18' }, h('circle', { class: 'bg', cx: 9, cy: 9, r: 7 }), h('circle', { class: 'fg', cx: 9, cy: 9, r: 7 })),
      h('span', { class: 'num' }, '0%'), h('span', { class: 'tag' }, 'this message'),
      h('button', { class: 'x', title: 'Stop tracking this message' }, '×')),
    h('div', { class: 'mark' }));
  document.documentElement.appendChild(host);
  const $ = s => root.querySelector(s);
  const bar = $('.bar'), fill = $('.fill'), pill = $('.pill'), ringFg = $('.fg'), label = $('.num'), mark = $('.mark');
  $('.x').addEventListener('click', () => untrack());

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
  const box = () => scroller === document.scrollingElement ? { top: 0, left: 0, width: innerWidth, height: innerHeight, right: innerWidth, bottom: innerHeight } : scroller.getBoundingClientRect();
  function place() {
    const r = box();
    Object.assign(bar.style, { top: r.top + 'px', left: r.left + 'px', width: r.width + 'px' });
    Object.assign(pill.style, { top: r.top + r.height / 2 + 'px', right: innerWidth - r.right + 18 + 'px' });
  }
  const hide = () => { bar.classList.remove('on'); pill.classList.remove('on'); mark.classList.remove('on'); };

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
    scroller = el; H = 0;
    rev = getComputedStyle(el).flexDirection === 'column-reverse';
    flip = [el, el.parentElement].some(e => e && /matrix\(\s*[^,]+,\s*[^,]+,\s*[^,]+,\s*-/.test(getComputedStyle(e).transform));
    lastTop = visualTop(el.scrollHeight, el.clientHeight); schedule();
  }

  // ChatGPT, Claude and Gemini all scroll the normal way (checked Dec 2026). Some chat UIs anchor to the
  // bottom instead: a column-reverse box (scrollTop 0 at the bottom, negative going up) or a box
  // flipped with CSS (scrollTop grows going up). This turns either into "pixels from the top".
  // Don't guess a flip from content movement: ChatGPT re-lays out messages while you scroll and that
  // fooled the guess into running the bar backwards.
  let rev = false, flip = false;
  function visualTop(h, c) {
    const raw = scroller.scrollTop;
    if (raw < -1) rev = true;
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
    place();
    if (tracked && !tracked.isConnected) untrack();
    if (tracked) trackUpdate();
    else {
      render(pos);
      if (pos >= 0.995 && covered / h >= 0.995 && !done && h > c * 1.5) { done = true; celebrate(); }
    }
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
    if (keyNow() !== key) { save(); key = keyNow(); segs = []; H = 0; done = false; scroller = null; tracked = null; hide(); load(); }
    if (!isChat(scroller)) findScroller();
    addButtons();
    schedule(); // catch streaming replies / layout changes without a scroll
  }, 1000);

  // ---------- 100% celebration ----------
  // ---------- tracking a single message ----------
  // Progress through one message: 0% when its top reaches the bottom of the view, 100% once its end
  // is on screen and every part of it has been. Its own pixel ranges drive the celebration.
  let tracked = null, tSegs = [];
  const tDone = new WeakSet();
  function track(msg) { tracked = msg; tSegs = []; pill.classList.add('trk'); syncButtons(); schedule(); }
  function untrack() { tracked = null; pill.classList.remove('trk'); mark.classList.remove('on'); syncButtons(); schedule(); }
  function trackUpdate() {
    const r = box(), e = tracked.getBoundingClientRect(), eh = Math.max(1, e.height);
    const a = Math.max(0, r.top - e.top), b = Math.min(eh, r.bottom - e.top);
    // a message that's already fully on screen when you start tracking it doesn't earn a celebration
    if (!tSegs.length && a <= 0 && b >= eh) tDone.add(tracked);
    if (b > a) {
      const out = [];
      let lo = a, hi = b;
      for (const s of tSegs) { if (s[1] < lo - 2 || s[0] > hi + 2) out.push(s); else { lo = Math.min(lo, s[0]); hi = Math.max(hi, s[1]); } }
      out.push([lo, hi]); tSegs = out;
    }
    const seen = tSegs.reduce((n, [x, y]) => n + Math.min(y, eh) - Math.max(x, 0), 0) / eh;
    const p = Math.max(0, Math.min(1, (r.bottom - e.top) / eh));
    render(p);
    const top = Math.max(e.top, r.top), bottom = Math.min(e.bottom, r.bottom);
    if (bottom > top) Object.assign(mark.style, { top: top + 'px', height: bottom - top + 'px', left: Math.max(r.left + 4, e.left - 12) + 'px' });
    mark.classList.toggle('on', bottom > top);
    if (p >= 0.995 && seen >= 0.995 && !tDone.has(tracked)) { tDone.add(tracked); celebrate('Message complete', 'You read the whole message.'); }
  }

  // ---------- "Track this message" inside the sites' own message menus ----------
  // Remember which message a button press came from; if a menu (role="menu") opens right after,
  // add our item to it, styled like the menu's own items.
  // ChatGPT: [data-turn-key] (Dec 2026; article / conversation-turn on older builds). Gemini: model-response,
  // user-query. Claude: [data-test-render-count].
  const MSG = '[data-turn-key],article,[data-testid^="conversation-turn"],model-response,user-query,[data-test-render-count],[data-message-author-role],[data-testid="user-message"]';
  function messageOf(el) {
    if (!scroller || scroller === el || !scroller.contains(el)) return null;
    const known = el.closest(MSG);
    if (known && known !== scroller && scroller.contains(known)) return known;
    // shortcut: unknown layouts fall back to "nearest ancestor with real text"; update MSG if a site changes.
    for (let e = el.parentElement; e && e !== scroller; e = e.parentElement)
      if (e.innerText.trim().length > 120) return e.querySelector('form,textarea,[contenteditable="true"]') ? null : e;
    return null;
  }
  let menuFor = null, menuAt = 0;
  addEventListener('pointerdown', e => { const m = messageOf(e.target); if (m) { menuFor = m; menuAt = Date.now(); } }, true);
  new MutationObserver(recs => {
    if (!menuFor || Date.now() - menuAt > 2000) return;
    for (const r of recs) for (const n of r.addedNodes) {
      if (n.nodeType !== 1) continue;
      const menu = n.matches('[role="menu"]') ? n : n.querySelector('[role="menu"]');
      if (menu) setTimeout(() => addItem(menu, menuFor), 30); // let the site finish rendering its items
    }
  }).observe(document.body, { childList: true, subtree: true });

  const STRIP = ['id', 'href', 'disabled', 'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-disabled', 'aria-checked', 'aria-haspopup',
    'aria-expanded', 'aria-controls', 'aria-pressed', 'data-highlighted', 'data-disabled', 'data-state', 'data-testid', 'data-test-id', 'jslog'];

  // Claude has no per-message "⋯" menu (Dec 2026), so each message's action bar gets a button instead,
  // copied from Claude's own Copy button.
  function addButtons() {
    if (!scroller) return;
    for (const copy of scroller.querySelectorAll('button[data-testid="action-bar-copy"]')) {
      const msg = copy.closest(MSG);
      if (!msg || copy.parentElement.querySelector('.rp-btn')) continue;
      const b = copy.cloneNode(true);
      for (const el of [b, ...b.querySelectorAll('*')]) for (const a of STRIP) el.removeAttribute(a);
      // Claude draws its icons as <span>s, so swap whatever the first child is
      const old = b.querySelector('svg') || b.firstElementChild, was = copy.querySelector('svg') || copy.firstElementChild;
      const icon = trackIcon(Math.round(was?.getBoundingClientRect().width) || 16);
      old ? old.replaceWith(icon) : b.append(icon);
      b.classList.add('rp-btn'); b.rpMsg = msg;
      b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); tracked === msg ? untrack() : track(msg); }, true);
      (copy.parentElement.querySelector('[data-testid="action-bar-read-aloud"]') || copy).after(b);
    }
    syncButtons();
  }
  function syncButtons() {
    for (const b of document.querySelectorAll('.rp-btn')) {
      const on = b.rpMsg === tracked, t = on ? 'Stop tracking this message' : 'Track this message';
      if (b.title !== t) { b.title = t; b.setAttribute('aria-label', t); }
      b.style.color = on ? 'hsl(130 70% 48%)' : '';
    }
  }

  function addItem(menu, msg) {
    if (!menu.isConnected || menu.querySelector('.rp-item')) return;
    // copy a whole native item (not a link) so ours gets the site's own layout, spacing and hover,
    // then swap in our icon and label
    // (the last plain one: ChatGPT's first item is a greyed-out timestamp, Gemini's first is a link)
    const all = [...menu.querySelectorAll('[role="menuitem"]')];
    const native = all.filter(i => i.tagName !== 'A' && !i.hasAttribute('aria-haspopup') && i.getAttribute('aria-disabled') !== 'true' && !i.hasAttribute('data-disabled')).pop() || all.pop();
    const label = tracked === msg ? 'Stop tracking this message' : 'Track this message';
    let item;
    if (native) {
      item = native.cloneNode(true);
      for (const el of [item, ...item.querySelectorAll('*')])
        for (const a of STRIP) el.removeAttribute(a);
      const old = item.querySelector('svg, mat-icon, img'), was = native.querySelector('svg, mat-icon, img');
      if (old) old.replaceWith(trackIcon(Math.round(was?.getBoundingClientRect().width) || 18));
      const walk = document.createTreeWalker(item, NodeFilter.SHOW_TEXT);
      let first = true;
      for (let n; (n = walk.nextNode());) if (n.nodeValue.trim()) { n.nodeValue = first ? label : ''; first = false; }
      if (first) item.append(h('span', {}, label));
    } else {
      item = h('div', { style: 'display:flex;align-items:center;gap:10px;padding:8px 12px;cursor:pointer' }, trackIcon(18), h('span', {}, label));
      item.addEventListener('mouseenter', () => item.style.background = 'rgba(127,127,127,.16)');
      item.addEventListener('mouseleave', () => item.style.background = '');
    }
    item.classList.add('rp-item'); item.setAttribute('role', 'menuitem'); item.tabIndex = -1;
    item.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      tracked === msg ? untrack() : track(msg);
      for (const t of [menu, document]) t.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', keyCode: 27, bubbles: true }));
    }, true);
    (native?.parentElement || menu).appendChild(item);
  }

  function celebrate(title = 'Chat complete', sub = 'You read every last word.') {
    try { chrome.runtime.sendMessage('chime'); } catch {}
    const ov = h('div', { class: 'ov' }, h('canvas'), h('div', { class: 'card' },
      h('div', { class: 'badge' }, h('svg', { viewBox: '0 0 132 132' },
        h('circle', { class: 'c', cx: 66, cy: 66, r: 60 }), h('path', { class: 'k', d: 'M42 68 l16 16 l32 -34' }))),
      h('div', { class: 'pct' }, '100%'), h('h1', {}, title), h('p', {}, sub), h('small', {}, 'click anywhere to close')));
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
