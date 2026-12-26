(() => {
  // A 2D rig for the guardian. The original painting is bent by a few bones (head, two ears, eyelid,
  // chest, tail) over the same painting without the fox. No library. Without WebGL2, or with reduced
  // motion, the still painting stays exactly as it is.
  const art = document.querySelector('.art');
  const stage = document.querySelector('.stage');
  const den = document.querySelector('.den');
  const painting = art?.querySelector(':scope > img');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  if (!painting || calm.matches) return;

  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return;

  const VERT = `#version 300 es
  in vec2 a; out vec2 P;
  void main() { P = vec2(a.x * 1264., (1. - a.y) * 848.); gl_Position = vec4(a * 2. - 1., 0., 1.); }`;

  // P is a point of the painting in its own pixels, y down.
  const FRAG = `#version 300 es
  precision highp float;
  in vec2 P; out vec4 o;
  uniform sampler2D paint, plate, maps;
  uniform float t, head, ear1, ear2, blink, breath, tail, dim, wake, lean, surge, moon, gone;
  uniform float lit[7];
  const vec2 stem[7] = vec2[7](vec2(698.,450.), vec2(772.,342.), vec2(757.,212.), vec2(856.,71.), vec2(1010.,166.), vec2(1088.,272.), vec2(1112.,537.));

  const vec2 mid[7] = vec2[7](vec2(662.,420.), vec2(812.,318.), vec2(745.,150.), vec2(834.,50.), vec2(1008.,122.), vec2(1102.,232.), vec2(1150.,528.));

  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
  }
  vec2 turn(vec2 p, vec2 c, float a) { float s = sin(a), k = cos(a); p -= c; return c + vec2(k * p.x + s * p.y, k * p.y - s * p.x); }
  vec3 mapA(vec2 p) { return p.x < 561. ? vec3(0) : texture(maps, vec2((p.x - 560.) / 1408., p.y / 848.)).rgb; }
  vec3 mapB(vec2 p) { return p.x < 561. ? vec3(0) : texture(maps, vec2((min(p.x, 1263.) + 144.) / 1408., p.y / 848.)).rgb; }

  vec2 lift(vec2 p) {
    float up = smoothstep(770., 430., p.y);
    float chest = exp(-pow((p.y - 520.) / 130., 2.));
    return vec2((p.x - 950.) * .013 * chest, -4.2 * up) * breath;
  }
  vec2 ear(vec2 p, vec2 base, vec2 dir, float len, float a, float side) {
    vec2 r = p - base; float along = dot(r, dir), across = dot(r, vec2(-dir.y, dir.x));
    float w = smoothstep(0., len, along) * smoothstep(38., 16., -across) * smoothstep(side, side * .4, across);
    return turn(p, base, a * w);
  }
  // Undo the bones from the body outward, so each one works on the painting at rest.
  vec2 fox(vec2 p) {
    p -= lift(p);
    float high = smoothstep(780., 300., p.y);
    p -= vec2(-lean, abs(lean) * .22) * high * high;
    float w = smoothstep(-48., 74., dot(p - vec2(1015., 325.), vec2(-.6, -.8)));
    // The back sits left of the neck: it stays, unless the muzzle itself comes down over it.
    vec2 from = turn(p, vec2(1015., 325.), head);
    float back = smoothstep(384., 408., from.y) * smoothstep(962., 930., from.x);
    // Where the muzzle was, there is nothing once it has moved up.
    if (back > .02 && head > 0. && p.y < 404. && p.x < 950.) return vec2(0.);
    w *= 1. - back;
    p = turn(p, vec2(1015., 325.), head * w);
    p = ear(p, vec2(948., 260.), vec2(-.583, -.813), 46., ear1, 34.);
    p = ear(p, vec2(988., 240.), vec2(-.47, -.883), 50., ear2, 15.);
    float k = smoothstep(1046., 1160., p.x) * smoothstep(540., 660., p.y);
    p = turn(p, vec2(1036., 800.), tail * k);
    vec2 e = p - vec2(938.5, 308.), u = vec2(.866, -.5), v = vec2(.5, .866);
    float x = dot(e, u), y = dot(e, v), b = blink * smoothstep(30., 20., abs(x));
    if (b > .001 && abs(y) < 15.) {
      float open = 7.5 * (1. - b * .86);
      float s = abs(y) < open ? abs(y) * 7.5 / open : 7.5 + (abs(y) - open) * 7.5 / (15. - open);
      p += v * (sign(y) * s - y);
    }
    return p;
  }

  void main() {
    vec2 q = P;
    float lamp = 0., near = 1e9; int id = 0;
    for (int i = 0; i < 7; i++) { vec2 d = P - mid[i]; float m = dot(d, d); if (m < near) { near = m; id = i; } }
    float gust = noise(vec2(t * .35, 3.)) * .7 + .3;
    vec3 far = mapB(P);
    q = turn(q, stem[id], far.g * gust * .075 * sin(t * .9 + float(id) * 1.7));
    q = turn(q, P.x < 1000. ? vec2(915., 440.) : vec2(1108., 420.), far.b * .022 * sin(t * .55 + (P.x < 1000. ? 0. : 1.4)));
    q.y += far.b * 3. * breath;
    q.x += far.b * moon * 2.;

    float fl = mapA(P).g;
    float tongue = noise(vec2(P.x / 13., P.y / 120. + t * 1.15)) - .5;
    float lick = noise(vec2(P.x / 5.5 + 9., P.y / 60. + t * 2.1)) - .5;
    float bend = noise(vec2(P.x / 60., P.y / 75. + t * .9)) - .5;
    q += fl * vec2(bend * (9. + surge * 8.), (tongue * 34. + lick * 12.) * (1. + surge * .7) + surge * 16.);
    q = clamp(q, vec2(.5), vec2(1263.5, 847.5));

    vec3 a = mapA(q);
    vec3 c = texture(paint, q / vec2(1264., 848.)).rgb;
    float hole = smoothstep(.0, .5, max(max(a.r, max(mapA(q + vec2(4, 0)).r, mapA(q - vec2(4, 0)).r)), max(mapA(q + vec2(0, 4)).r, mapA(q - vec2(0, 4)).r)));
    if (hole > 0.) c = mix(c, texture(plate, vec2((q.x - 560.) / 704., q.y / 848.)).rgb, hole);
    c *= 1. + fl * (tongue * .3 + wake * .25 + surge * .16);
    c = mix(c, vec3(.30, .84, 1.), fl * surge * .3 * smoothstep(.75, .2, c.r));
    c *= dim;
    c += vec3(.20, .42, .52) * far.b * moon * smoothstep(.28, .7, c.r);

    lamp = lit[id] * (.89 + .11 * sin(t * 1.25 + float(id)));
    if (lamp > .001) {
      float core = a.b, halo = mapB(q).r;
      vec3 leaf = mix(clamp(texture(paint, q / vec2(1264., 848.)).rgb * 1.75, 0., 1.), vec3(.80, .97, 1.), .22);
      c = mix(c, vec3(.235, .80, 1.), halo * lamp * (1. - core));
      c = mix(c, leaf, core * lamp);
    }

    vec2 f = fox(P); f = clamp(f, vec2(.5), vec2(1263.5, 847.5));
    float body = mapA(f).r * (1. - gone);
    if (body > 0.) {
      vec3 k = texture(paint, f / vec2(1264., 848.)).rgb;
      vec2 e = f - vec2(938.5, 308.);
      float eye = smoothstep(.45, .7, min(k.r, k.g)) * smoothstep(24., 18., length(e));
      k = mix(k * dim, k, eye);
      k += vec3(.10, .55, .75) * exp(-dot(e, e) / 260.) * wake * .55 * (1. - blink);
      // Light from the leaves and flames on the fur.
      k += k * vec3(.25, .75, 1.) * surge * .5 * smoothstep(760., 300., f.y);
      c = mix(c, k, body);
    }
    o = vec4(c, 1.);
  }`;

  const make = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    return shader;
  };
  const load = (src) => { const img = new Image(); img.src = src; return img.decode().then(() => img); };

  const NAMES = ['t', 'head', 'ear1', 'ear2', 'blink', 'breath', 'tail', 'dim', 'wake', 'lean', 'surge', 'moon', 'gone', 'lit'];
  const at = {};
  let live = false, visible = true, frame = 0, last = 0, clock = 0;
  let closing = false, gone = 0, goneTo = 0, rest = false, restAt = 0;      // gone: he has left the painting
  let look = 0, speed = 0, lookTo = 0, wake = 0, lean = 0, surge = 0, moon = 0, wag = 0, dim = 1, chapter = Number(den.dataset.lit) || 0;
  const lamps = new Float32Array(7);
  let nextBlink = 2.4, blinkAt = -9, twice = false, nextFlick = 4, flickAt = -9, flickEar = 0;

  const wide = matchMedia('(min-width: 901px)');
  const size = () => {
    const box = art.getBoundingClientRect();
    const h = Math.round(Math.min(box.height * Math.min(devicePixelRatio || 1, 2), 1272));
    if (!h || canvas.height === h) return;
    canvas.height = h; canvas.width = Math.round(h * 1264 / 848);
  };
  // On a phone only a slice of the painting is on screen, so only that slice is drawn.
  const clip = () => {
    const a = art.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = canvas.width / a.width;
    const x0 = Math.max(0, Math.floor((s.left - a.left) * k)), x1 = Math.min(canvas.width, Math.ceil((s.right - a.left) * k));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.enable(gl.SCISSOR_TEST); gl.scissor(x0, 0, Math.max(1, x1 - x0), canvas.height);
  };
  // What he does for each chapter. Every act is a function of the time since it began, in seconds.
  const bump = (t, a, b, c, d) => t <= a || t >= d ? 0 : t < b ? (1 - Math.cos(Math.PI * (t - a) / (b - a))) / 2 : t > c ? (1 + Math.cos(Math.PI * (t - c) / (d - c))) / 2 : 1;
  const ACTS = {
    greet: [2.6, (t) => ({ head: .26 * bump(t, 0, .4, 1.5, 2.5) - .1 * bump(t, .6, .85, 1.05, 1.35), shut: bump(t, .55, .8, 1.1, 1.4), lean: 14 * bump(t, 0, .5, 1.5, 2.5), surge: .4 * bump(t, .1, .5, 1.3, 2.4) })],
    read: [3, (t) => ({ head: -.40 * bump(t, 0, .55, 2, 2.9) + .06 * Math.sin(t * 4.2) * bump(t, .5, .8, 1.7, 2.1), lean: 16 * bump(t, 0, .6, 2, 2.9) })],
    guard: [3, (t) => ({ head: .10 * bump(t, 0, .35, 2.1, 2.9), lean: 20 * bump(t, .05, .4, 2.1, 2.9), surge: 1.25 * bump(t, .05, .4, 1.8, 2.9), moon: bump(t, .1, .5, 1.9, 2.9), eye: 1.6 * bump(t, .1, .35, 2, 2.9) })],
    howl: [3.2, (t) => ({ head: -.14 * bump(t, 0, .22, .24, .5) + (.46 + .012 * Math.sin(t * 24)) * bump(t, .25, .75, 2.1, 3.1), shut: bump(t, .45, .7, 2.1, 2.5), lean: -12 * bump(t, .2, .8, 2.1, 3), surge: 1.0 * bump(t, .5, .9, 2, 3.1), moon: .8 * bump(t, .6, 1, 2.1, 3.1) })],
    prove: [3, (t) => ({ head: .34 * bump(t, 0, .3, .55, 1.0) - .30 * bump(t, .75, 1.15, 2, 2.9), wave: t / 1.5, eye: 1.6 * bump(t, .1, .35, 1.8, 2.8), moon: .9 * bump(t, .2, .6, 1.5, 2.6), lean: 18 * bump(t, .7, 1.15, 2, 2.9), surge: .6 * bump(t, .1, .5, 1.2, 2.4) })],
    wag: [3.2, (t) => ({ head: .22 * bump(t, 0, .4, 2.1, 3.1) + .07 * Math.sin(t * 7) * bump(t, .2, .5, 2, 2.8), wag: 1.3 * bump(t, 0, .25, 2.3, 3.2), shut: bump(t, .9, 1.1, 1.6, 1.85), perk: -.5 * bump(t, .2, .5, 1.8, 2.4) })],
    listen: [2.8, (t) => ({ head: .22 * bump(t, 0, .3, .8, 1.15) - .20 * bump(t, .95, 1.3, 1.8, 2.6), perk: 1.4 * bump(t, .05, .2, 2, 2.7), lean: 10 * bump(t, .9, 1.3, 1.8, 2.6) })],
    bow: [3.2, (t) => ({ head: -.45 * bump(t, 0, .7, 1.7, 2.7), shut: bump(t, .35, .65, 1.6, 2), lean: 24 * bump(t, 0, .7, 1.7, 2.7), surge: .7 * bump(t, 1.6, 2.2, 2.4, 3.2), wave: t / 1.6 })],
    hello: [2.4, (t) => ({ head: -.12 * bump(t, 0, .01, .1, .5) + .15 * bump(t, .2, .7, 1.5, 2.3), eye: 1.2 * bump(t, .3, .6, 1, 2), wave: t / 1.7, surge: .6 * bump(t, .2, .7, 1, 2.2) })],
    home: [1.8, (t) => ({ head: .16 * bump(t, 0, .4, .9, 1.7), surge: .6 * bump(t, 0, .4, .8, 1.7) })],
    pet: [2.8, (t) => ({ head: .13 * bump(t, 0, .35, 1.9, 2.7) + .035 * Math.sin(t * 5.5) * bump(t, .2, .5, 1.8, 2.5), shut: bump(t, .1, .35, 1.9, 2.3), wag: .8 * bump(t, .1, .4, 2, 2.8), perk: -.7 * bump(t, .1, .35, 1.9, 2.4) })],
    tap: [.8, (t) => ({ head: .045 * bump(t, 0, .12, .2, .5), eye: 1.1 * bump(t, 0, .1, .25, .8), perk: .8 * bump(t, 0, .1, .2, .6) })]
  };
  const ORDER = ['home', 'greet', 'read', 'guard', 'howl', 'prove', 'wag', 'listen'];
  const play = (name) => { act = ACTS[name]; actAt = clock; if (name !== 'pet') { flickAt = clock; flickEar = 2; } };
  let act = null, actAt = 0, held = null, heldUntil = 0;
  const hint = new Float32Array(7);

  const pulse = (since, length) => since < 0 || since > length ? 0 : Math.sin(Math.PI * since / length);

  const pose = (dt) => {
    const T = clock, ease = (rate) => 1 - Math.exp(-dt * rate);
    const now = wide.matches ? Number(den.dataset.lit) || 0 : 0;
    const end = wide.matches && den.hasAttribute('data-finale');
    // Scrolling into a chapter gets the same act as clicking it, unless one is already running.
    if (now !== chapter || end !== closing) {
      if ((now > chapter || (end && !closing)) && !act) (document.documentElement.classList.contains('world') && !end && now !== 3) || play(end ? 'bow' : ORDER[now]);
      chapter = now; closing = end;
    }
    let d = {};
    if (act) { const since = T - actAt; if (since > act[0]) act = null; else d = act[1](since); }
    // A spring, so the head arrives with a little weight.
    const aim = held && T < heldUntil ? held() * (act && act !== ACTS.tap ? .5 : 1) : lookTo * (act && act !== ACTS.tap ? .1 : 1), goal = -aim * .19 + (d.head || 0);
    for (let step = 0; step < 2; step++) { const h = dt / 2; speed += ((goal - look) * 95 - speed * 13) * h; look += speed * h; }
    lean += ((d.lean || 0) + aim * 3 - lean) * ease(7); surge += ((d.surge || 0) - surge) * ease(9);
    moon += ((d.moon || 0) - moon) * ease(8); wag += ((d.wag || 0) - wag) * ease(8);
    wake += ((d.eye || 0) - wake) * ease((d.eye || 0) > wake ? 16 : 3);
    dim += ((now && !end && !act ? .72 : 1) - dim) * ease(act ? 5 : 1.6);
    for (let i = 0; i < 7; i++) {
      const wave = d.wave === undefined ? 0 : pulse(d.wave - i * .1, .4);
      const to = Math.max(i < now ? 1 : 0, hint[i], wave * 1.35);
      lamps[i] += (to - lamps[i]) * ease(to > lamps[i] ? 11 : 2.6);
    }

    if (T > nextBlink) { blinkAt = T; twice = !twice && Math.random() < .25; nextBlink = T + (twice ? .32 : 3.2 + Math.random() * 4); }
    if (T > nextFlick) { flickAt = T; flickEar = Math.random() < .65 ? 0 : 1; nextFlick = T + 4.5 + Math.random() * 6; }
    const f = T - flickAt, flick = pulse(f, .22) - .45 * pulse(f - .2, .26) + .2 * pulse(f - .44, .3);
    const breath = .5 - .5 * Math.cos(T * 1.42), perk = (d.perk || 0) * .13;
    return {
      t: T, breath, lean, surge, moon,
      head: .012 * Math.sin(T * .41) + .008 * Math.sin(T * .93 + 1) + look,
      ear1: (flickEar !== 1 ? flick * .2 : 0) + .012 * Math.sin(T * .7) + perk,
      ear2: (flickEar !== 0 ? flick * .14 : 0) + .010 * Math.sin(T * .7 + 2) + perk * .8,
      blink: Math.min(1, Math.max(pulse(T - blinkAt, .24) * 1.25, d.shut || 0)),
      tail: .042 * Math.sin(T * .85) + .018 * Math.sin(T * 1.9 + .6) + wag * .13 * Math.sin(T * 9.5),
      dim, wake, gone
    };
  };
  const draw = (p) => {
    size(); clip();
    for (const n of NAMES) if (n !== 'lit') gl.uniform1f(at[n], p[n]);
    gl.uniform1fv(at.lit, lamps);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const tick = (ms) => {
    frame = requestAnimationFrame(tick);
    const gap = ms - last;
    // 60 frames a second at the start and the end, 30 beside the chapters and on a phone.
    if (gap < (wide.matches && (!chapter || closing || act || Math.abs(speed) > .02) ? 15 : 31)) return;
    last = ms;
    const dt = Math.min(gap / 1000, .1); clock += dt; gone += (goneTo - gone) * (1 - Math.exp(-dt * 14));
    if (rest && ms > restAt) { cancelAnimationFrame(frame); frame = 0; return; }
    draw(pose(dt));
  };
  const run = () => {
    const go = live && visible && !document.hidden && !calm.matches && !(rest && performance.now() > restAt);
    if (go && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    if (!go && frame) { cancelAnimationFrame(frame); frame = 0; }
    stage.classList.toggle('rigged', live && !calm.matches);
  };

  const start = async () => {
    const program = gl.createProgram();
    gl.attachShader(program, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(program, make(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of NAMES) at[n] = gl.getUniformLocation(program, n);
    const images = await Promise.all([painting.decode().then(() => painting), load('/assets/guardian/plate.webp'), load('/assets/guardian/rig.webp')]);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    images.forEach((img, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.uniform1i(gl.getUniformLocation(program, ['paint', 'plate', 'maps'][i]), i);
    });
    if (!canvas.isConnected) painting.after(canvas);
    draw(pose(0));
    live = true; run();
    dispatchEvent(new Event('guardian'));
  };

  canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); live = false; run(); });
  canvas.addEventListener('webglcontextrestored', () => start().catch(() => {}));
  document.addEventListener('visibilitychange', run);
  calm.addEventListener('change', run);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); }).observe(stage);
  // Points of the painting in page pixels, and how far up or down he has to look for a point on the page.
  const point = (x, y) => { const box = art.getBoundingClientRect(); return [box.left + box.width * x / 1264, box.top + box.height * y / 848]; };
  const toward = (x, y) => { const [ex, ey] = point(938, 308), k = art.getBoundingClientRect().height || 1; return Math.max(-1.25, Math.min(1.25, (y - ey) / (Math.abs(x - ex) * .75 + k * .22))); };
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', (event) => { lookTo = toward(event.clientX, event.clientY); }, { passive: true });
    document.documentElement.addEventListener('pointerleave', () => { lookTo = 0; });
  }
  window.guardian = {
    rest(on) { if (on !== rest) { rest = on; restAt = performance.now() + 1200; run(); } },
    fade(to) { goneTo = to; },
    play, point, order: ORDER,
    // Keep his eyes on something that moves: pass a function that returns its place on the page.
    watch(where, seconds) { held = () => toward(...where()); heldUntil = clock + seconds; },
    hint(index) { hint.fill(0); if (index >= 0) hint[index] = .8; },
    get muzzle() { const a = look, x = 856 - 1015, y = 352 - 325; return point(1015 + x * Math.cos(a) - y * Math.sin(a) - lean * .7, 325 + x * Math.sin(a) + y * Math.cos(a)); }
  };
  start().catch((error) => { console.warn('Guardian stays still:', error.message); });
})();
