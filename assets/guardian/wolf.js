// The guardian on his feet: a cut-paper puppet with the head, jaw and fur of the original painting.
// Feet follow the ground and the legs are solved from them, so he does not slide. Faces left; dir -1 turns him.
window.Wolf = (() => {
  const head = new Image(), fur = new Image();
  head.src = '/assets/guardian/wolf-head.webp'; fur.src = '/assets/guardian/wolf-fur.webp';
  const ready = Promise.all([head.decode(), fur.decode()]);
  const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const wave = (x) => (1 - Math.cos(Math.PI * clamp(x))) / 2;
  const EDGE = 'rgba(176,196,240,.16)';
  let tiles = null;
  const patterns = (pen) => {
    if (tiles) return tiles;
    const cut = (i, shade) => {
      const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
      g.drawImage(fur, i * 256, 0, 256, 256, 0, 0, 256, 256);
      if (shade) { g.fillStyle = shade; g.fillRect(0, 0, 256, 256); }
      return pen.createPattern(c, 'repeat');
    };
    return tiles = { coat: cut(0), grey: cut(1), dark: cut(2), far: cut(2, 'rgba(8,9,18,.5)'), farCoat: cut(0, 'rgba(8,9,18,.52)') };
  };
  const shape = (pen, points, fill, edge = 'rgba(170,190,235,.20)') => {
    pen.beginPath();
    points.forEach(([x, y, cx, cy], i) => i ? (cx === undefined ? pen.lineTo(x, y) : pen.quadraticCurveTo(cx, cy, x, y)) : pen.moveTo(x, y));
    pen.closePath(); pen.fillStyle = fill; pen.fill();
    if (edge) { pen.strokeStyle = edge; pen.lineWidth = 1.1; pen.stroke(); }
  };
  // Knee or elbow between two points; side says which way it bends.
  const joint = (a, b, l1, l2, side) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], d = clamp(Math.hypot(dx, dy), 12, l1 + l2 - .5), k = Math.atan2(dy, dx);
    const bend = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
    return [a[0] + Math.cos(k + side * bend) * l1, a[1] + Math.sin(k + side * bend) * l1];
  };
  // A whole limb as one silhouette: a line of joints with a width at each, rounded between them.
  const limb = (pen, joints, widths, fill, edge) => {
    const n = joints.length, L = [], R = [];
    for (let i = 0; i < n; i++) {
      const a = joints[Math.max(0, i - 1)], b = joints[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (b[1] - a[1]) / l * widths[i] / 2, ny = -(b[0] - a[0]) / l * widths[i] / 2;
      L.push([joints[i][0] + nx, joints[i][1] + ny]); R.unshift([joints[i][0] - nx, joints[i][1] - ny]);
    }
    const run = (side) => { for (let i = 1; i < side.length - 1; i++) pen.quadraticCurveTo(side[i][0], side[i][1], (side[i][0] + side[i + 1][0]) / 2, (side[i][1] + side[i + 1][1]) / 2); pen.lineTo(...side[side.length - 1]); };
    pen.beginPath(); pen.moveTo(...L[0]); run(L); pen.lineTo(...R[0]); run(R); pen.closePath();
    pen.fillStyle = fill; pen.fill();
    if (edge) { pen.strokeStyle = edge; pen.lineWidth = 1; pen.stroke(); }
  };
  const paw = (pen, at, tilt, size, fill) => {
    pen.save(); pen.translate(at[0], at[1]); pen.rotate(tilt);
    shape(pen, [[size * .45, -size * .75], [size * .5, 0], [-size * .95, 0], [-size * 1.05, -size * .34, -size * 1.2, -size * .05], [-size * .3, -size * .8, -size * .75, -size * .66]], fill, null); pen.restore();
  };

  // One foot: how far along the ground it is and how high, for a phase between 0 and 1.
  const step = (u, reach, lift, duty) => {
    u -= Math.floor(u);
    if (u < duty) { const t = u / duty; return [mix(-reach, reach, t), 0, 0]; }
    const t = (u - duty) / (1 - duty);
    return [reach * Math.cos(Math.PI * wave(t * .92 + .04 * t)), Math.sin(Math.PI * t) ** .8 * lift, Math.sin(Math.PI * t)];
  };

  // p: { x, y (ground), s, dir, phase, gait 0 stand .. 1 gallop, t, head, jaw, air, crouch, alpha, glow, tail }
  const draw = (pen, p) => {
    const T = patterns(pen), g = p.gait, w = p.phase * TAU, air = p.air || 0, crouch = p.crouch || 0, idle = 1 - g;
    const breathe = Math.sin(p.t * 2.6) * idle;
    pen.save();
    pen.translate(p.x, p.y); pen.scale(p.s * p.dir, p.s); pen.globalAlpha = p.alpha ?? 1;
    const bob = g * (-12 - 13 * Math.cos(w * 1 - .6)) + breathe * 1.4 + crouch * 46 - air * 6;
    const pitch = g * .085 * Math.sin(w + .5) - crouch * .16 + (p.pitch || 0);
    const flex = g * .5 * Math.sin(w - .35);           // spine: gathered and stretched
    const back = -192 + bob, half = 108 + flex * 19;
    const at = (x, y) => [x * Math.cos(pitch) - y * Math.sin(pitch), back + x * Math.sin(pitch) + y * Math.cos(pitch)];
    const S = at(-half, 6), H = at(half, 0);

    const front = (off, near) => {
      const run = step(p.phase + off, 98, 62, .30), stand = [near ? -4 : -26, 0, 0];
      let f = [mix(stand[0], run[0], g), mix(0, run[1], g), run[2] * g];
      if (air) f = [mix(f[0], near ? -92 : -112, air), mix(f[1], near ? 66 : 80, air), mix(f[2], .5, air)];
      const root = [S[0] + 12, S[1] + 34], foot = [root[0] + f[0], -f[1]];
      const wrist = [foot[0] + 8 + f[2] * 20, foot[1] - 30 + f[2] * 6], elbow = joint(root, wrist, 72, 82, 1);
      const mid = [mix(elbow[0], wrist[0], .5), mix(elbow[1], wrist[1], .5)];
      limb(pen, [[root[0] - 2, root[1] - 26], root, elbow, mid, wrist, [foot[0] + 3, foot[1] - 4]], near ? [40, 56, 31, 19, 15, 13] : [34, 46, 27, 18, 14, 12], near ? T.coat : T.farCoat, near ? EDGE : null);
      paw(pen, foot, -f[2] * .9, 16, near ? T.coat : T.farCoat);
    };
    const hind = (off, near) => {
      const run = step(p.phase + off, 108, 48, .28), stand = [near ? 14 : 36, 0, 0];
      let f = [mix(stand[0], run[0], g), mix(0, run[1], g), run[2] * g];
      if (air) f = [mix(f[0], near ? 108 : 86, air), mix(f[1], near ? 40 : 54, air), mix(f[2], -.6, air)];
      const root = [H[0] - 6, H[1] + 22], foot = [root[0] + f[0], -f[1]];
      const lean = clamp(f[0] / 130, -1, 1), hock = [foot[0] + 20 + lean * 14 + f[2] * 14, foot[1] - 48 + Math.abs(lean) * 5];
      const j1 = joint(root, hock, 84, 84, 1), j2 = joint(root, hock, 84, 84, -1), knee = j1[0] < j2[0] ? j1 : j2;
      const shin = [mix(knee[0], hock[0], .55), mix(knee[1], hock[1], .55)];
      limb(pen, [[root[0] + 6, root[1] - 40], [root[0] + 2, root[1] - 4], knee, shin, hock, [foot[0] + 4, foot[1] - 4]], near ? [54, 88, 46, 21, 17, 13] : [46, 74, 40, 20, 16, 12], near ? T.dark : T.far, near ? EDGE : null);
      paw(pen, foot, -f[2] * .9 + (f[0] > 60 ? .3 : 0) * g, 17, near ? T.dark : T.far);
    };

    // The tail lags behind him, thick like the one he sits on.
    const tail = () => {
      let [x, y] = at(half + 26, -16), a = mix(1.0, .10, g) - pitch * .5 - air * .16 + (p.tail || 0);
      const spine = [], n = 9, len = 27;
      for (let i = 0; i <= n; i++) {
        spine.push([x, y, a, i / n]);
        a += g * .17 * Math.sin(w - 1.1 - i * .62) + idle * (.05 * Math.sin(p.t * 1.7 - i * .5) - .11) - g * .015;
        x += Math.cos(a) * len; y += Math.sin(a) * len;
      }
      const wide = (k) => 11 + 37 * Math.sin(Math.PI * Math.min(1, k * .86 + .05)) * (1 - k * .12);
      const side = (q, d, more = 0) => { const h = wide(q[3]) + more; return [q[0] + Math.sin(q[2]) * h * d, q[1] - Math.cos(q[2]) * h * d]; };
      const end = spine[n], tip = [end[0] + Math.cos(end[2]) * 40, end[1] + Math.sin(end[2]) * 40];
      const edge = (d) => { const out = []; spine.forEach((q, i) => { out.push(side(q, d)); if (i > 2 && i < n && i % 2) { const z = side(q, d, 11); out.push([z[0] + Math.cos(q[2]) * 20, z[1] + Math.sin(q[2]) * 20]); } }); return out; };
      const top = edge(1), low = edge(-1).reverse();
      shape(pen, [...top, tip, ...low], T.dark, EDGE);
      const belly = spine.slice(3).map((q) => { const h = wide(q[3]) * -.12; return [q[0] + Math.sin(q[2]) * h, q[1] - Math.cos(q[2]) * h]; });
      shape(pen, [...belly, tip, ...low.slice(0, Math.ceil(low.length * .52))], T.coat, null);
    };
    // The silver crescents of the painting float behind his back.
    const moons = () => {
      for (let i = 0; i < 3; i++) {
        const c = at(-half * .30 + i * 52, -20 - flex * 8), r = 104 - i * 20, a = .72 + i * .16 + g * .06 * Math.sin(w - i * .7);
        pen.save(); pen.translate(c[0], c[1]); pen.rotate(a);
        const silver = pen.createLinearGradient(0, 0, 0, -r); silver.addColorStop(0, '#6d7688'); silver.addColorStop(.45, '#c3ccd6'); silver.addColorStop(1, '#f2f7f8');
        shape(pen, [[-13, 10], [18, -r, -26, -r * .62], [13, 10, 6, -r * .42]], silver, null); pen.restore();
      }
    };

    front(.62, false); hind(.13, false); tail(); moons();

    // torso: chest deep, waist narrow, a ragged back line
    const q = (x, y) => at(x, y), up = flex * 13;
    shape(pen, [q(-half - 46, -6), [...q(-half + 6, -42), ...q(-half - 34, -38)], q(-half + 30, -40), q(-half + 42, -50), q(-half + 52, -41), [...q(half * .2, -38 - up), ...q(-half * .3, -38 - up * .5)], q(half * .3, -47 - up), q(half * .42, -39 - up), [...q(half + 52, 4), ...q(half + 44, -46)], [...q(half + 20, 44), ...q(half + 50, 34)], [...q(half * .1, 26 - up), ...q(half * .62, 30 - up * .5)], [...q(-half + 24, 62), ...q(-half * .35, 46)], q(-half + 8, 56), q(-half - 6, 70), q(-half - 18, 52), [...q(-half - 46, -6), ...q(-half - 54, 26)]], T.coat, EDGE);
    shape(pen, [q(-half - 36, 20), q(-half - 8, 34), q(-half + 24, 26), q(-half + 46, 40), [...q(half * .1, 26 - up), ...q(-half * .3, 32)], [...q(-half + 24, 62), ...q(-half * .35, 46)], q(-half + 8, 56), q(-half - 6, 70), [...q(-half - 36, 20), ...q(-half - 40, 54)]], T.grey, null);

    hind(0, true);
    front(.50, true);

    // neck and head
    const nod = (p.head || 0) + g * (.05 * Math.sin(w + 1.2)) + breathe * .012;
    const lift = p.stretch || 0, N = [S[0] - mix(40, 70, g) - crouch * 14 + lift * 6, S[1] - mix(70, 34, g) + crouch * 44 - lift * 26];
    const tiltHead = nod + mix(0, .10, g) + pitch * .4;
    shape(pen, [q(-half + 52, -41), [N[0] + 26, N[1] - 34, ...q(-half + 4, -56)], [N[0] - 16, N[1] - 4], [N[0] - 8, N[1] + 34], [...q(-half - 40, 30), N[0] - 6, N[1] + 56], q(-half - 14, 40), q(-half + 6, 20), q(-half + 26, 36), q(-half + 44, 0)], T.coat, null);
    shape(pen, [[N[0] - 18, N[1] + 4], [N[0] - 12, N[1] + 36], [...q(-half - 42, 26), N[0] - 8, N[1] + 56], q(-half - 26, 34), q(-half - 16, 14), [N[0] + 12, N[1] + 24]], T.grey, null);
    pen.save(); pen.translate(N[0], N[1]); pen.rotate(tiltHead); pen.scale(.42, .42);
    const HX = 370, HY = 490;                          // where the head joins the neck, in the head picture
    if (p.jaw) { pen.save(); pen.translate(470 / 2 - HX, 1040 / 2 - HY); pen.rotate(-p.jaw * .55); pen.translate(-470 / 2, -1040 / 2); pen.drawImage(head, 600, 0, 600, 660, 0, 0, 600, 660); pen.restore();
      shape(pen, [[200 - HX, 560 - HY], [255 - HX, 520 - HY], [235 - HX, 540 - HY + p.jaw * 20]], '#120d1c', null);
      pen.fillStyle = '#e9f2f4'; for (const [x, y, l] of [[82, 566, 17], [104, 568, 10], [124, 566, 9]]) { pen.beginPath(); pen.moveTo(x - HX - 4, y - HY); pen.lineTo(x - HX + 5, y - HY); pen.lineTo(x - HX + 1, y - HY + l); pen.fill(); }
    } else pen.drawImage(head, 600, 0, 600, 660, -HX, -HY, 600, 660);
    pen.drawImage(head, 0, 0, 600, 660, -HX, -HY, 600, 660);
    if (p.glow) { const e = pen.createRadialGradient(216 - HX, 456 - HY, 2, 216 - HX, 456 - HY, 80); e.addColorStop(0, `rgba(90,205,255,${.8 * p.glow})`); e.addColorStop(1, 'rgba(60,170,255,0)'); pen.globalCompositeOperation = 'lighter'; pen.fillStyle = e; pen.fillRect(-HX + 120, -HY + 360, 200, 200); }
    pen.restore();
    pen.restore();
    // where his mouth is, in canvas pixels
    const mx = (70 - HX) * .42, my = (575 - HY) * .42, c = Math.cos(tiltHead), s = Math.sin(tiltHead);
    const lx = N[0] + mx * c - my * s, ly = N[1] + mx * s + my * c;
    return { mouth: [p.x + lx * p.s * p.dir, p.y + ly * p.s], body: [p.x, p.y + back * p.s] };
  };
  return { ready, draw };
})();
