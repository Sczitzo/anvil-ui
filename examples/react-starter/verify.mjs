import assert from "node:assert/strict";
import fs from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

const starterDir = import.meta.dirname;
const anvilDir = path.join(starterDir, "src", "anvil");

// 1. Assert all CLI-installed files exist and are non-empty.
const expectedFiles = [
  "anvil.css",
  "tokens.css",
  "tokens.ts",
  "primitives.tsx",
  "blocks.tsx",
  "charts.tsx",
];

for (const fileName of expectedFiles) {
  const fullPath = path.join(anvilDir, fileName);
  assert.ok(fs.existsSync(fullPath), `Missing CLI-installed file: ${fullPath}`);
  const stat = fs.statSync(fullPath);
  assert.ok(stat.size > 0, `CLI-installed file is empty: ${fullPath}`);
}

// 2. Verify tokens.ts strips cleanly and imports directly in Node 24 with forge/vellum/obsidian tokens.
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

// 3. Verify stylesheets contain theme presets and workflow/chart classes.
const tokensCss = fs.readFileSync(path.join(anvilDir, "tokens.css"), "utf8");
assert.ok(tokensCss.includes("--av-primary"), "tokens.css missing --av-primary");
assert.ok(tokensCss.includes('[data-theme="vellum"]'), "tokens.css missing vellum theme");
assert.ok(tokensCss.includes('[data-theme="obsidian"]'), "tokens.css missing obsidian theme");
assert.ok(tokensCss.includes('[data-mode="dark"]'), "tokens.css missing dark mode");

const anvilCss = fs.readFileSync(path.join(anvilDir, "anvil.css"), "utf8");
for (const cls of [
  ".av-chart-grid",
  ".av-table-card",
  ".av-stepper",
  ".av-datepicker",
  ".av-dropzone",
  ".av-sidebar",
]) {
  assert.ok(anvilCss.includes(cls), `anvil.css missing selector ${cls}`);
}

// 4. Verify exported symbols across primitives.tsx, charts.tsx, blocks.tsx.
const primitivesSource = fs.readFileSync(path.join(anvilDir, "primitives.tsx"), "utf8");
const chartsSource = fs.readFileSync(path.join(anvilDir, "charts.tsx"), "utf8");
const blocksSource = fs.readFileSync(path.join(anvilDir, "blocks.tsx"), "utf8");

function collectExports(source) {
  const names = new Set();
  for (const match of source.matchAll(
    /^export\s+(?:async\s+)?(?:function|const|class|interface|type)\s+([A-Za-z_][A-Za-z0-9_]*)/gm
  )) {
    names.add(match[1]);
  }
  return names;
}

const exportMap = new Map([
  ["./anvil/tokens", collectExports(tokensSource)],
  ["./anvil/primitives", collectExports(primitivesSource)],
  ["./anvil/charts", collectExports(chartsSource)],
  ["./anvil/blocks", collectExports(blocksSource)],
]);

const requiredSymbols = [
  ["./anvil/primitives", ["Button", "Badge", "InputField", "Select"]],
  ["./anvil/charts", ["BarChart", "LineChart", "DonutChart"]],
  [
    "./anvil/blocks",
    [
      "DataTable",
      "MultiStepForm",
      "DatePicker",
      "FileDropzone",
      "CollapsibleSidebar",
    ],
  ],
];

for (const [specifier, symbols] of requiredSymbols) {
  const exported = exportMap.get(specifier);
  for (const sym of symbols) {
    assert.ok(
      exported?.has(sym),
      `Expected exported symbol '${sym}' in ${specifier}`
    );
  }
}

// 5. Verify balanced delimiters and zero broken imports across TSX files and src/App.tsx.
function checkBalancedDelimiters(source, label) {
  const stack = [];
  const pairs = new Map([
    ["{", "}"],
    ["(", ")"],
    ["[", "]"],
  ]);
  const closers = new Set(pairs.values());
  let inString = null;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];

    if (inLineComment) {
      if (ch === "\n") inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === "*" && next === "/") {
        inBlockComment = false;
        i += 1;
      }
      continue;
    }
    if (inString) {
      if (ch === "\\") {
        i += 1;
        continue;
      }
      if (ch === inString) {
        inString = null;
      }
      continue;
    }

    if (ch === "/" && next === "/") {
      inLineComment = true;
      i += 1;
      continue;
    }
    if (ch === "/" && next === "*") {
      inBlockComment = true;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === "`") {
      inString = ch;
      continue;
    }

    if (pairs.has(ch)) {
      stack.push(pairs.get(ch));
    } else if (closers.has(ch)) {
      const expected = stack.pop();
      assert.equal(expected, ch, `Unbalanced '${ch}' in ${label}`);
    }
  }

  assert.equal(stack.length, 0, `Unclosed delimiter(s) in ${label}: ${stack.join("")}`);
}

for (const [label, source] of [
  ["primitives.tsx", primitivesSource],
  ["charts.tsx", chartsSource],
  ["blocks.tsx", blocksSource],
]) {
  checkBalancedDelimiters(source, label);
  const imports = [...source.matchAll(/^\s*import\s+.*?from\s+["']([^"']+)["']/gm)].map(
    (m) => m[1]
  );
  assert.deepEqual(
    imports,
    ["react"],
    `${label} must only import "react", found: ${imports.join(", ")}`
  );
}

const appPath = path.join(starterDir, "src", "App.tsx");
const mainPath = path.join(starterDir, "src", "main.tsx");
const appSource = fs.readFileSync(appPath, "utf8");
const mainSource = fs.readFileSync(mainPath, "utf8");

checkBalancedDelimiters(appSource, "src/App.tsx");
checkBalancedDelimiters(mainSource, "src/main.tsx");

function resolveLocalModule(fromFile, specifier) {
  const base = path.resolve(path.dirname(fromFile), specifier);
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}.js`, `${base}.mjs`]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

// Check all imports in src/App.tsx and src/main.tsx.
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
  "OK: react-starter verified 6 CLI-installed files, 3 theme presets (light/dark), 12+ exported components, and src/App.tsx imports."
);
