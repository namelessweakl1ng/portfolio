const map = document.querySelector("#world-map");
const openMap = document.querySelector("#open-map");
openMap.hidden = false;
openMap.addEventListener("click", () => map.showModal());
map.addEventListener("click", event => {
  const waypoint = event.target.closest("a[href^='#']");
  if (waypoint) {
    event.preventDefault();
    map.close();
    if (location.hash !== waypoint.hash) history.pushState(null, "", waypoint.hash);
    const section = document.querySelector(waypoint.hash);
    section.scrollIntoView();
    const heading = section.querySelector("h2");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  } else if (event.target === map) {
    const bounds = map.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) map.close();
  }
});

const builds = [...document.querySelectorAll(".recipe")];
const storageKey = "mp.world:inspected";
const discovered = new Set();
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (Array.isArray(saved)) {
    for (const build of builds) if (saved.includes(build.id)) discovered.add(build.id);
  }
} catch { /* Inspection still works when browser storage is unavailable. */ }

const progress = document.querySelector("#progress");
function showProgress() {
  progress.textContent = discovered.size + " / " + builds.length + " found";
}
showProgress();
for (const build of builds) {
  build.addEventListener("toggle", () => {
    if (!build.open || discovered.has(build.id)) return;
    discovered.add(build.id);
    showProgress();
    try { localStorage.setItem(storageKey, JSON.stringify([...discovered])); } catch { /* Session only. */ }
  });
}

const navLinks = [...document.querySelectorAll(".main-nav a")];
const sections = [...document.querySelectorAll("main section[id]")];
const topbar = document.querySelector(".topbar");
let queued = false;
function highlightLocation() {
  const threshold = topbar.offsetHeight + 50;
  let active = sections[0];
  for (const section of sections) {
    if (section.getBoundingClientRect().top > threshold) break;
    active = section;
  }
  for (const link of navLinks) {
    if (link.hash === "#" + active.id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  queued = false;
}
function queueHighlight() {
  if (!queued) {
    queued = true;
    requestAnimationFrame(highlightLocation);
  }
}
window.addEventListener("scroll", queueHighlight, { passive: true });
window.addEventListener("resize", queueHighlight);
highlightLocation();

const workshop = document.querySelector("#workshop");
const benchTrigger = document.querySelector("#open-bench");
const materials = [...workshop.querySelectorAll("[data-build]")];
let selectedRecipe;
function selectMaterial(material) {
  for (const button of materials) button.setAttribute("aria-pressed", String(button === material));
  selectedRecipe = document.getElementById(material.dataset.build);
  const card = selectedRecipe.closest(".build");
  document.querySelector("#crafted-item").src = card.querySelector(".artifact img").src;
  document.querySelector("#crafted-name").textContent = card.querySelector("h3").textContent;
  document.querySelector("#crafted-desc").textContent = card.querySelector(".build-body > p:not(.item-type)").textContent;
}
for (const material of materials) material.addEventListener("click", () => selectMaterial(material));
selectMaterial(materials[0]);
benchTrigger.hidden = false;
benchTrigger.addEventListener("click", () => workshop.showModal());
document.querySelector("#read-build").addEventListener("click", () => {
  workshop.close();
  selectedRecipe.open = true;
  selectedRecipe.querySelector("summary").focus({ preventScroll: true });
  selectedRecipe.scrollIntoView({ block: "start" });
});
