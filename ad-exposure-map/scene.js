import * as THREE from "./assets/three.module.min.js";

const colors = {
  baseline: 0xddf98d,
  signal: 0xffc879,
  risk: 0xffb96e,
  contained: 0xff996f,
  protection: 0xff987a,
  verified: 0xa3efb5,
};
const neutral = 0x657655;
const visited = 0x9cab70;
const blockedColor = 0xf29f7b;
const ease = (t) => 1 - Math.pow(1 - t, 3);

export function createScene({ stage, mount, systems, paths, zones, labels, rdpLabel, protectionProfiles, reducedMotion, onSystemSelect, onUnavailable }) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-8, 8, 5, -5, 0.1, 80);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  mount.append(canvas);
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    stopMotion();
    onUnavailable();
  });

  scene.add(new THREE.HemisphereLight(0xf4ffdf, 0x465747, 1.95));
  const key = new THREE.DirectionalLight(0xf0ffd6, 1.8);
  key.position.set(-4, 10, 6);
  const rimLight = new THREE.DirectionalLight(0x95b7a6, 1.9);
  rimLight.position.set(8, 5, -8);
  scene.add(key, rimLight);

  const grid = new THREE.GridHelper(34, 50, 0x56674a, 0x4e6048);
  grid.position.y = -0.57;
  grid.material.transparent = true;
  grid.material.opacity = 0.52;
  scene.add(grid);

  function line(points, material) {
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), material);
  }

  function box(parent, size, position, color, outline = 0x76906c) {
    const geometry = new THREE.BoxGeometry(...size);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.65 }));
    mesh.position.set(...position);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry),
      new THREE.LineBasicMaterial({ color: outline, transparent: true, opacity: 0.45 })));
    parent.add(mesh);
    return mesh;
  }

  function disk(parent, top, bottom, height, y, color, segments = 6) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(top, bottom, height, segments),
      new THREE.MeshStandardMaterial({ color, roughness: 0.64 }),
    );
    mesh.position.y = y;
    parent.add(mesh);
    return mesh;
  }

  function ring(parent, radius, thickness, y, color, segments = 6) {
    const mesh = new THREE.Mesh(
      new THREE.RingGeometry(radius - thickness, radius, segments),
      new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, depthWrite: false }),
    );
    mesh.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
    mesh.position.y = y;
    parent.add(mesh);
    return mesh;
  }

  function laptop(parent) {
    box(parent, [1.85, 0.16, 1.2], [0, 0.39, 0.17], 0x405745);
    box(parent, [1.60, 0.026, 0.59], [0, 0.48, 0.14], 0x1c2b21);
    const lid = new THREE.Group();
    lid.position.set(0, 0.44, -0.38);
    lid.rotation.x = -0.17;
    parent.add(lid);
    box(lid, [1.86, 1.17, 0.14], [0, 0.58, 0], 0x405547);
    box(lid, [1.59, 0.92, 0.026], [0, 0.56, 0.077], 0x18281d);
    const indicator = new THREE.LineBasicMaterial({ color: 0xbfe294 });
    for (const [index, width] of [0.94, 0.52, 0.71].entries()) {
      const y = 0.78 - index * 0.17;
      lid.add(line([new THREE.Vector3(-0.55, y, 0.097), new THREE.Vector3(-0.55 + width, y, 0.097)], indicator));
    }
    box(parent, [0.48, 0.018, 0.24], [0, 0.485, 0.60], 0x476050);
  }

  function server(parent) {
    box(parent, [1.53, 2.01, 1.23], [0, 1.34, 0], 0x2e4237);
    for (let index = 0; index < 5; index++) {
      const y = 0.66 + 0.33 * index;
      box(parent, [1.34, 0.22, 0.13], [0, y, 0.63], 0x3f5548);
      box(parent, [0.13, 0.063, 0.023], [0.46, y, 0.71], index < 3 ? 0xa8c775 : 0x4c6553);
      box(parent, [0.65, 0.032, 0.019], [-0.24, y, 0.71], 0x657b63);
    }
    box(parent, [1.56, 0.05, 1.23], [0, 2.38, 0], 0x586d54);
  }

  let core;
  const layers = [];
  function directory(parent) {
    disk(parent, 0.86, 0.94, 0.24, 0.46, 0x3e5145);
    disk(parent, 0.59, 0.68, 1.74, 1.36, 0x30453b);
    for (const y of [0.75, 1.21, 1.67, 2.13]) {
      disk(parent, 0.81, 0.94, 0.16, y, 0x4a6455);
      layers.push(ring(parent, 0.88, 0.08, y + 0.085, 0xb6db9f));
    }
    core = new THREE.Mesh(new THREE.OctahedronGeometry(0.41), new THREE.MeshStandardMaterial({
      color: 0xabd6a7, emissive: 0xc2e78a, emissiveIntensity: 0.25, roughness: 0.38,
    }));
    core.position.y = 2.56;
    core.rotation.y = 0.35;
    parent.add(core);
  }

  function student(parent) {
    laptop(parent);
    box(parent, [2.05, 0.11, 1.5], [0, 0.32, 0], 0x427b6b, 0x95dfbd);
  }

  function files(parent) {
    for (let i = 0; i < 3; i++) {
      const y = 0.53 + i * 0.43;
      box(parent, [1.64, 0.37, 1.2], [0, y, 0], 0x50624a);
      box(parent, [0.74, 0.07, 0.04], [0.1, y, 0.62], 0x9aa96b);
    }
  }

  function collector(parent) {
    server(parent);
    for (const x of [-0.84, 0.84]) {
      box(parent, [0.22, 1.88, 0.75], [x, 1.28, -0.16], 0x354f53, 0x8cb9b3);
    }
  }

  function validation(parent) {
    box(parent, [1.62, 0.34, 1.13], [0, 0.51, 0], 0x3b604c);
    box(parent, [1.35, 0.72, 0.27], [0, 1.07, -0.18], 0x557c56);
    box(parent, [1.13, 0.50, 0.05], [0, 1.09, -0.02], 0x253b30, 0xb6d58b);
    parent.add(line([
      new THREE.Vector3(-0.33, 1.05, 0.009),
      new THREE.Vector3(-0.17, 0.96, 0.009),
      new THREE.Vector3(0.19, 1.24, 0.009),
    ], new THREE.LineBasicMaterial({ color: 0xcfffa5 })));
  }

  const modelBuilders = { laptop, student, server, files, collector, directory, validation };
  const modelHeights = { laptop: 2.15, student: 2.15, server: 2.9, files: 2.25, collector: 2.9, directory: 3.18, validation: 2.12 };
  const systemById = new Map(systems.map((system) => [system.id, system]));
  const models = systems.map((system) => {
    const group = new THREE.Group();
    group.position.set(...system.position);
    scene.add(group);
    const foundation = disk(group, 1.55, 1.72, 0.24, 0.07, 0x354a3d);
    disk(group, 1.36, 1.46, 0.13, 0.25, 0x475e49);
    const trim = ring(group, 1.52, 0.085, 0.2, neutral);
    const halo = ring(group, 1.77, 0.032, -0.04, neutral);
    const scan = ring(group, 1.72, 0.055, -0.035, neutral, 42);
    scan.visible = false;
    const shadow = ring(group, 1.84, 1.82, -0.21, 0x0d160f);
    shadow.material.opacity = 0.69;
    const marks = new THREE.LineBasicMaterial({ color: 0x859477, transparent: true, opacity: 0.58 });
    for (let tick = 0; tick < 12; tick++) {
      const angle = tick * Math.PI / 6;
      group.add(line([1.84, tick % 2 ? 1.94 : 2.05].map((radius) =>
        new THREE.Vector3(Math.cos(angle) * radius, -0.035, Math.sin(angle) * radius)), marks));
    }
    modelBuilders[system.model](group);
    const anchor = new THREE.Vector3(...system.position);
    anchor.y = modelHeights[system.model];
    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.4, anchor.y, 2.05),
      new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = anchor.y / 2;
    hit.userData.system = system.id;
    group.add(hit);
    return { id: system.id, group, foundation, trim, halo, scan, anchor, hit };
  });

  function makeTube(curve, radius, color, opacity = 1) {
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 38, radius, 6, false),
      new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 }));
    scene.add(mesh);
    return mesh;
  }

  const zonePlates = new Map(zones.filter((zone) => zone.bounds).map((zone) => {
    const [left, right, near, far] = zone.bounds;
    const plate = new THREE.Group();
    const tint = new THREE.Color(zone.color);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(right - left, far - near),
      new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.10, depthWrite: false }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set((left + right) / 2, -0.39, (near + far) / 2);
    const border = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(left, -0.37, near),
      new THREE.Vector3(right, -0.37, near),
      new THREE.Vector3(right, -0.37, far),
      new THREE.Vector3(left, -0.37, far),
    ]), new THREE.LineBasicMaterial({ color: tint, opacity: 0.55, transparent: true }));
    plate.add(floor, border);
    scene.add(plate);
    return [zone.id, plate];
  }));

  const trustCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.4, 0.10, 0.38),
    new THREE.Vector3(-0.48, 0.94, 0.45),
    new THREE.Vector3(0.32, 0.94, 0.45),
    new THREE.Vector3(1.22, 0.10, 0.38),
  ]);
  const trustArc = line(trustCurve.getSpacedPoints(30), new THREE.LineDashedMaterial({
    color: 0xcbcbfa, dashSize: 0.14, gapSize: 0.10,
  }));
  trustArc.computeLineDistances();
  scene.add(trustArc);
  const stopAt = 0.64;
  const links = new Map(paths.map(({ id, from, to }) => {
    const start = new THREE.Vector3(...systemById.get(from).position);
    const end = new THREE.Vector3(...systemById.get(to).position);
    start.y = end.y = 0.16;
    const direction = new THREE.Vector3().subVectors(end, start).normalize();
    const cross = new THREE.Vector3(-direction.z, 0, direction.x);
    start.addScaledVector(direction, 1.38);
    end.addScaledVector(direction, -1.38);
    const curve = new THREE.CatmullRomCurve3([
      start,
      start.clone().lerp(end, 0.35).addScaledVector(cross, 0.16),
      start.clone().lerp(end, 0.70).addScaledVector(cross, -0.13),
      end,
    ]);
    const stops = Array.from({ length: 12 }, (_, j) => curve.getPointAt(j / 11 * stopAt));
    const open = makeTube(curve, id === "rdp" ? 0.05 : 0.035, neutral);
    const glow = makeTube(curve, 0.09, neutral, 0.13);
    const closed = makeTube(new THREE.CatmullRomCurve3(stops), 0.055, blockedColor);
    const dashed = line(curve.getSpacedPoints(26).slice(17),
      new THREE.LineDashedMaterial({ color: 0x9a8169, dashSize: 0.14, gapSize: 0.12 }));
    dashed.computeLineDistances();
    scene.add(dashed);
    return [id, { curve, open, glow, closed, dashed }];
  }));
  const gate = new THREE.Group();
  const gatePoint = links.get("grant").curve.getPointAt(stopAt);
  gate.position.copy(gatePoint);
  gate.rotation.y = 0.81;
  scene.add(gate);
  box(gate, [0.13, 0.85, 0.14], [0, 0.20, -0.34], 0xa9664a, blockedColor);
  box(gate, [0.13, 0.85, 0.14], [0, 0.20, 0.34], 0xa9664a, blockedColor);
  const crossbar = box(gate, [0.11, 0.22, 0.86], [0, 0.56, 0], 0xec9970, 0xffd2ae);
  crossbar.rotation.x = 0.23;
  for (const z of [-0.23, 0, 0.23]) {
    const stripe = box(gate, [0.12, 0.10, 0.07], [0, 0.56 + z * 0.23, z], 0x5e3d35, 0x99654e);
    stripe.rotation.x = 0.6;
  }

  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = glowCanvas.height = 64;
  const context = glowCanvas.getContext("2d");
  const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255,255,255,0.82)");
  gradient.addColorStop(0.29, "rgba(255,255,255,0.38)");
  gradient.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 64, 64);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);
  const pulse = Array.from({ length: 3 }, (_, index) => {
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(index ? 0.055 : 0.084, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff9d7 }),
    );
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture, color: 0xffdf8c, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false,
    }));
    sprite.scale.setScalar(index ? 0.50 : 0.79);
    head.add(sprite);
    scene.add(head);
    head.visible = false;
    return { head, sprite };
  });
  const stopsPulse = ring(gate, 0.65, 0.055, 0.01, blockedColor, 26);
  stopsPulse.visible = false;

  const guard = new THREE.Group();
  const studentLocation = systemById.get("student").position;
  guard.position.set(studentLocation[0] + 2.30, 0, studentLocation[2] - 0.25);
  scene.add(guard);

  const outline = [
    [-0.57, 0.52], [0, 0.73], [0.57, 0.52], [0.51, -0.13],
    [0.34, -0.43], [0, -0.69], [-0.34, -0.43], [-0.51, -0.13],
  ];
  const shape = new THREE.Shape();
  shape.moveTo(...outline[0]);
  outline.slice(1).forEach((point) => shape.lineTo(...point));
  shape.closePath();
  const shield = new THREE.Group();
  shield.position.set(0, 1.18, 0.06);
  shield.rotation.y = 0.24;
  guard.add(shield);
  const panel = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({
    color: 0x642b23, side: THREE.DoubleSide, transparent: true, opacity: 0.86,
  }));
  shield.add(panel);
  const shieldFrame = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(
    outline.map(([x, y]) => new THREE.Vector3(x, y, 0.01)),
  ), new THREE.LineBasicMaterial({ color: 0xffa388 }));
  shield.add(shieldFrame);
  const crossMarker = new THREE.LineBasicMaterial({ color: 0xffd0b3 });
  const blockMark = new THREE.Group();
  blockMark.add(
    line([new THREE.Vector3(-0.18, -0.15, 0.023), new THREE.Vector3(0.18, 0.21, 0.023)], crossMarker),
    line([new THREE.Vector3(-0.18, 0.21, 0.023), new THREE.Vector3(0.18, -0.15, 0.023)], crossMarker),
  );
  shield.add(blockMark);
  const actionMark = line([
    new THREE.Vector3(-0.22, 0, 0.023),
    new THREE.Vector3(-0.06, -0.14, 0.023),
    new THREE.Vector3(0.23, 0.19, 0.023),
  ], new THREE.LineBasicMaterial({ color: 0xd7f8a3 }));
  shield.add(actionMark);

  const request = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.14, 0.99, 0.55),
    new THREE.Vector3(-0.70, 1.22, 0.65),
    new THREE.Vector3(-0.29, 1.21, 0.28),
    new THREE.Vector3(-0.03, 1.21, 0.10),
  ]);
  guard.add(line(request.getSpacedPoints(24), new THREE.LineBasicMaterial({
    color: 0xf6ca77, transparent: true, opacity: 0.66,
  })));
  const amsiGate = new THREE.Group();
  request.getPointAt(0.38, amsiGate.position);
  amsiGate.rotation.set(0, -0.25, Math.PI / 4);
  guard.add(amsiGate);
  const amsiMaterial = new THREE.MeshBasicMaterial({
    color: 0xceafff, side: THREE.DoubleSide, transparent: true, opacity: 0.82, depthWrite: false,
  });
  for (const z of [-0.095, 0.095]) {
    const frame = new THREE.Mesh(new THREE.RingGeometry(0.25, 0.28, 4), amsiMaterial);
    frame.position.z = z;
    amsiGate.add(frame);
  }

  const indicator = new THREE.Mesh(new THREE.SphereGeometry(0.10, 14, 10),
    new THREE.MeshBasicMaterial({ color: 0xfff2ac }));
  const indicatorGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture, transparent: true, color: 0xffbf6f, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  indicatorGlow.scale.setScalar(0.94);
  indicator.add(indicatorGlow);
  guard.add(indicator);

  const impact = new THREE.Mesh(new THREE.RingGeometry(0.86, 0.925, 36), new THREE.MeshBasicMaterial({
    color: 0xff8c6e, side: THREE.DoubleSide, transparent: true, depthWrite: false,
  }));
  impact.position.z = 0.10;
  shield.add(impact);
  const eventTravel = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, 1.30, 0.18),
    new THREE.Vector3(0.22, 1.81, 0.23),
    new THREE.Vector3(0.53, 2.13, 0.20),
    new THREE.Vector3(0.81, 2.50, 0.19),
  ]);
  guard.add(line(eventTravel.getSpacedPoints(24), new THREE.LineBasicMaterial({
    color: 0x8ed1ff, transparent: true, opacity: 0.74,
  })));
  const eventPulse = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture, color: 0x8ee1fc, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  eventPulse.scale.setScalar(0.83);
  guard.add(eventPulse);

  const badgeCanvas = document.createElement("canvas");
  badgeCanvas.width = 240;
  badgeCanvas.height = 84;
  const badgeInk = badgeCanvas.getContext("2d");
  const badgeTexture = new THREE.CanvasTexture(badgeCanvas);
  const badge = new THREE.Sprite(new THREE.SpriteMaterial({
    map: badgeTexture, transparent: true, depthTest: false,
  }));
  eventTravel.getPointAt(1, badge.position);
  badge.scale.set(1.46, 0.51, 1);
  guard.add(badge);

  const guardStyles = {
    "app-control": { panel: 0x642b23, flash: 0xb84733, rim: 0xffa388, telemetry: 0x8ee1fc, ink: "#8bd8f2" },
    defender: { panel: 0x24513a, flash: 0x47875a, rim: 0xb0e385, telemetry: 0xb5f082, ink: "#b6e891" },
    amsi: { panel: 0x4b3268, flash: 0x7951a3, rim: 0xd6b8ff, telemetry: 0xc6a3ff, ink: "#c4a8f8" },
  };
  let guardMode;
  let guardStyle = guardStyles["app-control"];

  function setGuardProfile(mode) {
    if (guardMode === mode) return;
    guardMode = mode;
    guardStyle = guardStyles[mode];
    shieldFrame.material.color.setHex(guardStyle.rim);
    impact.material.color.setHex(guardStyle.rim);
    eventPulse.material.color.setHex(guardStyle.telemetry);
    blockMark.visible = mode !== "defender";
    actionMark.visible = mode === "defender";
    amsiGate.visible = mode === "amsi";

    badgeInk.clearRect(0, 0, 240, 84);
    badgeInk.beginPath();
    badgeInk.roundRect(3, 3, 234, 78, 12);
    badgeInk.fillStyle = "#17232c";
    badgeInk.strokeStyle = guardStyle.ink;
    badgeInk.lineWidth = 3;
    badgeInk.fill();
    badgeInk.stroke();
    badgeInk.textAlign = "center";
    badgeInk.textBaseline = "middle";
    badgeInk.font = "600 35px system-ui";
    badgeInk.fillStyle = guardStyle.ink;
    badgeInk.fillText(protectionProfiles[mode].badge, 120, 43);
    badgeTexture.needsUpdate = true;
  }

  function drawProtection(elapsed) {
    const time = elapsed % 3700;
    const requestProgress = (time - 160) / 710;
    indicator.visible = requestProgress >= 0 && requestProgress <= 1;
    if (indicator.visible) request.getPointAt(requestProgress, indicator.position);
    if (amsiGate.visible) {
      const scanning = time >= 380 && time < 660;
      amsiGate.scale.setScalar(scanning ? 1.24 : 1);
      amsiMaterial.opacity = scanning ? 1 : 0.55;
    }
    const ripple = (time - 850) / 820;
    impact.visible = ripple >= 0 && ripple <= 1;
    if (impact.visible) {
      impact.scale.setScalar(0.74 + ripple * 1.2);
      impact.material.opacity = (1 - ripple) * 0.92;
    }
    panel.material.color.setHex(impact.visible ? guardStyle.flash : guardStyle.panel);
    const logProgress = (time - 1160) / 580;
    eventPulse.visible = logProgress >= 0 && logProgress <= 1;
    if (eventPulse.visible) eventTravel.getPointAt(logProgress, eventPulse.position);
    badge.material.opacity = time >= 1670 ? 1 : 0.44;
  }

  function resetProtection() {
    indicator.visible = false;
    impact.visible = false;
    eventPulse.visible = false;
    panel.material.color.setHex(guardStyle.panel);
    amsiGate.scale.setScalar(1);
    amsiMaterial.opacity = 0.82;
    badge.material.opacity = 1;
  }
  const basePose = { zoom: 0.93, azimuth: 0.04, elevation: 0.66, x: -0.25, y: 0, z: -0.55 };
  let pose = { ...basePose };
  let detail;
  let active = 0;
  let revealed = new Set();
  let entering = [];
  let color = colors.baseline;
  let visible = false;
  let drag;
  let dragMode = "pan";
  let frame = 0;
  let frameWidth = 0;
  let frameHeight = 0;
  let moveCamera = false;
  let cameraRevision = 0;
  const screenPoint = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const panDelta = new THREE.Vector3();
  const hitTargets = models.map((model) => model.hit);

  function stagePose() {
    const known = systems.filter(({ id }) => revealed.has(id));
    if (!known.length) return { ...basePose };
    const xs = known.map(({ position }) => position[0]);
    const zs = known.map(({ position }) => position[2]);
    const x = (Math.min(...xs) + Math.max(...xs)) / 2;
    const z = (Math.min(...zs) + Math.max(...zs)) / 2;
    const focus = systems[active].position;
    return {
      zoom: [1.52, 1.42, 1.19, 1.02][known.length - 1] ?? 0.98,
      azimuth: known.length < 3 ? 0.24 : 0.04,
      elevation: known.length < 3 ? 0.53 : 0.66,
      x: x * 0.92 + focus[0] * 0.08,
      y: 0,
      z: z * 0.92 + focus[2] * 0.08,
    };
  }
  function render() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!visible || !width || !height) return;
    if (width !== frameWidth || height !== frameHeight) {
      renderer.setSize(width, height, false);
      frameWidth = width;
      frameHeight = height;
    }
    const halfWidth = (width < 520 ? 9.78 : 9.28) / pose.zoom;
    const halfHeight = halfWidth * height / width;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    const eyeY = pose.y + (revealed.size > 4 ? 1.84 : 1.11);
    camera.position.set(
      pose.x + 17 * Math.cos(pose.elevation) * Math.sin(pose.azimuth),
      17 * Math.sin(pose.elevation) + eyeY,
      pose.z + 17 * Math.cos(pose.elevation) * Math.cos(pose.azimuth),
    );
    camera.lookAt(pose.x, eyeY, pose.z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.render(scene, camera);

    models.forEach(({ anchor }, index) => {
      const label = labels[index];
      if (label.hidden) return;
      screenPoint.copy(anchor).project(camera);
      label.toggleAttribute("data-offscreen", Math.abs(screenPoint.x) > 1.05 || Math.abs(screenPoint.y) > 1.05);
      const x = (screenPoint.x + 1) * width / 2 - label.offsetWidth / 2;
      const y = (1 - screenPoint.y) * height / 2 - label.offsetHeight;
      const safeX = THREE.MathUtils.clamp(x, 4, Math.max(4, width - label.offsetWidth - 4));
      const safeY = THREE.MathUtils.clamp(y, 10, height - label.offsetHeight - 8);
      label.style.transform = `translate(${Math.round(safeX)}px, ${Math.round(safeY)}px)`;
    });
    if (!rdpLabel.hidden) {
      links.get("rdp").curve.getPointAt(0.5, screenPoint).project(camera);
      rdpLabel.style.setProperty("--projected-x", `${(screenPoint.x + 1) * 50}%`);
      rdpLabel.style.setProperty("--projected-y", `${(1 - screenPoint.y) * 50}%`);
    }
  }

  function setStage(step, view) {
    const previousSystem = detail?.system;
    const previousTone = detail?.tone;
    entering = models.filter(({ id }) => view.known.has(id) && !revealed.has(id));
    revealed = view.known;
    detail = { ...step, ...view };
    active = systems.findIndex(({ id }) => id === step.system);
    color = colors[step.tone];
    gate.visible = view.blocked;
    guard.visible = Boolean(view.protection);
    if (guard.visible) {
      setGuardProfile(view.protection);
      resetProtection();
    }
    trustArc.visible = view.trustKnown;
    zonePlates.forEach((plate, id) => {
      plate.visible = systems.some((system) => system.zone === id && view.known.has(system.id));
    });
    gate.scale.setScalar(1);
    models.forEach(({ id, group, foundation, trim, halo }, index) => {
      const current = index === active;
      group.visible = view.known.has(id);
      foundation.material.color.setHex(current ? 0x526746 : id === "operator" ? 0x395c5a : 0x354a3d);
      trim.material.color.setHex(current ? color : neutral);
      halo.material.color.setHex(current ? color : neutral);
      halo.material.opacity = current ? 0.86 : 0.34;
    });
    links.forEach(({ open, glow, closed, dashed }, id) => {
      const known = view.routes.has(id);
      const stopped = known && view.blocked && id === "grant";
      const current = id === view.path;
      const pathColor = id === "rdp" ? 0x9dddc4 : current ? color : visited;
      open.visible = known && !stopped;
      glow.visible = known && !stopped && current;
      open.material.color.setHex(pathColor);
      glow.material.color.setHex(pathColor);
      closed.visible = stopped;
      dashed.visible = stopped;
    });
    const onDirectory = step.system === "directory";
    core.material.emissive.setHex(onDirectory ? color : colors.baseline);
    core.material.emissiveIntensity = onDirectory ? 0.35 : 0.14;
    layers.forEach((layer) => {
      layer.material.color.setHex(onDirectory ? color : neutral);
      layer.material.opacity = onDirectory ? 0.83 : 0.45;
    });
    moveCamera ||= previousSystem !== step.system || previousTone !== step.tone || entering.length > 0;
    if (!visible || reducedMotion.matches) {
      pose = stagePose();
      moveCamera = false;
    }
    render();
  }
  function stopMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
    models.forEach(({ group, scan }) => {
      scan.visible = false;
      group.position.y = 0;
      group.scale.setScalar(1);
    });
    pulse.forEach(({ head }) => { head.visible = false; });
    stopsPulse.visible = false;
    resetProtection();
    gate.scale.setScalar(1);
    render();
  }

  function replay({ loop = false } = {}) {
    if (!visible || !detail || reducedMotion.matches) return;
    stopMotion();
    const start = performance.now();
    const from = { ...pose };
    const to = stagePose();
    const selectedModel = models[active];
    const selectedLink = links.get(detail.path);
    const isStopped = detail.blocked && detail.path === "grant";
    const scanPeriod = detail.tone === "risk" ? 1400 : 1730;
    const followCamera = moveCamera && !drag;
    const revision = cameraRevision;
    const pathEnd = isStopped ? stopAt - 0.025 : 1;
    selectedModel.scan.material.color.setHex(color);
    pulse.forEach(({ head, sprite }) => {
      head.material.color.setHex(0xfff9dc);
      sprite.material.color.setHex(color);
    });

    function draw(time) {
      const elapsed = Math.max(0, time - start);
      if (!loop && elapsed >= 4200) {
        stopMotion();
        return;
      }
      if (followCamera && moveCamera && revision === cameraRevision) {
        const t = ease(Math.min(elapsed / 1000, 1));
        for (const key of Object.keys(pose)) pose[key] = THREE.MathUtils.lerp(from[key], to[key], t);
        if (t === 1) moveCamera = false;
      }

      entering.forEach(({ group }) => {
        const progress = ease(Math.min(elapsed / 720, 1));
        group.position.y = -0.42 * (1 - progress);
        group.scale.setScalar(0.75 + 0.25 * progress);
      });
      if (guard.visible) drawProtection(elapsed);
      const scanProgress = (elapsed % scanPeriod) / scanPeriod;
      selectedModel.scan.visible = true;
      selectedModel.scan.position.y = detail.tone === "risk" ? 0.23 + scanProgress * 2.22 : -0.032;
      selectedModel.scan.scale.setScalar(detail.tone === "risk" ? 0.73 : 0.83 + scanProgress * 0.42);
      selectedModel.scan.material.opacity = (1 - scanProgress) * 0.88;
      if (detail.system === "directory") {
        core.rotation.y = 0.35 + elapsed * 0.0014;
        layers.forEach((layer, i) => {
          layer.material.opacity = 0.53 + Math.sin(elapsed / 206 - i * 0.9) * 0.25;
        });
      }
      if (selectedLink) {
        pulse.forEach(({ head }, i) => {
          const transit = ((elapsed + 1670 - i * 122) % 1670) / 1220;
          head.visible = transit <= 1 && elapsed > 180 + i * 90;
          if (head.visible) selectedLink.curve.getPointAt(transit * pathEnd, head.position);
        });
      }
      if (isStopped) {
        const impact = ((elapsed + 1670) % 1670 - 1180) / 430;
        stopsPulse.visible = elapsed > 800 && impact >= 0 && impact <= 1;
        stopsPulse.material.opacity = Math.max(0, (1 - impact) * 0.8);
        stopsPulse.scale.setScalar(0.35 + Math.max(0, impact) * 1.7);
      }
      render();
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
  }

  function setVisible(value) {
    visible = value;
    if (!visible) {
      stopMotion();
      labels.forEach((label) => { label.style.transform = ""; });
    }
    render();
  }

  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  canvas.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || ![0, 1, 2].includes(event.button) || drag) return;
    if (event.button !== 0) event.preventDefault();
    cameraRevision++;
    moveCamera = false;
    drag = {
      id: event.pointerId,
      button: event.button,
      startX: event.clientX,
      startY: event.clientY,
      pose: { ...pose },
      mode: event.shiftKey || event.button !== 0 ? "pan" : dragMode,
      unitsPerPixel: (camera.right - camera.left) / stage.clientWidth,
      right: new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0),
      up: new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1),
    };
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (Math.hypot(dx, dy) < 4 && !drag.moved) return;
    drag.moved = true;
    if (drag.mode === "pan") {
      panDelta.copy(drag.right).multiplyScalar(-dx * drag.unitsPerPixel);
      panDelta.addScaledVector(drag.up, dy * drag.unitsPerPixel);
      pose.x = drag.pose.x + panDelta.x;
      pose.y = drag.pose.y + panDelta.y;
      pose.z = drag.pose.z + panDelta.z;
    } else {
      pose.azimuth = drag.pose.azimuth - dx * 0.007;
      pose.elevation = THREE.MathUtils.clamp(drag.pose.elevation + dy * 0.004, 0.12, 1.32);
    }
    render();
  });

  canvas.addEventListener("pointerup", (event) => {
    if (!drag || event.pointerId !== drag.id || drag.moved || drag.button !== 0) return;
    const bounds = canvas.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, -(event.clientY - bounds.top) / bounds.height * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const [hit] = ray.intersectObjects(hitTargets.filter((target) => revealed.has(target.userData.system)), false);
    if (hit) onSystemSelect(hit.object.userData.system);
  });
  canvas.addEventListener("lostpointercapture", () => {
    drag = null;
    canvas.style.cursor = "grab";
  });
  canvas.style.cursor = "grab";
  new ResizeObserver(render).observe(stage);
  document.fonts.ready.then(render);

  return {
    setStage, setVisible, stopMotion, replay,
    setDragMode(mode) {
      dragMode = mode;
    },
    adjustZoom(amount) {
      cameraRevision++;
      moveCamera = false;
      pose.zoom = THREE.MathUtils.clamp(pose.zoom + amount, 0.78, stage.clientWidth < 520 ? 1.58 : 1.72);
      render();
    },
    reset() {
      cameraRevision++;
      moveCamera = false;
      pose = stagePose();
      render();
    },
  };
}
