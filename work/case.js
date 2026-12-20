(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* theme toggle (same behaviour as the home page) */
  const btn = $('.theme'), meta = $('meta[name=theme-color]');
  const sync = () => { const d = root.dataset.theme === 'dark'; btn.setAttribute('aria-pressed', d); meta.content = d ? '#0f0f0e' : '#faf7f3'; };
  const apply = next => {
    const swap = () => { root.dataset.theme = next; sync(); };
    if (document.startViewTransition && !reduce) {
      const r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document.startViewTransition(swap).ready.then(() => root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
        { duration: 750, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    } else swap();
  };
  sync();
  btn.addEventListener('click', e => { e.stopPropagation(); const n = root.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('theme', n); } catch (_) {} apply(n); });
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.target.closest('input,textarea,select,[contenteditable]')) btn.click(); });

  /* menu (same behaviour as the home page) */
  const nav = $('.nav'), toggle = $('.nav__toggle'), panel = $('.nav__panel');
  if (nav && toggle && panel) {
    const setNav = open => {
      panel.style.setProperty('--panel-h', panel.scrollHeight + 'px');
      nav.dataset.open = open; toggle.setAttribute('aria-expanded', open);
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    };
    toggle.addEventListener('click', () => setNav(nav.dataset.open !== 'true'));
    $$('a', panel).forEach(a => a.addEventListener('click', () => setNav(false)));
    document.addEventListener('click', e => { if (!nav.contains(e.target)) setNav(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape') setNav(false); });
    let lastY = scrollY;
    nav.style.transition = 'transform .6s cubic-bezier(.22,1,.36,1), border-radius .5s';
    addEventListener('scroll', () => {
      const y = scrollY, down = y > lastY && y > 300;
      if (nav.dataset.open !== 'true') nav.style.transform = `translateX(-50%) translateY(${down ? -90 : 0}px)`;
      lastY = y;
    }, { passive: true });
  }

  /* reveal + count-up */
  const count = el => {
    const to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0), suf = el.dataset.suf || '';
    if (reduce) { el.textContent = to.toFixed(dec) + suf; return; }
    const t0 = performance.now();
    const step = now => { const k = Math.min(1, (now - t0) / 1400), e = 1 - Math.pow(1 - k, 4);
      el.textContent = (to * e).toFixed(dec) + suf; if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(ents => ents.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in'); io.unobserve(en.target);
    $$('[data-to]', en.target).forEach(count);
    if (en.target.matches('[data-to]')) count(en.target);
  }), { threshold: .15, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal, .cs-table-wrap, .cs-sort').forEach(el => io.observe(el));

  /* reading progress + active TOC */
  const bar = $('.cs-progress');
  const links = $$('.cs-toc a'), secs = links.map(a => $(a.getAttribute('href')));
  // one indicator that slides to the active link, sized to its text line exactly
  const tocNav = $('.cs-toc nav'); let tocBar = null;
  if (tocNav) { tocBar = document.createElement('i'); tocBar.className = 'cs-toc__bar'; tocBar.setAttribute('aria-hidden', 'true'); tocNav.appendChild(tocBar); }
  const placeBar = a => {
    if (!tocBar || !a) return;
    const cs = getComputedStyle(a), pt = parseFloat(cs.paddingTop), pb = parseFloat(cs.paddingBottom);
    const nr = tocNav.getBoundingClientRect(), ar = a.getBoundingClientRect();
    tocBar.style.transform = `translateY(${(ar.top - nr.top + pt).toFixed(2)}px)`;
    tocBar.style.height = (ar.height - pt - pb).toFixed(2) + 'px';
    tocBar.style.opacity = 1;
  };
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--p', h > 0 ? (scrollY / h).toFixed(4) : 0);
    let cur = 0; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * .35) cur = i; });
    links.forEach((a, i) => a.classList.toggle('is-on', i === cur));
    placeBar(links[cur]);
  };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();
  document.fonts && document.fonts.ready.then(onScroll);

  /* user-flow tabs */
  $$('.cs-flows').forEach(box => {
    const tabs = $$('[role=tab]', box), panels = $$('.cs-flows__panel', box);
    tabs.forEach(t => t.addEventListener('click', () => {
      tabs.forEach(x => x.setAttribute('aria-selected', x === t));
      panels.forEach(p => p.classList.toggle('is-on', p.dataset.flow === t.dataset.flow));
      center();
    }));
    const center = () => $$('.cs-flows__scroll', box).forEach(s => { s.scrollLeft = (s.scrollWidth - s.clientWidth) / 2; });
    center(); addEventListener('resize', center);
  });

  /* before / after compare */
  $$('.cs-compare').forEach(box => {
    const r = $('input', box);
    const set = v => box.style.setProperty('--x', v + '%');
    r.addEventListener('input', () => set(r.value));
    let drag = false;
    const at = e => { const b = box.getBoundingClientRect(); const v = Math.max(0, Math.min(100, (e.clientX - b.left) / b.width * 100)); r.value = v; set(v.toFixed(2)); };
    box.addEventListener('pointerdown', e => { drag = true; box.setPointerCapture(e.pointerId); at(e); e.preventDefault(); });
    box.addEventListener('pointermove', e => { if (drag) at(e); });
    box.addEventListener('pointerup', () => { drag = false; });
    box.addEventListener('pointercancel', () => { drag = false; });
    set(r.value);
  });

  /* sitemap: size each column's rail so it ends exactly at the last child's connector */
  const rails = () => $$('.cs-smap__col').forEach(col => {
    const kids = $$('.cs-smap__n', col); if (kids.length < 2) return;
    const top = kids[0].offsetTop + kids[0].offsetHeight, last = kids[kids.length - 1];
    col.style.setProperty('--rail-top', top + 'px');
    col.style.setProperty('--rail-h', (last.offsetTop + last.offsetHeight / 2 - top) + 'px');
  });
  rails(); addEventListener('resize', rails); document.fonts && document.fonts.ready.then(rails);

  /* lightbox */
  const lb = $('.cs-lightbox'), lbImg = $('img', lb);
  const close = () => { lb.classList.remove('on'); setTimeout(() => { lb.hidden = true; }, 350); document.body.style.overflow = ''; };
  $$('[data-zoom]').forEach(img => img.closest('.cs-browser, figure').addEventListener('click', () => {
    const big = (img.getAttribute('srcset') || '').split(',').pop().trim().split(' ')[0] || img.currentSrc || img.src;
    lbImg.src = big; lbImg.alt = img.alt; lb.hidden = false; document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => lb.classList.add('on'));
  }));
  lb.addEventListener('click', close);
  addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) close(); });
})();
