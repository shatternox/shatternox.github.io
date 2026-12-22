(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = v => Math.min(1, Math.max(0, v));

  // Menu
  const bar = $('.bar'), menu = $('.menu');
  const setMenu = open => { bar.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; };
  menu.addEventListener('click', () => setMenu(!bar.classList.contains('open')));
  $('#nav-links').addEventListener('click', e => e.target.closest('a') && setMenu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && bar.classList.contains('open')) { setMenu(false); menu.focus(); } });

  // Entrances
  const items = $$('[data-in]');
  const io = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
    e.target.style.setProperty('--d', i * 80 + 'ms'); e.target.classList.add('in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -8% 0px' });
  items.forEach(el => io.observe(el));

  // Current section in the bar
  const links = new Map($$('#nav-links a[href^="#"]').map(a => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver(es => es.forEach(e => {
    const a = links.get(e.target.id);
    if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' });
  links.forEach((a, id) => { const s = document.getElementById(id); s && spy.observe(s); });

  // The dragon carries the timeline: sideways on large screens, above the list on small ones.
  const work = $('.work'), track = $('.track'), head = $('.work-head'), dragon = $('.dragon'), sky = $('.sky');
  const wide = matchMedia('(min-width:1000px) and (min-height:660px)');
  const depth = $$('[data-depth]').map(el => ({ el, k: +el.dataset.depth, host: el.closest('section,footer') }));
  let travel = 0, from = 0, to = 0, pan = false, queued = false;
  const RATE = .8; // page scroll per pixel of sideways travel

  function measure() {
    pan = wide.matches && !still.matches;
    work.classList.toggle('pan', pan);
    const vw = document.documentElement.clientWidth, dw = dragon.offsetHeight * 1385 / 452;
    if (pan) {
      travel = track.scrollWidth - vw;
      work.style.height = innerHeight + travel * RATE + 'px';
      from = vw * .4; to = vw * .8 - dw;
    } else {
      work.style.height = ''; track.style.transform = head.style.transform = '';
      from = vw * .04; to = Math.min(from, vw * .96 - dw);
    }
    draw();
  }
  function draw() {
    queued = false;
    const vh = innerHeight, box = work.getBoundingClientRect();
    if (box.top < vh && box.bottom > 0) {
      const start = pan ? 0 : sky.offsetTop, span = pan ? travel * RATE : track.offsetHeight - sky.offsetHeight;
      const p = still.matches ? 0 : clamp(pan ? -box.top / span : (bar.offsetHeight - track.getBoundingClientRect().top + sky.offsetHeight) / Math.max(1, span));
      if (pan) track.style.transform = head.style.transform = `translate3d(${-p * travel}px,0,0)`;
      dragon.style.transform = `translate3d(${from + (to - from) * p}px,0,0)`;
    }
    if (!still.matches) depth.forEach(({ el, k, host }) => {
      const r = host.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0) el.style.transform = `translate3d(0,${(k > 0 ? -r.top : r.bottom - vh) * Math.abs(k)}px,0)`;
    });
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', measure);
  wide.addEventListener('change', measure); still.addEventListener('change', measure);
  document.fonts?.ready.then(measure);
  measure();
  // Tabbing to a link inside the sideways track brings its column into view.
  track.addEventListener('focusin', e => {
    if (!pan) return;
    $('.stage').scrollLeft = 0;
    const x = e.target.closest('li').offsetLeft - innerWidth * .3;
    scrollTo({ top: work.offsetTop + clamp(x / travel) * travel * RATE, behavior: 'auto' });
  });

  // Cards turn over on click and lean toward the pointer.
  $$('.card').forEach(card => {
    card.addEventListener('click', () => card.setAttribute('aria-pressed', card.getAttribute('aria-pressed') !== 'true'));
    if (still.matches) return;
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 16 + 'deg');
      card.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 12 + 'deg');
    });
    card.addEventListener('pointerleave', () => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); });
  });

  // Jakarta's clock and the real moon phase (Meeus, low-precision terms).
  const now = $('.now');
  function moon(date) {
    const T = (date / 864e5 + 2440587.5 - 2451545) / 36525, r = Math.PI / 180, s = a => Math.sin(a * r);
    const D = 297.8501921 + 445267.1114034 * T, M = 357.5291092 + 35999.0502909 * T, L = 134.9633964 + 477198.8675055 * T;
    const i = 180 - D - 6.289 * s(L) + 2.1 * s(M) - 1.274 * s(2 * D - L) - .658 * s(2 * D) - .214 * s(2 * L) - .11 * s(D);
    return { lit: (1 + Math.cos(i * r)) / 2, waxing: s(D) > 0 };
  }
  function tick() {
    const d = new Date(), { lit, waxing } = moon(+d), pct = Math.round(lit * 100);
    const time = d.toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' });
    const shape = pct > 98 ? 'full' : pct < 2 ? 'new' : `${pct}% lit and ${waxing ? 'growing' : 'shrinking'}`;
    $('span', now).textContent = `It’s ${time} in Jakarta, and the moon is ${shape}.`;
    // shadow: dark limb on the left while waxing, right while waning
    const rx = Math.abs(1 - 2 * lit) * 50, side = waxing ? 0 : 1, bulge = lit > .5 ? 1 - side : side;
    $('#phase').setAttribute('d', `M0 -50A50 50 0 0 ${side} 0 50A${rx} 50 0 0 ${bulge} 0 -50Z`);
    now.hidden = false;
  }
  tick(); setInterval(tick, 20000);
})();
