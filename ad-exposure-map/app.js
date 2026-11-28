import { systems, paths, stages, zones } from "./case-data.js?v=4.1";

const byId = (id) => document.getElementById(id);
const map = byId("map-stage");
const tools3D = map.querySelector(".view-tools");
const flat = map.querySelector(".flat-track");
const timeline = byId("timeline");
const sequence = timeline.closest(".sequence");
const workspace = byId("investigation");
const tour = byId("tour");
const mode3D = byId("mode-3d");
const mode2D = byId("mode-2d");
const checkNav = byId("check-nav");
const copy = byId("copy-query");
const replay = byId("replay-motion");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const tabs = [byId("tab-case"), byId("tab-logs")];
const checkDuration = 14500;
const systemById = new Map(systems.map((system) => [system.id, system]));

const rdpLabel = document.createElement("span");
rdpLabel.className = "rdp-label";
rdpLabel.textContent = "RDP";
rdpLabel.hidden = true;
map.append(rdpLabel);

let index = 0;
let checkIndex = 0;
let scene;
let explicitView = false;
let dragMode = "pan";
let motionTimer = 0;
let copyTimer = 0;
let playbackTimer = 0;
let playState = "idle";
let checkStarted = 0;
let checkElapsed = 0;

function makeButton(parent, className, name) {
  const button = document.createElement("button");
  button.type = "button";
  if (className) button.className = className;
  if (name) button.textContent = name;
  parent.append(button);
  return button;
}

const labels = systems.map((system) => {
  const label = makeButton(map.querySelector(".nodes"), "map-node");
  label.setAttribute("aria-label", system.label);
  label.title = `${system.label}: ${system.role}`;
  label.dataset.system = system.id;
  label.dataset.zone = system.zone;
  const mark = document.createElement("span");
  mark.className = "node-mark";
  mark.textContent = system.code;
  const words = document.createElement("span");
  const title = document.createElement("b");
  const short = document.createElement("span");
  short.className = "compact-name";
  const role = document.createElement("small");
  title.className = "full-name";
  title.textContent = system.label;
  short.textContent = system.short;
  role.textContent = system.role;
  words.append(title, short, role);
  label.append(mark, words);
  label.addEventListener("click", () => selectSystem(system.id));
  return label;
});

const zoneLegend = byId("zone-legend");
const zoneItems = zones.map((zone) => {
  const chip = document.createElement("span");
  chip.className = "zone-chip";
  chip.style.setProperty("--zone-color", zone.color);
  chip.textContent = zone.domain ? `${zone.label} · ${zone.domain}` : zone.label;
  zoneLegend.append(chip);
  const floor = document.createElement("i");
  floor.dataset.zone = zone.id;
  floor.style.setProperty("--zone-color", zone.color);
  map.querySelector(".flat-zones").append(floor);
  return { chip, floor, zone };
});
const trustChip = document.createElement("span");
trustChip.className = "trust-chip";
trustChip.textContent = "Trust recorded";
zoneLegend.append(trustChip);

const flatEdges = paths.map((path) => {
  const edge = document.createElement("div");
  edge.dataset.edge = path.id;
  edge.append(document.createElement("i"));
  flat.append(edge);
  return edge;
});

function flatLayout() {
  const width = map.clientWidth;
  const height = map.clientHeight;
  labels.forEach((label, i) => {
    const [x, y] = systems[i].flat;
    label.style.setProperty("--flat-x", `${x}%`);
    label.style.setProperty("--flat-y", `${y}%`);
  });
  flatEdges.forEach((edge, i) => {
    const route = paths[i];
    const [fromX, fromY] = systemById.get(route.from).flat;
    const [toX, toY] = systemById.get(route.to).flat;
    const dx = (toX - fromX) * width / 100;
    const dy = (toY - fromY) * height / 100;
    edge.style.left = `${fromX}%`;
    edge.style.top = `${fromY}%`;
    edge.style.width = `${Math.hypot(dx, dy)}px`;
    edge.style.transform = `rotate(${Math.atan2(dy, dx)}rad)`;
  });
}
new ResizeObserver(flatLayout).observe(map);

const stageButtons = stages.map((stage, index) => {
  const item = document.createElement("li");
  const button = makeButton(item);
  const number = document.createElement("span");
  const label = document.createElement("b");
  number.textContent = String(index + 1).padStart(2, "0");
  label.textContent = stage.label;
  button.append(number, label);
  button.addEventListener("click", () => jumpTo(index));
  timeline.append(item);
  return button;
});

function setTab(tab) {
  tabs.forEach((button) => {
    const selected = button === tab;
    button.setAttribute("aria-selected", String(selected));
    button.tabIndex = selected ? 0 : -1;
    byId(button.getAttribute("aria-controls")).hidden = !selected;
  });
}

tabs.forEach((tab) => {
  tab.addEventListener("click", () => setTab(tab));
  tab.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const destination = event.key === "Home" ? tabs[0] : event.key === "End" ? tabs[1] : tabs.find((item) => item !== tab);
    setTab(destination);
    destination.focus();
  });
});

function getDiscovery(stageIndex, commandIndex) {
  const known = new Set();
  const routes = new Set();
  let trustKnown = false;
  for (const [i, step] of stages.entries()) {
    if (i > stageIndex) break;
    known.add(step.system);
    if (step.path) routes.add(step.path);
    const checks = i === stageIndex ? step.checks.slice(0, commandIndex + 1) : step.checks;
    checks.forEach(({ reveals = [], revealPath, trust }) => {
      reveals.forEach((id) => known.add(id));
      if (revealPath) routes.add(revealPath);
      trustKnown ||= Boolean(trust);
    });
  }
  return { known, routes, trustKnown };
}

function currentView() {
  const step = stages[index];
  const check = step.checks[checkIndex];
  return {
    ...getDiscovery(index, checkIndex),
    path: check.revealPath || step.path,
    blocked: step.id === "contain" || step.id === "verify" || step.id === "handoff",
  };
}

function stopMotion() {
  clearTimeout(motionTimer);
  delete map.dataset.motion;
  scene?.stopMotion();
}

function replayMotion() {
  if (reducedMotion.matches || document.hidden) return;
  stopMotion();
  const loop = playState === "playing";
  if (map.dataset.view === "2d") void map.offsetWidth;
  map.dataset.motion = loop ? "loop" : "playing";
  scene?.replay({ loop });
  if (!loop) motionTimer = setTimeout(() => { delete map.dataset.motion; }, 4300);
}

function refreshPlayback() {
  workspace.dataset.playback = playState;
  tour.toggleAttribute("data-playing", playState === "playing");
  tour.querySelector("span").textContent = ({
    playing: "Pause", paused: "Resume", complete: "Replay full case", idle: "Play full case",
  })[playState];
  byId("play-status").textContent = playState === "complete" ? "Case complete" : `${index + 1} / ${stages.length}`;
  byId("play-time").hidden = playState === "idle" || playState === "complete";
}

function renderDiscovery(animate) {
  const step = stages[index];
  const check = step.checks[checkIndex];
  const view = currentView();
  const previous = checkIndex > 0 ? getDiscovery(index, checkIndex - 1).known
    : index > 0 ? getDiscovery(index - 1, stages[index - 1].checks.length - 1).known : new Set();
  const identified = [...view.known].filter((id) => !previous.has(id)).map((id) => systemById.get(id).label);
  map.dataset.state = step.tone;
  map.parentElement.dataset.state = step.tone;
  byId("map-phase").textContent = systemById.get(step.system).label;
  byId("map-action").textContent = check.revealPath
    ? paths.find(({ id }) => id === check.revealPath).label : step.action;
  const count = `${view.known.size} ${view.known.size === 1 ? "system" : "systems"} known`;
  byId("map-discovery").textContent = identified.length ? `${count} · New: ${identified.join(", ")}` : count;
  byId("blocked-legend").hidden = !view.blocked;
  trustChip.hidden = !view.trustKnown;
  const activeZones = new Set([...view.known].map((id) => systemById.get(id).zone));
  zoneItems.forEach(({ chip, floor, zone }) => {
    chip.hidden = !activeZones.has(zone.id);
    floor.hidden = chip.hidden || !zone.bounds;
  });
  const protection = step.id === "protection";
  map.dataset.protection = protection ? "active" : "";
  map.querySelector(".flat-protection").hidden = !protection;
  byId("protection-flow").hidden = !protection;
  rdpLabel.hidden = !view.routes.has("rdp");
  flatEdges.forEach((edge, i) => {
    const { id } = paths[i];
    edge.hidden = !view.routes.has(id);
    edge.classList.toggle("current", view.path === id);
    edge.classList.toggle("blocked", view.blocked && id === "grant");
  });
  labels.forEach((label, i) => {
    const { id } = systems[i];
    label.hidden = !view.known.has(id);
    label.setAttribute("aria-pressed", String(id === step.system));
  });
  scene?.setStage(step, view);
  if (animate) replayMotion();
}

function selectCheck(next, { animate = true } = {}) {
  const check = stages[index].checks[next];
  if (!check) return;
  checkIndex = next;
  [...checkNav.children].forEach((button, i) => button.setAttribute("aria-pressed", String(i === next)));
  byId("query-source").textContent = check.source;
  byId("query").textContent = check.command;
  byId("expected-output").textContent = check.output;
  byId("query-note").textContent = check.note;
  clearTimeout(copyTimer);
  copy.textContent = "Copy command";
  byId("copy-status").textContent = "";
  byId("logs-panel").scrollTop = 0;
  if (checkNav.contains(document.activeElement)) document.activeElement.scrollIntoView({ block: "nearest", inline: "nearest" });
  renderDiscovery(animate);
  if (playState === "playing" || playState === "paused") updatePlaybackProgress(checkElapsed);
}

function selectStage(next, { updateUrl = true, announce = true, animate = true } = {}) {
  const step = stages[next];
  if (!step) return;
  index = next;
  const system = systemById.get(step.system);
  byId("step-count").textContent = `${index + 1} / ${stages.length}`;
  byId("step-location").textContent = system.label;
  byId("step-title").textContent = step.title;
  byId("step-summary").textContent = step.summary;
  byId("step-evidence").textContent = step.evidence;
  byId("step-decision").textContent = step.decision;
  byId("step-control").textContent = step.control;

  checkNav.replaceChildren();
  step.checks.forEach((check, i) => {
    const button = makeButton(checkNav, "", `${i + 1} ${check.label}`);
    button.addEventListener("click", () => {
      pausePlayback();
      checkElapsed = 0;
      selectCheck(i);
    });
  });
  stageButtons.forEach((button, i) => {
    button.toggleAttribute("data-past", i < index);
    if (index === i) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  });
  byId("previous").disabled = index === 0;
  byId("next").textContent = index === stages.length - 1 ? "Back to start" : "Next stage";
  refreshPlayback();
  selectCheck(0, { animate });
  if (updateUrl) history.replaceState(null, "", `#stage-${step.id}`);
  if (announce) byId("announcement").textContent = `Stage ${index + 1} of ${stages.length}. ${system.label}. ${step.title}.`;
}

function selectSystem(id) {
  if (stages[index].system === id) {
    replayMotion();
    return;
  }
  const target = stages.findIndex((step) => step.system === id);
  if (target >= 0) {
    const hadFocus = labels.some((label) => label === document.activeElement);
    jumpTo(target);
    if (hadFocus) stageButtons[target].focus({ preventScroll: true });
  }
}

function openView(view) {
  const using3D = view === "3d";
  map.dataset.view = view;
  mode3D.setAttribute("aria-pressed", String(using3D));
  mode2D.setAttribute("aria-pressed", String(!using3D));
  tools3D.hidden = !using3D;
  updateViewHint();
  scene?.setVisible(using3D);
  if (playState !== "paused") replayMotion();
}

function updateViewHint() {
  byId("view-hint").textContent = map.dataset.view === "3d" ? `Drag to ${dragMode}` : "Select a system";
}

function setDragMode(mode) {
  dragMode = mode;
  byId("drag-pan").setAttribute("aria-pressed", String(mode === "pan"));
  byId("drag-rotate").setAttribute("aria-pressed", String(mode === "rotate"));
  scene?.setDragMode(mode);
  updateViewHint();
}

byId("drag-pan").addEventListener("click", () => setDragMode("pan"));
byId("drag-rotate").addEventListener("click", () => setDragMode("rotate"));

mode3D.addEventListener("click", () => {
  explicitView = true;
  openView("3d");
});
mode2D.addEventListener("click", () => {
  explicitView = true;
  openView("2d");
});
byId("zoom-out").addEventListener("click", () => scene?.adjustZoom(-0.1));
byId("zoom-in").addEventListener("click", () => scene?.adjustZoom(0.1));
byId("reset-view").addEventListener("click", () => scene?.reset());
replay.addEventListener("click", replayMotion);

byId("previous").addEventListener("click", () => {
  if (index === 1) byId("next").focus();
  jumpTo(index - 1);
});
byId("next").addEventListener("click", () => jumpTo((index + 1) % stages.length));

timeline.addEventListener("keydown", (event) => {
  const focused = stageButtons.indexOf(event.target);
  if (focused === -1) return;
  let target;
  switch (event.key) {
    case "ArrowLeft": target = Math.max(0, focused - 1); break;
    case "ArrowRight": target = Math.min(stages.length - 1, focused + 1); break;
    case "Home": target = 0; break;
    case "End": target = stages.length - 1; break;
    default: return;
  }
  event.preventDefault();
  stageButtons[target].focus();
});

function resetPlayback() {
  clearTimeout(playbackTimer);
  playState = "idle";
  checkElapsed = 0;
  sequence.style.removeProperty("--stage-progress");
  refreshPlayback();
}

function jumpTo(next) {
  resetPlayback();
  selectStage(next);
}

function pausePlayback() {
  if (playState !== "playing") return;
  clearTimeout(playbackTimer);
  checkElapsed = Math.min(checkDuration, performance.now() - checkStarted);
  playState = "paused";
  stopMotion();
  refreshPlayback();
  updatePlaybackProgress(checkElapsed);
}

function updatePlaybackProgress(elapsed) {
  const checks = stages[index].checks.length;
  const remainingSeconds = Math.ceil(Math.max(0, checkDuration - elapsed) / 1000);
  const text = `Check ${checkIndex + 1}/${checks} · ${remainingSeconds}s`;
  const clock = byId("play-time");
  if (clock.textContent !== text) clock.textContent = text;
  sequence.style.setProperty("--stage-progress", `${(checkIndex + Math.min(1, elapsed / checkDuration)) / checks * 100}%`);
}

function tickPlayback() {
  if (playState !== "playing") return;
  const now = performance.now();
  let elapsed = Math.max(0, now - checkStarted);
  if (elapsed >= checkDuration) {
    const checks = stages[index].checks.length;
    if (checkIndex + 1 >= checks && index + 1 >= stages.length) {
      updatePlaybackProgress(checkDuration);
      playState = "complete";
      stopMotion();
      refreshPlayback();
      return;
    }
    checkStarted = now;
    checkElapsed = 0;
    elapsed = 0;
    if (checkIndex + 1 < checks) selectCheck(checkIndex + 1);
    else selectStage(index + 1);
  }
  updatePlaybackProgress(elapsed);
  playbackTimer = setTimeout(tickPlayback, 150);
}
tour.addEventListener("click", () => {
  if (playState === "playing") {
    pausePlayback();
    return;
  }
  if (playState !== "paused") {
    checkElapsed = 0;
    selectStage(0, { animate: false });
  }
  setTab(tabs[1]);
  playState = "playing";
  checkStarted = performance.now() - checkElapsed;
  refreshPlayback();
  replayMotion();
  tickPlayback();
});

byId("jump-map").addEventListener("click", () => byId("map-title").scrollIntoView({ block: "start" }));
byId("jump-logs").addEventListener("click", () => {
  setTab(tabs[1]);
  byId("step-title").scrollIntoView({ block: "start" });
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) stopMotion();
  else if (playState === "playing") replayMotion();
});

function updateMotionPreference() {
  replay.hidden = reducedMotion.matches;
  if (reducedMotion.matches) stopMotion();
}
reducedMotion.addEventListener("change", updateMotionPreference);
updateMotionPreference();

copy.addEventListener("click", async () => {
  const code = byId("query");
  const text = code.textContent;
  try {
    await navigator.clipboard.writeText(text);
    if (code.textContent !== text) return;
    copy.textContent = "Copied";
    byId("copy-status").textContent = "Command copied.";
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copy.textContent = "Copy command"; }, 1800);
  } catch {
    if (code.textContent !== text) return;
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    byId("copy-status").textContent = "Command selected. Use your copy shortcut.";
  }
});

function loadLink() {
  const target = stages.findIndex((stage) => location.hash === `#stage-${stage.id}`);
  if (target === -1) return false;
  selectStage(target, { updateUrl: false });
  return true;
}

window.addEventListener("hashchange", () => {
  resetPlayback();
  if (!loadLink() && !location.hash) selectStage(0, { updateUrl: false });
});
if (!loadLink()) selectStage(0, { updateUrl: false, announce: false, animate: false });

async function load3D() {
  function unavailable() {
    mode3D.disabled = true;
    mode3D.title = "WebGL unavailable";
    if (document.activeElement === mode3D || tools3D.contains(document.activeElement)) mode2D.focus();
    openView("2d");
  }
  try {
    const { createScene } = await import("./scene.js?v=4.1");
    scene = createScene({
      stage: map, mount: byId("scene"), systems, paths, zones, labels, rdpLabel, reducedMotion,
      onSystemSelect: selectSystem, onUnavailable: unavailable,
    });
    scene.setStage(stages[index], currentView());
    mode3D.disabled = false;
    if (!explicitView) openView("3d");
  } catch (error) {
    console.info("3D view unavailable.", error);
    unavailable();
  }
}

load3D();
