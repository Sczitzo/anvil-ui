(() => {
  "use strict";

  const root = document.documentElement;
  const themeButtons = document.querySelectorAll("[data-theme-pick]");
  const modeToggle = document.getElementById("mode-toggle");
  const modeLabel = document.getElementById("mode-toggle-label");
  const themeColorMeta = document.getElementById("sr-theme-color");
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  function syncThemeColorMeta() {
    if (!themeColorMeta) return;
    const bg = getComputedStyle(root).getPropertyValue("--av-bg").trim();
    if (bg) themeColorMeta.setAttribute("content", bg);
  }

  // ------------------------------------------------------------------
  // 1. Theme & Light/Dark Mode Switcher
  // ------------------------------------------------------------------
  function setTheme(theme) {
    root.setAttribute("data-theme", theme);
    themeButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.themePick === theme));
    });
    syncThemeColorMeta();
    refreshShaderThemeColors();
    renderExportSnippet();
    renderBridgeSnippet();
    renderAllShadersStaticIfPaused();
  }

  function setMode(mode) {
    root.setAttribute("data-mode", mode);
    const isDark = mode === "dark";
    modeToggle.setAttribute("aria-pressed", String(isDark));
    modeLabel.textContent = isDark ? "Light Mode" : "Dark Mode";
    syncThemeColorMeta();
    refreshShaderThemeColors();
    renderExportSnippet();
    renderBridgeSnippet();
    renderAllShadersStaticIfPaused();
  }

  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => setTheme(btn.dataset.themePick));
  });

  modeToggle.addEventListener("click", () => {
    const current = root.getAttribute("data-mode") || "light";
    setMode(current === "light" ? "dark" : "light");
  });

  // ------------------------------------------------------------------
  // 2. Loading Button Toggle
  // ------------------------------------------------------------------
  const loadingBtn = document.getElementById("loading-demo-btn");
  const loadingLabel = document.getElementById("loading-demo-label");
  const loadingSpinner = loadingBtn.querySelector(".av-spinner");
  let loadingTimer = null;

  loadingBtn.addEventListener("click", () => {
    if (loadingBtn.getAttribute("aria-busy") === "true") return;
    loadingBtn.setAttribute("aria-busy", "true");
    loadingBtn.disabled = true;
    loadingSpinner.hidden = false;
    loadingLabel.textContent = "Compiling...";
    clearTimeout(loadingTimer);
    loadingTimer = setTimeout(() => {
      loadingBtn.setAttribute("aria-busy", "false");
      loadingBtn.disabled = false;
      loadingSpinner.hidden = true;
      loadingLabel.textContent = "Test Loading";
      showToast("success", "Ready", "Loading state completed cleanly.");
    }, 900);
  });

  // ------------------------------------------------------------------
  // 3. Input Validation
  // ------------------------------------------------------------------
  const emailForm = document.getElementById("input-validation-form");
  const emailInput = document.getElementById("demo-email");
  const emailMsg = document.getElementById("demo-email-msg");

  emailForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const val = emailInput.value.trim();
    const looksValid = val.includes("@") && val.includes(".");
    if (!looksValid) {
      emailInput.setAttribute("aria-invalid", "true");
      emailMsg.className = "av-error-text";
      emailMsg.textContent = "Enter a valid email address like builder@anvil-ui.dev.";
      emailInput.focus();
      return;
    }
    emailInput.setAttribute("aria-invalid", "false");
    emailMsg.className = "av-hint";
    emailMsg.textContent = `Verified ${val}.`;
    showToast("success", "Email Validated", `${val} passed client validation.`);
  });

  // ------------------------------------------------------------------
  // 4. Accessible Dialog (Focus Trap + Escape + Restore)
  // ------------------------------------------------------------------
  const openDialogBtn = document.getElementById("open-dialog-btn");
  const dialogBackdrop = document.getElementById("demo-dialog-backdrop");
  const dialogEl = document.getElementById("demo-dialog");
  const dialogCloseX = document.getElementById("dialog-close-x");
  const dialogCancelBtn = document.getElementById("dialog-cancel-btn");
  const dialogConfirmBtn = document.getElementById("dialog-confirm-btn");
  const dialogStatus = document.getElementById("dialog-status-readout");
  let lastTrigger = null;

  function getFocusable(container) {
    return Array.from(
      container.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  function openDialog() {
    lastTrigger = document.activeElement;
    dialogBackdrop.hidden = false;
    const focusables = getFocusable(dialogEl);
    if (focusables.length > 0) focusables[0].focus();
    dialogStatus.textContent = "Dialog open — press Escape to dismiss.";
  }

  function closeDialog(reasonText) {
    if (dialogBackdrop.hidden) return;
    dialogBackdrop.hidden = true;
    dialogStatus.textContent = reasonText;
    if (lastTrigger && typeof lastTrigger.focus === "function") {
      lastTrigger.focus();
    }
  }

  openDialogBtn.addEventListener("click", openDialog);
  dialogCloseX.addEventListener("click", () => closeDialog("Dialog dismissed via close button."));
  dialogCancelBtn.addEventListener("click", () => closeDialog("Dialog cancelled; focus restored."));
  dialogConfirmBtn.addEventListener("click", () => {
    closeDialog("Export confirmed; focus restored.");
    showToast("success", "Themes Exported", "All 10 token & upstream bridge files verified.");
  });

  dialogBackdrop.addEventListener("click", (e) => {
    if (e.target === dialogBackdrop) {
      closeDialog("Dialog dismissed via backdrop.");
    }
  });

  // ------------------------------------------------------------------
  // 5. Accessible Tabs (ArrowLeft / ArrowRight / Home / End)
  // ------------------------------------------------------------------
  let activeExportLang = "rust";
  let activeBridgeTarget = "gpui";

  document.querySelectorAll("[data-tabs]").forEach((group) => {
    const tabs = Array.from(group.querySelectorAll('[role="tab"]'));
    const panels = Array.from(group.querySelectorAll('[role="tabpanel"]'));
    const kind = group.dataset.tabs;

    function activateTab(nextTab) {
      tabs.forEach((t) => {
        const selected = t === nextTab;
        t.setAttribute("aria-selected", String(selected));
        t.tabIndex = selected ? 0 : -1;
      });

      if (kind === "lang-export-tabs") {
        activeExportLang = nextTab.dataset.lang || "rust";
        panels[0].setAttribute("aria-labelledby", nextTab.id);
        renderExportSnippet();
      } else if (kind === "bridge-tabs") {
        activeBridgeTarget = nextTab.dataset.bridge || "gpui";
        panels[0].setAttribute("aria-labelledby", nextTab.id);
        renderBridgeSnippet();
      } else {
        const targetId = nextTab.getAttribute("aria-controls");
        panels.forEach((p) => {
          p.hidden = p.id !== targetId;
        });
      }
    }

    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => activateTab(tab));
      tab.addEventListener("keydown", (e) => {
        let nextIdx = null;
        if (e.key === "ArrowRight") nextIdx = (idx + 1) % tabs.length;
        else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === "Home") nextIdx = 0;
        else if (e.key === "End") nextIdx = tabs.length - 1;
        if (nextIdx !== null) {
          e.preventDefault();
          activateTab(tabs[nextIdx]);
          tabs[nextIdx].focus();
        }
      });
    });
  });

  // ------------------------------------------------------------------
  // 6. Accessible Select (Combobox + Listbox)
  // ------------------------------------------------------------------
  const selectRoot = document.querySelector('[data-select="adapter-select"]');
  const selectTrigger = selectRoot.querySelector(".av-select__trigger");
  const selectValueSpan = selectRoot.querySelector(".av-select__value");
  const listbox = selectRoot.querySelector(".av-select__listbox");
  const options = Array.from(listbox.querySelectorAll('[role="option"]'));
  const selectReadout = document.getElementById("select-readout");
  let activeOptIdx = 0;

  function openSelect() {
    listbox.hidden = false;
    selectTrigger.setAttribute("aria-expanded", "true");
    highlightOption(activeOptIdx);
  }

  function closeSelect() {
    listbox.hidden = true;
    selectTrigger.setAttribute("aria-expanded", "false");
    selectTrigger.removeAttribute("aria-activedescendant");
  }

  function highlightOption(idx) {
    activeOptIdx = Math.max(0, Math.min(options.length - 1, idx));
    options.forEach((o, i) => o.classList.toggle("is-active", i === activeOptIdx));
    selectTrigger.setAttribute("aria-activedescendant", options[activeOptIdx].id);
  }

  function chooseOption(idx) {
    const opt = options[idx];
    options.forEach((o) => o.setAttribute("aria-selected", String(o === opt)));
    selectValueSpan.textContent = opt.textContent;
    selectReadout.textContent = `Selected adapter: ${opt.dataset.value}`;
    activeOptIdx = idx;
    closeSelect();
    selectTrigger.focus();
  }

  selectTrigger.addEventListener("click", () => {
    if (listbox.hidden) openSelect();
    else closeSelect();
  });

  selectTrigger.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (listbox.hidden) openSelect();
      else highlightOption((activeOptIdx + 1) % options.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (listbox.hidden) openSelect();
      else highlightOption((activeOptIdx - 1 + options.length) % options.length);
    } else if (e.key === "Home" && !listbox.hidden) {
      e.preventDefault();
      highlightOption(0);
    } else if (e.key === "End" && !listbox.hidden) {
      e.preventDefault();
      highlightOption(options.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (listbox.hidden) openSelect();
      else chooseOption(activeOptIdx);
    } else if (e.key === "Escape" || e.key === "Tab") {
      closeSelect();
    }
  });

  options.forEach((opt, idx) => {
    opt.addEventListener("click", () => chooseOption(idx));
  });

  document.addEventListener("click", (e) => {
    if (!selectRoot.contains(e.target)) closeSelect();
  });

  // ------------------------------------------------------------------
  // 7. Toast Notifications (aria-live + focus/hover pause + Escape)
  // ------------------------------------------------------------------
  const toastViewport = document.getElementById("toast-viewport");

  function showToast(variant, title, message) {
    const toast = document.createElement("div");
    toast.className = `av-toast av-toast--${variant}`;

    const dot = document.createElement("span");
    dot.className = "av-toast__dot";
    dot.setAttribute("aria-hidden", "true");

    const body = document.createElement("div");
    body.className = "av-toast__body";
    const t = document.createElement("div");
    t.className = "av-toast__title";
    t.textContent = title;
    const m = document.createElement("div");
    m.className = "av-toast__message";
    m.textContent = message;
    body.append(t, m);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "av-btn av-btn--ghost av-btn--sm";
    closeBtn.setAttribute("aria-label", "Dismiss notification");
    closeBtn.textContent = "Close";

    let timer = setTimeout(() => toast.remove(), 4200);
    const pauseTimer = () => clearTimeout(timer);
    const resumeTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => toast.remove(), 2200);
    };
    toast.addEventListener("mouseenter", pauseTimer);
    toast.addEventListener("focusin", pauseTimer);
    toast.addEventListener("mouseleave", resumeTimer);
    toast.addEventListener("focusout", resumeTimer);
    closeBtn.addEventListener("click", () => {
      clearTimeout(timer);
      toast.remove();
    });

    toast.append(dot, body, closeBtn);
    toastViewport.appendChild(toast);
  }

  document.querySelectorAll("[data-toast-trigger]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const v = btn.dataset.toastTrigger;
      const copy = {
        info: ["Registry Ready", "26 v0.5.0 modular assets indexed in core/registry.json."],
        success: ["Build Verified", "All WCAG contrast checks, shaders, and Rust tests passed."],
        warning: ["Unsaved Tokens", "Run generate_tokens.py after editing themes.json."],
        danger: ["Contrast Alert", "Foreground/background ratio fell below 4.5:1."],
      }[v] || ["Notice", "Action completed."];
      showToast(v, copy[0], copy[1]);
    });
  });

  // ------------------------------------------------------------------
  // 8. SaaS Dashboard Filtering & Navigation
  // ------------------------------------------------------------------
  const dashRows = [
    { artifact: "gpui-kit.json", target: "longbridge/gpui-kit", status: "Passing", tone: "success", updated: "1m ago" },
    { artifact: "dx-components-forge.css", target: "dioxus-components", status: "Passing", tone: "success", updated: "1m ago" },
    { artifact: "forge-aurora.wgsl", target: "wgpu + WebGPU", status: "Passing", tone: "primary", updated: "2m ago" },
    { artifact: "anvil-ui::blocks", target: "7 Rust blocks", status: "Passing", tone: "success", updated: "2m ago" },
    { artifact: "wcag-contrast-gate", target: "6 palettes", status: "Passing", tone: "success", updated: "Just now" },
  ];

  const dashBody = document.getElementById("dash-table-body");
  const dashEmpty = document.getElementById("dash-empty-state");
  const dashSearch = document.getElementById("dash-search");
  const dashClearBtn = document.getElementById("dash-clear-filter");
  const dashNavBtns = document.querySelectorAll("[data-dash-nav]");
  const dashSubtitle = document.getElementById("dash-view-subtitle");

  function renderDashboardRows(query) {
    const q = query.trim().toLowerCase();
    const filtered = dashRows.filter(
      (r) =>
        r.artifact.toLowerCase().includes(q) ||
        r.target.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
    );
    dashBody.innerHTML = "";
    if (filtered.length === 0) {
      dashEmpty.hidden = false;
      return;
    }
    dashEmpty.hidden = true;
    filtered.forEach((row) => {
      const tr = document.createElement("tr");
      const tdName = document.createElement("td");
      tdName.textContent = row.artifact;
      const tdTarget = document.createElement("td");
      tdTarget.textContent = row.target;
      const tdStatus = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = `av-badge av-badge--${row.tone}`;
      badge.textContent = row.status;
      tdStatus.appendChild(badge);
      const tdUpdated = document.createElement("td");
      tdUpdated.className = "av-tabular";
      tdUpdated.textContent = row.updated;
      tr.append(tdName, tdTarget, tdStatus, tdUpdated);
      dashBody.appendChild(tr);
    });
  }

  dashSearch.addEventListener("input", () => renderDashboardRows(dashSearch.value));
  dashClearBtn.addEventListener("click", () => {
    dashSearch.value = "";
    renderDashboardRows("");
    dashSearch.focus();
  });

  dashNavBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      dashNavBtns.forEach((b) => b.removeAttribute("aria-current"));
      btn.setAttribute("aria-current", "page");
      const view = btn.dataset.dashNav;
      if (view === "tokens") dashSubtitle.textContent = "All 10 token and upstream bridge files match themes.json.";
      else if (view === "settings") dashSubtitle.textContent = "MIT open source — no subscriptions or external keys required.";
      else dashSubtitle.textContent = "Live filter across recent token and crate builds.";
    });
  });

  renderDashboardRows("");

  // ------------------------------------------------------------------
  // 9. AI Chat Workspace
  // ------------------------------------------------------------------
  const aiMessages = document.getElementById("ai-messages");
  const aiForm = document.getElementById("ai-composer-form");
  const aiInput = document.getElementById("ai-prompt-input");
  const aiCopyBtn = document.getElementById("ai-copy-btn");
  const aiSnippet = document.getElementById("ai-code-snippet");
  const aiThreadBtns = document.querySelectorAll("[data-ai-thread]");
  const aiNewChatBtn = document.getElementById("ai-new-chat");

  let copyTimer = null;
  aiCopyBtn.addEventListener("click", async () => {
    clearTimeout(copyTimer);
    try {
      await navigator.clipboard.writeText(aiSnippet.textContent);
      aiCopyBtn.textContent = "Copied";
    } catch {
      aiCopyBtn.textContent = "Copy unavailable";
    }
    copyTimer = setTimeout(() => {
      aiCopyBtn.textContent = "Copy";
    }, 1500);
  });

  aiForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const prompt = aiInput.value.trim();
    if (!prompt) return;

    const userMsg = document.createElement("div");
    userMsg.className = "av-msg av-msg--user";
    userMsg.textContent = prompt;
    aiMessages.appendChild(userMsg);

    const reply = document.createElement("div");
    reply.className = "av-msg av-msg--assistant";
    const card = document.createElement("div");
    card.className = "av-card";
    const body = document.createElement("div");
    body.className = "av-card__body";
    body.textContent = `Matched "${prompt}" against core/registry.json: run \`cargo run -p anvil-cli -- list\` to inspect all 26 v0.5.0 modular assets.`;
    card.appendChild(body);
    reply.appendChild(card);
    aiMessages.appendChild(reply);

    aiInput.value = "";
    aiMessages.scrollTop = aiMessages.scrollHeight;
  });

  aiThreadBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      aiThreadBtns.forEach((b) => b.removeAttribute("aria-current"));
      btn.setAttribute("aria-current", "page");
    });
  });

  aiNewChatBtn.addEventListener("click", () => {
    aiMessages.innerHTML = "";
    const note = document.createElement("div");
    note.className = "av-msg av-msg--assistant";
    note.innerHTML = '<div class="av-card"><div class="av-card__body">Started a fresh thread. Ask about any block, WGSL shader, or upstream theme bridge.</div></div>';
    aiMessages.appendChild(note);
    aiInput.focus();
  });

  // ------------------------------------------------------------------
  // 10. Wave 2: GPU Shaders Gallery (Canvas Mirror of core/shaders/*.wgsl)
  // ------------------------------------------------------------------
  const WGSL_UNIFORMS_HEADER = `struct AnvilUniforms {
    time: f32, width: f32, height: f32, mouse_x: f32, mouse_y: f32,
    primary_r: f32, primary_g: f32, primary_b: f32,
    accent_r: f32, accent_g: f32, accent_b: f32,
    bg_r: f32, bg_g: f32, bg_b: f32, _pad0: f32, _pad1: f32,
};

@group(0) @binding(0)
var<uniform> u: AnvilUniforms;

@vertex
fn vs_main(@builtin(vertex_index) idx: u32) -> @builtin(position) vec4<f32> {
    let x = f32(i32(idx & 1u) * 4 - 1);
    let y = f32(i32(idx & 2u) * 2 - 1);
    return vec4<f32>(x, y, 0.0, 1.0);
}`;

  const WGSL_SOURCES = {
    "forge-aurora": `${WGSL_UNIFORMS_HEADER}

@fragment
fn fs_main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let uv = vec2<f32>(pos.x / max(u.width, 1.0), pos.y / max(u.height, 1.0));
    let bg = vec3<f32>(u.bg_r, u.bg_g, u.bg_b);
    let primary = vec3<f32>(u.primary_r, u.primary_g, u.primary_b);
    let accent = vec3<f32>(u.accent_r, u.accent_g, u.accent_b);
    let wave_a = sin(uv.x * 4.2 + u.time * 0.55 + cos(uv.y * 2.5 - u.time * 0.35));
    let wave_b = cos(uv.x * 2.8 - u.time * 0.4 + sin(uv.y * 3.1 + u.time * 0.25));
    let band = smoothstep(-0.35, 0.85, 0.5 * wave_a + 0.5 * wave_b) * (1.0 - abs(uv.y - 0.5) * 1.15);
    let tint = mix(primary, accent, clamp(0.5 + 0.5 * sin(uv.x * 3.0 + u.time * 0.3), 0.0, 1.0));
    return vec4<f32>(mix(bg, tint, clamp(band * 0.32, 0.0, 0.38)), 1.0);
}`,
    "anvil-grid-pulse": `${WGSL_UNIFORMS_HEADER}

@fragment
fn fs_main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let bg = vec3<f32>(u.bg_r, u.bg_g, u.bg_b);
    let primary = vec3<f32>(u.primary_r, u.primary_g, u.primary_b);
    let accent = vec3<f32>(u.accent_r, u.accent_g, u.accent_b);
    let grid_uv = fract(pos.xy / 24.0) - vec2<f32>(0.5, 0.5);
    let pointer = vec2<f32>(u.mouse_x * max(u.width, 1.0), u.mouse_y * max(u.height, 1.0));
    let dist_mouse = length(pos.xy - pointer);
    let ripple = 0.5 + 0.5 * sin(dist_mouse * 0.035 - u.time * 2.4);
    let focus = exp(-dist_mouse / 190.0);
    let radius = 0.09 + 0.14 * focus + 0.05 * ripple * focus;
    let dot_mask = 1.0 - smoothstep(radius - 0.03, radius + 0.03, length(grid_uv));
    return vec4<f32>(mix(bg, mix(primary, accent, focus), dot_mask * clamp(0.18 + 0.42 * focus, 0.0, 0.65)), 1.0);
}`,
    "obsidian-plasma": `${WGSL_UNIFORMS_HEADER}

@fragment
fn fs_main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let uv = vec2<f32>(pos.x / max(u.width, 1.0), pos.y / max(u.height, 1.0));
    let bg = vec3<f32>(u.bg_r, u.bg_g, u.bg_b);
    let primary = vec3<f32>(u.primary_r, u.primary_g, u.primary_b);
    let accent = vec3<f32>(u.accent_r, u.accent_g, u.accent_b);
    let p = uv * 3.2;
    let field = (sin(p.x * 1.4 + u.time * 0.6) + sin(p.y * 1.7 - u.time * 0.5) + sin((p.x + p.y) * 1.1 + u.time * 0.4)) / 3.0;
    let contour = 1.0 - smoothstep(0.0, 0.16, abs(fract(field * 3.0) - 0.5));
    let blend = mix(primary, accent, clamp(0.5 + 0.5 * field, 0.0, 1.0));
    return vec4<f32>(mix(bg, blend, clamp(0.14 + 0.24 * contour, 0.0, 0.42)), 1.0);
}`,
  };

  Object.entries(WGSL_SOURCES).forEach(([id, src]) => {
    const codeEl = document.getElementById(`wgsl-${id}`);
    if (codeEl) codeEl.textContent = src;
  });

  document.querySelectorAll("[data-shader-copy]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.shaderCopy;
      const src = WGSL_SOURCES[id] || "";
      try {
        await navigator.clipboard.writeText(src);
        showToast("success", "WGSL Copied", `${id}.wgsl snippet copied (full source in core/shaders/${id}.wgsl).`);
      } catch {
        showToast("info", "WGSL Ready", `Full source lives in core/shaders/${id}.wgsl.`);
      }
    });
  });

  function hexToRgbTuple(hex) {
    const clean = hex.trim().replace("#", "");
    if (clean.length !== 6) return [24, 24, 27];
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }

  const mixRgb = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

  function readCssVar(name) {
    return getComputedStyle(root).getPropertyValue(name).trim();
  }

  const shaderStates = new Map();
  let shaderThemeColors = {
    bg: [255, 255, 255],
    primary: [24, 24, 27],
    accent: [39, 39, 42],
  };

  function refreshShaderThemeColors() {
    shaderThemeColors = {
      bg: hexToRgbTuple(readCssVar("--av-bg") || "#ffffff"),
      primary: hexToRgbTuple(readCssVar("--av-primary") || "#18181b"),
      accent: hexToRgbTuple(readCssVar("--av-accent") || "#27272a"),
    };
  }

  function shouldRunShader(state) {
    return (
      !state.paused &&
      state.inView &&
      document.visibilityState === "visible"
    );
  }

  function syncShaderLoop(id, state) {
    if (state.dirty && state.inView && document.visibilityState === "visible") {
      state.dirty = false;
      drawShaderFrame(id, state.canvas, state, state.time);
    }
    if (shouldRunShader(state)) {
      startShaderLoop(id, state);
    } else if (state.raf !== null) {
      cancelAnimationFrame(state.raf);
      state.raf = null;
      state.lastTs = null;
    }
  }

  function drawShaderFrame(id, canvas, state, timeSec) {
    const w = state.width;
    const h = state.height;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { bg, primary, accent } = shaderThemeColors;

    ctx.fillStyle = `rgb(${bg[0]}, ${bg[1]}, ${bg[2]})`;
    ctx.fillRect(0, 0, w, h);

    if (id === "forge-aurora") {
      for (let i = 0; i < 3; i++) {
        const cx = w * (0.25 + 0.25 * i + 0.14 * Math.sin(timeSec * (0.45 + i * 0.15) + i));
        const cy = h * (0.45 + 0.18 * Math.cos(timeSec * 0.4 + i * 1.4));
        const r = Math.max(w, h) * 0.55;
        const col = mixRgb(primary, accent, i / 2);
        const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
        grad.addColorStop(0, `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0.34)`);
        grad.addColorStop(1, `rgba(${bg[0]}, ${bg[1]}, ${bg[2]}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }
    } else if (id === "anvil-grid-pulse") {
      const cell = 18;
      const mx = state.mouseX * w;
      const my = state.mouseY * h;
      for (let y = cell / 2; y < h; y += cell) {
        for (let x = cell / 2; x < w; x += cell) {
          const d = Math.hypot(x - mx, y - my);
          const focus = Math.exp(-d / 110);
          const ripple = 0.5 + 0.5 * Math.sin(d * 0.05 - timeSec * 2.5);
          const radius = 1.6 + 2.6 * focus + 0.7 * ripple * focus;
          const col = mixRgb(primary, accent, focus);
          ctx.fillStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, ${0.22 + 0.55 * focus})`;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (id === "obsidian-plasma") {
      const bands = 14;
      for (let i = 0; i < bands; i++) {
        const yBase = (i / (bands - 1)) * h;
        const col = mixRgb(primary, accent, i / (bands - 1));
        ctx.strokeStyle = `rgba(${col[0]}, ${col[1]}, ${col[2]}, 0.34)`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 12) {
          const wave =
            Math.sin(x * 0.02 + timeSec * 0.9 + i * 0.45) * 10 +
            Math.cos(x * 0.012 - timeSec * 0.6 + i * 0.25) * 7;
          const y = yBase + wave;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
  }

  refreshShaderThemeColors();
  syncThemeColorMeta();

  const shaderResizeObserver =
    typeof ResizeObserver === "function"
      ? new ResizeObserver((entries) => {
          entries.forEach((entry) => {
            const canvas = entry.target;
            const id = canvas.dataset.shader;
            const state = shaderStates.get(id);
            if (!state) return;
            const rawW = entry.contentRect.width;
            const rawH = entry.contentRect.height;
            if (rawW <= 0 || rawH <= 0) return;
            const nextW = Math.max(240, Math.round(rawW));
            const nextH = Math.max(135, Math.round(rawH));
            state.cssWidth = rawW;
            state.cssHeight = rawH;
            if (state.width !== nextW || state.height !== nextH) {
              state.width = nextW;
              state.height = nextH;
              if (state.inView && document.visibilityState === "visible") {
                state.dirty = false;
                drawShaderFrame(id, canvas, state, state.time);
              } else {
                state.dirty = true;
              }
            }
          });
        })
      : null;

  const shaderIntersectionObserver =
    typeof IntersectionObserver === "function"
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              const id = entry.target.dataset.shader;
              const state = shaderStates.get(id);
              if (!state) return;
              state.inView = entry.isIntersecting;
              syncShaderLoop(id, state);
            });
          },
          { threshold: 0.01 }
        )
      : null;

  const shaderCanvases = Array.from(document.querySelectorAll(".av-shader-canvas"));
  const shaderInitRects = shaderCanvases.map((canvas) => canvas.getBoundingClientRect());

  shaderCanvases.forEach((canvas, idx) => {
    const id = canvas.dataset.shader;
    const initRect = shaderInitRects[idx];
    const cssW = initRect.width > 0 ? initRect.width : 320;
    const cssH = initRect.height > 0 ? initRect.height : 180;
    const state = {
      paused: reducedMotionQuery.matches,
      inView: shaderIntersectionObserver === null,
      cssWidth: cssW,
      cssHeight: cssH,
      width: Math.max(240, Math.round(cssW)),
      height: Math.max(135, Math.round(cssH)),
      dirty: false,
      mouseX: 0.5,
      mouseY: 0.5,
      time: 0.6,
      raf: null,
      lastTs: null,
      syncBtn: null,
      canvas,
    };
    shaderStates.set(id, state);
    if (shaderResizeObserver) shaderResizeObserver.observe(canvas);
    if (shaderIntersectionObserver) shaderIntersectionObserver.observe(canvas);

    const toggleBtn = document.querySelector(`[data-shader-toggle="${id}"]`);
    if (toggleBtn) {
      const shaderName = toggleBtn.dataset.shaderName || id;
      const syncBtn = () => {
        const action = state.paused ? "Play" : "Pause";
        toggleBtn.textContent = action;
        toggleBtn.setAttribute("aria-label", `${action} ${shaderName}`);
      };
      state.syncBtn = syncBtn;
      syncBtn();
      toggleBtn.addEventListener("click", () => {
        state.paused = !state.paused;
        state.lastTs = null;
        syncBtn();
        syncShaderLoop(id, state);
      });
    }

    canvas.addEventListener("pointermove", (e) => {
      if (state.cssWidth > 0 && state.cssHeight > 0) {
        state.mouseX = Math.max(0, Math.min(1, e.offsetX / state.cssWidth));
        state.mouseY = Math.max(0, Math.min(1, e.offsetY / state.cssHeight));
        if (!shouldRunShader(state)) drawShaderFrame(id, canvas, state, state.time);
      }
    });

    drawShaderFrame(id, canvas, state, state.time);
    syncShaderLoop(id, state);
  });

  function startShaderLoop(id, state) {
    if (state.raf !== null) return;
    const step = (ts) => {
      if (!shouldRunShader(state)) {
        state.raf = null;
        state.lastTs = null;
        return;
      }
      if (state.lastTs !== null) {
        state.time += Math.min(0.05, (ts - state.lastTs) / 1000);
      }
      state.lastTs = ts;
      drawShaderFrame(id, state.canvas, state, state.time);
      state.raf = requestAnimationFrame(step);
    };
    state.raf = requestAnimationFrame(step);
  }

  document.addEventListener("visibilitychange", () => {
    shaderStates.forEach((state, id) => syncShaderLoop(id, state));
  });

  if (typeof reducedMotionQuery.addEventListener === "function") {
    reducedMotionQuery.addEventListener("change", (event) => {
      shaderStates.forEach((state, id) => {
        state.paused = event.matches;
        if (state.syncBtn) state.syncBtn();
        syncShaderLoop(id, state);
      });
    });
  }

  function renderAllShadersStaticIfPaused() {
    shaderStates.forEach((state, id) => {
      drawShaderFrame(id, state.canvas, state, state.time);
    });
  }

  // ------------------------------------------------------------------
  // 11. Wave 2: Pricing Grid Billing Toggle
  // ------------------------------------------------------------------
  const billingBtns = document.querySelectorAll("[data-billing-pick]");
  const priceEls = document.querySelectorAll("[data-price-monthly]");
  const periodEls = document.querySelectorAll("[data-period-label]");

  billingBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const annual = btn.dataset.billingPick === "annual";
      billingBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      priceEls.forEach((el) => {
        el.textContent = annual ? el.dataset.priceAnnual : el.dataset.priceMonthly;
      });
      periodEls.forEach((el) => {
        el.textContent = annual ? "/month (billed yearly)" : "/month";
      });
    });
  });

  // ------------------------------------------------------------------
  // 12. Wave 2: Auth Flow Interactions
  // ------------------------------------------------------------------
  const authPwForm = document.getElementById("auth-pw-form");
  const authEmail = document.getElementById("auth-email");
  const authEmailMsg = document.getElementById("auth-email-msg");
  const authPassword = document.getElementById("auth-password");
  const authPwMsg = document.getElementById("auth-pw-msg");
  const togglePwBtn = document.getElementById("toggle-pw-btn");
  const authMagicForm = document.getElementById("auth-magic-form");
  const authMagicEmail = document.getElementById("auth-magic-email");
  const authMagicMsg = document.getElementById("auth-magic-msg");

  togglePwBtn.addEventListener("click", () => {
    const visible = authPassword.type === "text";
    authPassword.type = visible ? "password" : "text";
    togglePwBtn.textContent = visible ? "Show" : "Hide";
    togglePwBtn.setAttribute("aria-label", visible ? "Show password" : "Hide password");
  });

  authPwForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const em = authEmail.value.trim();
    const pw = authPassword.value;
    const badEmail = !em.includes("@") || !em.includes(".");
    const badPw = pw.length < 8;

    authEmail.setAttribute("aria-invalid", String(badEmail));
    authEmailMsg.className = badEmail ? "av-error-text" : "av-hint";
    authEmailMsg.textContent = badEmail ? "Enter a valid work email address." : "Email format looks good.";

    authPassword.setAttribute("aria-invalid", String(badPw));
    authPwMsg.className = badPw ? "av-error-text" : "av-hint";
    authPwMsg.textContent = badPw ? "Password must be at least 8 characters." : "Password length looks good.";

    if (badEmail) {
      authEmail.focus();
      return;
    }
    if (badPw) {
      authPassword.focus();
      return;
    }

    authEmailMsg.textContent = `Signed in as ${em}.`;
    authPwMsg.textContent = "Credentials validated.";
    showToast("success", "Signed In", `Authenticated ${em}.`);
  });

  authMagicForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const em = authMagicEmail.value.trim();
    if (!em.includes("@") || !em.includes(".")) {
      authMagicEmail.setAttribute("aria-invalid", "true");
      authMagicMsg.className = "av-error-text";
      authMagicMsg.textContent = "Enter a valid email address for the magic link.";
      authMagicEmail.focus();
      return;
    }
    authMagicEmail.setAttribute("aria-invalid", "false");
    authMagicMsg.className = "av-hint";
    authMagicMsg.textContent = `Magic link prepared for ${em}.`;
    showToast("info", "Magic Link Queued", `Preview link ready for ${em}.`);
  });

  // ------------------------------------------------------------------
  // 13. Wave 2: Command Palette (Ctrl+K)
  // ------------------------------------------------------------------
  const cmdkBackdrop = document.getElementById("cmdk-backdrop");
  const cmdkDialog = document.getElementById("cmdk-dialog");
  const cmdkInput = document.getElementById("cmdk-input");
  const cmdkList = document.getElementById("cmdk-list");
  const cmdkEmpty = document.getElementById("cmdk-empty");
  const openCmdkBtn = document.getElementById("open-cmdk-btn");
  const openCmdkCardBtn = document.getElementById("open-cmdk-card-btn");
  const cmdkLastAction = document.getElementById("cmdk-last-action");

  const COMMANDS = [
    { id: "theme-forge", label: "Switch theme to Forge", group: "Theme", shortcut: "Default", run: () => setTheme("forge") },
    { id: "theme-vellum", label: "Switch theme to Vellum", group: "Theme", shortcut: "Serif", run: () => setTheme("vellum") },
    { id: "theme-obsidian", label: "Switch theme to Obsidian", group: "Theme", shortcut: "Cobalt", run: () => setTheme("obsidian") },
    {
      id: "toggle-mode",
      label: "Toggle Light / Dark Mode",
      group: "Theme",
      shortcut: "Mode",
      run: () => setMode((root.getAttribute("data-mode") || "light") === "light" ? "dark" : "light"),
    },
    { id: "jump-shaders", label: "Jump to GPU Shaders", group: "Navigate", shortcut: "#shaders", run: () => document.getElementById("shaders-block").scrollIntoView() },
    { id: "jump-pricing", label: "Jump to Pricing Grid", group: "Navigate", shortcut: "#blocks", run: () => document.getElementById("wave2-blocks").scrollIntoView() },
    { id: "jump-dataviz", label: "Jump to Charts & Data Table", group: "Navigate", shortcut: "#data-viz", run: () => document.getElementById("data-viz").scrollIntoView() },
    { id: "jump-workflows", label: "Jump to Workflow Blocks", group: "Navigate", shortcut: "#workflows", run: () => document.getElementById("workflow-blocks").scrollIntoView() },
    { id: "jump-frost", label: "Jump to Frost Surface Effect", group: "Navigate", shortcut: "#effects", run: () => document.getElementById("effects-block").scrollIntoView() },
    { id: "jump-village", label: "Jump to Snow Village", group: "Navigate", shortcut: "#village", run: () => document.getElementById("village-block").scrollIntoView() },
    { id: "jump-bridges", label: "Jump to Upstream Theme Bridges", group: "Navigate", shortcut: "#themes", run: () => document.getElementById("upstream-themes").scrollIntoView() },
    { id: "jump-primitives", label: "Jump to Reference Primitives", group: "Navigate", shortcut: "#core", run: () => document.getElementById("primitives").scrollIntoView() },
  ];

  let cmdkFiltered = [...COMMANDS];
  let cmdkActiveIdx = 0;
  let cmdkReturnFocus = null;

  function renderCmdkList() {
    const q = cmdkInput.value.trim().toLowerCase();
    cmdkFiltered = COMMANDS.filter(
      (c) => c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q)
    );
    cmdkList.innerHTML = "";
    if (cmdkFiltered.length === 0) {
      cmdkEmpty.hidden = false;
      cmdkInput.removeAttribute("aria-activedescendant");
      return;
    }
    cmdkEmpty.hidden = true;
    cmdkActiveIdx = Math.max(0, Math.min(cmdkFiltered.length - 1, cmdkActiveIdx));
    cmdkFiltered.forEach((cmd, idx) => {
      const li = document.createElement("li");
      li.id = `cmdk-opt-${idx}`;
      li.className = idx === cmdkActiveIdx ? "av-cmdk__item is-active" : "av-cmdk__item";
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", String(idx === cmdkActiveIdx));

      const textWrap = document.createElement("span");
      textWrap.textContent = `${cmd.label} `;
      const grp = document.createElement("span");
      grp.className = "av-hint";
      grp.textContent = `(${cmd.group})`;
      textWrap.appendChild(grp);

      const badge = document.createElement("span");
      badge.className = "av-badge av-badge--neutral";
      badge.textContent = cmd.shortcut;

      li.append(textWrap, badge);
      li.addEventListener("click", () => runCmdkIndex(idx));
      cmdkList.appendChild(li);
      if (idx === cmdkActiveIdx) {
        li.scrollIntoView({ block: "nearest" });
      }
    });
    cmdkInput.setAttribute("aria-activedescendant", `cmdk-opt-${cmdkActiveIdx}`);
  }

  function openCmdk() {
    cmdkReturnFocus = document.activeElement;
    cmdkInput.value = "";
    cmdkActiveIdx = 0;
    cmdkBackdrop.hidden = false;
    cmdkInput.setAttribute("aria-expanded", "true");
    renderCmdkList();
    cmdkInput.focus();
  }

  function closeCmdk() {
    if (cmdkBackdrop.hidden) return;
    cmdkBackdrop.hidden = true;
    cmdkInput.setAttribute("aria-expanded", "false");
    cmdkInput.removeAttribute("aria-activedescendant");
    const target = cmdkReturnFocus;
    if (target && typeof target.focus === "function") {
      requestAnimationFrame(() => target.focus());
    }
  }

  function runCmdkIndex(idx) {
    const cmd = cmdkFiltered[idx];
    if (!cmd) return;
    closeCmdk();
    cmd.run();
    cmdkLastAction.textContent = `Last action: ${cmd.label}`;
    showToast("info", "Command Executed", cmd.label);
  }

  openCmdkBtn.addEventListener("click", openCmdk);
  openCmdkCardBtn.addEventListener("click", openCmdk);
  cmdkBackdrop.addEventListener("click", (e) => {
    if (e.target === cmdkBackdrop) closeCmdk();
  });

  cmdkInput.addEventListener("input", () => {
    cmdkActiveIdx = 0;
    renderCmdkList();
  });

  cmdkInput.addEventListener("keydown", (e) => {
    if (cmdkFiltered.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      cmdkActiveIdx = (cmdkActiveIdx + 1) % cmdkFiltered.length;
      renderCmdkList();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      cmdkActiveIdx = (cmdkActiveIdx - 1 + cmdkFiltered.length) % cmdkFiltered.length;
      renderCmdkList();
    } else if (e.key === "Home") {
      e.preventDefault();
      cmdkActiveIdx = 0;
      renderCmdkList();
    } else if (e.key === "End") {
      e.preventDefault();
      cmdkActiveIdx = cmdkFiltered.length - 1;
      renderCmdkList();
    } else if (e.key === "Enter") {
      e.preventDefault();
      runCmdkIndex(cmdkActiveIdx);
    }
  });

  // Global keyboard handler (Ctrl+K, Escape for Dialog / CmdK / Toast, Tab trap in Dialog)
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (cmdkBackdrop.hidden) openCmdk();
      else closeCmdk();
      return;
    }

    if (e.key === "Escape") {
      if (!cmdkBackdrop.hidden) {
        e.preventDefault();
        closeCmdk();
        return;
      }
      if (!dialogBackdrop.hidden) {
        e.preventDefault();
        closeDialog("Dialog closed with Escape; focus restored.");
        return;
      }
      if (toastViewport.lastElementChild) {
        toastViewport.lastElementChild.remove();
      }
      return;
    }

    if ((!cmdkBackdrop.hidden || !dialogBackdrop.hidden) && e.key === "Tab") {
      const container = !cmdkBackdrop.hidden ? cmdkDialog : dialogEl;
      const focusables = getFocusable(container);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  // ------------------------------------------------------------------
  // 14. Upstream Theme Bridge Preview + 8-Language Token Preview
  // ------------------------------------------------------------------
  const bridgeCodeOutput = document.getElementById("bridge-code-output");
  const exportCodeOutput = document.getElementById("export-code-output");

  function renderBridgeSnippet() {
    const theme = root.getAttribute("data-theme") || "forge";
    const mode = root.getAttribute("data-mode") || "light";
    const themeLabel = theme.charAt(0).toUpperCase() + theme.slice(1);
    const modeLabelCap = mode.charAt(0).toUpperCase() + mode.slice(1);
    const bg = readCssVar("--av-bg");
    const text = readCssVar("--av-text");
    const primary = readCssVar("--av-primary");
    const primaryText = readCssVar("--av-primary-text");
    const border = readCssVar("--av-border");
    const borderInteractive = readCssVar("--av-border-interactive");
    const focusRing = readCssVar("--av-focus-ring");

    if (activeBridgeTarget === "dx") {
      bridgeCodeOutput.textContent = `/* dist/themes/dx-components-forge.css (Forge Light + Dark HSL bridge) */
:root {
  --background: 0 0% 100%;
  --foreground: 240 10% 3.9%;
  --primary: 240 5.9% 10%;
  --primary-foreground: 0 0% 98%;
  --radius: 6px;
}
.dark {
  --background: 240 10% 3.9%;
  --foreground: 0 0% 98%;
  --primary: 0 0% 98%;
  --primary-foreground: 240 5.9% 10%;
}`;
    } else {
      bridgeCodeOutput.textContent = `{
  "$schema": "https://raw.githubusercontent.com/longbridge/gpui-kit/main/.theme-schema.json",
  "name": "${themeLabel} ${modeLabelCap}",
  "mode": "${mode}",
  "colors": {
    "background": "${bg}",
    "foreground": "${text}",
    "primary.background": "${primary}",
    "primary.foreground": "${primaryText}",
    "border": "${border}",
    "input.border": "${borderInteractive}",
    "ring": "${focusRing}"
  }
}`;
    }
  }

  function renderExportSnippet() {
    const theme = root.getAttribute("data-theme") || "forge";
    const mode = root.getAttribute("data-mode") || "light";
    const bg = readCssVar("--av-bg");
    const surface = readCssVar("--av-surface");
    const surfaceHover = readCssVar("--av-surface-hover");
    const text = readCssVar("--av-text");
    const primary = readCssVar("--av-primary");
    const primaryText = readCssVar("--av-primary-text");
    const radiusMd = readCssVar("--av-radius-md");

    const pEnum = theme.charAt(0).toUpperCase() + theme.slice(1);
    const mEnum = mode.charAt(0).toUpperCase() + mode.slice(1);

    const snippets = {
      rust: `use anvil_tokens::{tokens, ColorMode, ThemePreset};

let t = tokens(ThemePreset::${pEnum}, ColorMode::${mEnum});
assert_eq!(t.bg, "${bg}");
assert_eq!(t.surface_hover, "${surfaceHover}");
assert_eq!(t.primary, "${primary}");
assert_eq!(t.radius_md, "${radiusMd}");`,
      css: `[data-theme="${theme}"][data-mode="${mode}"] {
  --av-bg: ${bg};
  --av-surface: ${surface};
  --av-surface-hover: ${surfaceHover};
  --av-text: ${text};
  --av-primary: ${primary};
  --av-primary-text: ${primaryText};
  --av-radius-md: ${radiusMd};
}`,
      ts: `import { getTokens } from "./dist/tokens/tokens";

const t = getTokens("${theme}", "${mode}");
// t.bg === "${bg}", t.surfaceHover === "${surfaceHover}", t.primary === "${primary}"`,
      py: `from dist.tokens.tokens import get_tokens

t = get_tokens("${theme}", "${mode}")
assert t.bg == "${bg}"
assert t.surface_hover == "${surfaceHover}"
assert t.primary == "${primary}"`,
      go: `t, ok := tokens.GetTokens("${theme}", "${mode}")
// t.Bg == "${bg}", t.SurfaceHover == "${surfaceHover}", t.Primary == "${primary}"`,
      swift: `let tokens = AnvilThemeTokens.all["${theme}:${mode}"]!
// tokens.bg == "${bg}", tokens.surfaceHover == "${surfaceHover}", tokens.primary == "${primary}"`,
      kotlin: `val tokens = AnvilThemes.all["${theme}:${mode}"]!!
// tokens.bg == "${bg}", tokens.surfaceHover == "${surfaceHover}", tokens.primary == "${primary}"`,
      cs: `var tokens = AnvilThemes.All["${theme}:${mode}"];
// tokens.Bg == "${bg}", tokens.SurfaceHover == "${surfaceHover}", tokens.Primary == "${primary}"`,
    };

    exportCodeOutput.textContent = snippets[activeExportLang] || snippets.rust;
  }

  renderBridgeSnippet();
  renderExportSnippet();

  // ------------------------------------------------------------------
  // 15. Wave 3: Accessible SVG Chart Suite + Sortable/Paginated DataTable
  // ------------------------------------------------------------------
  const SVG_NS = "http://www.w3.org/2000/svg";
  const CHART_TOKENS = [
    "var(--av-primary)",
    "var(--av-accent)",
    "var(--av-success)",
    "var(--av-warning)",
    "var(--av-danger)",
  ];

  function svgEl(tag, attrs = {}, text = "") {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    if (text !== "") el.textContent = text;
    return el;
  }

  function drawCartesianGrid(svg, data, unit, padR, padT) {
    const w = 520;
    const h = 240;
    const padL = 48;
    const padB = 42;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const maxVal = Math.max(1, ...data.map((d) => d.value));

    for (let step = 0; step <= 4; step++) {
      const ratio = step / 4;
      const y = padT + plotH * (1 - ratio);
      svg.appendChild(svgEl("line", { x1: padL, y1: y.toFixed(1), x2: w - padR, y2: y.toFixed(1), stroke: "var(--av-border)", "stroke-width": 1 }));
      svg.appendChild(svgEl("text", { x: padL - 8, y: (y + 4).toFixed(1), "text-anchor": "end", fill: "var(--av-text-muted)", class: "av-chart__axis av-tabular" }, `${Math.round(maxVal * ratio)}${unit}`));
    }
    return { h, padL, padT, plotW, plotH, maxVal };
  }

  function makeSelectable(el, onSelect, selectOnFocus = true) {
    el.setAttribute("tabindex", "0");
    el.setAttribute("role", "button");
    el.addEventListener("click", onSelect);
    if (selectOnFocus) el.addEventListener("focus", onSelect);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSelect();
      }
    });
  }

  function renderChartLegend(listEl, data, unit, selectedIdx, onSelect, showPct = false, selectOnFocus = true) {
    if (!listEl) return;
    listEl.innerHTML = "";
    const total = data.reduce((acc, d) => acc + Math.max(0, d.value), 0) || 1;
    data.forEach((d, idx) => {
      const li = document.createElement("li");
      li.className = "av-chart__legend-item";
      const btn = document.createElement("button");
      btn.type = "button";
      const isSel = idx === selectedIdx;
      btn.className = isSel ? "av-chart__legend-btn is-selected" : "av-chart__legend-btn";
      btn.setAttribute("aria-pressed", String(isSel));

      const swatch = document.createElement("span");
      swatch.className = "av-chart__swatch";
      swatch.style.backgroundColor = d.color || CHART_TOKENS[idx % CHART_TOKENS.length];
      swatch.setAttribute("aria-hidden", "true");

      const lbl = document.createElement("span");
      lbl.className = "av-chart__legend-label";
      lbl.textContent = d.label;

      const val = document.createElement("span");
      val.className = "av-chart__legend-val av-tabular";
      const pct = Math.round((Math.max(0, d.value) / total) * 100);
      val.textContent = showPct ? `${d.value}${unit} (${pct}%)` : `${d.value}${unit}`;

      btn.append(swatch, lbl, val);
      btn.addEventListener("click", () => onSelect(idx));
      if (selectOnFocus) btn.addEventListener("focus", () => onSelect(idx));
      li.appendChild(btn);
      listEl.appendChild(li);
    });
  }

  // Bar Chart
  const barData = [
    { label: "Primitives", value: 42 },
    { label: "Blocks", value: 28 },
    { label: "Charts", value: 16 },
    { label: "Shaders", value: 14 },
  ];
  let barSelected = 0;

  function renderShowroomBarChart() {
    const svg = document.getElementById("sr-bar-chart");
    const legend = document.getElementById("sr-bar-legend");
    const readout = document.getElementById("bar-chart-readout");
    if (!svg || !readout) return;

    while (svg.children.length > 2) svg.removeChild(svg.lastChild);

    const { h, padL, padT, plotW, plotH, maxVal } = drawCartesianGrid(svg, barData, "%", 18, 18);

    const slotW = plotW / barData.length;
    const barW = Math.min(56, Math.max(12, slotW * 0.58));

    barData.forEach((d, idx) => {
      const barH = (d.value / maxVal) * plotH;
      const x = padL + slotW * idx + (slotW - barW) / 2;
      const y = padT + plotH - barH;
      const cx = x + barW / 2;
      const fill = CHART_TOKENS[idx % CHART_TOKENS.length];
      const isSel = idx === barSelected;

      const g = svgEl("g", { class: "av-chart__item" });
      const rect = svgEl("rect", {
        class: isSel ? "av-chart__bar is-selected" : "av-chart__bar",
        x: x.toFixed(1),
        y: y.toFixed(1),
        width: barW.toFixed(1),
        height: barH.toFixed(1),
        rx: 4,
        fill,
        "aria-label": `${d.label}: ${d.value}%`,
        "aria-pressed": String(isSel),
      });
      rect.appendChild(svgEl("title", {}, `${d.label}: ${d.value}%`));

      makeSelectable(rect, () => {
        barSelected = idx;
        renderShowroomBarChart();
      });

      const valText = svgEl("text", { x: cx.toFixed(1), y: Math.max(12, y - 6).toFixed(1), "text-anchor": "middle", fill: "var(--av-text)", class: "av-chart__val av-tabular" }, `${d.value}%`);
      const lblText = svgEl("text", { x: cx.toFixed(1), y: h - 14, "text-anchor": "middle", fill: "var(--av-text-muted)", class: "av-chart__axis" }, d.label);

      g.append(rect, valText, lblText);
      svg.appendChild(g);
    });

    const active = barData[barSelected];
    readout.textContent = `${active.label}: ${active.value}%`;
    renderChartLegend(legend, barData, "%", barSelected, (idx) => {
      barSelected = idx;
      renderShowroomBarChart();
    });
  }

  // Line Chart
  const lineData = [
    { label: "Mon", value: 18 },
    { label: "Tue", value: 15 },
    { label: "Wed", value: 21 },
    { label: "Thu", value: 12 },
    { label: "Fri", value: 11 },
  ];
  let lineSelected = 0;

  function renderShowroomLineChart() {
    const svg = document.getElementById("sr-line-chart");
    const legend = document.getElementById("sr-line-legend");
    const readout = document.getElementById("line-chart-readout");
    if (!svg || !readout) return;

    while (svg.children.length > 2) svg.removeChild(svg.lastChild);

    const { h, padL, padT, plotW, plotH, maxVal } = drawCartesianGrid(svg, lineData, "ms", 24, 20);

    const coords = lineData.map((d, idx) => {
      const x = padL + (plotW * idx) / (lineData.length - 1);
      const y = padT + plotH - (d.value / maxVal) * plotH;
      return [x, y];
    });

    svg.appendChild(
      svgEl("polyline", {
        fill: "none",
        stroke: "var(--av-primary)",
        "stroke-width": "2.5",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        points: coords.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" "),
      })
    );

    lineData.forEach((d, idx) => {
      const [x, y] = coords[idx];
      const isSel = idx === lineSelected;
      const g = svgEl("g", { class: "av-chart__item" });
      const circle = svgEl("circle", {
        class: isSel ? "av-chart__point is-selected" : "av-chart__point",
        cx: x.toFixed(1),
        cy: y.toFixed(1),
        r: isSel ? "6" : "4.5",
        fill: "var(--av-surface)",
        stroke: "var(--av-primary)",
        "stroke-width": "2.5",
        "aria-label": `${d.label}: ${d.value}ms`,
        "aria-pressed": String(isSel),
      });
      circle.appendChild(svgEl("title", {}, `${d.label}: ${d.value}ms`));

      makeSelectable(circle, () => {
        lineSelected = idx;
        renderShowroomLineChart();
      });

      const lbl = svgEl("text", { x: x.toFixed(1), y: h - 14, "text-anchor": "middle", fill: "var(--av-text-muted)", class: "av-chart__axis" }, d.label);

      g.append(circle, lbl);
      svg.appendChild(g);
    });

    const active = lineData[lineSelected];
    readout.textContent = `${active.label}: ${active.value}ms`;
    renderChartLegend(
      legend,
      lineData.map((d) => ({ ...d, color: "var(--av-primary)" })),
      "ms",
      lineSelected,
      (idx) => {
        lineSelected = idx;
        renderShowroomLineChart();
      }
    );
  }

  // Donut Chart
  const donutData = [
    { label: "Rust Core", value: 44 },
    { label: "Dioxus 0.7", value: 31 },
    { label: "WebGPU / CSS", value: 25 },
  ];
  const donutCenterLabel = "100%";
  let donutSelected = null;

  function toggleDonutSlice(idx) {
    donutSelected = donutSelected === idx ? null : idx;
    renderShowroomDonutChart();
  }

  function renderShowroomDonutChart() {
    const svg = document.getElementById("sr-donut-chart");
    const legend = document.getElementById("sr-donut-legend");
    const readout = document.getElementById("donut-chart-readout");
    if (!svg || !readout) return;

    while (svg.children.length > 2) svg.removeChild(svg.lastChild);

    const r = 68;
    const circ = 2 * Math.PI * r;
    const total = donutData.reduce((acc, d) => acc + d.value, 0) || 1;
    let offset = 0;

    svg.appendChild(svgEl("circle", { cx: 100, cy: 100, r, fill: "none", stroke: "var(--av-surface-muted)", "stroke-width": 22 }));

    donutData.forEach((d, idx) => {
      const frac = d.value / total;
      const segLen = frac * circ;
      const fill = CHART_TOKENS[idx % CHART_TOKENS.length];
      const isSel = idx === donutSelected;

      const slice = svgEl("circle", {
        class: isSel ? "av-chart__slice is-selected" : "av-chart__slice",
        cx: 100,
        cy: 100,
        r,
        fill: "none",
        stroke: fill,
        "stroke-width": isSel ? "26" : "22",
        "stroke-dasharray": `${segLen.toFixed(2)} ${circ.toFixed(2)}`,
        "stroke-dashoffset": (-offset).toFixed(2),
        transform: "rotate(-90 100 100)",
        "aria-label": `${d.label}: ${d.value}%`,
        "aria-pressed": String(isSel),
      });
      slice.appendChild(svgEl("title", {}, `${d.label}: ${d.value}%`));

      makeSelectable(slice, () => toggleDonutSlice(idx), false);

      svg.appendChild(slice);
      offset += segLen;
    });

    const active = donutSelected !== null ? donutData[donutSelected] : null;
    const centerText = active ? `${active.value}%` : donutCenterLabel;
    svg.appendChild(svgEl("text", { x: 100, y: 105, "text-anchor": "middle", fill: "var(--av-text)", class: "av-chart__center av-tabular" }, centerText));

    readout.textContent = active ? `${active.label}: ${active.value}%` : `All targets: ${donutCenterLabel}`;
    renderChartLegend(
      legend,
      donutData,
      "%",
      donutSelected,
      (idx) => toggleDonutSlice(idx),
      true,
      false
    );
  }

  renderShowroomBarChart();
  renderShowroomLineChart();
  renderShowroomDonutChart();

  // Sortable / Searchable / Paginated DataTable
  const DATA_TABLE_ROWS = [
    { asset: "button", category: "primitive", target: "Rust + Dioxus", sizeKb: 2.1, renderMs: 0.4 },
    { asset: "input", category: "primitive", target: "Rust + Dioxus", sizeKb: 2.8, renderMs: 0.5 },
    { asset: "dialog", category: "primitive", target: "Rust + Dioxus", sizeKb: 4.2, renderMs: 0.9 },
    { asset: "tabs", category: "primitive", target: "Rust + Dioxus", sizeKb: 3.6, renderMs: 0.7 },
    { asset: "select", category: "primitive", target: "Rust + Dioxus", sizeKb: 4.5, renderMs: 1.0 },
    { asset: "marketing-hero", category: "block", target: "SSR + Dioxus", sizeKb: 3.1, renderMs: 0.8 },
    { asset: "saas-dashboard-shell", category: "block", target: "SSR + Dioxus", sizeKb: 6.4, renderMs: 1.5 },
    { asset: "pricing-grid", category: "block", target: "SSR + Dioxus", sizeKb: 4.8, renderMs: 1.1 },
    { asset: "command-palette", category: "block", target: "SSR + Dioxus", sizeKb: 5.2, renderMs: 1.2 },
    { asset: "chart-suite", category: "block", target: "SVG + Dioxus", sizeKb: 7.4, renderMs: 1.6 },
    { asset: "data-table", category: "block", target: "SSR + Dioxus", sizeKb: 6.9, renderMs: 1.4 },
    { asset: "forge-aurora", category: "shader", target: "wgpu + WebGPU", sizeKb: 1.4, renderMs: 0.3 },
  ];

  const dtSearch = document.getElementById("dt-search");
  const dtPageSize = document.getElementById("dt-page-size");
  const dtCount = document.getElementById("dt-count");
  const dtBody = document.getElementById("dt-body");
  const dtPageStatus = document.getElementById("dt-page-status");
  const dtPrev = document.getElementById("dt-prev");
  const dtNext = document.getElementById("dt-next");
  const dtSortBtns = document.querySelectorAll("[data-dt-sort]");

  let dtState = {
    query: "",
    sortKey: null,
    sortDir: "none",
    page: 0,
    pageSize: 5,
  };

  function renderShowroomDataTable() {
    if (!dtBody) return;
    const q = dtState.query.trim().toLowerCase();
    let rows = DATA_TABLE_ROWS.filter(
      (r) =>
        !q ||
        r.asset.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.target.toLowerCase().includes(q)
    );

    if (dtState.sortKey && dtState.sortDir !== "none") {
      const key = dtState.sortKey;
      const mult = dtState.sortDir === "descending" ? -1 : 1;
      rows = [...rows].sort((a, b) => {
        const va = a[key];
        const vb = b[key];
        if (typeof va === "number" && typeof vb === "number") {
          return (va - vb) * mult;
        }
        return String(va).localeCompare(String(vb)) * mult;
      });
    }

    const total = rows.length;
    const totalPages = Math.max(1, Math.ceil(total / dtState.pageSize));
    dtState.page = Math.min(dtState.page, totalPages - 1);
    const start = dtState.page * dtState.pageSize;
    const pageRows = rows.slice(start, start + dtState.pageSize);

    dtSortBtns.forEach((btn) => {
      const th = btn.closest("th");
      const icon = btn.querySelector(".av-table__sort-icon");
      const active = btn.dataset.dtSort === dtState.sortKey;
      const dir = active ? dtState.sortDir : "none";
      if (th) th.setAttribute("aria-sort", dir);
      if (icon) {
        icon.textContent = dir === "ascending" ? "\u2191" : dir === "descending" ? "\u2193" : "\u2195";
      }
    });

    dtCount.textContent = `${total} results`;
    dtPageStatus.textContent = `Page ${dtState.page + 1} of ${totalPages}`;
    dtPrev.disabled = dtState.page === 0;
    dtNext.disabled = dtState.page + 1 >= totalPages;

    dtBody.innerHTML = "";
    if (pageRows.length === 0) {
      const tr = document.createElement("tr");
      tr.className = "av-table__empty-row";
      const td = document.createElement("td");
      td.colSpan = 5;
      td.className = "av-empty-state";
      td.textContent = "No matching rows. Clear your search filter to restore all 12 catalog assets.";
      tr.appendChild(td);
      dtBody.appendChild(tr);
      return;
    }

    pageRows.forEach((r) => {
      const tr = document.createElement("tr");
      const tdAsset = document.createElement("td");
      tdAsset.textContent = r.asset;
      const tdCat = document.createElement("td");
      const badge = document.createElement("span");
      badge.className = "av-badge av-badge--neutral";
      badge.textContent = r.category;
      tdCat.appendChild(badge);
      const tdTarget = document.createElement("td");
      tdTarget.textContent = r.target;
      const tdSize = document.createElement("td");
      tdSize.className = "av-tabular av-table__td--numeric";
      tdSize.textContent = r.sizeKb.toFixed(1);
      const tdLatency = document.createElement("td");
      tdLatency.className = "av-tabular av-table__td--numeric";
      tdLatency.textContent = r.renderMs.toFixed(1);
      tr.append(tdAsset, tdCat, tdTarget, tdSize, tdLatency);
      dtBody.appendChild(tr);
    });
  }

  if (dtSearch) {
    dtSearch.addEventListener("input", () => {
      dtState.query = dtSearch.value;
      dtState.page = 0;
      renderShowroomDataTable();
    });
  }

  if (dtPageSize) {
    dtPageSize.addEventListener("change", () => {
      dtState.pageSize = dtPageSize.value === "10" ? 10 : 5;
      dtState.page = 0;
      renderShowroomDataTable();
    });
  }

  dtSortBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.dtSort;
      if (dtState.sortKey === key) {
        dtState.sortDir =
          dtState.sortDir === "none"
            ? "ascending"
            : dtState.sortDir === "ascending"
              ? "descending"
              : "none";
        if (dtState.sortDir === "none") dtState.sortKey = null;
      } else {
        dtState.sortKey = key;
        dtState.sortDir = "ascending";
      }
      dtState.page = 0;
      renderShowroomDataTable();
    });
  });

  if (dtPrev) {
    dtPrev.addEventListener("click", () => {
      if (dtState.page > 0) {
        dtState.page -= 1;
        renderShowroomDataTable();
      }
    });
  }

  if (dtNext) {
    dtNext.addEventListener("click", () => {
      dtState.page += 1;
      renderShowroomDataTable();
    });
  }

  renderShowroomDataTable();

  // ------------------------------------------------------------------
  // 16. Wave 4: Workflow Blocks (MultiStepForm, DatePicker, FileDropzone, CollapsibleSidebar)
  // ------------------------------------------------------------------

  // 16a. MultiStepForm
  const stepperStatus = document.getElementById("sr-stepper-status");
  const stepperPct = document.getElementById("sr-stepper-pct");
  const stepperProgress = document.getElementById("sr-stepper-progress");
  const stepperFill = document.getElementById("sr-stepper-fill");
  const stepperStepsEl = document.getElementById("sr-stepper-steps");
  const stepperErrBox = document.getElementById("sr-stepper-error");
  const stepperErrText = document.getElementById("sr-stepper-error-text");
  const stepperPanel = document.getElementById("sr-stepper-panel");

  const STEPPER_DEFS = [
    {
      id: "workspace",
      title: "Workspace",
      label: "Workspace name",
      type: "text",
      placeholder: "anvil-portal",
      hint: "Required: choose a workspace identifier.",
      required: true,
    },
    {
      id: "maintainer",
      title: "Maintainer",
      label: "Maintainer email",
      type: "email",
      placeholder: "builder@anvil-ui.dev",
      hint: "Required: used for token release alerts.",
      required: true,
    },
    {
      id: "runtime",
      title: "Target",
      label: "Target runtime",
      type: "text",
      placeholder: "Dioxus 0.7 + React",
      hint: "Optional deployment note.",
      required: false,
    },
  ];

  function isValidStepperEmail(val) {
    const atIdx = val.indexOf("@");
    if (atIdx <= 0) return false;
    const domain = val.slice(atIdx + 1);
    const dotIdx = domain.indexOf(".");
    return dotIdx > 0 && dotIdx < domain.length - 1 && !/\s/.test(val);
  }

  const stepperState = {
    active: 0,
    values: ["", "", ""],
    error: "",
    completed: false,
  };

  function renderStepper() {
    if (!stepperPanel || !stepperStepsEl) return;
    const total = STEPPER_DEFS.length;
    const pct = stepperState.completed ? 100 : Math.round(((stepperState.active + 1) / total) * 100);
    stepperStatus.textContent = stepperState.completed ? "Completed" : `Step ${stepperState.active + 1} of ${total}`;
    stepperPct.textContent = `${pct}%`;
    stepperProgress.setAttribute("aria-valuenow", String(pct));
    stepperFill.style.transform = `scaleX(${pct / 100})`;

    stepperStepsEl.innerHTML = "";
    STEPPER_DEFS.forEach((step, idx) => {
      const done = stepperState.completed || idx < stepperState.active;
      const active = !stepperState.completed && idx === stepperState.active;
      const li = document.createElement("li");
      li.className = "av-stepper__step" + (active ? " av-stepper__step--active" : "") + (done ? " av-stepper__step--done" : "");
      if (active) li.setAttribute("aria-current", "step");

      const marker = document.createElement("span");
      marker.className = "av-stepper__marker";
      marker.setAttribute("aria-hidden", "true");
      marker.textContent = done ? "\u2713" : String(idx + 1);

      const title = document.createElement("span");
      title.className = "av-stepper__step-title";
      title.textContent = step.title;

      li.append(marker, title);
      stepperStepsEl.appendChild(li);
    });

    if (!stepperState.completed && stepperState.error) {
      stepperErrBox.hidden = false;
      stepperErrText.textContent = stepperState.error;
    } else {
      stepperErrBox.hidden = true;
      stepperErrText.textContent = "";
    }

    stepperPanel.innerHTML = "";
    if (stepperState.completed) {
      const title = document.createElement("p");
      title.className = "av-stepper__panel-title";
      title.textContent = `All ${total} steps verified`;
      const summary = document.createElement("p");
      summary.className = "av-hint";
      summary.textContent = `Workspace "${stepperState.values[0]}" assigned to ${stepperState.values[1]}.`;

      const actions = document.createElement("div");
      actions.className = "av-stepper__actions";
      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "av-btn av-btn--outline av-btn--md";
      resetBtn.textContent = "Start Over";
      resetBtn.addEventListener("click", () => {
        stepperState.active = 0;
        stepperState.values = ["", "", ""];
        stepperState.error = "";
        stepperState.completed = false;
        renderStepper();
      });
      actions.appendChild(resetBtn);
      stepperPanel.append(title, summary, actions);
      return;
    }

    const step = STEPPER_DEFS[stepperState.active];
    const pTitle = document.createElement("p");
    pTitle.className = "av-stepper__panel-title";
    pTitle.textContent = step.title;

    const field = document.createElement("div");
    field.className = "av-field";
    const inputId = `sr-stepper-input-${step.id}`;
    const msgId = `${inputId}-msg`;
    const lbl = document.createElement("label");
    lbl.className = "av-label";
    lbl.setAttribute("for", inputId);
    lbl.textContent = step.label;

    const input = document.createElement("input");
    input.id = inputId;
    input.className = "av-input";
    input.type = step.type || "text";
    input.placeholder = step.placeholder;
    input.value = stepperState.values[stepperState.active];
    input.setAttribute("aria-invalid", String(Boolean(stepperState.error)));
    input.setAttribute("aria-describedby", msgId);
    input.addEventListener("input", () => {
      stepperState.values[stepperState.active] = input.value;
      if (stepperState.error) {
        stepperState.error = "";
        stepperErrBox.hidden = true;
        input.setAttribute("aria-invalid", "false");
        msg.className = "av-hint";
        msg.textContent = step.hint;
      }
    });

    const msg = document.createElement("span");
    msg.id = msgId;
    msg.className = stepperState.error ? "av-error-text" : "av-hint";
    msg.textContent = stepperState.error || step.hint;

    field.append(lbl, input, msg);

    const actions = document.createElement("div");
    actions.className = "av-stepper__actions";
    const backBtn = document.createElement("button");
    backBtn.type = "button";
    backBtn.className = "av-btn av-btn--outline av-btn--md";
    backBtn.textContent = "Back";
    backBtn.disabled = stepperState.active === 0;
    backBtn.addEventListener("click", () => {
      if (stepperState.active > 0) {
        stepperState.active -= 1;
        stepperState.error = "";
        renderStepper();
      }
    });

    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "av-btn av-btn--primary av-btn--md";
    nextBtn.textContent = stepperState.active + 1 >= total ? "Complete" : "Next";
    nextBtn.addEventListener("click", () => {
      const val = stepperState.values[stepperState.active].trim();
      if (step.required && !val) {
        stepperState.error = `${step.label} is required before continuing.`;
        renderStepper();
        const refocus = document.getElementById(inputId);
        if (refocus) refocus.focus();
        return;
      }
      if (step.type === "email" && val && !isValidStepperEmail(val)) {
        stepperState.error = "Enter a valid email address (for example, builder@anvil-ui.dev).";
        renderStepper();
        const refocus = document.getElementById(inputId);
        if (refocus) refocus.focus();
        return;
      }
      stepperState.error = "";
      if (stepperState.active + 1 >= total) {
        stepperState.completed = true;
        showToast("success", "Workflow Completed", `${stepperState.values[0]} validated and ready.`);
      } else {
        stepperState.active += 1;
      }
      renderStepper();
    });

    actions.append(backBtn, nextBtn);
    stepperPanel.append(pTitle, field, actions);
  }

  renderStepper();

  // 16b. DatePicker
  const dpTitle = document.getElementById("sr-dp-title");
  const dpGrid = document.getElementById("sr-dp-grid");
  const dpReadout = document.getElementById("sr-dp-readout");
  const dpPrev = document.getElementById("sr-dp-prev");
  const dpNext = document.getElementById("sr-dp-next");

  const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  const dpDisabled = new Set(["2026-12-01", "2026-12-25"]);
  const dpState = {
    year: 2026,
    month: 11, // 0-indexed (11 = December)
    selected: "2026-12-15",
    focusedDay: 15,
  };

  function toDpIso(year, month, day) {
    const mm = String(month + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    return `${year}-${mm}-${dd}`;
  }

  function isDpDisabled(year, month, day) {
    return dpDisabled.has(toDpIso(year, month, day));
  }

  function findNextEnabledDate(year, month, day, deltaDays) {
    const dt = new Date(year, month, day);
    for (let i = 0; i < 366; i++) {
      dt.setDate(dt.getDate() + deltaDays);
      const y = dt.getFullYear();
      const m = dt.getMonth();
      const d = dt.getDate();
      if (!isDpDisabled(y, m, d)) {
        return { year: y, month: m, day: d };
      }
    }
    return null;
  }

  function findMonthBoundaryEnabledDay(year, month, fromEnd) {
    const totalDays = new Date(year, month + 1, 0).getDate();
    if (fromEnd) {
      for (let d = totalDays; d >= 1; d--) {
        if (!isDpDisabled(year, month, d)) return d;
      }
    } else {
      for (let d = 1; d <= totalDays; d++) {
        if (!isDpDisabled(year, month, d)) return d;
      }
    }
    return null;
  }

  function ensureEnabledFocusedDay(year, month, preferredDay) {
    const totalDays = new Date(year, month + 1, 0).getDate();
    const clamped = Math.max(1, Math.min(totalDays, preferredDay));
    if (!isDpDisabled(year, month, clamped)) return clamped;
    for (let offset = 1; offset < totalDays; offset++) {
      if (clamped + offset <= totalDays && !isDpDisabled(year, month, clamped + offset)) {
        return clamped + offset;
      }
      if (clamped - offset >= 1 && !isDpDisabled(year, month, clamped - offset)) {
        return clamped - offset;
      }
    }
    return null;
  }

  function renderDatePicker(focusDay = false) {
    if (!dpGrid || !dpTitle || !dpReadout) return;
    const label = `${MONTH_NAMES[dpState.month]} ${dpState.year}`;
    dpTitle.textContent = label;
    dpGrid.setAttribute("aria-label", label);
    dpReadout.textContent = dpState.selected || "None";

    const firstWeekday = new Date(dpState.year, dpState.month, 1).getDay();
    const totalDays = new Date(dpState.year, dpState.month + 1, 0).getDate();
    const activeDay = ensureEnabledFocusedDay(dpState.year, dpState.month, dpState.focusedDay);
    if (activeDay !== null) dpState.focusedDay = activeDay;

    dpGrid.innerHTML = "";
    const totalCells = Math.ceil((firstWeekday + totalDays) / 7) * 7;
    let focusTarget = null;
    let currentRow = null;

    for (let cellIdx = 0; cellIdx < totalCells; cellIdx++) {
      if (cellIdx % 7 === 0) {
        currentRow = document.createElement("div");
        currentRow.className = "av-datepicker__row";
        currentRow.setAttribute("role", "row");
        dpGrid.appendChild(currentRow);
      }

      const day = cellIdx - firstWeekday + 1;
      const cell = document.createElement("div");
      cell.className = "av-datepicker__cell";
      cell.setAttribute("role", "gridcell");

      if (day < 1 || day > totalDays) {
        cell.setAttribute("aria-disabled", "true");
        const blank = document.createElement("span");
        blank.className = "av-datepicker__day av-datepicker__day--empty";
        blank.setAttribute("aria-hidden", "true");
        cell.appendChild(blank);
        currentRow.appendChild(cell);
        continue;
      }

      const iso = toDpIso(dpState.year, dpState.month, day);
      const isSelected = dpState.selected === iso;
      const isDisabled = isDpDisabled(dpState.year, dpState.month, day);

      cell.setAttribute("aria-selected", String(isSelected));
      if (isDisabled) cell.setAttribute("aria-disabled", "true");

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "av-datepicker__day av-tabular";
      btn.dataset.date = iso;
      btn.setAttribute("aria-label", `${MONTH_NAMES[dpState.month]} ${day}, ${dpState.year}`);
      btn.disabled = isDisabled;
      btn.tabIndex = !isDisabled && day === activeDay ? 0 : -1;
      btn.textContent = String(day);

      btn.addEventListener("click", () => {
        if (isDisabled) return;
        dpState.selected = iso;
        dpState.focusedDay = day;
        renderDatePicker(true);
      });

      btn.addEventListener("keydown", (e) => {
        let nextTarget = null;
        if (e.key === "ArrowRight") nextTarget = findNextEnabledDate(dpState.year, dpState.month, day, 1);
        else if (e.key === "ArrowLeft") nextTarget = findNextEnabledDate(dpState.year, dpState.month, day, -1);
        else if (e.key === "ArrowDown") nextTarget = findNextEnabledDate(dpState.year, dpState.month, day, 7);
        else if (e.key === "ArrowUp") nextTarget = findNextEnabledDate(dpState.year, dpState.month, day, -7);
        else if (e.key === "Home") {
          const boundary = findMonthBoundaryEnabledDay(dpState.year, dpState.month, false);
          if (boundary !== null) nextTarget = { year: dpState.year, month: dpState.month, day: boundary };
        } else if (e.key === "End") {
          const boundary = findMonthBoundaryEnabledDay(dpState.year, dpState.month, true);
          if (boundary !== null) nextTarget = { year: dpState.year, month: dpState.month, day: boundary };
        }
        if (nextTarget !== null) {
          e.preventDefault();
          dpState.year = nextTarget.year;
          dpState.month = nextTarget.month;
          dpState.focusedDay = nextTarget.day;
          renderDatePicker(true);
        }
      });

      if (!isDisabled && day === activeDay) focusTarget = btn;
      cell.appendChild(btn);
      currentRow.appendChild(cell);
    }

    if (focusDay && focusTarget && !focusTarget.disabled) focusTarget.focus();
  }

  if (dpPrev) {
    dpPrev.addEventListener("click", () => {
      if (dpState.month === 0) {
        dpState.month = 11;
        dpState.year -= 1;
      } else {
        dpState.month -= 1;
      }
      renderDatePicker();
    });
  }

  if (dpNext) {
    dpNext.addEventListener("click", () => {
      if (dpState.month === 11) {
        dpState.month = 0;
        dpState.year += 1;
      } else {
        dpState.month += 1;
      }
      renderDatePicker();
    });
  }

  renderDatePicker();

  // 16c. FileDropzone
  const dzTarget = document.getElementById("sr-dz-target");
  const dzInput = document.getElementById("sr-dz-input");
  const dzError = document.getElementById("sr-dz-error");
  const dzErrorText = document.getElementById("sr-dz-error-text");
  const dzList = document.getElementById("sr-dz-list");
  const dzEmpty = document.getElementById("sr-dz-empty");
  const dzPresets = document.querySelectorAll("[data-dz-preset]");

  const DZ_ACCEPT = [".rs", ".wgsl", ".json", ".css"];
  const DZ_MAX_BYTES = 5 * 1024 * 1024;
  let dzNextId = 2;
  let dzFiles = [{ id: 1, name: "forge-aurora.wgsl", sizeLabel: "2 KB" }];
  let dzErrorMsg = "";

  function formatDzBytes(bytes) {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  function addDzCandidate(name, bytes) {
    const lower = name.toLowerCase();
    const extOk = DZ_ACCEPT.some((ext) => lower.endsWith(ext));
    if (!extOk) {
      dzErrorMsg = `Unsupported file "${name}". Accepted: ${DZ_ACCEPT.join(", ")}.`;
      renderDropzone();
      return;
    }
    if (bytes > DZ_MAX_BYTES) {
      dzErrorMsg = `"${name}" (${formatDzBytes(bytes)}) exceeds the 5 MB limit.`;
      renderDropzone();
      return;
    }
    dzErrorMsg = "";
    dzFiles.push({ id: dzNextId++, name, sizeLabel: formatDzBytes(bytes) });
    renderDropzone();
  }

  function renderDropzone() {
    if (!dzList || !dzEmpty || !dzError) return;
    if (dzErrorMsg) {
      dzError.hidden = false;
      dzErrorText.textContent = dzErrorMsg;
    } else {
      dzError.hidden = true;
      dzErrorText.textContent = "";
    }

    dzList.innerHTML = "";
    if (dzFiles.length === 0) {
      dzEmpty.hidden = false;
      return;
    }
    dzEmpty.hidden = true;
    dzFiles.forEach((f) => {
      const li = document.createElement("li");
      li.className = "av-dropzone__item";

      const meta = document.createElement("div");
      meta.className = "av-dropzone__file-meta";
      const nameEl = document.createElement("span");
      nameEl.className = "av-dropzone__file-name";
      nameEl.textContent = f.name;
      const sizeEl = document.createElement("span");
      sizeEl.className = "av-hint av-tabular";
      sizeEl.textContent = f.sizeLabel;
      meta.append(nameEl, sizeEl);

      const actions = document.createElement("div");
      actions.className = "av-dropzone__file-actions";
      const badge = document.createElement("span");
      badge.className = "av-badge av-badge--success";
      badge.textContent = "Ready";
      const rmBtn = document.createElement("button");
      rmBtn.type = "button";
      rmBtn.className = "av-btn av-btn--ghost av-btn--sm";
      rmBtn.setAttribute("aria-label", `Remove ${f.name}`);
      rmBtn.textContent = "Remove";
      rmBtn.addEventListener("click", () => {
        dzFiles = dzFiles.filter((item) => item.id !== f.id);
        renderDropzone();
      });
      actions.append(badge, rmBtn);

      li.append(meta, actions);
      dzList.appendChild(li);
    });
  }

  if (dzInput) {
    dzInput.addEventListener("change", () => {
      Array.from(dzInput.files || []).forEach((f) => addDzCandidate(f.name, f.size));
      dzInput.value = "";
    });
  }

  if (dzTarget) {
    let dzDragDepth = 0;
    dzTarget.addEventListener("dragenter", (e) => {
      e.preventDefault();
      dzDragDepth += 1;
      dzTarget.classList.add("av-dropzone__target--active");
    });
    dzTarget.addEventListener("dragover", (e) => {
      e.preventDefault();
      dzTarget.classList.add("av-dropzone__target--active");
    });
    dzTarget.addEventListener("dragleave", () => {
      dzDragDepth = Math.max(0, dzDragDepth - 1);
      if (dzDragDepth === 0) {
        dzTarget.classList.remove("av-dropzone__target--active");
      }
    });
    dzTarget.addEventListener("drop", (e) => {
      e.preventDefault();
      dzDragDepth = 0;
      dzTarget.classList.remove("av-dropzone__target--active");
      Array.from(e.dataTransfer?.files || []).forEach((f) => addDzCandidate(f.name, f.size));
    });
  }

  dzPresets.forEach((btn) => {
    btn.addEventListener("click", () => {
      const kind = btn.dataset.dzPreset;
      if (kind === "valid") addDzCandidate("themes.json", 43008);
      else if (kind === "bad-ext") addDzCandidate("invalid-archive.zip", 120000);
      else if (kind === "too-big") addDzCandidate("oversized-pack.json", 8400000);
    });
  });

  renderDropzone();

  // 16d. CollapsibleSidebar
  const sbRoot = document.getElementById("sr-sidebar");
  const sbToggle = document.getElementById("sr-sb-toggle");
  const sbItems = document.querySelectorAll("[data-sb-item]");
  const sbFooterRoute = document.getElementById("sr-sb-footer-route");
  const sbReadout = document.getElementById("sr-sb-readout");
  const sbStateBadge = document.getElementById("sr-sb-state-badge");

  if (sbRoot && sbToggle) {
    sbToggle.addEventListener("click", () => {
      const collapsed = sbRoot.classList.toggle("av-sidebar--collapsed");
      sbToggle.setAttribute("aria-expanded", String(!collapsed));
      sbToggle.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
      sbToggle.textContent = collapsed ? "\u00bb" : "\u00ab";
      if (sbStateBadge) sbStateBadge.textContent = collapsed ? "Collapsed" : "Expanded";
    });
  }

  sbItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      sbItems.forEach((item) => {
        item.classList.remove("av-sidebar__item--active");
        item.removeAttribute("aria-current");
      });
      btn.classList.add("av-sidebar__item--active");
      btn.setAttribute("aria-current", "page");
      const route = btn.dataset.sbRoute || "/overview";
      if (sbFooterRoute) sbFooterRoute.textContent = route;
      if (sbReadout) sbReadout.textContent = route;
    });
  });

  // ---------------------------------------------------------------------------
  // 17. FrostSurface gallery: seeded layouts and markup mirror frostFlakes /
  //     frostIcicles / frostCanes / frostRootClass in adapters/react/components/frost-surface.tsx
  //     and FrostSurface::render in crates/anvil-ui/src/frost.rs.
  // ---------------------------------------------------------------------------
  const FROST_CAP_PATH =
    "M0 10V7.6Q5 7 9 7.4Q14 4.2 20 7.2Q30 7.8 38 7.1Q44 3.6 52 6.9Q60 7.6 70 7.3Q76 5.4 82 7.2Q94 7.9 104 7.2Q111 2.8 120 6.8Q128 7.7 138 7.3Q143 5.2 149 7.1Q160 7.8 170 7.2Q177 4 186 7Q193 7.6 200 7.6V10Z";
  const FROST_DECOR = ["icicles", "sparkle", "candy-cane", "aurora"];
  const FROST_CANE_PATH = "M4 23V8.5a3.5 3.5 0 0 1 7 0V10";
  const FROST_WEATHER_FLAKES = { snow: 28, blizzard: 70, flurry: 12, clear: 0 };
  const FROST_AURORA_COLORS = ["green", "crimson", "violet", "ice", "storm"];

  function frostLcg(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state >>> 8;
    };
  }
  const frostTenths = (v) => `${Math.floor(v / 10)}.${v % 10}`;

  function frostFlakeStyles(count, seed) {
    const n = Number.isFinite(count) ? Math.max(0, Math.min(80, Math.floor(count))) : 0;
    const next = frostLcg(Number.isFinite(seed) ? seed : 1);
    const styles = [];
    for (let i = 0; i < n; i++) {
      const x = next() % 1000;
      const y = next() % 90;
      const size = 12 + (next() % 18);
      const dur = 7 + (next() % 9);
      const delay = next() % (dur * 10);
      const drift = (next() % 25) - 12;
      const alpha = 45 + (next() % 50);
      styles.push(
        `--av-frost-x:${frostTenths(x)}%;--av-frost-y:${y}%;--av-frost-size:${frostTenths(size)}px;--av-frost-dur:${dur}s;--av-frost-delay:-${frostTenths(delay)}s;--av-frost-drift:${drift}px;--av-frost-alpha:0.${alpha}`
      );
    }
    return styles;
  }

  function frostIcicleStyles(perCorner, seed) {
    const n = Math.max(0, Math.min(20, Math.floor(perCorner)));
    const next = frostLcg(((Number.isFinite(seed) ? seed : 1) ^ 0x9e3779b9) >>> 0);
    const styles = [];
    for (let side = 0; side < 2; side++) {
      let off = 2 + (next() % 4);
      for (let i = 0; i < n; i++) {
        const width = 2 + (next() % 3);
        const length = 5 + Math.floor(((n - i) * 18) / n) + (next() % 6);
        const dur = 7 + (next() % 6);
        const delay = next() % (dur * 10);
        const x = side === 0 ? `${off}px` : `calc(100% - ${off + width}px)`;
        styles.push(
          `--av-frost-ix:${x};--av-frost-iw:${width}px;--av-frost-ilen:${length}px;--av-frost-idur:${dur}s;--av-frost-idelay:-${frostTenths(delay)}s`
        );
        off += 3 + (next() % 6);
      }
    }
    return styles;
  }

  function frostCaneStyles(count, seed) {
    const n = Math.max(0, Math.min(12, Math.floor(count)));
    const next = frostLcg(((Number.isFinite(seed) ? seed : 1) ^ 0x85ebca6b) >>> 0);
    const styles = [];
    for (let i = 0; i < n; i++) {
      const base = Math.floor((i * 1000 + 500) / n);
      const x = Math.max(20, Math.min(920, base + (next() % 121) - 60));
      const rot = (next() % 57) - 28;
      const scale = 75 + (next() % 40);
      const flip = next() % 2 === 0 ? 1 : -1;
      styles.push(
        `--av-frost-cx:${frostTenths(x)}%;--av-frost-cr:${rot}deg;--av-frost-cs:${Math.floor(scale / 100)}.${String(scale % 100).padStart(2, "0")};--av-frost-cf:${flip}`
      );
    }
    return styles;
  }

  function frostMarkup(opts, contentHtml) {
    const weather = Object.hasOwn(FROST_WEATHER_FLAKES, opts.weather) ? opts.weather : "snow";
    const decor = opts.decor || [];
    const grow = Math.max(0, Math.floor(opts.grow || 0));
    const seed = opts.seed ?? 1;
    const cls = ["av-frost"];
    if (opts.still) cls.push("av-frost--still");
    if (weather !== "snow") cls.push(`av-frost--${weather}`);
    if (opts.surface === "bare") cls.push("av-frost--bare");
    if (grow > 0) cls.push("av-frost--grow");
    for (const d of FROST_DECOR) if (decor.includes(d)) cls.push(`av-frost--${d}`);
    const auroraColor = FROST_AURORA_COLORS.includes(opts.auroraColor) ? opts.auroraColor : "green";
    if (decor.includes("aurora") && auroraColor !== "green") cls.push(`av-frost--aurora-${auroraColor}`);
    const styleParts = [];
    if (grow > 0) styleParts.push(`--av-frost-grow:${grow}s;--av-frost-elapsed:-${Math.floor(opts.elapsed || 0)}s`);
    const style = styleParts.length ? ` style="${styleParts.join(";")}"` : "";
    const count = weather === "clear" ? 0 : (opts.flakes ?? FROST_WEATHER_FLAKES[weather]);
    const flakes = frostFlakeStyles(count, seed)
      .map((s) => `<span class="av-frost__flake" style="${s}"></span>`)
      .join("");
    const canes = decor.includes("candy-cane")
      ? `<span class="av-frost__canes" aria-hidden="true">${frostCaneStyles(5, seed)
          .map(
            (s) =>
              `<svg class="av-frost__cane" style="${s}" viewBox="0 0 12 24" focusable="false"><path class="av-frost__cane-base" d="${FROST_CANE_PATH}"/><path class="av-frost__cane-stripe" d="${FROST_CANE_PATH}"/></svg>`
          )
          .join("")}</span>`
      : "";
    const icicles = decor.includes("icicles")
      ? `<span class="av-frost__icicles" aria-hidden="true">${frostIcicleStyles(6, seed)
          .map((s) => `<span class="av-frost__icicle" style="${s}"></span>`)
          .join("")}</span>`
      : "";
    return `<div class="${cls.join(" ")}"${style}><div class="av-frost__sky" aria-hidden="true">${flakes}</div><div class="av-frost__surface"><svg class="av-frost__cap" viewBox="0 0 200 10" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="${FROST_CAP_PATH}"/></svg>${canes}<span class="av-frost__rime av-frost__rime--start" aria-hidden="true"></span><span class="av-frost__rime av-frost__rime--end" aria-hidden="true"></span>${icicles}<div class="av-frost__content">${contentHtml}</div></div></div>`;
  }

  // Trusted, static showroom content for each gallery mount.
  const FROST_MOUNTS = {
    prompt: {
      seed: 1,
      html: '<div class="av-field"><label class="av-label" for="frost-prompt">Prompt</label><input id="frost-prompt" class="av-input" type="text" placeholder="Ask anything, @ to mention, / for actions" /></div>',
    },
    button: {
      seed: 5,
      surface: "bare",
      html: '<button type="button" class="av-btn av-btn--primary av-btn--md sr-w-full">Holiday sale</button>',
    },
    tile: {
      seed: 9,
      surface: "bare",
      html: '<div role="img" aria-label="Winter collection banner" class="sr-demo-banner">Winter collection</div>',
    },
    header: {
      seed: 13,
      surface: "bare",
      html: '<p class="sr-demo-heading">Happy holidays</p>',
    },
  };

  const frostState = { weather: "snow", decor: [], auroraColor: "green", grow: 0, still: false, inView: true };
  const frostMountEls = document.querySelectorAll("[data-frost-mount]");
  const frostSectionEl = document.getElementById("effects-block");
  // Build-up clock: seconds banked while paused plus the running stretch, so
  // re-rendering after a toggle resumes growth via `elapsed` instead of restarting.
  const growClock = { banked: 0, startedAt: null };
  const growElapsed = () =>
    growClock.banked + (growClock.startedAt === null ? 0 : (performance.now() - growClock.startedAt) / 1000);
  function setGrowRunning(running) {
    if (running && growClock.startedAt === null) growClock.startedAt = performance.now();
    if (!running && growClock.startedAt !== null) {
      growClock.banked = growElapsed();
      growClock.startedAt = null;
    }
  }

  function isFrostEffectivelyStill() {
    return (
      frostState.still ||
      !frostState.inView ||
      reducedMotionQuery.matches ||
      document.visibilityState !== "visible"
    );
  }

  function syncFrostStillClasses() {
    const effectiveStill = isFrostEffectivelyStill();
    setGrowRunning(frostState.grow > 0 && !effectiveStill);
    document.querySelectorAll("[data-frost-mount] > .av-frost").forEach((el) => {
      el.classList.toggle("av-frost--still", effectiveStill);
    });
  }

  function renderFrostGallery() {
    const prompt = document.getElementById("frost-prompt");
    const typed = prompt ? prompt.value : "";
    const hadFocus = prompt !== null && document.activeElement === prompt;
    const elapsed = Math.floor(growElapsed());
    const effectiveStill = isFrostEffectivelyStill();
    frostMountEls.forEach((el) => {
      const mount = FROST_MOUNTS[el.dataset.frostMount];
      if (!mount) return;
      el.innerHTML = frostMarkup({ ...frostState, still: effectiveStill, ...mount, elapsed }, mount.html);
    });
    const next = document.getElementById("frost-prompt");
    if (next) {
      next.value = typed;
      if (hadFocus) next.focus();
    }
  }

  if (frostMountEls.length) {
    if (frostSectionEl && typeof IntersectionObserver === "function") {
      frostState.inView = false;
      const frostObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          if (!entry) return;
          frostState.inView = entry.isIntersecting;
          syncFrostStillClasses();
        },
        { threshold: 0.01 }
      );
      frostObserver.observe(frostSectionEl);
    }

    document.addEventListener("visibilitychange", syncFrostStillClasses);
    if (typeof reducedMotionQuery.addEventListener === "function") {
      reducedMotionQuery.addEventListener("change", syncFrostStillClasses);
    }

    renderFrostGallery();

    const weatherSel = document.getElementById("frost-weather");
    if (weatherSel) {
      weatherSel.addEventListener("change", () => {
        frostState.weather = weatherSel.value;
        renderFrostGallery();
      });
    }

    const auroraSel = document.getElementById("frost-aurora-color");
    if (auroraSel) {
      auroraSel.addEventListener("change", () => {
        frostState.auroraColor = auroraSel.value;
        renderFrostGallery();
      });
    }

    const growSel = document.getElementById("frost-grow");
    if (growSel) {
      growSel.addEventListener("change", () => {
        frostState.grow = Number(growSel.value) || 0;
        growClock.banked = 0;
        growClock.startedAt = null;
        setGrowRunning(frostState.grow > 0 && !frostState.still && frostState.inView);
        renderFrostGallery();
      });
    }

    document.querySelectorAll("[data-frost-decor]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const name = btn.dataset.frostDecor;
        const on = !frostState.decor.includes(name);
        frostState.decor = on ? [...frostState.decor, name] : frostState.decor.filter((d) => d !== name);
        btn.setAttribute("aria-pressed", String(on));
        btn.classList.toggle("av-btn--outline", !on);
        btn.classList.toggle("av-btn--primary", on);
        renderFrostGallery();
      });
    });

    // Pausing toggles the class in place so snow build-up keeps its progress.
    const frostPauseBtn = document.getElementById("frost-pause-btn");
    if (frostPauseBtn) {
      frostPauseBtn.addEventListener("click", () => {
        frostState.still = !frostState.still;
        syncFrostStillClasses();
        frostPauseBtn.setAttribute("aria-pressed", String(frostState.still));
        frostPauseBtn.textContent = frostState.still ? "Resume effects" : "Pause effects";
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 18. SnowVillage Time Machine (mirrors crates/anvil-ui/src/village.rs &
  //     adapters/react/components/snow-village.tsx)
  // ---------------------------------------------------------------------------
  const VILLAGE_CAP_PATH =
    "M0 10V7.6Q5 7 9 7.4Q14 4.2 20 7.2Q30 7.8 38 7.1Q44 3.6 52 6.9Q60 7.6 70 7.3Q76 5.4 82 7.2Q94 7.9 104 7.2Q111 2.8 120 6.8Q128 7.7 138 7.3Q143 5.2 149 7.1Q160 7.8 170 7.2Q177 4 186 7Q193 7.6 200 7.6V10Z";
  const VILLAGE_DEFAULT_DURATION = 1200;
  const VILLAGE_STORAGE_KEY = "anvil:snow-village:v1:default";

  const VILLAGE_MILESTONES = [
    { day: 1, actorX: 240, supplyX: 200, action: "walk", label: "First Footprints & Trail Marker" },
    { day: 2, actorX: 46, supplyX: 96, action: "build", label: "Pine Grove — First Sapling" },
    { day: 3, actorX: 64, supplyX: 104, action: "build", label: "Pine Grove — Tall Spruce" },
    { day: 4, actorX: 84, supplyX: 46, action: "build", label: "Pine Grove — Split-Rail Fence" },
    { day: 5, actorX: 124, supplyX: 88, action: "roll", label: "Snowman — Rolling the Base" },
    { day: 6, actorX: 124, supplyX: 88, action: "roll", label: "Snowman — Stacking Torso & Head" },
    { day: 7, actorX: 124, supplyX: 160, action: "build", label: "Snowman — Scarf, Twig Arms & Cap" },
    { day: 8, actorX: 190, supplyX: 150, action: "chop", label: "Campfire — Stone Ring & Woodpile" },
    { day: 9, actorX: 190, supplyX: 150, action: "build", label: "Campfire — First Warm Flame" },
    { day: 10, actorX: 190, supplyX: 224, action: "build", label: "Campfire — Log Bench, Kettle & Winter Fox" },
    { day: 11, actorX: 260, supplyX: 220, action: "stack", label: "Igloo — Packed Snow Foundation" },
    { day: 12, actorX: 260, supplyX: 220, action: "stack", label: "Igloo — Raising the Dome" },
    { day: 13, actorX: 260, supplyX: 296, action: "stack", label: "Igloo — Capstone & Entry Tunnel" },
    { day: 14, actorX: 260, supplyX: 218, action: "lantern", label: "Igloo — Hearth Glow Inside" },
    { day: 15, actorX: 330, supplyX: 290, action: "dig", label: "Ice Fishing — Clearing & Digging Hole" },
    { day: 16, actorX: 330, supplyX: 370, action: "fish", label: "Ice Fishing — Stool, Bucket & Rod" },
    { day: 17, actorX: 330, supplyX: 368, action: "fish", label: "Ice Fishing — Bobber & Winter Catch" },
    { day: 18, actorX: 386, supplyX: 348, action: "build", label: "Toboggan Sled & Supply Pack" },
    { day: 19, actorX: 396, supplyX: 358, action: "lantern", label: "Village Lantern Posts" },
    { day: 20, actorX: 372, supplyX: 336, action: "build", label: "Stepping Stones & Signpost" },
    { day: 21, actorX: 436, supplyX: 394, action: "chop", label: "Timber Shelter — A-Frame Beams" },
    { day: 22, actorX: 436, supplyX: 394, action: "build", label: "Timber Shelter — Snow Roof & Window" },
    { day: 23, actorX: 436, supplyX: 394, action: "build", label: "Timber Shelter — Chimney & Smoke" },
    { day: 24, actorX: 158, supplyX: 196, action: "lantern", label: "Village Spruce — Warm Starlight" },
    { day: 25, actorX: 158, supplyX: 196, action: "lantern", label: "Solstice Finale — Crown Star" },
  ];

  const VILLAGE_STOPS = [
    { iso: "2026-11-30", short: "Nov 30" },
    ...Array.from({ length: 25 }, (_, i) => {
      const d = i + 1;
      return { iso: `2026-12-${String(d).padStart(2, "0")}`, short: `Dec ${d}` };
    }),
    { iso: "2027-01-15", short: "Jan 15" },
  ];

  const villageToU32 = (v) =>
    !Number.isFinite(v)
      ? v === Infinity
        ? 0xffffffff
        : 0
      : Math.min(0xffffffff, Math.max(0, Math.floor(v))) >>> 0;

  function villageIsLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function villageDaysInMonth(year, month) {
    if ([1, 3, 5, 7, 8, 10, 12].includes(month)) return 31;
    if ([4, 6, 9, 11].includes(month)) return 30;
    if (month === 2) return villageIsLeapYear(year) ? 29 : 28;
    return 0;
  }

  function parseIsoDate(input) {
    if (typeof input !== "string") return null;
    const trimmed = input.replace(/^[ \t\n\f\r]+|[ \t\n\f\r]+$/g, "");
    const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(trimmed);
    if (!match) return null;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (year < 1 || year > 9999 || month < 1 || month > 12) return null;
    const maxDay = villageDaysInMonth(year, month);
    if (day < 1 || day > maxDay) return null;
    return { year, month, day };
  }

  function localTodayIso() {
    const now = new Date();
    const y = String(now.getFullYear()).padStart(4, "0");
    const m = String(now.getMonth() + 1).padStart(2, "0");
    const d = String(now.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  function formatShortIsoDate(iso) {
    const parsed = parseIsoDate(iso);
    if (!parsed) return iso;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${months[parsed.month - 1]} ${parsed.day}`;
  }

  function villageSeasonState(date, workDuration = VILLAGE_DEFAULT_DURATION, elapsed = 0, progress) {
    const dur = villageToU32(workDuration);
    const el = villageToU32(elapsed);
    const parsed = date !== undefined ? parseIsoDate(date) : parseIsoDate(localTodayIso());

    let season = { kind: "pre" };
    if (parsed) {
      if (parsed.month === 12 && parsed.day >= 1 && parsed.day <= 25) {
        season = { kind: "building", day: parsed.day };
      } else if ((parsed.month === 12 && parsed.day >= 26 && parsed.day <= 31) || parsed.month === 1 || parsed.month === 2) {
        season = { kind: "complete" };
      }
    }

    if (season.kind === "pre") {
      return {
        season,
        completedDays: 0,
        activeDay: null,
        isDayComplete: false,
        effectiveElapsed: 0,
        delayCs: 0,
        progressPct: 0,
        isPinned: false,
        action: "none",
        actorX: 240,
        supplyX: 200,
        focusX: 240,
        label: "Before December",
      };
    }

    if (season.kind === "complete") {
      return {
        season,
        completedDays: 25,
        activeDay: null,
        isDayComplete: true,
        effectiveElapsed: 0,
        delayCs: 0,
        progressPct: 100,
        isPinned: false,
        action: "rest",
        actorX: 206,
        supplyX: 206,
        focusX: 206,
        label: "Finished Winter Village",
      };
    }

    const day = season.day;
    const milestone = VILLAGE_MILESTONES[day - 1];
    const finiteProgress = progress !== undefined && progress !== null && Number.isFinite(progress) ? progress : undefined;
    const isDayComplete =
      (finiteProgress !== undefined && finiteProgress >= 1) ||
      dur === 0 ||
      (finiteProgress === undefined && el >= dur);

    let effectiveElapsed;
    let delayCs;
    if (finiteProgress !== undefined) {
      const p = Math.min(1, Math.max(0, finiteProgress));
      if (isDayComplete) {
        effectiveElapsed = dur;
        delayCs = dur * 100;
      } else {
        const maxCs = dur * 100 - 1;
        delayCs = Math.min(Math.round(p * dur * 100), maxCs);
        effectiveElapsed = Math.floor(delayCs / 100);
      }
    } else {
      effectiveElapsed = Math.min(el, dur);
      delayCs = effectiveElapsed * 100;
    }

    let progressPct;
    if (isDayComplete) {
      progressPct = 100;
    } else if (finiteProgress !== undefined) {
      const p = Math.min(1, Math.max(0, finiteProgress));
      progressPct = Math.min(99, Math.round(p * 100));
    } else {
      progressPct = Math.min(100, Math.floor((effectiveElapsed * 100) / dur));
    }

    const completedDays = isDayComplete ? day : day - 1;
    const isPinned = finiteProgress !== undefined;
    const action = isDayComplete ? "rest" : milestone.action;
    const actorX = isDayComplete ? (day >= 9 ? 206 : milestone.actorX) : milestone.actorX;
    const supplyX = isDayComplete ? actorX : milestone.supplyX;

    return {
      season,
      completedDays,
      activeDay: day,
      isDayComplete,
      effectiveElapsed,
      delayCs,
      progressPct,
      isPinned,
      action,
      actorX,
      supplyX,
      focusX: actorX,
      label: milestone.label,
    };
  }

  function villageRootClass(surface, state, still) {
    const cls = [
      "av-village",
      surface === "bare" ? "av-village--bare" : "av-village--card",
      state.season.kind === "pre"
        ? "av-village--pre"
        : state.season.kind === "building"
          ? "av-village--building"
          : "av-village--complete",
    ];
    if (state.season.kind === "building" && state.isDayComplete) cls.push("av-village--day-done");
    if (state.isPinned) cls.push("av-village--pinned");
    if (still) cls.push("av-village--still");
    if (state.action !== "none") cls.push(`av-village--act-${state.action}`);
    return cls.join(" ");
  }

  function villagePctTenths(x) {
    const tenths = Math.floor((x * 1000 + 240) / 480);
    return `${Math.floor(tenths / 10)}.${tenths % 10}`;
  }

  function villageDelaySeconds(delayCs) {
    const whole = Math.floor(delayCs / 100);
    const rem = delayCs % 100;
    return rem === 0 ? String(whole) : `${whole}.${String(rem).padStart(2, "0")}`;
  }

  function villageRootStyleVars(state, workDuration = VILLAGE_DEFAULT_DURATION, delayCsOverride) {
    const isBuilding = state.season.kind === "building";
    const dur = isBuilding ? villageToU32(workDuration) : 0;
    const delayCs = isBuilding ? (delayCsOverride !== undefined ? delayCsOverride : state.delayCs) : 0;
    return {
      "--av-village-duration": `${dur}s`,
      "--av-village-delay": `-${villageDelaySeconds(delayCs)}s`,
      "--av-village-focus-x": `${villagePctTenths(state.focusX)}%`,
      "--av-village-progress": `${state.progressPct}%`,
      "--av-village-actor-x": `${villagePctTenths(state.actorX)}%`,
      "--av-village-supply-x": `${villagePctTenths(state.supplyX)}%`,
    };
  }

  function villageDayStatus(day, state) {
    if (state.season.kind === "pre") return "future";
    if (state.season.kind === "complete") return "done";
    const active = state.season.day;
    if (day < active) return "done";
    if (day === active) return state.isDayComplete ? "done" : "active";
    return "future";
  }

  function villageShowsFox(state) {
    if (state.season.kind === "pre") return false;
    if (state.season.kind === "complete") return true;
    return state.season.day >= 10;
  }

  function readStoredVillageElapsed(key, todayIso, maxDuration) {
    try {
      if (!window.localStorage) return 0;
      const raw = window.localStorage.getItem(key);
      if (!raw) return 0;
      const parsed = JSON.parse(raw);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return 0;
      if (parsed.date !== todayIso || typeof parsed.elapsed !== "number" || !Number.isFinite(parsed.elapsed) || parsed.elapsed < 0) {
        return 0;
      }
      return Math.min(maxDuration, Math.floor(parsed.elapsed));
    } catch {
      return 0;
    }
  }

  function writeStoredVillageElapsed(key, todayIso, elapsed) {
    try {
      if (!window.localStorage) return;
      window.localStorage.setItem(
        key,
        JSON.stringify({
          date: todayIso,
          elapsed: Math.max(0, Math.floor(elapsed)),
        })
      );
    } catch {
      // Ignore unavailable or quota-blocked localStorage.
    }
  }

  const VILLAGE_FOX_MARKUP =
    '<ellipse cx="220" cy="61.4" rx="5.2" ry="1.4" fill="var(--av-village-snow-shade, #cbd5e1)"/>' +
    '<path d="M215 61C215 57.5 218.5 55.8 221.8 56.4C224.2 56.9 225.4 58.9 225.2 61Z" fill="var(--av-village-fox, #c86432)"/>' +
    '<path d="M214.5 58.6L213.2 55.8L215.6 56.8L217 55.4L217.5 58.4Z" fill="var(--av-village-fox, #c86432)"/>' +
    '<circle cx="214.2" cy="58.8" r="0.5" fill="var(--av-village-cloak, #2d3a4b)"/>' +
    '<g class="av-village__fox-tail">' +
    '<path d="M224.2 60.6C227.5 60.2 228.8 57.6 226.8 56.4C225 55.3 223.2 57.2 224 59Z" fill="var(--av-village-fox, #c86432)"/>' +
    '<path d="M227.6 57.8C228.5 57 227.8 55.8 226.4 56.2C225.8 56.8 226.4 57.8 227.6 57.8Z" fill="var(--av-village-snow, #e2e8f0)"/>' +
    "</g>";

  const VILLAGE_KEEPER_BODY_MARKUP =
    '<ellipse cx="0" cy="61.8" rx="4.2" ry="1.1" fill="var(--av-village-snow-shade, #cbd5e1)"/>' +
    '<rect x="-2.4" y="58.5" width="1.9" height="3.4" rx="0.8" fill="var(--av-village-cloak, #2d3a4b)"/>' +
    '<rect x="0.5" y="58.5" width="1.9" height="3.4" rx="0.8" fill="var(--av-village-cloak, #2d3a4b)"/>' +
    '<path d="M-4 59L-2.8 50.2C-2.5 48.6 2.5 48.6 2.8 50.2L4 59Z" fill="var(--av-village-cloak, #2d3a4b)"/>' +
    '<circle cx="0" cy="47.2" r="2.8" fill="var(--av-village-cloak, #2d3a4b)"/>' +
    '<path d="M-2.2 46.8C-2.2 44.8 2.2 44.8 2.2 46.8C2.2 47.7 1.4 48.6 0 48.6C-1.4 48.6 -2.2 47.7 -2.2 46.8Z" fill="var(--av-village-snow, #e2e8f0)" opacity="0.85"/>' +
    '<rect x="-2.6" y="49.6" width="5.2" height="1.7" rx="0.8" fill="var(--av-village-scarf, #c2413b)"/>' +
    '<path class="av-village__keeper-scarf" d="M-2.2 50.2C-4.8 50.4 -6.6 51.8 -7.2 53.5C-5.4 53.4 -3.6 52.4 -2 51.2Z" fill="var(--av-village-scarf, #c2413b)"/>';

  function villageKeeperPropMarkup(action, activeDay) {
    switch (action) {
      case "none":
        return "";
      case "walk":
        return '<line x1="3.8" y1="50" x2="5.2" y2="62" stroke="var(--av-village-wood, #7c5638)" stroke-width="1.2" stroke-linecap="round"/>';
      case "build":
        return '<path d="M3.2 54.5L6.2 52.5M5.2 51.2L7.2 53.6" stroke="var(--av-village-wood, #7c5638)" stroke-width="1.3" stroke-linecap="round"/>';
      case "roll":
        return '<circle cx="4.6" cy="54.5" r="2.4" fill="var(--av-village-snow, #e2e8f0)" stroke="var(--av-village-snow-shade, #cbd5e1)" stroke-width="0.6"/>';
      case "chop":
        return '<path d="M3.2 55.2L6.6 51.4" stroke="var(--av-village-wood, #7c5638)" stroke-width="1.2" stroke-linecap="round"/><polygon points="5.6,50.8 7.6,51.8 6.4,53.2" fill="var(--av-village-stone, #64748b)"/>';
      case "stack":
        return '<rect x="2.6" y="52.2" width="4.2" height="2.8" rx="0.6" fill="var(--av-village-snow, #e2e8f0)" stroke="var(--av-village-snow-shade, #cbd5e1)" stroke-width="0.6"/>';
      case "lantern":
        return '<g class="av-village__glow"><circle cx="5.2" cy="55.5" r="3.8" fill="var(--av-village-glow, #fbbf24)" opacity="0.38"/><rect x="4.2" y="54" width="2" height="2.8" rx="0.4" fill="var(--av-village-ember, #f59e0b)" stroke="var(--av-village-cloak, #2d3a4b)" stroke-width="0.5"/></g>';
      case "dig":
        return '<line x1="3.2" y1="51" x2="6.4" y2="59.5" stroke="var(--av-village-wood, #7c5638)" stroke-width="1.1" stroke-linecap="round"/><polygon points="5.2,59 7.4,58.4 7.2,61.2 5.4,61" fill="var(--av-village-stone, #64748b)"/>';
      case "fish":
        return '<path d="M3 55.5L8.5 49.5" stroke="var(--av-village-wood, #7c5638)" stroke-width="1" stroke-linecap="round"/><line x1="8.5" y1="49.5" x2="8.5" y2="57.5" stroke="var(--av-village-ice, #79acd6)" stroke-width="0.7"/>';
      case "rest":
        if (activeDay !== null && activeDay < 9) {
          return '<g class="av-village__glow"><circle cx="5.2" cy="55.5" r="3.8" fill="var(--av-village-glow, #fbbf24)" opacity="0.38"/><rect x="4.2" y="54" width="2" height="2.8" rx="0.4" fill="var(--av-village-ember, #f59e0b)" stroke="var(--av-village-cloak, #2d3a4b)" stroke-width="0.5"/></g>';
        }
        return '<rect x="3.2" y="53.4" width="2.6" height="2.6" rx="0.5" fill="var(--av-village-scarf, #c2413b)"/><path class="av-village__steam" d="M4 52.2Q3.5 50.8 4.4 49.5M5.2 52.2Q5.8 50.8 5 49.5" fill="none" stroke="var(--av-village-snow-shade, #cbd5e1)" stroke-width="0.7" stroke-linecap="round"/>';
      default:
        return "";
    }
  }

  const VILLAGE_DAY_PARTS = [
    [
      '<ellipse cx="224" cy="64" rx="1.7" ry="0.8" fill="var(--av-village-snow-shade, #cbd5e1)"/><ellipse cx="229" cy="63.3" rx="1.7" ry="0.8" fill="var(--av-village-snow-shade, #cbd5e1)"/><ellipse cx="234" cy="63.9" rx="1.7" ry="0.8" fill="var(--av-village-snow-shade, #cbd5e1)"/>',
      '<rect x="239" y="50" width="2.2" height="12.2" rx="0.6" fill="var(--av-village-wood, #7c5638)"/>',
      '<path d="M236.5 52H245.5L248 53.8L245.5 55.6H236.5Z" fill="var(--av-village-wood, #7c5638)"/><path d="M238.5 50.2Q240 48.8 241.6 50.2Z" fill="var(--av-village-snow, #e2e8f0)"/>',
    ],
    [
      '<rect x="42.8" y="56.5" width="2.4" height="5.5" fill="var(--av-village-wood, #7c5638)"/>',
      '<polygon points="44,40 36.5,50.5 51.5,50.5" fill="var(--av-village-pine, #2f5d50)"/><polygon points="44,46.5 34.5,57.5 53.5,57.5" fill="var(--av-village-pine, #2f5d50)"/>',
      '<polygon points="44,40 40.8,44.5 47.2,44.5" fill="var(--av-village-snow, #e2e8f0)"/><polygon points="44,46.5 40.2,50.5 47.8,50.5" fill="var(--av-village-snow, #e2e8f0)"/>',
    ],
    [
      '<rect x="62.2" y="55" width="3.6" height="7" fill="var(--av-village-wood, #7c5638)"/>',
      '<polygon points="64,22 55.5,35.5 72.5,35.5" fill="var(--av-village-pine, #2f5d50)"/><polygon points="64,30.5 52.5,46 75.5,46" fill="var(--av-village-pine, #2f5d50)"/><polygon points="64,40 50,56.5 78,56.5" fill="var(--av-village-pine, #2f5d50)"/>',
      '<polygon points="64,22 60,28.5 68,28.5" fill="var(--av-village-snow, #e2e8f0)"/><polygon points="64,30.5 59.5,36 68.5,36" fill="var(--av-village-snow, #e2e8f0)"/><polygon points="64,40 59,46 69,46" fill="var(--av-village-snow, #e2e8f0)"/>',
    ],
    [
      '<rect x="82.4" y="56" width="2.6" height="6" fill="var(--av-village-wood, #7c5638)"/><rect x="29" y="53.5" width="2.2" height="8.5" fill="var(--av-village-wood, #7c5638)"/><rect x="54" y="53.5" width="2.2" height="8.5" fill="var(--av-village-wood, #7c5638)"/><rect x="92" y="53.5" width="2.2" height="8.5" fill="var(--av-village-wood, #7c5638)"/>',
      '<polygon points="83.7,31.5 75.5,44 92,44" fill="var(--av-village-pine, #2f5d50)"/><polygon points="83.7,40.5 73.5,56 94,56" fill="var(--av-village-pine, #2f5d50)"/><rect x="28" y="55" width="67" height="1.6" rx="0.6" fill="var(--av-village-wood, #7c5638)"/><rect x="28" y="58.2" width="67" height="1.6" rx="0.6" fill="var(--av-village-wood, #7c5638)"/>',
      '<polygon points="83.7,31.5 80.2,37 87.2,37" fill="var(--av-village-snow, #e2e8f0)"/><rect x="29" y="54.4" width="65" height="0.8" rx="0.4" fill="var(--av-village-snow, #e2e8f0)"/>',
    ],
    [
      '<ellipse cx="124" cy="61.5" rx="8.2" ry="1.9" fill="var(--av-village-snow-shade, #cbd5e1)"/>',
      '<circle cx="124" cy="55.5" r="6.6" fill="var(--av-village-snow, #e2e8f0)"/>',
      '<path d="M127.5 50.5A6.6 6.6 0 0 1 124 62.1A5.4 6.2 0 0 0 127.5 50.5Z" fill="var(--av-village-snow-shade, #cbd5e1)" opacity="0.55"/>',
    ],
    [
      '<ellipse cx="124" cy="49.6" rx="4.8" ry="1.2" fill="var(--av-village-snow-shade, #cbd5e1)"/>',
      '<circle cx="124" cy="45.8" r="4.8" fill="var(--av-village-snow, #e2e8f0)"/><circle cx="124" cy="38.2" r="3.3" fill="var(--av-village-snow, #e2e8f0)"/>',
      '<path d="M126.8 42A4.8 4.8 0 0 1 124 50.6A4 4.5 0 0 0 126.8 42Z" fill="var(--av-village-snow-shade, #cbd5e1)" opacity="0.5"/>',
    ],
    [
      '<path d="M119.5 45L113.5 41.2M115.6 42.5L114.2 39.8M128.5 45L134.5 41.2M132.4 42.5L133.8 39.8" stroke="var(--av-village-wood, #7c5638)" stroke-width="1.1" stroke-linecap="round"/>',
      '<rect x="120.4" y="40.5" width="7.2" height="2.1" rx="1" fill="var(--av-village-scarf, #c2413b)"/><path d="M125.2 42.2L129 46.2L126.8 46.8L124 42.4Z" fill="var(--av-village-scarf, #c2413b)"/><path d="M120.5 35.8C120.8 32.5 127.2 32.5 127.5 35.8Z" fill="var(--av-village-cloak, #2d3a4b)"/><rect x="119.8" y="35.2" width="8.4" height="1.4" rx="0.7" fill="var(--av-village-scarf, #c2413b)"/>',
      '<circle cx="122.7" cy="37.8" r="0.55" fill="var(--av-village-stone, #64748b)"/><circle cx="125.3" cy="37.8" r="0.55" fill="var(--av-village-stone, #64748b)"/><polygon points="124,38.4 126.2,39 124,39.4" fill="var(--av-village-ember, #f59e0b)"/><circle cx="124" cy="44.5" r="0.6" fill="var(--av-village-stone, #64748b)"/><circle cx="124" cy="47.2" r="0.6" fill="var(--av-village-stone, #64748b)"/>',
    ],
    [
      '<circle cx="184.5" cy="61" r="1.7" fill="var(--av-village-stone, #64748b)"/><circle cx="188" cy="61.5" r="1.8" fill="var(--av-village-stone, #64748b)"/><circle cx="191.8" cy="61.5" r="1.8" fill="var(--av-village-stone, #64748b)"/><circle cx="195.4" cy="61" r="1.7" fill="var(--av-village-stone, #64748b)"/>',
      '<circle cx="172" cy="60.2" r="1.7" fill="var(--av-village-wood, #7c5638)"/><circle cx="175.4" cy="60.2" r="1.7" fill="var(--av-village-wood, #7c5638)"/><circle cx="178.8" cy="60.2" r="1.7" fill="var(--av-village-wood, #7c5638)"/><circle cx="173.7" cy="57.4" r="1.7" fill="var(--av-village-wood, #7c5638)"/><circle cx="177.1" cy="57.4" r="1.7" fill="var(--av-village-wood, #7c5638)"/>',
      '<path d="M172.2 55.9Q175.4 54.4 178.6 55.9Z" fill="var(--av-village-snow, #e2e8f0)"/>',
    ],
    [
      '<line x1="185.5" y1="60.4" x2="194.5" y2="58.2" stroke="var(--av-village-wood, #7c5638)" stroke-width="1.6" stroke-linecap="round"/><line x1="185.5" y1="58.2" x2="194.5" y2="60.4" stroke="var(--av-village-wood, #7c5638)" stroke-width="1.6" stroke-linecap="round"/>',
      '<g class="av-village__flame"><path d="M190 48.5C192.8 52 194.4 54.8 193.5 57.8C192.8 59.5 187.2 59.5 186.5 57.8C185.6 54.8 187.2 52 190 48.5Z" fill="var(--av-village-ember, #f59e0b)"/><path d="M190 52.2C191.5 54.2 192.2 56 191.6 57.6C191 58.6 189 58.6 188.4 57.6C187.8 56 188.5 54.2 190 52.2Z" fill="var(--av-village-glow, #fbbf24)"/></g>',
      '<circle class="av-village__glow" cx="190" cy="55" r="9.5" fill="var(--av-village-glow, #fbbf24)" opacity="0.22"/>',
    ],
    [
      '<rect x="200.5" y="58.4" width="12.5" height="3.4" rx="1.5" fill="var(--av-village-wood, #7c5638)"/>',
      '<path d="M183.5 61L190 44L196.5 61" fill="none" stroke="var(--av-village-wood, #7c5638)" stroke-width="1.2" stroke-linecap="round"/><line x1="190" y1="44" x2="190" y2="48.2" stroke="var(--av-village-stone, #64748b)" stroke-width="0.9"/><circle cx="190" cy="50.6" r="2.5" fill="var(--av-village-cloak, #2d3a4b)"/>',
      '<g class="av-village__steam"><path d="M188.8 47.4Q187.8 44.5 189.4 42M191.2 47.4Q192.2 44.5 190.6 42" fill="none" stroke="var(--av-village-snow-shade, #cbd5e1)" stroke-width="0.9" stroke-linecap="round"/></g>',
    ],
    [
      '<ellipse cx="267" cy="61.4" rx="16.5" ry="1.8" fill="var(--av-village-snow-shade, #cbd5e1)"/>',
      '<path d="M252 61V55.2H282V61Z" fill="var(--av-village-snow, #e2e8f0)"/>',
      '<path d="M259 55.2V61M267 55.2V61M275 55.2V61M252 55.2H282" stroke="var(--av-village-snow-shade, #cbd5e1)" stroke-width="0.8"/>',
    ],
    [
      '<path d="M252.5 55.2C253.4 49.8 256 46 259.5 44H274.5C278 46 280.6 49.8 281.5 55.2Z" fill="var(--av-village-snow, #e2e8f0)"/>',
      '<path d="M254.5 49.5H279.5M261 44V49.5M270 44V49.5M257 49.5V55.2M266 49.5V55.2M275 49.5V55.2" stroke="var(--av-village-snow-shade, #cbd5e1)" stroke-width="0.8"/>',
      '<path d="M274.5 44C278 46 280.6 49.8 281.5 55.2L277 55.2C276.4 50.6 274.4 47 271.5 44Z" fill="var(--av-village-snow-shade, #cbd5e1)" opacity="0.45"/>',
    ],
    [
      '<path d="M244 61V54.2C244 50.5 247.5 49 254.5 49.6V61Z" fill="var(--av-village-snow, #e2e8f0)"/>',
      '<path d="M259.5 44C261.8 40.5 264.4 39 267 39C269.6 39 272.2 40.5 274.5 44Z" fill="var(--av-village-snow, #e2e8f0)"/><path d="M246.2 61V55.6C246.2 53.5 249.8 53.5 249.8 55.6V61Z" fill="var(--av-village-cloak, #2d3a4b)"/>',
      '<path d="M244.5 54.4C244.5 51.2 248.2 50 253.5 50.4" fill="none" stroke="var(--av-village-snow-shade, #cbd5e1)" stroke-width="0.8"/>',
    ],
    [
      '<path d="M246.4 61V55.8C246.4 53.9 249.6 53.9 249.6 55.8V61Z" fill="var(--av-village-ember, #f59e0b)"/>',
      '<ellipse cx="248" cy="61.4" rx="4.5" ry="1.2" fill="var(--av-village-glow, #fbbf24)" opacity="0.45"/>',
      '<circle class="av-village__glow" cx="248" cy="57.5" r="6.2" fill="var(--av-village-glow, #fbbf24)" opacity="0.3"/>',
    ],
    [
      '<ellipse cx="330" cy="62.4" rx="21" ry="3.1" fill="var(--av-village-ice, #79acd6)"/>',
      '<ellipse cx="334.5" cy="62" rx="4.4" ry="1.4" fill="var(--av-village-cloak, #2d3a4b)" stroke="var(--av-village-snow, #e2e8f0)" stroke-width="0.7"/>',
      '<path d="M324.5 61.5Q326.8 59.4 329 61.5Z" fill="var(--av-village-snow-shade, #cbd5e1)"/>',
    ],
    [
      '<path d="M315.5 61L316.5 55.5H320.5L321.5 61M315.2 55.5H321.8" stroke="var(--av-village-wood, #7c5638)" stroke-width="1.3" stroke-linecap="round" fill="none"/>',
      '<polygon points="323.5,56.5 327.5,56.5 327,61 324,61" fill="var(--av-village-wood, #7c5638)"/><line x1="323.2" y1="56.5" x2="327.8" y2="56.5" stroke="var(--av-village-stone, #64748b)" stroke-width="0.9"/>',
      '<path d="M319.5 56L334.5 45.2" stroke="var(--av-village-wood, #7c5638)" stroke-width="1.1" stroke-linecap="round"/>',
    ],
    [
      '<line x1="334.5" y1="45.2" x2="334.5" y2="60.2" stroke="var(--av-village-snow, #e2e8f0)" stroke-width="0.7"/>',
      '<g class="av-village__bobber"><circle cx="334.5" cy="60.2" r="1.2" fill="var(--av-village-scarf, #c2413b)"/><path d="M333.3 60.2A1.2 1.2 0 0 1 335.7 60.2Z" fill="var(--av-village-snow, #e2e8f0)"/></g>',
      '<path d="M341.5 60.6Q344.2 59.2 346.6 60.6Q344.2 62 341.5 60.6ZM346.4 60.6L348 59.5L348 61.7Z" fill="var(--av-village-cloak, #2d3a4b)" opacity="0.85"/>',
    ],
    [
      '<path d="M377.5 61H392.5C395 61 395.8 58.6 394.2 57.6" fill="none" stroke="var(--av-village-wood, #7c5638)" stroke-width="1.5" stroke-linecap="round"/>',
      '<rect x="380" y="54.5" width="11" height="5.6" rx="1.8" fill="var(--av-village-cloak, #2d3a4b)"/>',
      '<line x1="383" y1="54.5" x2="383" y2="60.1" stroke="var(--av-village-scarf, #c2413b)" stroke-width="1"/><line x1="388" y1="54.5" x2="388" y2="60.1" stroke="var(--av-village-scarf, #c2413b)" stroke-width="1"/>',
    ],
    [
      '<path d="M361 62V43.5H365M403 62V43.5H399" fill="none" stroke="var(--av-village-wood, #7c5638)" stroke-width="1.5" stroke-linecap="round"/>',
      '<rect x="363.6" y="45.2" width="2.6" height="3.4" rx="0.5" fill="var(--av-village-ember, #f59e0b)" stroke="var(--av-village-cloak, #2d3a4b)" stroke-width="0.6"/><rect x="397.8" y="45.2" width="2.6" height="3.4" rx="0.5" fill="var(--av-village-ember, #f59e0b)" stroke="var(--av-village-cloak, #2d3a4b)" stroke-width="0.6"/>',
      '<g class="av-village__glow"><circle cx="364.9" cy="46.9" r="5.2" fill="var(--av-village-glow, #fbbf24)" opacity="0.32"/><circle cx="399.1" cy="46.9" r="5.2" fill="var(--av-village-glow, #fbbf24)" opacity="0.32"/></g>',
    ],
    [
      '<ellipse cx="358" cy="64" rx="2.2" ry="0.9" fill="var(--av-village-stone, #64748b)"/><ellipse cx="366" cy="63.6" rx="2.3" ry="0.9" fill="var(--av-village-stone, #64748b)"/><ellipse cx="376" cy="64.1" rx="2.3" ry="0.9" fill="var(--av-village-stone, #64748b)"/><ellipse cx="386" cy="63.7" rx="2.2" ry="0.9" fill="var(--av-village-stone, #64748b)"/>',
      '<rect x="371" y="47" width="2" height="15" fill="var(--av-village-wood, #7c5638)"/><polygon points="366,48.5 375,48.5 377,50.2 375,51.9 366,51.9" fill="var(--av-village-wood, #7c5638)"/><polygon points="369,53 378,53 378,56.2 369,56.2 367,54.6" fill="var(--av-village-wood, #7c5638)"/>',
      '<path d="M366.5 48.5H375L376.5 49.4H366.5Z" fill="var(--av-village-snow, #e2e8f0)"/>',
    ],
    [
      '<rect x="417" y="59.8" width="38" height="2.4" rx="0.8" fill="var(--av-village-wood, #7c5638)"/>',
      '<path d="M418.5 60L436 31.5L453.5 60" fill="none" stroke="var(--av-village-wood, #7c5638)" stroke-width="2.4" stroke-linejoin="round"/><line x1="424.5" y1="50" x2="447.5" y2="50" stroke="var(--av-village-wood, #7c5638)" stroke-width="1.6"/>',
      '<line x1="436" y1="32" x2="436" y2="50" stroke="var(--av-village-wood, #7c5638)" stroke-width="1.2"/>',
    ],
    [
      '<polygon points="420.5,60 436,34.5 451.5,60" fill="var(--av-village-wood, #7c5638)"/><rect x="428" y="50.5" width="5.4" height="9.5" rx="0.6" fill="var(--av-village-cloak, #2d3a4b)"/>',
      '<polygon points="415.2,60 436,27.5 456.8,60 452,60 436,34 420,60" fill="var(--av-village-snow, #e2e8f0)"/>',
      '<g class="av-village__glow"><rect x="436.8" y="47" width="5.8" height="5.8" rx="0.6" fill="var(--av-village-glow, #fbbf24)"/><line x1="439.7" y1="47" x2="439.7" y2="52.8" stroke="var(--av-village-wood, #7c5638)" stroke-width="0.7"/><line x1="436.8" y1="49.9" x2="442.6" y2="49.9" stroke="var(--av-village-wood, #7c5638)" stroke-width="0.7"/></g>',
    ],
    [
      '<rect x="444" y="31.5" width="5.2" height="9.5" fill="var(--av-village-stone, #64748b)"/>',
      '<rect x="443.2" y="29.8" width="6.8" height="2" rx="0.6" fill="var(--av-village-stone, #64748b)"/><rect x="443.6" y="28.9" width="6" height="1.1" rx="0.5" fill="var(--av-village-snow, #e2e8f0)"/>',
      '<g class="av-village__smoke"><circle cx="446.6" cy="25.5" r="1.6" fill="var(--av-village-snow-shade, #cbd5e1)" opacity="0.75"/><circle cx="448.2" cy="21.5" r="2.1" fill="var(--av-village-snow-shade, #cbd5e1)" opacity="0.55"/><circle cx="446.8" cy="16.8" r="2.5" fill="var(--av-village-snow-shade, #cbd5e1)" opacity="0.38"/></g>',
    ],
    [
      '<rect x="155.8" y="54.5" width="4.4" height="7.5" fill="var(--av-village-wood, #7c5638)"/>',
      '<polygon points="158,13 148.5,26.5 167.5,26.5" fill="var(--av-village-pine, #2f5d50)"/><polygon points="158,21 145.5,36 170.5,36" fill="var(--av-village-pine, #2f5d50)"/><polygon points="158,29.5 142.5,46 173.5,46" fill="var(--av-village-pine, #2f5d50)"/><polygon points="158,39 140,56.5 176,56.5" fill="var(--av-village-pine, #2f5d50)"/><polygon points="158,13 154,19 162,19" fill="var(--av-village-snow, #e2e8f0)"/>',
      '<g class="av-village__glow"><circle cx="155" cy="24" r="1.1" fill="var(--av-village-glow, #fbbf24)"/><circle cx="161.5" cy="32.5" r="1.1" fill="var(--av-village-glow, #fbbf24)"/><circle cx="152.5" cy="40.5" r="1.1" fill="var(--av-village-glow, #fbbf24)"/><circle cx="164" cy="43.5" r="1.1" fill="var(--av-village-glow, #fbbf24)"/><circle cx="149" cy="51.5" r="1.1" fill="var(--av-village-glow, #fbbf24)"/><circle cx="166.5" cy="52.5" r="1.1" fill="var(--av-village-glow, #fbbf24)"/></g>',
    ],
    [
      '<path d="M152 27.5Q158 31 164 27.5M147.5 38Q158 42.5 168.5 38M144.5 48.5Q158 53.5 171.5 48.5" fill="none" stroke="var(--av-village-scarf, #c2413b)" stroke-width="1" stroke-linecap="round"/>',
      '<polygon points="158,4.2 159.3,7.8 163,9.2 159.3,10.6 158,14.2 156.7,10.6 153,9.2 156.7,7.8" fill="var(--av-village-glow, #fbbf24)"/>',
      '<g class="av-village__glow"><circle cx="158" cy="9.2" r="6.2" fill="var(--av-village-glow, #fbbf24)" opacity="0.3"/><circle cx="96" cy="11" r="1" fill="var(--av-village-glow, #fbbf24)"/><circle cx="224" cy="9" r="1.1" fill="var(--av-village-glow, #fbbf24)"/><circle cx="340" cy="12" r="1" fill="var(--av-village-glow, #fbbf24)"/></g>',
    ],
  ];

  const VILLAGE_MOUNTS = {
    prompt: {
      surface: "card",
      html: '<div class="av-field"><label class="av-label" for="village-prompt">Winter prompt</label><input id="village-prompt" class="av-input" type="text" placeholder="Describe a Nordic scene, @ to mention, / for actions" /></div>',
    },
    button: {
      surface: "bare",
      html: '<button type="button" class="av-btn av-btn--primary av-btn--md sr-w-full">Seasonal release</button>',
    },
    tile: {
      surface: "bare",
      html: '<div role="img" aria-label="Solstice collection banner" class="sr-demo-banner sr-demo-banner--solstice">Solstice collection</div>',
    },
    header: {
      surface: "bare",
      html: '<p class="sr-demo-heading">Winter chronicle</p>',
    },
  };

  function createVillageInstance(mountEl, spec) {
    const rootEl = document.createElement("div");
    const stageEl = document.createElement("div");
    stageEl.className = "av-village__stage";
    stageEl.setAttribute("aria-hidden", "true");

    const groundSvg = svgEl("svg", {
      class: "av-village__ground",
      viewBox: "0 0 200 10",
      preserveAspectRatio: "none",
      focusable: "false",
    });
    groundSvg.appendChild(svgEl("path", { d: VILLAGE_CAP_PATH }));

    const sceneSvg = svgEl("svg", {
      class: "av-village__scene",
      viewBox: "0 0 480 68",
      preserveAspectRatio: "xMidYMax meet",
      focusable: "false",
    });
    sceneSvg.appendChild(
      svgEl("path", {
        class: "av-village__horizon",
        d: "M0 68V62.5Q40 60.5 80 62Q130 63.5 180 61.5Q240 60 300 62Q360 63.5 420 61.5Q455 60.5 480 62V68Z",
        fill: "var(--av-village-snow, #e2e8f0)",
      })
    );

    const dayGroups = [];
    for (let day = 1; day <= 25; day++) {
      const [base, body, detail] = VILLAGE_DAY_PARTS[day - 1];
      const g = svgEl("g", { class: "av-village__day av-village__day--future", "data-day": day });
      g.innerHTML =
        `<g class="av-village__part-base">${base}</g>` +
        `<g class="av-village__part-body">${body}</g>` +
        `<g class="av-village__part-detail">${detail}</g>`;
      sceneSvg.appendChild(g);
      dayGroups.push(g);
    }

    const foxGroup = svgEl("g", { class: "av-village__fox" });
    foxGroup.innerHTML = VILLAGE_FOX_MARKUP;

    const keeperGroup = svgEl("g", { class: "av-village__keeper" });
    const keeperShuttle = svgEl("g", { class: "av-village__keeper-shuttle" });
    const keeperBody = svgEl("g", { class: "av-village__keeper-body" });
    keeperBody.innerHTML = VILLAGE_KEEPER_BODY_MARKUP;
    const keeperProp = svgEl("g", { class: "av-village__keeper-prop" });
    keeperBody.appendChild(keeperProp);
    keeperShuttle.appendChild(keeperBody);
    keeperGroup.appendChild(keeperShuttle);

    const viewportEl = document.createElement("div");
    viewportEl.className = "av-village__viewport";
    viewportEl.appendChild(sceneSvg);

    stageEl.append(groundSvg, viewportEl);

    const surfaceEl = document.createElement("div");
    surfaceEl.className = "av-village__surface";
    const contentEl = document.createElement("div");
    contentEl.className = "av-village__content";
    contentEl.innerHTML = spec.html;
    surfaceEl.appendChild(contentEl);

    rootEl.append(stageEl, surfaceEl);
    mountEl.innerHTML = "";
    mountEl.appendChild(rootEl);

    return {
      mountEl,
      surface: spec.surface,
      rootEl,
      sceneSvg,
      dayGroups,
      foxGroup,
      keeperGroup,
      keeperProp,
      foxAttached: false,
      foxArriving: false,
      keeperAttached: false,
      lastPropKey: null,
    };
  }

  function restartVillageBuildAnimations(root) {
    if (!root) return;
    const targets = root.querySelectorAll(
      ".av-village__day--active > *, .av-village__fox--arriving, .av-village__keeper-shuttle, .av-village__keeper-body"
    );
    targets.forEach((el) => {
      el.style.animation = "none";
    });
    if (targets.length > 0) {
      void root.getBoundingClientRect();
    }
    targets.forEach((el) => {
      el.style.animation = "";
    });
  }

  function updateVillageInstance(inst, state, workDuration, still, delayCsOverride) {
    const nextClass = villageRootClass(inst.surface, state, still);
    if (inst.rootEl.className !== nextClass) {
      inst.rootEl.className = nextClass;
    }

    const isSupplyRight =
      state.season.kind === "building" && !state.isDayComplete && state.supplyX > state.actorX;
    if (isSupplyRight) {
      if (inst.rootEl.getAttribute("data-supply-dir") !== "right") {
        inst.rootEl.setAttribute("data-supply-dir", "right");
      }
    } else if (inst.rootEl.hasAttribute("data-supply-dir")) {
      inst.rootEl.removeAttribute("data-supply-dir");
    }

    const vars = villageRootStyleVars(state, workDuration, delayCsOverride);
    for (const [prop, val] of Object.entries(vars)) {
      if (inst.rootEl.style.getPropertyValue(prop) !== val) {
        inst.rootEl.style.setProperty(prop, val);
      }
    }

    for (let i = 0; i < 25; i++) {
      const cls = `av-village__day av-village__day--${villageDayStatus(i + 1, state)}`;
      if (inst.dayGroups[i].getAttribute("class") !== cls) {
        inst.dayGroups[i].setAttribute("class", cls);
      }
    }

    const foxVisible = villageShowsFox(state);
    const foxArriving = state.activeDay === 10 && !state.isDayComplete;
    if (foxVisible) {
      const foxCls = foxArriving ? "av-village__fox av-village__fox--arriving" : "av-village__fox";
      if (!inst.foxAttached) {
        inst.foxGroup.setAttribute("class", foxCls);
        if (inst.keeperAttached) {
          inst.sceneSvg.insertBefore(inst.foxGroup, inst.keeperGroup);
        } else {
          inst.sceneSvg.appendChild(inst.foxGroup);
        }
        inst.foxAttached = true;
        inst.foxArriving = foxArriving;
      } else if (inst.foxArriving !== foxArriving) {
        inst.foxGroup.setAttribute("class", foxCls);
        inst.foxArriving = foxArriving;
      }
    } else if (inst.foxAttached) {
      inst.foxGroup.remove();
      inst.foxAttached = false;
      inst.foxArriving = false;
    }

    const keeperVisible = state.season.kind !== "pre";
    if (keeperVisible) {
      const propKey = `${state.action}:${state.activeDay !== null && state.activeDay < 9 ? "early" : "late"}`;
      if (inst.lastPropKey !== propKey) {
        inst.keeperProp.innerHTML = villageKeeperPropMarkup(state.action, state.activeDay);
        inst.lastPropKey = propKey;
      }
      if (!inst.keeperAttached) {
        inst.sceneSvg.appendChild(inst.keeperGroup);
        inst.keeperAttached = true;
      }
    } else if (inst.keeperAttached) {
      inst.keeperGroup.remove();
      inst.keeperAttached = false;
    }
  }

  const villageMountEls = document.querySelectorAll("[data-village-mount]");
  if (villageMountEls.length) {
    const modeLiveBtn = document.getElementById("village-mode-live");
    const modeTmBtn = document.getElementById("village-mode-tm");
    const speed1200Btn = document.getElementById("village-speed-1200");
    const speed20Btn = document.getElementById("village-speed-20");
    const dateSlider = document.getElementById("village-date-slider");
    const dateReadout = document.getElementById("village-date-readout");
    const progressSlider = document.getElementById("village-progress-slider");
    const progressReadout = document.getElementById("village-progress-readout");
    const replayBtn = document.getElementById("village-replay-btn");
    const pauseBtn = document.getElementById("village-pause-btn");
    const resetBtn = document.getElementById("village-reset-btn");
    const frostToggleBtn = document.getElementById("village-frost-toggle");
    const statusReadout = document.getElementById("village-status-readout");

    const villageInstances = [];
    let promptInst = null;
    villageMountEls.forEach((el) => {
      const spec = VILLAGE_MOUNTS[el.dataset.villageMount];
      if (!spec) return;
      const inst = createVillageInstance(el, spec);
      villageInstances.push(inst);
      if (el.dataset.villageMount === "prompt") {
        promptInst = inst;
      }
    });

    function defaultStopForDate(iso) {
      const idx = VILLAGE_STOPS.findIndex((s) => s.iso === iso);
      if (idx >= 0) return idx;
      const parsed = parseIsoDate(iso);
      if (parsed && (parsed.month === 1 || parsed.month === 2 || (parsed.month === 12 && parsed.day >= 26))) {
        return VILLAGE_STOPS.length - 1;
      }
      return 0;
    }

    const initialToday = localTodayIso();
    const initialLiveElapsed = readStoredVillageElapsed(
      VILLAGE_STORAGE_KEY,
      initialToday,
      VILLAGE_DEFAULT_DURATION
    );
    const vm = {
      mode: "live", // "live" | "timemachine"
      todayIso: initialToday,
      workDuration: VILLAGE_DEFAULT_DURATION,
      liveElapsed: initialLiveElapsed,
      animAnchorElapsed: initialLiveElapsed,
      tmStopIndex: defaultStopForDate(initialToday),
      tmElapsed: Math.floor(VILLAGE_DEFAULT_DURATION * 0.5),
      tmProgress: null,
      still: false,
      inView: true,
      pairWithFrost: false,
      reducedMotion: reducedMotionQuery.matches,
      isVisible: document.visibilityState === "visible",
      frostWrapEl: null,
    };

    const villageSectionEl = document.getElementById("village-block");
    if (villageSectionEl && typeof IntersectionObserver === "function") {
      vm.inView = false;
      const villageObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          if (!entry) return;
          vm.inView = entry.isIntersecting;
          renderSnowVillage();
          syncVillageTicker();
        },
        { threshold: 0.01 }
      );
      villageObserver.observe(villageSectionEl);
    }

    function syncVillageFrostWrapper() {
      if (!promptInst) return;
      const mount = promptInst.mountEl;
      if (vm.pairWithFrost) {
        if (!vm.frostWrapEl) {
          const temp = document.createElement("div");
          temp.innerHTML = frostMarkup(
            {
              weather: "snow",
              surface: "bare",
              decor: ["aurora"],
              auroraColor: "green",
              still: vm.still || !vm.inView,
              seed: 26,
            },
            ""
          );
          vm.frostWrapEl = temp.firstElementChild;
        }
        vm.frostWrapEl.classList.toggle("av-frost--still", vm.still || !vm.inView);
        const contentSlot = vm.frostWrapEl.querySelector(".av-frost__content");
        if (contentSlot && promptInst.rootEl.parentElement !== contentSlot) {
          contentSlot.appendChild(promptInst.rootEl);
        }
        if (vm.frostWrapEl.parentElement !== mount) {
          mount.innerHTML = "";
          mount.appendChild(vm.frostWrapEl);
        }
      } else {
        if (promptInst.rootEl.parentElement !== mount) {
          mount.innerHTML = "";
          mount.appendChild(promptInst.rootEl);
        }
        vm.frostWrapEl = null;
      }
    }

    function currentVillageParams() {
      if (vm.mode === "live") {
        return {
          dateIso: vm.todayIso,
          shortDate: formatShortIsoDate(vm.todayIso),
          elapsed: vm.liveElapsed,
          progress: undefined,
        };
      }
      const stop = VILLAGE_STOPS[vm.tmStopIndex] || VILLAGE_STOPS[0];
      return {
        dateIso: stop.iso,
        shortDate: stop.short,
        elapsed: vm.tmElapsed,
        progress: vm.tmProgress === null ? undefined : vm.tmProgress,
      };
    }

    function flushVillageStorage() {
      if (vm.mode !== "live" || vm.workDuration <= 0) return;
      const liveState = villageSeasonState(vm.todayIso, vm.workDuration, vm.liveElapsed, undefined);
      if (liveState.season.kind === "building") {
        writeStoredVillageElapsed(VILLAGE_STORAGE_KEY, vm.todayIso, vm.liveElapsed);
      }
    }

    function renderSnowVillage(restartAnimations = false) {
      const { dateIso, shortDate, elapsed, progress } = currentVillageParams();
      const state = villageSeasonState(dateIso, vm.workDuration, elapsed, progress);
      const anchorDelayCs = state.isPinned
        ? undefined
        : Math.min(villageToU32(vm.animAnchorElapsed), villageToU32(vm.workDuration)) * 100;

      const effectiveStill = vm.still || !vm.inView;
      villageInstances.forEach((inst) => {
        updateVillageInstance(inst, state, vm.workDuration, effectiveStill, anchorDelayCs);
        if (restartAnimations) {
          restartVillageBuildAnimations(inst.rootEl);
        }
      });
      if (vm.frostWrapEl) {
        vm.frostWrapEl.classList.toggle("av-frost--still", effectiveStill);
      }

      if (modeLiveBtn && modeTmBtn) {
        modeLiveBtn.setAttribute("aria-pressed", String(vm.mode === "live"));
        modeTmBtn.setAttribute("aria-pressed", String(vm.mode === "timemachine"));
      }
      if (speed1200Btn && speed20Btn) {
        speed1200Btn.setAttribute("aria-pressed", String(vm.workDuration === 1200));
        speed20Btn.setAttribute("aria-pressed", String(vm.workDuration === 20));
      }
      const dateValueText = `${shortDate} · ${state.label}`;
      if (dateSlider) {
        dateSlider.value = String(vm.mode === "live" ? defaultStopForDate(vm.todayIso) : vm.tmStopIndex);
        dateSlider.setAttribute("aria-valuetext", dateValueText);
      }
      if (dateReadout) {
        dateReadout.textContent = dateValueText;
      }
      const progressValueText = `${state.progressPct}%`;
      if (progressSlider) {
        progressSlider.value = String(state.progressPct);
        progressSlider.setAttribute("aria-valuetext", progressValueText);
      }
      if (progressReadout) {
        progressReadout.textContent = progressValueText;
      }
      if (pauseBtn) {
        pauseBtn.setAttribute("aria-pressed", String(vm.still));
        pauseBtn.textContent = vm.still ? "Resume" : "Pause";
      }
      if (frostToggleBtn) {
        frostToggleBtn.setAttribute("aria-pressed", String(vm.pairWithFrost));
        frostToggleBtn.classList.toggle("av-btn--outline", !vm.pairWithFrost);
        frostToggleBtn.classList.toggle("av-btn--primary", vm.pairWithFrost);
      }
      if (statusReadout) {
        const modeLabel = vm.mode === "live" ? "Live Today" : "Time Machine";
        const speedLabel = vm.workDuration === 20 ? "20 sec preview" : "20 min";
        const pausedTag = vm.still ? " · Paused" : "";
        statusReadout.textContent = `${modeLabel} · ${state.progressPct}% · ${speedLabel}${pausedTag}`;
      }
    }

    let villageTickTimer = null;
    function syncVillageTicker() {
      if (villageTickTimer !== null) {
        clearInterval(villageTickTimer);
        villageTickTimer = null;
      }
      const { dateIso, elapsed, progress } = currentVillageParams();
      const state = villageSeasonState(dateIso, vm.workDuration, elapsed, progress);
      const canTick =
        state.season.kind === "building" &&
        !state.isPinned &&
        !vm.still &&
        vm.inView &&
        !vm.reducedMotion &&
        vm.isVisible &&
        !state.isDayComplete;

      if (!canTick) return;
      villageTickTimer = setInterval(() => {
        if (document.visibilityState !== "visible") return;
        if (vm.mode === "live") {
          if (vm.liveElapsed >= vm.workDuration) {
            syncVillageTicker();
            return;
          }
          vm.liveElapsed = Math.min(vm.workDuration, vm.liveElapsed + 1);
          if (vm.liveElapsed % 5 === 0 || vm.liveElapsed === vm.workDuration) {
            flushVillageStorage();
          }
        } else {
          if (vm.tmElapsed >= vm.workDuration) {
            syncVillageTicker();
            return;
          }
          vm.tmElapsed = Math.min(vm.workDuration, vm.tmElapsed + 1);
        }
        renderSnowVillage();
        if ((vm.mode === "live" ? vm.liveElapsed : vm.tmElapsed) >= vm.workDuration) {
          syncVillageTicker();
        }
      }, 1000);
    }

    if (modeLiveBtn) {
      modeLiveBtn.addEventListener("click", () => {
        const modeChanged = vm.mode !== "live";
        vm.mode = "live";
        const nowIso = localTodayIso();
        const dateChanged = nowIso !== vm.todayIso;
        if (dateChanged) {
          vm.todayIso = nowIso;
          vm.liveElapsed = readStoredVillageElapsed(VILLAGE_STORAGE_KEY, nowIso, vm.workDuration);
        }
        const shouldReanchor = modeChanged || dateChanged;
        if (shouldReanchor) {
          vm.animAnchorElapsed = vm.liveElapsed;
        }
        renderSnowVillage(shouldReanchor);
        syncVillageTicker();
      });
    }

    if (modeTmBtn) {
      modeTmBtn.addEventListener("click", () => {
        let modeChanged = false;
        if (vm.mode !== "timemachine") {
          flushVillageStorage();
          vm.mode = "timemachine";
          vm.animAnchorElapsed = vm.tmElapsed;
          modeChanged = true;
        }
        renderSnowVillage(modeChanged);
        syncVillageTicker();
      });
    }

    function setVillageSpeed(nextDur) {
      if (vm.workDuration === nextDur) return;
      const oldDur = vm.workDuration;
      vm.workDuration = nextDur;
      if (vm.mode === "live") {
        vm.liveElapsed = Math.min(nextDur, Math.round((vm.liveElapsed * nextDur) / oldDur));
        vm.animAnchorElapsed = vm.liveElapsed;
      } else {
        vm.tmElapsed = Math.min(nextDur, Math.round((vm.tmElapsed * nextDur) / oldDur));
        vm.animAnchorElapsed = vm.tmElapsed;
      }
      renderSnowVillage(true);
      syncVillageTicker();
    }

    if (speed1200Btn) speed1200Btn.addEventListener("click", () => setVillageSpeed(1200));
    if (speed20Btn) speed20Btn.addEventListener("click", () => setVillageSpeed(20));

    if (dateSlider) {
      dateSlider.addEventListener("input", () => {
        if (vm.mode !== "timemachine") {
          flushVillageStorage();
          vm.mode = "timemachine";
        }
        vm.tmStopIndex = Math.max(0, Math.min(VILLAGE_STOPS.length - 1, Number(dateSlider.value) || 0));
        if (vm.tmProgress === null) {
          vm.tmElapsed = Math.floor(vm.workDuration * 0.5);
        }
        vm.animAnchorElapsed = vm.tmElapsed;
        renderSnowVillage(true);
        syncVillageTicker();
      });
    }

    if (progressSlider) {
      progressSlider.addEventListener("input", () => {
        if (vm.mode !== "timemachine") {
          flushVillageStorage();
          vm.mode = "timemachine";
        }
        const pct = Math.max(0, Math.min(100, Number(progressSlider.value) || 0));
        vm.tmProgress = pct / 100;
        vm.tmElapsed = Math.floor((pct * vm.workDuration) / 100);
        vm.animAnchorElapsed = vm.tmElapsed;
        renderSnowVillage(true);
        syncVillageTicker();
      });
    }

    if (replayBtn) {
      replayBtn.addEventListener("click", () => {
        vm.still = false;
        if (vm.mode === "live") {
          vm.liveElapsed = 0;
          vm.animAnchorElapsed = 0;
          flushVillageStorage();
        } else {
          vm.tmProgress = null;
          vm.tmElapsed = 0;
          vm.animAnchorElapsed = 0;
        }
        renderSnowVillage(true);
        syncVillageTicker();
      });
    }

    if (pauseBtn) {
      pauseBtn.addEventListener("click", () => {
        vm.still = !vm.still;
        if (vm.still) flushVillageStorage();
        renderSnowVillage();
        syncVillageTicker();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        vm.liveElapsed = 0;
        if (vm.workDuration > 0) {
          writeStoredVillageElapsed(VILLAGE_STORAGE_KEY, vm.todayIso, 0);
        }
        if (vm.mode === "timemachine") {
          vm.tmProgress = null;
          vm.tmElapsed = 0;
        }
        vm.animAnchorElapsed = 0;
        renderSnowVillage(true);
        syncVillageTicker();
        showToast("info", "Village Reset", "Today's saved build progress was reset to 0%.");
      });
    }

    if (frostToggleBtn) {
      frostToggleBtn.addEventListener("click", () => {
        vm.pairWithFrost = !vm.pairWithFrost;
        syncVillageFrostWrapper();
        renderSnowVillage();
      });
    }

    document.addEventListener("visibilitychange", () => {
      vm.isVisible = document.visibilityState === "visible";
      if (!vm.isVisible) {
        flushVillageStorage();
      } else {
        const nowIso = localTodayIso();
        if (nowIso !== vm.todayIso) {
          vm.todayIso = nowIso;
          vm.liveElapsed = readStoredVillageElapsed(VILLAGE_STORAGE_KEY, nowIso, vm.workDuration);
        }
        const { dateIso, elapsed, progress } = currentVillageParams();
        const visState = villageSeasonState(dateIso, vm.workDuration, elapsed, progress);
        const isActivelyBuilding = visState.season.kind === "building" && !visState.isDayComplete;
        if (isActivelyBuilding) {
          vm.animAnchorElapsed = elapsed;
        }
        renderSnowVillage(isActivelyBuilding);
      }
      syncVillageTicker();
    });

    window.addEventListener("pagehide", flushVillageStorage);

    if (typeof reducedMotionQuery.addEventListener === "function") {
      reducedMotionQuery.addEventListener("change", (event) => {
        vm.reducedMotion = event.matches;
        if (vm.reducedMotion) flushVillageStorage();
        renderSnowVillage();
        syncVillageTicker();
      });
    }

    syncVillageFrostWrapper();
    renderSnowVillage();
    syncVillageTicker();
  }
})();
