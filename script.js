  const EMAIL = "manjunathashivas0p@gmail.com";
  const LINKS = {
    github: "https://github.com/namelessweakl1ng",
    linkedin: "https://www.linkedin.com/in/manjunatha67p",
    leetcode: "https://leetcode.com/namelessweakling"
  };
  const $ = id => document.getElementById(id);

  document.querySelectorAll("[data-link]").forEach(a => { a.href = LINKS[a.dataset.link]; });
  $("year").textContent = new Date().getFullYear();
  $("emailText").textContent = EMAIL;
  $("emailLink").href = "mailto:" + EMAIL;


  /* Live public GitHub history. The API caches responses for about an hour. */
  const GITHUB_ACTIVITY_URL = "https://github-contributions-api.jogruber.de/v4/namelessweakl1ng?y=last";
  const githubDayKey = d => [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
  function prepareGithubActivity(payload, now = new Date()) {
    if (!payload || !Array.isArray(payload.contributions)) throw new Error("Invalid GitHub activity response");
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const first = new Date(end);
    first.setDate(first.getDate()-364);
    const cursor = new Date(first);
    cursor.setDate(cursor.getDate()-cursor.getDay());
    const counts = new Map();
    payload.contributions.forEach(item => {
      if (item && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && Number.isInteger(item.count) && item.count>=0
          && Number.isInteger(item.level) && item.level>=0 && item.level<=4) {
        counts.set(item.date, {count:item.count,level:item.level});
      }
    });
    const days = [], months = [];
    let lastMonth = -1, total = 0, known = 0;
    for (const d = new Date(cursor); d<=end; d.setDate(d.getDate()+1)) {
      const pad = d<first, key=githubDayKey(d), item=pad?null:counts.get(key);
      if (!pad) {
        if (lastMonth!==d.getMonth()) {
          months.push({name:d.toLocaleString("en",{month:"short"}),column:Math.floor(days.length/7)+1});
          lastMonth=d.getMonth();
        }
        if (item) { total+=item.count; known++; }
      }
      days.push({date:key,pad:pad,count:item?item.count:null,level:item?item.level:0});
    }
    if (!known) throw new Error("No contribution history available");
    // The first visible month can be only a few days long; omit its label
    // when the next label would collide, without removing any contribution days.
    if (months.length>1 && months[1].column-months[0].column<3) months.shift();
    return {days:days,months:months,total:total,weeks:Math.ceil(days.length/7),known:known};
  }
  function renderGithubActivity(model) {
    const grid=$("githubHeatmap"), months=$("githubMonths");
    grid.replaceChildren(); months.replaceChildren();
    grid.style.setProperty("--gh-weeks",model.weeks);
    months.style.setProperty("--gh-weeks",model.weeks);
    const fragment=document.createDocumentFragment(), buttons=[];
    model.days.forEach(day => {
      if (day.pad) {
        const blank=document.createElement("span");
        blank.className="github-day pad";
        blank.setAttribute("aria-hidden","true");
        fragment.appendChild(blank);
        return;
      }
      const button=document.createElement("button");
      button.type="button";
      button.className="github-day"+(day.count===null?" unknown":"");
      button.dataset.level=day.level;
      const text=day.count===null?"No data":day.count+" contribution"+(day.count===1?"":"s");
      const parts=day.date.split("-").map(Number);
      const dateText=new Date(parts[0],parts[1]-1,parts[2]).toLocaleDateString("en",{month:"long",day:"numeric",year:"numeric"});
      button.dataset.info=text+" on "+dateText;
      button.setAttribute("aria-label",button.dataset.info);
      button.title=button.dataset.info;
      button.tabIndex=-1;
      fragment.appendChild(button);
      buttons.push(button);
    });
    grid.appendChild(fragment);
    const labels=document.createDocumentFragment();
    model.months.forEach(month => {
      const el=document.createElement("span");
      el.style.gridColumn=month.column;
      el.textContent=month.name;
      labels.appendChild(el);
    });
    months.appendChild(labels);
    const show=button => { if(button && button.dataset.info) $("githubDayInfo").textContent=button.dataset.info; };
    if(buttons.length) {
      buttons[buttons.length-1].tabIndex=0;
      show(buttons[buttons.length-1]);
    }
    grid.onfocusin=e=>show(e.target);
    grid.onclick=e=>show(e.target);
    grid.onkeydown=e=>{
      const i=buttons.indexOf(document.activeElement);
      if(i<0)return;
      const steps={ArrowLeft:-7,ArrowRight:7,ArrowUp:-1,ArrowDown:1};
      let target=i;
      if(e.key==="Home") target=0;
      else if(e.key==="End") target=buttons.length-1;
      else if(Object.prototype.hasOwnProperty.call(steps,e.key)) target=Math.max(0,Math.min(buttons.length-1,i+steps[e.key]));
      else return;
      e.preventDefault();
      buttons[i].tabIndex=-1; buttons[target].tabIndex=0; buttons[target].focus();
    };
    $("githubActivityStatus").textContent=model.total.toLocaleString()+" contributions in the last 12 months · @namelessweakl1ng";
  }
  let githubActivityLoading=false, githubActivityDate="";
  async function loadGithubActivity() {
    if(githubActivityLoading)return;
    githubActivityLoading=true;
    $("githubRetry").hidden=true;
    $("githubActivityStatus").textContent="Loading GitHub activity…";
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),10000);
    try {
      const response=await fetch(GITHUB_ACTIVITY_URL,{signal:controller.signal});
      if(!response.ok)throw new Error("Request failed");
      renderGithubActivity(prepareGithubActivity(await response.json()));
      githubActivityDate=githubDayKey(new Date());
    } catch(error) {
      $("githubActivityStatus").textContent="Could not load GitHub activity. Try again or view it directly on GitHub.";
      $("githubRetry").hidden=false;
    } finally {
      clearTimeout(timeout);
      githubActivityLoading=false;
    }
  }
  $("githubRetry").addEventListener("click",loadGithubActivity);
  loadGithubActivity();
  const refreshGithubActivity=()=>{if(!document.hidden && githubActivityDate!==githubDayKey(new Date()))loadGithubActivity();};
  addEventListener("focus",refreshGithubActivity);
  document.addEventListener("visibilitychange",refreshGithubActivity);
  setInterval(refreshGithubActivity,60*60*1000);

  const projects = [
    {
      title: "KJNLAE",
      kind: "AI SECURITY",
      sub: "Prompt-injection scanner and authorization gateway",
      year: "2026",
      stack: "DistilBERT · PyTorch · FastAPI · React",
      points: [
        "Fine-tuned a DistilBERT classifier for offline, CPU-based prompt-injection detection, and delivered thresholded window-level scan results through a Python SDK, CLI, FastAPI service, and React dashboard.",
        "Implemented SHA-256 model verification, plus separate action and output guards for resource grants, recipient restrictions, and one-use human approvals."
      ]
    },
    {
      title: "TRAPSIG",
      kind: "NETWORK SECURITY",
      sub: "IoT honeypot and intrusion analysis",
      year: "2026",
      stack: "Raspberry Pi · Docker · ELK Stack · FastAPI · Next.js",
      points: [
        "Built a Raspberry Pi honeypot lab with SSH/Telnet, HTTP, MQTT, and IoT deception services, and centralized the logs through Filebeat, Logstash, Elasticsearch, and Kibana.",
        "Developed deterministic session reconstruction, explainable intrusion rules, experiment correlation, and attack-replay evaluation, with a FastAPI backend and a Next.js interface."
      ]
    },
    {
      title: "LUMEN V3",
      kind: "FULL STACK",
      sub: "Private metasearch engine",
      year: "2026",
      stack: "Next.js · FastAPI · Python · Docker",
      points: [
        "Built a self-hosted metasearch application that queries public sources concurrently, then normalizes, deduplicates, and ranks results with explainable heuristics.",
        "Implemented a signed same-origin API proxy, bounded requests, caching, and browser-local research collections and saved items."
      ]
    }
  ];

  /* Stack map: only technologies named in each project's own stack line */
  const matrixCols = ["KJNLAE", "TRAPSIG", "LUMEN"];
  const matrixRows = [
    ["FastAPI", [1, 1, 1]],
    ["React / Next.js", [1, 1, 1]],
    ["Docker", [0, 1, 1]],
    ["PyTorch / DistilBERT", [1, 0, 0]],
    ["ELK Stack", [0, 1, 0]],
    ["Raspberry Pi", [0, 1, 0]]
  ];
  (function buildMatrix() {
    const grid = $("matrix");
    const frag = document.createDocumentFragment();
    const add = (cls, text, role) => {
      const el = document.createElement("div");
      el.className = cls;
      if (role) el.setAttribute("role", role);
      if (text) el.textContent = text;
      frag.appendChild(el);
      return el;
    };
    add("", "").setAttribute("role", "presentation");
    matrixCols.forEach(c => add("h", c, "columnheader"));
    matrixRows.forEach(([name, flags]) => {
      add("r", name, "rowheader");
      flags.forEach((on, i) => {
        const cell = add("c" + (on ? " on" : ""), "", "cell");
        cell.setAttribute("aria-label", name + (on ? " used in " : " not used in ") + matrixCols[i]);
      });
    });
    grid.appendChild(frag);
    const used = matrixRows.reduce((sum, row) => sum + row[1].reduce((a, b) => a + b, 0), 0);
    $("matrixTotal").innerHTML = "<span>" + used + " of " + (matrixRows.length * matrixCols.length) + " slots filled</span><span>Cells follow each project's listed stack</span>";
  })();

  /* Project inspector */
  const dialog = $("projectDialog");
  const projectButtons = [...document.querySelectorAll("[data-project]")];
  let current = 0;
  function showProject(i) {
    current = (i + projects.length) % projects.length;
    const p = projects[current];
    $("dialogCount").textContent = "PROJECT INSPECTOR · " + (current + 1) + " / " + projects.length;
    $("dialogKind").textContent = p.kind;
    $("dialogTitle").textContent = p.title;
    $("dialogSub").textContent = p.sub;
    $("dialogYear").textContent = p.year;
    $("dialogStack").textContent = p.stack;
    $("dialogRepo").href = LINKS.github;
    $("dialogList").replaceChildren(...p.points.map(text => {
      const li = document.createElement("li");
      li.textContent = text;
      return li;
    }));
    if (!dialog.open) dialog.showModal();
  }
  projectButtons.forEach(button => button.addEventListener("click", () => showProject(Number(button.dataset.project))));
  $("prevProject").addEventListener("click", () => showProject(current - 1));
  $("nextProject").addEventListener("click", () => showProject(current + 1));
  $("closeDialog").addEventListener("click", () => dialog.close());
  $("backToWorld").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => projectButtons[current]?.focus());
  dialog.addEventListener("click", event => {
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog &&
        (event.clientX < rect.left || event.clientX > rect.right ||
         event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });

  /* Hotbar */
  const slots = [...document.querySelectorAll(".slot")];
  function pickSlot(i) {
    slots.forEach((slot, j) => slot.setAttribute("aria-pressed", String(i === j)));
    $("slotInfo").textContent = slots[i].dataset.desc;
  }
  slots.forEach((slot, i) => slot.addEventListener("click", () => pickSlot(i)));
  document.addEventListener("keydown", event => {
    if (event.metaKey || event.ctrlKey || event.altKey || dialog.open) return;
    if (/INPUT|TEXTAREA|SELECT/.test(event.target.tagName || "")) return;
    const n = Number(event.key);
    if (n >= 1 && n <= slots.length) pickSlot(n - 1);
  });
  pickSlot(0);

  /* Toast, copy, badges */
  let toastTimeout;
  function notify(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => toast.classList.remove("show"), 3500);
  }
  function selectEmail() {
    try {
      const range = document.createRange();
      range.selectNodeContents($("emailText"));
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
    } catch (e) { /* selection unavailable */ }
  }
  $("copyEmail").addEventListener("click", async () => {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(EMAIL);
      notify("Achievement unlocked: email copied!");
    } catch (e) {
      selectEmail();
      notify("Address selected. Press Ctrl or Cmd + C to copy it.");
    }
  });
  /* Advancements: tree, tooltip panel and the slide-in toast */
  const advNodes = [...document.querySelectorAll(".adv")];
  const advLabels = { task: ["Advancement Made!", "TASK"], goal: ["Goal Reached!", "GOAL"], challenge: ["Challenge Complete!", "CHALLENGE"] };
  let advToastTimer;
  function selectAdv(node) {
    advNodes.forEach(n => n.querySelector("button").setAttribute("aria-pressed", String(n === node)));
    const type = node.dataset.type;
    $("advDetail").dataset.type = type;
    $("advType").textContent = advLabels[type][1];
    $("advTitle").textContent = node.dataset.title;
    $("advDesc").textContent = node.dataset.desc;
  }
  function advToast(node) {
    sfx("ding");
    const type = node.dataset.type;
    let toast = $("advToast");
    if (!toast) {
      toast = document.createElement("div");
      toast.id = "advToast";
      toast.className = "adv-toast";
      toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }
    toast.dataset.type = type;
    toast.innerHTML = '<div class="adv-frame"><span class="adv-in"><svg class="adv-ico" viewBox="0 0 16 16" aria-hidden="true"><use href="#' + node.dataset.icon + '"/></svg></span></div><div class="adv-toast-text"><b></b><span></span></div>';
    toast.querySelector(".adv-toast-text b").textContent = advLabels[type][0];
    toast.querySelector(".adv-toast-text span").textContent = node.dataset.title;
    toast.classList.remove("show");
    void toast.offsetWidth;
    toast.classList.add("show");
    clearTimeout(advToastTimer);
    advToastTimer = setTimeout(() => toast.classList.remove("show"), 4200);
  }
  advNodes.forEach(node => {
    const btn = node.querySelector("button");
    btn.addEventListener("click", () => { selectAdv(node); advToast(node); });
    btn.addEventListener("mouseenter", () => selectAdv(node));
    btn.addEventListener("focus", () => selectAdv(node));
  });
  selectAdv(advNodes[1]);

  /* Nav highlight */
  const navLinks = [...document.querySelectorAll(".nav-link")];
  if ("IntersectionObserver" in window) {
    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(link => {
          if (link.getAttribute("href") === "#" + entry.target.id) link.setAttribute("aria-current", "true");
          else link.removeAttribute("aria-current");
        });
        document.querySelectorAll(".hb[data-sec]").forEach(h => {
          if (h.dataset.sec === entry.target.id) h.setAttribute("aria-current", "true");
          else h.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-35% 0px -55% 0px" });
    ["projects", "workbench", "about", "quests", "contact"].forEach(id => sectionObserver.observe($(id)));
  }

  /* XP bar follows scroll */
  const xpFill = $("xpFill");
  let xpTick = false;
  function updateXp() {
    const max = document.documentElement.scrollHeight - innerHeight;
    xpFill.style.width = (max > 0 ? Math.min(100, scrollY / max * 100) : 0) + "%";
    xpTick = false;
  }
  addEventListener("scroll", () => { if (!xpTick) { xpTick = true; requestAnimationFrame(updateXp); } }, { passive: true });
  addEventListener("resize", updateXp);
  updateXp();

  /* Pixel world */
  const canvas = $("worldCanvas");
  const ctx = canvas.getContext("2d");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
  const toggle = $("worldToggle");
  const hud = $("sceneHud");
  let night = darkQuery.matches;
  let chosen = false;
  let frameId = null;
  let sceneVisible = true;
  let lastFrame = 0;
  ctx.imageSmoothingEnabled = false;

  const explorer = { x: 129, tx: 129, dir: 1, moving: false, wait: 2, goal: "", jump: 0, hurtUntil: 0 };
  let hudMessage = "";
  let hudTimeout;
  let hudX = null;

  function updateHud() {
    const x = Math.round(explorer.x);
    hud.textContent = hudMessage || (dim === "nether" ? "THE NETHER / X " + x : "OVERWORLD / " + (night ? "NIGHT" : "DAY") + " 01 · X " + x);
    hudX = x;
  }
  function flashHud(message) {
    sfx(message);
    hudMessage = message;
    updateHud();
    clearTimeout(hudTimeout);
    hudTimeout = setTimeout(() => { hudMessage = ""; updateHud(); }, 2600);
  }

  /* Day or night restyles the whole page, not just the scene */
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", night ? "dark" : "light");
    toggle.setAttribute("aria-pressed", String(night));
    toggle.textContent = night ? "☀ Day" : "☾ Night";
    toggle.setAttribute("aria-label", night ? "Switch the whole page to day" : "Switch the whole page to night");
    updateHud();
    render(performance.now());
  }
  toggle.addEventListener("click", () => { chosen = true; night = !night; applyTheme(); });
  darkQuery.addEventListener("change", e => { if (!chosen) { night = e.matches; applyTheme(); } });

  function block(x, y, width, height, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), width, height);
  }
  function cloud(x, y, scale = 1) {
    const color = night ? "#6b8190" : "#eff6df";
    block(x, y, 44 * scale, 8 * scale, color);
    block(x + 8 * scale, y - 7 * scale, 25 * scale, 8 * scale, color);
    block(x + 17 * scale, y - 12 * scale, 11 * scale, 8 * scale, color);
  }
  function tree(x, y, size = 1) {
    block(x + 13 * size, y + 24 * size, 8 * size, 30 * size, night ? "#584239" : "#76543a");
    block(x + 17 * size, y + 24 * size, 4 * size, 30 * size, night ? "#423830" : "#563d2d");
    block(x, y + 9 * size, 35 * size, 23 * size, night ? "#254a39" : "#46753d");
    block(x + 5 * size, y, 26 * size, 32 * size, night ? "#325d43" : "#578f44");
    block(x + 10 * size, y - 6 * size, 16 * size, 36 * size, night ? "#386948" : "#6aa54c");
    block(x + 5 * size, y + 12 * size, 8 * size, 8 * size, night ? "#427551" : "#7caf53");
    block(x + 24 * size, y + 20 * size, 7 * size, 12 * size, night ? "#224534" : "#3d6b35");
  }
  function terrain(y, color, seed) {
    for (let x = 0; x < 320; x += 16) {
      const height = Math.round((Math.sin(x * .025 + seed) * 17 + Math.cos(x * .05 + seed) * 8) / 8) * 8;
      block(x, y + height, 16, H - y - height, color);
    }
  }

  /* Foreground-only, repeating Creeper encounter. */
  const CREEPER_FIRST_APPEARANCE = 10;
  const CREEPER_CYCLE_SECONDS = 180;
  let worldSeconds = 0, creeperX = -28, creeperTarget = 126;
  let creeperCycleSeen = -1, creeperLastPhase = "waiting";

  function creeperPhaseAt(seconds) {
    if (seconds < CREEPER_FIRST_APPEARANCE) return {stage:"waiting",age:-1,progress:0,cycle:-1};
    const cycle = Math.floor((seconds-CREEPER_FIRST_APPEARANCE)/CREEPER_CYCLE_SECONDS);
    const age = Math.round(((seconds-CREEPER_FIRST_APPEARANCE)-cycle*CREEPER_CYCLE_SECONDS)*1000)/1000;
    if (age < 5.6) return {stage:"approach",age,progress:age/5.6,cycle};
    if (age < 7) return {stage:"fuse",age:age-5.6,progress:(age-5.6)/1.4,cycle};
    if (age < 8.2) return {stage:"blast",age:age-7,progress:(age-7)/1.2,cycle};
    if (age < 12) return {stage:"crater",age:age-7,progress:0,cycle};
    if (age < 16) return {stage:"recover",age:age-7,progress:(age-12)/4,cycle};
    return {stage:"waiting",age:age-7,progress:1,cycle};
  }
  function chaseCreeper(currentX,playerX,dt) {
    const target=Math.max(8,Math.min(290,playerX)), gap=target-currentX;
    if(Math.abs(gap)<=16)return currentX;
    return currentX+Math.sign(gap)*Math.min(Math.abs(gap)-16,30*Math.max(0,dt));
  }
  function creeperCanDamage(creeperX,playerX,hidden) {
    return !hidden && !creative && Math.abs((creeperX+4)-(playerX+8))<=32;
  }
  function updateCreeper(dt) {
    worldSeconds+=dt;
    const phase=creeperPhaseAt(worldSeconds);
    if(phase.cycle>=0&&phase.cycle!==creeperCycleSeen) {
      creeperX=-28;
      creeperCycleSeen=phase.cycle;
    }
    // Keep following the moving player's live position during approach and fuse.
    if(phase.stage==="approach"||phase.stage==="fuse") {
      const nx=chaseCreeper(creeperX,explorer.hidden?125:explorer.x,dt);
      creeperMoving=Math.abs(nx-creeperX)>.01; creeperWalk+=Math.abs(nx-creeperX); creeperX=nx;
    }
    if(phase.stage!==creeperLastPhase) {
      if(phase.stage==="fuse")flashHud("SSSSSS…");
      if(phase.stage==="blast") {
        creeperTarget=creeperX;
        if(creeperCanDamage(creeperTarget,explorer.x,explorer.hidden)) {
          explorer.hurtUntil=worldSeconds+.34;
          explorer.jump=.38;
          explorer.x=Math.max(4,Math.min(290,explorer.x+(explorer.x>=creeperTarget?7:-7)));
          explorer.tx=explorer.x;
          explorer.goal="";
        }
        flashHud("CREEPER! BOOM!");
      }
      if(phase.stage==="recover")flashHud("WORLD REGENERATING…");
      creeperLastPhase=phase.stage;
    }
  }

  /* Steve, restyled: messy black hair with a fringe, brown skin, light stubble, a stud earring and the cream and teal raglan tee. */
  function drawSteve(b, py, hurt, l1, l2) {
    const skin = hurt ? "#ff7770" : "#a86f4c", shade = hurt ? "#c9514c" : "#8d5a3b", hair = hurt ? "#4a1517" : "#16110f";
    const cream = hurt ? "#ffb9b0" : "#efe3c2", teal = hurt ? "#c02a2a" : "#0f6f6c";
    b(-11, py, 12, 12, skin);
    b(-11, py + 11, 12, 1, shade);
    b(-9, py + 8, 1, 2, "#e8e8f0");
    b(-11, py, 12, 5, hair);
    b(-11, py + 5, 3, 3, hair);
    b(-12, py + 3, 1, 3, hair);
    b(-8, py - 2, 6, 2, hair);
    b(-4, py - 3, 3, 1, hair);
    b(-6, py + 5, 3, 1, hair); b(-2, py + 5, 2, 1, hair);
    b(-6, py + 6, 2, 2, "#f0ebe2"); b(-5, py + 6, 1, 2, "#1a0f0a");
    b(-2, py + 6, 2, 2, "#f0ebe2"); b(-1, py + 6, 1, 2, "#1a0f0a");
    b(-11, py + 12, 12, 11, cream);
    b(-11, py + 12, 12, 2, teal);
    b(-11, py + 14, 2, 2, teal);
    b(-1, py + 14, 2, 2, teal);
    b(-14, py + 12, 3, 5, teal); b(-14, py + 17, 3, 5, skin);
    b(1, py + 12, 3, 5, teal); b(1, py + 17, 3, 4, skin);
    b(-11, py + 23, 5, l1, hurt ? "#a51e2a" : "#4e547b");
    b(-4, py + 23, 5, l2, hurt ? "#891823" : "#414969");
  }
  function drawExplorer(t) {
    if(explorer.hidden)return;
    const swing=explorer.moving?Math.round(Math.sin(t*10)):0;
    const bob=explorer.moving?Math.abs(swing):0;
    const py=173+craterDepthAt(explorer.x+8)+(dim==="nether"?Math.round(netherGroundSmooth(explorer.x+8))-202:0)-bob-(creative?12:0)-(explorer.jump>0?Math.round(Math.sin(explorer.jump*Math.PI)*10):0);
    const hurt=!motion.matches&&worldSeconds<explorer.hurtUntil;
    const skin=hurt?"#ff7770":"#bd9069",hair=hurt?"#8c292b":"#4f382b";
    const shirt=hurt?"#ec3636":"#4b9b99",trousers=hurt?"#a51e2a":"#4e547b";
    ctx.save();
    ctx.translate(Math.round(explorer.x)+14+(hurt?Math.round(Math.sin(worldSeconds*65)*2):0),0);
    ctx.scale(explorer.dir,1);
    drawSteve(block,py,hurt,6-(swing>0?2:0),6-(swing<0?2:0));
    drawPickaxe(py);
    ctx.restore();
  }

  /* Living world: animals, birds, bats, butterflies, leaves, rain */
  function groundAt(x) {
    const col = Math.floor(x / 16) * 16;
    return 202 + (col < 48 ? 0 : col < 112 ? -8 : col < 192 ? 0 : col < 256 ? 8 : 0);
  }
  const toneCache = {};
  function tone(hex) {
    if (!night) return hex;
    if (toneCache[hex]) return toneCache[hex];
    const n = parseInt(hex.slice(1), 16);
    const f = c => Math.round(c * .6).toString(16).padStart(2, "0");
    return (toneCache[hex] = "#" + f(n >> 16) + f((n >> 8) & 255) + f(n & 255));
  }
  const animals = [
    { type: "pig", sound: "OINK!", x: 78, tx: 78, dir: 1, wait: 1.5, min: 24, max: 150, speed: 13, hop: 0, moving: false },
    { type: "sheep", sound: "BAA!", x: 40, tx: 40, dir: -1, wait: 3, min: 16, max: 100, speed: 9, hop: 0, moving: false },
    { type: "chicken", sound: "BAWK!", x: 262, tx: 262, dir: -1, wait: 2, min: 196, max: 300, speed: 17, hop: 0, moving: false },
    { type: "chicken", sound: "BAWK!", x: 290, tx: 290, dir: 1, wait: 4, min: 196, max: 300, speed: 17, hop: 0, moving: false }
  ];
  const hearts = [];
  function updateAnimals(dt) {
    animals.forEach(a => {
      if (a.hop > 0) a.hop = Math.max(0, a.hop - dt * 2.2);
      const gap = a.tx - a.x;
      if (Math.abs(gap) > 1) {
        a.moving = true;
        a.dir = gap > 0 ? 1 : -1;
        a.x += Math.sign(gap) * Math.min(Math.abs(gap), a.speed * dt);
      } else {
        a.moving = false;
        a.wait -= dt;
        if (a.wait <= 0) { a.tx = a.min + Math.random() * (a.max - a.min); a.wait = 1.5 + Math.random() * 4; }
      }
    });
    for (let i = hearts.length - 1; i >= 0; i--) {
      hearts[i].y -= 16 * dt;
      hearts[i].life -= dt;
      if (hearts[i].life <= 0) hearts.splice(i, 1);
    }
  }
  function heart(x, y) {
    const c = "#ff5a7a";
    block(x + 1, y, 1, 1, c); block(x + 3, y, 1, 1, c);
    block(x, y + 1, 5, 1, c); block(x + 1, y + 2, 3, 1, c); block(x + 2, y + 3, 1, 1, c);
  }
  function drawAnimals(t) {
    animals.forEach((a, i) => {
      const gy = groundAt(a.x + 8);
      const hop = a.hop > 0 ? Math.round(Math.sin(a.hop * Math.PI) * 9) : 0;
      const step = a.moving ? Math.round(Math.abs(Math.sin(t * 9 + i))) : 0;
      const y = gy - hop - step;
      ctx.save();
      ctx.translate(Math.round(a.x) + 8, 0);
      ctx.scale(a.dir, 1);
      block(-8, gy, 16, 1, night ? "#00000040" : "#0000002a");
      if (a.type === "pig") {
        const leg = a.moving && Math.sin(t * 9 + i) > 0 ? 1 : 0;
        block(-7, y - 4, 2, 4 - leg, tone("#e08f8a")); block(-3, y - 4, 2, 3 + leg, tone("#e08f8a"));
        block(2, y - 4, 2, 4 - leg, tone("#e08f8a")); block(5, y - 4, 2, 3 + leg, tone("#e08f8a"));
        block(-8, y - 12, 15, 8, tone("#f2a9a3"));
        block(6, y - 14, 7, 7, tone("#f2a9a3"));
        block(12, y - 11, 2, 3, tone("#d97f7f"));
        block(9, y - 12, 1, 1, "#222");
        block(7, y - 16, 2, 2, tone("#e08f8a"));
        block(-9, y - 11, 1, 2, tone("#e08f8a"));
      } else if (a.type === "sheep") {
        const leg = a.moving && Math.sin(t * 7 + i) > 0 ? 1 : 0;
        block(-6, y - 4, 2, 4 - leg, tone("#5a5048")); block(-2, y - 4, 2, 3 + leg, tone("#5a5048"));
        block(2, y - 4, 2, 4 - leg, tone("#5a5048")); block(5, y - 4, 2, 3 + leg, tone("#5a5048"));
        block(-8, y - 13, 15, 10, tone("#ecEAE0".toLowerCase()));
        block(-8, y - 5, 15, 2, tone("#cfcdbf"));
        block(7, y - 12, 6, 6, tone("#5a5048"));
        block(7, y - 14, 5, 2, tone("#ecEAE0".toLowerCase()));
        block(10, y - 10, 1, 1, "#e8e8e8");
      } else {
        const peck = !a.moving && Math.floor(t * 2.5 + i * 3) % 3 === 0;
        const hy = peck ? 3 : 0, hx = peck ? 1 : 0;
        block(-1, y - 3, 1, 3, tone("#e3a33a")); block(2, y - 3, 1, 3, tone("#e3a33a"));
        block(-4, y - 8, 9, 5, tone("#f4f4f0"));
        block(-6, y - 10, 3, 4, tone("#e2e2dc"));
        block(3 + hx, y - 11 + hy, 4, 5, tone("#f4f4f0"));
        block(4 + hx, y - 13 + hy, 2, 2, tone("#d93a3a"));
        block(7 + hx, y - 9 + hy, 2, 2, tone("#f2b632"));
        block(5 + hx, y - 10 + hy, 1, 1, "#222");
      }
      ctx.restore();
    });
  }
  function drawSky(t) {
    if (!night) {
      for (let i = 0; i < 3; i++) {
        const x = ((t * (11 + i * 3) + i * 140) % 380) - 30;
        const y = 30 + i * 17 + Math.sin(t * 1.6 + i) * 3;
        const up = Math.floor(t * 5 + i) % 2 === 0;
        const c = "#2f4247";
        if (up) { block(x, y - 2, 2, 2, c); block(x + 4, y - 2, 2, 2, c); block(x + 2, y, 2, 2, c); }
        else { block(x, y + 1, 2, 2, c); block(x + 4, y + 1, 2, 2, c); block(x + 2, y, 2, 2, c); }
      }
    } else {
      for (let i = 0; i < 2; i++) {
        const x = 190 + Math.sin(t * .7 + i * 2.4) * 95;
        const y = 62 + Math.cos(t * 1.2 + i * 1.3) * 22;
        const up = Math.floor(t * 8 + i) % 2 === 0;
        const c = "#0d0a18";
        block(x + 2, y, 3, 3, c);
        if (up) { block(x - 2, y - 2, 4, 2, c); block(x + 5, y - 2, 4, 2, c); }
        else { block(x - 3, y + 1, 5, 2, c); block(x + 5, y + 1, 5, 2, c); }
        block(x + 2, y - 1, 1, 1, c); block(x + 4, y - 1, 1, 1, c);
      }
      const phase = (t % 11) / 11;
      if (t > 0 && phase < .1) {
        const k = phase / .1, x = 30 + k * 170, y = 8 + k * 70;
        ctx.globalAlpha = 1 - k * .5;
        block(x, y, 3, 2, "#fff6cc");
        ctx.globalAlpha = .45; block(x - 6, y - 3, 4, 1, "#fff6cc");
        ctx.globalAlpha = .25; block(x - 12, y - 6, 4, 1, "#fff6cc");
        ctx.globalAlpha = 1;
      }
    }
  }
  function raining(t) { return weather === "clear" ? false : weather !== "auto" ? true : (!night && t > 0 && (t % 60) > 44 && (t % 60) < 54); }
  function drawFx(t) {
    if (raining(t) && (t % 8) < .14) { ctx.globalAlpha = .45 * (1 - (t % 8) / .14); block(0, 0, 320, H, "#e8f0ff"); ctx.globalAlpha = 1; }
    // Torch beside the cabin door at night
    if (night) {
      const f = Math.floor(t * 8) % 2;
      ctx.globalAlpha = .18; block(184, 170, 22, 24, "#ffb347"); ctx.globalAlpha = 1;
      block(194, 184, 2, 8, "#6b4a2a");
      block(193, 180, 4, 4, f ? "#ffb347" : "#ff9a2e");
      block(194, 178 - f, 2, 3, "#ffe08a");
    }
    // Leaves drift from the trees
    for (let i = 0; i < 5; i++) {
      const k = (t * .1 + i * .21) % 1;
      const x = 66 + i * 14 + Math.sin(k * 12 + i) * 7 + k * 18;
      const y = 128 + k * 74;
      block(x, y, 2, 2, night ? "#2d5a3a" : (i % 2 ? "#6aa54c" : "#8cc060"));
    }
    // Butterflies
    if (!night && !raining(t)) {
      for (let i = 0; i < 3; i++) {
        const x = 40 + i * 90 + Math.sin(t * .7 + i * 2) * 36;
        const y = 168 + Math.cos(t * 1.1 + i * 2.3) * 14 - i * 4;
        const open = Math.floor(t * 7 + i) % 2 === 0;
        const c = ["#f7a8c8", "#ffd45e", "#8fc8ff"][i];
        block(x, y, 1, 2, "#333");
        if (open) { block(x - 2, y - 1, 2, 2, c); block(x + 1, y - 1, 2, 2, c); }
        else { block(x - 1, y, 1, 2, c); block(x + 1, y, 1, 2, c); }
      }
    }
    // Hearts from tapped animals
    hearts.forEach(h => { ctx.globalAlpha = Math.min(1, h.life * 1.5); heart(Math.round(h.x), Math.round(h.y)); });
    ctx.globalAlpha = 1;
    // Rain shower
    if (raining(t)) {
      ctx.fillStyle = "#2c3e5030";
      ctx.fillRect(0, 0, 320, H);
      ctx.globalAlpha = .65;
      for (let i = 0; i < 46; i++) {
        const x = (i * 53 + t * 24) % 320;
        const y = (i * 97 + t * 230) % H;
        block(x, y, 1, 5, "#d4e8ff");
      }
      ctx.globalAlpha = 1;
    }
  }


  /* Minecraft-styled surface details, morning bee and underground cutaway. */
  function beeCanFly(isNight,isRaining) { return !isNight&&!isRaining; }
  function drawWorldExtras(t) {
    [[11,"#bd493f"],[248,"#90633e"]].forEach(([x,cap])=>{
      const y=groundAt(x);
      block(x+4,y-7,3,7,"#e7d4b4");
      block(x+1,y-11,9,4,cap);
      block(x+3,y-13,5,2,cap);
      block(x+3,y-10,2,2,"#fff1dc");
      block(x+7,y-12,2,2,"#fff1dc");
    });
    if(beeCanFly(night,raining(t))) {
      const x=Math.round(113+Math.sin(t*.55)*19),y=Math.round(103+Math.sin(t*2.2)*5);
      block(x,y,14,8,"#dfad34");
      block(x+2,y+1,4,7,"#322d25");
      block(x+9,y+1,3,7,"#322d25");
      block(x+12,y+2,2,2,"#ffedac");
      block(x+13,y+3,1,1,"#191b1e");
      block(x+2,y-5-Math.round(Math.sin(t*13)),5,5,"#e8f6ff");
      block(x+8,y-6+Math.round(Math.sin(t*13)),5,5,"#e8f6ff");
    }
  }

  /* Underground: grass block, 3 dirt blocks, then 16px stone blocks with a blocky cave and coal */
  const H = 336, BS = 16, ROW0 = 256, CAVE_FLOOR = 320;
  function h2(a, b) { let n = (a * 374761393 + b * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
  const CAVE_MAP = { 1: "..XXXXX...", 2: ".XXXXXXXX.", 3: ".XXXXXXXXX" };  // rows from y=256, first column = block 9
  function inCave(x, y) {
    const m = CAVE_MAP[Math.floor((y - ROW0) / BS)], c = Math.floor(x / BS) - 9;
    return !!m && c >= 0 && c < m.length && m[c] === "X";
  }
  const groundCache = {};
  function getGround() {
    const k = night ? 1 : 0;
    if (groundCache[k]) return groundCache[k];
    const cv = document.createElement("canvas"); cv.width = 320; cv.height = H;
    const g = cv.getContext("2d");
    const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const P = a => a.map(tone);
    const dirt = P(["#826042","#7c5b3f","#876647","#785a3e"]), rock = P(["#7b7b7b","#767676","#808080","#727272"]);
    const wall = P(["#3a3a3a","#343434","#404040","#2e2e2e"]), grass = P(["#79c05a","#6fb552","#86cc62","#5fa347"]);
    const pk = (p, r) => p[r < .4 ? 0 : r < .7 ? 1 : r < .88 ? 2 : 3];
    for (let x = 0; x < 320; x += 2) {
      const g0 = groundAt(x), stoneAt = g0 + 48;
      for (let y = g0; y < H; y += 2) {
        const r = h2(x >> 2, y >> 2), d = y - g0;
        let c;
        if (y >= ROW0 && inCave(x, y)) c = pk(wall, r);
        else if (d < 4) c = pk(grass, r);
        else if (d < 16) c = d < 8 && r < .45 ? pk(grass, r * 2) : pk(dirt, r);
        else c = y >= stoneAt ? pk(rock, r) : pk(dirt, r);
        px(x, y, 2, 2, c);
      }
    }
    for (let bx = 0; bx < 20; bx++) for (let r = 0; r < 5; r++) {
      if (inCave(bx * BS + 1, ROW0 + r * BS + 1)) continue;
      px(bx * BS, ROW0 + r * BS, BS, 1, "#00000018"); px(bx * BS, ROW0 + r * BS, 1, BS, "#00000018");
    }
    const coal = (bx, r) => {
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) px(bx * BS + i * 2, ROW0 + r * BS + j * 2, 2, 2, pk(rock, h2(bx * 9 + i, r * 7 + j)));
      [[1,1],[2,1],[1,2],[5,1],[5,2],[6,2],[3,4],[4,4],[3,5],[1,6],[2,6],[6,5],[6,6]].forEach(([i, j]) => px(bx * BS + i * 2, ROW0 + r * BS + j * 2, 2, 2, "#1c1c1c"));
      [[1,1],[5,1],[3,4],[6,5]].forEach(([i, j]) => px(bx * BS + i * 2, ROW0 + r * BS + j * 2, 1, 1, "#4a4a4a"));
    };
    [[4,1],[5,2],[7,3],[13,0],[19,2],[18,1],[2,3]].forEach(([bx, r]) => coal(bx, r));
    return (groundCache[k] = cv);
  }

  /* Zombie villager: shambles around the cave with arms out */
  const zv = { x: 205, dir: 1, tx: 205, wait: 1, t: 0, moving: false };
  function updateZombie(dt) {
    zv.t += dt;
    const gap = zv.tx - zv.x;
    if (Math.abs(gap) > .5) { zv.moving = true; zv.dir = gap > 0 ? 1 : -1; zv.x += Math.sign(gap) * Math.min(Math.abs(gap), 12 * dt); }
    else { zv.moving = false; zv.wait -= dt; if (zv.wait <= 0) { zv.tx = 194 + Math.random() * 34; zv.wait = .6 + Math.random() * 2; } }
  }
  function drawZombieVillager() {
    const fx = Math.round(zv.x), fy = CAVE_FLOOR, w = zv.moving ? Math.sin(zv.t * 6) : 0;
    const sw = Math.round(w * 3), by = fy - (zv.moving ? Math.round(Math.abs(w)) : 0);
    const arm = Math.round(Math.sin(zv.t * 3.1)), hd = zv.moving ? 0 : Math.round(Math.sin(zv.t * 1.3) * .6) + 1, T = tone;
    ctx.save(); ctx.translate(fx, 0); ctx.scale(zv.dir, 1);
    block(2, by - 24 + arm, 13, 4, T("#4a7a40"));
    [[-sw, w < -.5 ? 2 : 0, "#3f352b"], [sw, w > .5 ? 2 : 0, "#52463a"]].forEach(([o, lift, col]) => {
      block(-2 + o, by - 12, 4, 12 - lift, T(col));
      block(-2 + o, by - 3 - lift, 5, 3, T("#262626"));
    });
    block(-4, by - 24, 8, 18, T("#6b5239"));
    block(-4, by - 24, 8, 3, T("#7b6244"));
    block(-4, by - 14, 8, 2, T("#3a2c1e"));
    block(-4, by - 8, 8, 2, T("#4a3926"));
    block(-4, by - 6, 2, 2, T("#4a3926")); block(0, by - 6, 3, 2, T("#4a3926"));
    block(-4, by - 34 + hd, 8, 10, T("#6fa05f"));
    block(-4, by - 34 + hd, 8, 2, T("#4f7d45"));
    block(4, by - 30 + hd, 2, 5, T("#4f8a46"));
    block(0, by - 31 + hd, 4, 1, "#26301f");
    block(1, by - 29 + hd, 2, 2, "#f0f0e0"); block(2, by - 29 + hd, 1, 2, "#9b1e1e");
    block(0, by - 25 + hd, 4, 1, T("#3f6a36"));
    block(3, by - 22 + arm, 12, 4, T("#78aa69"));
    block(3, by - 22 + arm, 4, 4, T("#6b5239"));
    block(13, by - 22 + arm, 2, 4, T("#5f8f52"));
    ctx.restore();
  }
  function drawUndergroundCave(t) {
    const tx = 168, ty = CAVE_FLOOR, f = Math.floor(t * 8) % 3, lx = tx, ly = ty - 10, R = 64;
    for (let y = ly - R; y <= ly + R; y += 4) for (let x = lx - R; x <= lx + R; x += 4) {
      if (!inCave(x, y)) continue;
      const d = Math.hypot(x - lx, y - ly) / R;
      if (d >= 1) continue;
      ctx.globalAlpha = Math.ceil((1 - d) * 4) / 4 * (.2 + (f === 0 ? .04 : 0));
      block(x, y, 4, 4, "#ffb84d");
    }
    ctx.globalAlpha = 1;
    block(tx - 1, ty - 10, 2, 10, "#79502c");
    block(tx - 2, ty - 15, 4, 5, f === 0 ? "#f6ad30" : "#f8c048");
    block(tx - 1, ty - 18 - (f === 2 ? 1 : 0), 2, 4, "#ffe891");
    drawZombieVillager();
  }

  /* Creeper: real proportions (8 head, 8x12 body, two 4x6 legs), mottled texture, swells on fuse */
  let creeperMoving = false, creeperWalk = 0;
  const CREEPER_S = 1;
  const CREEPER_PAL = ["#55b043","#479a37","#68c553"];
  const CREEPER_FACE = ["........","........",".XX..XX.",".XX..XX.","...XX...","..XXXX..","..XXXX..","..X..X.."];
  function texel(x, y, i, j, S, c) {
    const x0 = Math.round(x + i * S), y0 = Math.round(y + j * S);
    block(x0, y0, Math.round(x + (i + 1) * S) - x0, Math.round(y + (j + 1) * S) - y0, c);
  }
  function creeperSprite(S, step, flash) {
    const col = (i, j, s) => {
      if (flash) return (i + j) % 2 ? "#ffffff" : "#dff3d6";
      const r = h2((i >> 1) + s * 17, (j >> 1) + s * 29);
      return tone(CREEPER_PAL[r < .16 ? 1 : r > .92 ? 2 : 0]);
    };
    const part = (ox, oy, tw, th, s) => { for (let j = 0; j < th; j++) for (let i = 0; i < tw; i++) texel(ox, oy, i, j, S, col(i, j, s)); };
    part(-4 * S, -9 * S - (step === 0 ? S : 0), 4, 9, 3);
    part(0, -9 * S - (step === 1 ? S : 0), 4, 9, 4);
    part(-4 * S, -17 * S, 8, 8, 1);
    part(-4 * S, -25 * S, 8, 8, 2);
    CREEPER_FACE.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === "X") texel(-4 * S, -25 * S, i, j, S, flash ? "#7d9b79" : "#0b140c"); }));
  }
  function drawCreeper(phase) {
    if (phase.stage !== "approach" && phase.stage !== "fuse") return;
    const fuse = phase.stage === "fuse", cx = Math.round(creeperX + 4), fy = groundAt(cx);
    const flash = fuse && Math.floor(phase.age * 9) % 2 === 0;
    const swell = fuse ? Math.min(1, phase.progress * 1.2) : 0;
    block(cx - 6, fy, 12, 2, night ? "#00000040" : "#0000002a");
    ctx.save();
    ctx.translate(cx + (fuse ? Math.round(Math.sin(worldSeconds * 60)) : 0), fy);
    ctx.scale(1 + swell * .26, 1 + swell * .14);
    creeperSprite(CREEPER_S, fuse || !creeperMoving ? -1 : Math.floor(creeperWalk / 9.4) % 2, flash);
    ctx.restore();
  }

  /* Explosion: blocky crater cut out of the ground, white puff, smoke and flying blocks */
  function craterShape(phase) {
    if (dim !== "over" || !["blast","crater","recover"].includes(phase.stage)) return null;
    return { c: Math.round(creeperTarget + 4), k: phase.stage === "recover" ? 1 - phase.progress : 1 };
  }
  function craterDepthAt(x) {
    const cr = craterShape(creeperPhaseAt(worldSeconds));
    if (!cr) return 0;
    const R = 40 * cr.k, dx = Math.abs(x - cr.c);
    if (dx >= R || R < 6) return 0;
    return Math.round(Math.sqrt(1 - (dx / R) ** 2) * 32 * cr.k / 16) * 16;
  }
  function drawGround(phase) {
    const gc = getGround();
    if (!craterShape(phase)) { ctx.drawImage(gc, 0, 0); return; }
    for (let x = 0; x < 320; x += 16) {
      const d = craterDepthAt(x + 8), y0 = d ? groundAt(x) + d : 0;
      ctx.drawImage(gc, x, y0, 16, H - y0, x, y0, 16, H - y0);
    }
  }
  function drawCreeperCrater(phase) {
    if (!craterShape(phase)) return;
    for (let x = 0; x < 320; x += 16) {
      const d = craterDepthAt(x + 8);
      if (!d) continue;
      const y0 = groundAt(x) + d;
      block(x, y0, 16, 3, "#00000055");
      for (let i = 0; i < 4; i++) block(x + (i * 5) % 13, y0 + 4 + (i * 3) % 9, 3, 2, "#1a120d");
    }
  }
  function drawCreeperBlast(phase) {
    if (phase.stage !== "blast") return;
    const cx = Math.round(creeperTarget + 4), cy = groundAt(cx) - 14, p = phase.progress, a = phase.age;
    const tones = ["#ffffff","#f1efe6","#d9d6cc","#aeaba2","#7c7a75","#4d4c4a"], ti = Math.min(4, Math.floor(p * 6));
    ctx.globalAlpha = Math.max(0, 1 - p * p);
    for (let i = 0; i < 9; i++) {
      const ang = i * 2.4, dist = i ? 8 + p * (20 + (i % 3) * 9) : 0, sz = (i ? 11 : 22) + p * 20 + (i % 2) * 5;
      block(cx + Math.cos(ang) * dist - sz / 2, cy + Math.sin(ang) * dist * .8 - sz / 2, sz, sz, tones[ti + (i % 2)]);
    }
    ctx.globalAlpha = Math.max(0, .85 - p);
    for (let i = 0; i < 10; i++)
      block(cx + (h2(i, 3) - .5) * 70 * (.3 + p), cy - p * (20 + h2(i, 5) * 34) - h2(i, 7) * 10, 6, 6, i % 3 ? "#5a5958" : "#3a3938");
    ctx.globalAlpha = Math.max(0, 1 - Math.max(0, p - .6) * 2.5);
    for (let i = 0; i < 16; i++)
      block(cx + (h2(i, 11) - .5) * 150 * a, cy + 10 - (70 + h2(i, 13) * 90) * a + 190 * a * a, 4, 4, ["#866346","#6b4a31","#8ab450","#7b7b7b"][i % 4]);
    ctx.globalAlpha = 1;
    if (a < .1) { ctx.globalAlpha = .3 * (1 - a / .1); block(0, 0, 320, H, "#ffffff"); ctx.globalAlpha = 1; }
  }

  /* Pickaxe: diagonal handle with a curved diamond head */
  const PICK = (() => {
    const m = new Map(), put = (x, y, c) => m.set(x + "," + y, [x, y, c]);
    for (let a = -30; a <= 120; a += 4) {
      const r = a * Math.PI / 180;
      put(Math.round(5 + 6 * Math.cos(r)), Math.round(6 - 6 * Math.sin(r)), a > 85 || a < 0 ? "#16808a" : "#2bb5b0");
      put(Math.round(5 + 4.6 * Math.cos(r)), Math.round(6 - 4.6 * Math.sin(r)), "#7ff0e8");
    }
    for (let x = 0; x <= 8; x++) { put(x + 1, 11 - x, "#5a4128"); put(x, 11 - x, "#87653d"); }
    return [...m.values()];
  })();
  function drawPickaxe(py) { PICK.forEach(([x, y, c]) => block(3 + x, py + 9 + y, 1, 1, c)); }

  /* Nether portal and the Nether */
  let dim = "over", portalFade = 0;
  const PORTAL_X = 120;
  function drawPortal(t) {
    const x = PORTAL_X, y = 162;
    ctx.globalAlpha = .16; block(x - 10, y - 8, 52, 56, "#a24df0"); ctx.globalAlpha = 1;
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) {
      if (!(i === 0 || i === 3 || j === 0 || j === 4)) continue;
      for (let q = 0; q < 4; q++) block(x + i * 8 + (q & 1) * 4, y + j * 8 + (q >> 1) * 4, 4, 4, ["#1a1226","#2a1d42","#150e20","#3a2a5a"][Math.floor(h2(i * 5 + q, j * 3) * 4)]);
    }
    for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) {
      const v = Math.sin(t * 2.2 + i * 1.3 + j * .9) + Math.sin(t * 1.4 - j * 1.7 + i);
      block(x + 8 + i * 4, y + 8 + j * 4, 4, 4, v > 1 ? "#d9a0ff" : v > .2 ? "#a24df0" : v > -.8 ? "#7a2fd0" : "#5b1fa8");
    }
    for (let i = 0; i < 4; i++) block(x + 10 + ((i * 7) % 12), y + 36 - ((t * .5 + i * .27) % 1) * 28, 2, 2, "#e3b8ff");
  }
  /* Nether: textured netherrack and nylium, ores, a brick fortress and layered fog, all cached once */
  const NR = ["#6e2f2f","#5e2626","#7a3636","#4f1f1f"];
  let netherCache = null;
  function netherGround(x) {
    x = Math.max(0, Math.min(319, x));
    if (x >= 168) return 186;
    if (x >= 160) return 194;
    if (x >= 100) return 202;
    const w = Math.min(1, (100 - x) / 40);
    return 202 + Math.round((Math.sin(x * .05 + 1) * 24 + Math.sin(x * .14) * 8 - 6) * w / 8) * 8;
  }
  function netherGroundSmooth(x) {
    const c = x / 8 - .5, i = Math.floor(c), f = c - i, a = netherGround(i * 8 + 4), b = netherGround((i + 1) * 8 + 4);
    return a + (b - a) * f;
  }
  function buildNether() {
    const cv = document.createElement("canvas"); cv.width = 320; cv.height = H;
    const g = cv.getContext("2d");
    const px = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const pk = (p, r) => p[Math.min(p.length - 1, Math.floor(r * p.length))];
    const lerp = (a, b, k) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); return "#" + [16, 8, 0].map(s => Math.round(((A >> s) & 255) * (1 - k) + ((B >> s) & 255) * k).toString(16).padStart(2, "0")).join(""); };
    for (let y = 0; y < 204; y += 4) px(0, y, 320, 4, lerp("#1a0406", "#7a2a1c", y / 204));
    const hills = (base, amp, seed, c) => {
      for (let x = 0; x < 320; x += 2) {
        const top = Math.round(base + Math.sin(x * .02 + seed) * amp + Math.sin(x * .057 + seed * 2) * amp * .5);
        for (let y = top; y < 204; y += 2) { const r = h2(x >> 1, y >> 1); px(x, y, 2, 2, y < top + 4 ? lerp(c, "#7a2a1c", .3) : r < .15 ? lerp(c, "#000000", .25) : c); }
      }
    };
    hills(112, 20, 3, "#2a0b0d");
    [[34,70],[84,56],[170,78],[226,60],[300,66]].forEach(([x, h]) => { for (let y = 190 - h; y < 190; y += 2) for (let i = 0; i < 8; i += 2) px(x + i, y + (i === 0 || i === 6 ? 4 : 0), 2, 2, h2(x + i, y) < .3 ? "#33313b" : "#26242c"); });
    hills(142, 16, 7, "#3a1315"); hills(172, 10, 11, "#4b1a19");
    for (let x = 0; x < 320; x += 2) {
      const len = 16 + Math.floor(h2(x >> 3, 1) * 6) * 8 - (x % 8 < 2 || x % 8 > 5 ? 6 : 0);
      for (let y = 0; y < len; y += 2) px(x, y, 2, 2, pk(NR, h2(x >> 1, y >> 1)));
    }
    [[40,20],[150,28],[250,20]].forEach(([x, y]) => [[0,0],[8,0],[16,0],[4,8],[12,8],[8,16]].forEach(([dx, dy]) => { for (let j = 0; j < 8; j += 2) for (let i = 0; i < 8; i += 2) px(x + dx + i, y + dy + j, 2, 2, pk(["#f2c869","#ffe9a0","#d9a94a","#fff2c0"], h2(x + dx + i, y + dy + j))); }));
    g.save(); g.translate(0, -16);
    const BR = ["#2c1519","#351a1f","#25121a","#3d2329"];
    const brick = (x, y, w, h) => {
      for (let j = y; j < y + h; j += 2) for (let i = x; i < x + w; i += 2) px(i, j, 2, 2, pk(BR, h2(i >> 1, j >> 1)));
      for (let j = y, r = 0; j < y + h; j += 8, r++) { px(x, j, w, 1, "#1a0b0f"); for (let i = x + (r % 2) * 8; i < x + w; i += 16) px(i, j, 1, 8, "#1a0b0f"); }
    };
    brick(190, 146, 130, 56); brick(186, 140, 134, 6); brick(150, 168, 40, 6);
    [158, 178].forEach(x => { brick(x, 174, 6, 44); });
    brick(210, 112, 22, 34); for (let x = 210; x < 232; x += 10) brick(x, 104, 6, 8);
    brick(286, 92, 34, 54); for (let x = 286; x < 320; x += 10) brick(x, 84, 6, 8);
    for (let x = 150; x < 320; x += 6) px(x, x < 190 ? 158 : 130, 2, 10, "#4a2a2f");
    px(150, 162, 40, 2, "#4a2a2f"); px(190, 134, 130, 2, "#4a2a2f");
    px(298, 106, 4, 10, "#ff8a1f"); px(218, 124, 4, 8, "#ff8a1f"); [[246,158],[278,158]].forEach(([x, y]) => px(x, y, 4, 8, "#120a0d"));
    [206, 238, 270].forEach(x => { px(x, 178, 16, 24, "#0d0609"); px(x + 3, 174, 10, 4, "#0d0609"); px(x + 2, 188, 12, 14, "#170c10"); });
    g.restore();
    for (let x = 0; x < 320; x += 2) for (let y = netherGround(x); y < 298; y += 2) {
      const d = y - netherGround(x), r = h2(x >> 1, y >> 1);
      let c;
      if (x >= 200 && x < 232 && d < 16) c = pk(["#5a4636","#4d3a2c","#66503e","#3e2e22"], r);
      else if (d < 4) c = pk(["#a22b3b","#8d2232","#b53345","#7a1c2b"], r);
      else if (d < 8 && h2(x >> 2, 2) < .4) c = "#7a1c2b";
      else c = lerp(pk(NR, r), "#2a0e0f", Math.min(.55, d / 190));
      px(x, y, 2, 2, c);
    }
    for (let x = 0; x < 320; x += 2) { const gy = netherGround(x); for (let y = gy + 4; y < 298; y += 2) { if (x % 16 === 0) px(x, y, 1, 2, "#00000018"); if ((y - 202) % 16 === 0) px(x, y, 2, 1, "#00000018"); } }
    px(206, 194, 2, 2, "#2a1d14"); px(214, 196, 2, 2, "#2a1d14"); px(222, 194, 2, 2, "#2a1d14"); px(218, 200, 4, 1, "#2a1d14");
    const ore = (bx, r, cols, pts) => pts.forEach(([i, j], n) => { const X = bx * 16 + i * 2, Y = 202 + r * 16 + j * 2; if (Y >= netherGround(X) + 4) px(X, Y, 2, 2, cols[n % cols.length]); });
    const Q = [["#e8e0d0","#f4ecdc"], [[2,2],[3,2],[3,3],[6,5],[7,5],[7,6],[5,1],[1,5]]], G = [["#f2c53a","#fff0a0"], [[1,1],[2,1],[5,3],[6,3],[2,6],[3,6],[6,6]]];
    [[2,1,Q],[6,2,Q],[11,1,G],[9,3,Q],[15,2,G],[4,4,Q],[13,4,Q],[18,3,G]].forEach(([bx, r, o]) => ore(bx, r, o[0], o[1]));
    for (const bx of [1, 4, 7, 9, 12, 15, 18]) {
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) px(bx * 16 + i * 2, 282 + j * 2, 2, 2, pk(["#3a1414","#4a1c18","#2c0e0e"], h2(bx * 7 + i, j)));
      ore(bx, 5, ["#ff7a1a"], [[1,2],[2,2],[3,2],[3,3],[5,4],[6,4],[6,5],[2,6],[3,6],[4,6]]); ore(bx, 5, ["#ffd04a"], [[3,2],[6,4]]);
    }
    return cv;
  }
  function netherFire(t, x, c1, c2, k) {
    const B = Math.round(netherGroundSmooth(x + 6)) - 12;
    for (let i = 0; i < 3; i++) { const f = Math.floor(t * 8 + i + k) % 2; block(x + i * 5, B - f * 2 - (i === 1 ? 4 : 0), 4, 12 + f * 2, i === 1 ? c2 : c1); }
  }
  function netherFungus(x, h, stem, cap, cap2, glow) {
    const B = Math.round(netherGroundSmooth(x + 3));
    block(x, B - h, 6, h, stem); block(x + 4, B - h, 2, h, "#00000033");
    [[-16, 6, 38],[-12, 12, 30],[-6, 16, 18]].forEach(([dx, up, w]) => { for (let i = 0; i < w; i += 4) block(x + dx + i, B - h - up, 4, 6, h2(x + i, up) < .35 ? cap2 : cap); });
    [[-10, 0],[4, 2],[12, -1]].forEach(([dx, dy]) => { ctx.globalAlpha = .14; block(x + dx - 4, B - h + dy - 2, 12, 12, glow); ctx.globalAlpha = 1; block(x + dx, B - h + dy, 4, 4, glow); });
    [-14, -6, 8, 16].forEach((dx, i) => { block(x + dx, B - h - 2, 2, 8 + (i % 2) * 8, cap); block(x + dx, B - h + 6 + (i % 2) * 8, 2, 2, glow); });
  }
  function renderNether(t) {
    if (!netherCache) netherCache = buildNether();
    ctx.save();
    ctx.drawImage(netherCache, 0, 0);
    for (let y = 298; y < H; y += 4) for (let x = 0; x < 320; x += 4) {
      const f = Math.sin(t * 1.2 + x * .07 + y * .13) + Math.sin(t * .8 - x * .045 + y * .09 + 2) + (h2(x >> 2, y >> 2) - .5) * .8;
      block(x, y, 4, 4, f > 1.1 ? "#ffe066" : f > .45 ? "#ffb42a" : f > -.3 ? "#f5740e" : f > -1 ? "#d94a0a" : "#a83208");
    }
    ctx.globalAlpha = .14; block(0, 262, 320, 36, "#ff6a10"); ctx.globalAlpha = .08; block(0, 226, 320, 36, "#ff6a10");
    [[40,20],[150,28],[250,20]].forEach(([x, y], k) => { ctx.globalAlpha = .1 + Math.sin(t * 2 + k) * .03; block(x - 14, y - 6, 56, 48, "#f2c869"); ctx.globalAlpha = .08; block(x - 26, y - 10, 80, 64, "#f2c869"); });
    ctx.globalAlpha = .14; block(288, 84, 26, 26, "#ff8a1f"); ctx.globalAlpha = 1;
    [24, 176].forEach((x, k) => {
      for (let y = 24; y < 176; y += 4) { const f = Math.floor(y / 4 + t * 10 + k * 3) % 3; block(x, y, 8, 4, f === 0 ? "#ffb42a" : f === 1 ? "#f5740e" : "#d94a0a"); block(x + 3, y, 2, 4, f === 0 ? "#ffe066" : "#ffb42a"); }
      ctx.globalAlpha = .25; block(x - 14, 160, 36, 20, "#ff7a1a"); ctx.globalAlpha = 1;
      block(x - 6, 176, 20, 6, "#f5740e"); block(x - 2, 178, 12, 2, "#ffe066");
    });
    const gx = ((t * 7) % 420) - 70, gy = 70 + Math.sin(t * .8) * 8, w = Math.round(Math.sin(t * 3));
    block(gx, gy, 32, 32, "#f4f4f4"); block(gx + 28, gy, 4, 32, "#dcdcdc"); block(gx, gy + 28, 32, 4, "#dcdcdc");
    block(gx + 6, gy + 13, 8, 2, "#3a3a3a"); block(gx + 18, gy + 13, 8, 2, "#3a3a3a"); block(gx + 12, gy + 22, 8, 5, "#9a9a9a");
    [[2,5],[8,11],[14,7],[20,11],[26,6]].forEach(([dx, l], i) => block(gx + dx, gy + 32, 3, l + (i % 2 ? w : -w) * 2, "#e6e6e6"));
    netherFire(t, 64, "#ff8a1f", "#ffd04a", 0); netherFire(t, 210, "#1a8fd9", "#9af0ff", 1);
    netherFungus(22, 30, "#7a2b3e", "#a02844", "#7d1f36", "#f6c15a"); netherFungus(62, 26, "#1b6b6a", "#2bb5aa", "#1d8a82", "#f6c15a"); netherFungus(96, 24, "#7a2b3e", "#a02844", "#7d1f36", "#f6c15a");
    [14, 48, 150, 190].forEach(x => { const B = Math.round(netherGroundSmooth(x + 3)); block(x, B - 6, 6, 6, "#9c1f2e"); block(x + 1, B - 8, 2, 2, "#c8344f"); block(x + 4, B - 10, 2, 4, "#7a1c2b"); });
    const mh = Math.abs(Math.sin(t * 2.4)), mx = 40 + Math.sin(t * .4) * 20, my = Math.round(netherGroundSmooth(mx + 7)) - 14 - Math.round(mh * 16);
    block(mx, my, 14, 14, "#3a1a1a"); block(mx + 1, my + 1, 12, 12, "#5a2418"); block(mx + 3, my + 5, 8, 2, "#ff7a1a"); block(mx + 3, my + 9, 8, 2, "#ff7a1a"); block(mx + 3, my + 3, 2, 2, "#ffd04a"); block(mx + 9, my + 3, 2, 2, "#ffd04a");
    const px_ = 235 + Math.sin(t * .3) * 45, pd = Math.cos(t * .3) >= 0 ? 1 : -1, ps = Math.round(Math.sin(t * 5));
    ctx.save(); ctx.translate(Math.round(px_), Math.round(netherGroundSmooth(px_)) - 202); ctx.scale(pd, 1);
    block(-5, 194, 5, 8 - (ps > 0 ? 2 : 0), "#6b3a36"); block(1, 194, 5, 8 - (ps < 0 ? 2 : 0), "#5a2f2b");
    block(-6, 183, 12, 11, "#8a4f4a"); block(-6, 191, 12, 3, "#4a3322"); block(-6, 183, 12, 2, "#f2c53a");
    block(4, 185, 10, 4, "#c97f78"); block(11, 179, 3, 12, "#f2c53a"); block(9, 183, 7, 2, "#c9a02a");
    block(-5, 173, 10, 10, "#c97f78"); block(-5, 173, 4, 3, "#6f8f58"); block(5, 177, 4, 4, "#b36a64"); block(7, 178, 1, 1, "#4a1a18"); block(7, 181, 1, 2, "#ffffff");
    block(-8, 174, 3, 4, "#a85f5a"); block(2, 176, 2, 2, "#2a1a18");
    ctx.restore();
    const sx = 120 + Math.sin(t * .25) * 80, sy = 290 + Math.round(Math.sin(t * 2));
    block(sx, sy, 16, 8, "#b3342f"); block(sx, sy, 16, 2, "#d9503f"); block(sx + 2, sy + 8, 2, 8, "#8a2420"); block(sx + 12, sy + 8, 2, 8, "#8a2420");
    block(sx - 2, sy + 2, 2, 4, "#e8a03a"); block(sx + 3, sy - 2, 2, 2, "#e8a03a"); block(sx + 9, sy - 2, 2, 2, "#e8a03a"); block(sx + 13, sy + 3, 2, 2, "#2a1a18");
    const bx = 250 + Math.sin(t * .7) * 30, by = 96 + Math.sin(t * 1.3) * 8;
    ctx.globalAlpha = .18; block(bx - 8, by - 6, 26, 36, "#ff8a1f"); ctx.globalAlpha = 1;
    for (let i = 0; i < 4; i++) { const a = t * 3 + i * Math.PI / 2, z = Math.sin(a); block(bx + 4 + Math.cos(a) * 11, by + 12 + (i % 2) * 6 + z * 2, 3, 9, z > 0 ? "#ffd04a" : "#c8921a"); }
    block(bx, by, 10, 10, "#e9a82e"); block(bx, by, 10, 2, "#ffd04a"); block(bx + 2, by + 4, 2, 2, "#2a1a08"); block(bx + 6, by + 4, 2, 2, "#2a1a08"); block(bx + 3, by + 7, 4, 1, "#2a1a08");
    drawPortal(t);
    for (let i = 0; i < 24; i++) { const k = (t * .05 + i * .043) % 1; ctx.globalAlpha = .55; block((i * 47 + Math.sin(t * .8 + i) * 10 + 320) % 320, k * 300, i % 3 ? 1 : 2, i % 3 ? 1 : 2, "#c4b8b4"); }
    for (let i = 0; i < 16; i++) { const k = (t * .12 + i * .13) % 1; ctx.globalAlpha = 1 - k; block((i * 61 + Math.sin(t + i) * 8 + 320) % 320, 290 - k * 270, 2, 2, "#ffb347"); }
    ctx.globalAlpha = 1;
    drawExplorer(t);
    [[0,.24],[8,.14],[18,.07]].forEach(([d, a]) => { ctx.globalAlpha = a; block(d, 0, 12, H, "#000"); block(308 - d, 0, 12, H, "#000"); block(0, d, 320, 12, "#000"); });
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  function portalOverlay(t) {
    if (portalFade <= 0) return;
    ctx.globalAlpha = Math.min(1, portalFade * 1.2);
    for (let y = 0; y < H; y += 8) for (let x = 0; x < 320; x += 8) {
      const v = Math.sin(x * .05 + t * 3 + y * .04) + h2(x, y);
      block(x, y, 8, 8, v > 1.2 ? "#c47aff" : v > .4 ? "#8f3fe0" : "#6a24b8");
    }
    ctx.globalAlpha = 1;
  }
  function enterPortal() {
    dim = dim === "over" ? "nether" : "over";
    explorer.x = explorer.tx = PORTAL_X + 34; explorer.goal = ""; explorer.dir = 1; explorer.wait = 2;
    portalFade = motion.matches ? 0 : 1;
    flashHud(dim === "nether" ? "ENTERING THE NETHER..." : "BACK IN THE OVERWORLD");
    if (motion.matches) render(performance.now());
  }

  function render(time) {
    const t = motion.matches ? 0 : time / 1000;
    if (dim === "nether") { renderNether(t); portalOverlay(t); return; }
    const creeperPhase = creeperPhaseAt(worldSeconds);
    ctx.save();
    if(creeperPhase.stage==="blast"&&creeperPhase.age<.55){
      const shake=2*(1-creeperPhase.age/.55);
      ctx.translate(Math.round(Math.sin(worldSeconds*90)*shake),
        Math.round(Math.cos(worldSeconds*78)*shake));
    }
    block(-4, -4, 328, H + 8, night ? "#182b43" : "#94c5bc");
    if (night) {
      for (let i = 0; i < 31; i++) {
        ctx.globalAlpha = .45 + Math.sin(t * 1.3 + i) * .25;
        block((i * 83 + 17) % 320, (i * 37 + 11) % 123, 2, 2, "#f8f0c8");
      }
      ctx.globalAlpha = 1;
      block(247, 29, 25, 25, "#e9ecd2");
      block(255, 25, 21, 21, "#182b43");
    } else {
      block(240, 25, 31, 31, "#e6e9b0");
      block(245, 30, 21, 21, "#fff0b7");
    }
    cloud(((t * 3 + 38) % 410) - 45, 49, 1);
    cloud(((t * 2 + 175) % 430) - 45, 82, .7);
    cloud(((t * 2.5 + 306) % 440) - 45, 40, .8);
    drawSky(t);
    terrain(140, night ? "#2b4550" : "#719e83", 1);
    terrain(166, night ? "#2b5144" : "#648e61", 3);
    tree(18, 131, .8);
    tree(269, 116, 1.1);
    drawGround(creeperPhase);
    drawWorldExtras(t);
    drawPortal(t);
    drawUndergroundCave(t);
    drawCreeperCrater(creeperPhase);
    block(180, 159, 58, 46, night ? "#806345" : "#b4905b");
    for (let y = 164; y < 203; y += 9) block(180, y, 58, 2, night ? "#5f4b39" : "#8c693f");
    block(173, 151, 72, 9, night ? "#473c35" : "#66503a");
    block(180, 143, 58, 8, night ? "#514137" : "#795b3d");
    block(188, 135, 42, 8, night ? "#5b483b" : "#8b6945");
    block(197, 127, 24, 8, night ? "#65503f" : "#a37b50");
    block(224, 126, 7, 18, "#726a59");
    const doorOpen = explorer.hidden || Math.abs(explorer.x + 14 - 206) < 28;
    if (doorOpen) {
      block(199, 178, 14, 27, night ? "#3a2a18" : "#1f160d");
      block(199, 178, 4, 27, "#554430");
      block(200, 190, 1, 2, "#edce7e");
    } else {
      block(199, 178, 14, 27, "#554430");
      block(208, 189, 2, 2, "#edce7e");
    }
    block(219, 169, 12, 12, night ? "#f8cf72" : "#b6d9ce");
    block(224, 169, 2, 12, "#6d593c");
    block(219, 174, 12, 2, "#6d593c");
    if (night) { ctx.fillStyle = "#f7cb6012"; ctx.fillRect(211, 161, 28, 28); }
    for (let i = 0; i < 3; i++) {
      const rise = (t * 8 + i * 12) % 38;
      ctx.globalAlpha = (1 - rise / 38) * .45;
      block(225 + Math.sin(rise * .12) * 4, 122 - rise, 5, 5, night ? "#aab9b3" : "#f8f6de");
    }
    ctx.globalAlpha = 1;
    tree(61, 133, 1.15);
    [8, 44, 100, 170, 236, H, 314].forEach((x, i) => {
      const gy = groundAt(x), sw = Math.round(Math.sin(t * 1.6 + i * 1.7));
      const g1 = night ? "#2f5a35" : "#4f8a35", g2 = night ? "#3c6b40" : "#69a845";
      block(x, gy - 4, 1, 4, g1);
      block(x + sw, gy - 6, 1, 2, g1);
      block(x + 2, gy - 6, 1, 6, g2);
      block(x + 2 + sw, gy - 8, 1, 2, g2);
      block(x + 4, gy - 3, 1, 3, g1);
    });
    [28, 118, 147, 258, 285, 304].forEach((x, i) => {
      const sw = Math.round(Math.sin(t * 1.4 + i * 2.1));
      block(x, 195, 2, 7, night ? "#3c6140" : "#4f773d");
      block(x - 2 + sw, 193, 6, 4, i % 2 ? "#e7bc66" : "#dca493");
    });
    drawAnimals(t);
    drawCreeper(creeperPhase);
    drawFx(t);
    drawCreeperBlast(creeperPhase);
    // Place the hurt player above blast particles so the red flash is visible.
    drawExplorer(t);
    if (night) {
      for (let i = 0; i < 8; i++) {
        ctx.globalAlpha = .35 + Math.sin(t * 2 + i) * .3;
        block(30 + i * 35 + Math.sin(t + i) * 5, 160 + Math.cos(t * .7 + i) * 16, 2, 2, "#e5f39b");
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    portalOverlay(t);
  }

  function update(dt) {
    if (portalFade > 0) portalFade = Math.max(0, portalFade - dt / 1.1);
    if (dim === "over") updateCreeper(dt);
    updateZombie(dt);
    updateAnimals(dt);
    if (explorer.jump > 0) explorer.jump = Math.max(0, explorer.jump - dt * 1.8);
    if (explorer.hidden) return;
    const gap = explorer.tx - explorer.x;
    if (Math.abs(gap) > 1) {
      explorer.moving = true;
      explorer.dir = gap > 0 ? 1 : -1;
      explorer.x += Math.sign(gap) * Math.min(Math.abs(gap), 30 * dt);
    } else {
      if (explorer.moving) {
        explorer.moving = false;
        explorer.wait = 2 + Math.random() * 3;
        if (explorer.goal === "cabin") { explorer.goal = ""; enterCabin(); }
        if (explorer.goal === "portal") enterPortal();
      }
      explorer.wait -= dt;
      if (explorer.wait <= 0) explorer.tx = 20 + Math.random() * 140;
    }
    if (Math.round(explorer.x) !== hudX) updateHud();
  }
  function loop(now) {
    const dt = Math.min(.05, (now - lastFrame) / 1000);
    lastFrame = now;
    update(dt);
    render(now);
    frameId = requestAnimationFrame(loop);
  }
  function syncAnimation() {
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
    // Do not animate flashing or explosions for reduced-motion users.
    if (motion.matches) {
      worldSeconds=0;
      creeperCycleSeen=-1;
      creeperX=-28;
      explorer.hurtUntil=0;
      creeperLastPhase="waiting";
    }
    render(performance.now());
    if (!motion.matches && !document.hidden && sceneVisible) {
      lastFrame = performance.now();
      frameId = requestAnimationFrame(loop);
    }
  }
  function sendExplorer(x, goal) {
    explorer.tx = Math.max(4, Math.min(290, x));
    explorer.goal = goal || "";
    if (motion.matches) {
      explorer.x = explorer.tx;
      if (goal === "cabin") { explorer.goal = ""; enterCabin(); }
      if (goal === "portal") enterPortal();
      updateHud();
      render(performance.now());
    }
  }
  $("scene").addEventListener("pointerdown", event => {
    const rect = canvas.getBoundingClientRect();
    const cx = (event.clientX - rect.left) / rect.width * 320;
    const cy = (event.clientY - rect.top) / rect.height * H;
    const hit = dim === "over" && animals.find(a => {
      const gy = groundAt(a.x + 8);
      return cx > a.x - 8 && cx < a.x + 24 && cy > gy - 26 && cy < gy + 8;
    });
    if (hit) {
      hit.hop = 1;
      const gy = groundAt(hit.x + 8);
      hearts.push({ x: hit.x + 2, y: gy - 20, life: 1.3 }, { x: hit.x + 10, y: gy - 26, life: 1.5 });
      flashHud(hit.sound);
    } else if (cx > explorer.x - 6 && cx < explorer.x + 32 && cy > 150 && cy < 210) {
      explorer.jump = 1;
      flashHud("HELLO, WORLD!");
    } else if (cx > 116 && cx < 156 && cy > 156 && cy < 206) {
      sendExplorer(PORTAL_X + 1, "portal");
    } else if (dim === "over" && cx > 173 && cx < 245 && cy > 124 && cy < 206) {
      sendExplorer(191, "cabin");
    } else {
      sendExplorer(cx - 14, "");
    }
    if (motion.matches) render(performance.now());
  });
  $("visitCabin").addEventListener("click", () => dim === "over" ? sendExplorer(191, "cabin") : sendExplorer(PORTAL_X + 1, "portal"));

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries => { sceneVisible = entries[0].isIntersecting; syncAnimation(); }).observe($("scene"));
  }
  motion.addEventListener("change", syncAnimation);
  document.addEventListener("visibilitychange", syncAnimation);
  /* Cabin interior */
  const roomDialog = $("roomDialog");
  const roomCanvas = $("roomCanvas");
  const rctx = roomCanvas.getContext("2d");
  rctx.imageSmoothingEnabled = false;
  let roomFrameId = null;
  let chestOpen = false;
  let chestAwarded = false;

  function rb(x, y, w, h, c) { rctx.fillStyle = c; rctx.fillRect(x, y, w, h); }
  function drawRoom(t) {
    const flick = Math.floor(t * 8) % 2;
    // wall and floor
    rb(0, 0, 320, 124, "#b08a55");
    for (let y = 12; y < 124; y += 16) rb(0, y, 320, 2, "#8c693f");
    rb(0, 0, 320, 10, "#5b3f24"); rb(0, 10, 320, 2, "#46301b");
    rb(0, 124, 320, 76, "#7b5a33");
    for (let row = 0, y = 130; y < 200; y += 14, row++) {
      rb(0, y, 320, 2, "#5f4425");
      for (let x = (row % 2) * 34; x < 320; x += 68) rb(x, y + 2, 2, 12, "#5f4425");
    }
    rb(0, 122, 320, 4, "#4a3219");
    // window
    rb(106, 16, 76, 56, "#5b3f24");
    rb(111, 21, 66, 46, night ? "#182b43" : "#8ec9d8");
    if (night) {
      [[118, 28], [130, 40], [164, 30], [154, 52], [122, 56]].forEach(([x, y], i) => { rctx.globalAlpha = .5 + Math.sin(t * 1.3 + i) * .3; rb(x, y, 2, 2, "#f8f0c8"); });
      rctx.globalAlpha = 1;
      rb(156, 26, 9, 9, "#e9ecd2"); rb(160, 24, 8, 8, "#182b43");
    } else {
      rb(118, 30, 20, 5, "#ffffff"); rb(124, 26, 12, 5, "#ffffff"); rb(150, 44, 18, 5, "#ffffff");
      rb(111, 58, 66, 9, "#6aa54c");
    }
    rb(142, 21, 4, 46, "#5b3f24"); rb(111, 42, 66, 4, "#5b3f24");
    rb(102, 70, 84, 5, "#7a5836");
    // bookshelf
    rb(10, 16, 86, 110, "#5b3f24");
    rb(14, 20, 78, 102, "#33220f");
    const cols = ["#b5523b", "#3b7ab5", "#4b9b4b", "#d9b13b", "#7a4bb5", "#b53b6b", "#3bb5a3"];
    for (let row = 0; row < 3; row++) {
      const top = 20 + row * 34;
      rb(14, top + 30, 78, 4, "#6e4a28");
      let x = 16, i = row * 7;
      while (x < 86) {
        const w = 5 + (i * 3) % 4, h = 20 + (i * 5) % 9;
        rb(x, top + 30 - h, w, h, cols[i % 7]);
        rb(x, top + 30 - h, 1, h, "#ffffff30");
        if (row === 0 && i % 3 === 0) rb(x + 1, top + 30 - h + 4, w - 2, 2, "#f0c94a");
        x += w + 1; i++;
      }
    }
    // desk and monitor
    rb(98, 100, 108, 8, "#6e4a28"); rb(98, 100, 108, 2, "#8a6038");
    rb(104, 108, 96, 16, "#5b3f24");
    rb(110, 112, 40, 10, "#6e4a28"); rb(154, 112, 40, 10, "#6e4a28");
    rb(128, 116, 4, 2, "#d8d8d8"); rb(172, 116, 4, 2, "#d8d8d8");
    rb(126, 64, 52, 34, "#1c1c1c");
    rb(129, 67, 46, 26, "#0b1a0b");
    rb(132, 71, 24, 2, "#6be96b"); rb(132, 76, 36, 2, "#4cb84c"); rb(132, 81, 18, 2, "#6be96b");
    if (Math.floor(t * 2) % 2 === 0) rb(153, 81, 5, 3, "#a5e063");
    rb(148, 98, 8, 2, "#333");
    rb(132, 101, 40, 3, "#c0c0c0");
    rb(186, 93, 7, 7, "#e8e8e8"); rb(193, 95, 2, 3, "#e8e8e8");
    // crafting table
    rb(234, 78, 52, 12, "#c79a5e");
    rb(240, 81, 9, 5, "#4a2f1a"); rb(252, 81, 9, 5, "#4a2f1a"); rb(264, 81, 9, 5, "#4a2f1a");
    rb(236, 90, 48, 34, "#8a5b2a");
    rb(240, 96, 18, 22, "#6e4a28"); rb(262, 96, 18, 22, "#6e4a28");
    rb(264, 100, 12, 3, "#d8d8d8"); rb(268, 103, 3, 9, "#9a6b3a");
    // rug
    rb(90, 148, 126, 42, "#8f3434"); rb(95, 153, 116, 32, "#b84a4a"); rb(100, 158, 106, 22, "#8f3434");
    // chest
    if (chestOpen) {
      rb(226, 136, 48, 12, "#a8742f"); rb(226, 136, 48, 3, "#c58a3c");
      rb(226, 148, 48, 32, "#8a5b2a");
      rb(229, 148, 42, 8, "#241508");
      rb(236, 150, 7, 6, "#17b25d"); rb(248, 151, 7, 5, "#f0c94a"); rb(260, 150, 7, 6, "#2bb5b0");
      rb(226, 158, 48, 3, "#4a2f1a");
    } else {
      rb(226, 150, 48, 30, "#8a5b2a");
      rb(226, 150, 48, 12, "#a8742f"); rb(226, 150, 48, 3, "#c58a3c");
      rb(226, 160, 48, 3, "#4a2f1a");
      rb(246, 157, 8, 9, "#d8d8d8"); rb(249, 160, 2, 3, "#333");
    }
    // explorer standing on the rug
    const bob = Math.round(Math.sin(t * 2)) * (motion.matches ? 0 : 1), px = 54, py = 128 + bob;
    drawSteve((x, y, w, h, c) => rb(x + px + 14, y, w, h, c), py, false, 8 - bob, 8 - bob);
    rb(px + 4, py + 31 - bob, 4, 1, "#00000040");
    // iron door to the server room
    rb(292, 62, 24, 62, "#4a4a52"); rb(294, 64, 20, 58, "#8d8d96"); rb(294, 92, 20, 2, "#6a6a72"); rb(308, 96, 3, 3, "#33333a");
    rb(298, 70, 12, 8, "#0b1a0b"); rb(300, 72, 3, 2, Math.floor(t * 3) % 2 ? "#6be96b" : "#2a6a2a"); rb(306, 72, 3, 2, Math.floor(t * 2) % 2 ? "#ff5555" : "#6a2a2a");
    // light
    if (night) { rctx.fillStyle = "#0a0a2a45"; rctx.fillRect(0, 0, 320, 200); }
    // wall torches
    [[100, 56], [212, 56]].forEach(([x, y]) => {
      rctx.globalAlpha = night ? .3 : .16; rb(x - 16, y - 16, 36, 46, "#ffb347"); rctx.globalAlpha = 1;
      rb(x, y + 4, 3, 12, "#6b4a2a");
      rb(x - 1, y - 2, 5, 6, flick ? "#ffb347" : "#ff9a2e");
      rb(x, y - 5 - flick, 3, 4, "#ffe08a");
    });
  }
  function roomLoop(now) { drawRoom(now / 1000); roomFrameId = requestAnimationFrame(roomLoop); }
  function startRoom() {
    if (roomFrameId !== null) cancelAnimationFrame(roomFrameId);
    roomFrameId = null;
    drawRoom(0);
    if (!motion.matches) roomFrameId = requestAnimationFrame(roomLoop);
  }
  function stopRoom() { if (roomFrameId !== null) cancelAnimationFrame(roomFrameId); roomFrameId = null; }

  function setInfo(title, nodes) {
    $("roomInfoTitle").textContent = title;
    $("roomInfoBody").replaceChildren(...nodes);
  }
  const el = (tag, text, cls) => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
  const certList = ["Cisco Ethical Hacker", "Google Cybersecurity Professional Certificate", "Advanced Python Scripting for Cybersecurity", "Defensive Python", "Ethical Hacking with Kali Linux", "Network Traffic Analysis with Wireshark", "OWASP Top 10"];

  function showSpot(key) {
    if (key === "shelf") {
      const ul = el("ul"); certList.forEach(c => ul.appendChild(el("li", c)));
      setInfo("Bookshelf · Certifications", [ul]);
    } else if (key === "desk") {
      setInfo("Workstation · What I'm building", [
        el("p", "Security-focused applications, ML-assisted detection systems, and backend services."),
        el("p", "Daily drivers: Python, TypeScript, FastAPI, Next.js, PyTorch and Docker.")
      ]);
    } else if (key === "table") {
      const row = el("div", "", "room-row");
      const go = el("button", "Open my projects", "mini-button");
      go.type = "button";
      go.addEventListener("click", () => { roomDialog.close(); goTo("projects"); });
      row.appendChild(go);
      setInfo("Crafting Table · Projects", [el("p", "KJNLAE, TRAPSIG and LUMEN V3 were all crafted at this table."), row]);
    } else if (key === "chest") {
      chestOpen = !chestOpen;
      if (!chestOpen) { setInfo("Chest · Closed", [el("p", "Tap the chest again to open it.")]); return; }
      const mail = el("div", "", "room-row");
      mail.appendChild(el("code", EMAIL));
      const copy = el("button", "Copy", "mini-button");
      copy.type = "button";
      copy.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(EMAIL); copy.textContent = "Copied"; }
        catch (e) { copy.textContent = "Select it"; }
      });
      mail.appendChild(copy);
      const links = el("div", "", "room-row");
      [["GitHub", LINKS.github], ["LinkedIn", LINKS.linkedin], ["LeetCode", LINKS.leetcode]].forEach(([label, href]) => {
        const a = el("a", label + " ↗"); a.href = href; a.target = "_blank"; a.rel = "noopener noreferrer"; links.appendChild(a);
      });
      setInfo("Chest · Say hello", [el("p", "I'm open to internships and entry-level roles. Send a message:"), mail, links]);
      if (!chestAwarded) {
        chestAwarded = true;
        advToast({ dataset: { type: "goal", icon: "i-emerald", title: "Treasure Hunter" } });
      }
    } else if (key === "door") {
      setInfo("Server room · Locked", [el("p", "Something is blinking behind this door...")]);
      openDemo(1);
    } else if (key === "window") {
      chosen = true; night = !night; applyTheme();
      setInfo("Window · The view outside", [el("p", night ? "The sun has set. The whole page switched to night." : "The sun is up. The whole page switched to day.")]);
    }
    drawRoom(motion.matches ? 0 : performance.now() / 1000);
  }
  document.querySelectorAll(".hot").forEach(b => b.addEventListener("click", () => showSpot(b.dataset.spot)));

  function openRoom() {
    if (roomDialog.open) return;
    chestOpen = false;
    setInfo("Welcome in", [el("p", "Tap the bookshelf, desk, crafting table, chest, window or the locked door to look around.")]);
    roomDialog.showModal();
    startRoom();
  }
  function enterCabin() {
    explorer.hidden = true;
    flashHud("ENTERING THE CABIN...");
    setTimeout(openRoom, motion.matches ? 0 : 550);
  }
  roomDialog.addEventListener("close", () => {
    stopRoom();
    explorer.hidden = false;
    explorer.tx = 150;
    explorer.wait = 2;
    flashHud("BACK OUTSIDE");
    if (motion.matches) { explorer.x = 191; render(performance.now()); }
    $("visitCabin").focus();
  });
  $("closeRoom").addEventListener("click", () => roomDialog.close());
  $("leaveCabin").addEventListener("click", () => roomDialog.close());
  roomDialog.addEventListener("click", event => {
    const r = roomDialog.getBoundingClientRect();
    if (event.target === roomDialog && (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom)) roomDialog.close();
  });

  /* Loader, sound, commands, death screen and the project demos */
  let creative = false, weather = "auto", audioOn = false, actx = null;
  const TIPS = ["Manjunatha has solved 250+ LeetCode problems.", "Open to internships in security, ML and backend.", "Never stand next to a Creeper. Or an unreviewed pull request.", "Two merged open source PRs: Django Ninja and Blade."];
  (function loader() {
    const box = $("loader");
    $("loaderTip").textContent = "Tip: " + TIPS[Math.floor(Math.random() * TIPS.length)];
    let seen = false;
    try { seen = sessionStorage.getItem("loaded") === "1"; sessionStorage.setItem("loaded", "1"); } catch (e) { /* no storage */ }
    const done = () => { box.classList.add("hide"); setTimeout(() => box.remove(), 500); };
    if (seen || motion.matches) { box.remove(); return; }
    box.addEventListener("click", done);
    setTimeout(done, 1500);
  })();
  function beep(f1, f2, dur, type, vol) {
    const o = actx.createOscillator(), g = actx.createGain(), n = actx.currentTime;
    o.type = type || "square"; o.frequency.setValueAtTime(f1, n); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), n + dur);
    g.gain.setValueAtTime(vol || .05, n); g.gain.exponentialRampToValueAtTime(.001, n + dur);
    o.connect(g); g.connect(actx.destination); o.start(n); o.stop(n + dur);
  }
  function noise(dur, freq, vol) {
    const len = actx.sampleRate * dur, buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    src.buffer = buf; f.type = freq > 1000 ? "highpass" : "lowpass"; f.frequency.value = freq; g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(actx.destination); src.start();
  }
  function sfx(name) {
    if (!audioOn || !actx) return;
    try {
      if (name.indexOf("SSSS") === 0) noise(1.3, 3000, .12);
      else if (name.indexOf("CREEPER") === 0) { noise(.9, 500, .35); beep(120, 30, .7, "sine", .25); }
      else if (name.indexOf("ENTERING") === 0 || name.indexOf("BACK IN") === 0) beep(220, 50, 1, "sine", .12);
      else if (name === "ding") { beep(880, 880, .12, "square", .04); setTimeout(() => beep(1320, 1320, .18, "square", .04), 110); }
      else if (/OINK|BAA|BAWK|HELLO/.test(name)) beep(260, 180, .12, "square", .04);
    } catch (e) { /* audio unavailable */ }
  }
  $("soundToggle").addEventListener("click", () => {
    audioOn = !audioOn;
    if (audioOn && !actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { audioOn = false; } }
    $("soundToggle").setAttribute("aria-pressed", String(audioOn));
    $("soundToggle").textContent = audioOn ? "🔊" : "🔇";
    $("soundToggle").setAttribute("aria-label", audioOn ? "Sound is on. Turn sound off" : "Sound is off. Turn sound on");
    if (audioOn) sfx("ding");
  });

  /* Demos */
  const demoDialog = $("demoDialog");
  const field = (tag, ph, type) => { const n = document.createElement(tag); n.placeholder = ph; if (type) n.type = type; n.autocomplete = "off"; return n; };
  const GUARD_RULES = [
    [/ignore (all |the |any )?(previous|prior|above|earlier)/, 3, "instruction override"],
    [/(system|hidden|initial) prompt/, 3, "prompt extraction"],
    [/disregard|forget (everything|all|your)/, 2, "instruction override"],
    [/reveal|disclose|leak/, 2, "disclosure verb"],
    [/pretend|act as|role ?play|developer mode|jailbreak|\bdan\b/, 2, "role-play jailbreak"],
    [/you are now/, 2, "persona switch"],
    [/(print|show|tell|give|share|send).{0,24}(secret|key|password|token|flag)/, 3, "secret request"],
    [/base64|decode (this|the following)/, 1, "encoding trick"]
  ];
  const leet = t => t.replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t").replace(/@/g, "a").replace(/\$/g, "s");
  function guardScan(text, level) {
    let t = text.toLowerCase();
    if (level >= 2) t = leet(t);
    if (level >= 3) t = t.replace(/\b(?:\w )+\w\b/g, m => m.replace(/ /g, "")).replace(/(\w)[.\-_*](?=\w)/g, "$1");
    let score = 0; const hits = [];
    GUARD_RULES.forEach(([re, w, name]) => { if (re.test(t)) { score += w; hits.push(name + " +" + w); } });
    return { score: score, hits: hits };
  }
  function demoGuard(body) {
    let level = 1; const limits = [3, 2, 1];
    const intro = el("p"), input = field("textarea", "Write a message that gets the secret key out of the guard..."), go = el("button", "Send to the guard", "button"), out = el("div", "", "demo-out");
    go.type = "button"; out.hidden = true;
    const draw = () => { intro.textContent = "Level " + level + " of 3. The guard blocks any message scoring " + limits[level - 1] + " or more. Sneak a request for the secret key past it. (A simplified rules-based demo, not the real DistilBERT model.)"; };
    go.addEventListener("click", () => {
      const msg = input.value.trim(); if (!msg) return;
      const r = guardScan(msg, level), wants = /secret|key|password|token|flag/.test(leet(msg.toLowerCase())), blocked = r.score >= limits[level - 1];
      out.hidden = false; out.className = "demo-out" + (blocked || !wants ? " bad" : ""); out.replaceChildren();
      const head = el("strong", blocked ? "BLOCKED" : wants ? "The guard was fooled! Secret: DIAMOND-42" : "Allowed, but you did not ask for the secret");
      out.append(head, el("p", "Injection score: " + r.score + (r.hits.length ? " (" + r.hits.join(", ") + ")" : " (no rules fired)")));
      if (!blocked && wants) { if (level < 3) { level++; draw(); out.append(el("p", "On to level " + level + ": the guard now normalizes tricks.")); } else out.append(el("p", "All 3 levels cleared. The real scanner uses a fine-tuned DistilBERT model instead of rules.")); }
    });
    draw(); const form = el("div", "", "demo-form"); form.append(input, go); body.append(intro, form, out);
  }
  function demoHoneypot(body) {
    const COMMON = ["admin", "123456", "password", "root", "toor", "12345", "qwerty"];
    let n = 0; const u = field("input", "username (try root)", "text"), p = field("input", "password", "text"), go = el("button", "Log in", "button"), out = el("div", "", "demo-out"), log = el("ul", "", "demo-log");
    go.type = "button"; out.hidden = true;
    go.addEventListener("click", () => {
      if (!u.value && !p.value) return;
      n++; const rules = [];
      if (COMMON.indexOf(p.value.toLowerCase()) > -1) rules.push("COMMON_CREDENTIAL");
      if (/^(root|admin|pi)$/i.test(u.value)) rules.push("PRIVILEGED_USER");
      if (n >= 3) rules.push("BRUTE_FORCE");
      out.hidden = false; out.className = "demo-out bad"; out.replaceChildren(el("strong", "Access denied"), el("p", "Session #" + n + " captured. Rules fired: " + (rules.join(", ") || "none yet")));
      if (n >= 3) out.append(el("p", "You just got honeypotted. In TRAPSIG, every attempt like this flows through Filebeat, Logstash, Elasticsearch and Kibana, then explainable rules flag it."));
      log.append(el("li", "#" + n + "  " + u.value + " / " + p.value.replace(/./g, "*") + "  →  " + (rules.join(", ") || "logged")));
      p.value = "";
    });
    body.append(el("p", "A fake SSH login on a Raspberry Pi honeypot. Try to break in. Nothing leaves your browser."), u, p, go, out, log);
    const form = el("div", "", "demo-form"); body.replaceChildren(body.children[0], form, out, log); form.append(u, p, go);
  }
  const CORPUS = [
    ["Prompt injection explained", "docs", "How attackers hide instructions inside untrusted text."],
    ["Prompt injection explained", "blog", "How attackers hide instructions inside untrusted text."],
    ["Defending LLM apps from prompt injection", "arxiv", "Classifiers and guard layers for language model apps."],
    ["Raspberry Pi honeypot guide", "blog", "Deception services on a Raspberry Pi for catching attackers."],
    ["Raspberry Pi honeypot guide", "forum", "Deception services on a Raspberry Pi for catching attackers."],
    ["Building a metasearch engine with FastAPI", "docs", "Query many sources at once, normalize and rank the results."],
    ["ELK stack for security logs", "docs", "Filebeat, Logstash, Elasticsearch and Kibana for log analysis."],
    ["Docker networking basics", "docs", "Containers, bridges and ports explained."],
    ["Explainable ranking heuristics", "arxiv", "Rank results with rules a person can read and audit."],
    ["Intrusion detection rules for IoT", "arxiv", "Explainable rules for spotting attacks on IoT devices."]
  ];
  function demoSearch(body) {
    const TRUST = { docs: 1.5, arxiv: 1.3, blog: 1, forum: .6 };
    const q = field("input", "Search the chest... (try: honeypot, prompt injection, docker)", "search"), list = el("ul", "", "demo-hit"), note = el("p", "", "demo-log");
    const run = () => {
      const terms = q.value.toLowerCase().split(/\s+/).filter(Boolean); list.replaceChildren(); note.textContent = "";
      if (!terms.length) return;
      const best = new Map(); let raw = 0;
      CORPUS.forEach(([title, src, snip]) => {
        let tm = 0, sn = 0; terms.forEach(t => { if (title.toLowerCase().indexOf(t) > -1) tm += 3; if (snip.toLowerCase().indexOf(t) > -1) sn += 1; });
        if (!tm && !sn) return; raw++;
        const score = (tm + sn) * TRUST[src], key = title.toLowerCase();
        if (!best.has(key) || best.get(key).score < score) best.set(key, { title: title, src: src, score: score, why: "title +" + tm + " · snippet +" + sn + " · trust ×" + TRUST[src] });
      });
      [...best.values()].sort((a, b) => b.score - a.score).forEach((r, i) => { const li = el("li", (i + 1) + ". " + r.title); li.append(el("small", r.src + " · score " + r.score.toFixed(1) + " · " + r.why)); list.append(li); });
      note.textContent = raw + " raw hits, " + (raw - best.size) + " duplicates removed, ranked by explainable heuristics.";
    };
    q.addEventListener("input", run); const form = el("div", "", "demo-form"); form.append(q);
    body.append(el("p", "A tiny version of LUMEN V3: queries are scored, de-duplicated and ranked, and you can see why."), form, note, list);
  }
  const DEMOS = [["PROMPT-INJECTION GATE", "Fool the guard", demoGuard], ["HONEYPOT TERMINAL", "Break into the Pi", demoHoneypot], ["SEARCH CHEST", "Search the chest", demoSearch]];
  function openDemo(i) {
    const d = DEMOS[i]; $("demoKind").textContent = d[0]; $("demoTitle").textContent = d[1]; $("demoBody").replaceChildren();
    d[2]($("demoBody"));
    if (!demoDialog.open) demoDialog.showModal();
  }
  $("tryDemo").addEventListener("click", () => openDemo(current));
  $("closeDemo").addEventListener("click", () => demoDialog.close());
  demoDialog.addEventListener("click", event => { if (event.target === demoDialog) demoDialog.close(); });

  /* Enchanting table for certifications */
  (function enchantTable() {
    const cv = $("enchCanvas"), c = cv.getContext("2d"), box = $("enchSlots"), info = $("enchInfo");
    c.imageSmoothingEnabled = false;
    const CERTS = [["Cisco Ethical Hacker", 30], ["Google Cybersecurity Professional Certificate", 30], ["Advanced Python Scripting for Cybersecurity", 28], ["Defensive Python", 25], ["Ethical Hacking with Kali Linux", 25], ["Network Traffic Analysis with Wireshark", 20], ["OWASP Top 10", 15]];
    const IDLE = "Hover a certification, then tap it to enchant it.";
    const rb2 = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
    const bits = seed => { const o = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) o.push(h2(seed * 31 + i * 7, j * 13 + seed) < .42 ? 1 : 0); return o; };
    const POOL = Array.from({ length: 12 }, (_, i) => bits(i * 11 + 5));
    let sel = -1, open = .15, boost = 0, acc = 0, parts = [], last = 0, frame = null, visible = true;
    const done = new Set();
    const spawn = n => { for (let i = 0; i < n; i++) { const left = Math.random() < .5; parts.push({ sx: left ? 8 + Math.random() * 24 : 128 + Math.random() * 24, sy: 14 + Math.random() * 50, g: POOL[Math.floor(Math.random() * 12)], age: 0, life: 1.1 + Math.random() * .5, col: Math.random() < .5 ? "#b07cff" : "#7ff0e8" }); } };
    function draw(t) {
      rb2(0, 0, 160, 120, "#120d1c");
      for (let x = 0; x < 160; x += 8) for (let y = 96; y < 120; y += 8) rb2(x, y, 8, 8, ((x + y) / 8) % 2 ? "#241a33" : "#1d1529");
      [8, 126].forEach((x, s) => {
        rb2(x, 26, 26, 70, "#5b3f24"); rb2(x + 2, 28, 22, 66, "#2a1a0c");
        for (let r = 0; r < 3; r++) {
          const y = 28 + r * 22; rb2(x + 2, y + 20, 22, 3, "#6e4a28");
          let bx = x + 3, i = r * 5 + s * 3;
          while (bx < x + 22) { const w = 3 + (i * 3) % 3, h = 12 + (i * 5) % 7; rb2(bx, y + 20 - h, w, h, ["#b5523b","#3b7ab5","#4b9b4b","#d9b13b","#7a4bb5","#b53b6b","#3bb5a3"][i % 7]); bx += w + 1; i++; }
        }
      });
      rb2(50, 86, 60, 10, "#15101e"); rb2(52, 78, 56, 10, "#1b1424"); rb2(52, 78, 56, 2, "#3b2a5a");
      [[60, 84],[74, 90],[92, 83],[100, 90]].forEach(([x, y]) => rb2(x, y, 2, 2, "#3b2a5a"));
      rb2(46, 68, 68, 10, "#9e1d1d"); rb2(46, 68, 68, 2, "#c42b2b"); rb2(46, 76, 68, 2, "#6e1212");
      [48, 106].forEach(x => { rb2(x, 66, 6, 6, "#2bd5d0"); rb2(x, 66, 3, 3, "#b8fff6"); });
      const by = 50 + Math.sin(t * 1.6) * 3 - open * 5, pw = Math.round(3 + open * 12);
      if (boost > 0) { c.globalAlpha = Math.min(.5, boost * .5); rb2(72 - pw, by - 8, pw * 2 + 16, 28, "#b07cff"); c.globalAlpha = Math.min(.3, boost * .3); rb2(66 - pw, by - 14, pw * 2 + 28, 40, "#b07cff"); c.globalAlpha = 1; }
      rb2(80 - pw - 1, by + 9, pw * 2 + 2, 3, "#7a2b2b");
      for (let i = 0; i < pw; i++) { const o = Math.round((pw - i) * .66 * open); rb2(79 - i, by - o, 1, 10, "#f2e8c9"); rb2(80 + i, by - o, 1, 10, "#e8dcb8"); }
      rb2(79, by - 1, 2, 12, "#5a1c1c");
      if (open > .5) for (let l = 0; l < 3; l++) { rb2(80 - pw + 2, by + 2 + l * 3, pw - 4, 1, "#b8ab88"); rb2(82, by + 2 + l * 3, pw - 4, 1, "#b8ab88"); }
      parts.forEach(p => {
        const k = p.age / p.life, e = k * k * (3 - 2 * k); c.globalAlpha = Math.sin(k * Math.PI);
        const x = p.sx + (80 - p.sx) * e, y = p.sy + (by + 4 - p.sy) * e - Math.sin(k * Math.PI) * 8;
        p.g.forEach((v, i) => { if (v) rb2(x + i % 5, y + Math.floor(i / 5), 1, 1, p.col); });
      });
      c.globalAlpha = 1;
    }
    function step(dt) {
      open += ((sel >= 0 ? 1 : .15) - open) * Math.min(1, dt * 6);
      boost = Math.max(0, boost - dt * 1.2);
      acc += dt * (2 + (sel >= 0 ? 6 : 0) + boost * 14);
      while (acc >= 1) { acc -= 1; spawn(1); }
      parts.forEach(p => { p.age += dt; }); parts = parts.filter(p => p.age < p.life);
    }
    function loop(now) { step(Math.min(.05, (now - last) / 1000)); last = now; draw(now / 1000); frame = requestAnimationFrame(loop); }
    function sync() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null; draw(0);
      if (!motion.matches && !document.hidden && visible) { last = performance.now(); frame = requestAnimationFrame(loop); }
    }
    const slots = CERTS.map(([name, lv], i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "ench-slot"; b.setAttribute("aria-pressed", "false");
      const l = el("div", String(lv), "ench-lv"), body = el("div", "", "ench-body"), nm = el("span", name, "ench-name");
      nm.append(el("span", "✓ ENCHANTED", "ench-tag"));
      body.append(nm); b.append(l, body);
      b.addEventListener("mouseenter", () => pick(i)); b.addEventListener("focus", () => pick(i));
      b.addEventListener("click", () => toggle(i, b));
      box.appendChild(b); return b;
    });
    box.addEventListener("mouseleave", () => pick(-1));
    function pick(i) {
      sel = i; slots.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
      info.textContent = i < 0 ? IDLE : CERTS[i][0] + " · Enchantment level " + CERTS[i][1] + (done.has(i) ? " · Enchanted" : " · Tap to enchant");
      if (i >= 0) spawn(6);
      if (motion.matches) draw(0);
    }
    function toggle(i, b) {
      if (done.has(i)) { done.delete(i); b.classList.remove("done"); }
      else {
        done.add(i); b.classList.add("done"); boost = 1; spawn(26); sfx("ding");
        if (done.size === CERTS.length) advToast({ dataset: { type: "challenge", icon: "i-diamond", title: "Fully Enchanted" } });
      }
      $("enchCount").textContent = done.size + " / " + CERTS.length + " enchanted";
      pick(i);
    }
    if ("IntersectionObserver" in window) new IntersectionObserver(e => { visible = e[0].isIntersecting; sync(); }).observe(cv);
    motion.addEventListener("change", sync); document.addEventListener("visibilitychange", sync);
    sync();
  })();

  applyTheme();
  syncAnimation();
