import { systems, stages } from "./case-data.js";

const byId = (id) => document.getElementById(id);
const stageMap = byId("map-stage");
const viewTools = stageMap.querySelector(".view-tools");
const track = [...stageMap.querySelectorAll("[data-edge]")];
const stageList = byId("timeline");
const tour = byId("tour");
const mode3D = byId("mode-3d");
const mode2D = byId("mode-2d");
const copyButton = byId("copy-query");

let index = 0;
let tourTimer = null;
let copyTimer;
let scene;
let explicitView = false;

const labels = systems.map((system) => {
  const label = document.createElement("button");
  label.type = "button";
  label.className = "map-node";

  const mark = document.createElement("span");
  mark.className = "node-mark";
  mark.setAttribute("aria-hidden", "true");
  mark.textContent = system.code;

  const words = document.createElement("span");
  const title = document.createElement("b");
  const role = document.createElement("small");
  title.textContent = system.label;
  role.textContent = system.role;
  words.append(title, role);
  label.append(mark, words);
  label.addEventListener("click", () => {
    stopTour();
    if (stages[index].system !== system.id) {
      selectStage(stages.findIndex((stage) => stage.system === system.id));
    }
  });
  stageMap.querySelector(".nodes").append(label);
  return label;
});

const stepButtons = stages.map((stage, chapter) => {
  const item = document.createElement("li");
  const button = document.createElement("button");
  button.type = "button";
  const number = document.createElement("span");
  const label = document.createElement("b");
  number.textContent = formatNumber(chapter + 1);
  label.textContent = stage.label;
  button.append(number, label);
  button.addEventListener("click", () => {
    stopTour();
    selectStage(chapter);
  });
  item.append(button);
  stageList.append(item);
  return button;
});

function formatNumber(value) {
  return String(value).padStart(2, "0");
}

function selectStage(next, { updateUrl = true, announce = true } = {}) {
  const step = stages[next];
  if (!step) return;
  index = next;
  const system = systems.find((item) => item.id === step.system);
  const total = formatNumber(stages.length);
  const current = formatNumber(index + 1);

  byId("step-count").textContent = `${current} / ${total}`;
  byId("step-location").textContent = system.label;
  byId("step-title").textContent = step.title;
  byId("step-summary").textContent = step.summary;
  byId("step-evidence").textContent = step.evidence;
  byId("step-decision").textContent = step.decision;
  byId("step-control").textContent = step.control;
  byId("map-phase").textContent = step.phase.toUpperCase();
  byId("query").textContent = [
    "Get-WinEvent -FilterHashtable @{",
    "    LogName   = 'Security'",
    `    Id        = ${step.events.join(", ")}`,
    "    StartTime = (Get-Date).AddHours(-24)",
    "} -MaxEvents 100 |",
    "    Select-Object TimeCreated, Id, RecordId, MachineName, Message",
  ].join("\n");
  byId("query-note").textContent = step.queryNote;
  clearTimeout(copyTimer);
  copyButton.textContent = "Copy query";
  byId("copy-status").textContent = "";

  stageMap.dataset.state = step.state || "investigating";
  track.forEach((edge, edgeIndex) => edge.classList.toggle("on", edgeIndex < step.edges));
  labels.forEach((label, labelIndex) => label.setAttribute("aria-pressed", String(systems[labelIndex].id === step.system)));
  stepButtons.forEach((button, buttonIndex) => {
    if (index === buttonIndex) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  });
  byId("previous").disabled = index === 0;
  byId("next").textContent = index === stages.length - 1 ? "Back to start" : "Next stage";
  scene?.setStage(step);
  if (updateUrl) history.replaceState(null, "", `#stage-${step.id}`);
  if (announce) byId("announcement").textContent = `Stage ${index + 1} of ${stages.length}. ${step.title}.`;
}

function openView(view) {
  stageMap.dataset.view = view;
  const using3D = view === "3d";
  mode3D.setAttribute("aria-pressed", String(using3D));
  mode2D.setAttribute("aria-pressed", String(!using3D));
  viewTools.hidden = !using3D;
  byId("view-hint").textContent = using3D ? "Drag to orbit · Select a system" : "Select a system to inspect it";
  scene?.setVisible(using3D);
}

mode3D.addEventListener("click", () => {
  explicitView = true;
  openView("3d");
});
mode2D.addEventListener("click", () => {
  explicitView = true;
  openView("2d");
});
byId("zoom-out").addEventListener("click", () => scene?.adjustZoom(-0.10));
byId("zoom-in").addEventListener("click", () => scene?.adjustZoom(0.10));
byId("reset-view").addEventListener("click", () => scene?.reset());

byId("previous").addEventListener("click", () => {
  stopTour();
  if (index === 1) byId("next").focus();
  selectStage(index - 1);
});

byId("next").addEventListener("click", () => {
  stopTour();
  selectStage((index + 1) % stages.length);
});

stageList.addEventListener("keydown", (event) => {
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

function stopTour() {
  clearInterval(tourTimer);
  tourTimer = null;
  tour.setAttribute("aria-pressed", "false");
  tour.querySelector("b").textContent = "Play sequence";
}

tour.addEventListener("click", () => {
  if (tourTimer) {
    stopTour();
    return;
  }
  if (index === stages.length - 1) selectStage(0);
  tour.setAttribute("aria-pressed", "true");
  tour.querySelector("b").textContent = "Pause sequence";
  tourTimer = setInterval(() => {
    selectStage(index + 1);
    if (index === stages.length - 1) stopTour();
  }, 11000);
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && tourTimer) stopTour();
});

copyButton.addEventListener("click", async () => {
  const code = byId("query");
  const source = code.textContent;
  try {
    await navigator.clipboard.writeText(source);
    if (code.textContent !== source) return;
    copyButton.textContent = "Copied";
    byId("copy-status").textContent = "Query copied";
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copyButton.textContent = "Copy query"; }, 2200);
  } catch {
    if (code.textContent !== source) return;
    const range = document.createRange();
    range.selectNodeContents(code);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyButton.textContent = "Query selected";
    byId("copy-status").textContent = "Query selected. Use your keyboard copy shortcut.";
  }
});

function loadLink() {
  const chapter = stages.findIndex((stage) => location.hash === `#stage-${stage.id}`);
  if (chapter === -1) return false;
  selectStage(chapter, { updateUrl: false });
  return true;
}

window.addEventListener("hashchange", () => {
  stopTour();
  loadLink();
});
if (!loadLink()) selectStage(0, { updateUrl: false, announce: false });

async function load3D() {
  function unavailable() {
    mode3D.disabled = true;
    mode3D.title = "WebGL unavailable";
    if (document.activeElement === mode3D || viewTools.contains(document.activeElement)) mode2D.focus();
    openView("2d");
  }

  try {
    const { createScene } = await import("./scene.js");
    scene = createScene({ stage: stageMap, mount: byId("scene"), systems, labels, onUnavailable: unavailable });
    scene.setStage(stages[index]);
    mode3D.disabled = false;
    if (!explicitView) openView("3d");
  } catch {
    unavailable();
  }
}

load3D();
