(() => {
  // One leaf cluster lights for each chapter that has been reached.
  const den = document.querySelector('.den');
  const leaves = [...document.querySelectorAll('.leaf')];
  const chapters = [...den.querySelectorAll('section[data-chapter]')];
  const finale = den.querySelector('[data-finale]');
  let frame = 0;
  const update = () => {
    frame = 0;
    const line = innerHeight * 0.5;
    const lit = chapters.filter((c) => c.getBoundingClientRect().top <= line).length;
    den.toggleAttribute('data-finale', Boolean(finale) && finale.getBoundingClientRect().top <= line);
    if (den.dataset.lit === String(lit)) return;
    den.dataset.lit = String(lit);
    leaves.forEach((leaf, i) => leaf.classList.toggle('on', i < lit));
  };
  const schedule = () => { frame ||= requestAnimationFrame(update); };
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', schedule, { passive: true });
  update();

  // Escape goes back to the first screen. An open menu closes first (site.js handles that).
  addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) scrollTo({ top: 0 });
  });
})();
