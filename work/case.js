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
  btn.addEventListener('click', () => { const n = root.dataset.theme === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('theme', n); } catch (_) {} apply(n); });
  addEventListener('keydown', e => { if (e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey && !e.altKey) btn.click(); });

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
  const onScroll = () => {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.setProperty('--p', h > 0 ? (scrollY / h).toFixed(4) : 0);
    let cur = 0; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * .35) cur = i; });
    links.forEach((a, i) => a.classList.toggle('is-on', i === cur));
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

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
