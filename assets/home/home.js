(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

  // Menu
  const bar = $('.bar'), menu = $('.menu');
  const setMenu = open => { bar.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; };
  menu.addEventListener('click', () => setMenu(!bar.classList.contains('open')));
  $('#nav-links').addEventListener('click', e => e.target.closest('a') && setMenu(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && bar.classList.contains('open')) { setMenu(false); menu.focus(); } });

  // Entrances
  const io = new IntersectionObserver(es => es.filter(e => e.isIntersecting).forEach((e, i) => {
    e.target.style.setProperty('--d', i * 70 + 'ms'); e.target.classList.add('in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -6% 0px' });
  $$('[data-in]').forEach(el => io.observe(el));

  // Current section in the bar
  const links = new Map($$('#nav-links a[href^="#"]').map(a => [a.getAttribute('href').slice(1), a]));
  const spy = new IntersectionObserver(es => es.forEach(e => {
    const a = links.get(e.target.id);
    if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54% 0px' });
  links.forEach((a, id) => { const s = document.getElementById(id); s && spy.observe(s); });

  // Local time in Jakarta
  const now = $('.now');
  const tick = () => {
    now.textContent = `It’s ${new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' })} in Jakarta.`;
    now.hidden = false;
  };
  tick(); setInterval(tick, 20000);
})();
