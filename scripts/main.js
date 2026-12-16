(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     Toast Helper
     ------------------------------------------------------------------------ */
  const toastEl = document.getElementById("toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  /* ------------------------------------------------------------------------
     Optional YouTube Override for Presentation Video
     ------------------------------------------------------------------------ */
  const cfg = window.VLG_CONFIG || {};
  if (cfg.YOUTUBE_ID && cfg.YOUTUBE_ID.trim()) {
    const stage = document.getElementById("presentationStage");
    if (stage) {
      const id = encodeURIComponent(cfg.YOUTUBE_ID.trim());
      const existing = stage.querySelector("iframe");
      if (!existing || !existing.src.includes(`/embed/${id}`)) {
        stage.innerHTML = `<iframe src="https://www.youtube.com/embed/${id}?rel=0" title="GraspVLM Presentation Video" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
      }
    }
  }

  /* ------------------------------------------------------------------------
     Placeholder Resource Links (Paper / Code before public URLs are added)
     ------------------------------------------------------------------------ */
  document.querySelectorAll("[data-soon]").forEach((el) => {
    el.addEventListener("click", (e) => {
      if (el.getAttribute("href") === "#") {
        e.preventDefault();
        showToast(el.dataset.soon || "Link will be updated upon release.");
      }
    });
  });

  /* ------------------------------------------------------------------------
     Scroll-Spy for Top Navbar & Experiment Quick-Nav
     ------------------------------------------------------------------------ */
  function setupScrollSpy(linkSelector, sectionIds) {
    const links = Array.from(document.querySelectorAll(linkSelector));
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    if (!links.length || !sections.length) return;

    function setActive(id) {
      links.forEach((a) => {
        const target = (a.getAttribute("href") || "").replace(/^#/, "");
        a.classList.toggle("active", target === id);
      });
    }

    function update() {
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 24;
      if (atBottom) {
        setActive(sections[sections.length - 1].id);
        return;
      }

      const offset = 150;
      let current = sections[0].id;
      for (const sec of sections) {
        const rect = sec.getBoundingClientRect();
        if (rect.top <= offset) {
          current = sec.id;
        }
      }
      setActive(current);
    }

    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  setupScrollSpy(".nav-links a", ["video", "abstract", "method", "experiments", "citation"]);
  setupScrollSpy(".exp-quicknav a", ["exp-benchmarks", "exp-ablations", "exp-realworld", "exp-continuous"]);

  /* ------------------------------------------------------------------------
     Segmented Tab Switchers (Benchmarks & Ablations)
     ------------------------------------------------------------------------ */
  document.querySelectorAll("[data-tab-group]").forEach((bar) => {
    const group = bar.dataset.tabGroup;
    const buttons = Array.from(bar.querySelectorAll("[data-tab]"));
    const panes = Array.from(document.querySelectorAll(`[data-tab-pane="${group}"]`));

    function activate(tabId) {
      buttons.forEach((btn) => {
        const on = btn.dataset.tab === tabId;
        btn.classList.toggle("active", on);
        btn.setAttribute("aria-selected", on ? "true" : "false");
      });
      panes.forEach((pane) => {
        pane.classList.toggle("active", pane.dataset.tabId === tabId);
      });
    }

    buttons.forEach((btn) => {
      btn.addEventListener("click", () => activate(btn.dataset.tab));
    });
  });

  /* ------------------------------------------------------------------------
     Shared Helper: Active Cue Index from Video CurrentTime
     ------------------------------------------------------------------------ */
  function cueIndexForTime(items, t) {
    let idx = 0;
    for (let i = 0; i < items.length; i++) {
      if (t + 0.06 >= items[i].t_start) idx = i;
      else break;
    }
    return idx;
  }

  /* ------------------------------------------------------------------------
     Interactive 6-Category Cluttered Grasping Player (60 Novel Objects)
     ------------------------------------------------------------------------ */
  const wallCats = window.VLG_WALL_CATEGORIES || [];
  const wallCatBar = document.getElementById("wallCategoryBar");
  const wallSpotlight = document.getElementById("wallSpotlight");
  const wallGridWrap = document.getElementById("wallGridWrap");
  const wallViewToggle = document.getElementById("wallViewToggle");
  const wallVideo = document.getElementById("wallVideo");
  const wallBadge = document.getElementById("wallVideoBadge");
  const wallWristImg = document.getElementById("wallWristImg");
  const wallTargetName = document.getElementById("wallTargetName");
  const wallStepLabel = document.getElementById("wallStepLabel");
  const wallChips = document.getElementById("wallObjectChips");

  let activeWallCatIdx = 0;
  let activeWallItemIdx = -1;
  let wallSeekLockUntil = 0;
  let wallGridMode = false;
  let wallGridBuilt = false;

  function updateWallCueUI(cat, itemIdx) {
    if (itemIdx === activeWallItemIdx) return;
    activeWallItemIdx = itemIdx;
    const item = cat.items[itemIdx];
    if (!item) return;

    wallWristImg.src = item.svg;
    wallWristImg.alt = `${cat.title}: ${item.label} wrist-view grasp candidates`;
    wallWristImg.dataset.caption = `${cat.title} (${cat.sr} SR) — ${item.label}: executed grasp pose and complementary candidates.`;
    wallTargetName.textContent = item.label;
    wallStepLabel.textContent = `${String(item.index).padStart(2, "0")} / ${cat.items.length}`;

    if (wallChips) {
      Array.from(wallChips.children).forEach((btn, i) => {
        btn.classList.toggle("active", i === itemIdx);
      });
    }
  }

  function loadWallCategory(catIdx, autoplay) {
    const cat = wallCats[catIdx];
    if (!cat || !wallVideo) return;
    activeWallCatIdx = catIdx;
    activeWallItemIdx = -1;

    if (wallCatBar) {
      Array.from(wallCatBar.querySelectorAll("button")).forEach((btn, i) => {
        btn.classList.toggle("active", i === catIdx);
        btn.setAttribute("aria-selected", i === catIdx ? "true" : "false");
      });
    }

    wallBadge.innerHTML = `<span style="width:8px;height:8px;border-radius:50%;background:${cat.accent};display:inline-block;"></span>${cat.title} &middot; ${cat.sr} SR &middot; 5&times;`;

    // Build 10 clickable object chips
    if (wallChips) {
      wallChips.innerHTML = "";
      cat.items.forEach((item, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "obj-chip" + (i === 0 ? " active" : "");
        b.innerHTML = `<span class="chip-idx">${String(item.index).padStart(2, "0")}</span><span class="chip-name">${item.label}</span>`;
        b.addEventListener("click", () => {
          wallSeekLockUntil = performance.now() + 600;
          updateWallCueUI(cat, i);
          const seekAndPlay = () => {
            try { wallVideo.currentTime = item.t_start + 0.02; } catch {}
            wallVideo.play().catch(() => {});
          };
          if (wallVideo.readyState >= 1) seekAndPlay();
          else wallVideo.addEventListener("loadedmetadata", seekAndPlay, { once: true });
        });
        wallChips.appendChild(b);
      });
    }

    updateWallCueUI(cat, 0);

    if (wallVideo.getAttribute("src") !== cat.video) {
      wallVideo.src = cat.video;
      wallVideo.load();
    } else {
      wallVideo.currentTime = 0;
    }
    if (autoplay) {
      wallVideo.play().catch(() => {});
    }
  }

  if (wallCatBar && wallCats.length) {
    wallCats.forEach((cat, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn" + (i === 0 ? " active" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", i === 0 ? "true" : "false");
      btn.innerHTML = `<span>${cat.title}</span><span class="seg-metric">${cat.sr}</span>`;
      btn.addEventListener("click", () => {
        if (wallGridMode) setWallGridMode(false);
        loadWallCategory(i, true);
      });
      wallCatBar.appendChild(btn);
    });

    wallVideo.addEventListener("timeupdate", () => {
      if (wallVideo.seeking || performance.now() < wallSeekLockUntil) return;
      const cat = wallCats[activeWallCatIdx];
      if (!cat) return;
      const idx = cueIndexForTime(cat.items, wallVideo.currentTime);
      updateWallCueUI(cat, idx);
    });

    loadWallCategory(0, false);
  }

  function buildWallGrid() {
    if (wallGridBuilt || !wallGridWrap) return;
    wallGridBuilt = true;
    wallGridWrap.innerHTML = "";

    wallCats.forEach((cat) => {
      const card = document.createElement("div");
      card.className = "wall-mini-card";
      card.innerHTML = `
        <div class="wall-mini-media">
          <video src="${cat.video}" muted loop playsinline preload="metadata"></video>
          <div class="wall-mini-pip"><img src="${cat.items[0].svg}" alt="${cat.title} wrist view" loading="lazy"></div>
        </div>
        <div class="wall-mini-bar">
          <span class="wall-mini-cat" style="color:${cat.accent};">${cat.title} &middot; ${cat.sr}</span>
          <span class="wall-mini-obj">${cat.items[0].label}</span>
        </div>
      `;
      const vid = card.querySelector("video");
      const pipImg = card.querySelector(".wall-mini-pip img");
      const objLbl = card.querySelector(".wall-mini-obj");
      let lastIdx = 0;
      vid.addEventListener("timeupdate", () => {
        const idx = cueIndexForTime(cat.items, vid.currentTime);
        if (idx !== lastIdx) {
          lastIdx = idx;
          pipImg.src = cat.items[idx].svg;
          objLbl.textContent = cat.items[idx].label;
        }
      });
      wallGridWrap.appendChild(card);
    });
  }

  function setWallGridMode(enable) {
    wallGridMode = enable;
    if (!wallSpotlight || !wallGridWrap || !wallViewToggle) return;
    wallViewToggle.classList.toggle("active", enable);
    wallViewToggle.textContent = enable ? "Spotlight View" : "All 6 Grid";
    if (enable) {
      wallVideo.pause();
      buildWallGrid();
      wallSpotlight.style.display = "none";
      wallGridWrap.style.display = "grid";
      wallGridWrap.querySelectorAll("video").forEach((v) => v.play().catch(() => {}));
    } else {
      wallGridWrap.querySelectorAll("video").forEach((v) => v.pause());
      wallGridWrap.style.display = "none";
      wallSpotlight.style.display = "block";
      wallVideo.play().catch(() => {});
    }
  }

  if (wallViewToggle) {
    wallViewToggle.addEventListener("click", () => setWallGridMode(!wallGridMode));
  }

  /* ------------------------------------------------------------------------
     Interactive 4-Scene Continuous Table Clearing Player (4 x 10 Objects)
     ------------------------------------------------------------------------ */
  const contScenes = window.VLG_CONTINUOUS_SCENES || [];
  const contBar = document.getElementById("contSceneBar");
  const contVideo = document.getElementById("contVideo");
  const contBadge = document.getElementById("contVideoBadge");
  const contWristImg = document.getElementById("contWristImg");
  const contTargetName = document.getElementById("contTargetName");
  const contStepLabel = document.getElementById("contStepLabel");
  const contChips = document.getElementById("contStepChips");

  let activeContIdx = 0;
  let activeContStep = -1;
  let contSeekLockUntil = 0;

  function updateContCueUI(sc, stepIdx) {
    if (stepIdx === activeContStep) return;
    activeContStep = stepIdx;
    const st = sc.steps[stepIdx];
    if (!st) return;

    contWristImg.src = st.svg;
    contWristImg.alt = `${sc.title} step ${st.index}: ${st.label}`;
    contWristImg.dataset.caption = `${sc.title} (Step ${st.index}/10) — ${st.label}: live wrist-view prediction during continuous clearing.`;
    contTargetName.textContent = st.label;
    contStepLabel.textContent = `${String(st.index).padStart(2, "0")} / ${sc.steps.length}`;

    if (contChips) {
      Array.from(contChips.children).forEach((btn, i) => {
        btn.classList.toggle("active", i === stepIdx);
      });
    }
  }

  function loadContScene(scIdx, autoplay) {
    const sc = contScenes[scIdx];
    if (!sc || !contVideo) return;
    activeContIdx = scIdx;
    activeContStep = -1;

    if (contBar) {
      Array.from(contBar.querySelectorAll("button")).forEach((btn, i) => {
        btn.classList.toggle("active", i === scIdx);
        btn.setAttribute("aria-selected", i === scIdx ? "true" : "false");
      });
    }

    contBadge.innerHTML = `<span style="width:8px;height:8px;border-radius:50%;background:${sc.accent};display:inline-block;"></span>${sc.title} &middot; 10 Sequential Grasps &middot; 5&times;`;

    if (contChips) {
      contChips.innerHTML = "";
      sc.steps.forEach((st, i) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "obj-chip" + (i === 0 ? " active" : "");
        b.innerHTML = `<span class="chip-idx">${String(st.index).padStart(2, "0")}</span><span class="chip-name">${st.label}</span>`;
        b.addEventListener("click", () => {
          contSeekLockUntil = performance.now() + 600;
          updateContCueUI(sc, i);
          const seekAndPlay = () => {
            try { contVideo.currentTime = st.t_start + 0.02; } catch {}
            contVideo.play().catch(() => {});
          };
          if (contVideo.readyState >= 1) seekAndPlay();
          else contVideo.addEventListener("loadedmetadata", seekAndPlay, { once: true });
        });
        contChips.appendChild(b);
      });
    }

    updateContCueUI(sc, 0);

    if (contVideo.getAttribute("src") !== sc.video) {
      contVideo.src = sc.video;
      contVideo.load();
    } else {
      contVideo.currentTime = 0;
    }
    if (autoplay) {
      contVideo.play().catch(() => {});
    }
  }

  if (contBar && contScenes.length) {
    contScenes.forEach((sc, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "seg-btn" + (i === 0 ? " active" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", i === 0 ? "true" : "false");
      btn.innerHTML = `<span style="width:7px;height:7px;border-radius:50%;background:${sc.accent};display:inline-block;"></span><span>${sc.title}</span><span class="seg-metric">10 objs</span>`;
      btn.addEventListener("click", () => loadContScene(i, true));
      contBar.appendChild(btn);
    });

    contVideo.addEventListener("timeupdate", () => {
      if (contVideo.seeking || performance.now() < contSeekLockUntil) return;
      const sc = contScenes[activeContIdx];
      if (!sc) return;
      const idx = cueIndexForTime(sc.steps, contVideo.currentTime);
      updateContCueUI(sc, idx);
    });

    loadContScene(0, false);
  }

  /* ------------------------------------------------------------------------
     Viewport-Aware Autoplay/Pause for Muted Real-World Demo Videos
     ------------------------------------------------------------------------ */
  if ("IntersectionObserver" in window) {
    const autoVideos = [wallVideo, contVideo].filter(Boolean);
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const v = entry.target;
          if (v === wallVideo && wallGridMode) return;
          if (entry.isIntersecting) {
            v.play().catch(() => {});
          } else {
            v.pause();
          }
        });
      },
      { threshold: 0.25 }
    );
    autoVideos.forEach((v) => io.observe(v));
  }

  /* ------------------------------------------------------------------------
     Image Lightbox (Click-to-Zoom on Diagrams & Figures)
     ------------------------------------------------------------------------ */
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxClose = document.getElementById("lightboxClose");

  function openLightbox(src, alt, caption, isLightBg) {
    if (!lightbox || !lightboxImg) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || "";
    lightboxImg.classList.toggle("light-bg", !!isLightBg);
    lightboxCaption.textContent = caption || alt || "";
    lightbox.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("open");
    document.body.style.overflow = "";
  }

  document.addEventListener("click", (e) => {
    const img = e.target.closest("img[data-zoom]");
    if (!img) return;
    openLightbox(
      img.currentSrc || img.src,
      img.alt,
      img.dataset.caption || img.alt,
      img.dataset.lightBg === "true"
    );
  });

  if (lightboxClose) lightboxClose.addEventListener("click", closeLightbox);
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });

  /* ------------------------------------------------------------------------
     BibTeX Copy Button
     ------------------------------------------------------------------------ */
  const copyBtn = document.getElementById("copyBibtexBtn");
  const bibCode = document.getElementById("bibtexCode");
  if (copyBtn && bibCode) {
    copyBtn.addEventListener("click", async () => {
      const text = bibCode.textContent.trim();
      try {
        await navigator.clipboard.writeText(text);
        copyBtn.classList.add("copied");
        copyBtn.textContent = "Copied!";
        showToast("BibTeX copied to clipboard");
        setTimeout(() => {
          copyBtn.classList.remove("copied");
          copyBtn.textContent = "Copy BibTeX";
        }, 2000);
      } catch {
        const range = document.createRange();
        range.selectNodeContents(bibCode);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        showToast("Selected BibTeX — press Ctrl/Cmd+C to copy");
      }
    });
  }
})();
