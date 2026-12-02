import { describe, expect, it } from "vitest";
import {
  breathingLights,
  defaultParams,
  lightAt,
  loopPeriodMs,
  parseStudioEffect,
  playPeriodMs,
  renderStudio,
  stillLights,
  studioColor,
  type StudioEffect,
  type StudioKey,
} from "./studio";

const WAVE = `// LABEL: Wave
/*CONFIG
{"speed": {"type": "slider", "min": 1, "max": 10, "value": 2}, "color": {"type": "color", "value": "#0066cc"}}
CONFIG*/
let wave = Math.sin(nx * 6.283 - t * params.speed * 3.1416);
let hex = params.color.replace('#','');
let r = parseInt(hex.substring(0,2), 16), g = parseInt(hex.substring(2,4), 16), b = parseInt(hex.substring(4,6), 16);
return \`rgba(\${r}, \${g}, \${b}, \${(wave + 1.0) / 2.0})\`;`;

const keys: StudioKey[] = [0, 0.25, 0.5, 0.75].map((nx, led) => ({ led, nx, ny: 0.5 }));

function wave(): StudioEffect {
  const effect = parseStudioEffect(WAVE);
  if ("error" in effect) throw new Error(effect.error);
  return effect;
}

describe("parseStudioEffect", () => {
  it("reads the label, the settings and the code", () => {
    const effect = wave();
    expect(effect.label).toBe("Wave");
    expect(defaultParams(effect)).toEqual({ speed: 2, color: "#0066cc" });
    expect(effect.body).not.toContain("CONFIG");
  });

  it("turns away reactive effects and text that is no effect", () => {
    expect(parseStudioEffect("const r = reactive.nearest; return 'red';")).toHaveProperty("error");
    expect(parseStudioEffect("hello")).toHaveProperty("error");
    // The RMK tab's TOML is named for what it is, not reported as missing code.
    const scene = '# RGB Lighting Studio -> RMK: "Rainbow"\n[[lighting.scene]]\nlayer = 0\nled = 26  # =\ncolor = "#ff0000"\n';
    expect(parseStudioEffect(scene)).toEqual({ error: expect.stringContaining("TOML from RGB Studio's RMK tab") });
    expect(parseStudioEffect("[lighting.effects]\neffect = \"Rain\"\n")).toEqual({ error: expect.stringContaining("TOML from RGB Studio's RMK tab") });
    expect(parseStudioEffect("hello")).toEqual({ error: expect.stringContaining("There is no effect here") });
    expect(parseStudioEffect("/*CONFIG {oops CONFIG*/ return 'red';")).toHaveProperty("error");
  });
});

describe("studioColor", () => {
  it("reads Studio's colours over an unlit LED", () => {
    expect(studioColor("#ff8000")).toEqual({ r: 255, g: 128, b: 0 });
    expect(studioColor("rgba(255, 0, 0, 0.5)")).toEqual({ r: 128, g: 0, b: 0 });
    expect(studioColor("hsl(120, 100%, 50%)")).toEqual({ r: 0, g: 255, b: 0 });
    expect(studioColor("rgb(0 0 255 / 50%)")).toEqual({ r: 0, g: 0, b: 128 });
    expect(studioColor("white")).toEqual({ r: 255, g: 255, b: 255 });
    expect(studioColor("transparent")).toEqual({ r: 0, g: 0, b: 0 });
    expect(studioColor(null)).toEqual({ r: 0, g: 0, b: 0 });
  });
});

describe("turning an effect into stored lights", () => {
  const effect = wave();
  const params = defaultParams(effect);
  // speed 2 → one cycle per second.
  const frameMs = 50;
  const frames = renderStudio(effect, params, keys, Array.from({ length: 80 }, (_, i) => (i * frameMs) / 1000));

  it("finds how long the effect takes to repeat", () => {
    expect(loopPeriodMs(frames, frameMs)).toBe(1000);
  });

  it("has no loop for an effect that never comes back", () => {
    const drifting = renderStudio({ label: null, controls: {}, body: "return `hsl(0, 0%, ${Math.min(100, t * 50)}%)`;" }, {}, keys, Array.from({ length: 40 }, (_, i) => i * 0.05));
    expect(loopPeriodMs(drifting, frameMs)).toBeNull();
  });

  it("lets each key breathe with its peak where the wave's is, close to the effect", () => {
    const loop = frames.slice(0, 20);
    const { cells, fidelity } = breathingLights(keys, loop, 1000);
    expect(cells).toHaveLength(4);
    const phases = cells.map((cell) => ("Breathe" in cell.effect ? cell.effect.Breathe.phase_ms : -1));
    // The wave moves right: a key a quarter of the board along peaks a quarter
    // of a loop later, so its phase is a quarter of a loop smaller.
    expect((phases[0] - phases[1] + 1000) % 1000).toBeCloseTo(250, -1.5);
    expect(fidelity).toBeGreaterThan(0.9);
    const peak = cells[0].effect;
    const brightest = Math.max(...loop.map((_, i) => lightAt(peak, i * 50).b));
    expect(brightest).toBeGreaterThan(190);
  });

  it("stores a still frame as solid colours, leaving dark keys unlit", () => {
    const still = stillLights(keys, [{ r: 10, g: 20, b: 30 }, { r: 0, g: 0, b: 2 }, { r: 255, g: 0, b: 0 }, { r: 0, g: 0, b: 0 }]);
    expect(still.cells.map((cell) => cell.led)).toEqual([0, 2]);
    expect(still.fidelity).toBeGreaterThan(0.99);
  });
});

describe("fitting lights a layer can store", () => {
  const frameMs = 50;
  const times = (count: number, periodMs: number) => Array.from({ length: count }, (_, i) => (i * periodMs) / count / 1000);
  const run = (body: string, params = {}) => ({ label: null, controls: {}, body, params });
  const shape = (cell: { effect: unknown }) => Object.keys(cell.effect as object)[0];

  it("rounds a found loop to a multiple of 60 ms only when that barely moves it", () => {
    expect(playPeriodMs(5000)).toBe(4980);
    expect(playPeriodMs(1000)).toBe(1000);
    expect(playPeriodMs(250)).toBe(250);
    expect(playPeriodMs(3000)).toBe(3000);
  });

  it("blinks a key that a narrow pulse crosses, where a breathe would smear it", () => {
    // A bar sweeps across the board once per loop: each key is lit for a tenth of it.
    const sweep = `const d = fmod(t - nx, 1.0); return d >= 0.0 && d < 0.1 ? 'white' : 'transparent';`;
    const eff = run(sweep);
    const loop = renderStudio(eff as StudioEffect, {}, keys, times(60, 1000));
    const { cells, fidelity, kept } = breathingLights(keys, loop, 1000);
    expect(cells.map(shape)).toEqual(["Blink", "Blink", "Blink", "Blink"]);
    expect(kept).toBeGreaterThan(0.7);
    expect(fidelity).toBeGreaterThan(0.95);
  });

  it("gives a key its own shorter period when its pattern repeats within the loop", () => {
    // A 1 Hz flash travelling along the board, in a 3 s loop: every key repeats three times.
    const flashes = `return \`rgba(255, 80, 0, \${Math.max(0, Math.sin((t - nx * 0.1) * 6.2832))})\`;`;
    const loop = renderStudio(run(flashes) as StudioEffect, {}, keys, times(60, 3000));
    const { cells, kept } = breathingLights(keys, loop, 3000);
    const periods = cells.map((cell) => {
      const light = (cell.effect as Record<string, { period_ms?: number }>)[shape(cell)];
      return light.period_ms;
    });
    expect(periods).toEqual([1000, 1000, 1000, 1000]);
    expect(kept).toBeGreaterThan(0.6);
  });

  it("keeps a key that barely changes as one steady colour", () => {
    const loop = renderStudio(run(`return 'rgb(40, 80, 120)';`) as StudioEffect, {}, keys, times(20, 1000));
    const { cells } = breathingLights(keys, loop, 1000);
    expect(cells.map(shape)).toEqual(["Solid", "Solid", "Solid", "Solid"]);
  });

  it("reports how much of the effect's light is kept, separately from the plain colour difference", () => {
    const loop = renderStudio(wave(), defaultParams(wave()), keys, Array.from({ length: 20 }, (_, i) => (i * frameMs) / 1000));
    const { kept, fidelity } = breathingLights(keys, loop, 1000);
    expect(kept).toBeGreaterThan(0.7);
    expect(kept).toBeLessThan(fidelity);
  });

  it("plays the lights over the rounded loop, so repeats divide it", () => {
    const loop = renderStudio(run(`return \`rgba(255, 0, 0, \${Math.max(0, Math.sin(t * 6.2832 * 3.0 / 5.0))})\`;`) as StudioEffect, {}, keys, times(60, 5000));
    const { cells } = breathingLights(keys, loop, 5000);
    const periods = new Set(cells.map((cell) => (cell.effect as Record<string, { period_ms: number }>)[shape(cell)].period_ms));
    expect([...periods].every((p) => 4980 % p === 0)).toBe(true);
  });
});
