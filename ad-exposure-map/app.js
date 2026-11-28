import { systems, stages } from "./case-data.js?v=2";

const byId = (id) => document.getElementById(id);
const map = byId("map-stage");
const cameraTools = map.querySelector(".view-tools");
const track = [...map.querySelectorAll("[data-edge]")];
const timeline = byId("timeline");
const sequence = timeline.closest(".sequence");
const workspace = byId("investigation");
const tour = byId("tour");
const mode3D = byId("mode-3d");
const mode2D = byId("mode-2d");
const copyButton = byId("copy-query");
const replay = byId("replay-motion");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const tabs = [byId("tab-case"), byId("tab-logs")];
const stageDuration = 18000;

let index = 0;
let scene;
let explicitView = false;
let motionTimer = 0;
let copyTimer = 0;
let playFrame = 0;
let playState = "idle";
let stageStarted = 0;
let stageElapsed = 0;

const labels = systems.map((system) => {
  const label = document.createElement("button");
  label.type = "button";
  label.className = "map-node";
  label.setAttribute("aria-label", system.label);

  const mark = document.createElement("span");
  mark.className = "node-mark";
  mark.textContent = system.code;

  const words = document.createElement("span");
  const title = document.createElement("b");
  const role = document.createElement("small");
  title.textContent = system.label;
  role.textContent = system.role;
  words.append(title, role);
  label.append(mark, words);
  label.addEventListener("click", () => selectSystem(system));
  map.querySelector(".nodes").append(label);
  return label;
});

function selectSystem(system) {
  if (stages[index].system === system.id) {
    replayMotion();
  } else {
    jumpTo(stages.findIndex((stage) => stage.system === system.id));
  }
}

const stepButtons = stages.map((stage, chapter) => {
  const item = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  const number = document.createElement("span");
  const label = document.createElement("b");
  number.textContent = String(chapter + 1).padStart(2, "0");
  label.textContent = stage.label;
  button.append(number, label);
  button.addEventListener("click", () => jumpTo(chapter));
  item.append(button);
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
    const target = event.key === "Home" ? tabs[0] : event.key === "End" ? tabs[1] : tabs.find((item) => item !== tab);
    setTab(target);
    target.focus();
  });
});

function stopMotion() {
  clearTimeout(motionTimer);
  delete map.dataset.motion;
  scene?.stopMotion();
}

function replayMotion() {
  if (reducedMotion.matches || document.hidden) return;
  stopMotion();
  if (map.dataset.view === "2d") void map.offsetWidth;
  const loop = playState === "playing";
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
  const position = `${index + 1} / ${stages.length}`;
  byId("play-status").textContent = playState === "complete" ? "Case complete" : position;
}

function selectStage(next, { updateUrl = true, announce = true, animate = true } = {}) {
  const step = stages[next];
  if (!step) return;
  index = next;
  const systemIndex = systems.findIndex((item) => item.id === step.system);
  const system = systems[systemIndex];

  byId("step-count").textContent = `${index + 1} / ${stages.length}`;
  byId("step-location").textContent = system.label;
  byId("step-title").textContent = step.title;
  byId("step-summary").textContent = step.summary;
  byId("step-evidence").textContent = step.evidence;
  byId("step-decision").textContent = step.decision;
  byId("step-control").textContent = step.control;
  byId("map-phase").textContent = `${systemIndex + 1} / ${systems.length}  ·  ${system.label}`;
  byId("map-action").textContent = step.action;
  byId("query-source").textContent = step.source;
  byId("query").textContent = [
    "Get-WinEvent -FilterHashtable @{",
    "    LogName = 'Security'",
    `    Id = ${step.events.join(", ")}`,
    "    StartTime = (Get-Date).AddHours(-24)",
    "} -MaxEvents 100 |",
    "    Select-Object TimeCreated, Id,",
    "        RecordId, MachineName, Message",
  ].join("\n");
  byId("expected-output").textContent = step.output.join("\n");
  byId("query-note").textContent = step.queryNote;
  clearTimeout(copyTimer);
  copyButton.textContent = "Copy command";
  byId("copy-status").textContent = "";
  byId("logs-panel").scrollTop = 0;

  const blocked = ["contained", "verified"].includes(step.tone);
  map.dataset.state = step.tone;
  byId("blocked-legend").hidden = !blocked;
  track.forEach((edge, edgeIndex) => {
    edge.classList.toggle("reviewed", edgeIndex < systemIndex);
    edge.classList.toggle("current", edgeIndex === step.path);
    edge.classList.toggle("blocked", blocked && edgeIndex === 1);
  });
  labels.forEach((label, labelIndex) => label.setAttribute("aria-pressed", String(labelIndex === systemIndex)));
  stepButtons.forEach((button, buttonIndex) => {
    button.toggleAttribute("data-past", buttonIndex < index);
    if (index === buttonIndex) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  });
  byId("previous").disabled = index === 0;
  byId("next").textContent = index === stages.length - 1 ? "Back to start" : "Next stage";
  refreshPlayback();
  scene?.setStage(step, systemIndex);
  if (animate) replayMotion();
  if (updateUrl) history.replaceState(null, "", `#stage-${step.id}`);
  if (announce) byId("announcement").textContent = `Stage ${index + 1} of ${stages.length}. ${system.label}. ${step.title}.`;
}

function openView(view) {
  const using3D = view === "3d";
  map.dataset.view = view;
  mode3D.setAttribute("aria-pressed", String(using3D));
  mode2D.setAttribute("aria-pressed", String(!using3D));
  cameraTools.hidden = !using3D;
  byId("view-hint").textContent = using3D ? "Drag to rotate" : "Select a system";
  scene?.setVisible(using3D);
  if (playState !== "paused") replayMotion();
}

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
  const focused = stepButtons.indexOf(event.target);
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
  stepButtons[target].focus();
});

function resetPlayback() {
  cancelAnimationFrame(playFrame);
  playState = "idle";
  stageElapsed = 0;
  sequence.style.removeProperty("--stage-progress");
  refreshPlayback();
}

function jumpTo(next) {
  resetPlayback();
  selectStage(next);
}

function pausePlayback() {
  if (playState !== "playing") return;
  cancelAnimationFrame(playFrame);
  stageElapsed = Math.min(stageDuration, performance.now() - stageStarted);
  playState = "paused";
  stopMotion();
  refreshPlayback();
}

function tickPlayback(now) {
  const elapsed = Math.max(0, now - stageStarted);
  sequence.style.setProperty("--stage-progress", `${Math.min(100, elapsed / stageDuration * 100)}%`);
  if (elapsed >= stageDuration) {
    if (index === stages.length - 1) {
      playState = "complete";
      stopMotion();
      refreshPlayback();
      return;
    }
    stageStarted = now;
    sequence.style.setProperty("--stage-progress", "0%");
    selectStage(index + 1);
  }
  playFrame = requestAnimationFrame(tickPlayback);
}

tour.addEventListener("click", () => {
  if (playState === "playing") {
    pausePlayback();
    return;
  }
  if (playState !== "paused") {
    stageElapsed = 0;
    selectStage(0, { animate: false });
  }
  setTab(tabs[1]);
  playState = "playing";
  stageStarted = performance.now() - stageElapsed;
  refreshPlayback();
  replayMotion();
  playFrame = requestAnimationFrame(tickPlayback);
});

byId("jump-map").addEventListener("click", () => {
  byId("map-title").scrollIntoView({ block: "start" });
});

byId("jump-logs").addEventListener("click", () => {
  setTab(tabs[1]);
  byId("step-title").scrollIntoView({ block: "start" });
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  pausePlayback();
  stopMotion();
});

function updateMotionPreference() {
  replay.hidden = reducedMotion.matches;
  if (reducedMotion.matches) stopMotion();
}
reducedMotion.addEventListener("change", updateMotionPreference);
updateMotionPreference();

copyButton.addEventListener("click", async () => {
  const code = byId("query");
  const source = code.textContent;
  try {
    await navigator.clipboard.writeText(source);
    if (code.textContent !== source) return;
    copyButton.textContent = "Copied";
    byId("copy-status").textContent = "Command copied.";
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copyButton.textContent = "Copy command"; }, 1800);
  } catch {
    if (code.textContent !== source) return;
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    byId("copy-status").textContent = "Command selected. Use your copy shortcut.";
  }
});

function loadLink() {
  const chapter = stages.findIndex((stage) => location.hash === `#stage-${stage.id}`);
  if (chapter === -1) return false;
  selectStage(chapter, { updateUrl: false });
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
    if (document.activeElement === mode3D || cameraTools.contains(document.activeElement)) mode2D.focus();
    openView("2d");
  }
  try {
    const { createScene } = await import("./scene.js?v=2");
    scene = createScene({
      stage: map, mount: byId("scene"), systems, labels, reducedMotion,
      onSystemSelect: (systemIndex) => selectSystem(systems[systemIndex]),
      onUnavailable: unavailable,
    });
    scene.setStage(stages[index], systems.findIndex((system) => system.id === stages[index].system));
    mode3D.disabled = false;
    if (!explicitView) openView("3d");
  } catch (error) {
    console.info("3D view unavailable.", error);
    unavailable();
  }
}

load3D();
