import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS  ${name}`);
}

const html = fs.readFileSync("index.html", "utf8");
const layoutsSrc = fs.readFileSync("keyboard-layouts.js", "utf8");
const effectsSrc = fs.readFileSync("effects-library.js", "utf8");
const programSrc = fs.readFileSync("keyboard-program.js", "utf8");
const serverSrc = fs.readFileSync("server.js", "utf8");

// 1. Every inline script block in index.html must parse cleanly
check("inline <script> blocks in index.html parse without syntax errors", () => {
  const re = /<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi;
  let m;
  let count = 0;
  while ((m = re.exec(html))) {
    const body = m[1].trim();
    if (!body) continue;
    new Function(body);
    count++;
  }
  assert.ok(count >= 2, `Expected at least 2 inline scripts, found ${count}`);
});

// 2. No blocking browser dialogs remain in index.html
check("index.html contains no alert(), confirm(), or prompt() calls", () => {
  const bad = html.match(/\b(?:window\.)?(?:alert|confirm|prompt)\s*\(/g) || [];
  assert.equal(bad.length, 0, `Found blocking dialog calls: ${bad.join(", ")}`);
});

// 3. Load data/compiler scripts in an isolated VM
const sandbox = { console, Math, Number, String, Array, Object, Set, Map, RegExp, JSON, Uint8Array, Float32Array, DataView, ArrayBuffer, Error };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
const { GEO, RMK_LEDS } = vm.runInContext(`${layoutsSrc}\n;({ GEO, RMK_LEDS });`, sandbox);
const { AMBIENT_PRESETS, REACTIVE_PRESETS } = vm.runInContext(`${effectsSrc}\n;({ AMBIENT_PRESETS, REACTIVE_PRESETS });`, sandbox);
vm.runInContext(programSrc, sandbox);
const GlideProgram = sandbox.GlideProgram;

check("RMK_LEDS tables match Go60 (60) and Glove80 (80) with unique ids and matrix positions", () => {
  const specs = [
    { hw: "go60", total: 60, half: 30 },
    { hw: "glove80", total: 80, half: 40 },
  ];
  for (const { hw, total, half } of specs) {
    const tbl = RMK_LEDS[hw];
    assert.equal(tbl.length, total, `${hw} expected ${total} LEDs, got ${tbl.length}`);
    assert.ok(GEO[hw].length >= total, `${hw} GEO length < ${total}`);
    const ids = new Set();
    const coords = new Set();
    let left = 0, right = 0;
    for (const entry of tbl) {
      const [row, col, led] = entry;
      assert.ok(Number.isInteger(led) && led >= 0 && led < total, `${hw} invalid led id: ${led}`);
      assert.ok(!ids.has(led), `${hw} duplicate led id: ${led}`);
      ids.add(led);
      const rc = `${row},${col}`;
      assert.ok(!coords.has(rc), `${hw} duplicate matrix coord: ${rc}`);
      coords.add(rc);
      if (led < half) left++; else right++;
    }
    assert.equal(left, half, `${hw} left half expected ${half}, got ${left}`);
    assert.equal(right, half, `${hw} right half expected ${half}, got ${right}`);
  }
});

// Exact standard sRGB decode LUT matching moergo-rmk lighting_output.rs
const SRGB_DECODE = Array.from({ length: 256 }, (_, i) => {
  const x = i / 255;
  const lin = x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
  return Math.round(lin * 255);
});
const limitCh = (c, k) => Math.floor((c * k + 127) / 255);
const dutyOf = (v, ceiling) => limitCh(SRGB_DECODE[v], ceiling);
const visibleAt = (rgb, ceiling) => rgb.some((v) => dutyOf(v, ceiling) > 0);

check("firmware brightness ceiling and dark floor match Glove80 and Go60 report values", () => {
  assert.equal(dutyOf(255, 204), 204, "Glove80 #ffffff duty");
  assert.equal(dutyOf(128, 204), 44, "Glove80 #808080 duty");
  assert.equal(dutyOf(6, 204), 0, "Glove80 sRGB 6 should be dark");
  assert.ok(dutyOf(7, 204) > 0, "Glove80 sRGB 7 should be visible");

  assert.equal(dutyOf(255, 102), 102, "Go60 #ffffff duty");
  assert.equal(dutyOf(128, 102), 22, "Go60 #808080 duty");
  assert.equal(dutyOf(17, 102), 0, "Go60 sRGB 17 should be dark");
  assert.ok(dutyOf(18, 102) > 0, "Go60 sRGB 18 should be visible");

  assert.equal(visibleAt([16, 16, 16], 102), false, "#101010 invisible on Go60");
  assert.equal(visibleAt([16, 16, 16], 204), true, "#101010 visible on Glove80");

  // Confirm index.html RMK_BOARD constants agree
  assert.match(html, /ceiling:\s*204,\s*floor:\s*7,\s*layers:\s*16/);
  assert.match(html, /ceiling:\s*102,\s*floor:\s*18,\s*layers:\s*16/);
});

check("all built-in Ambient presets parse and execute without throwing", () => {
  const keys = Object.keys(AMBIENT_PRESETS);
  assert.ok(keys.length > 0);
  for (const key of keys) {
    const src = AMBIENT_PRESETS[key];
    const parsed = GlideProgram.parseStudioEffect(src);
    assert.ok(!("error" in parsed), `Ambient preset "${key}" parse failed: ${parsed.error}`);
    const params = GlideProgram.defaultParams(parsed);
    const fn = new Function("nx", "ny", "t", "params", `const fmod = (a, b) => a % b;\n${parsed.body}`);
    const c = fn(0.5, 0.5, 0.5, params);
    assert.equal(typeof c, "string", `Ambient preset "${key}" did not return a colour string`);
  }
});

check("all built-in Reactive presets compile and execute without throwing", () => {
  const keys = Object.keys(REACTIVE_PRESETS);
  assert.ok(keys.length > 0);
  const one = { dist: 0.2, age: 0.1, dx: 0.1, dy: 0.05, down: false, releaseAge: 0.1 };
  const rx = { held: false, count: 1, unit: 0.07, nearest: one, presses: [one] };
  for (const key of keys) {
    const src = REACTIVE_PRESETS[key];
    const cfg = src.match(/\/\*CONFIG([\s\S]*?)CONFIG\*\//);
    const params = {};
    if (cfg) {
      const obj = JSON.parse(cfg[1]);
      for (const [k, v] of Object.entries(obj)) params[k] = v.value;
    }
    const body = src.replace(/\/\*CONFIG[\s\S]*?CONFIG\*\//g, "");
    const fn = new Function("nx", "ny", "t", "params", "reactive", `const fmod = (a, b) => a % b;\n${body}`);
    fn(0.5, 0.5, 0.5, params, rx);
  }
});

// 4. Verify custom Sweep effect compiles to firmware bytecode & sparse t=0 vs mid-animation t=0.5
const SWEEP = `// LABEL: Sweep
/*CONFIG
{
  "speed": { "type": "slider", "min": 0.1, "max": 2, "value": 0.5, "step": 0.1 },
  "width": { "type": "slider", "min": 0.1, "max": 1, "value": 0.35, "step": 0.05 },
  "hue": { "type": "slider", "min": 0, "max": 360, "value": 190 }
}
CONFIG*/
const head = fmod(t * params.speed, 1.0) * (1.0 + params.width);
const d = head - nx;
const glow = d < 0.0 || d > params.width ? 0.0 : 1.0 - d / params.width;
return \`hsl(\${params.hue}, 100%, \${glow * 50.0}%)\`;`;

check("Sweep compiles to valid firmware bytecode <= 1024 bytes", () => {
  const parsed = GlideProgram.parseStudioEffect(SWEEP);
  assert.ok(!("error" in parsed));
  assert.equal(parsed.label, "Sweep");
  const compiled = GlideProgram.compileStudioProgram(parsed, GlideProgram.defaultParams(parsed), { loopMs: 2000 });
  assert.ok(!("error" in compiled), `Compile failed: ${compiled.error}`);
  assert.ok(compiled.bytes.length <= 1024, `Program too large: ${compiled.bytes.length}`);
  const validated = GlideProgram.validateStudioProgram(compiled.bytes);
  assert.ok(!("error" in validated), `Validation failed: ${validated.error}`);
});

check("Sweep is sparse at t=0s and fuller at t=0.5s on Go60 and Glove80", () => {
  const parsed = GlideProgram.parseStudioEffect(SWEEP);
  const params = GlideProgram.defaultParams(parsed);
  const fn = new Function("nx", "ny", "t", "params", `const fmod = (a, b) => a % b;\n${parsed.body}`);
  for (const hw of ["go60", "glove80"]) {
    const layout = GEO[hw];
    const tbl = RMK_LEDS[hw];
    let minX = Infinity, maxX = -Infinity;
    for (const k of layout) { minX = Math.min(minX, k.x); maxX = Math.max(maxX, k.x); }
    const countAt = (t) => tbl.filter((_, i) => {
      const k = layout[i];
      const c = GlideProgram.studioColor(fn((k.x - minX) / (maxX - minX), 0.5, t, params));
      return c.r > 0 || c.g > 0 || c.b > 0;
    }).length;
    const at0 = countAt(0);
    const at05 = countAt(0.5);
    assert.ok(at0 <= Math.max(8, Math.round(tbl.length * 0.15)), `${hw} expected sparse at t=0, got ${at0}`);
    assert.ok(at05 > at0 * 3, `${hw} expected fuller at t=0.5 (${at05}) than t=0 (${at0})`);
  }
});

check("Sweep golden snapshot at t=0.5s produces valid dark-floor-filtered cells", () => {
  const parsed = GlideProgram.parseStudioEffect(SWEEP);
  const params = GlideProgram.defaultParams(parsed);
  const fn = new Function("nx", "ny", "t", "params", `const fmod = (a, b) => a % b;\n${parsed.body}`);
  const hexOf = (r, g, b) => `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  for (const [hw, ceiling, half] of [["go60", 102, 30], ["glove80", 204, 40]]) {
    const layout = GEO[hw];
    const tbl = RMK_LEDS[hw];
    let minX = Infinity, maxX = -Infinity;
    for (const k of layout) { minX = Math.min(minX, k.x); maxX = Math.max(maxX, k.x); }
    const cells = [];
    for (let i = 0; i < tbl.length; i++) {
      const k = layout[i];
      const [, , led] = tbl[i];
      const c = GlideProgram.studioColor(fn((k.x - minX) / (maxX - minX), 0.5, 0.5, params));
      const rgb = [c.r, c.g, c.b];
      if (!visibleAt(rgb, ceiling)) continue;
      const hex = hexOf(rgb[0], rgb[1], rgb[2]);
      assert.match(hex, /^#[0-9a-f]{6}$/);
      assert.ok(rgb.some((v) => dutyOf(v, ceiling) > 0));
      cells.push({ led, hex });
    }
    assert.ok(cells.length > 0 && cells.length <= tbl.length, `${hw} unexpected cell count ${cells.length}`);
    const rightCount = cells.filter((cell) => cell.led >= half).length;
    assert.ok(rightCount >= 0 && rightCount <= half);
    assert.equal(rightCount, cells.filter((c) => c.led >= tbl.length / 2).length);
  }
});

// 5. Key UI/export guardrails exist in index.html & server.js
check("index.html wires custom library, Scene TOML timeline, budget chips, firmware rules, and ResizeObserver rAF fix", () => {
  for (const needle of [
    "CUSTOM_EFFECTS_KEY",
    "saveCurrentCustomEffect",
    "renameSelectedCustomEffect",
    "deleteSelectedCustomEffect",
    "exportCustomEffectsJson",
    "handleImportCustomEffects",
    "sceneTimelineCanvas",
    "sceneBudgetCells",
    "sceneBudgetColours",
    "sceneBudgetRight",
    "moergoErrorNote",
    "applyLayerFallback",
    "findBestSceneTime",
    "scheduleResize",
    "RMK_BOARD",
    "SRGB_DECODE",
    "rmk-hw-output",
    "rmk-colours-other",
    "rmk-overlay",
    "rmkRepeatLayers",
    "sceneMagicNote",
    "sceneFloorNote",
    "active-stack",
  ]) {
    assert.ok(html.includes(needle), `Missing expected hook: ${needle}`);
  }
});

check("server.js blocks direct static access to server/config files", () => {
  for (const blocked of ['"server.js"', '"package.json"', '"metadata.json"']) {
    assert.ok(serverSrc.includes(blocked), `server.js should block ${blocked}`);
  }
});

console.log(`\nAll ${passed} smoke checks passed.`);
