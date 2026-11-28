import * as THREE from "./assets/three.module.min.js";

const teal = 0x96f1c6;
const faded = 0x46636a;

export function createScene({ stage, mount, systems, labels, onUnavailable }) {
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-8, 8, 4.5, -4.5, 0.1, 80);
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    onUnavailable();
  });
  mount.append(renderer.domElement);
  scene.add(new THREE.HemisphereLight(0xe5fff7, 0x203a41, 2.15));
  const key = new THREE.DirectionalLight(0xc6fef2, 1.55);
  key.position.set(-5, 11, 7);
  scene.add(key);

  const grid = new THREE.GridHelper(35, 50, 0x2a4b50, 0x2a4b50);
  grid.position.y = -0.68;
  grid.material.transparent = true;
  grid.material.opacity = 0.48;
  scene.add(grid);

  function line(points, material, loop = false) {
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    return loop ? new THREE.LineLoop(geometry, material) : new THREE.Line(geometry, material);
  }

  function box(group, size, position, color, stroke = 0x506f73) {
    const geometry = new THREE.BoxGeometry(...size);
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color, roughness: 0.72 }));
    mesh.position.set(...position);
    const rim = new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: stroke, transparent: true, opacity: 0.68 }));
    mesh.add(rim);
    group.add(mesh);
    return mesh;
  }

  function disk(group, radius, height, y, color, segments = 6) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, height, segments),
      new THREE.MeshStandardMaterial({ color, roughness: 0.8 }),
    );
    mesh.position.y = y;
    group.add(mesh);
    return mesh;
  }

  function ring(group, inner, outer, y, color, segments = 6) {
    const ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(inner, outer, segments),
      new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide }),
    );
    ringMesh.rotation.x = -Math.PI / 2;
    ringMesh.rotation.z = Math.PI / 2;
    ringMesh.position.y = y;
    group.add(ringMesh);
    return ringMesh;
  }

  function laptop(group) {
    box(group, [1.95, 0.16, 1.2], [0, 0.4, 0.21], 0x25474c, 0x5b8483);
    box(group, [1.64, 0.024, 0.58], [0, 0.49, 0.16], 0x142a30, 0x4f7879);
    const lid = new THREE.Group();
    lid.position.set(0, 0.46, -0.34);
    lid.rotation.x = -0.15;
    group.add(lid);
    box(lid, [1.92, 1.22, 0.14], [0, 0.59, 0], 0x2e5257, 0x7db0ad);
    box(lid, [1.64, 0.94, 0.023], [0, 0.59, 0.078], 0x0d2228, 0x41676b);
    const display = new THREE.LineBasicMaterial({ color: 0x75d9bc });
    [1.02, 0.62, 0.84].forEach((width, index) => {
      const y = 0.81 - index * 0.19;
      lid.add(line([new THREE.Vector3(-0.58, y, 0.096), new THREE.Vector3(-0.58 + width, y, 0.096)], display));
    });
  }

  function server(group) {
    box(group, [1.63, 2.08, 1.29], [0, 1.37, 0], 0x1d363c, 0x63888a);
    for (let index = 0; index < 5; index++) {
      const y = 0.66 + 0.35 * index;
      box(group, [1.43, 0.23, 0.135], [0, y, 0.65], 0x24484e, 0x55807f);
      box(group, [0.10, 0.06, 0.026], [0.49, y, 0.73], index < 3 ? 0x86e8c7 : 0x3d6667, 0x4a706e);
      box(group, [0.58, 0.028, 0.024], [-0.25, y, 0.73], 0x436969);
    }
  }

  function directory(group) {
    disk(group, 0.91, 0.24, 0.47, 0x28454a);
    disk(group, 0.64, 1.78, 1.39, 0x233e47);
    [0.74, 1.22, 1.70, 2.20].forEach((y) => {
      disk(group, 0.89, 0.16, y, 0x32525a);
      ring(group, 0.71, 0.87, y + 0.09, 0x689e9e);
    });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.45), new THREE.MeshStandardMaterial({
      color: 0x74c7bc,
      emissive: 0x24574f,
      roughness: 0.48,
    }));
    crystal.position.y = 2.6;
    crystal.rotation.y = 0.3;
    group.add(crystal);
  }

  const buildSystem = [laptop, server, directory];
  const models = systems.map((system, index) => {
    const group = new THREE.Group();
    group.position.set(...system.position);
    scene.add(group);
    const foundation = disk(group, 1.66, 0.25, 0.1, 0x233c43);
    disk(group, 1.44, 0.14, 0.275, 0x263f45);
    const rim = ring(group, 1.41, 1.64, 0.232, faded);
    const halo = ring(group, 1.78, 1.81, -0.08, teal);
    halo.visible = false;
    const fins = new THREE.LineBasicMaterial({ color: 0x66858a, transparent: true, opacity: 0.64 });
    for (let tick = 0; tick < 12; tick++) {
      const angle = tick * Math.PI / 6;
      group.add(line([1.82, tick % 2 === 0 ? 2.0 : 1.90].map((radius) =>
        new THREE.Vector3(Math.cos(angle) * radius, -0.075, Math.sin(angle) * radius)), fins));
    }
    const shadow = ring(group, 0.01, 1.81, -0.24, 0x081619);
    shadow.material.opacity = 0.66;
    buildSystem[index](group);
    const labelAnchor = new THREE.Vector3(...system.position);
    labelAnchor.y = system.anchor;
    return { foundation, rim, halo, labelAnchor };
  });

  const links = systems.slice(0, -1).map((system, index) => {
    const from = new THREE.Vector3(...system.position);
    const to = new THREE.Vector3(...systems[index + 1].position);
    from.x += 1.12;
    to.x -= 1.12;
    from.y = 0.12;
    to.y = 0.12;
    const bend = from.x + (to.x - from.x) * 0.53;
    const points = [from, new THREE.Vector3(bend, from.y, from.z), new THREE.Vector3(bend, to.y, to.z), to];
    const wire = new THREE.LineBasicMaterial({ color: faded });
    const glow = new THREE.LineBasicMaterial({ color: teal, transparent: true, opacity: 0.26 });
    scene.add(line(points, wire));
    scene.add(line(points.map((point) => point.clone().add(new THREE.Vector3(0.025, -0.07, 0.11))), glow));
    const markers = points.slice(1, -1).map((point) => {
      const marker = new THREE.Mesh(new THREE.OctahedronGeometry(0.105), new THREE.MeshBasicMaterial({ color: faded }));
      marker.position.copy(point);
      scene.add(marker);
      return marker;
    });
    return { wire, glow, markers };
  });

  let zoom = 1;
  let azimuth = 0.14;
  let elevation = 0.42;
  let visible = false;
  let drag;

  function render() {
    if (!visible || !stage.clientWidth || !stage.clientHeight) return;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    const halfWidth = (width < 450 ? 8.35 : 7.7) / zoom;
    const halfHeight = halfWidth * height / width;
    camera.left = -halfWidth;
    camera.right = halfWidth;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.position.set(
      19 * Math.cos(elevation) * Math.sin(azimuth),
      19 * Math.sin(elevation) + 1.1,
      19 * Math.cos(elevation) * Math.cos(azimuth),
    );
    camera.lookAt(0, 1.02, 0);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);

    models.forEach(({ labelAnchor }, index) => {
      const projected = labelAnchor.clone().project(camera);
      const label = labels[index];
      const desiredX = (projected.x + 1) * width / 2 - label.offsetWidth / 2;
      const x = THREE.MathUtils.clamp(desiredX, 3, Math.max(3, width - label.offsetWidth - 3));
      const y = THREE.MathUtils.clamp((1 - projected.y) * height / 2 - label.offsetHeight, 43, height - label.offsetHeight - 10);
      label.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
    });
  }

  function setStage(step) {
    const resultColor = step.state === "verified" ? 0x9ce9ff : teal;
    models.forEach(({ foundation, rim, halo }, index) => {
      const active = systems[index].id === step.system;
      foundation.material.color.setHex(active ? 0x2b5c55 : 0x233c43);
      rim.material.color.setHex(active ? resultColor : faded);
      halo.visible = active;
      halo.material.color.setHex(resultColor);
    });
    links.forEach(({ wire, glow, markers }, index) => {
      const active = index < step.edges;
      wire.color.setHex(active ? resultColor : faded);
      glow.visible = active;
      glow.color.setHex(resultColor);
      markers.forEach((marker) => marker.material.color.setHex(active ? resultColor : faded));
    });
    render();
  }

  const canvas = renderer.domElement;
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || drag) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, azimuth, elevation };
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    azimuth = THREE.MathUtils.clamp(drag.azimuth - (event.clientX - drag.x) * 0.004, -0.52, 0.52);
    elevation = THREE.MathUtils.clamp(drag.elevation + (event.clientY - drag.y) * 0.003, 0.22, 0.8);
    render();
  });
  canvas.addEventListener("lostpointercapture", () => {
    drag = null;
    canvas.style.cursor = "grab";
  });
  canvas.style.cursor = "grab";
  new ResizeObserver(render).observe(stage);
  document.fonts.ready.then(render);

  return {
    setStage,
    setVisible(value) {
      visible = value;
      if (!visible) labels.forEach((label) => { label.style.transform = ""; });
      render();
    },
    adjustZoom(delta) {
      zoom = THREE.MathUtils.clamp(zoom + delta, 0.83, stage.clientWidth < 450 ? 1.14 : 1.30);
      render();
    },
    reset() {
      zoom = 1;
      azimuth = 0.14;
      elevation = 0.42;
      render();
    },
  };
}
