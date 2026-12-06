(() => {
  "use strict";

  const root = document.documentElement;
  const themeButtons = document.querySelectorAll("[data-theme-pick]");
  const modeToggle = document.getElementById("mode-toggle");
  const modeLabel = document.getElementById("mode-toggle-label");
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ------------------------------------------------------------------
  // 1. Theme & Light/Dark Mode Switcher
  // ------------------------------------------------------------------
  function setTheme(theme) {
    root.setAttribute("data-theme", theme);
    themeButtons.forEach((btn) => {
      btn.setAttribute("aria-pressed", String(btn.dataset.themePick === theme));
    });
    renderExportSnippet();
    renderBridgeSnippet();
    renderAllShadersStaticIfPaused();
  }

  function setMode(mode) {
    root.setAttribute("data-mode", mode);
    const isDark = mode === "dark";
    modeToggle.setAttribute("aria-pressed", String(isDark));
    modeLabel.textContent = isDark ? "Light Mode" : "Dark Mode";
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
        'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'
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
        info: ["Registry Ready", "25 v0.5.0 modular assets indexed in core/registry.json."],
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
    body.textContent = `Matched "${prompt}" against core/registry.json: run \`cargo run -p anvil-cli -- list\` to inspect all 25 v0.5.0 modular assets.`;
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

  function drawShaderFrame(id, canvas, state, timeSec) {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 320));
    const h = Math.max(135, Math.round(rect.height || 180));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bg = hexToRgbTuple(readCssVar("--av-bg") || "#ffffff");
    const primary = hexToRgbTuple(readCssVar("--av-primary") || "#18181b");
    const accent = hexToRgbTuple(readCssVar("--av-accent") || "#27272a");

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

  document.querySelectorAll(".av-shader-canvas").forEach((canvas) => {
    const id = canvas.dataset.shader;
    const state = {
      paused: reducedMotionQuery.matches,
      mouseX: 0.5,
      mouseY: 0.5,
      time: 0.6,
      raf: null,
      lastTs: null,
      canvas,
    };
    shaderStates.set(id, state);

    const toggleBtn = document.querySelector(`[data-shader-toggle="${id}"]`);
    if (toggleBtn) {
      const shaderName = toggleBtn.dataset.shaderName || id;
      const syncBtn = () => {
        const action = state.paused ? "Play" : "Pause";
        toggleBtn.textContent = action;
        toggleBtn.setAttribute("aria-label", `${action} ${shaderName}`);
      };
      syncBtn();
      toggleBtn.addEventListener("click", () => {
        state.paused = !state.paused;
        state.lastTs = null;
        syncBtn();
        if (!state.paused) startShaderLoop(id, state);
      });
    }

    canvas.addEventListener("pointermove", (e) => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        state.mouseX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        state.mouseY = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
        if (state.paused) drawShaderFrame(id, canvas, state, state.time);
      }
    });

    drawShaderFrame(id, canvas, state, state.time);
    if (!state.paused) startShaderLoop(id, state);
  });

  function startShaderLoop(id, state) {
    if (state.raf !== null) return;
    const step = (ts) => {
      if (state.paused) {
        state.raf = null;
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
    const borderStrong = readCssVar("--av-border-strong");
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
    "input.border": "${borderStrong}",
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
assert_eq!(t.primary, "${primary}");
assert_eq!(t.radius_md, "${radiusMd}");`,
      css: `[data-theme="${theme}"][data-mode="${mode}"] {
  --av-bg: ${bg};
  --av-surface: ${surface};
  --av-text: ${text};
  --av-primary: ${primary};
  --av-primary-text: ${primaryText};
  --av-radius-md: ${radiusMd};
}`,
      ts: `import { getTokens } from "./dist/tokens/tokens";

const t = getTokens("${theme}", "${mode}");
// t.bg === "${bg}", t.primary === "${primary}", t.radiusMd === "${radiusMd}"`,
      py: `from dist.tokens.tokens import get_tokens

t = get_tokens("${theme}", "${mode}")
assert t.bg == "${bg}"
assert t.primary == "${primary}"`,
      go: `t, ok := tokens.GetTokens("${theme}", "${mode}")
// t.Bg == "${bg}", t.Primary == "${primary}", t.RadiusMd == "${radiusMd}"`,
      swift: `let tokens = AnvilThemeTokens.all["${theme}:${mode}"]!
// tokens.bg == "${bg}", tokens.primary == "${primary}"`,
      kotlin: `val tokens = AnvilThemes.all["${theme}:${mode}"]!!
// tokens.bg == "${bg}", tokens.primary == "${primary}"`,
      cs: `var tokens = AnvilThemes.All["${theme}:${mode}"];
// tokens.Bg == "${bg}", tokens.Primary == "${primary}"`,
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
    stepperFill.style.width = `${pct}%`;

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
      html: '<button type="button" class="av-btn av-btn--primary av-btn--md" style="width: 100%;">Holiday sale</button>',
    },
    tile: {
      seed: 9,
      surface: "bare",
      html: '<div role="img" aria-label="Winter collection banner" style="display: grid; place-items: center; height: 8rem; border-radius: var(--av-radius-lg); background: linear-gradient(135deg, #1e3a5f, #3d6a8f 55%, #a7c7e7); color: #fff; font-weight: 600; font-size: 1.1rem;">Winter collection</div>',
    },
    header: {
      seed: 13,
      surface: "bare",
      html: '<p style="margin: 0; padding: 0.5rem 0.25rem; font-size: 1.5rem; font-weight: 700; letter-spacing: -0.01em;">Happy holidays</p>',
    },
  };

  const frostState = { weather: "snow", decor: [], auroraColor: "green", grow: 0, still: false };
  const frostMountEls = document.querySelectorAll("[data-frost-mount]");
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

  function renderFrostGallery() {
    const prompt = document.getElementById("frost-prompt");
    const typed = prompt ? prompt.value : "";
    const hadFocus = prompt !== null && document.activeElement === prompt;
    const elapsed = Math.floor(growElapsed());
    frostMountEls.forEach((el) => {
      const mount = FROST_MOUNTS[el.dataset.frostMount];
      if (!mount) return;
      el.innerHTML = frostMarkup({ ...frostState, ...mount, elapsed }, mount.html);
    });
    const next = document.getElementById("frost-prompt");
    if (next) {
      next.value = typed;
      if (hadFocus) next.focus();
    }
  }

  if (frostMountEls.length) {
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
        setGrowRunning(!frostState.still);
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
        setGrowRunning(!frostState.still);
        document.querySelectorAll("[data-frost-mount] > .av-frost").forEach((root) => {
          root.classList.toggle("av-frost--still", frostState.still);
        });
        frostPauseBtn.setAttribute("aria-pressed", String(frostState.still));
        frostPauseBtn.textContent = frostState.still ? "Resume effects" : "Pause effects";
      });
    }
  }
})();
