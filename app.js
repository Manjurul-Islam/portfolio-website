(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const lerp = (a, b, t) => a + (b - a) * t;

  /* ---------- hero split + intro ---------- */
  const chars = [];
  // seeded random so the scatter pattern is identical on every visit
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  $$('[data-split]').forEach((line, li) => {
    const txt = line.textContent; line.textContent = '';
    const [e0, e1] = line.dataset.em ? line.dataset.em.split('-').map(Number) : [-1, -1];
    [...txt].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'char' + (c === ' ' ? ' char--sp' : '') + (i >= e0 && i < e1 ? ' char--em' : '');
      s.textContent = c === ' ' ? '\u00a0' : c;
      s.style.transitionDelay = `${0.15 + li * 0.14 + i * 0.03}s`;
      line.appendChild(s);
      // each letter gets its own flight path for the "butterfly" scatter on scroll
      chars.push({ el: s, y: 0, r: 0, line: li,
        fx: (rnd() - .5) * 2, fy: -(.35 + rnd()), fr: (rnd() - .5) * 2, fd: rnd() * .35 });
    });
  });
  /* ---------- intro loader → then hero letters rise ---------- */
  let heroT = Infinity; // timestamp when the hero intro began
  const start = () => requestAnimationFrame(() => {
    document.body.classList.add('is-loaded'); heroT = performance.now();
    // drop the stagger delays after intro so hover response is instant
    setTimeout(() => chars.forEach(c => { c.el.style.transitionDelay = '0s'; c.el.style.transition = 'none'; }), 2200);
    setTimeout(() => window.dispatchEvent(new Event('hero:ready')), 2400);
  });
  const loader = $('.loader');
  const runLoader = () => {
    if (!loader || reduce) { document.documentElement.classList.remove('is-loading'); start(); return; }
    scrollTo(0, 0);
    // "Hello" in nine languages, cycling rapidly on a loop for as long as the page is loading
    const words = $$('.hello__w', loader);
    const STEP = 170, FADE = 150, MIN = 1200;                    // ms per word, crossfade, minimum on screen
    const ease = 'cubic-bezier(.22,1,.36,1)';
    const show = el => el.animate([{ opacity: 0, filter: 'blur(10px)', transform: 'translateY(.1em) scale(.97)' },
                                   { opacity: 1, filter: 'blur(0px)', transform: 'none' }],
                                  { duration: FADE, easing: ease, fill: 'forwards' });
    const hide = el => el.animate([{ opacity: 1, filter: 'blur(0px)', transform: 'none' },
                                   { opacity: 0, filter: 'blur(10px)', transform: 'translateY(-.1em) scale(1.02)' }],
                                  { duration: FADE * .8, easing: 'cubic-bezier(.55,0,.45,1)', fill: 'forwards' });
    let idx = 0; show(words[0]);
    const loop = setInterval(() => { hide(words[idx]); idx = (idx + 1) % words.length; show(words[idx]); }, STEP);
    const assets = Promise.all([
      document.fonts ? document.fonts.ready : Promise.resolve(),
      new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })),
    ]);
    // progress line: eases toward 90% while loading, completes once assets are ready and MIN has passed
    const t0 = performance.now(); let finished = false, p = 0, doneAt = 0;
    assets.then(() => { finished = true; });
    const step = now => {
      const el = now - t0;
      const ready = finished && el >= MIN;
      if (ready && !doneAt) doneAt = now;
      const target = ready ? 1 : Math.min(.9, .9 * (1 - Math.exp(-el / 550)));
      p = ready ? Math.min(1, p + (1 - p) * .26 + .006) : lerp(p, target, .08);
      loader.style.setProperty('--p', p.toFixed(4));
      if (!(ready && p >= .999)) return requestAnimationFrame(step);
      clearInterval(loop);
      hide(words[idx]);
      loader.classList.add('is-done');
      setTimeout(() => {
        loader.classList.add('is-out');
        document.documentElement.classList.remove('is-loading');
        setTimeout(start, 300);
        setTimeout(() => loader.classList.add('is-gone'), 1150);
      }, 120);
    };
    requestAnimationFrame(step);
  };
  runLoader();

  /* ---------- pointer state ---------- */
  let mx = innerWidth / 2, my = innerHeight / 2, hasPointer = false;
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; hasPointer = true; }, { passive: true });

  /* ---------- cursor ---------- */
  const cur = $('.cursor');
  let cx = mx, cy = my;
  if (fine && !reduce) {
    document.addEventListener('pointerover', e => {
      const t = e.target;
      cur.classList.toggle('is-view', !!t.closest('.card:not(.card--soon)'));
      cur.classList.toggle('is-link', !t.closest('.card,.btn,.foot__magnet') && !!t.closest('a,button,label,input,textarea'));
      cur.classList.toggle('is-hide', !!t.closest('.btn,.foot__magnet'));
    });
    document.addEventListener('pointerleave', () => cur.classList.remove('is-on'));
    document.addEventListener('pointerenter', () => cur.classList.add('is-on'));
  }

  /* ---------- scroll flip card (hero slot → intro slot) ---------- */
  const flip = $('.flip'), flipInner = $('.flip__inner');
  const slotA = $('.hero__slot'), slotB = $('.intro__slot'), mainEl = $('main');
  const easeIO = t => -(Math.cos(Math.PI * t) - 1) / 2;
  const renderFlip = scrollPos => {
    const m = mainEl.getBoundingClientRect();
    const a = slotA.getBoundingClientRect(), b = slotB.getBoundingClientRect();
    if (!b.width) return;
    const endY = Math.max(1, (b.top + scrollY) + b.height / 2 - innerHeight / 2);
    const p = Math.min(1, Math.max(0, scrollPos / endY));
    const e = reduce ? (p > .5 ? 1 : 0) : p;
    const x = (a.left - m.left) + ((b.left - m.left) - (a.left - m.left)) * e;
    const y = (a.top - m.top) + ((b.top - m.top) - (a.top - m.top)) * e;
    // size the card directly instead of scaling it, so the photo is rasterised at full resolution
    const w = a.width + (b.width - a.width) * e;
    flip.style.width = w.toFixed(2) + 'px';
    flip.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`;
    const deg = 180 * easeIO(e);
    flipInner.style.transform = deg < .01 ? 'none' : deg > 179.99 ? 'rotateY(180deg)' : `rotateY(${deg.toFixed(2)}deg)`;
  };

  /* ---------- main loop: cursor, letters, stars ---------- */
  const stars = $$('.star');
  const hero = $('.hero'), titleEl = $('.hero__title');
  const lines = $$('.hero__line'), fades = $$('.hero__foot, .hero__aside');
  const heroSlot = $('.hero__slot');
  let lastSy = scrollY, skew = 0;
  // cache each letter's resting offset from the portrait — the burst radiates out from it
  const cacheBurst = () => {
    const s = heroSlot.getBoundingClientRect(), sx = s.left + s.width / 2, sy0 = s.top + s.height / 2;
    chars.forEach(c => {
      const r = c.el.getBoundingClientRect();
      c.vx = (r.left + r.width / 2) - sx; c.vy = (r.top + r.height / 2) - sy0;
      const len = Math.hypot(c.vx, c.vy) || 1; c.nx = c.vx / len; c.ny = c.vy / len;
    });
  };
  addEventListener('hero:ready', cacheBurst);
  addEventListener('resize', () => { if (scrollY < 5) cacheBurst(); });
  let sy = scrollY, ssy = scrollY;
  addEventListener('scroll', () => { sy = scrollY; }, { passive: true });

  const tick = () => {
    // cursor
    if (fine && !reduce) {
      if (hasPointer) cur.classList.add('is-on');
      cx = lerp(cx, mx, .2); cy = lerp(cy, my, .2);
      cur.style.transform = `translate3d(${cx}px,${cy}px,0)`;
    }
    ssy = lerp(ssy, sy, .14);
    if (Math.abs(ssy - sy) < .05) ssy = sy;
    renderFlip(ssy);
    // stars rotate with scroll + idle drift
    const t = performance.now() / 1000;
    stars.forEach((s, i) => {
      const dir = i ? -1 : 1;
      s.style.transform = `rotate(${dir * (ssy * .25 + t * 12)}deg) translateY(${Math.sin(t + i) * 4}px)`;
    });
    // hero → intro transition, in three beats:
    //  1. swell  – the headline breathes wider and heavier, skewing with scroll speed
    //  2. burst  – letters explode outward from the portrait like wings opening, flapping, blurring
    //  3. clear  – everything fades as the portrait flies on into the next section
    const heroH = hero.offsetHeight;
    const hp = Math.min(1, Math.max(0, ssy / (heroH * .8)));
    const loaded = document.body.classList.contains('is-loaded') && performance.now() > heroT + 2300;
    const vel = sy - lastSy; lastSy = sy;
    skew = lerp(skew, Math.max(-10, Math.min(10, -vel * .35)), .12);
    hero.classList.toggle('is-scattering', hp > .001);
    const swell = Math.min(1, hp / .3), sw = swell * swell * (3 - 2 * swell);
    titleEl.style.transform = reduce ? '' : `skewX(${skew.toFixed(2)}deg) scale(${(1 - sw * .04).toFixed(4)})`;
    lines.forEach((l, i) => { l.style.transform = hp ? `translate3d(${((i ? 1 : -1) * sw * 1.5).toFixed(2)}vw,0,0)` : ''; });
    fades.forEach(f => { f.style.opacity = Math.max(0, 1 - hp * 2.2).toFixed(3); });
    if (loaded && ssy < heroH * 1.3 && chars[0].vx !== undefined) {
      const fs = parseFloat(getComputedStyle(titleEl).fontSize);
      chars.forEach(c => {
        if (fine && !reduce) {
          const r = c.el.getBoundingClientRect();
          const dx = mx - (r.left + r.width / 2), dy = my - (r.top + r.height / 2);
          const d = Math.hypot(dx, dy), Rr = 220;
          const f = hasPointer && d < Rr && hp < .05 ? (1 - d / Rr) ** 2 : 0;
          c.y = lerp(c.y, -f * 22, .14); c.r = lerp(c.r, f * (dx > 0 ? -6 : 6), .14);
        }
        const k = reduce ? 0 : Math.min(1, Math.max(0, (hp - .18 - c.fd * .3) / .55));
        const e = k * k * k;                                          // slow start, violent finish
        const dist = e * fs * (2.4 + Math.abs(c.fx) * 1.6);
        const flap = Math.sin(t * 14 + c.fd * 30) * e;                // wing beat
        const tx = c.nx * dist + c.fx * e * fs * .4;
        const ty = c.ny * dist + c.fy * e * fs * 1.2 + c.y;
        const rot = c.r + c.fr * e * 140 + c.nx * e * 40;
        const sx = 1 - e * .2, sy2 = (1 - e * .2) * (1 - Math.abs(flap) * .55);
        c.el.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) rotate(${rot.toFixed(2)}deg) scale(${sx.toFixed(3)},${sy2.toFixed(3)})`;
        c.el.style.opacity = Math.max(0, 1 - e * 1.25).toFixed(3);
        c.el.style.filter = e > .02 ? `blur(${(e * 6).toFixed(2)}px)` : '';
      });
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  renderFlip(scrollY); ssy = scrollY;
  const showFlip = () => flip.classList.add('ready');
  $('img', flip).complete ? showFlip() : $('img', flip).addEventListener('load', showFlip);

  /* ---------- theme: light / dark ---------- */
  const root = document.documentElement, themeBtn = $('.theme'), themeMeta = $('meta[name=theme-color]');
  const sysDark = matchMedia('(prefers-color-scheme: dark)');
  const syncThemeUI = () => {
    const dark = root.dataset.theme === 'dark';
    themeBtn.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
    themeBtn.setAttribute('aria-pressed', dark);
    themeMeta.content = dark ? '#0f0f0e' : '#faf7f3';
  };
  const applyTheme = (next, origin) => {
    if (root.dataset.theme === next) return;
    const swap = () => { root.dataset.theme = next; syncThemeUI(); };
    if (document.startViewTransition && !reduce) {
      // circular reveal expanding from the toggle
      const r = (origin || themeBtn).getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const vt = document.startViewTransition(swap);
      vt.ready.then(() => root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' }
      )).catch(() => {});
    } else {
      root.classList.add('theming'); swap();
      setTimeout(() => root.classList.remove('theming'), 650);
    }
  };
  syncThemeUI();
  themeBtn.addEventListener('click', e => {
    e.stopPropagation();
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', next); } catch (_) {}
    applyTheme(next, themeBtn);
  });
  // follow the OS setting until the visitor makes an explicit choice
  sysDark.addEventListener('change', e => {
    let saved = null; try { saved = localStorage.getItem('theme'); } catch (_) {}
    if (!saved) applyTheme(e.matches ? 'dark' : 'light');
  });
  addEventListener('keydown', e => {
    if (e.key.toLowerCase() !== 't' || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target.closest('input,textarea,select,[contenteditable]')) return;
    themeBtn.click();
  });

  /* ---------- nav ---------- */
  const nav = $('.nav'), toggle = $('.nav__toggle'), panel = $('.nav__panel');
  const setNav = open => {
    panel.style.setProperty('--panel-h', panel.scrollHeight + 'px');
    nav.dataset.open = open; toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  toggle.addEventListener('click', () => setNav(nav.dataset.open !== 'true'));
  $$('a', panel).forEach(a => a.addEventListener('click', () => setNav(false)));
  document.addEventListener('click', e => { if (!nav.contains(e.target)) setNav(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setNav(false); });
  // hide nav on fast scroll down, show on up
  let lastY = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY, down = y > lastY && y > 300;
    if (nav.dataset.open !== 'true') nav.style.transform = `translateX(-50%) translateY(${down ? -90 : 0}px)`;
    lastY = y;
  }, { passive: true });
  nav.style.transition = 'transform .6s cubic-bezier(.22,1,.36,1), border-radius .5s';

  /* ---------- reveal on view ---------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in'); io.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: .08 });
  $$('.reveal').forEach(el => io.observe(el));
  $$('.card').forEach((el, i) => { el.style.transitionDelay = `${(i % 2) * .08}s`; io.observe(el); });
  $$('.stats .stat').forEach((el, i) => el.style.transitionDelay = `${i * .08}s`);
  $$('.exp__row').forEach((el, i) => el.style.transitionDelay = `${i * .08}s`);

  /* ---------- statement: word fill tied to scroll ---------- */
  const st = $('[data-words]');
  const words = st.textContent.trim().split(/\s+/);
  st.innerHTML = words.map(w => `<span class="w">${w}</span>`).join(' ');
  const wEls = $$('.w', st);
  const fill = () => {
    const r = st.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * .85 - r.top) / (r.height + innerHeight * .35)));
    const n = Math.round(p * wEls.length);
    wEls.forEach((w, i) => w.classList.toggle('on', i < n));
  };
  addEventListener('scroll', fill, { passive: true }); fill();

  /* ---------- counters ---------- */
  const cio = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return; cio.unobserve(en.target);
    const el = en.target, to = +el.dataset.count, dec = +(el.dataset.dec || 0);
    const pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    const dur = reduce ? 1 : 1600, t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      el.textContent = pre + (to * e).toFixed(dec) + suf;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: .6 });
  $$('[data-count]').forEach(el => {
    const pre = el.dataset.prefix || '', suf = el.dataset.suffix || '', dec = +(el.dataset.dec || 0);
    // reserve the final width so proportional digits don't make the layout jitter while counting
    el.textContent = pre + (+el.dataset.count).toFixed(dec) + suf;
    el.style.minWidth = Math.ceil(el.getBoundingClientRect().width) + 'px';
    el.textContent = pre + (0).toFixed(dec) + suf; cio.observe(el);
  });
  document.fonts && document.fonts.ready.then(() => $$('[data-count]').forEach(el => {
    const keep = el.textContent, pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
    el.style.minWidth = ''; el.textContent = pre + (+el.dataset.count).toFixed(+(el.dataset.dec || 0)) + suf;
    el.style.minWidth = Math.ceil(el.getBoundingClientRect().width) + 'px'; el.textContent = keep;
  }));

  /* ---------- accordion ---------- */
  const items = $$('.acc__item');
  items.forEach(it => {
    const b = $('.acc__btn', it);
    b.addEventListener('click', () => {
      const open = !it.classList.contains('open');
      items.forEach(o => { o.classList.remove('open'); $('.acc__btn', o).setAttribute('aria-expanded', 'false'); });
      if (open) { it.classList.add('open'); b.setAttribute('aria-expanded', 'true'); }
    });
  });
  items[0] && $('.acc__btn', items[0]).click();

  /* ---------- work filters ---------- */
  const fbtns = $$('.filters button'), pill = $('.filters__pill'), cards = $$('.card:not(.card--soon)');
  // odd number of visible projects → fill the last slot with a "Coming Soon" placeholder (2-column grid only)
  const soon = $('.card--soon');
  const layoutWide = () => {
    const vis = cards.filter(c => !c.classList.contains('is-hidden'));
    soon.hidden = vis.length % 2 === 0;
    soon.classList.add('in');
  };
  layoutWide();
  const movePill = b => { pill.style.width = b.offsetWidth + 'px'; pill.style.transform = `translateX(${b.offsetLeft}px)`; };
  const on = () => $('.filters button.is-on');
  requestAnimationFrame(() => movePill(on()));
  addEventListener('resize', () => movePill(on()));
  document.fonts && document.fonts.ready.then(() => movePill(on()));
  let fTimer;
  fbtns.forEach(b => b.addEventListener('click', () => {
    if (b.classList.contains('is-on')) return;
    fbtns.forEach(x => { x.classList.toggle('is-on', x === b); x.setAttribute('aria-pressed', x === b); }); movePill(b);
    const f = b.dataset.f;
    [...cards, soon].forEach(c => c.classList.add('is-hiding'));
    clearTimeout(fTimer);
    fTimer = setTimeout(() => {
      cards.forEach(c => {
        const show = f === 'all' || c.dataset.cat === f;
        c.classList.toggle('is-hidden', !show);
        c.classList.add('in');
      });
      layoutWide();
      requestAnimationFrame(() => requestAnimationFrame(() => [...cards, soon].forEach(c => c.classList.remove('is-hiding'))));
    }, 420);
  }));

  /* ---------- copy email ---------- */
  const copy = $('.copy');
  copy.addEventListener('click', async () => {
    const hint = $('.copy__hint', copy);
    try { await navigator.clipboard.writeText(copy.dataset.copy); hint.textContent = 'Copied ✓'; copy.classList.add('done'); }
    catch { location.href = 'mailto:' + copy.dataset.copy; }
    setTimeout(() => { hint.textContent = 'Copy'; copy.classList.remove('done'); }, 1800);
  });

  /* ---------- contact form → FormSubmit (delivers to Gmail) ---------- */
  const form = $('.form'), status = $('.form__status'), sendBtn = $('.btn--submit', form), sendLabel = $('.btn__label', form);
  const done = $('.form__done', form);
  /* Delivery: Web3Forms (primary, needs free access key) → FormSubmit (fallback) → pre-filled email (last resort) */
  const WEB3FORMS_KEY = ''; // paste your Web3Forms access key here
  const TO = 'manjurulislam.sm@gmail.com';
  const post = async (url, body) => {
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 15000);
    try {
      const res = await fetch(url, { method: 'POST', signal: ctrl.signal, headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || String(json.success) !== 'true') throw new Error(json.message || 'HTTP ' + res.status);
      return json;
    } finally { clearTimeout(t); }
  };
  const deliver = async m => {
    const subject = `New portfolio enquiry — ${m.name}`;
    if (WEB3FORMS_KEY) {
      try {
        return await post('https://api.web3forms.com/submit', { access_key: WEB3FORMS_KEY, subject, from_name: 'Portfolio — ' + m.name, replyto: m.email, name: m.name, email: m.email, services: m.services, message: m.message, botcheck: '' });
      } catch (e) { console.warn('Web3Forms failed:', e.message); }
    }
    return post('https://formsubmit.co/ajax/' + TO, { name: m.name, email: m.email, services: m.services, message: m.message, _subject: subject, _replyto: m.email, _template: 'table', _captcha: 'false' });
  };
  const setStatus = (msg, err) => { status.innerHTML = msg; status.classList.toggle('err', !!err); };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (form.elements._honey.value) return; // bot
    let ok = true, first;
    $$('[required]', form).forEach(f => {
      const bad = !f.value.trim() || (f.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
      f.classList.toggle('bad', bad); if (bad) { ok = false; first = first || f; }
    });
    if (!ok) { setStatus('Please fill in the highlighted fields.', true); first.focus(); return; }
    const d = new FormData(form);
    const m = { name: d.get('name').trim(), email: d.get('email').trim(), services: d.getAll('need').join(', ') || 'Not specified', message: d.get('msg').trim() };
    sendBtn.disabled = true; sendBtn.classList.add('is-sending'); sendLabel.textContent = 'Sending…'; setStatus('');
    try {
      await deliver(m);
      done.hidden = false;
      requestAnimationFrame(() => requestAnimationFrame(() => form.classList.add('sent')));
      form.reset();
    } catch (err) {
      const body = `Hi Manjurul,\n\n${m.message}\n\nI need: ${m.services}\n\n— ${m.name} (${m.email})`;
      const href = `mailto:${TO}?subject=${encodeURIComponent('New project — ' + m.name)}&body=${encodeURIComponent(body)}`;
      setStatus(`Couldn’t send right now. <a href="${href}" style="text-decoration:underline">Send it by email instead ↗</a>`, true);
    } finally {
      sendBtn.disabled = false; sendBtn.classList.remove('is-sending'); sendLabel.textContent = 'Send message';
    }
  });
  $('.form__again', form).addEventListener('click', () => {
    form.classList.remove('sent');
    setTimeout(() => { done.hidden = true; $('input[name=name]', form).focus(); }, 500);
  });
  $$('[required]', form).forEach(f => f.addEventListener('input', () => { f.classList.remove('bad'); setStatus(''); }));

  /* ---------- Dhaka clock (footer) ---------- */
  const clocks = $$('.clock');
  const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Dhaka' });
  const tickClock = () => { const [h, m] = fmt.format(new Date()).split(':'); clocks.forEach(c => c.innerHTML = `${h}<span class="sep">:</span>${m}`); };
  tickClock(); setInterval(tickClock, 10000);

  /* ---------- footer: curtain reveal when it fits the viewport ---------- */
  const foot = $('.foot');
  const curtain = () => document.body.classList.toggle('is-curtain', innerWidth >= 900 && foot.offsetHeight <= innerHeight - 20);
  addEventListener('resize', curtain);

  /* ---------- footer: rolling link labels ---------- */
  $$('.foot__col > a').forEach(a => { const t = a.textContent; a.innerHTML = `<span class="roll" data-t="${t}">${t}</span>`; });

  /* ---------- footer: back-to-top ---------- */
  $('.totop').addEventListener('click', () => scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* ---------- footer: magnetic "say hello" ---------- */
  const mag = $('.foot__magnet');
  let mgx = 0, mgy = 0, mtx = 0, mty = 0;
  if (fine && !reduce) {
    mag.addEventListener('pointermove', e => {
      const r = mag.getBoundingClientRect();
      mtx = (e.clientX - r.left - r.width / 2) * .35; mty = (e.clientY - r.top - r.height / 2) * .35;
    });
    mag.addEventListener('pointerleave', () => { mtx = 0; mty = 0; });
  }

  /* ---------- footer: full-width name with variable weight (idle wave + follows cursor) ---------- */
  const nameEl = $('[data-name]');
  const raw = nameEl.textContent; nameEl.textContent = '';
  const letters = [...raw].map(ch => {
    const sp = document.createElement('span');
    if (ch === ' ') { sp.className = 'fl fl--sp'; sp.innerHTML = '&nbsp;'; }
    else { sp.className = 'fl'; sp.textContent = ch; }
    nameEl.appendChild(sp); return sp;
  });
  const L = letters.filter(l => !l.classList.contains('fl--sp')).map(el => ({ el, w: 900 }));
  const fitName = () => {
    // measure at the heaviest weight so the line never overflows while animating
    L.forEach(o => o.el.style.setProperty('--w', 900));
    nameEl.style.fontSize = '100px';
    nameEl.style.justifyContent = 'flex-start';
    const natural = letters.reduce((w, l) => w + l.getBoundingClientRect().width, 0);
    nameEl.style.justifyContent = '';
    nameEl.style.fontSize = (100 * nameEl.clientWidth / natural * 0.995).toFixed(2) + 'px';
    L.forEach(o => o.el.style.setProperty('--w', Math.round(o.w)));
    curtain();
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fitName);
  addEventListener('resize', fitName);

  let footVisible = false, inFoot = false;
  new IntersectionObserver(([en]) => { footVisible = en.isIntersecting; }).observe(foot);
  foot.addEventListener('pointerenter', () => { inFoot = true; });
  foot.addEventListener('pointerleave', () => { inFoot = false; });
  const footLoop = now => {
    if (footVisible) {
      mgx = lerp(mgx, mtx, .15); mgy = lerp(mgy, mty, .15);
      mag.style.transform = `translate3d(${mgx.toFixed(2)}px,${mgy.toFixed(2)}px,0)`;
      const useMouse = fine && !reduce && inFoot;
      const t = now / 1000;
      L.forEach((o, i) => {
        let target;
        // heavy (900) at rest; the wave / cursor eases letters down to medium (500)
        if (reduce) target = 900;
        else if (useMouse) {
          const r = o.el.getBoundingClientRect();
          const d = Math.abs(mx - (r.left + r.width / 2)) / innerWidth;
          target = 900 - 400 * Math.max(0, 1 - d * 4.5) ** 2;
        } else {
          target = 900 - 400 * (0.5 + 0.5 * Math.sin(t * 1.6 - i * 0.45)) ** 3; // idle wave
        }
        o.w = lerp(o.w, target, .1);
        o.el.style.setProperty('--w', o.w.toFixed(0));
      });
    }
    requestAnimationFrame(footLoop);
  };
  requestAnimationFrame(footLoop);

  /* ---------- GitHub contribution calendar ---------- */
  (() => {
    const card = $('.gh__card'); if (!card) return;
    const grid = $('.gh__grid', card), monthsEl = $('.gh__months', card), tip = $('.gh__tip', card);
    const rdN = $('.gh__readout-n', card), rdD = $('.gh__readout-d', card), scroller = $('.gh__scroll', card);
    const fmtD = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
    const fmtM = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
    const plural = n => `${n} contribution${n === 1 ? '' : 's'}`;
    const setStat = (k, v) => { const el = $(`[data-gh="${k}"]`); if (el) el.textContent = v; };

    const render = days => {
      days = days.slice().sort((a, b) => a.date < b.date ? -1 : 1);
      grid.innerHTML = ''; monthsEl.innerHTML = '';
      const first = new Date(days[0].date + 'T00:00:00Z');
      const pad = first.getUTCDay();                       // calendar weeks start on Sunday
      for (let i = 0; i < pad; i++) { const c = document.createElement('i'); c.className = 'gh__c is-pad'; grid.appendChild(c); }
      const cells = [];
      const cols = Math.ceil((pad + days.length) / 7);
      days.forEach((d, i) => {
        const c = document.createElement('i');
        const idx = pad + i, col = Math.floor(idx / 7), row = idx % 7;
        c.className = 'gh__c'; c.dataset.lv = d.level; c.dataset.n = d.count; c.dataset.date = d.date; c.dataset.col = col;
        c.style.setProperty('--d', ((col + row * .6) * 0.012).toFixed(3) + 's');   // diagonal wave on reveal
        grid.appendChild(c); cells.push(c);
      });
      // month labels at the first column each month begins (positioned from real cell offsets)
      let lastM = -1, lastCol = -9;
      days.forEach((d, i) => {
        const dt = new Date(d.date + 'T00:00:00Z'), m = dt.getUTCMonth(), col = Math.floor((pad + i) / 7);
        if (m !== lastM && dt.getUTCDate() <= 7 && col - lastCol >= 3) {
          const s = document.createElement('span'); s.textContent = fmtM.format(dt);
          s.dataset.col = col; monthsEl.appendChild(s); lastCol = col;
        }
        lastM = m;
      });
      fit();
      // stats
      const total = days.reduce((t, d) => t + d.count, 0);
      const active = days.filter(d => d.count > 0).length;
      let best = days[0], run = 0, streak = 0;
      days.forEach(d => { if (d.count > best.count) best = d; run = d.count > 0 ? run + 1 : 0; streak = Math.max(streak, run); });
      setStat('total', total.toLocaleString()); setStat('active', active);
      setStat('streak', streak + (streak === 1 ? ' day' : ' days')); setStat('best', best.count);
      setStat('bestday', 'best day · ' + fmtD.format(new Date(best.date + 'T00:00:00Z')).replace(/^\w+, /, ''));
      grid.setAttribute('aria-label', `${total} GitHub contributions in the last year across ${active} active days`);
      // start scrolled to the most recent weeks on small screens
      requestAnimationFrame(() => { scroller.scrollLeft = innerWidth >= 1280 ? 0 : scroller.scrollWidth; });
      return { cells, cols };
    };

    let state = null;
    // size cells so a full year fits the card; below the minimum it scrolls sideways
    const fit = () => {
      const cols = Math.ceil(grid.children.length / 7) || 53;
      const big = innerWidth >= 1280;                       // half-width card: no day labels, cells fill the width
      const avail = scroller.clientWidth - (big ? 8 : 34 + 24);
      const g = big ? 2 : 3;
      let cell = (avail - g * (cols - 1)) / cols;
      cell = big ? Math.max(7, Math.min(14, cell)) : Math.max(innerWidth < 761 ? 12 : 9, Math.min(16, Math.floor(cell)));
      card.style.setProperty('--cell', cell.toFixed(2) + 'px'); card.style.setProperty('--gap', g + 'px');
      $$('span', monthsEl).forEach(s => { s.style.left = (+s.dataset.col) * (cell + g) + 'px'; });
      // the last month label must not hang past the grid edge
      const last = monthsEl.lastElementChild;
      if (last) last.style.visibility = (+last.dataset.col) * (cell + g) + last.offsetWidth > cols * (cell + g) - g ? 'hidden' : '';
      if (big) scroller.scrollLeft = 0;
    };
    new ResizeObserver(() => { if (grid.children.length) fit(); }).observe(scroller);
    if (matchMedia('(hover: none)').matches) rdN.textContent = 'Tap a day';
    const describe = c => {
      const n = +c.dataset.n, d = fmtD.format(new Date(c.dataset.date + 'T00:00:00Z'));
      return { n: n ? plural(n) : 'No contributions', d };
    };
    const showTip = c => {
      const { n, d } = describe(c);
      tip.innerHTML = `<b>${n}</b> on ${d}`;
      const cr = c.getBoundingClientRect(), pr = card.getBoundingClientRect();
      let x = cr.left + cr.width / 2 - pr.left;
      x = Math.max(90, Math.min(pr.width - 90, x));
      tip.style.left = x + 'px'; tip.style.top = (cr.top - pr.top) + 'px';
      tip.classList.add('on');
      rdN.textContent = n; rdD.textContent = d;
      // highlight the whole week column
      const col = c.dataset.col;
      grid.classList.add('is-week');
      state.cells.forEach(x => x.classList.toggle('is-week', x.dataset.col === col));
    };
    const hideTip = () => { tip.classList.remove('on'); grid.classList.remove('is-week'); };
    grid.addEventListener('pointerover', e => { const c = e.target.closest('.gh__c:not(.is-pad)'); if (c) showTip(c); });
    grid.addEventListener('pointerleave', hideTip);
    grid.addEventListener('click', e => {               // tap support on touch screens
      const c = e.target.closest('.gh__c:not(.is-pad)'); if (!c) return;
      state.cells.forEach(x => x.classList.toggle('is-hot', x === c)); showTip(c);
    });

    // legend: hover / click a level to isolate those days
    const legend = $$('.gh__legend button', card); let locked = null;
    const filter = lv => {
      grid.classList.toggle('is-filter', lv !== null);
      state && state.cells.forEach(c => c.classList.toggle('is-match', c.dataset.lv === lv));
      legend.forEach(b => b.classList.toggle('is-on', b.dataset.lv === lv));
      if (lv !== null && state) {
        const hits = state.cells.filter(c => c.dataset.lv === lv);
        rdN.textContent = `${hits.length} day${hits.length === 1 ? '' : 's'}`;
        rdD.textContent = ['with no contributions', 'of light activity', 'of steady activity', 'of heavy activity', 'of peak activity'][+lv];
      }
    };
    legend.forEach(b => {
      b.addEventListener('mouseenter', () => { if (locked === null) filter(b.dataset.lv); });
      b.addEventListener('mouseleave', () => { if (locked === null) filter(null); });
      b.addEventListener('click', () => { locked = locked === b.dataset.lv ? null : b.dataset.lv; filter(locked); });
    });

    let counted = false;
    const countUp = () => {
      if (counted || !state) return; counted = true;
      $$('[data-gh]').forEach(el => {
        if (el.dataset.gh === 'bestday') return;
        const m = el.textContent.match(/^([\d,]+)(.*)$/); if (!m || reduce) return;
        const to = +m[1].replace(/,/g, ''), suf = m[2], t0 = performance.now();
        const stepC = now => { const k = Math.min(1, (now - t0) / 1200), e = 1 - Math.pow(1 - k, 4);
          el.textContent = Math.round(to * e).toLocaleString() + suf; if (k < 1) requestAnimationFrame(stepC); };
        requestAnimationFrame(stepC);
      });
    };
    new IntersectionObserver(([en], obs) => {
      if (!en.isIntersecting) return; obs.disconnect();
      card.classList.add('in'); countUp();
      setTimeout(() => card.classList.add('live'), 1400);
    }, { threshold: .2 }).observe(card);

    // Live data first: our own endpoint (GitHub, cached ≤5 min) → public mirror (≈1 h cache) → bundled snapshot.
    const norm = d => (d.days || d.contributions || []).map(c => ({ date: c.date, count: c.count, level: c.level }));
    const get = url => fetch(url, { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => { const days = norm(d); if (days.length < 300) throw 0; return days; });
    const sources = ['/api/github', 'https://github-contributions-api.jogruber.de/v4/Manjurul-Islam?y=last', 'assets/github.json'];
    const load = (i = 0) => i >= sources.length ? Promise.resolve() :
      get(sources[i]).then(days => { state = render(days); card.dataset.src = i; if (card.classList.contains('in')) countUp(); })
                     .catch(() => load(i + 1));
    load();
    // keep it fresh while the tab stays open
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') get(sources[0]).then(days => { state = render(days); }).catch(() => {});
    });
  })();
})();
