/* ============================================================
   EFFECTS LIBRARY — Ambient + Reactive shader presets
   ------------------------------------------------------------
   AMBIENT_PRESETS  : continuous, time-based effects.
                       signature: function(nx, ny, t, params)

   REACTIVE_PRESETS  : keypress-triggered effects.
                       signature: function(nx, ny, t, params, reactive)

   `reactive` shape (per key, per frame):
     {
       held:    boolean            // true if THIS key is currently held down
       unit:    number             // size of ONE key in `dist` units (for key-sized thresholds)
       count:   number             // how many presses are still active
       nearest: Press | null       // the press this call is about (see MODE below)
       presses: [Press, ...]       // MODE combined: ALL active presses, nearest-first
     }
     Press = { dist, age, dx, dy, down, releaseAge }
     - dist: distance from this key's centre to the pressed key's centre. dist/dx/dy all
             share ONE scale (1.0 = full keyboard width), so rings are true circles
     - age:  seconds since that key was pressed (grows every frame)
     - dx/dy: signed offset (this key minus the press origin), for directional FX
     - down: true while the pressed key is still held
     - releaseAge: seconds since release, or null while held (fade out AFTER release)

   HOW A REACTIVE PRESET IS RUN
     default (perPress): the function is called once per active press and the results are
                         layered, newest on top -> fast typing gives overlapping ripples.
                         Write it as if there were exactly one press: use `reactive.nearest`.
     `// MODE: combined`  as a line of the preset: called once per key with every press in
                         `reactive.presses` (chords, lightning between keys).
     `// MAX_AGE: 6`     optional line: how many seconds presses are remembered. Otherwise the
                         longest duration-like slider (duration, releaseDuration, ...) is used.

   Both preset types return a CSS color string, or 'transparent'/null
   to leave the key unlit (so the layer underneath can show through).

   This file depends on nothing and must be loaded before the main
   engine script.
   ============================================================ */

const hexToRgb = `let hex = params.color.replace('#',''); let r = parseInt(hex.substring(0,2), 16), g = parseInt(hex.substring(2,4), 16), b = parseInt(hex.substring(4,6), 16);`;

// --- AMBIENT PRESETS (unchanged from the original engine) ---
const AMBIENT_PRESETS = {
    // RAINBOW
    rainbowFast: `// LABEL: 🌈 Fast Directional Rainbow
/*CONFIG\n{"speed": {"type": "slider", "min": 0.1, "max": 10, "value": 2.8, "step": 0.1},\n "direction": {"type": "select", "options": {"Left \u2192 Right": 1.0, "Right \u2190 Left": 2.0, "Inward \u2192\u2190": 3.0, "Outward \u2190\u2192": 4.0}, "value": 1.0}}\nCONFIG*/\nlet pos = nx; if (params.direction == 2.0) pos = 1.0 - nx; else if (params.direction == 3.0) pos = Math.abs(nx - 0.5) * 2.0; else if (params.direction == 4.0) pos = 1.0 - (Math.abs(nx - 0.5) * 2.0);\nconst hue = fmod((pos * 380.0 + t * params.speed * 55.0), 360.0);\nreturn \`hsl(\${hue}, 100%, 50%)\`;`,
    rainbowSlick: `// LABEL: 🌈 Prismatic Slick
/*CONFIG\n{"speed": {"type": "slider", "min": 10, "max": 100, "value": 60, "step": 1}, "spread": {"type": "slider", "min": 1, "max": 10, "value": 4, "step": 0.5}}\nCONFIG*/\nconst mirrorX = Math.abs(nx - 0.5) * 2.0; \nconst flow = Math.sin(mirrorX * params.spread - ny * 3.0 + t * 2.5);\nreturn \`hsl(\${fmod((mirrorX * 180.0 + flow * 45.0 + t * params.speed), 360.0)}, 100%, \${45.0 + Math.sin(flow * 3.0) * 15.0}%)\`;`,

    // DYNAMIC ELEMENTS
    worm: `// LABEL: 🐛 Animated Sine Worm
/*CONFIG\n{\n  "speed": { "type": "slider", "min": 0.1, "max": 10, "value": 2.0, "step": 0.1 },\n  "thickness": { "type": "slider", "min": 0.01, "max": 0.3, "value": 0.08, "step": 0.01 },\n  "glow": { "type": "slider", "min": 0.0, "max": 1.0, "value": 0.6, "step": 0.05 },\n  "color": { "type": "color", "value": "#cc5533" }\n}\nCONFIG*/\nlet wave = 0.5 + 0.25 * Math.sin((nx * 6.0) + (t * params.speed));\nlet dist = Math.abs(ny - wave);\nfunction smoothstep(e0, e1, x) { let val = Math.max(0.0, Math.min(1.0, (x - e0) / (e1 - e0))); return val * val * (3.0 - 2.0 * val); }\nlet body = smoothstep(params.thickness, 0.0, dist);\nlet halo = smoothstep(params.thickness + 0.1, params.thickness, dist) * params.glow;\nlet intensity = Math.max(body, halo);\nif (intensity < 0.01) return 'rgba(0,0,0,1)';\n${hexToRgb}\nreturn \`rgb(\${r}, \${g}, \${b}, \${intensity})\`;`,
    ocean: `// LABEL: 🌊 Directional Ocean Waves
/*CONFIG\n{"speed": {"type": "slider", "min": 1, "max": 10, "value": 3}, "color": {"type": "color", "value": "#0066cc"}, "direction": {"type": "select", "options": {"\u2190 Left": -1.0, "\u2192 Right": 1.0, "\u2191 Up": -2.0, "\u2193 Down": 2.0}, "value": -1.0}}\nCONFIG*/\nlet phase = Math.abs(params.direction) == 1.0 ? nx * 8.0 * params.direction : ny * 8.0 * (params.direction > 0.0 ? 1.0 : -1.0);\nlet wave = Math.sin(phase - t * params.speed);\n${hexToRgb}\nreturn \`rgba(\${r}, \${g}, \${b}, \${(wave + 1.0) / 2.0})\`;`,
    heartbeat: `// LABEL: ❤️ Pulse Heartbeat
/*CONFIG\n{"bpm": {"type": "slider", "min": 30, "max": 180, "value": 72}, "color": {"type": "color", "value": "#ff0000"}}\nCONFIG*/\nconst beatFreq = params.bpm / 60.0;\nlet heartbeat = Math.pow(Math.sin(t * beatFreq * Math.PI) * 0.5 + 0.5, 4.0);\nheartbeat = Math.max(heartbeat, Math.max(0.0, Math.sin(t * beatFreq * Math.PI - 0.6) * 0.6) * 0.7);\n${hexToRgb}\nreturn \`rgba(\${r}, \${g}, \${b}, \${heartbeat * 0.85 + Math.sin(nx * 8.0 + ny * 6.0 + t * 1.5) * 0.08})\`;`,
    ripple: `// LABEL: 💧 Water Ripple
/*CONFIG\n{"speed": {"type": "slider", "min": 1, "max": 15, "value": 5}, "color": {"type": "color", "value": "#0099ff"}}\nCONFIG*/\nlet wave = Math.sin(Math.sqrt(Math.pow(nx - 0.5, 2.0) + Math.pow(ny - 0.5, 2.0)) * 20.0 - t * params.speed);\n${hexToRgb} return \`rgba(\${r}, \${g}, \${b}, \${(wave + 1.0) / 2.0})\`;`,
    fire: `// LABEL: 🔥 Campfire
/*CONFIG\n{"speed": {"type": "slider", "min": 1, "max": 15, "value": 8}, "intensity": {"type": "slider", "min": 0.1, "max": 1.0, "value": 0.3, "step": 0.05}}\nCONFIG*/\nlet noise = Math.sin(nx*20.0 + ny*50.0 - t*params.speed) * Math.cos(nx*15.0 - t*(params.speed/2.0));\nlet heat = (1.0 - ny) + noise * params.intensity;\nreturn \`rgb(\${Math.min(255.0, heat * 300.0)}, \${Math.min(255.0, heat * 150.0 - 50.0)}, \${Math.min(255.0, heat * 50.0 - 100.0)})\`;`,

    // TECH & AUDIO REACT
    eqBands: `// LABEL: 📊 Harmonic EQ Analyzer
/*CONFIG\n{"speed": {"type": "slider", "min": 0.5, "max": 3, "value": 1.0, "step": 0.1}, "hueBase": {"type": "slider", "min": 0, "max": 360, "value": 120}}\nCONFIG*/\nconst bands = 16.0; const bandId = Math.floor(nx * bands);\nconst isGap = (fmod(nx * bands, 1.0) < 0.15) ? 1.0 : 0.0;\nconst beat1 = Math.sin(bandId * 12.9898 + t * (8.0 * params.speed));\nconst beat2 = Math.sin(bandId * 78.233 + t * (14.0 * params.speed));\nconst barHeight = (beat1 + beat2) * 0.2 + 0.4;\nconst yPos = 1.0 - ny;\nconst inBar = (yPos <= barHeight) ? 1.0 : 0.0;\nconst peakPos = barHeight + 0.1 - (fmod((t * 2.0 + bandId * 0.1), 0.15));\nconst isPeakDot = (yPos > barHeight && Math.abs(yPos - peakPos) < 0.05) ? 1.0 : 0.0;\nconst h = fmod((params.hueBase - (yPos * 140.0)), 360.0);\nlet l = 0.0; if (isGap == 0.0) { if (inBar == 1.0) l = 50.0; else if (isPeakDot == 1.0) l = 60.0; }\nreturn \`hsl(\${h}, 100%, \${l}%)\`;`,
    synthwave: `// LABEL: 🕶️ Synthwave Cascade
/*CONFIG\n{"speed": {"type": "slider", "min": 1, "max": 10, "value": 4}, "hueBase": {"type": "slider", "min": 0, "max": 360, "value": 240}}\nCONFIG*/\nconst centerDist = nx - 0.5; const dir = centerDist < 0.0 ? -1.0 : 1.0;\nconst cascade = Math.sin(ny * 6.0 + Math.abs(centerDist) * 5.0 - t * params.speed);\nif (Math.sin(nx * 123.4 + ny * 456.7 + t * 42.0) > 0.96 && cascade > 0.6) return 'white';\nreturn \`hsl(\${fmod((params.hueBase + Math.sin(ny * 3.0 + t * 1.5) * 60.0 + dir * 15.0), 360.0)}, 100%, \${cascade > 0.1 ? 50.0 + cascade * 25.0 : 8.0}%)\`;`,

    // SPLIT / ERGO
    splitIgnition: `// LABEL: 🚀 Dual-Core Ignition Wave
/*CONFIG\n{"speed": {"type": "slider", "min": 0.1, "max": 3, "value": 0.8, "step": 0.1}, "baseHue": {"type": "slider", "min": 0, "max": 360, "value": 230}}\nCONFIG*/\nconst dist = Math.min(Math.sqrt(Math.pow(nx-0.25, 2.0) + Math.pow(ny-0.5, 2.0)), Math.sqrt(Math.pow(nx-0.75, 2.0) + Math.pow(ny-0.5, 2.0)));\nconst waveFront = t * params.speed;\nconst flare = Math.pow(Math.max(0.0, 1.0 - (Math.abs(dist - waveFront) / 0.15)), 3.0);\nconst h = params.baseHue + Math.sin(Math.abs(nx - 0.5) * 8.0 - t * 1.5) * 50.0;\nlet l = ((waveFront > dist ? 1.0 : 0.0) * (35.0 + Math.sin(dist * 12.0 - t * 3.0) * 10.0)) + (flare * 80.0);\nreturn \`hsl(\${fmod(h, 360.0)}, 100%, \${Math.min(100.0, Math.max(0.0, l))}%) \`;`,
    dualRadar: `// LABEL: 📡 Dual-Core Radar Ping
/*CONFIG\n{"speed": {"type": "slider", "min": 0.1, "max": 3, "value": 0.6, "step": 0.1}, "hue": {"type": "slider", "min": 0, "max": 360, "value": 160}}\nCONFIG*/\nlet dx = nx - (nx < 0.5 ? 0.25 : 0.75); let dy = ny - 0.5;\nconst dist = Math.sqrt(dx * dx + dy * dy);\nconst sweep = fmod(((Math.atan2(dy, dx) + Math.PI) / (Math.PI * 2.0) - t * params.speed + 1000.0), 1.0);\nconst l = 2.0 + (Math.pow(sweep, 3.0) * 45.0) + (Math.pow(Math.max(0.0, 1.0 - Math.abs(dist - fmod((t * 1.2), 1.5)) * 10.0), 2.0) * 50.0);\nreturn \`hsl(\${params.hue}, 100%, \${Math.min(100.0, Math.max(0.0, l))}%)\`;`,
    vLaser: `// LABEL: 🤺 V-Field Laser Sweep
/*CONFIG\n{"speed": {"type": "slider", "min": 0.5, "max": 5, "value": 1.8, "step": 0.1}, "hue": {"type": "slider", "min": 0, "max": 360, "value": 180}}\nCONFIG*/\nconst dist = Math.abs((Math.abs(nx - 0.5) * 1.5 + ny) - fmod((t * params.speed), 3.0));\nconst laserIntensity = Math.pow(Math.max(0.0, 1.0 - (dist / 0.08)), 4.0);\nconst gridMesh = Math.max(0.0, Math.sin(nx * 50.0) * Math.sin(ny * 50.0));\nreturn \`hsl(\${params.hue - (laserIntensity * 60.0)}, 100%, \${Math.min(100.0, 2.0 + (gridMesh * 8.0) + (laserIntensity * 85.0))}%)\`;`,

    // SCANNERS & SWEEPS
    cylon: `// LABEL: 🤖 Cylon Eye Scanner
/*CONFIG\n{"speed": {"type": "slider", "min": 1, "max": 10, "value": 4, "step": 0.1}, "color": {"type": "color", "value": "#ff0000"}, "axis": {"type": "select", "options": {"Horizontal": 1.0, "Vertical": 2.0}, "value": 1.0}}\nCONFIG*/\nlet scanPos = (Math.sin(t * params.speed) + 1.0) / 2.0;\nlet intensity = Math.max(0.0, 1.0 - Math.abs((params.axis == 1.0 ? nx : ny) - scanPos) * 8.0);\n${hexToRgb}\nreturn \`rgba(\${r}, \${g}, \${b}, \${intensity})\`;`,
    radar: `// LABEL: 🛰️ Radar Sweep
/*CONFIG\n{"speed": {"type": "slider", "min": 1, "max": 10, "value": 3}, "color": {"type": "color", "value": "#00ff64"}}\nCONFIG*/\nlet diff = Math.atan2(ny - 0.5, nx - 0.5) - (fmod((t * params.speed), (Math.PI * 2.0)) - Math.PI);\nif (diff < 0.0) diff += Math.PI * 2.0;\n${hexToRgb}\nreturn \`rgba(\${r}, \${g}, \${b}, \${diff < 1.0 ? 1.0 - diff : 0.0})\`;`,
    energyBeam: `// LABEL: 🔫 Energy Beam
/*CONFIG\n{"speed": {"type": "slider", "min": 0.5, "max": 5, "value": 1.5, "step": 0.1}, "color": {"type": "color", "value": "#ff0000"}}\nCONFIG*/\nlet scanPos = Math.pow((Math.sin(t * params.speed) + 1.0) / 2.0, 0.6);\nlet dx = nx - scanPos; let dy = ny - 0.5;\nlet dist = Math.sqrt(dx * dx + dy * dy);\nlet intensity = Math.max(0.0, Math.min(1.0, (Math.exp(-dx * dx * 80.0) * 1.5 + Math.exp(-dist * 10.0) * 0.5) * (0.85 + 0.15 * Math.sin(t * 2.0))));\n${hexToRgb}\nreturn \`rgba(\${r}, \${g}, \${b}, \${intensity})\`;`,
    needleH: `// LABEL: ➖ Horizontal Needle
/*CONFIG\n{"speed": {"type": "slider", "min": 1, "max": 10, "value": 2.8, "step": 0.1}, "hue": {"type": "slider", "min": 0, "max": 360, "value": 200}}\nCONFIG*/\nconst sweep = fmod((t * params.speed), 2.0);\nconst dist = Math.abs(nx - (sweep < 1.0 ? sweep : 2.0 - sweep) + ny * 0.08);\nconst core = Math.exp(-dist * 38.0);\nconst intensity = core * 1.0 + Math.exp(-dist * 9.5) * 0.65 * (Math.sin(t * 6.5) * 0.07 + 0.93);\nreturn \`hsl(\${params.hue}, 100%, \${Math.min(100.0, intensity * 50.0 + core * 50.0)}%)\`;`,
    needleV: `// LABEL: │ Vertical Needle
/*CONFIG\n{"speed": {"type": "slider", "min": 1, "max": 10, "value": 3.1, "step": 0.1}, "hue": {"type": "slider", "min": 0, "max": 360, "value": 280}}\nCONFIG*/\nconst sweep = fmod((t * params.speed), 2.0);\nconst dist = Math.abs(ny - (sweep < 1.0 ? sweep : 2.0 - sweep) + nx * 0.07);\nconst core = Math.exp(-dist * 42.0);\nconst intensity = core * 1.1 + Math.exp(-dist * 11.5) * 0.68 * (Math.sin(t * 7.2) * 0.08 + 0.92);\nreturn \`hsl(\${params.hue}, 100%, \${Math.min(100.0, intensity * 50.0 + core * 50.0)}%)\`;`,

    // COSMIC
    starry: `// LABEL: ✨ Starry Night
/*CONFIG\n{"speed": {"type": "slider", "min": 1, "max": 10, "value": 3}, "density": {"type": "slider", "min": 0.90, "max": 0.99, "value": 0.95, "step": 0.01}}\nCONFIG*/\nlet rand = Math.sin(nx * 12.98 + ny * 78.23) * 43758.54;\nif (Math.sin(t * params.speed + (rand - Math.floor(rand)) * 100.0) > params.density) return 'white';\nreturn 'transparent';`,
    nebula: `// LABEL: 🌌 Nebula Supernova
/*CONFIG\n{"speed": {"type": "slider", "min": 0.5, "max": 5, "value": 2.0, "step": 0.1}, "hueOffset": {"type": "slider", "min": 0, "max": 360, "value": 0}}\nCONFIG*/\nlet dx = nx - 0.5; let dy = ny - 0.5;\nlet dist = Math.sqrt(dx*dx + dy*dy);\nlet spiral = Math.sin(Math.atan2(dy, dx) * 3.0 + t * params.speed + dist * 5.0);\nreturn \`hsl(\${fmod((t * 20.0 + dist * 100.0 + params.hueOffset), 360.0)}, 100%, \${Math.min(100.0, (5.0 / (dist + 0.1)) + spiral * 30.0)}%)\`;`,
    aurora: `// LABEL: 🧊 Aurora Borealis
/*CONFIG\n{"speed": {"type": "slider", "min": 0.5, "max": 5, "value": 1.0, "step": 0.1}, "hue": {"type": "slider", "min": 0, "max": 360, "value": 180}}\nCONFIG*/\nlet wave = Math.sin(nx * 4.0 + t * params.speed) * 0.2;\nlet band = Math.max(0.0, 1.0 - Math.abs(ny - 0.5 - wave) * 3.0);\nreturn \`hsl(\${params.hue}, 100%, \${band * 50.0}%)\`;`,

    // RMK PaletteFX look-alike (parameter names and defaults follow the Rain effect in moergo-config)
    rmkRain: `// LABEL: 🌧️ RMK Rain
/*CONFIG
{"drops": {"type": "slider", "min": 1, "max": 12, "value": 6, "step": 1},
 "rainHue": {"type": "slider", "min": 0, "max": 255, "value": 172, "step": 1},
 "spawn": {"type": "slider", "min": 5, "max": 100, "value": 30, "step": 1},
 "trail": {"type": "slider", "min": 16, "max": 255, "value": 128, "step": 1},
 "width": {"type": "slider", "min": 4, "max": 64, "value": 14, "step": 1}}
CONFIG*/
const col = Math.floor(nx * 17.0);
const r1 = fmod(Math.abs(Math.sin(col * 12.9898 + 1.0)) * 43758.5453, 1.0);
const r2 = fmod(Math.abs(Math.sin(col * 78.233 + 7.0)) * 24634.6345, 1.0);
if (r1 > params.drops / 12.0) return 'transparent';
const tl = 0.1 + params.trail / 255.0 * 0.6;
const head = fmod(t * (0.35 + r2 * 0.45) + r2 * 7.0, (1.0 + tl) * (1.0 + params.spawn / 40.0));
const d = head - ny;
if (d < 0.0 || d > tl) return 'transparent';
const l = 8.0 + 47.0 * (1.0 - d / tl) + 30.0 * Math.max(0.0, 1.0 - d / (params.width / 200.0));
const hue = params.rainHue * 360.0 / 255.0;
return \`hsl(\${hue}, 100%, \${Math.min(100.0, l)}%)\`;`,

    rmkVortex: `// LABEL: 🌀 RMK Vortex
/*CONFIG
{"speed": {"type": "slider", "min": 0.2, "max": 4.0, "value": 1.2, "step": 0.1},
 "swirl": {"type": "slider", "min": 0.5, "max": 6.0, "value": 2.5, "step": 0.1},
 "hueOffset": {"type": "slider", "min": 0, "max": 360, "value": 210, "step": 5}}
CONFIG*/
const dx = nx - 0.5;
const dy = ny - 0.5;
const dist = Math.sqrt(dx * dx + dy * dy);
const angle = Math.atan2(dy, dx);
const spin = (angle + Math.PI) / (Math.PI * 2.0) + dist * params.swirl - t * params.speed * 0.25;
const arm = 0.5 + 0.5 * Math.sin(spin * Math.PI * 4.0);
const hue = fmod(params.hueOffset + spin * 180.0 + 360.0, 360.0);
const light = Math.min(60.0, Math.max(0.0, arm * arm * (1.0 - dist * 0.35) * 58.0));
return \`hsl(\${hue}, 100%, \${light}%)\`;`,

    // SPLIT / GEOMETRIC / MUSICAL (firmware-friendly additions)
    splitBridgePulse: `// LABEL: 🌉 Split Bridge Pulse
/*CONFIG
{"speed": {"type": "slider", "min": 0.3, "max": 3.0, "value": 1.1, "step": 0.1},
 "tail": {"type": "slider", "min": 0.08, "max": 0.45, "value": 0.22, "step": 0.02},
 "hueA": {"type": "slider", "min": 0, "max": 360, "value": 185, "step": 5},
 "hueB": {"type": "slider", "min": 0, "max": 360, "value": 325, "step": 5}}
CONFIG*/
const cycle = fmod(t * params.speed, 2.0);
const goingRight = cycle < 1.0;
const head = goingRight ? cycle : 2.0 - cycle;
const dir = goingRight ? 1.0 : -1.0;
const behind = (head - nx) * dir;
const arcY = 0.5 + 0.28 * Math.sin(nx * Math.PI * 2.0) * dir;
const dy = Math.abs(ny - arcY);
if (behind < -0.04 || behind > params.tail || dy > 0.38) return 'transparent';
const along = behind < 0.0 ? 1.0 + behind / 0.04 : 1.0 - behind / params.tail;
const band = Math.max(0.0, 1.0 - dy / 0.38);
const intensity = along * along * band;
if (intensity < 0.04) return 'transparent';
const gapBoost = Math.exp(-Math.pow((nx - 0.5) / 0.14, 2.0)) * 0.35;
const hue = goingRight ? params.hueA : params.hueB;
const light = Math.min(82.0, 22.0 + intensity * 48.0 + gapBoost * intensity * 40.0);
return \`hsl(\${hue}, 100%, \${light}%)\`;`,

    plasmaLava: `// LABEL: 🫧 Plasma Lava
/*CONFIG
{"speed": {"type": "slider", "min": 0.2, "max": 3.0, "value": 0.9, "step": 0.1},
 "scale": {"type": "slider", "min": 1.0, "max": 5.0, "value": 2.6, "step": 0.1},
 "hueA": {"type": "slider", "min": 0, "max": 360, "value": 180, "step": 5},
 "hueB": {"type": "slider", "min": 0, "max": 360, "value": 300, "step": 5}}
CONFIG*/
const s = params.scale;
const u = t * params.speed;
const v = Math.sin(nx * s * 2.2 + u) + Math.sin(ny * s * 2.7 - u * 0.7) + Math.sin((nx * 1.6 + ny * 1.9) * s + u * 0.5) + Math.sin((nx * 2.1 - ny * 1.4) * s - u * 0.9);
const m = 0.5 + 0.125 * v;
const ridge = Math.abs(m - 0.5) * 2.0;
if (ridge < 0.18) return 'transparent';
const dh = fmod(params.hueB - params.hueA + 540.0, 360.0) - 180.0;
const hue = fmod(params.hueA + dh * m + 360.0, 360.0);
const light = Math.min(62.0, 22.0 + ridge * 34.0);
return \`hsl(\${hue}, 100%, \${light}%)\`;`,

    pianoDomino: `// LABEL: 🎹 Piano Domino
/*CONFIG
{"speed": {"type": "slider", "min": 0.5, "max": 4.0, "value": 1.6, "step": 0.1},
 "notes": {"type": "slider", "min": 1, "max": 4, "value": 2, "step": 1},
 "hue": {"type": "slider", "min": 0, "max": 360, "value": 145, "step": 5},
 "spread": {"type": "slider", "min": 0, "max": 180, "value": 90, "step": 5}}
CONFIG*/
const cx = Math.floor(nx * 14.0);
const cy = Math.floor(ny * 5.0);
const beat = t * params.speed;
const step = Math.floor(beat);
const frac = beat - step;
let best = 0.0;
let bestHue = params.hue;
for (let j = 0.0; j < 2.0; j += 1.0) {
  const st = fmod(step - j + 64.0, 64.0);
  const decay = Math.max(0.0, 1.0 - (j * 0.5 + frac * 0.55));
  for (let k = 0.0; k < 4.0; k += 1.0) {
    if (k >= params.notes) break;
    const tx = Math.floor(fmod(Math.abs(Math.sin((st + k * 7.3) * 12.9898) * 43758.5453), 14.0));
    const ty = Math.floor(fmod(Math.abs(Math.sin((st + k * 19.1) * 78.233) * 24634.6345), 5.0));
    if (cx == tx && cy == ty && decay > best) {
      best = decay;
      bestHue = fmod(params.hue + (tx / 14.0) * params.spread, 360.0);
    }
  }
}
if (best < 0.08) return 'transparent';
return \`hsl(\${bestHue}, 100%, \${Math.min(68.0, 22.0 + best * 40.0)}%)\`;`,

    diamondMosaic: `// LABEL: 💎 Diamond Mosaic
/*CONFIG
{"speed": {"type": "slider", "min": 0.2, "max": 3.0, "value": 0.8, "step": 0.1},
 "tiles": {"type": "slider", "min": 2, "max": 8, "value": 4, "step": 0.5},
 "hueA": {"type": "slider", "min": 0, "max": 360, "value": 38, "step": 5},
 "hueB": {"type": "slider", "min": 0, "max": 360, "value": 205, "step": 5}}
CONFIG*/
const u = nx * params.tiles + ny * params.tiles * 0.65;
const v = nx * params.tiles - ny * params.tiles * 0.65;
const iu = Math.floor(u);
const iv = Math.floor(v);
const d = Math.abs(u - iu - 0.5) + Math.abs(v - iv - 0.5);
const parity = Math.abs(fmod(iu + iv, 2.0));
const wave = 0.5 + 0.5 * Math.sin(t * params.speed * Math.PI * 2.0 + parity * Math.PI + (iu - iv) * 0.65);
if (d > 0.42 + wave * 0.22) return 'transparent';
const hue = parity < 0.5 ? params.hueA : params.hueB;
const light = Math.min(72.0, 22.0 + (1.0 - d) * 30.0 + wave * 18.0);
return \`hsl(\${hue}, 100%, \${light}%)\`;`,

    perimeterChase: `// LABEL: 🏁 Perimeter Chase
/*CONFIG
{"speed": {"type": "slider", "min": 0.2, "max": 3.0, "value": 0.9, "step": 0.1},
 "tail": {"type": "slider", "min": 0.1, "max": 0.6, "value": 0.3, "step": 0.02},
 "hue": {"type": "slider", "min": 0, "max": 360, "value": 160, "step": 5},
 "mirror": {"type": "select", "options": {"Opposite": 1.0, "Synced": 2.0}, "value": 1.0}}
CONFIG*/
const isRight = nx >= 0.5 ? 1.0 : 0.0;
const hx = isRight > 0.5 ? (nx - 0.5) * 2.0 : nx * 2.0;
const cx = hx - 0.5;
const cy = ny - 0.5;
const edge = Math.max(Math.abs(cx), Math.abs(cy));
if (edge < 0.29) return 'transparent';
const ang = (Math.atan2(cy, cx) + Math.PI) / (Math.PI * 2.0);
const opposite = isRight > 0.5 && params.mirror < 1.5;
const p = fmod(t * params.speed * 0.45, 1.0);
const phase = opposite ? 1.0 - p : p;
const behind = opposite ? fmod(ang - phase + 2.0, 1.0) : fmod(phase - ang + 2.0, 1.0);
if (behind > params.tail) return 'transparent';
const fade = 1.0 - behind / params.tail;
const rim = Math.min(1.0, (edge - 0.29) / 0.16);
const light = Math.min(78.0, 22.0 + fade * fade * (34.0 + rim * 20.0));
const hue = fmod(params.hue + (opposite ? 140.0 : 0.0) + behind * 50.0, 360.0);
return \`hsl(\${hue}, 100%, \${light}%)\`;`,

    // PALETTEFX-INSPIRED MATH SERIES (inspired by Pascal Getreuer's PaletteFx style: compact scalar fields mapped across smooth HSV palettes)
    chladniNodes: `// LABEL: 🎼 Chladni Plate
/*CONFIG
{"speed": {"type": "slider", "min": 0.1, "max": 2.0, "value": 0.45, "step": 0.05},
 "mode": {"type": "slider", "min": 2, "max": 5, "value": 3, "step": 1},
 "width": {"type": "slider", "min": 0.12, "max": 0.65, "value": 0.32, "step": 0.02},
 "hueA": {"type": "slider", "min": 0, "max": 360, "value": 42, "step": 5},
 "hueB": {"type": "slider", "min": 0, "max": 360, "value": 195, "step": 5}}
CONFIG*/
const x = nx * Math.PI;
const y = ny * Math.PI;
const m = params.mode;
const n = m + 1.0;
const w = 0.5 + 0.5 * Math.sin(t * params.speed * Math.PI * 2.0);
const f1 = Math.cos(m * x) * Math.cos(n * y) - Math.cos(n * x) * Math.cos(m * y);
const f2 = Math.cos((m - 1.0) * x) * Math.cos((n + 1.0) * y) - Math.cos((n + 1.0) * x) * Math.cos((m - 1.0) * y);
const field = f1 * (1.0 - w) + f2 * w;
const dist = Math.abs(field);
if (dist > params.width) return 'transparent';
const glow = 1.0 - dist / params.width;
const dh = fmod(params.hueB - params.hueA + 540.0, 360.0) - 180.0;
const hue = fmod(params.hueA + dh * w + 360.0, 360.0);
const light = Math.min(76.0, 24.0 + glow * glow * 48.0);
return \`hsl(\${hue}, 100%, \${light}%)\`;`,

    moireInterference: `// LABEL: 🧲 Moiré Interference
/*CONFIG
{"speed": {"type": "slider", "min": 0.1, "max": 2.5, "value": 0.7, "step": 0.05},
 "freq": {"type": "slider", "min": 6, "max": 16, "value": 10, "step": 0.5},
 "hueA": {"type": "slider", "min": 0, "max": 360, "value": 280, "step": 5},
 "hueB": {"type": "slider", "min": 0, "max": 360, "value": 165, "step": 5}}
CONFIG*/
const ph = t * params.speed;
const ax = 0.28 + 0.12 * Math.cos(ph * 0.9);
const ay = 0.5 + 0.22 * Math.sin(ph * 1.1);
const bx = 0.72 + 0.12 * Math.cos(ph * 0.7 + Math.PI);
const by = 0.5 + 0.22 * Math.sin(ph * 1.3 + Math.PI * 0.5);
const d1 = Math.sqrt(Math.pow(nx - ax, 2.0) + Math.pow((ny - ay) * 0.55, 2.0));
const d2 = Math.sqrt(Math.pow(nx - bx, 2.0) + Math.pow((ny - by) * 0.55, 2.0));
const w1 = Math.cos(d1 * params.freq * 2.0 - ph * 2.2);
const w2 = Math.cos(d2 * params.freq * 2.0 - ph * 2.2);
const amp = 0.5 + 0.25 * (w1 + w2);
if (amp < 0.44) return 'transparent';
const crest = (amp - 0.44) / 0.56;
const balance = Math.max(0.0, Math.min(1.0, 0.5 + 0.5 * (w1 - w2)));
const dh = fmod(params.hueB - params.hueA + 540.0, 360.0) - 180.0;
const hue = fmod(params.hueA + dh * balance + 360.0, 360.0);
const light = Math.min(72.0, 24.0 + crest * crest * 44.0);
return \`hsl(\${hue}, 100%, \${light}%)\`;`
};

// --- REACTIVE PRESETS (new — fire from the key(s) you actually press) ---
const REACTIVE_PRESETS = {
    rippleBurst: `// LABEL: 💥 Ripple Burst
/*CONFIG
{
  "speed": { "type": "slider", "min": 1, "max": 15, "value": 6, "step": 0.5 },
  "duration": { "type": "slider", "min": 0.2, "max": 3, "value": 1.2, "step": 0.1 },
  "thickness": { "type": "slider", "min": 0.02, "max": 0.5, "value": 0.12, "step": 0.01 },
  "color": { "type": "color", "value": "#00eeff" }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const age = reactive.nearest.age;
if (age > params.duration) return 'transparent';
const progress = age / params.duration;
const ringRadius = progress * params.speed * 0.3;
const dist = reactive.nearest.dist;
const ringDist = Math.abs(dist - ringRadius);
const intensity = Math.max(0.0, 1.0 - ringDist / params.thickness) * (1.0 - progress);
if (intensity < 0.02) return 'transparent';
${hexToRgb}
return \`rgba(\${r}, \${g}, \${b}, \${intensity})\`;`,

    keyFlash: `// LABEL: ⚡ Key Flash
/*CONFIG
{
  "duration": { "type": "slider", "min": 0.1, "max": 2, "value": 0.4, "step": 0.05 },
  "spread": { "type": "slider", "min": 0.0, "max": 1.0, "value": 0.35, "step": 0.05 },
  "color": { "type": "color", "value": "#ffaa00" }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const age = reactive.nearest.age;
if (age > params.duration) return 'transparent';
const fade = 1.0 - (age / params.duration);
const falloff = Math.max(0.0, 1.0 - (reactive.nearest.dist / (params.spread + 0.001)));
const intensity = fade * falloff;
if (intensity < 0.02) return 'transparent';
${hexToRgb}
return \`rgba(\${r}, \${g}, \${b}, \${intensity})\`;`,

    pulseHold: `// LABEL: 🔴 Pulse & Hold
/*CONFIG
{
  "holdColor": { "type": "color", "value": "#ff2266" },
  "releaseDuration": { "type": "slider", "min": 0.1, "max": 2, "value": 0.6, "step": 0.05 },
  "spread": { "type": "slider", "min": 0.05, "max": 1.0, "value": 0.3, "step": 0.05 }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const p = reactive.nearest;
// Solid while the key is down, then fades out AFTER you let go (not from when you pressed).
let fade;
if (p.down) fade = 1.0;
else if (p.releaseAge < params.releaseDuration) fade = 1.0 - (p.releaseAge / params.releaseDuration);
else return 'transparent';
const hex = params.holdColor.replace('#', '');
const r = parseInt(hex.substring(0,2), 16), g = parseInt(hex.substring(2,4), 16), b = parseInt(hex.substring(4,6), 16);
const own = p.dist < reactive.unit * 0.25;
const falloff = Math.max(0.0, 1.0 - (p.dist / (params.spread + 0.001)));
const intensity = own ? fade : fade * falloff * 0.8;
if (intensity < 0.02) return 'transparent';
return \`rgba(\${r}, \${g}, \${b}, \${intensity})\`;`,


    colorSplashChord: `// LABEL: 🎨 Color Splash (Chord)
// MODE: combined
/*CONFIG
{
  "duration": { "type": "slider", "min": 0.2, "max": 3, "value": 1.0, "step": 0.1 },
  "spread": { "type": "slider", "min": 0.05, "max": 1.0, "value": 0.4, "step": 0.05 },
  "color": { "type": "color", "value": "#33ff99" }
}
CONFIG*/
if (!reactive.count) return 'transparent';
let total = 0.0;
for (const p of reactive.presses) {
  if (p.age > params.duration) continue;
  const fade = 1.0 - (p.age / params.duration);
  const falloff = Math.max(0.0, 1.0 - (p.dist / (params.spread + 0.001)));
  total += fade * falloff;
}
const intensity = Math.min(1.0, total);
if (intensity < 0.02) return 'transparent';
${hexToRgb}
return \`rgba(\${r}, \${g}, \${b}, \${intensity})\`;`,

    sparkTrail: `// LABEL: ✨ Spark Trail
/*CONFIG
{
  "duration": { "type": "slider", "min": 0.1, "max": 2, "value": 0.5, "step": 0.05 },
  "length": { "type": "slider", "min": 0.1, "max": 2, "value": 0.6, "step": 0.05 },
  "hue": { "type": "slider", "min": 0, "max": 360, "value": 45 }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const age = reactive.nearest.age;
if (age > params.duration) return 'transparent';
const fade = 1.0 - (age / params.duration);
const streak = Math.max(0.0, 1.0 - (Math.abs(reactive.nearest.dy) / (reactive.unit * 0.6))) * Math.max(0.0, 1.0 - (Math.abs(reactive.nearest.dx) / params.length));
const intensity = fade * streak;
if (intensity < 0.02) return 'transparent';
return \`hsla(\${params.hue}, 100%, 60%, \${intensity})\`;`,

    rowColumnCross: `// LABEL: ➕ Row/Column Cross
/*CONFIG
{
  "duration": { "type": "slider", "min": 0.1, "max": 2, "value": 0.5, "step": 0.05 },
  "thickness": { "type": "slider", "min": 0.2, "max": 3, "value": 0.6, "step": 0.1 },
  "color": { "type": "color", "value": "#00ffaa" }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const age = reactive.nearest.age;
if (age > params.duration) return 'transparent';
const fade = 1.0 - (age / params.duration);
const th = params.thickness * reactive.unit; // thickness is measured in keys
const onRow = Math.abs(reactive.nearest.dy) < th;
const onCol = Math.abs(reactive.nearest.dx) < th;
if (!onRow && !onCol) return 'transparent';
const intensity = fade * (onRow && onCol ? 1.0 : 0.6);
if (intensity < 0.02) return 'transparent';
${hexToRgb}
return \`rgba(\${r}, \${g}, \${b}, \${intensity})\`;`,

    windGust: `// LABEL: 💨 Wind Gust
/*CONFIG
{
  "speed": { "type": "slider", "min": 1, "max": 10, "value": 4, "step": 0.5 },
  "duration": { "type": "slider", "min": 0.2, "max": 2, "value": 0.8, "step": 0.05 },
  "thickness": { "type": "slider", "min": 0.3, "max": 4, "value": 1.0, "step": 0.1 },
  "direction": { "type": "select", "options": {"Right \u2192": 1.0, "\u2190 Left": -1.0}, "value": 1.0 },
  "hue": { "type": "slider", "min": 0, "max": 360, "value": 200 }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const age = reactive.nearest.age;
if (age > params.duration) return 'transparent';
const dxDir = reactive.nearest.dx * params.direction;
if (dxDir < 0.0) return 'transparent';
const gustFront = age * params.speed * 0.3;
const behind = Math.max(0.0, gustFront - dxDir);
const trail = Math.min(1.0, behind / (params.speed * 0.15 + 0.01));
const vertical = Math.max(0.0, 1.0 - Math.abs(reactive.nearest.dy) / (params.thickness * reactive.unit)); // thickness in keys
const fade = 1.0 - (age / params.duration);
const intensity = trail * vertical * fade;
if (intensity < 0.02) return 'transparent';
return \`hsla(\${params.hue}, 100%, 55%, \${intensity})\`;`,

    confettiScatter: `// LABEL: 🎉 Confetti Scatter
/*CONFIG
{
  "duration": { "type": "slider", "min": 0.3, "max": 3, "value": 1.0, "step": 0.1 },
  "density": { "type": "slider", "min": 0.05, "max": 0.6, "value": 0.25, "step": 0.05 },
  "radius": { "type": "slider", "min": 0.1, "max": 1.0, "value": 0.5, "step": 0.05 }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const p = reactive.nearest;
if (p.age > params.duration || p.dist > params.radius) return 'transparent';
const seed = Math.sin((nx * 91.7 + ny * 53.3) * 1000.0) * 43758.5453;
const rand = seed - Math.floor(seed);
if (rand > params.density) return 'transparent';
const fade = 1.0 - (p.age / params.duration);
const twinkle = 0.6 + 0.4 * Math.sin(t * 20.0 + rand * 60.0);
const hue = rand * 360.0;
return \`hsla(\${hue}, 100%, 60%, \${fade * twinkle})\`;`,

    globalFlashPulse: `// LABEL: 📸 Global Flash Pulse
/*CONFIG
{
  "duration": { "type": "slider", "min": 0.05, "max": 1, "value": 0.15, "step": 0.01 },
  "color": { "type": "color", "value": "#ffffff" }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const age = reactive.nearest.age;
if (age > params.duration) return 'transparent';
const intensity = Math.pow(1.0 - (age / params.duration), 2.0);
if (intensity < 0.02) return 'transparent';
${hexToRgb}
return \`rgba(\${r}, \${g}, \${b}, \${intensity * 0.9})\`;`,

    heatMapGlow: `// LABEL: 🌡️ Heat Map Glow
/*CONFIG
{
  "duration": { "type": "slider", "min": 1, "max": 10, "value": 4, "step": 0.5 },
  "hueHot": { "type": "slider", "min": 0, "max": 360, "value": 50 },
  "hueCold": { "type": "slider", "min": 0, "max": 360, "value": 260 }
}
CONFIG*/
if (!reactive.nearest || reactive.nearest.dist > reactive.unit * 0.25) return 'transparent';
const age = reactive.nearest.age;
if (age > params.duration) return 'transparent';
const heat = 1.0 - (age / params.duration);
const hue = params.hueCold + (params.hueHot - params.hueCold) * heat;
return \`hsla(\${hue}, 100%, 55%, \${Math.pow(heat, 0.6)})\`;`,

    chainLightning: `// LABEL: ⚡ Chain Lightning (Chord)
// MODE: combined
/*CONFIG
{
  "duration": { "type": "slider", "min": 0.1, "max": 1.5, "value": 0.4, "step": 0.05 },
  "thickness": { "type": "slider", "min": 0.01, "max": 0.2, "value": 0.05, "step": 0.01 },
  "color": { "type": "color", "value": "#aaddff" }
}
CONFIG*/
// A bolt through your most recent presses (newest -> oldest), the same bolt for every key.
const live = reactive.presses.filter(p => p.age <= params.duration).sort((a, b) => a.age - b.age).slice(0, 6);
if (live.length < 2) return 'transparent';
// This key sits at (0,0); a press sits at (-dx, -dy).
let best = 1e9, fade = 0.0;
for (let i = 0; i < live.length - 1; i++) {
  const ax = -live[i].dx, ay = -live[i].dy, bx = -live[i+1].dx, by = -live[i+1].dy;
  const abx = bx - ax, aby = by - ay, lenSq = abx*abx + aby*aby;
  let s = lenSq > 0.000001 ? (-ax*abx - ay*aby) / lenSq : 0.0;
  s = Math.max(0.0, Math.min(1.0, s));
  const d = Math.sqrt(Math.pow(ax + abx*s, 2.0) + Math.pow(ay + aby*s, 2.0));
  if (d < best) { best = d; fade = 1.0 - Math.max(live[i].age, live[i+1].age) / params.duration; }
}
const jitter = Math.sin(nx*40.0 + ny*40.0 + t*30.0) * params.thickness * 0.3;
const core = Math.max(0.0, 1.0 - Math.abs(best - jitter) / params.thickness);
const intensity = core * fade;
if (intensity < 0.02) return 'transparent';
${hexToRgb}
return \`rgba(\${r}, \${g}, \${b}, \${intensity})\`;`,


    bigBangExplosion: `// LABEL: 💥 Big Bang Explosion
/*CONFIG
{
  "duration": { "type": "slider", "min": 0.2, "max": 2, "value": 0.8, "step": 0.05 },
  "speed": { "type": "slider", "min": 1, "max": 15, "value": 7, "step": 0.5 },
  "coreFlash": { "type": "slider", "min": 0.0, "max": 0.5, "value": 0.15, "step": 0.01 }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const age = reactive.nearest.age;
if (age > params.duration) return 'transparent';
const dist = reactive.nearest.dist;
const progress = age / params.duration;
const frontRadius = progress * params.speed * 0.3;
// A very short white-hot flash right at the origin key.
const core = age < params.coreFlash ? (1.0 - age / params.coreFlash) : 0.0;
// An expanding ring that cools from white -> yellow -> orange -> red as it travels outward.
const ringDist = Math.abs(dist - frontRadius);
const ringIntensity = Math.max(0.0, 1.0 - ringDist / 0.12) * (1.0 - progress);
if (core < 0.02 && ringIntensity < 0.02) return 'transparent';
const heat = Math.max(core, ringIntensity * (1.0 - progress * 0.6));
let hue, light;
if (heat > 0.75) { hue = 50; light = 95; }
else if (heat > 0.5) { hue = 40; light = 60; }
else if (heat > 0.25) { hue = 20; light = 45; }
else { hue = 0; light = 20; }
const intensity = Math.max(core, ringIntensity);
return \`hsla(\${hue}, 100%, \${light}%, \${intensity})\`;`,

    neighborCascade: `// LABEL: 🌊 Neighbor Cascade (Surrounding Keys)
// MAX_AGE: 8
/*CONFIG
{
  "ringGap": { "type": "slider", "min": 0.5, "max": 4, "value": 1.0, "step": 0.25 },
  "ringSpeed": { "type": "slider", "min": 1, "max": 10, "value": 4, "step": 0.5 },
  "flashTime": { "type": "slider", "min": 0.1, "max": 1, "value": 0.35, "step": 0.05 },
  "color": { "type": "color", "value": "#33aaff" }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const age = reactive.nearest.age;
const dist = reactive.nearest.dist;
// Which "ring" of keys does this key belong to? 0 = the pressed key itself,
// 1 = its immediate neighbors, 2 = the ring after that, and so on.
const ringIndex = Math.floor(dist / (params.ringGap * reactive.unit)); // ringGap is measured in keys
const ringStartTime = ringIndex / params.ringSpeed;
const localAge = age - ringStartTime;
if (localAge < 0.0 || localAge > params.flashTime) return 'transparent';
const fade = 1.0 - (localAge / params.flashTime);
${hexToRgb}
return \`rgba(\${r}, \${g}, \${b}, \${fade})\`;`,

    shatterCrack: `// LABEL: 🧊 Shatter Crack
/*CONFIG
{
  "duration": { "type": "slider", "min": 0.2, "max": 1.5, "value": 0.6, "step": 0.05 },
  "cracks": { "type": "slider", "min": 4, "max": 16, "value": 8, "step": 1 },
  "jitter": { "type": "slider", "min": 0.0, "max": 1.0, "value": 0.4, "step": 0.05 },
  "color": { "type": "color", "value": "#bbffff" }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const age = reactive.nearest.age;
if (age > params.duration) return 'transparent';
const p = reactive.nearest;
const angleNorm = (Math.atan2(p.dy, p.dx) + Math.PI) / (Math.PI * 2.0);
const sectorPos = angleNorm * params.cracks;
const sectorIndex = Math.floor(sectorPos);
const sectorFrac = sectorPos - sectorIndex;
const noiseSeed = Math.sin(sectorIndex * 12.9898) * 43758.5453;
const noise = noiseSeed - Math.floor(noiseSeed);
const wobble = (noise - 0.5) * params.jitter * 0.5;
const onCrack = Math.abs(sectorFrac - 0.5 - wobble) < 0.05 ? 1.0 : 0.0;
const reach = Math.min(1.0, age * 10.0) * 0.85;
const withinReach = p.dist < reach ? 1.0 : 0.0;
const fade = 1.0 - (age / params.duration);
const intensity = onCrack * withinReach * fade;
if (intensity < 0.05) return 'transparent';
${hexToRgb}
return \`rgba(\${r}, \${g}, \${b}, \${intensity})\`;`,

    implosionPull: `// LABEL: 🕳️ Implosion Pull
/*CONFIG
{
  "duration": { "type": "slider", "min": 0.2, "max": 2, "value": 0.7, "step": 0.05 },
  "maxRadius": { "type": "slider", "min": 0.2, "max": 1.0, "value": 0.5, "step": 0.05 },
  "thickness": { "type": "slider", "min": 0.02, "max": 0.3, "value": 0.08, "step": 0.01 },
  "color": { "type": "color", "value": "#aa00ff" }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const age = reactive.nearest.age;
if (age > params.duration) return 'transparent';
const progress = age / params.duration;
// The ring starts wide and collapses inward, like it's being sucked into the key.
const ringRadius = params.maxRadius * (1.0 - progress);
const dist = reactive.nearest.dist;
const ringDist = Math.abs(dist - ringRadius);
const ringIntensity = Math.max(0.0, 1.0 - ringDist / params.thickness) * (0.3 + 0.7 * progress);
// A final bright "pop" right at the key as everything finishes collapsing in.
const core = progress > 0.85 ? ((progress - 0.85) / 0.15) * Math.max(0.0, 1.0 - dist / 0.15) : 0.0;
const intensity = Math.max(ringIntensity, core);
if (intensity < 0.02) return 'transparent';
${hexToRgb}
return \`rgba(\${r}, \${g}, \${b}, \${intensity})\`;`,

    shockwaveBounce: `// LABEL: 🏀 Shockwave Bounce
/*CONFIG
{
  "duration": { "type": "slider", "min": 0.3, "max": 2.5, "value": 1.0, "step": 0.05 },
  "maxRadius": { "type": "slider", "min": 0.2, "max": 1.2, "value": 0.6, "step": 0.05 },
  "thickness": { "type": "slider", "min": 0.02, "max": 0.3, "value": 0.1, "step": 0.01 },
  "color": { "type": "color", "value": "#00ff88" }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const age = reactive.nearest.age;
if (age > params.duration) return 'transparent';
const progress = age / params.duration;
// Elastic-out style easing: the ring overshoots its target size, then springs back and settles.
const elastic = 1.0 - Math.pow(2.0, -8.0 * progress) * Math.cos(progress * 12.0);
const ringRadius = Math.max(0.0, elastic) * params.maxRadius;
const dist = reactive.nearest.dist;
const ringDist = Math.abs(dist - ringRadius);
const intensity = Math.max(0.0, 1.0 - ringDist / params.thickness) * (1.0 - progress);
if (intensity < 0.02) return 'transparent';
${hexToRgb}
return \`rgba(\${r}, \${g}, \${b}, \${intensity})\`;`,

    starSpikes: `// LABEL: ⭐ Star Spikes
/*CONFIG
{
  "duration": { "type": "slider", "min": 0.2, "max": 1.5, "value": 0.5, "step": 0.05 },
  "spikes": { "type": "slider", "min": 3, "max": 12, "value": 6, "step": 1 },
  "sharpness": { "type": "slider", "min": 1, "max": 20, "value": 8, "step": 1 },
  "speed": { "type": "slider", "min": 1, "max": 10, "value": 5, "step": 0.5 },
  "color": { "type": "color", "value": "#ffee00" }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const age = reactive.nearest.age;
if (age > params.duration) return 'transparent';
const p = reactive.nearest;
const angle = Math.atan2(p.dy, p.dx);
const rayShape = Math.pow(Math.max(0.0, Math.cos(angle * params.spikes)), params.sharpness);
const reach = age * params.speed * 0.25;
const withinReach = p.dist < reach ? 1.0 : 0.0;
const fade = 1.0 - (age / params.duration);
const intensity = rayShape * withinReach * fade;
if (intensity < 0.03) return 'transparent';
${hexToRgb}
return \`rgba(\${r}, \${g}, \${b}, \${intensity})\`;`,

    emberDebris: `// LABEL: 🔥 Ember Debris
/*CONFIG
{
  "flashDuration": { "type": "slider", "min": 0.05, "max": 0.5, "value": 0.15, "step": 0.01 },
  "emberDuration": { "type": "slider", "min": 0.5, "max": 4, "value": 2.0, "step": 0.1 },
  "radius": { "type": "slider", "min": 0.1, "max": 0.8, "value": 0.4, "step": 0.05 },
  "density": { "type": "slider", "min": 0.02, "max": 0.3, "value": 0.1, "step": 0.01 }
}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const p = reactive.nearest;
const age = p.age;
if (age > params.emberDuration || p.dist > params.radius) return 'transparent';
// A bright flash right at the center, very briefly.
const flash = age < params.flashDuration
    ? (1.0 - age / params.flashDuration) * Math.max(0.0, 1.0 - p.dist / 0.15)
    : 0.0;
// Scattered glowing embers: a deterministic per-key random seed decides which
// keys get an ember, then it twinkles and slowly fades like settling ash.
const seed = Math.sin((nx * 91.7 + ny * 53.3 + p.dist * 17.0) * 1000.0) * 43758.5453;
const rand = seed - Math.floor(seed);
let ember = 0.0;
if (age > params.flashDuration && rand < params.density) {
    const emberAge = age - params.flashDuration;
    const emberSpan = Math.max(0.01, params.emberDuration - params.flashDuration);
    const emberFade = Math.max(0.0, 1.0 - (emberAge / emberSpan));
    const twinkle = 0.5 + 0.5 * Math.sin(t * 15.0 + rand * 80.0);
    ember = emberFade * twinkle * Math.max(0.0, 1.0 - p.dist / params.radius);
}
const intensity = Math.max(flash, ember * 0.8);
if (intensity < 0.03) return 'transparent';
const hue = flash > ember ? 45 : 20;
const light = flash > ember ? 85 : 45;
return \`hsla(\${hue}, 100%, \${light}%, \${intensity})\`;`,

    // --- RMK PaletteFX look-alikes (parameter names/defaults follow moergo-config; behavior is approximated) ---
    rmkCrosshair: `// LABEL: ✚ RMK Crosshair
// MODE: combined
// MAX_AGE: 3
/*CONFIG
{"armHue": {"type": "slider", "min": 0, "max": 255, "value": 172, "step": 1},
 "armWidth": {"type": "slider", "min": 0, "max": 48, "value": 8, "step": 1},
 "crosses": {"type": "slider", "min": 1, "max": 16, "value": 4, "step": 1},
 "duration": {"type": "slider", "min": 0.04, "max": 2.55, "value": 0.16, "step": 0.01},
 "keyHue": {"type": "slider", "min": 0, "max": 255, "value": 16, "step": 1},
 "motion": {"type": "select", "options": {"Flash": 0, "Inward": 1, "Outward": 2, "Collapse": 3}, "value": 0},
 "pulseWidth": {"type": "slider", "min": 4, "max": 192, "value": 56, "step": 1}}
CONFIG*/
// The firmware's Crosshair: a row-and-column cross on each press. Crosses = how many of the latest presses
// keep theirs; Motion: Flash (the whole cross fades), Inward or Outward (a streak runs along each arm), Collapse
// (the cross shrinks toward the key). Each arm runs from the key to the board's edge.
const u = reactive.unit;
const recent = reactive.presses.filter(q => q.age < params.duration).sort((a, b) => a.age - b.age).slice(0, params.crosses);
const w = Math.max(0.45, params.armWidth / 16.0) * u, streak = params.pulseWidth / 255.0;
let arm = 0.0, key = 0.0;
for (const p of recent) {
  const prog = p.age / params.duration, fade = 1.0 - prog;
  if (p.dist < u * 0.45) { key = Math.max(key, fade); continue; }
  const onRow = Math.abs(p.dy) < w, onCol = Math.abs(p.dx) < w;
  if (!onRow && !onCol) continue;
  const ox = nx - p.dx;   // the pressed key, across the board
  const reach = onRow ? (p.dx > 0.0 ? 1.0 - ox : ox) : 0.35;
  const along = Math.min(1.0, (onRow ? Math.abs(p.dx) : Math.abs(p.dy)) / Math.max(0.05, reach));
  let a;
  if (params.motion === 1) a = Math.max(0.0, 1.0 - Math.abs(along - (1.0 - prog)) / streak);
  else if (params.motion === 2) a = Math.max(0.0, 1.0 - Math.abs(along - prog) / streak);
  else if (params.motion === 3) a = along <= 1.0 - prog ? 1.0 : 0.0;
  else a = fade;
  arm = Math.max(arm, a * (params.motion === 0 ? 1.0 : Math.max(0.3, fade)));
}
if (key > 0.02) return 'hsla(' + (params.keyHue * 360.0 / 255.0) + ',100%,60%,' + key + ')';
if (arm < 0.02) return 'transparent';
return 'hsla(' + (params.armHue * 360.0 / 255.0) + ',100%,55%,' + arm + ')';`,

    rmkComet: `// LABEL: ☄️ RMK Comet
// MODE: combined
// MAX_AGE: 4
/*CONFIG
{"lag": {"type": "slider", "min": 4, "max": 120, "value": 32, "step": 1},
 "distancePace": {"type": "slider", "min": 0, "max": 255, "value": 200, "step": 1},
 "momentum": {"type": "slider", "min": 0, "max": 255, "value": 168, "step": 1},
 "trail": {"type": "slider", "min": 0, "max": 80, "value": 20, "step": 1},
 "headSize": {"type": "slider", "min": 4, "max": 40, "value": 14, "step": 1},
 "linger": {"type": "slider", "min": 4, "max": 255, "value": 80, "step": 1}}
CONFIG*/
// One comet flies from the previous press to each new press. This key sits at (0,0); a press sits at (-dx,-dy).
const L = params.lag * 0.01, TR = params.trail * 0.01, LG = params.linger * 0.01, hs = params.headSize / 200.0;
const live = reactive.presses.filter(q => q.age < L + TR + LG + 0.3).sort((a, b) => a.age - b.age);
let best = 0.0;
for (let i = 0; i < live.length; i++) {
  const T = live[i], O = live[i + 1];
  const tx = -T.dx, ty = -T.dy, ox = O ? -O.dx : tx - 0.2, oy = O ? -O.dy : ty;
  const hop = Math.sqrt((tx - ox) * (tx - ox) + (ty - oy) * (ty - oy));
  const F = Math.max(0.03, L * (1.0 - params.distancePace / 255.0 * (1.0 - Math.min(1.0, hop))));
  const prog = Math.min(1.0, T.age / F);
  const e = 1.0 - Math.pow(1.0 - prog, 1.0 + params.momentum / 128.0);
  const hx = ox + (tx - ox) * e, hy = oy + (ty - oy) * e;
  const abx = hx - ox, aby = hy - oy, len2 = abx * abx + aby * aby;
  const s = len2 > 0.000001 ? Math.max(0.0, Math.min(1.0, (-ox * abx - oy * aby) / len2)) : 1.0;
  const px = ox + abx * s, py = oy + aby * s;
  const dd = Math.sqrt(px * px + py * py);
  const behind = (1.0 - s) * Math.sqrt(len2);
  let a = Math.max(0.0, 1.0 - dd / hs) * Math.max(0.0, 1.0 - behind / (TR * 1.5 + 0.01));
  if (prog >= 1.0) a = Math.max(a, Math.max(0.0, 1.0 - Math.sqrt(tx * tx + ty * ty) / hs) * Math.max(0.0, 1.0 - (T.age - F) / LG));
  best = Math.max(best, a);
}
if (best < 0.02) return 'transparent';
return 'hsla(195,100%,60%,' + best + ')';`,

    rmkKeyfall: `// LABEL: 🍂 RMK Keyfall
// MAX_AGE: 3
/*CONFIG
{"gravity": {"type": "select", "options": {"Down": 0, "Up": 1, "Left": 2, "Right": 3}, "value": 0}}
CONFIG*/
// The firmware's Keyfall: a streak falls from each pressed key toward the board edge Gravity picks.
if (!reactive.nearest) return 'transparent';
const p = reactive.nearest, u = reactive.unit, g = params.gravity;
const along = g === 0 ? p.dy : g === 1 ? -p.dy : g === 2 ? -p.dx : p.dx;   // toward the chosen edge
const across = g < 2 ? p.dx : p.dy;
if (Math.abs(across) > 0.55 * u || along < -0.1 * u) return 'transparent';
const behind = 3.0 * p.age * p.age * u - along;
if (behind < 0.0 || behind > 3.0 * u) return 'transparent';
const a = (1.0 - behind / (3.0 * u)) * Math.max(0.0, 1.0 - p.age / 3.0);
if (a < 0.02) return 'transparent';
return 'hsla(' + (30 + 20 * behind / u) + ',100%,55%,' + a + ')';`,

    rmkRipple: `// LABEL: 💧 RMK Ripple
// MAX_AGE: 3
/*CONFIG
{"speed": {"type": "slider", "min": 0.2, "max": 2.0, "value": 0.8, "step": 0.05},
 "duration": {"type": "slider", "min": 0.3, "max": 2.5, "value": 1.1, "step": 0.05},
 "ringWidth": {"type": "slider", "min": 0.03, "max": 0.25, "value": 0.09, "step": 0.01},
 "hue": {"type": "slider", "min": 0, "max": 360, "value": 195, "step": 5}}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const p = reactive.nearest;
if (p.age > params.duration) return 'transparent';
const prog = p.age / params.duration;
const radius = p.age * params.speed;
const edge = Math.abs(p.dist - radius);
const wave = Math.max(0.0, 1.0 - edge / params.ringWidth);
const a = wave * wave * (1.0 - prog);
if (a < 0.02) return 'transparent';
return \`hsla(\${fmod(params.hue + prog * 35.0, 360.0)}, 100%, \${50.0 + wave * 18.0}%, \${a})\`;`,

    rmkShockwave: `// LABEL: 〰️ RMK Shockwave
// MAX_AGE: 3
/*CONFIG
{"speed": {"type": "slider", "min": 0.5, "max": 3.0, "value": 1.5, "step": 0.1},
 "duration": {"type": "slider", "min": 0.2, "max": 2.0, "value": 0.75, "step": 0.05},
 "thickness": {"type": "slider", "min": 0.04, "max": 0.35, "value": 0.16, "step": 0.01},
 "hue": {"type": "slider", "min": 0, "max": 360, "value": 28, "step": 5}}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const p = reactive.nearest;
if (p.age > params.duration) return 'transparent';
const prog = p.age / params.duration;
const front = p.age * params.speed;
const delta = front - p.dist;
if (delta < -params.thickness * 0.4 || delta > params.thickness) return 'transparent';
const shape = delta >= 0.0 ? (1.0 - delta / params.thickness) : (1.0 + delta / (params.thickness * 0.4));
const a = Math.max(0.0, shape) * (1.0 - prog * prog);
if (a < 0.02) return 'transparent';
const light = 50.0 + Math.pow(Math.max(0.0, shape), 3.0) * 35.0;
return \`hsla(\${fmod(params.hue + (1.0 - shape) * 20.0, 360.0)}, 100%, \${light}%, \${a})\`;`,

    rmkReactive: `// LABEL: ⚡ RMK Reactive
// MAX_AGE: 3
/*CONFIG
{"duration": {"type": "slider", "min": 0.1, "max": 2.5, "value": 0.65, "step": 0.05},
 "spread": {"type": "slider", "min": 0.0, "max": 0.5, "value": 0.14, "step": 0.02},
 "hue": {"type": "slider", "min": 0, "max": 360, "value": 160, "step": 5}}
CONFIG*/
if (!reactive.nearest) return 'transparent';
const p = reactive.nearest;
let fade = 0.0;
if (p.down) fade = 1.0;
else if (p.releaseAge !== null && p.releaseAge < params.duration) fade = 1.0 - (p.releaseAge / params.duration);
else if (p.age < params.duration && p.releaseAge === null) fade = 1.0 - (p.age / params.duration);
else return 'transparent';
const own = p.dist < reactive.unit * 0.35;
const halo = params.spread > 0.001 ? Math.max(0.0, 1.0 - p.dist / params.spread) * 0.55 : 0.0;
const a = fade * (own ? 1.0 : halo);
if (a < 0.02) return 'transparent';
return \`hsla(\${params.hue}, 100%, \${own ? 62.0 : 50.0}%, \${a})\`;`
};
