(() => {
  // The page is one night run. Scrolling moves the guardian through a cut-paper world; every chapter is a
  // place where he does something. Two canvases: the land behind the text, and the ridge he runs on in front.
  // Without this file, or with reduced motion, the page is a normal page.
  const den = document.querySelector('.den');
  if (!den || !window.Wolf || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
  const smooth = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
  const wide = matchMedia('(min-width: 901px)'), fine = matchMedia('(hover: hover) and (pointer: fine)');
  const sections = $$('.den > section, .den > aside'), art = $('.art', den), stage = $('.stage', den);
  const HERO = 0, PROFILE = 1, WORK = 2, NOX = 3, GAP = 4, WINS = 5, CERTS = 6, PACK = 7, TRAIL = 8, END = 9;
  const inside = (i) => i === HERO || (wide.matches && (i === NOX || i === END));      // he is in the painting
  document.documentElement.classList.add('world');

  const layer = (name) => { const c = document.createElement('canvas'); c.className = name; c.setAttribute('aria-hidden', 'true'); return c; };
  const backC = layer('land'), frontC = layer('ridge'), back = backC.getContext('2d'), front = frontC.getContext('2d');
  den.prepend(backC); document.body.append(frontC);
  let vw = 0, vh = 0, dpr = 1, k = 1;
  const measure = () => {
    vw = document.documentElement.clientWidth; vh = innerHeight; k = clamp(vh / 900, .62, 1.25);
    dpr = Math.min(devicePixelRatio || 1, wide.matches ? 1.5 : 2);
    for (const c of [backC, frontC]) { c.width = Math.round(vw * dpr); c.height = Math.round(vh * dpr); }
    build();
  };

  // ------------------------------------------------------------------ the land, cut from paper
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const paper = new Image(); paper.src = '/assets/ardian-guardian-blue.webp';
  let layers = [], moonPic = null, halo = null, soil = null, soilFill = null, pads = [], built = '';
  const sheet = (w, h, s = 1) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const g = c.getContext('2d'); g.scale(s, s); return [c, g]; };
  const TILE = 2400;
  const cutPaper = (h, draw, colour, light) => {
    const c = document.createElement('canvas'), s = Math.min(dpr, 1.25); c.width = TILE * s; c.height = h * s;
    const g = c.getContext('2d'); g.scale(s, s);
    const p = new Path2D(); draw(p, h);
    const fill = g.createLinearGradient(0, 0, 0, h); colour.forEach((q, i) => fill.addColorStop(i / (colour.length - 1), q));
    g.fillStyle = fill; g.fill(p);
    g.save(); g.clip(p); g.globalCompositeOperation = 'overlay'; g.globalAlpha = .55;
    for (let x = 0; x < TILE; x += 600) g.drawImage(paper, 0, 0, 560, 848, x, 0, 600, h);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.restore();
    g.strokeStyle = light; g.lineWidth = 1.2; g.stroke(p);
    return c;
  };
  // A ridge line that repeats: a sum of whole waves over the tile.
  const line = (amp, waves) => { const w = waves.map((n) => [n, rnd() * TAU, .5 + rnd() * .5]); return (x) => w.reduce((a, [n, f, s]) => a + Math.sin(x / TILE * TAU * n + f) * s / Math.sqrt(n), 0) * amp; };
  const ridge = (p, h, y, step, rough = 0) => { p.moveTo(-4, h + 4); p.lineTo(-4, y(0)); for (let x = 0; x <= TILE; x += step) p.lineTo(x, y(x % TILE) + (rough && x % TILE ? (rnd() - .5) * rough : 0)); p.lineTo(TILE + 4, y(0)); p.lineTo(TILE + 4, h + 4); p.closePath(); };
  const pine = (p, x, y, s) => {
    const n = 5; p.moveTo(x, y - s);
    for (let i = 0; i < n; i++) { const t = (i + 1) / n; p.lineTo(x + s * .24 * t + rnd() * s * .03, y - s + s * t * .92); p.lineTo(x + s * .11 * t, y - s + s * t * .86); }
    p.lineTo(x + s * .02, y + 14); p.lineTo(x - s * .02, y + 14);
    for (let i = n - 1; i >= 0; i--) { const t = (i + 1) / n; p.lineTo(x - s * .11 * t, y - s + s * t * .86); p.lineTo(x - s * .24 * t - rnd() * s * .03, y - s + s * t * .92); }
    p.closePath();
  };
  const build = () => {
    const key = `${vh}|${dpr}`; if (!paper.complete || !paper.naturalWidth || built === key) return; built = key; seed = 7;
    const far = line(vh * .055, [2, 3, 5, 9, 14]), mid = line(vh * .04, [1, 3, 4, 7]), near = line(vh * .022, [2, 3, 5]);
    layers = [
      { v: .10, y: .50, c: cutPaper(vh * .5, (p, h) => ridge(p, h, (x) => vh * .13 + far(x), 30, vh * .012), ['#1a3350', '#101c33', '#0a1020'], 'rgba(150,215,255,.10)') },
      { v: .22, y: .60, c: cutPaper(vh * .4, (p, h) => { ridge(p, h, (x) => vh * .11 + mid(x), 24, vh * .006); for (let i = 0; i < 46; i++) { const x = 40 + rnd() * (TILE - 80); pine(p, x, vh * .12 + mid(x), vh * (.05 + rnd() * .07)); } }, ['#13263f', '#0c1528', '#080c18'], 'rgba(140,205,255,.09)') },
      { v: .45, y: .70, c: cutPaper(vh * .3, (p, h) => { ridge(p, h, (x) => vh * .15 + near(x), 20, vh * .005); for (let i = 0; i < 24; i++) { const x = 60 + rnd() * (TILE - 120); pine(p, x, vh * .16 + near(x), vh * (.09 + rnd() * .10)); } }, ['#0d182b', '#080e1b', '#060a13'], 'rgba(130,200,255,.10)') }
    ];
    {
      const h = Math.ceil(vh * .62), [c, g] = sheet(700, h), top = vh * .10; soil = c;
      const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#132138'); f.addColorStop(top * 2.6 / h, '#070c16'); f.addColorStop(1, '#05080f'); g.fillStyle = f; g.fillRect(0, 0, 700, h);
      g.globalCompositeOperation = 'overlay'; g.globalAlpha = .5; g.drawImage(paper, 0, 60, 560, 340, 0, 0, 350, vh * .34); g.save(); g.translate(700, 0); g.scale(-1, 1); g.drawImage(paper, 0, 60, 560, 340, 0, 0, 350, vh * .34); g.restore();
      soilFill = front.createPattern(c, 'repeat-x');
      const [hc, hg] = sheet(256, 256), l = hg.createRadialGradient(128, 128, 38, 128, 128, 128); l.addColorStop(0, 'rgba(130,205,255,.30)'); l.addColorStop(1, 'rgba(60,130,255,0)'); hg.fillStyle = l; hg.fillRect(0, 0, 256, 256); halo = hc;
      pads = [0, 1].map((on) => { const [pc, pg] = sheet(56, 56, 2); pg.translate(28, 28); stamp(pg, on); return pc; });
    }
    const m = moonPic = document.createElement('canvas'); m.width = m.height = 640; const g = m.getContext('2d');
    const glow = g.createRadialGradient(280, 270, 40, 320, 320, 312); glow.addColorStop(0, '#f3f8fa'); glow.addColorStop(.7, '#cfdae3'); glow.addColorStop(1, '#9fb0c4');
    g.fillStyle = glow; g.beginPath(); g.arc(320, 320, 312, 0, TAU); g.fill(); g.clip();
    g.globalCompositeOperation = 'multiply'; g.globalAlpha = .28;
    for (let i = 0; i < 26; i++) { const r = 14 + rnd() ** 2 * 100; g.fillStyle = '#8397b2'; g.beginPath(); g.ellipse(rnd() * 640, rnd() * 640, r, r * (.6 + rnd() * .4), rnd() * 3, 0, TAU); g.fill(); }
    g.globalCompositeOperation = 'overlay'; g.globalAlpha = .5; g.drawImage(paper, 20, 40, 300, 300, 0, 0, 640, 640);
    const shade = g.createRadialGradient(230, 210, 180, 320, 320, 330); shade.addColorStop(0, 'rgba(20,40,80,0)'); shade.addColorStop(1, 'rgba(20,40,84,.55)'); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.fillStyle = shade; g.fillRect(0, 0, 640, 640);
  };
  const stamp = (g, lit) => {
    g.fillStyle = lit ? '#6fdcff' : '#5f7fa6'; if (lit) { g.shadowColor = '#37c4ff'; g.shadowBlur = 28; }
    g.beginPath(); g.ellipse(0, 3, 5.4, 4.6, 0, 0, TAU); g.fill();
    for (const [dx, dy, r] of [[-6, -4, -.4], [-2.2, -7.4, -.1], [2.2, -7.4, .1], [6, -4, .4]]) { g.beginPath(); g.ellipse(dx, dy, 1.9, 3, r, 0, TAU); g.fill(); }
  };
  const stars = Array.from({ length: 150 }, () => [rnd(), rnd() ** 1.4 * .62, .4 + rnd() * 1.3, rnd() * 9, .02 + rnd() * .05]);

  // ------------------------------------------------------------------ where everything is for each chapter
  // moon: x, y, radius (of the height). wolf: x across the screen, size, the way he faces at rest.
  const MOON = [[.93, -.2, .05], [.215, .36, .15], [.20, .72, .085], [.5, -.3, .05], [.475, .665, .17], [.745, .40, .30], [.90, -.3, .07], [.22, .33, .17], [.5, .155, .048], [.9, -.2, .05]];
  const SIZE = [.9, .74, .50, .9, .56, .66, .42, .62, .50, .9], REST = [-1, -1, -1, -1, -1, 1, 1, -1, -1, -1];
  const FEET = 1.15;                                     // the ground moves this much for every pixel of scrolling
  let scene = 0, part = 0, tops = [0], lamps = [], rift = [1e9, 1];
  let near = { a: 0, b: 0, m: 0 };                       // the two chapters he is between, and how far
  // Where he stands across the screen in a chapter; p is how far that chapter has been read.
  const stand = (i, p) => {
    if (inside(i)) return home()[0] / vw;
    if (i === WORK) return mix(wide.matches ? .20 : .22, wide.matches ? .66 : .62, p);
    if (i === GAP) return wide.matches ? mix(.40, .72, smooth((p - .56) / .2)) : mix(.24, .72, smooth((p - .56) / .2));
    return wide.matches ? [0, .235, 0, 0, .27, .755, .94, .285, .5, 0][i] : [0, .30, 0, .5, .24, .74, .78, .42, .5, .5][i];
  };
  const moonOf = (i) => wide.matches ? MOON[i] : [i === GAP ? .5 : .82, i === GAP ? .60 : i === END ? .19 : -.3, i === GAP ? .10 : .05];
  const survey = () => {                                  // the map of the page, taken again when its height changes
    const top = (e) => e.getBoundingClientRect().top + scrollY, line = vh * .52;
    tops = sections.map(top); tops.push(tops[tops.length - 1] + sections[sections.length - 1].offsetHeight);
    const at = (y, i) => clamp((y + line - tops[i]) / (tops[i + 1] - tops[i]));
    // Every job has a lantern in the ground, where he will be when that job is read.
    lamps = jobs.map((j) => { const y = top(j) - vh * .40; return y * FEET + stand(WORK, at(y, WORK)) * vw; });
    const g = tops[GAP] - line + (tops[GAP + 1] - tops[GAP]) * .58;
    rift = [g * FEET + stand(GAP, 0) * vw + vw * .06, vw * (wide.matches ? .27 : .34)];
  };
  const read = () => {
    const y = scrollY + vh * .52; let i = 0;
    while (i < sections.length - 1 && tops[i + 1] <= y) i++;
    const H = tops[i + 1] - tops[i], d = y - tops[i], e = H - d; part = clamp(d / H);
    const W = Math.min(vh * .5, H / 2);
    near = d < W && i ? { a: i - 1, b: i, m: smooth(.5 + d / W / 2) } : e < W && i < sections.length - 1 ? { a: i, b: i + 1, m: smooth(.5 - e / W / 2) } : { a: i, b: i, m: 0 };
    if (i !== scene) { scene = i; enter(i); }
  };
  const between = (f) => mix(f(near.a), f(near.b), near.m);
  const floor = (x) => {                                  // height of the ridge at a place on the screen
    const w = cam + x, base = vh * (wide.matches ? .115 : .085);
    const hill = Math.sin(w * .0021) * 9 + Math.sin(w * .0053 + 1) * 5;
    const c = x / vw - .755, cliff = smooth(1 - Math.abs(c) / .20) * .7 + smooth(1 - Math.abs(c + .015) / .125) * .3;
    const side = rift[1] * .16, hole = vh * .3 * (smooth((w - rift[0]) / side) - smooth((w - rift[0] - rift[1]) / side + 1));
    return vh - base + hole - hill * k - cliff * lift * vh * (wide.matches ? .15 : .05);
  };

  // ------------------------------------------------------------------ state
  let travelling = 0, cam = 0, camTo = 0, speed = 0, lift = 0, seat = 1, t = 0, last = 0, moon = [...MOON[0]], shock = [];
  const wolf = { x: 0, y: 0, v: 0, s: .5, dir: -1, face: -1, phase: 0, gait: 0, alpha: 0, head: 0, jaw: 0, glow: 0, crouch: 0, air: 0, hop: null, out: false, mouth: [0, 0], tail: 0, happy: 0 };
  const jobs = $$('.job');
  const cubs = [[-.205, .32, .37], [.105, .27, .71], [.158, .22, .12]].map(([dx, s, f], i) => ({ dx, s, phase: f, x: -420 - i * 90, v: 0, gait: 0, dir: -1, hop: 0 }));
  let embers = [], prints = [], leaves = [], bite = null, howl = 0, target = null, mouse = null, resting = 0;
  const leafPic = new Image(); leafPic.src = '/assets/guardian/leaf-one.webp';
  const ember = (x, y, n = 1, power = 60, size = 2.4) => { const wide = Math.sqrt(n) * 6; while (n--) embers.push({ x: x + (Math.random() - .5) * wide, y: y + (Math.random() - .5) * wide, vx: (Math.random() - .5) * power * 2, vy: (Math.random() - .7) * power * 1.6, a: 1, f: .8 + Math.random() * 1.3, r: size * (.4 + Math.random()) }); if (embers.length > 420) embers.splice(0, embers.length - 420); };
  const home = () => { const b = art.getBoundingClientRect(); return [b.left + b.width * .76, b.top + b.height * .88, b.height / 848 * .92]; };

  const enter = (i) => {
    den.dataset.scene = i;
    if (i === WINS) howl = -.25;
    if (i !== CERTS) { bitten = false; card.classList.remove('awaited'); } else if (!bitten && !bite) card.classList.add('awaited');
    target = null;
  };
  const sit = () => {
    if (wolf.out && seat > .62) { wolf.out = false; wolf.leaving = true; if (!wolf.hop) jump(.6, .8); }
    else if (!wolf.out && seat < .5) {
      const [x, y, s] = home(), w = wolf;
      if (!w.leaving) { w.x = x; w.y = Math.min(y, floor(clamp(x, 0, vw))); w.s = s; w.alpha = 0; w.dir = w.face; w.v = 0; w.phase = .1; ember(w.x, w.y - 230 * s, 46, 150, 3.2); }
      w.out = true; w.leaving = false; jump(.7, .9);
    }
  };
  const jump = (time = .55, height = 1) => { wolf.hop = { t: 0, time, height, from: wolf.y }; };

  // ------------------------------------------------------------------ the certificate he brings in his teeth
  const saying = $('.visual-break', den);
  let bitten = false; const card = $('.cert-highlight');
  const fetch = () => {
    if (bitten || bite || scene !== CERTS || den.classList.contains('turning')) return;
    const b = card.getBoundingClientRect(); if (b.bottom < vh * .25) { bitten = true; card.classList.remove('awaited'); return; } if (b.top > vh * (Math.abs(speed) < 30 ? .86 : wide.matches ? .56 : .66) || wolf.x < vw + 250 * wolf.s) return;
    card.classList.remove('awaited'); wolf.hop = null; wolf.leaving = false; wolf.out = true; wolf.alpha = 1;
    bitten = true; bite = { t: 0, x: wolf.mouth[0], y: wolf.mouth[1] }; Object.assign(card.style, { transition: 'none', zIndex: 3 });
  };
  const carry = (dt) => {
    bite.t += dt; const b = bite, go = 1.05, u = b.t / go;
    card.style.transform = ''; const r = card.getBoundingClientRect(), gx = r.right - 24, gy = r.top + r.height * .42;
    if (u < 1) {                                            // in from the right, up in one leap, card in his teeth
      const e = u * u * (3 - 2 * u) * .75 + u * .25;
      wolf.s += (.72 * k - wolf.s) * (1 - Math.exp(-dt * 8)); wolf.dir = wolf.face = 1; wolf.v = 0; wolf.gait = 1; wolf.phase += dt * 2.7; wolf.air = smooth(u * 2.4) * .9; wolf.jaw = .42; wolf.glow = 1;
      const ox = wolf.mouth[0] - wolf.x || -220 * wolf.s, oy = wolf.mouth[1] - wolf.y || -230 * wolf.s;
      wolf.x = mix(b.x, gx, e) - ox; wolf.y = mix(b.y, gy, smooth(u)) - Math.sin(u * Math.PI) * vh * .10 - oy;
      const tx = wolf.x + ox - gx, ty = wolf.y + oy - gy;
      card.style.transform = `translate(${tx}px, ${ty}px) rotate(${8 * (1 - u) + Math.sin(b.t * 16) * 1.6}deg)`; card.style.transformOrigin = `${r.width - 24}px ${r.height * .42}px`;
      if (Math.random() < .7) ember(wolf.x + 120 * wolf.s, wolf.y - 60 * wolf.s, 2, 50);
      return true;
    }
    if (!b.done) { b.done = true; wolf.jaw = .9; ember(gx, gy, 40, 150, 3); wolf.hop = { t: .24, time: .8, height: .4, from: wolf.y, fall: true };
      card.animate([{ transform: 'rotate(2.2deg) scale(1.015)' }, { transform: 'rotate(-1.2deg)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
      $$('.cert-highlight').slice(1).forEach((c, i) => c.animate([{ transform: 'translateY(-10px) rotate(-.8deg)' }, { transform: 'translateY(5px) rotate(.5deg)' }, { transform: 'none' }], { duration: 460, delay: 40 + i * 45, easing: 'ease-out' })); }
    Object.assign(card.style, { transition: '', zIndex: '' }); bite = null; return false;
  };

  // ------------------------------------------------------------------ moving
  const move = (dt) => {
    const ease = (r) => 1 - Math.exp(-dt * r), was = cam;
    camTo = scrollY * FEET;
    if (travelling) { cam += clamp((camTo - cam) * 6, -9500, 9500) * dt; if (Math.abs(camTo - cam) < 30 && t > travelling) travelling = 0; } else cam += (camTo - cam) * ease(20);
    speed = mix(speed, (cam - was) / dt, ease(14));
    const calm = travelling ? 4 : 16;                     // a menu click takes a moment, scrolling is followed closely
    for (let i = 0; i < 3; i++) moon[i] += (between((n) => moonOf(n)[i]) - moon[i]) * ease(calm);
    lift += (between((n) => n === WINS ? 1 : 0) - lift) * ease(calm);
    seat += (between((n) => inside(n) ? 1 : 0) - seat) * ease(travelling ? 7 : 20);
    if (wide.matches) stage.style.opacity = smooth((seat - .22) / .5).toFixed(3);
    window.guardian?.rest?.(seat < .02); sit();
    if (bite && carry(dt)) return;

    const w = wolf;
    if (!w.out && w.alpha <= 0) return;
    let px = between((n) => stand(n, n === scene ? part : n < scene ? 1 : 0)), size = between((n) => inside(n) ? home()[2] / k : wide.matches ? SIZE[n] : n === WINS ? .29 : .26);
    if (scene === TRAIL && mouse && wide.matches && fine.matches) px = mix(px, clamp(mouse[0] / vw, .08, .92), near.a === near.b ? 1 : near.b === TRAIL ? near.m * 2 - 1 : 1 - near.m * 2);
    if (scene === CERTS && !bitten && wide.matches) px = 1 + 330 * w.s / vw;
    if (scene === CERTS && !bitten && !wide.matches) px = 1.4;
    if (target !== null) px = target;
    // Over the gap he finishes the jump by himself, whatever the scrolling does.
    const from = rift[0] - cam, to = from + rift[1], air = clamp((w.x - from) / rift[1]), leap = air > 0 && air < 1 && Math.abs(speed) < 5200 ? Math.sin(Math.PI * air) : 0;
    if (leap) { w.way ||= w.v + speed >= 0 ? 1 : -1; px = (w.way > 0 ? to + 40 : from - 40) / vw; } else w.way = 0;
    saying.classList.toggle('crossed', w.x > from + rift[1] * .62);
    const goal = (w.leaving ? home()[0] : px * vw), dx = goal - w.x, top = wide.matches ? (leap ? 1500 : travelling ? 2200 : 2600) : 1300;
    w.v += (clamp(dx * (leap ? 14 : 6), -top, top) - w.v) * ease(leap ? 16 : 10); w.x += w.v * dt; w.s += ((w.leaving ? home()[2] : size * k) - w.s) * ease(w.hop ? 4 : 7);

    if (!leap && !travelling && !w.leaving && scene !== PROFILE && scene !== PACK && Math.abs(speed) > 90) w.v = speed > 0 ? Math.max(w.v, -.72 * speed) : Math.min(w.v, -.72 * speed);
    const ground = w.v + speed, pace = Math.abs(ground);
    if (pace > 130) { if (Math.sign(ground) !== Math.sign(-w.face)) { w.turn = (w.turn || 0) + dt; if (w.turn > .07) { w.face = ground > 0 ? -1 : 1; w.turn = 0; } } else w.turn = 0; resting = 0; }
    else { resting += dt; if (resting > .4) w.face = scene === TRAIL && mouse ? (Math.abs(mouse[0] - w.x) > 60 ? (mouse[0] > w.x ? -1 : 1) : w.face) : REST[scene]; }
    w.dir += (w.face - w.dir) * ease(13);
    w.gait += (clamp((pace - 25) / 420) - w.gait) * ease(pace > 60 ? 8 : 5);
    w.phase += Math.min(pace / (620 * w.s), 2.9) * dt * (.55 + .45 * w.gait);
    const land = leap ? mix(floor(from - 6), floor(to + 6), air) - leap * vh * (wide.matches ? .23 : .15) : floor(clamp(w.x, 0, vw));
    if (w.hop) {
      const h = w.hop; h.t += dt; const u = clamp(h.t / h.time);
      w.air += (Math.sin(Math.PI * clamp(u * 1.05)) - w.air) * ease(18);
      w.y = mix(h.from, land, h.fall ? u * u : smooth(u)) - (h.fall ? 0 : Math.sin(Math.PI * u) * 150 * k * h.height);
      if (u === 1) { w.hop = null; ember(w.x, land - 6, 18, 90); w.thud = 1; }
    } else { w.air += ((leap > .05 ? Math.min(1, leap * 1.5) : 0) - w.air) * ease(14); if (leap > .05) { resting = 0; if (Math.random() < .5) ember(w.x, w.y - 60 * w.s, 1, 40); } w.y += (land - w.y) * ease(leap ? 40 : 26); }
    w.thud = (w.thud || 0) * (1 - ease(7));

    // what he does when he has arrived
    let head = 0, jaw = 0, glow = clamp(w.gait * .8), crouch = w.thud * .55;
    if (w.gait > .75) jaw = .22 + .1 * Math.sin(w.phase * TAU);
    if (mouse && w.gait < .5) { const s = Math.atan2(mouse[1] - w.mouth[1], Math.abs(mouse[0] - w.mouth[0]) + 160); head -= clamp(s, -.6, .5) * .55; }
    if (scene === WINS && w.gait < .4) {
      howl += dt; const c = howl % 6.5, up = smooth((c - .1) / .6) * smooth((3.3 - c) / .7);
      if (howl > 0) { head = mix(head, .98, up) - .22 * smooth(c / .1) * smooth((.45 - c) / .3); w.stretch = up; jaw = Math.max(jaw, up * .62); glow = Math.max(glow, up); if (up > .9 && t - (shock.at || 0) > .55) { shock.at = t; shock.push({ x: w.mouth[0], y: w.mouth[1], r: 12, a: 1 }); wins(); } }
    }
    if (w.snap > 0) { w.snap -= dt; jaw = Math.max(jaw, Math.abs(Math.sin(w.snap * 15)) * .9); glow = 1; }
    if (w.happy > 0) { w.happy -= dt; head += .16 + .05 * Math.sin(t * 9); }
    if (scene !== WINS) w.stretch = 0;
    w.up = (w.up || 0) + ((w.stretch || 0) - (w.up || 0)) * ease(8);
    w.head += (head - w.head) * ease(9); w.jaw += (jaw - w.jaw) * ease(16); w.glow += (glow - w.glow) * ease(6); w.crouch += (crouch - w.crouch) * ease(14);
    w.tail = w.happy > 0 ? Math.sin(t * 15) * .22 : 0;
    w.alpha = clamp(w.alpha + dt * (w.out ? 5 : w.leaving && Math.abs(dx) < 200 ? -4.5 : 0));
    if (!w.out && w.alpha <= 0) { ember(w.x, w.y - 260 * w.s, 40, 130, 3); w.leaving = false; }
    window.guardian?.fade?.(w.out || (w.leaving && w.alpha > .75) ? 1 : 0);

    // prints and sparks where his feet land
    const beat = Math.floor(w.phase * 2);
    if (beat !== w.beat && w.gait > .15 && !w.hop && leap < .05) { w.beat = beat; const x = w.x + w.dir * 40 * w.s; prints.push({ x: x + cam, a: 1, s: w.s, d: w.face, side: beat % 2 }); if (prints.length > 60) prints.shift(); if (w.gait > .5) ember(x, floor(x) - 3, 3, 46, 1.9); }

    cubs.forEach((c, i) => {
      const here = scene === PACK, to = here ? w.x + c.dx * vw * (wide.matches ? 1 : 1.7) : (scene > PACK ? vw + 420 + i * 90 : -420 - i * 90), d = to - c.x;
      c.v += (clamp(d * 3.4, -1300, 1300) - c.v) * ease(5); c.x += c.v * dt;
      const g = c.v + speed, q = Math.abs(g); if (q > 80) c.face = g > 0 ? -1 : 1; else c.face = i ? 1 : -1;
      c.dir += (c.face - c.dir) * ease(10); c.gait += (clamp((q - 25) / 340) - c.gait) * ease(7); c.phase += Math.min(q / (620 * c.s * k), 3.4) * dt;
      c.hop = Math.max(0, c.hop - dt * 2.1); if (here && c.gait < .1 && Math.random() < dt * .22) c.hop = 1;
    });
  };
  const rows = $$('.win'); let struck = -1;
  const wins = () => { struck = (struck + 1) % rows.length; rows.forEach((r, i) => setTimeout(() => { r.classList.add('rung'); setTimeout(() => r.classList.remove('rung'), 520); }, i * 70)); };

  // ------------------------------------------------------------------ drawing
  const paintLand = (dt) => {
    const g = back; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, vh); sky.addColorStop(0, '#05070e'); sky.addColorStop(.42, '#091124'); sky.addColorStop(.74, '#10263f'); sky.addColorStop(1, '#0a1322');
    g.fillStyle = sky; g.fillRect(0, 0, vw, vh);
    for (const [x, y, r, f, v] of stars) { const sx = ((x * vw * 1.2 - cam * v) % (vw * 1.2) + vw * 1.2) % (vw * 1.2); g.globalAlpha = .25 + .45 * Math.abs(Math.sin(t * .7 + f)); g.fillStyle = '#cfe6ff'; g.fillRect(sx, y * vh, r, r); }
    g.globalAlpha = 1;
    if (moonPic && moon[1] > -.18) {
      const [mx, my, mr] = [moon[0] * vw, moon[1] * vh, moon[2] * vh * (1 + .012 * Math.sin(t))];
      g.drawImage(halo, mx - mr * 2.7, my - mr * 2.7, mr * 5.4, mr * 5.4); g.globalAlpha = .93; g.drawImage(moonPic, mx - mr, my - mr, mr * 2, mr * 2); g.globalAlpha = 1;
    }
    for (const l of layers) {
      const h = l.c.height / l.c.width * TILE; let x = -((cam * l.v) % TILE + TILE) % TILE;
      for (; x < vw; x += TILE) g.drawImage(l.c, x, vh * l.y, TILE, h);
      const mist = g.createLinearGradient(0, vh * (l.y + .10), 0, vh * (l.y + .30)); mist.addColorStop(0, 'rgba(36,92,140,0)'); mist.addColorStop(1, 'rgba(24,62,104,.16)'); g.fillStyle = mist; g.fillRect(0, vh * (l.y + .1), vw, vh);
    }
    drift(g, dt);
    if (scene === TRAIL || near.a === TRAIL || near.b === TRAIL) trail(g);
  };
  // A trail of prints that passes every card of the public work, lit as far as he has come.
  const cards = $$('#index .index-card');
  const trail = (g) => {
    const pts = cards.map((c) => { const b = c.getBoundingClientRect(), left = b.left + b.width / 2 < vw / 2; return wide.matches ? [vw / 2 + (left ? 1 : -1) * vw * .035, b.top + b.height * .5] : [vw * .5, b.top - 8]; });
    if (!pts.length) return; pts.unshift([pts[0][0], pts[0][1] - 190]); pts.push([vw / 2, pts[pts.length - 1][1] + 260]);
    let n = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]], steps = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 46));
      for (let s = 0; s < steps; s++) {
        const u = s / steps, e = smooth(u), x = mix(a[0], b[0], e), y = mix(a[1], b[1], u); n++;
        if (y < -30 || y > vh + 30) continue;
        const on = clamp((vh * .66 - y) / 90 + .5), ang = Math.atan2(b[1] - a[1], (b[0] - a[0]) * (1 - Math.abs(2 * u - 1)) * 1.6);
        pad(g, x + Math.cos(ang + Math.PI / 2) * (n % 2 ? 9 : -9), y, ang + Math.PI / 2, 1.05 * (wide.matches ? 1 : .8), .10 + on * .8, on);
      }
    }
  };
  const pad = (g, x, y, a, s, alpha, lit) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.globalAlpha = alpha; g.drawImage(pads[lit > .5 ? 1 : 0], -28, -28, 56, 56); g.restore(); };
  const blades = Array.from({ length: 260 }, (_, i) => [i * 23 + rnd() * 20, 5 + rnd() * 15, (rnd() - .5) * 9]);
  const paintRidge = (dt) => {
    const g = front, w = wolf; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, vw, vh);
    const show = clamp(frontIn);
    if (show > .01) {
      g.save(); g.translate(0, (1 - show) * vh * .3);
      const fog = g.createLinearGradient(0, vh * .74, 0, vh * .885); fog.addColorStop(0, 'rgba(7,12,24,0)'); fog.addColorStop(.75, 'rgba(7,12,24,.86)'); fog.addColorStop(1, 'rgba(7,12,24,.97)');
      g.fillStyle = fog; g.fillRect(0, vh * .74, vw, vh * .26);
      const land = new Path2D(); land.moveTo(0, vh + 90); for (let x = 0; x <= vw + 16; x += 14) land.lineTo(x, floor(x)); land.lineTo(vw + 16, vh + 90); land.closePath();
      soilFill.setTransform(new DOMMatrix([1, 0, 0, 1, -(((cam % 700) + 700) % 700), vh * .68])); g.fillStyle = soilFill; g.fill(land);
      g.strokeStyle = 'rgba(120,215,255,.34)'; g.lineWidth = 1.3; g.beginPath(); for (let x = 0; x <= vw + 16; x += 14) x ? g.lineTo(x, floor(x)) : g.moveTo(x, floor(x)); g.stroke();
      const span = blades.length * 23; g.lineWidth = 1.5;
      for (const [bx, h, l] of blades) { const x = ((bx - cam) % span + span) % span; if (x > vw) continue; const near = clamp(1 - Math.abs(x - w.x) / (150 * w.s + 60)) * w.alpha, y = floor(x), bend = l + Math.sin(t * 1.6 + bx) * 2 - clamp(speed / 160, -9, 9);
        g.strokeStyle = near > .05 ? `rgba(111,220,255,${.25 + near * .7})` : 'rgba(70,110,150,.5)'; g.beginPath(); g.moveTo(x, y + 2); g.quadraticCurveTo(x, y - h * .5, x + bend, y - h * (1 + near * .9)); g.stroke(); }
      for (const p of prints) { p.a -= dt * .32; const x = p.x - cam; if (p.a > 0 && x > -20 && x < vw + 20) pad(g, x, floor(x) + 13 + p.side * 7, p.d < 0 ? Math.PI / 2 : -Math.PI / 2, .9 * clamp(p.s * 1.5, .5, 1.1), p.a * .85, 1); }
      lanterns(g);
      g.restore();
    }
    for (const s of shock) { s.r += dt * 520; s.a -= dt * .8; if (s.a > 0) { g.strokeStyle = `rgba(150,225,255,${s.a * .55})`; g.lineWidth = 2.2; g.beginPath(); g.arc(s.x, s.y, s.r, -2.6, -.5); g.stroke(); g.beginPath(); g.arc(s.x, s.y, s.r * .86, -2.4, -.7); g.stroke(); } }
    const at = shock.at; shock = shock.filter((s) => s.a > 0); shock.at = at;
    for (const c of cubs) if (c.x > -160 && c.x < vw + 160) { const x = c.x, s = c.s * k * (wide.matches ? 1 : .46); Wolf.draw(g, { x, y: floor(clamp(x, 0, vw)) + 4 - Math.abs(Math.sin(c.hop * Math.PI)) * 34 * s, s, dir: turned(c.dir), phase: c.phase, gait: c.gait, t: t + c.phase * 5, air: c.hop > 0 ? .5 : 0, head: .1 + .1 * Math.sin(t * .8 + c.dx * 40), tail: Math.sin(t * 9 + c.dx * 30) * .16 * (1 - c.gait), alpha: 1 }); }
    if (w.alpha > 0) {
      const tail = Math.min(5, Math.round(w.gait * Math.abs(w.v + speed) / 520));
      if (tail > 1) { g.save(); g.globalCompositeOperation = 'lighter'; const len = 90 * tail * w.s; for (let i = 0; i < 6; i++) { const y = w.y - (70 + i * 34) * w.s + Math.sin(t * 9 + i * 2) * 5, x = w.x + w.face * (100 + i * 9) * w.s, f = g.createLinearGradient(x, 0, x + w.face * len, 0); f.addColorStop(0, 'rgba(90,205,255,.28)'); f.addColorStop(1, 'rgba(60,150,255,0)'); g.fillStyle = f; g.beginPath(); g.moveTo(x, y - 7 * w.s); g.quadraticCurveTo(x + w.face * len * .5, y - 12 * w.s + Math.sin(t * 7 + i) * 8, x + w.face * len, y); g.quadraticCurveTo(x + w.face * len * .4, y + 9 * w.s, x, y + 7 * w.s); g.fill(); } g.restore(); }
      const r = Wolf.draw(g, { x: w.x, y: w.y + 5 * w.s, s: w.s, dir: turned(w.dir), phase: w.phase, gait: w.gait, t, stretch: w.up || 0, head: w.head, jaw: w.jaw > .03 ? w.jaw : 0, air: w.air, crouch: w.crouch, glow: w.glow, tail: w.tail, alpha: w.alpha }); w.mouth = r.mouth;
    }
    g.globalCompositeOperation = 'lighter';
    embers = embers.filter((e) => (e.a -= dt * e.f) > 0);
    for (const e of embers) { e.x += (e.vx - speed) * dt; e.y += e.vy * dt; e.vy -= 40 * dt; g.globalAlpha = e.a * .85; g.fillStyle = '#7fe2ff'; g.beginPath(); g.arc(e.x, e.y, e.r * (.4 + e.a * .6), 0, TAU); g.fill(); }
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  };
  const turned = (d) => Math.abs(d) < .12 ? (d < 0 ? -.12 : .12) : d;
  const lanterns = (g, here) => {
    const n = lamps.length;
    for (let i = 0; i < n; i++) {
      const x = here === undefined ? lamps[i] - cam : here + i * 20 - 60; if (x < -40 || x > vw + 40) continue;
      const y = floor(x), on = x < wolf.x + 12, h = (wide.matches ? 46 : 26) * k, r = (wide.matches ? 6.5 : 4.4), s = i % 2 ? 1 : -1, sway = Math.sin(t * 1.3 + i) * 2;
      g.strokeStyle = on ? 'rgba(150,215,240,.75)' : 'rgba(110,140,175,.5)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y + 3); g.quadraticCurveTo(x - 6 * s, y - h * .6, x + 5 * s + sway, y - h); g.stroke();
      if (on) { const q = g.createRadialGradient(x + 5 * s + sway, y - h - r, 1, x + 5 * s + sway, y - h - r, r * 5.5); q.addColorStop(0, 'rgba(110,220,255,.75)'); q.addColorStop(1, 'rgba(60,170,255,0)'); g.fillStyle = q; g.fillRect(x - r * 7, y - h - r * 7, r * 14, r * 14); }
      g.fillStyle = on ? '#c9f3ff' : '#33475f'; g.beginPath(); g.arc(x + 5 * s + sway, y - h - r, r, 0, TAU); g.fill(); g.strokeStyle = 'rgba(200,235,255,.5)'; g.lineWidth = 1; g.stroke();
    }
  };
  const drift = (g, dt) => {
    if (leaves.length < (wide.matches ? 9 : 4) && Math.random() < dt * 1.4) leaves.push({ x: Math.random() * vw * 1.2, y: -20, s: .10 + Math.random() * .11, a: Math.random() * 6, v: 26 + Math.random() * 30 });
    leaves = leaves.filter((l) => l.y < vh * .93 && l.x > -vw * .3 && l.x < vw * 1.4);
    if (!leafPic.naturalWidth) return;
    for (const l of leaves) { l.y += l.v * dt; l.x += (Math.sin(t + l.a) * 22 - 14 - speed * (.25 + l.s)) * dt; g.save(); g.translate(l.x, l.y); g.rotate(l.a + t * .8); g.scale(Math.cos(t * 2 + l.a) * l.s, l.s); g.globalAlpha = .62 * clamp((vh * .93 - l.y) / 80); g.drawImage(leafPic, -108, -156); g.restore(); }
  };

  let warm = 24;
  const rehearse = () => {
    warm--; const b = art.getBoundingClientRect(), x = b.left + b.width * .72, y = Math.min(vh * .8, b.top + b.height * .8), g = back;
    const now = [frontIn, wolf.alpha, wolf.x, wolf.y, wolf.s, wolf.gait];
    g.save(); g.beginPath(); g.rect(x - 130, y - 200, 260, 200); g.clip();
    for (const gait of [0, 1]) Wolf.draw(g, { x, y, s: .4, dir: gait ? 1 : -1, phase: warm / 9, gait, t: 0, head: .3, jaw: .5, air: gait * .5, glow: 1, alpha: warm % 2 ? 1 : .5 });
    pad(g, x, y - 40, 1, 1, .8, 1); pad(g, x + 30, y - 40, 1, 1, .8, 0); lanterns(g, x);
    g.globalAlpha = .93; g.drawImage(halo, x - 200, y - 300, 400, 400); g.drawImage(moonPic, x - 90, y - 190, 180, 180); g.globalAlpha = 1; if (leafPic.naturalWidth) { g.save(); g.translate(x, y - 90); g.rotate(.6); g.scale(.1, .15); g.globalAlpha = .6; g.drawImage(leafPic, -108, -156); g.restore(); }
    g.restore();
    if (inside(scene)) { frontC.style.opacity = .004; frontIn = 1; Object.assign(wolf, { alpha: 1, x: vw * .6, y: vh * .85, s: .5, gait: 1 }); const v = wolf.v; wolf.v = 1500; ember(vw * .6, vh * .8, 2, 10); paintRidge(0); wolf.v = v; [frontIn, wolf.alpha, wolf.x, wolf.y, wolf.s, wolf.gait] = now; if (!warm) { embers = []; } }
    if (!warm) frontC.style.opacity = '';
  };
  let frame = 0, frontIn = 0, slow = 0;
  const tick = (ms) => {
    frame = requestAnimationFrame(tick);
    const gap = ms - last, still = Math.abs(speed) < 2 && wolf.gait < .04 && !bite && !embers.length && !travelling;
    if (gap < (still ? 14 : wide.matches ? 0 : 5.5)) return; last = ms; const dt = Math.min(gap / 1000, .05); t += dt;
    read(); fetch(); move(dt);
    frontIn = smooth((.72 - seat) / .5);
    paintLand(dt); if (warm && scrollY < 40 && !travelling) rehearse(); else { if (warm) { warm = 0; embers = []; frontC.style.opacity = ''; } paintRidge(dt); }
  };
  const run = () => { const go = !document.hidden; if (go && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); } if (!go && frame) { cancelAnimationFrame(frame); frame = 0; } };

  // ------------------------------------------------------------------ opening a chapter: he takes you there
  const PARTS = '.eyebrow, h1, h2, .intro-text p, .about-copy, .meet-side, .job, .nox-band-copy > p, .nox-services, .nox-band-cta, .nox-products-intro, .nox-product, .win, .cert-highlight, .community-card, .index-card, .contact p, .contact .button, .hero-lead, .stats, .hero-actions, .hero-brands';
  let turn = 0;
  const unfold = (section, way) => {
    section.querySelectorAll('.reveal').forEach((e) => e.classList.add('is-visible'));
    let i = 0;
    for (const e of section.querySelectorAll(PARTS)) {
      const b = e.getBoundingClientRect(); if (b.bottom < 0 || b.top > vh || !b.width || (scene === CERTS && e === card)) continue;
      e.animate([{ opacity: 0, transform: `translate(${way * 90}px, 10px) rotate(${way * .8}deg)` }, { opacity: 1, transform: 'none' }], { duration: 560, delay: Math.min(i++, 12) * 40, easing: 'cubic-bezier(.2,.85,.25,1)', fill: 'backwards' });
    }
  };
  const open = (id) => {
    const goal = id === 'top' ? sections[0] : document.getElementById(id); if (!goal) return;
    const to = Math.max(0, sections.indexOf(goal.closest('.den > section') || goal)), way = to >= scene ? 1 : -1, mine = ++turn;
    if (to === scene && Math.abs(goal.getBoundingClientRect().top - 60) < 90) { if (wolf.out) jump(); else window.guardian?.play('greet'); return; }
    travelling = t + .5; den.classList.add('turning');
    setTimeout(() => { if (mine !== turn) return; id === 'top' ? scrollTo({ top: 0, behavior: 'instant' }) : goal.scrollIntoView({ behavior: 'instant', block: 'start' }); read(); }, 150);
    setTimeout(() => { if (mine !== turn) return; den.classList.remove('turning'); unfold(goal, way); goal.setAttribute('tabindex', '-1'); goal.focus({ preventScroll: true }); }, 400);
  };
  const go = (id) => { if (location.hash !== `#${id}`) history.pushState(null, '', id === 'top' ? location.pathname : `#${id}`); open(id); };

  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (link && !link.classList.contains('skip-link')) { const id = link.getAttribute('href').slice(1) || 'top'; if (!document.getElementById(id)) return; event.preventDefault(); go(id); return; }
    const x = event.clientX, y = event.clientY, control = event.target.closest('main a, main button, main summary');
    if (control) {
      if (!wolf.out) { window.guardian?.watch(() => [x, y], .9); window.guardian?.play(control.closest('.contact') ? 'bow' : 'tap'); return; }
      wolf.snap = .42; ember(x, y, 16, 90); if (wide.matches && !bite) { target = clamp(x / vw, .08, .92); jump(.6, .8); setTimeout(() => { target = null; }, 1500); }
      return;
    }
    if (event.target.closest('header, footer')) return;
    if (!wolf.out) { const leaf = onLeaf(x, y); if (leaf > 0) go(chapter(leaf).id); else if (leaf === 0) window.guardian?.play('pet'); return; }
    const w = wolf, on = Math.abs(x - w.x) < 190 * w.s && y > w.y - 330 * w.s && y < w.y + 10;
    if (on) { w.happy = 1.5; jump(.5, .55); ember(w.x, w.y - 180 * w.s, 22, 110); } else if (!String(getSelection())) { target = clamp(x / vw, .06, .94); jump(.6, .7); setTimeout(() => { target = null; }, 2600); }
  });
  const chapter = (n) => $(`[data-chapter='${n}']`, den);
  const MID = [[662, 420], [812, 318], [745, 150], [834, 50], [1008, 122], [1102, 232], [1150, 528]];
  const tip = document.createElement('div'); tip.className = 'leaf-tip mono'; tip.setAttribute('aria-hidden', 'true'); den.append(tip);
  const onLeaf = (cx, cy) => {
    const b = art.getBoundingClientRect(), x = (cx - b.left) * 1264 / b.width, y = (cy - b.top) * 848 / b.height; if (!inside(scene) || b.bottom < 60) return -1;
    if (wide.matches) for (let i = 0; i < 7; i++) if (Math.hypot(x - MID[i][0], y - MID[i][1]) < 62) return i + 1;
    return ((x - 955) / 190) ** 2 + ((y - 520) / 320) ** 2 < 1 ? 0 : -1;
  };
  if (fine.matches) addEventListener('pointermove', (event) => {
    mouse = [event.clientX, event.clientY];
    const free = !event.target.closest?.('a, button, summary, header, footer'), leaf = free ? onLeaf(...mouse) : -1, w = wolf;
    const link = event.target.closest?.('nav a[href^="#"]'), i = link ? Number(document.getElementById(link.getAttribute('href').slice(1))?.dataset.chapter) || 0 : leaf;
    window.guardian?.hint(i > 0 && i < 8 ? i - 1 : -1); tip.classList.toggle('on', leaf > 0);
    if (leaf > 0) { const b = art.getBoundingClientRect(); tip.textContent = $(`nav a[href="#${chapter(leaf).id}"]`)?.textContent || ''; tip.style.left = `${b.left + b.width * MID[leaf - 1][0] / 1264}px`; tip.style.top = `${b.top + b.height * (MID[leaf - 1][1] + 58) / 848}px`; }
    den.style.cursor = leaf >= 0 || (free && w.out && Math.abs(mouse[0] - w.x) < 190 * w.s && mouse[1] > w.y - 330 * w.s && mouse[1] < w.y) ? 'pointer' : '';
  }, { passive: true });
  addEventListener('keydown', (event) => { if (event.key === 'Escape' && !event.defaultPrevented && scrollY > 40) { event.preventDefault(); go('top'); } });
  addEventListener('guardian', () => { window.guardian.rest(!inside(scene)); window.guardian.fade(wolf.out ? 1 : 0); if (scrollY < 200) setTimeout(() => window.guardian.play('hello'), 350); });
  addEventListener('resize', () => { measure(); survey(); }); document.addEventListener('visibilitychange', run);

  Promise.all([Wolf.ready, paper.decode()]).then(() => { measure(); survey(); read(); den.dataset.scene = scene; cam = scrollY * FEET; seat = between((n) => inside(n) ? 1 : 0); if (seat < .5) { wolf.out = true; wolf.alpha = 1; wolf.x = stand(scene, part) * vw; wolf.y = floor(clamp(wolf.x, 0, vw)); wolf.s = SIZE[scene] * k; } enter(scene); moon = [...moonOf(scene)]; new ResizeObserver(survey).observe(den); run(); }).catch(() => document.documentElement.classList.remove('world'));
  if (location.hostname === 'localhost') window.nightRun = { wolf, get scene() { return scene; }, get cam() { return cam; }, get moon() { return moon; } };
})();
