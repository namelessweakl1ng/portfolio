  /* ================================================================
     VISUAL OVERDRIVE — sky layer (clouds/stars/fireflies), fx layer
     (debris, XP orbs, fireworks, item rain), chunk reveals, splash,
     rune scramble, chat + commands, death screen, F3 debug screen.
     Zero dependencies, reduced-motion aware, pauses when hidden.
     ================================================================ */
  (function visualOverdrive() {
    const REDUCED = window.matchMedia("(prefers-reduced-motion: reduce)");
    const still = () => REDUCED.matches;
    const rand = (a, b) => a + Math.random() * (b - a);
    const pickOne = arr => arr[(Math.random() * arr.length) | 0];

    /* ---------- Splash text ---------- */
    (function splash() {
      const el = $("mcuSplash");
      if (!el) return;
      const POOL = [
        "Also try LeetCode!", "100% vanilla JS!", "Punching trees since 2023!",
        "Creepers fear this repo!", "Single file, no mods!", "As seen on GitHub!",
        "Better than dirt!", "Water flows downhill!", "Diamonds to everybody!",
        "Now with more overdrive!", "Press T for commands!", "Do not dig straight down!",
        "Certified fresh from the workbench!", "Made without a single creeper!"
      ];
      const roll = () => { el.textContent = POOL[(Math.random() * POOL.length) | 0]; };
      roll();
      el.addEventListener("click", roll);
    })();

    /* ---------- Loader percent ---------- */
    (function loadPct() {
      const el = $("mcuLoadPct");
      if (!el || still()) return;
      let p = 0;
      const tick = () => {
        p = Math.min(100, p + 3 + (Math.random() * 9 | 0));
        el.textContent = p + "%";
        if (p < 100) setTimeout(tick, 40 + (Math.random() * 70 | 0));
      };
      tick();
    })();

    /* ---------- Sky + FX particle engine ---------- */
    const FX = (function engine() {
      const stub = { burst() {}, orbs() {}, fireworks() {}, itemRain() {}, smoke() {}, fps: () => 0, start() {}, stop() {} };
      const sky = $("mcuSky"), fx = $("mcuFx");
      if (!sky || !fx) return stub;
      const s = sky.getContext("2d"), c = fx.getContext("2d");
      let W = 0, H = 0, t = 0, last = 0, raf = 0, running = false, frames = 0, fpsVal = 0, fpsT = 0;
      let nightMix = 0, stars = [], clouds = [], flies = [], motes = [], shots = [], parts = [], nextShot = 6;
      const isNight = () => document.documentElement.getAttribute("data-theme") === "dark" ||
        (!document.documentElement.hasAttribute("data-theme") && window.matchMedia("(prefers-color-scheme: dark)").matches);

      /* pre-rendered glow sprite for orbs and fireflies */
      const glow = document.createElement("canvas");
      glow.width = glow.height = 32;
      (function paintGlow() {
        const g = glow.getContext("2d");
        const grd = g.createRadialGradient(16, 16, 1, 16, 16, 15);
        grd.addColorStop(0, "#ffffff");
        grd.addColorStop(0.25, "#eaff9e");
        grd.addColorStop(0.55, "#8fe04aaa");
        grd.addColorStop(1, "#8fe04a00");
        g.fillStyle = grd;
        g.fillRect(0, 0, 32, 32);
      })();

      function buildSky() {
        stars = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: Math.random() * H * .8, r: Math.random() < .16 ? 2 : 1, p: Math.random() * 6.28, s: rand(.6, 2.2) }));
        clouds = Array.from({ length: W > 900 ? 4 : 3 }, () => ({ x: Math.random() * W, y: rand(H * .05, H * .55), v: rand(7, 17), w: rand(70, 150) }));
        flies = Array.from({ length: 9 }, () => ({ x: Math.random() * W, y: rand(H * .45, H * .95), a: Math.random() * 6.28, p: Math.random() * 6.28 }));
        motes = Array.from({ length: 12 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: rand(5, 12), p: Math.random() * 6.28, s: rand(1.5, 3) }));
      }
      function resize() {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        W = window.innerWidth; H = window.innerHeight;
        for (const pair of [[sky, s], [fx, c]]) {
          pair[0].width = W * dpr; pair[0].height = H * dpr;
          pair[1].setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        buildSky();
      }

      function drawCloud(x, y, w, alpha) {
        const h = Math.max(8, w * .22);
        s.globalAlpha = alpha;
        s.fillStyle = nightMix > .5 ? "#aebfd8" : "#ffffff";
        s.fillRect(x, y, w, h * .5);
        s.fillRect(x + w * .12, y - h * .42, w * .56, h * .42);
        s.fillRect(x + w * .3, y + h * .5, w * .52, h * .34);
        s.globalAlpha = alpha * .8;
        s.fillRect(x, y + h * .5, w, h * .16);
        s.globalAlpha = 1;
      }

      function drawSky(dt) {
        s.clearRect(0, 0, W, H);
        const night = isNight();
        nightMix += ((night ? 1 : 0) - nightMix) * Math.min(1, dt * 3);
        /* stars fade in with the night mix */
        if (nightMix > .02) {
          s.fillStyle = "#ffffff";
          for (const st of stars) {
            const tw = .3 + .7 * Math.abs(Math.sin(t * st.s + st.p));
            s.globalAlpha = nightMix * (.35 + .65 * tw);
            s.fillRect(st.x, st.y, st.r, st.r);
          }
          s.globalAlpha = 1;
          /* shooting star */
          nextShot -= dt;
          if (nextShot <= 0) {
            nextShot = rand(9, 22);
            shots.push({ x: rand(W * .15, W * .9), y: rand(10, H * .28), vx: rand(260, 430) * (Math.random() < .5 ? -1 : 1), vy: rand(130, 230), life: .85 });
          }
        }
        for (let i = shots.length - 1; i >= 0; i--) {
          const sh = shots[i];
          sh.life -= dt; sh.x += sh.vx * dt; sh.y += sh.vy * dt;
          if (sh.life <= 0) { shots.splice(i, 1); continue; }
          for (let k = 0; k < 7; k++) {
            s.globalAlpha = (sh.life / .85) * (1 - k / 7) * .9;
            s.fillStyle = "#ffffff";
            s.fillRect(sh.x - sh.vx * k * .012, sh.y - sh.vy * k * .012, 2, 2);
          }
          s.globalAlpha = 1;
        }
        /* clouds, faint at night */
        for (const cl of clouds) {
          cl.x -= cl.v * dt;
          if (cl.x + cl.w < -20) { cl.x = W + 20; cl.y = rand(H * .05, H * .55); }
          drawCloud(cl.x, cl.y, cl.w, .8 - nightMix * .74);
        }
        /* day pollen motes */
        if (nightMix < .98) {
          s.fillStyle = "#dff3c4";
          for (const m of motes) {
            m.y -= m.v * dt;
            m.x += Math.sin(t * .7 + m.p) * 8 * dt;
            if (m.y < -6) { m.y = H + 6; m.x = Math.random() * W; }
            s.globalAlpha = (1 - nightMix) * (.12 + .16 * Math.abs(Math.sin(t + m.p)));
            s.fillRect(m.x, m.y, m.s, m.s);
          }
          s.globalAlpha = 1;
        }
        /* night fireflies */
        if (nightMix > .02) {
          for (const f of flies) {
            f.a += rand(-.4, .4) * dt * 3;
            f.x += Math.cos(f.a) * 26 * dt;
            f.y += Math.sin(f.a) * 20 * dt;
            if (f.x < 10 || f.x > W - 10) f.a = Math.PI - f.a;
            if (f.y < H * .4 || f.y > H - 10) f.a = -f.a;
            const glowA = nightMix * (.3 + .7 * Math.abs(Math.sin(t * 1.7 + f.p)));
            s.globalAlpha = glowA;
            s.drawImage(glow, f.x - 11, f.y - 11, 22, 22);
            s.globalAlpha = Math.min(1, glowA + .15);
            s.fillStyle = "#f6ffca";
            s.fillRect(f.x - 1, f.y - 1, 2, 2);
          }
          s.globalAlpha = 1;
        }
      }

      /* fx canvas: burst particles */
      const DEFAULT_COLORS = ["#7cbd4b", "#8a5f3a", "#9a9a9a", "#c9b48a", "#6bd5ca"];
      function addPart(p) { if (parts.length > 420) parts.splice(0, parts.length - 420); parts.push(p); }
      function drawFx(dt) {
        c.clearRect(0, 0, W, H);
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          if (p.delay > 0) { p.delay -= dt; continue; }
          p.life -= dt;
          if (p.life <= 0) { parts.splice(i, 1); continue; }
          p.x += p.vx * dt; p.y += p.vy * dt;
          p.vy += (p.g || 0) * dt;
          if (p.drag) { p.vx *= p.drag; p.vy *= p.drag; }
          p.rot = (p.rot || 0) + (p.vr || 0) * dt;
          const k = Math.max(0, p.life / p.max);
          if (p.kind === "orb") {
            const size = 18 * (0.5 + k * .5);
            c.globalAlpha = Math.min(1, k * 1.6);
            c.drawImage(glow, p.x - size / 2, p.y - size / 2, size, size);
            c.globalAlpha = Math.min(1, k * 2);
            c.fillStyle = "#eaff70";
            c.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
          } else if (p.kind === "item") {
            c.save();
            c.translate(p.x, p.y); c.rotate(p.rot);
            c.globalAlpha = Math.min(1, k * 2);
            c.fillStyle = p.colors[0];
            c.fillRect(-4, -4, 8, 8);
            c.fillStyle = p.colors[1];
            c.fillRect(-4, -4, 4, 4);
            c.fillStyle = p.colors[2];
            c.fillRect(1, 1, 3, 3);
            c.restore();
          } else if (p.kind === "spark") {
            const flick = p.twinkle ? (Math.random() < .25 ? .25 : 1) : 1;
            c.globalAlpha = Math.min(1, k * 1.8) * flick;
            c.fillStyle = p.color;
            const sz = p.size * (0.6 + k * .4);
            c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
            c.fillRect(-sz / 2, -sz / 2, sz, sz);
            c.restore();
          } else { /* debris + smoke */
            c.globalAlpha = Math.min(1, k * 1.5) * (p.alpha || 1);
            c.fillStyle = p.color;
            const sz = p.size * (p.grow ? (2 - k) : (0.4 + k * .6));
            c.save(); c.translate(p.x, p.y); c.rotate(p.rot);
            c.fillRect(-sz / 2, -sz / 2, sz, sz);
            c.restore();
          }
        }
        c.globalAlpha = 1;
      }

      function loop(ts) {
        if (!running) return;
        const dt = Math.min(.05, (ts - last) / 1000 || .016);
        last = ts; t += dt;
        frames++;
        if (ts - fpsT >= 1000) { fpsVal = Math.round(frames * 1000 / (ts - fpsT)); frames = 0; fpsT = ts; }
        drawSky(dt);
        drawFx(dt);
        raf = requestAnimationFrame(loop);
      }
      function start() {
        if (running || still()) return;
        running = true;
        last = performance.now(); fpsT = last;
        raf = requestAnimationFrame(loop);
      }
      function stop() { running = false; cancelAnimationFrame(raf); }
      window.addEventListener("resize", resize);
      document.addEventListener("visibilitychange", () => { document.hidden ? stop() : start(); });
      resize();
      start();

      return {
        fps: () => fpsVal,
        start,
        stop,
        burst(x, y, n, colors, power) {
          const pw = power || 1;
          for (let i = 0; i < n; i++) {
            const life = rand(.5, .95) * Math.min(1.4, pw);
            addPart({
              kind: "debris", x, y,
              vx: rand(-160, 160) * pw, vy: rand(-260, -40) * pw,
              g: 780, vr: rand(-500, 500), rot: rand(0, 3),
              size: rand(3, 6.5), color: pickOne(colors || DEFAULT_COLORS),
              life, max: life
            });
          }
        },
        smoke(x, y) {
          for (let i = 0; i < 12; i++) {
            addPart({ kind: "debris", x: x + rand(-30, 30), y: y + rand(-8, 8), vx: rand(-18, 18), vy: rand(-70, -30), g: -12, vr: rand(-60, 60), rot: rand(0, 3), size: rand(5, 9), color: pickOne(["#5a5a5a", "#6e6e6e", "#444444"]), alpha: .5, grow: true, life: rand(.8, 1.4), max: 1.4 });
          }
        },
        orbs(n, x, y) {
          for (let i = 0; i < n; i++) {
            addPart({ kind: "orb", x: (x || W * rand(.7, .95)) + rand(-26, 26), y: (y || 64) + rand(-6, 14), vx: rand(-24, 24), vy: rand(-95, -45), g: -14, life: rand(.9, 1.5), max: 1.5 });
          }
        },
        fireworks(n) {
          const colors = ["#ff5555", "#ffd75e", "#7dff4a", "#55ffff", "#c77dff", "#ff9df5", "#ffffff"];
          for (let i = 0; i < n; i++) {
            setTimeout(() => {
              const cx = rand(W * .18, W * .82), cy = rand(H * .15, H * .45);
              const set = [];
              for (let k = 0; k < 4; k++) set.push(pickOne(colors));
              const count = 34 + (Math.random() * 18 | 0);
              for (let k = 0; k < count; k++) {
                const a = (k / count) * Math.PI * 2 + rand(-.06, .06);
                const sp = rand(60, 205);
                addPart({ kind: "spark", x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 230, drag: .985, vr: rand(-300, 300), rot: rand(0, 3), size: rand(2, 3.6), color: pickOne(set), twinkle: true, life: rand(1.1, 1.9), max: 1.9 });
              }
            }, i * 240);
          }
        },
        itemRain(colors) {
          for (let i = 0; i < 22; i++) {
            addPart({ kind: "item", x: rand(W * .05, W * .95), y: rand(-160, -16), vx: rand(-16, 16), vy: rand(120, 210), g: 60, vr: rand(120, 320), rot: rand(0, 3), colors, delay: i * .06, life: 3.4, max: 3.4 });
          }
        }
      };
    })();
    REDUCED.addEventListener("change", e => { e.matches ? FX.stop() : FX.start(); });

    /* ---------- Chunk-load reveals + rune scramble ---------- */
    (function chunkReveal() {
      const targets = document.querySelectorAll(".section-title, .project, .panel, .contrib, .terminal, .contact, .badge, .adv-screen, .github-calendar, .timeline li, .slot");
      if (!("IntersectionObserver" in window) || still()) return;
      targets.forEach(el => el.classList.add("mcu-hide"));
      let stagger = 0;
      const io = new IntersectionObserver(entries => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          const el = en.target;
          io.unobserve(el);
          el.style.animationDelay = (stagger++ % 5) * 70 + "ms";
          el.classList.add("mcu-in");
        }
      }, { threshold: 0, rootMargin: "0px 0px -7% 0px" });
      targets.forEach(el => io.observe(el));
      REDUCED.addEventListener("change", e => {
        if (e.matches) targets.forEach(el => { el.classList.remove("mcu-hide"); el.classList.add("mcu-in"); });
      });

      /* titles decode like an enchanting table */
      const GLYPHS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789#$%&";
      const titles = document.querySelectorAll(".section-title h2");
      function scramble(el) {
        const texts = [];
        for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) texts.push([n, n.textContent]);
        if (!texts.length) return;
        let frame = 0;
        const total = 16;
        (function step() {
          frame++;
          for (const [node, original] of texts) {
            const settle = (frame / total) * original.length;
            node.textContent = original.split("").map((ch, idx) =>
              /[A-Za-z0-9]/.test(ch) && idx >= settle ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : ch
            ).join("");
          }
          if (frame < total) requestAnimationFrame(step);
          else for (const [node, original] of texts) node.textContent = original;
        })();
      }
      const io2 = new IntersectionObserver(entries => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          io2.unobserve(en.target);
          scramble(en.target);
        }
      }, { threshold: .6 });
      titles.forEach(el => io2.observe(el));
    })();

    /* ---------- XP level + orbs ---------- */
    let xpLevelValue = 0;
    (function xpLevel() {
      const badge = $("mcuLevel");
      if (!badge) return;
      let level = -1, tick = false;
      const update = () => {
        tick = false;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        const p = max > 0 ? Math.min(1, scrollY / max) : 0;
        const lv = Math.round(p * 30);
        xpLevelValue = lv;
        if (lv === level) return;
        const up = level >= 0 && lv > level;
        level = lv;
        badge.textContent = "LV " + lv;
        if (up) {
          badge.classList.remove("pop"); void badge.offsetWidth; badge.classList.add("pop");
          const r = badge.getBoundingClientRect();
          FX.orbs(3 + (Math.random() * 3 | 0), r.left + r.width / 2, r.bottom + 6);
        }
      };
      addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
      addEventListener("resize", update);
      update();
    })();

    /* ---------- Block-break debris on click ---------- */
    (function clickDebris() {
      let lastClick = 0;
      addEventListener("pointerdown", e => {
        if (still()) return;
        const now = performance.now();
        if (now - lastClick < 90) return;
        lastClick = now;
        FX.burst(e.clientX, e.clientY, 8 + (Math.random() * 5 | 0));
      }, { passive: true, capture: true });
    })();

    /* ---------- Creeper fuse, boom and portal reactions ---------- */
    (function hudWatch() {
      const hud = $("sceneHud"), scene = $("scene");
      if (!hud || !scene) return;
      let lastMsg = "";
      new MutationObserver(() => {
        const m = hud.textContent;
        if (m === lastMsg) return;
        lastMsg = m;
        if (m.indexOf("SSSSSS") === 0) {
          scene.classList.add("mcu-fuse");
          return;
        }
        scene.classList.remove("mcu-fuse");
        if (m.indexOf("CREEPER! BOOM!") === 0) {
          const v = $("mcuVignette");
          if (v && !still()) { v.classList.remove("hurt"); void v.offsetWidth; v.classList.add("hurt"); }
          if (!still()) {
            document.body.classList.remove("mcu-shake"); void document.body.offsetWidth; document.body.classList.add("mcu-shake");
            const r = scene.getBoundingClientRect();
            FX.burst(r.left + r.width / 2, r.top + r.height * .72, 24, ["#7cbd4b", "#8a5f3a", "#4a4a4a", "#d9d9d9"], 1.3);
            FX.smoke(r.left + r.width / 2, r.top + r.height * .6);
          }
        } else if (m.indexOf("ENTERING THE NETHER") === 0) {
          const p = $("mcuPortalFx");
          if (p && !still()) { p.classList.remove("on"); void p.offsetWidth; p.classList.add("on"); }
          if (!still()) FX.burst(window.innerWidth / 2, window.innerHeight * .42, 26, ["#c77dff", "#8b3fe0", "#e2aaff", "#55ffff"], 1.2);
        }
      }).observe(hud, { childList: true, characterData: true, subtree: true });
    })();

    /* ---------- Fireworks: advancements + copied email ---------- */
    (function fireworks() {
      let celebrated = false;
      const seen = new Set();
      const tree = document.querySelector(".adv-tree");
      if (tree) {
        const btns = Array.from(tree.querySelectorAll(".adv button"));
        tree.addEventListener("click", () => {
          /* selection is exclusive, so remember every node ever inspected */
          setTimeout(() => {
            btns.forEach((b, i) => { if (b.getAttribute("aria-pressed") === "true") seen.add(i); });
            if (!celebrated && seen.size >= btns.length) {
              celebrated = true;
              FX.fireworks(5);
              notify("Advancement complete! Manjunatha's World");
            }
          }, 60);
        });
      }
      const toastEl = $("toast");
      if (toastEl) new MutationObserver(() => {
        if (toastEl.classList.contains("show") && /copied/i.test(toastEl.textContent) && !still()) FX.fireworks(1);
      }).observe(toastEl, { childList: true, attributes: true, attributeFilter: ["class"] });
    })();

    /* ---------- Floating blocks parallax ---------- */
    (function floaters() {
      const floats = Array.from(document.querySelectorAll(".mcu-float"));
      if (!floats.length || still()) return;
      let tick = false;
      const apply = () => {
        tick = false;
        for (const f of floats) f.style.transform = "translateY(" + (-scrollY * parseFloat(f.dataset.par)).toFixed(1) + "px)";
      };
      addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(apply); } }, { passive: true });
      apply();
    })();

    /* ---------- Chat + commands ---------- */
    const chat = $("mcuChat"), chatLog = $("mcuChatLog"), chatInput = $("mcuChatInput");
    let chatOpen = false, chatHistory = [], histIndex = 0, firstOpen = true;
    function chatLine(text, sys) {
      const div = document.createElement("div");
      div.className = "mcu-chat-line" + (sys ? " sys" : "");
      div.textContent = text;
      chatLog.appendChild(div);
      while (chatLog.children.length > 7) chatLog.firstChild.remove();
      return div;
    }
    function fadeLine(div, delay) {
      setTimeout(() => { div.classList.add("fade"); setTimeout(() => div.remove(), 650); }, delay);
    }
    function openChat(prefill) {
      chatOpen = true;
      chat.hidden = false;
      requestAnimationFrame(() => chat.classList.add("on"));
      chatInput.value = prefill || "";
      setTimeout(() => chatInput.focus(), 30);
      if (firstOpen) { firstOpen = false; chatLine("Type /help for commands. Try /gamemode creative.", true); }
    }
    function closeChat() {
      chatOpen = false;
      chat.classList.remove("on");
      chatInput.blur();
      Array.from(chatLog.children).forEach(div => fadeLine(div, 3800));
      setTimeout(() => { if (!chatOpen) chat.hidden = true; }, 4200);
    }
    function die() {
      try { sfx("CREEPER! BOOM!"); } catch (err) { /* audio unavailable */ }
      $("mcuDeathScore").textContent = "Score: " + xpLevelValue;
      $("mcuDeath").classList.add("on");
      chatLine("Manjunatha fell out of the world", true);
      if (!chatOpen) Array.from(chatLog.children).forEach(div => fadeLine(div, 4200));
      /* focus after the current key event so the same Enter cannot click Respawn */
      setTimeout(() => $("mcuRespawn").focus(), 80);
    }
    function runCommand(raw) {
      const parts = raw.split(/\s+/);
      const name = (parts[0] || "").toLowerCase();
      const arg = (parts[1] || "").toLowerCase();
      const sectionMap = { home: "#home", spawn: "#home", projects: "#projects", workbench: "#workbench", about: "#about", inventory: "#about", quests: "#quests", contact: "#contact" };
      const items = {
        diamond: { name: "Diamond", colors: ["#2bb5b0", "#b8fff6", "#16808a"] },
        emerald: { name: "Emerald", colors: ["#17b25d", "#7bf0a6", "#0c7a3e"] },
        gold: { name: "Gold Ingot", colors: ["#f4d57a", "#e3b93f", "#9a7414"] }
      };
      switch (name) {
        case "help":
          chatLine("Commands: /gamemode <creative|survival> · /time <day|night> · /weather <clear|rain|auto> · /tp <section> · /give <diamond|emerald|gold> · /firework · /seed · /kill · /clear", true);
          break;
        case "gamemode":
          if (arg === "creative" || arg === "1" || arg === "c") { creative = true; chatLine("Set own game mode to Creative Mode. You now hover and the Creeper cannot hurt you.", true); }
          else if (arg === "survival" || arg === "0" || arg === "s") { creative = false; chatLine("Set own game mode to Survival Mode. Watch the fuse.", true); }
          else chatLine("Usage: /gamemode <creative|survival>", true);
          break;
        case "time":
          if (arg === "night") { chosen = true; night = true; applyTheme(); chatLine("Set the time to 19000", true); }
          else if (arg === "day") { chosen = true; night = false; applyTheme(); chatLine("Set the time to 1000", true); }
          else chatLine("Usage: /time <day|night>", true);
          break;
        case "weather":
          if (arg === "clear" || arg === "rain") { weather = arg; chatLine("Set the weather to " + arg, true); }
          else if (arg === "auto" || arg === "cycle") { weather = "auto"; chatLine("Weather cycling re-enabled", true); }
          else chatLine("Usage: /weather <clear|rain|auto>", true);
          break;
        case "tp": {
          const sel = sectionMap[arg];
          const el = sel && document.querySelector(sel);
          if (el) { chatLine("Teleported Manjunatha to " + arg, true); el.scrollIntoView({ behavior: still() ? "auto" : "smooth" }); }
          else chatLine("Usage: /tp <home|projects|workbench|about|quests|contact>", true);
          break;
        }
        case "give": {
          const it = items[arg];
          if (it) { FX.itemRain(it.colors); chatLine("Gave 64 [" + it.name + "] to Manjunatha", true); }
          else chatLine("Usage: /give <diamond|emerald|gold>", true);
          break;
        }
        case "firework": case "fireworks":
          FX.fireworks(4); chatLine("Fireworks!", true);
          break;
        case "seed":
          chatLine("Seed: 227778393 - same as the builder's GitHub ID", true);
          break;
        case "kill":
          closeChat(); die();
          break;
        case "clear":
          chatLog.textContent = "";
          break;
        default:
          chatLine("Unknown or incomplete command. Type /help.", true);
      }
    }
    if (chat) {
      chatInput.addEventListener("keydown", e => {
        if (e.key === "Escape") { e.preventDefault(); closeChat(); return; }
        if (e.key === "Enter") {
          e.preventDefault();
          const v = chatInput.value.trim();
          chatInput.value = "";
          if (!v) { closeChat(); return; }
          chatLine("<Manjunatha> " + v);
          chatHistory.push(v); histIndex = chatHistory.length;
          closeChat();
          if (v.charAt(0) === "/") runCommand(v.slice(1));
          else chatLine("That is not a command. Prefix with / - try /help.", true);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          if (histIndex > 0) { histIndex--; chatInput.value = chatHistory[histIndex]; }
        } else if (e.key === "ArrowDown") {
          e.preventDefault();
          if (histIndex < chatHistory.length - 1) { histIndex++; chatInput.value = chatHistory[histIndex]; }
          else { histIndex = chatHistory.length; chatInput.value = ""; }
        }
      });
      addEventListener("keydown", e => {
        if (e.key === "Escape" && chatOpen) { e.preventDefault(); closeChat(); return; }
        if (chatOpen) return;
        if ($("mcuDeath").classList.contains("on")) return;
        const t = e.target;
        if (t && (/INPUT|TEXTAREA|SELECT/.test(t.tagName || "") || t.isContentEditable)) return;
        if (document.querySelector("dialog[open]")) return;
        if (e.key === "t" || e.key === "T") { e.preventDefault(); openChat(""); }
        else if (e.key === "/") { e.preventDefault(); openChat("/"); }
      });
      $("mcuRespawn").addEventListener("click", () => {
        $("mcuDeath").classList.remove("on");
        scrollTo({ top: 0, behavior: still() ? "auto" : "smooth" });
      });
      $("mcuTitleScreen").addEventListener("click", () => {
        $("mcuDeath").classList.remove("on");
        scrollTo({ top: 0, behavior: still() ? "auto" : "smooth" });
      });
    }

    /* ---------- F3 debug screen ---------- */
    (function debugScreen() {
      const dbg = $("mcuDebug");
      const coords = document.querySelector(".coordinates");
      let on = false, lastY = scrollY, facing = "south";
      const toggle = () => { on = !on; dbg.classList.toggle("on", on); };
      addEventListener("keydown", e => {
        if (e.key === "F3") {
          const t = e.target;
          if (t && /INPUT|TEXTAREA|SELECT/.test(t.tagName || "")) return;
          e.preventDefault(); toggle();
        }
      });
      if (coords) {
        coords.setAttribute("title", "Toggle the debug screen (or press F3)");
        coords.addEventListener("click", toggle);
      }
      addEventListener("scroll", () => {
        const d = scrollY - lastY;
        if (Math.abs(d) > 4) facing = d > 0 ? "south" : "north";
        lastY = scrollY;
      }, { passive: true });
      const sectionIds = ["home", "projects", "workbench", "about", "quests", "contact"];
      setInterval(() => {
        if (!on) return;
        try {
          const lines = [];
          lines.push("Manjunatha P Portfolio (vanilla/overdrive 1.0)");
          lines.push(FX.fps() + " fps T: " + (document.visibilityState === "visible" ? "smooth" : "paused"));
          lines.push("XYZ: " + Math.round(scrollX) + " / " + Math.round(scrollY) + " / 0");
          lines.push("Facing: " + facing + " (towards " + (facing === "south" ? "positive Z" : "negative Z") + ")");
          let chunk = "home";
          for (const id of sectionIds) {
            const el = document.getElementById(id);
            if (el && el.getBoundingClientRect().top <= 130) chunk = id;
          }
          lines.push("Chunk: " + chunk);
          lines.push("Biome: minecraft:cybersecurity");
          lines.push("Dimension: " + (dim === "nether" ? "minecraft:the_nether" : "minecraft:overworld"));
          lines.push("Day: " + (1 + Math.floor((worldSeconds || 0) / 60)) + " (" + Math.round(worldSeconds || 0) + "s)");
          lines.push("Entities: " + document.querySelectorAll('.adv button[aria-pressed="true"]').length + "/5 advancements");
          lines.push("Time: " + (night ? "19000 (night)" : "1000 (day)"));
          lines.push("Weather: " + (weather === "auto" ? "clear (cycling)" : weather));
          lines.push("Local Difficulty: 7th semester (HARDCORE)");
          if (performance.memory) lines.push("Memory: " + (performance.memory.usedJSHeapSize / 1048576 | 0) + "/" + (performance.memory.jsHeapSizeLimit / 1048576 | 0) + " MB");
          lines.push("F3 or click the coordinates to close");
          dbg.textContent = "";
          for (const line of lines) {
            const sp = document.createElement("span");
            sp.textContent = line;
            dbg.appendChild(sp);
          }
        } catch (err) { /* world state unavailable */ }
      }, 250);
    })();
  })();
