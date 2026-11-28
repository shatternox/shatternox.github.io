import * as THREE from "./assets/three.module.min.js";

const colors = {
  baseline: 0xddf98d,
  signal: 0xffc879,
  risk: 0xffb96e,
  contained: 0xff996f,
  verified: 0xa3efb5,
};
const neutral = 0x657655;
const visited = 0x9cab70;
const blockedColor = 0xf29f7b;
const ease = (t) => 1 - Math.pow(1 - t, 3);

export function createScene({ stage, mount, systems, labels, reducedMotion, onSystemSelect, onUnavailable }) {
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

  const grid = new THREE.GridHelper(29, 43, 0x56674a, 0x4e6048);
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

  const modelBuilders = [laptop, server, directory];
  const models = systems.map((system, index) => {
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
    modelBuilders[index](group);
    const anchor = new THREE.Vector3(...system.position);
    anchor.y = system.anchor;
    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.4, system.anchor, 2.05),
      new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = system.anchor / 2;
    hit.userData.index = index;
    group.add(hit);
    return { foundation, trim, halo, scan, anchor, hit };
  });

  function makeTube(curve, radius, color, opacity = 1) {
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 38, radius, 6, false),
      new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1 }));
    scene.add(mesh);
    return mesh;
  }

  const stopAt = 0.64;
  const links = systems.slice(0, -1).map((item, i) => {
    const from = new THREE.Vector3(...item.position);
    const to = new THREE.Vector3(...systems[i + 1].position);
    from.x += 1.37;
    to.x -= 1.34;
    from.y = to.y = 0.18;
    const bend = (from.x + to.x) / 2;
    const curve = new THREE.CatmullRomCurve3([
      from,
      new THREE.Vector3(bend - 0.38, 0.26, from.z),
      new THREE.Vector3(bend + 0.38, 0.26, to.z),
      to,
    ]);
    const stops = Array.from({ length: 12 }, (_, j) => curve.getPointAt(j / 11 * stopAt));
    const open = makeTube(curve, 0.028, neutral);
    const glow = makeTube(curve, 0.09, neutral, 0.12);
    const closed = makeTube(new THREE.CatmullRomCurve3(stops), 0.045, blockedColor);
    const dashed = line(curve.getSpacedPoints(26).slice(17),
      new THREE.LineDashedMaterial({ color: 0x9a8169, dashSize: 0.14, gapSize: 0.12 }));
    dashed.computeLineDistances();
    scene.add(dashed);
    return { curve, open, glow, closed, dashed };
  });

  const gate = new THREE.Group();
  const gatePoint = links[1].curve.getPointAt(stopAt);
  gate.position.copy(gatePoint);
  gate.rotation.y = -0.45;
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

  const basePose = { zoom: 1, azimuth: 0.13, elevation: 0.43, x: 0 };
  let pose = { ...basePose };
  let detail;
  let active = 0;
  let color = colors.baseline;
  let visible = false;
  let drag;
  let frame = 0;
  let frameWidth = 0;
  let frameHeight = 0;
  let moveCamera = false;
  let cameraRevision = 0;
  const screenPoint = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hitTargets = models.map((model) => model.hit);

  function stagePose() {
    const narrow = stage.clientWidth < 520;
    const positions = [-0.46, 0.04, 0.48];
    return {
      zoom: narrow ? 1.02 : 1.075,
      azimuth: [0.25, 0.13, 0.02][active],
      elevation: detail?.tone === "risk" ? 0.54 : detail?.tone === "contained" ? 0.48 : 0.45,
      x: narrow ? positions[active] * 0.30 : positions[active],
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
    const halfWidth = (width < 520 ? 8.20 : 7.66) / pose.zoom;
    const halfHeight = halfWidth * height / width;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.position.set(
      pose.x + 17 * Math.cos(pose.elevation) * Math.sin(pose.azimuth),
      17 * Math.sin(pose.elevation) + 1.16,
      17 * Math.cos(pose.elevation) * Math.cos(pose.azimuth),
    );
    camera.lookAt(pose.x, 1.11, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.render(scene, camera);

    models.forEach(({ anchor }, index) => {
      screenPoint.copy(anchor).project(camera);
      const label = labels[index];
      const x = (screenPoint.x + 1) * width / 2 - label.offsetWidth / 2;
      const y = (1 - screenPoint.y) * height / 2 - label.offsetHeight;
      const safeX = THREE.MathUtils.clamp(x, 4, Math.max(4, width - label.offsetWidth - 4));
      const safeY = THREE.MathUtils.clamp(y, 70, height - label.offsetHeight - 8);
      label.style.transform = `translate(${Math.round(safeX)}px, ${Math.round(safeY)}px)`;
    });
  }

  function setStage(step, activeIndex) {
    const oldSystem = detail?.system;
    const oldTone = detail?.tone;
    detail = step;
    active = activeIndex;
    color = colors[step.tone];
    const blocked = step.tone === "contained" || step.tone === "verified";
    gate.visible = blocked;
    gate.scale.setScalar(1);
    models.forEach(({ foundation, trim, halo }, index) => {
      const current = index === active;
      foundation.material.color.setHex(current ? 0x526746 : 0x354a3d);
      trim.material.color.setHex(current ? color : neutral);
      halo.material.color.setHex(current ? color : neutral);
      halo.material.opacity = current ? 0.86 : 0.34;
    });
    links.forEach(({ open, glow, closed, dashed }, index) => {
      const stopped = blocked && index === 1;
      const current = index === step.path;
      open.visible = !stopped;
      glow.visible = !stopped && index < active;
      const pathColor = current ? color : index < active ? visited : neutral;
      open.material.color.setHex(pathColor);
      glow.material.color.setHex(pathColor);
      closed.visible = stopped;
      dashed.visible = stopped;
    });
    core.material.emissive.setHex(active === 2 ? color : colors.baseline);
    core.material.emissiveIntensity = active === 2 ? 0.35 : 0.14;
    layers.forEach((layer) => {
      layer.material.color.setHex(active === 2 ? color : neutral);
      layer.material.opacity = active === 2 ? 0.83 : 0.45;
    });
    moveCamera = oldSystem !== step.system || oldTone !== step.tone;
    if (!visible || reducedMotion.matches) pose = stagePose();
    render();
  }

  function stopMotion() {
    cancelAnimationFrame(frame);
    frame = 0;
    models.forEach(({ scan }) => { scan.visible = false; });
    pulse.forEach(({ head }) => { head.visible = false; });
    stopsPulse.visible = false;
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
    const selectedLink = links[detail.path];
    const isStopped = detail.tone === "contained";
    const scanPeriod = detail.tone === "risk" ? 1400 : 1730;
    const followCamera = moveCamera && !drag;
    const revision = cameraRevision;
    const pathEnd = isStopped ? stopAt - 0.025 : 1;
    moveCamera = false;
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
      if (followCamera && revision === cameraRevision && elapsed < 1150) {
        const t = ease(Math.min(elapsed / 1000, 1));
        for (const key of Object.keys(pose)) pose[key] = THREE.MathUtils.lerp(from[key], to[key], t);
      }

      const scanProgress = (elapsed % scanPeriod) / scanPeriod;
      selectedModel.scan.visible = true;
      selectedModel.scan.position.y = detail.tone === "risk" ? 0.23 + scanProgress * 2.22 : -0.032;
      selectedModel.scan.scale.setScalar(detail.tone === "risk" ? 0.73 : 0.83 + scanProgress * 0.42);
      selectedModel.scan.material.opacity = (1 - scanProgress) * 0.88;
      if (active === 2) {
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

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || drag) return;
    cameraRevision++;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, ...pose };
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const x = event.clientX - drag.x;
    const y = event.clientY - drag.y;
    if (Math.hypot(x, y) < 6 && !drag.moved) return;
    drag.moved = true;
    pose.azimuth = THREE.MathUtils.clamp(drag.azimuth - x * 0.004, -0.57, 0.57);
    pose.elevation = THREE.MathUtils.clamp(drag.elevation + y * 0.003, 0.21, 0.80);
    render();
  });
  canvas.addEventListener("pointerup", (event) => {
    if (!drag || drag.moved) return;
    const bounds = canvas.getBoundingClientRect();
    pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, -(event.clientY - bounds.top) / bounds.height * 2 + 1);
    ray.setFromCamera(pointer, camera);
    const [hit] = ray.intersectObjects(hitTargets, false);
    if (hit) onSystemSelect(hit.object.userData.index);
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
    adjustZoom(amount) {
      cameraRevision++;
      pose.zoom = THREE.MathUtils.clamp(pose.zoom + amount, 0.80, stage.clientWidth < 520 ? 1.13 : 1.26);
      render();
    },
    reset() {
      cameraRevision++;
      pose = { ...basePose };
      render();
    },
  };
}
