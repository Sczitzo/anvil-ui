import assert from "node:assert/strict";
import fs from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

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

console.log(
  `OK: react-starter verified ${parityTargets.length} byte-identical files, ${componentFilesForCssParity.length} adapter components against ${definedAvClasses.size} .av-* CSS classes (0 .sr-*), and 3 theme presets (forge/vellum/obsidian).`
);
