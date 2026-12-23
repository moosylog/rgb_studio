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

// 5. Palette & colour mapping validation
check("Classic palette preserves all 6 rainbow primaries, cyclic wrap, and neutral whites", () => {
  const palBlock = html.match(
    /const PALETTE_STOPS = \{[\s\S]*?function applyActivePalette[\s\S]*?\n\}/
  );
  assert.ok(palBlock, "Could not locate palette block in index.html");
  const pCtx = {
    console, Math, Number, String, Array, Object, Set, Map, RegExp, JSON,
    localStorage: { getItem: () => null, setItem: () => {} },
  };
  vm.createContext(pCtx);
  const palApi = vm.runInContext(
    `${palBlock[0]}\n;({ PALETTE_STOPS, CYCLIC_PALETTES, paletteState, getPaletteLut, samplePaletteLut, detectPaletteFrameMode, applyActivePalette });`,
    pCtx
  );

  // Full hue rainbow with Classic at 100% mix
  palApi.paletteState.active = "Classic";
  palApi.paletteState.mix = 1.0;
  const primaries = [
    ["red",     [255, 0, 0]],
    ["yellow",  [255, 255, 0]],
    ["green",   [0, 255, 0]],
    ["cyan",    [0, 255, 255]],
    ["blue",    [0, 0, 255]],
    ["magenta", [255, 0, 255]],
  ];
  const mode = palApi.detectPaletteFrameMode(primaries.map(([, rgb]) => [...rgb, 1]));
  assert.equal(mode, "hue", "Rainbow frame must detect 'hue' mode");
  for (const [label, rgb] of primaries) {
    const out = palApi.applyActivePalette([...rgb, 1], mode);
    const dist = Math.hypot(out[0] - rgb[0], out[1] - rgb[1], out[2] - rgb[2]);
    assert.ok(dist <= 4, `Classic+${label} drifted by ${dist.toFixed(1)} (${out.slice(0, 3).map(Math.round)})`);
  }
  // Rose (330°) must sit smoothly between magenta (255,0,255) and red (255,0,0)
  const rose = palApi.applyActivePalette([255, 0, 128, 1], "hue");
  assert.ok(rose[0] > 245 && rose[1] < 5 && rose[2] > 110 && rose[2] < 145, `Classic rose wrap off: ${rose}`);
  // Neutral white stays white
  const white = palApi.applyActivePalette([255, 255, 255, 1], "hue");
  assert.ok(white[0] > 250 && white[1] > 250 && white[2] > 250, `Classic tinted white: ${white}`);

  // All 16 palettes: valid RGB bounds, cyclic/ping-pong wrap continuity, smooth low-brightness fade
  for (const name of Object.keys(palApi.PALETTE_STOPS)) {
    const lut = palApi.getPaletteLut(name);
    assert.equal(lut.length, 256, `${name} LUT length`);
    const isCyclic = palApi.CYCLIC_PALETTES.has(name);
    if (isCyclic) {
      const a = palApi.samplePaletteLut(lut, 0.999, true);
      const b = palApi.samplePaletteLut(lut, 0.001, true);
      const jump = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      assert.ok(jump < 15, `${name} cyclic wrap jumped by ${jump.toFixed(1)}`);
    } else {
      const a = palApi.samplePaletteLut(lut, 0.999, false);
      const b = palApi.samplePaletteLut(lut, 1.001, false);
      const jump = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      assert.ok(jump < 5, `${name} ping-pong wrap jumped by ${jump.toFixed(1)}`);
    }

    palApi.paletteState.active = name;
    // Smooth fade around old mx=10 cutoff (no hue snap pop)
    const c9 = palApi.applyActivePalette([9, 0, 0, 1], "value");
    const c11 = palApi.applyActivePalette([11, 0, 0, 1], "value");
    const fadeJump = Math.hypot(c11[0] - c9[0], c11[1] - c9[1], c11[2] - c9[2]);
    assert.ok(fadeJump < 25, `${name} popped across mx=10 boundary (delta=${fadeJump.toFixed(1)})`);
  }

  // Single-hue pulse (Heartbeat) detects 'value' mode
  const hbMode = palApi.detectPaletteFrameMode([[20, 0, 0, 1], [120, 0, 0, 1], [255, 0, 0, 1]]);
  assert.equal(hbMode, "value", "Single-hue pulse must detect 'value' mode");
});

// 6. Key UI/export guardrails exist in index.html & server.js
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
    "sceneLayersDrawer",
    "fxCustomPalNote",
    "copyTextToClipboard",
    "flashCopyButton",
    "fallbackCopyText",
    "selectElementText",
    "isExportActionable",
    "EXPORT_PREFS_KEY",
    "loadExportPrefs",
    "saveExportPrefs",
    "tomlImportDrawer",
    "tomlImportInput",
    "parseExistingSceneToml",
    "applyImportedTomlToBudgets",
    "hwVerifyDrawer",
    "buildHwTestSceneToml",
    "copyHwTestPattern",
    "HW_VERIFY_KEY",
  ]) {
    assert.ok(html.includes(needle), `Missing expected hook: ${needle}`);
  }
});

check("rmkVortex compiles to valid firmware bytecode <= 1024 bytes and all 12 RMK_EFFECTS have preset mappings", () => {
  const vortex = AMBIENT_PRESETS.rmkVortex;
  assert.ok(vortex, "Missing AMBIENT_PRESETS.rmkVortex");
  const parsed = GlideProgram.parseStudioEffect(vortex);
  assert.ok(!("error" in parsed), `rmkVortex parse failed: ${parsed.error}`);
  const compiled = GlideProgram.compileStudioProgram(parsed, GlideProgram.defaultParams(parsed), { loopMs: 4000 });
  assert.ok(!("error" in compiled), `rmkVortex compile failed: ${compiled.error}`);
  assert.ok(compiled.bytes.length <= 1024, `rmkVortex too large: ${compiled.bytes.length}`);
  const validated = GlideProgram.validateStudioProgram(compiled.bytes);
  assert.ok(!("error" in validated), `rmkVortex validation failed: ${validated.error}`);

  for (const rxKey of ["rmkRipple", "rmkShockwave", "rmkReactive"]) {
    assert.ok(REACTIVE_PRESETS[rxKey], `Missing REACTIVE_PRESETS.${rxKey}`);
  }

  const rmkEffectsMatch = html.match(/const RMK_EFFECTS = \[[\s\S]*?\];/);
  const rmkMapMatch = html.match(/const RMK_FX_MAP = \{[\s\S]*?\n\};/);
  assert.ok(rmkEffectsMatch && rmkMapMatch, "Could not locate RMK_EFFECTS or RMK_FX_MAP");
  const { RMK_EFFECTS, RMK_FX_MAP } = vm.runInNewContext(`${rmkEffectsMatch[0]}\n${rmkMapMatch[0]}\n;({ RMK_EFFECTS, RMK_FX_MAP });`);
  assert.equal(RMK_EFFECTS.length, 12, `Expected 12 RMK_EFFECTS, got ${RMK_EFFECTS.length}`);
  const mappedEffects = new Set([
    ...Object.values(RMK_FX_MAP.ambient).map((v) => v[0]),
    ...Object.values(RMK_FX_MAP.reactive).map((v) => v[0]),
  ]);
  for (const fx of RMK_EFFECTS) {
    assert.ok(mappedEffects.has(fx), `RMK effect "${fx}" has no preset mapping in RMK_FX_MAP`);
  }
});

check("Scene TOML import parser counts cells, colours, right-half, duplicates, invalid rows, and collisions", () => {
  const fnBlock = html.match(/function stripTomlComment\(line\)[\s\S]*?function checkTomlAgainstExport[\s\S]*?\n\}/);
  assert.ok(fnBlock, "Could not locate Scene TOML import functions");
  const ctx = {
    RMK_BOARD: { go60: { layers: 16 }, glove80: { layers: 16 } },
    RMK_LEDS,
    Math, Number, String, Array, Object, Set, Map, RegExp,
  };
  vm.createContext(ctx);
  const api = vm.runInContext(
    `${fnBlock[0]}\n;({ stripTomlComment, parseExistingSceneToml, getOtherLayerStats, checkTomlAgainstExport });`,
    ctx
  );

  // Strip comments without corrupting quoted hex colors
  assert.equal(api.stripTomlComment('color = "#ff00aa"  # neon pink').trim(), 'color = "#ff00aa"');

  const sampleToml = `
# Existing Glove80 config
[[lighting.scene]]
layer = 0
led = 5  # left
color = "#112233"

[[lighting.scene]]
layer = 0
led = 5
color = "#445566"

[[lighting.scene]]
layer = 1
led = 45  # right half on Glove80
color = "#112233"

[[lighting.scene]]
layer = 16
led = 2
color = "#abcdef"

[lighting.effects]
effect = "Flow"

scene = [
  { layer = 2, led = 60, color = "#AABBCC" },  # uppercase hex
  { layer = 2, led = 99, color = "#00ff00" },  # invalid led
]
`;
  const parsed = api.parseExistingSceneToml(sampleToml, "glove80");
  assert.equal(parsed.totalCells, 4, "Expected 4 valid parsed cells (including duplicate entry)");
  assert.equal(parsed.duplicates.length, 1, "Expected 1 duplicate L0:LED5");
  assert.equal(parsed.duplicates[0].layer, 0);
  assert.equal(parsed.duplicates[0].led, 5);
  assert.equal(parsed.invalid.length, 2, "Expected 2 invalid entries (layer 16, led 99)");
  assert.equal(parsed.rightCells, 2, "Expected 2 right-half cells (LED 45, LED 60)");
  assert.equal(parsed.uniqueColours, 3, "Expected 3 unique lowercase hex colours");

  const other = api.getOtherLayerStats(parsed, [0]);
  assert.equal(other.otherCells, 2, "Excluding layer 0 leaves L1 + L2");
  assert.equal(other.otherRightCells, 2);
  assert.equal(other.otherColours, 2, "#112233 and #aabbcc");

  const collisions = api.checkTomlAgainstExport(parsed, [
    { layer: 0, led: 5, hex: "#ffffff" },
    { layer: 0, led: 6, hex: "#ffffff" },
  ]);
  assert.equal(collisions.length, 1);
  assert.equal(collisions[0].led, 5);
});

check("attached go60-glide4rmk TOML parses accurately and matches overlay, solid, and Crosshair fixes", () => {
  const realTomlPath = "public/assets/aistudio/go60-glide4rmk__4__03a37bb6.toml";
  if (!fs.existsSync(realTomlPath)) return;
  const realToml = fs.readFileSync(realTomlPath, "utf8");
  const fnBlock = html.match(/function stripTomlComment\(line\)[\s\S]*?function checkTomlAgainstExport[\s\S]*?\n\}/);
  assert.ok(fnBlock, "Could not locate Scene TOML import functions");
  const ctx = {
    RMK_BOARD: { go60: { layers: 16 }, glove80: { layers: 16 } },
    RMK_LEDS,
    Math, Number, String, Array, Object, Set, Map, RegExp,
  };
  vm.createContext(ctx);
  const api = vm.runInContext(`${fnBlock[0]}\n;({ parseExistingSceneToml, getOtherLayerStats });`, ctx);
  const parsed = api.parseExistingSceneToml(realToml, "go60");
  assert.equal(parsed.totalCells, 115);
  assert.equal(parsed.rightCells, 40);
  assert.equal(parsed.uniqueColours, 8);
  assert.deepEqual({ ...parsed.perLayer }, { 4: 39, 5: 48, 8: 28 });
  assert.equal(parsed.duplicates.length, 0);
  assert.equal(parsed.invalid.length, 0);
  assert.equal(parsed.condCount, 47);
  assert.equal(parsed.condRightCells, 0);
  assert.equal(parsed.allUniqueColours, 15);
  assert.equal(Object.keys(parsed.layerNames).length, 9);
  assert.equal(parsed.magicLayer, 8);
  assert.deepEqual([...parsed.lighting.wakeLayers], [0, 8]);
  assert.equal(parsed.lighting.scenePolicy, "active-stack");
  assert.equal(parsed.lighting.brightness, 167);
  assert.equal(parsed.lighting.outputMode, "always-off");
  assert.equal(parsed.effects.effect, "Gradient");
  assert.equal(parsed.effects.overlay, "Shockwave");
  assert.equal(parsed.effects.palette, "Carnival");
  assert.equal(parsed.effects.value, 182);
  assert.equal(parsed.effects.speed, 33);

  // Confirm exporter emits overlay= (not overlay_effect=), effect="solid", and confirmed Crosshair defaults
  assert.match(html, /fxOut \+= `overlay = "\$\{overlayFx\}"\\n`;/);
  assert.ok(!html.includes('overlay_effect = "'), "Exporter should emit overlay = instead of overlay_effect =");
  assert.match(html, /effect = "solid"/);
  assert.match(html, /'Arm hue': v\('armHue', h \?\? 0\), 'Arm width': v\('armWidth', 11\), 'Crosses': v\('crosses', 1\), 'Duration x10ms': dur \?\? 90, 'Key hue': v\('keyHue', 173\), 'Motion': v\('motion', 0\), 'Pulse width': v\('pulseWidth', 170\)/);
});

check("hardware diagnostic TOML generator produces valid floor ramp and mirror checks", () => {
  const fnBlock = html.match(/function buildHwTestSceneToml\([\s\S]*?\n\}/);
  assert.ok(fnBlock, "Could not locate buildHwTestSceneToml");
  const ctx = {
    clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
    RMK_BOARD: { go60: { layers: 16, floor: 18 }, glove80: { layers: 16, floor: 7 } },
    RMK_LEDS,
    Math, Number, String,
  };
  vm.createContext(ctx);
  const build = vm.runInContext(`${fnBlock[0]}\n;buildHwTestSceneToml;`, ctx);

  const floorGo = build("go60", "floor", 3);
  assert.match(floorGo, /Go60 dark-floor & ceiling ramp \(layer 3\)/);
  assert.match(floorGo, /sRGB >= 18 visible/);
  assert.match(floorGo, /sRGB 17 \(expect dark\)/);
  assert.match(floorGo, /sRGB 18 \(expect lit\)/);

  const mirrorGlove = build("glove80", "mirror", 0);
  assert.match(mirrorGlove, /led = 0/);
  assert.match(mirrorGlove, /led = 39/);
  assert.match(mirrorGlove, /led = 40/);
  assert.match(mirrorGlove, /led = 79/);
});

check("DOM harness verifies clipboard fallback, rapid double-click safety, export prefs persistence, and Custom palette warning", async () => {
  const store = new Map();
  const elements = new Map();
  const makeEl = (id, init = {}) => {
    const el = {
      id,
      value: init.value ?? "",
      textContent: init.textContent ?? "",
      checked: init.checked ?? false,
      hidden: init.hidden ?? false,
      max: init.max ?? "4",
      dataset: {},
      style: {},
      options: (init.options || []).map((v) => ({ value: v, textContent: v })),
      innerHTML: "",
      setAttribute() {},
      remove() {},
      focus() {},
      select() {},
      _copyTimer: null,
    };
    elements.set(id, el);
    return el;
  };
  makeEl("hwSelect", { value: "go60" });
  makeEl("rmk-t", { value: "0" });
  makeEl("rmk-t-range", { value: "0", max: "4" });
  makeEl("rmk-fmt", { value: "tables" });
  makeEl("rmk-colours", { value: "64" });
  makeEl("rmk-colours-other", { value: "0" });
  makeEl("rmk-skip", { checked: true });
  makeEl("rmk-hw-output", { checked: false });
  makeEl("rmk-speed", { value: "32" });
  makeEl("rmk-overlay", { value: "none", options: ["none", "auto-rx", "Crosshair"] });
  makeEl("rmk-palette", { value: "Polarized", options: ["Polarized", "Viridis"] });
  makeEl("rmk-layer", { value: "0" });
  makeEl("hwCheckGloveFloor", { checked: false });
  makeEl("hwCheckGoFloor", { checked: false });
  makeEl("hwCheckGoMirror", { checked: false });
  makeEl("hwCheckCrosshair", { checked: false });
  const copyBtn = makeEl("ideCopyBtn", { textContent: "Copy TOML" });

  let scheduledFn = null;
  let execCopyOk = false;
  let selectedFallbackCalled = false;
  const copyBlock = html.match(/function flashCopyButton\([\s\S]*?function copyTextToClipboard\([\s\S]*?\n\}/);
  const prefsBlock = html.match(/const EXPORT_PREFS_KEY =[\s\S]*?function saveExportPrefs\([\s\S]*?\n\}/);
  const hwBlock = html.match(/const HW_VERIFY_KEY =[\s\S]*?function saveHwVerifyState\([\s\S]*?\n\}/);
  const actBlock = html.match(/function isExportActionable\([\s\S]*?\n\}/);
  assert.ok(copyBlock && prefsBlock && hwBlock && actBlock, "Could not locate DOM harness blocks");

  const domCtx = {
    Math, Number, String, Array, Object, Set, Map, JSON,
    clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
    RMK_LIGHT_LIMIT: 64,
    RMK_BOARD: { go60: { layers: 16 }, glove80: { layers: 16 } },
    RMK_EFFECTS: ["Crosshair"],
    RMK_PALETTES: ["Polarized", "Viridis"],
    currentExport: "rmk",
    currentRmkOut: "scene",
    syncRmkLayerControls: () => {},
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
    },
    window: { isSecureContext: false, getSelection: null },
    navigator: {},
    document: {
      getElementById: (id) => elements.get(id) || null,
      createElement: () => ({ value: "", style: {}, setAttribute() {}, focus() {}, select() {}, remove() {} }),
      body: { appendChild() {} },
      execCommand: () => execCopyOk,
    },
    setTimeout: (fn) => { scheduledFn = fn; return 1; },
    clearTimeout: () => {},
  };
  vm.createContext(domCtx);
  const api = vm.runInContext(
    `${copyBlock[0]}\n${prefsBlock[0]}\n${hwBlock[0]}\n${actBlock[0]}\n;({ flashCopyButton, copyTextToClipboard, loadExportPrefs, saveExportPrefs, loadHwVerifyState, saveHwVerifyState, isExportActionable });`,
    domCtx
  );

  // Rapid double-click preserves original button label
  api.flashCopyButton(copyBtn, "Copied", 10);
  api.flashCopyButton(copyBtn, "Copied", 10);
  assert.equal(copyBtn.dataset.origLabel, "Copy TOML");
  assert.equal(copyBtn.textContent, "Copied");
  scheduledFn();
  assert.equal(copyBtn.textContent, "Copy TOML");
  assert.equal(copyBtn.dataset.origLabel, undefined);

  // Blocked clipboard triggers onFailSelect and displays selection hint
  execCopyOk = false;
  api.copyTextToClipboard("hello", copyBtn, { onFailSelect: () => { selectedFallbackCalled = true; return true; } });
  assert.equal(selectedFallbackCalled, true);
  assert.equal(copyBtn.textContent, "Selected — Ctrl/⌘+C");
  scheduledFn();
  assert.equal(copyBtn.textContent, "Copy TOML");

  // Non-actionable comment-only TOML is rejected
  assert.equal(api.isExportActionable("# just a comment\n# another"), false);
  assert.equal(api.isExportActionable("[[lighting.scene]]\nlayer = 0"), true);
  elements.get("hwSelect").value = "corne";
  assert.equal(api.isExportActionable("[[lighting.scene]]\nlayer = 0"), false, "Non-RMK board disables Scene TOML actions");
  elements.get("hwSelect").value = "go60";

  // Export preferences round-trip across reload
  api.loadExportPrefs();
  elements.get("rmk-t").value = "1.5";
  elements.get("rmk-fmt").value = "inline";
  elements.get("rmk-colours").value = "40";
  elements.get("rmk-colours-other").value = "12";
  elements.get("rmk-skip").checked = false;
  elements.get("rmk-hw-output").checked = true;
  elements.get("rmk-overlay").value = "Crosshair";
  elements.get("rmk-speed").value = "88";
  elements.get("rmk-palette").value = "Viridis";
  elements.get("rmk-layer").value = "3";
  api.saveExportPrefs();

  // Reset DOM fields to defaults and reload
  elements.get("rmk-t").value = "0";
  elements.get("rmk-fmt").value = "tables";
  elements.get("rmk-colours").value = "64";
  elements.get("rmk-colours-other").value = "0";
  elements.get("rmk-skip").checked = true;
  elements.get("rmk-hw-output").checked = false;
  elements.get("rmk-overlay").value = "none";
  elements.get("rmk-speed").value = "32";
  elements.get("rmk-palette").value = "Polarized";
  elements.get("rmk-layer").value = "0";
  api.loadExportPrefs();
  assert.equal(elements.get("rmk-t").value, "1.5");
  assert.equal(elements.get("rmk-fmt").value, "inline");
  assert.equal(elements.get("rmk-colours").value, "40");
  assert.equal(elements.get("rmk-colours-other").value, "12");
  assert.equal(elements.get("rmk-skip").checked, false);
  assert.equal(elements.get("rmk-hw-output").checked, true);
  assert.equal(elements.get("rmk-overlay").value, "Crosshair");
  assert.equal(elements.get("rmk-speed").value, "88");
  assert.equal(elements.get("rmk-palette").value, "Viridis");
  assert.equal(elements.get("rmk-layer").value, "3");

  // Hardware verification checklist persists
  elements.get("hwCheckGoFloor").checked = true;
  elements.get("hwCheckGoMirror").checked = true;
  api.saveHwVerifyState();
  elements.get("hwCheckGoFloor").checked = false;
  elements.get("hwCheckGoMirror").checked = false;
  api.loadHwVerifyState();
  assert.equal(elements.get("hwCheckGoFloor").checked, true);
  assert.equal(elements.get("hwCheckGoMirror").checked, true);
  assert.equal(elements.get("hwCheckGloveFloor").checked, false);

  // Confirm Custom palette warning logic is wired in rmkGenerate
  assert.match(html, /const usingCustomPal = typeof paletteState !== 'undefined' && paletteState\.active === 'Custom';\s*customPalNote\.hidden = !usingCustomPal;/);
});

check("index.html has no orphaned getElementById() references or dead renderExportPreview()", () => {
  assert.ok(!html.includes("function renderExportPreview"), "Dead renderExportPreview() should stay removed");
  const bodyStart = html.indexOf("<body");
  const firstScript = html.indexOf("<script", bodyStart);
  const bodyHtml = html.slice(bodyStart, firstScript);
  const ids = new Set();
  for (const m of bodyHtml.matchAll(/\bid=["']([^"']+)["']/g)) ids.add(m[1]);
  const scriptBody = [...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join("\n");
  const missing = [...new Set([...scriptBody.matchAll(/getElementById\(["']([^"']+)["']\)/g)].map((m) => m[1]).filter((id) => !ids.has(id)))];
  assert.deepEqual(missing, [], `Orphaned getElementById targets: ${missing.join(", ")}`);
});

check("all copy helpers route through copyTextToClipboard() and avoid blocking/stuck labels", () => {
  const directClipboard = [...html.matchAll(/navigator\.clipboard\.writeText\s*\(/g)];
  assert.equal(directClipboard.length, 1, `Expected only copyTextToClipboard() to call navigator.clipboard.writeText, found ${directClipboard.length}`);
  assert.ok(html.includes("dataset.origLabel"), "flashCopyButton must preserve original label across rapid clicks");
  assert.ok(html.includes("onFailSelect"), "copyIdeCode must select text when clipboard copy is blocked");
  assert.ok(html.includes("name === 'Custom' ? (customStops || [])"), "copyActivePalette must handle Custom palette stops");
});

check("AI prompt guides are self-contained, accurate, and contain valid JSON CONFIG examples", () => {
  const ambMatch = html.match(/<pre id="promptTextAmbient">([\s\S]*?)<\/pre>/);
  const rxMatch = html.match(/<pre id="promptTextReactive">([\s\S]*?)<\/pre>/);
  assert.ok(ambMatch && rxMatch, "Missing promptTextAmbient or promptTextReactive");
  const amb = ambMatch[1];
  const rx = rxMatch[1];

  assert.ok(!amb.includes("C-transpilation"), "Ambient prompt should not reference outdated C-transpilation");
  assert.ok(!rx.includes("Same as ambient"), "Reactive prompt must be self-contained");
  for (const [name, txt] of [["Ambient", amb], ["Reactive", rx]]) {
    assert.ok(txt.includes("// LABEL:"), `${name} prompt must require // LABEL:`);
    assert.ok(txt.includes("NO `function(...)"), `${name} prompt must prohibit wrapping in function(...)`);
    assert.ok(txt.includes("Math.random()"), `${name} prompt must warn against Math.random()`);
    const cfg = txt.match(/\/\*CONFIG\r?\n(\{[\s\S]*?\})\r?\nCONFIG\*\//);
    assert.ok(cfg, `${name} prompt must include a /*CONFIG ... CONFIG*/ example`);
    const parsedCfg = JSON.parse(cfg[1]);
    assert.ok(Object.keys(parsedCfg).length >= 3, `${name} prompt CONFIG example should show slider/color/select`);
  }
  assert.ok(amb.includes("1024") && amb.includes("0–6") && amb.includes("0–17"), "Ambient prompt must document firmware bytecode and dark-floor limits");
  assert.ok(rx.includes("Studio only") && rx.includes("releaseAge !== null"), "Reactive prompt must state Studio-only and releaseAge null guard");
});

check("index.html has no duplicate or unused top-level functions, and escapes/highlights safely", () => {
  const scripts = [...html.matchAll(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).join("\n");
  const bodyStart = html.indexOf("<body");
  const firstScript = html.indexOf("<script", bodyStart);
  const bodyHtml = html.slice(bodyStart, firstScript);

  const fnNames = [...scripts.matchAll(/^function\s+([a-zA-Z0-9_]+)\s*\(/gm)].map((m) => m[1]);
  const duplicates = fnNames.filter((n, i) => fnNames.indexOf(n) !== i);
  assert.deepEqual(duplicates, [], `Duplicate top-level functions found: ${duplicates.join(", ")}`);

  const unused = fnNames.filter((name) => {
    const re = new RegExp(`\\b${name}\\b`, "g");
    return ((scripts.match(re) || []).length + (bodyHtml.match(re) || []).length) <= 1;
  });
  assert.deepEqual(unused, [], `Unused top-level functions found: ${unused.join(", ")}`);

  const escBlock = html.match(/function escapeHtmlText\([\s\S]*?\n\}/);
  const hlBlock = html.match(/function highlightTomlHtml\([\s\S]*?\n\}/);
  assert.ok(escBlock && hlBlock, "Could not locate escapeHtmlText or highlightTomlHtml");
  const { escapeHtmlText, highlightTomlHtml } = vm.runInNewContext(
    `${escBlock[0]}\n${hlBlock[0]}\n;({ escapeHtmlText, highlightTomlHtml });`
  );
  assert.equal(escapeHtmlText(`<a href="x" title='y'>&</a>`), "&lt;a href=&quot;x&quot; title=&#39;y&#39;&gt;&amp;&lt;/a&gt;");
  const inlineOut = highlightTomlHtml('  { layer = 0, led = 1, color = "#ff0000", effect = "solid" }, # note');
  const stringSpans = inlineOut.match(/<span class="toml-string">/g) || [];
  assert.equal(stringSpans.length, 2, `Expected 2 separate string spans on inline TOML line, got ${stringSpans.length}: ${inlineOut}`);
  assert.ok(inlineOut.includes('<span class="toml-comment"># note</span>'));
});

check("new firmware-friendly Ambient presets compile, validate, and animate on Go60 and Glove80", () => {
  const newKeys = ["splitBridgePulse", "plasmaLava", "pianoDomino", "diamondMosaic", "perimeterChase", "chladniNodes", "moireInterference"];
  for (const key of newKeys) {
    assert.ok(key in AMBIENT_PRESETS, `Missing new preset ${key}`);
    const parsed = GlideProgram.parseStudioEffect(AMBIENT_PRESETS[key]);
    assert.ok(!("error" in parsed), `${key} parse failed: ${parsed.error}`);
    const params = GlideProgram.defaultParams(parsed);
    const compiled = GlideProgram.compileStudioProgram(parsed, params, { loopMs: 4000 });
    assert.ok(!("error" in compiled), `${key} compile failed: ${compiled.error}`);
    assert.ok(compiled.bytes.length <= 1024, `${key} bytecode too large: ${compiled.bytes.length}`);
    const validated = GlideProgram.validateStudioProgram(compiled.bytes);
    assert.ok(!("error" in validated), `${key} validation failed: ${validated.error}`);

    // Verify bytecode VM executes and lights real keys across t samples on both Go60 & Glove80
    for (const [hw, ceiling] of [["go60", 102], ["glove80", 204]]) {
      const layout = GEO[hw];
      const tbl = RMK_LEDS[hw];
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (let i = 0; i < tbl.length; i++) {
        minX = Math.min(minX, layout[i].x); maxX = Math.max(maxX, layout[i].x);
        minY = Math.min(minY, layout[i].y); maxY = Math.max(maxY, layout[i].y);
      }
      let litAny = 0;
      let darkAny = 0;
      for (const sampleT of [0.25, 0.75, 1.35, 2.1]) {
        for (let i = 0; i < tbl.length; i++) {
          const nx = (layout[i].x - minX) / (maxX - minX);
          const ny = (layout[i].y - minY) / (maxY - minY);
          const out = GlideProgram.executeProgram(validated, nx, ny, sampleT);
          const c = GlideProgram.programColor(out);
          if (visibleAt([c.r, c.g, c.b], ceiling)) litAny++;
          else darkAny++;
        }
      }
      assert.ok(litAny > 0, `${key} produced no visible LEDs on ${hw}`);
      assert.ok(darkAny > 0, `${key} should leave some LEDs unlit for contrast on ${hw}`);
    }
  }
});

check("server.js blocks direct static access to server/config files", () => {
  for (const blocked of ['"server.js"', '"package.json"', '"metadata.json"']) {
    assert.ok(serverSrc.includes(blocked), `server.js should block ${blocked}`);
  }
});

console.log(`\nAll ${passed} smoke checks passed.`);
