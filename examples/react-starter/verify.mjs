import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire, stripTypeScriptTypes } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";
import vm from "node:vm";

const starterDir = import.meta.dirname;
const repoRoot = path.resolve(starterDir, "..", "..");
const anvilDir = path.join(starterDir, "src", "anvil");

// 1. Byte-for-byte parity between src/anvil/* and repo source files, with zero legacy monoliths.
const legacyMonoliths = ["primitives.tsx", "charts.tsx", "blocks.tsx"];
for (const legacy of legacyMonoliths) {
  const legacyPath = path.join(anvilDir, legacy);
  assert.ok(
    !fs.existsSync(legacyPath),
    `Legacy monolith file must not exist in src/anvil/: ${legacy}`
  );
}

const parityTargets = [
  ["anvil.css", path.join(repoRoot, "core", "styles", "anvil.css")],
  ["tokens.css", path.join(repoRoot, "dist", "tokens", "tokens.css")],
  ["tokens.ts", path.join(repoRoot, "dist", "tokens", "tokens.ts")],
  ["badge.tsx", path.join(repoRoot, "adapters", "react", "components", "badge.tsx")],
  ["button.tsx", path.join(repoRoot, "adapters", "react", "components", "button.tsx")],
  ["card.tsx", path.join(repoRoot, "adapters", "react", "components", "card.tsx")],
  ["chart-suite.tsx", path.join(repoRoot, "adapters", "react", "components", "chart-suite.tsx")],
  ["collapsible-sidebar.tsx", path.join(repoRoot, "adapters", "react", "components", "collapsible-sidebar.tsx")],
  ["data-table.tsx", path.join(repoRoot, "adapters", "react", "components", "data-table.tsx")],
  ["date-picker.tsx", path.join(repoRoot, "adapters", "react", "components", "date-picker.tsx")],
  ["file-dropzone.tsx", path.join(repoRoot, "adapters", "react", "components", "file-dropzone.tsx")],
  ["frost-surface.tsx", path.join(repoRoot, "adapters", "react", "components", "frost-surface.tsx")],
  ["input.tsx", path.join(repoRoot, "adapters", "react", "components", "input.tsx")],
  ["multi-step-form.tsx", path.join(repoRoot, "adapters", "react", "components", "multi-step-form.tsx")],
  ["select.tsx", path.join(repoRoot, "adapters", "react", "components", "select.tsx")],
  ["snow-village.tsx", path.join(repoRoot, "adapters", "react", "components", "snow-village.tsx")],
];

const expectedInstalledNames = new Set(parityTargets.map(([name]) => name));
const actualInstalledNames = fs.readdirSync(anvilDir).sort();
assert.deepEqual(
  actualInstalledNames,
  [...expectedInstalledNames].sort(),
  `Unexpected or missing files in src/anvil/: got [${actualInstalledNames.join(", ")}]`
);

for (const [installedName, sourcePath] of parityTargets) {
  const installedPath = path.join(anvilDir, installedName);
  assert.ok(fs.existsSync(installedPath), `Missing CLI-installed file: ${installedPath}`);
  assert.ok(fs.existsSync(sourcePath), `Missing repo source file: ${sourcePath}`);

  const installedBuf = fs.readFileSync(installedPath);
  const sourceBuf = fs.readFileSync(sourcePath);
  assert.ok(installedBuf.length > 0, `Installed file is empty: ${installedName}`);
  assert.ok(
    installedBuf.equals(sourceBuf),
    `Byte-for-byte drift detected in src/anvil/${installedName} vs ${path.relative(repoRoot, sourcePath)}`
  );
}

// 2. Strict CSS class parity:
//    - Every .av-* class used in adapters/react/components/*.tsx AND adapters/dioxus/components/*.rs
//      must exist in core/styles/anvil.css.
//    - Zero .sr-* classes in core/styles/anvil.css or adapters/.
const coreAnvilCssPath = path.join(repoRoot, "core", "styles", "anvil.css");
const coreAnvilCss = fs.readFileSync(coreAnvilCssPath, "utf8");
const definedAvClasses = new Set(
  [...coreAnvilCss.matchAll(/\.(av-[a-z0-9_-]+)/g)].map((m) => m[1])
);

const cssSrClasses = [...coreAnvilCss.matchAll(/(?<![a-z0-9-])sr-[a-z0-9_-]+/g)].map(
  (m) => m[0]
);
assert.equal(
  cssSrClasses.length,
  0,
  `core/styles/anvil.css must not contain .sr-* classes, found: ${[...new Set(cssSrClasses)].join(", ")}`
);

function walkFiles(dir, exts) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

const adapterCodeFiles = [
  ...walkFiles(path.join(repoRoot, "adapters", "react"), [".ts", ".tsx"]),
  ...walkFiles(path.join(repoRoot, "adapters", "dioxus"), [".rs"]),
];

for (const filePath of adapterCodeFiles) {
  const rel = path.relative(repoRoot, filePath);
  const src = fs.readFileSync(filePath, "utf8");
  const srHits = [...src.matchAll(/(?<![a-z0-9-])sr-[a-z0-9_-]+/g)].map((m) => m[0]);
  assert.equal(
    srHits.length,
    0,
    `${rel} must not contain .sr-* classes, found: ${[...new Set(srHits)].join(", ")}`
  );
}

const componentFilesForCssParity = [
  ...walkFiles(path.join(repoRoot, "adapters", "react", "components"), [".tsx"]),
  ...walkFiles(path.join(repoRoot, "adapters", "dioxus", "components"), [".rs"]),
];

const missingCssViolations = [];
for (const filePath of componentFilesForCssParity) {
  const rel = path.relative(repoRoot, filePath);
  const src = fs.readFileSync(filePath, "utf8");
  const usedAvClasses = [...src.matchAll(/(?<![a-z0-9-])av-[a-z0-9_-]+/g)]
    .map((m) => m[0])
    .filter((cls) => !cls.endsWith("-") && !cls.endsWith("--"));
  const missing = [...new Set(usedAvClasses)].filter((cls) => !definedAvClasses.has(cls));
  if (missing.length > 0) {
    missingCssViolations.push(`${rel}: ${missing.join(", ")}`);
  }
}

assert.equal(
  missingCssViolations.length,
  0,
  `Missing .av-* class definitions in core/styles/anvil.css:\n  ${missingCssViolations.join("\n  ")}`
);

// 3. Verify tokens.ts strips cleanly and imports directly in Node 24 with forge/vellum/obsidian tokens.
const tokensPath = path.join(anvilDir, "tokens.ts");
const tokensSource = fs.readFileSync(tokensPath, "utf8");
const strippedTokens = stripTypeScriptTypes(tokensSource);
assert.ok(
  strippedTokens.includes("THEMES") && strippedTokens.includes("getTokens"),
  "tokens.ts stripped JS missing expected exports"
);

const tokensModule = await import(pathToFileURL(tokensPath).href);
assert.ok(tokensModule.THEMES, "tokens.ts must export THEMES");
assert.equal(typeof tokensModule.getTokens, "function", "tokens.ts must export getTokens()");

for (const preset of ["forge", "vellum", "obsidian"]) {
  const presetObj = tokensModule.THEMES[preset];
  assert.ok(presetObj, `THEMES missing preset '${preset}'`);
  for (const mode of ["light", "dark"]) {
    const modeTokens = tokensModule.getTokens(preset, mode);
    assert.ok(modeTokens, `getTokens('${preset}', '${mode}') returned falsy`);
    assert.ok(modeTokens.primary.startsWith("#"), `${preset}.${mode}.primary must be hex`);
    assert.ok(modeTokens.bg.startsWith("#"), `${preset}.${mode}.bg must be hex`);
    assert.ok(modeTokens.text.startsWith("#"), `${preset}.${mode}.text must be hex`);
  }
}

// 4. Verify tokens.css and exported symbols in installed component files + App.tsx/main.tsx imports.
const tokensCss = fs.readFileSync(path.join(anvilDir, "tokens.css"), "utf8");
assert.ok(tokensCss.includes("--av-primary"), "tokens.css missing --av-primary");
assert.ok(tokensCss.includes('[data-theme="vellum"]'), "tokens.css missing vellum theme");
assert.ok(tokensCss.includes('[data-theme="obsidian"]'), "tokens.css missing obsidian theme");
assert.ok(tokensCss.includes('[data-mode="dark"]'), "tokens.css missing dark mode");

function collectExports(source) {
  const names = new Set();
  for (const match of source.matchAll(
    /^export\s+(?:async\s+)?(?:function|const|class|interface|type)\s+([A-Za-z_][A-Za-z0-9_]*)/gm
  )) {
    names.add(match[1]);
  }
  return names;
}

const exportMap = new Map();
for (const [installedName] of parityTargets) {
  if (installedName.endsWith(".ts") || installedName.endsWith(".tsx")) {
    const stem = installedName.replace(/\.(tsx|ts)$/, "");
    const content = fs.readFileSync(path.join(anvilDir, installedName), "utf8");
    exportMap.set(`./anvil/${stem}`, collectExports(content));
  }
}

const appPath = path.join(starterDir, "src", "App.tsx");
const mainPath = path.join(starterDir, "src", "main.tsx");
const appSource = fs.readFileSync(appPath, "utf8");
const mainSource = fs.readFileSync(mainPath, "utf8");

function resolveLocalModule(fromFile, specifier) {
  const base = path.resolve(path.dirname(fromFile), specifier);
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}.js`, `${base}.mjs`]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

for (const [filePath, source] of [
  [appPath, appSource],
  [mainPath, mainSource],
]) {
  for (const match of source.matchAll(
    /^\s*import\s+(?:([\s\S]*?)\s+from\s+)?["']([^"']+)["']/gm
  )) {
    const clause = match[1]?.trim() ?? "";
    const specifier = match[2];
    if (specifier.startsWith(".")) {
      const resolved = resolveLocalModule(filePath, specifier);
      assert.ok(resolved, `Broken relative import '${specifier}' in ${path.basename(filePath)}`);

      const namedMatch = clause.match(/\{([\s\S]*?)\}/);
      if (namedMatch && exportMap.has(specifier)) {
        const exported = exportMap.get(specifier);
        for (const rawItem of namedMatch[1].split(",")) {
          const cleaned = rawItem
            .trim()
            .replace(/^type\s+/, "")
            .split(/\s+as\s+/)[0]
            .trim();
          if (cleaned) {
            assert.ok(
              exported.has(cleaned),
              `Import '${cleaned}' from '${specifier}' in ${path.basename(filePath)} is not exported`
            );
          }
        }
      }
    } else {
      assert.ok(
        specifier === "react" || specifier === "react-dom/client",
        `Unexpected external import '${specifier}' in ${path.basename(filePath)}`
      );
    }
  }
}

assert.ok(
  /export\s+default\s+function\s+App\b/.test(appSource),
  "src/App.tsx must export default function App"
);

// 5. Cross-language deterministic golden parity checks for adapters/react/components/snow-village.tsx
const require = createRequire(import.meta.url);
const ts = require(path.join(starterDir, "node_modules", "typescript", "lib", "typescript.js"));
const villageSourcePath = path.join(repoRoot, "adapters", "react", "components", "snow-village.tsx");
const villageSource = fs.readFileSync(villageSourcePath, "utf8");
const transpiledVillage = ts.transpileModule(villageSource, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
    jsx: ts.JsxEmit.React,
    esModuleInterop: true,
  },
  reportDiagnostics: true,
});
assert.equal(
  (transpiledVillage.diagnostics ?? []).length,
  0,
  `Unexpected TS transpile diagnostics in snow-village.tsx: ${JSON.stringify(transpiledVillage.diagnostics)}`
);

const reactShim = {
  createElement: (type, props, ...children) => ({
    type,
    props: props ?? {},
    children: children.flat(Infinity).filter((c) => c !== null && c !== undefined && typeof c !== "boolean"),
  }),
  Fragment: Symbol("Fragment"),
  useState: (init) => [typeof init === "function" ? init() : init, () => {}],
  useEffect: () => {},
  useRef: (init) => ({ current: init }),
  useMemo: (fn) => fn(),
};
const villageModule = { exports: {} };
vm.runInNewContext(transpiledVillage.outputText, {
  module: villageModule,
  exports: villageModule.exports,
  require: (id) => {
    if (id === "react") return reactShim;
    throw new Error(`Unexpected external import '${id}' in snow-village.tsx`);
  },
  console,
});

const {
  SnowVillage,
  VILLAGE_MILESTONES,
  parseIsoDate,
  villageSeasonState,
  villageRootClass,
  villageRootStyle,
} = villageModule.exports;

assert.equal(VILLAGE_MILESTONES.length, 25, "VILLAGE_MILESTONES must have 25 entries");
VILLAGE_MILESTONES.forEach((m, idx) => {
  assert.equal(m.day, idx + 1, `milestone[${idx}].day mismatch`);
  assert.ok(m.actorX >= 20 && m.actorX <= 460, `day ${m.day} actorX=${m.actorX} out of [20..460]`);
  assert.ok(m.supplyX >= 20 && m.supplyX <= 460, `day ${m.day} supplyX=${m.supplyX} out of [20..460]`);
  assert.ok(typeof m.label === "string" && m.label.length > 0, `day ${m.day} empty label`);
  assert.notEqual(m.action, "none");
  assert.notEqual(m.action, "rest");
});

const norm = (val) => JSON.parse(JSON.stringify(val));

assert.deepEqual(norm(parseIsoDate("2024-02-29")), { year: 2024, month: 2, day: 29 });
assert.equal(parseIsoDate("2025-02-29"), null);
assert.equal(parseIsoDate("00/00"), null);
assert.equal(parseIsoDate("13/45"), null);
assert.equal(parseIsoDate(""), null);

// Golden Case 1: Nov 30 -> PreSeason
const s1 = villageSeasonState("2026-11-30", 1200, 0, undefined);
assert.deepEqual(norm(s1.season), { kind: "pre" });
assert.equal(s1.completedDays, 0);
assert.equal(s1.activeDay, null);
assert.equal(s1.isDayComplete, false);
assert.equal(s1.progressPct, 0);
assert.equal(s1.action, "none");
assert.equal(s1.actorX, 240);
assert.equal(villageRootClass("card", s1, false), "av-village av-village--card av-village--pre");
assert.ok(villageRootStyle(s1, 1200).includes("--av-village-focus-x:50.0%"));

// Golden Case 2: Dec 1 -> Building(1)
const s2 = villageSeasonState("2026-12-01", 1200, 0, undefined);
assert.deepEqual(norm(s2.season), { kind: "building", day: 1 });
assert.equal(s2.completedDays, 0);
assert.equal(s2.activeDay, 1);
assert.equal(s2.isDayComplete, false);
assert.equal(s2.progressPct, 0);
assert.equal(s2.action, "walk");
assert.equal(s2.actorX, 240);
assert.equal(
  villageRootClass("card", s2, false),
  "av-village av-village--card av-village--building av-village--act-walk"
);

// Golden Case 3: Dec 7 -> Building(7), 50%
const s3 = villageSeasonState("2026-12-07", 1200, 600, undefined);
assert.deepEqual(norm(s3.season), { kind: "building", day: 7 });
assert.equal(s3.completedDays, 6);
assert.equal(s3.activeDay, 7);
assert.equal(s3.isDayComplete, false);
assert.equal(s3.progressPct, 50);
assert.equal(s3.action, "build");
assert.equal(s3.actorX, 124);
const style3 = villageRootStyle(s3, 1200);
assert.ok(style3.includes("--av-village-focus-x:25.8%"), `got ${style3}`);
assert.ok(style3.includes("--av-village-delay:-600s"), `got ${style3}`);

// Golden Case 4: Dec 12 -> Building(12) complete
const s4 = villageSeasonState("2026-12-12", 1200, 1200, undefined);
assert.deepEqual(norm(s4.season), { kind: "building", day: 12 });
assert.equal(s4.completedDays, 12);
assert.equal(s4.activeDay, 12);
assert.equal(s4.isDayComplete, true);
assert.equal(s4.progressPct, 100);
assert.equal(s4.action, "rest");
assert.equal(s4.actorX, 206);
assert.equal(
  villageRootClass("card", s4, false),
  "av-village av-village--card av-village--building av-village--day-done av-village--act-rest"
);

// Golden Case 5: Dec 25 (Bare) -> Building(25)
const s5 = villageSeasonState("2026-12-25", 1200, 0, undefined);
assert.deepEqual(norm(s5.season), { kind: "building", day: 25 });
assert.equal(s5.completedDays, 24);
assert.equal(s5.activeDay, 25);
assert.equal(s5.progressPct, 0);
assert.equal(s5.action, "lantern");
assert.equal(s5.actorX, 158);
assert.equal(
  villageRootClass("bare", s5, false),
  "av-village av-village--bare av-village--building av-village--act-lantern"
);

// Golden Case 6: Dec 26 / Jan 15 / Feb 28 / Feb 29 (leap) -> WinterComplete
for (const d of ["2026-12-26", "2027-01-15", "2027-02-28", "2024-02-29"]) {
  const s6 = villageSeasonState(d, 1200, 0, undefined);
  assert.deepEqual(norm(s6.season), { kind: "complete" }, `date ${d}`);
  assert.equal(s6.completedDays, 25);
  assert.equal(s6.activeDay, null);
  assert.equal(s6.isDayComplete, true);
  assert.equal(s6.progressPct, 100);
  assert.equal(s6.action, "rest");
  assert.equal(s6.actorX, 206);
}

// Golden Case 7: Mar 1 & invalid dates -> PreSeason fallback
for (const d of ["2026-03-01", "00/00", "13/45", "2025-02-29", ""]) {
  const s7 = villageSeasonState(d, 1200, 500, 0.5);
  assert.deepEqual(norm(s7.season), { kind: "pre" }, `date ${d}`);
  assert.equal(s7.completedDays, 0);
  assert.equal(s7.activeDay, null);
  assert.equal(s7.isDayComplete, false);
  assert.equal(s7.action, "none");
}

// Progress = 0.98 at workDuration = 20 -> -19.60s, !isDayComplete
const p98 = villageSeasonState("2026-12-10", 20, 0, 0.98);
assert.equal(p98.isDayComplete, false);
assert.equal(p98.isPinned, true);
assert.equal(p98.delayCs, 1960);
assert.equal(p98.effectiveElapsed, 19);
assert.equal(p98.progressPct, 98);
assert.equal(
  villageRootStyle(p98, 20),
  "--av-village-duration:20s;--av-village-delay:-19.60s;--av-village-focus-x:39.6%;--av-village-progress:98%;--av-village-actor-x:39.6%;--av-village-supply-x:46.7%"
);
assert.equal(
  villageRootClass("card", p98, true),
  "av-village av-village--card av-village--building av-village--pinned av-village--still av-village--act-build"
);

// Non-finite progress is ignored cleanly
const nanProg = villageSeasonState("2026-12-03", 1200, 300, Number.NaN);
assert.equal(nanProg.isPinned, false);
assert.equal(nanProg.effectiveElapsed, 300);
assert.equal(nanProg.progressPct, 25);

// workDuration = 0 completes immediately; day < 9 rests at day's site (124)
const zeroDur = villageSeasonState("2026-12-05", 0, 0, undefined);
assert.equal(zeroDur.isDayComplete, true);
assert.equal(zeroDur.completedDays, 5);
assert.equal(zeroDur.progressPct, 100);
assert.equal(zeroDur.action, "rest");
assert.equal(zeroDur.actorX, 124);
assert.equal(
  villageRootStyle(zeroDur, 0),
  "--av-village-duration:0s;--av-village-delay:-0s;--av-village-focus-x:25.8%;--av-village-progress:100%;--av-village-actor-x:25.8%;--av-village-supply-x:25.8%"
);

// 6. Gate 2 regression assertions: SnowVillage viewport mask placement, keeper-body-right keyframes,
//    and React/Dioxus av-village__viewport + data-supply-dir rendering.
function extractAtRuleBlocks(css, headerRegex) {
  const blocks = [];
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
  let match;
  while ((match = headerRegex.exec(stripped)) !== null) {
    const openIdx = stripped.indexOf("{", match.index);
    if (openIdx === -1) continue;
    let depth = 1;
    let idx = openIdx + 1;
    while (idx < stripped.length && depth > 0) {
      if (stripped[idx] === "{") depth++;
      else if (stripped[idx] === "}") depth--;
      idx++;
    }
    if (depth === 0) {
      blocks.push(stripped.slice(openIdx + 1, idx - 1));
    }
  }
  return blocks;
}

function extractCssRuleBodies(cssSlice, selectorPattern) {
  const bodies = [];
  const ruleRegex = new RegExp(`${selectorPattern}\\s*\\{`, "g");
  let match;
  while ((match = ruleRegex.exec(cssSlice)) !== null) {
    const openIdx = cssSlice.indexOf("{", match.index);
    if (openIdx === -1) continue;
    let depth = 1;
    let idx = openIdx + 1;
    while (idx < cssSlice.length && depth > 0) {
      if (cssSlice[idx] === "{") depth++;
      else if (cssSlice[idx] === "}") depth--;
      idx++;
    }
    if (depth === 0) {
      bodies.push(cssSlice.slice(openIdx + 1, idx - 1));
    }
  }
  return bodies;
}

assert.ok(
  definedAvClasses.has("av-village__viewport") &&
    extractCssRuleBodies(coreAnvilCss, "\\.av-village__viewport").length > 0,
  "core/styles/anvil.css must define .av-village__viewport"
);
assert.ok(
  /@keyframes\s+av-village-keeper-body-right\s*\{/.test(coreAnvilCss),
  "core/styles/anvil.css must define @keyframes av-village-keeper-body-right"
);

const containerBlocks = extractAtRuleBlocks(coreAnvilCss, /@container\b[^{]*\{/g);
assert.ok(containerBlocks.length > 0, "core/styles/anvil.css must define @container rules");

const containerViewportBodies = containerBlocks.flatMap((block) =>
  extractCssRuleBodies(block, "\\.av-village__viewport")
);
assert.ok(
  containerViewportBodies.some((body) => /\bmask-image\s*:/.test(body)),
  "core/styles/anvil.css must apply mask-image to .av-village__viewport inside @container"
);

const containerSceneBodies = containerBlocks.flatMap((block) =>
  extractCssRuleBodies(block, "\\.av-village__scene")
);
assert.ok(
  containerSceneBodies.length > 0,
  "core/styles/anvil.css must define .av-village__scene inside @container"
);
for (const body of containerSceneBodies) {
  assert.ok(
    !/mask-image\s*:/.test(body),
    "core/styles/anvil.css must NOT apply mask-image to .av-village__scene inside @container"
  );
}
for (const body of extractCssRuleBodies(coreAnvilCss, "\\.av-village__scene")) {
  assert.ok(
    !/mask-image\s*:/.test(body),
    "core/styles/anvil.css must NOT apply mask-image to .av-village__scene"
  );
}

// Verify React SnowVillage renders .av-village__viewport wrapping .av-village__scene and data-supply-dir
function findByClass(node, className) {
  if (!node || typeof node !== "object") return null;
  const cls = typeof node.props?.className === "string" ? node.props.className.split(/\s+/) : [];
  if (cls.includes(className)) return node;
  for (const child of node.children ?? []) {
    const found = findByClass(child, className);
    if (found) return found;
  }
  return null;
}

assert.ok(
  villageSource.includes("av-village__viewport") && villageSource.includes("data-supply-dir"),
  "adapters/react/components/snow-village.tsx must render av-village__viewport and data-supply-dir"
);
const reactDec10 = SnowVillage({ date: "2026-12-10", elapsed: 300, children: "Winter" });
assert.equal(
  reactDec10.props["data-supply-dir"],
  "right",
  "React SnowVillage on Dec 10 active must render data-supply-dir=\"right\""
);
const reactDec11 = SnowVillage({ date: "2026-12-11", elapsed: 300, children: "Winter" });
assert.equal(
  reactDec11.props["data-supply-dir"],
  undefined,
  "React SnowVillage on Dec 11 active (supplyX < actorX) must omit data-supply-dir"
);
const reactStage = findByClass(reactDec10, "av-village__stage");
assert.ok(reactStage, "React SnowVillage must render .av-village__stage");
const reactViewport = findByClass(reactStage, "av-village__viewport");
assert.ok(reactViewport, "React SnowVillage must render .av-village__viewport inside stage");
assert.ok(
  findByClass(reactViewport, "av-village__scene"),
  "React SnowVillage .av-village__viewport must wrap .av-village__scene"
);

// Verify Dioxus SnowVillage renders av-village__viewport and data-supply-dir
const dioxusVillagePath = path.join(repoRoot, "adapters", "dioxus", "components", "snow_village.rs");
const dioxusVillageSource = fs.readFileSync(dioxusVillagePath, "utf8");
assert.ok(
  dioxusVillageSource.includes("av-village__viewport"),
  "adapters/dioxus/components/snow_village.rs must render av-village__viewport"
);
assert.ok(
  dioxusVillageSource.includes("data-supply-dir"),
  "adapters/dioxus/components/snow_village.rs must render data-supply-dir"
);

// 7. Wave 7 DESIGN.md contract regressions: 12-step state tokens, interactive chart roles,
//    collapsed sidebar accessible labels, compositor progress bar, and showroom metadata.
const newStateTokens = [
  "surfaceHover",
  "surfacePressed",
  "surfaceSelected",
  "borderInteractive",
  "primaryHover",
  "dangerHover",
  "disabledSurface",
  "disabledText",
];
for (const preset of ["forge", "vellum", "obsidian"]) {
  for (const mode of ["light", "dark"]) {
    const modeTokens = tokensModule.getTokens(preset, mode);
    for (const key of newStateTokens) {
      assert.ok(
        typeof modeTokens[key] === "string" && /^#[0-9a-fA-F]{6}$/.test(modeTokens[key]),
        `${preset}.${mode}.${key} must be #RRGGBB hex, got ${modeTokens[key]}`
      );
    }
  }
}
for (const cssVar of [
  "--av-surface-hover",
  "--av-surface-pressed",
  "--av-surface-selected",
  "--av-border-interactive",
  "--av-primary-hover",
  "--av-danger-hover",
  "--av-disabled-surface",
  "--av-disabled-text",
]) {
  assert.ok(tokensCss.includes(cssVar), `tokens.css missing ${cssVar}`);
}

const reactChartSource = fs.readFileSync(
  path.join(repoRoot, "adapters", "react", "components", "chart-suite.tsx"),
  "utf8"
);
const dioxusChartSource = fs.readFileSync(
  path.join(repoRoot, "adapters", "dioxus", "components", "chart_suite.rs"),
  "utf8"
);
const showroomHtml = fs.readFileSync(path.join(repoRoot, "showroom", "index.html"), "utf8");

assert.equal(
  (reactChartSource.match(/role="group"/g) ?? []).length,
  3,
  "adapters/react/components/chart-suite.tsx must use role=\"group\" on the 3 interactive SVGs"
);
assert.equal(
  (reactChartSource.match(/role="img"/g) ?? []).length,
  2,
  "adapters/react/components/chart-suite.tsx must keep role=\"img\" on the 2 empty-state SVGs"
);
assert.equal(
  (dioxusChartSource.match(/role:\s*"group"/g) ?? []).length,
  3,
  "adapters/dioxus/components/chart_suite.rs must use role: \"group\" on the 3 interactive SVGs"
);
assert.equal(
  (dioxusChartSource.match(/role:\s*"img"/g) ?? []).length,
  2,
  "adapters/dioxus/components/chart_suite.rs must keep role: \"img\" on the 2 empty-state SVGs"
);
for (const chartId of ["sr-bar-chart", "sr-line-chart", "sr-donut-chart"]) {
  const re = new RegExp(`id="${chartId}"[^>]*role="group"`);
  assert.ok(re.test(showroomHtml), `showroom/index.html #${chartId} must use role="group"`);
}

// CollapsibleSidebar keeps .av-sidebar__label in DOM when collapsed and clips visually instead of display:none
const reactSidebarSource = fs.readFileSync(
  path.join(repoRoot, "adapters", "react", "components", "collapsible-sidebar.tsx"),
  "utf8"
);
assert.ok(
  !reactSidebarSource.includes("{!collapsed ? (\n                <>\n                  <span className=\"av-sidebar__label\">"),
  "adapters/react/components/collapsible-sidebar.tsx must keep .av-sidebar__label rendered when collapsed"
);
const collapsedDisplayNoneMatch = coreAnvilCss.match(
  /\.av-sidebar--collapsed\s+\.av-sidebar__(?:label|badge)[^{]*\{[^}]*display\s*:\s*none/
);
assert.equal(
  collapsedDisplayNoneMatch,
  null,
  "core/styles/anvil.css must not use display: none on collapsed sidebar label/badge"
);
assert.ok(
  !/\.av-sidebar\s*\{[^}]*transition\s*:\s*width/.test(coreAnvilCss),
  "core/styles/anvil.css .av-sidebar must not animate width"
);
assert.ok(
  !/\.av-stepper__progress-fill\s*\{[^}]*transition\s*:\s*width/.test(coreAnvilCss),
  "core/styles/anvil.css .av-stepper__progress-fill must animate transform, not width"
);
assert.ok(
  coreAnvilCss.includes("var(--av-primary-hover)") &&
    coreAnvilCss.includes("var(--av-disabled-text)") &&
    coreAnvilCss.includes("var(--av-border-interactive)"),
  "core/styles/anvil.css must wire --av-primary-hover, --av-disabled-text, and --av-border-interactive"
);
assert.ok(
  !/\.av-btn--primary:hover:not\(:disabled\)\s*\{[^}]*opacity\s*:\s*0\.9/.test(coreAnvilCss) &&
    !/\.av-btn--destructive:hover:not\(:disabled\)\s*\{[^}]*opacity\s*:\s*0\.9/.test(coreAnvilCss) &&
    coreAnvilCss.includes('.av-btn--primary:hover:not(:disabled):not([aria-disabled="true"])') &&
    coreAnvilCss.includes('.av-btn--destructive:hover:not(:disabled):not([aria-disabled="true"])'),
  "core/styles/anvil.css must guard primary/destructive hover against both :disabled and [aria-disabled=\"true\"] without opacity: 0.9"
);

// Showroom metadata, favicon, og-card.png (1200x630), skip-link target, and slider aria-valuetext
const expectedCanonical = "https://sczitzo.github.io/anvil-ui/showroom/";
assert.ok(showroomHtml.includes('<meta name="description"'), "showroom/index.html missing meta description");
assert.ok(
  showroomHtml.includes(`<link rel="canonical" href="${expectedCanonical}"`),
  "showroom/index.html missing canonical URL"
);
assert.ok(showroomHtml.includes('property="og:title"'), "showroom/index.html missing og:title");
assert.ok(
  showroomHtml.includes(`property="og:url" content="${expectedCanonical}"`),
  "showroom/index.html og:url must match canonical URL"
);
assert.ok(
  showroomHtml.includes('property="og:image" content="https://sczitzo.github.io/anvil-ui/showroom/og-card.png"'),
  "showroom/index.html missing og:image"
);
assert.ok(showroomHtml.includes('name="twitter:card"'), "showroom/index.html missing twitter:card");
assert.ok(showroomHtml.includes('href="./favicon.svg"'), "showroom/index.html missing favicon.svg link");
assert.ok(showroomHtml.includes('class="sr-skip-link" href="#top"'), "showroom/index.html skip link must target #top");
assert.ok(
  /<main\s+id="top"\s+class="sr-main"\s+tabindex="-1">/.test(showroomHtml),
  "showroom/index.html <main id=\"top\"> must include tabindex=\"-1\""
);
assert.ok(
  /id="village-date-slider"[^>]*aria-valuetext=/.test(showroomHtml) &&
    /id="village-progress-slider"[^>]*aria-valuetext=/.test(showroomHtml),
  "showroom/index.html Snow Village range sliders must declare aria-valuetext"
);

const faviconPath = path.join(repoRoot, "showroom", "favicon.svg");
const ogCardPath = path.join(repoRoot, "showroom", "og-card.png");
assert.ok(fs.existsSync(faviconPath), "showroom/favicon.svg must exist");
assert.ok(fs.existsSync(ogCardPath), "showroom/og-card.png must exist");
const ogBuf = fs.readFileSync(ogCardPath);
assert.ok(
  ogBuf.length > 24 &&
    ogBuf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  "showroom/og-card.png must have valid PNG signature"
);
assert.equal(ogBuf.readUInt32BE(16), 1200, "showroom/og-card.png width must be 1200");
assert.equal(ogBuf.readUInt32BE(20), 630, "showroom/og-card.png height must be 630");

console.log(
  `OK: react-starter verified ${parityTargets.length} byte-identical files, ${componentFilesForCssParity.length} adapter components against ${definedAvClasses.size} .av-* CSS classes (0 .sr-*), 3 theme presets (forge/vellum/obsidian), SnowVillage TS golden parity, Gate 2 SnowVillage regressions, and Wave 7 DESIGN.md contract checks.`
);
