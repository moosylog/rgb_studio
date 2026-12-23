# 🎹 RGB Lighting Studio

**Design keyboard RGB lighting in your web browser. No coding skills needed to use it.**

This tool shows a picture of a keyboard on your screen. You can make the keys glow, change color, and move — just like a real RGB keyboard. You can also make keys react when you press a real key on your own keyboard.

It is made for people who build custom keyboards (like Glove80, Go60, and others) and want to test lighting ideas before putting them on real hardware.

## 🚀 Try it out

<p align="center">
  <a href="https://moosylog.github.io/rgb_studio/">
    <img src="https://img.shields.io/badge/🎨%20Launch%20RGB%20Studio-Click%20to%20Start-ff4b91?style=for-the-badge" alt="Launch RGB Studio">
  </a>
</p>

---

## 📸 What it looks like

![Screenshot](screenshot.gif)
---

## 🧩 What's inside this repo

This project is **4 files**. Keep all 4 in the **same folder**. Do not rename them.

| File | What it is |
|---|---|
| `index.html` | The app itself. **Open this one.** |
| `keyboard-layouts.js` | The shapes of the keyboards (Go60, Glove80, etc.) |
| `effects-library.js` | The list of lighting effects |
| `keyboard-program.js` | GLIDE4RMK's compiler and interpreter, for *Keyboard: runs the effect* |

You do not need internet access to run it. The only things loaded from the internet are the code editor's syntax colors and a design font — if you are offline the app still works, just without those.

---

## ▶️ How to open it (no install needed)

1. Click the green **Code** button on this GitHub page, then click **Download ZIP**.
2. Find the ZIP file on your computer (usually in your "Downloads" folder) and unzip it.
3. Open the unzipped folder.
4. Double-click the file named **`index.html`**.
5. It will open in your web browser (Chrome, Edge, Firefox, or Safari all work).

That's it! No installation. No account. No command line.

> 💡 **Tip:** Always keep the files together in the same folder. If you move only the `.html` file somewhere else, the app will not work correctly.

---

## 🕹️ How to use it

At the top of the page (the toolbar) you will find:

- **🌗 Theme** — switch between dark and light background.
- **Keyboard dropdown** — pick which keyboard shape to preview (Go60, Glove80, Keychron Orca Echo, Corne, Voyager, ANSI 60%).
- **Labels** — show or hide the letter/name printed on each key.
- **Zoom** — make the picture bigger or smaller.
- **🌊 Ambient** — a checkbox and a dropdown. This is lighting that moves on its own (like a rainbow or a wave), all the time.
- **⚡ Reactive** — a checkbox and a dropdown. This is lighting that responds when you **press a real key** on your keyboard, or **click / tap a key** on the picture (drag across keys to play them like a piano).
- **Preview as** — switch the picture from *Studio (exact)* to *Keyboard: runs the effect*, *Keyboard: breathing lights* or *Keyboard: still frame*, to see what the keyboard makes of your Ambient effect. More on this [below](#-preview-as-the-keyboard).
- **💡 AI Prompt Guides** — click this to open instructions you can give to an AI (like Claude or ChatGPT) to write new effects for you. More on this below.

### Try this first

1. Leave both **🌊 Ambient** and **⚡ Reactive** checked (turned on).
2. Press a letter key, like **E**, on your real keyboard — or click / tap a key on the picture.
3. Watch the matching key on the screen light up and fade.
4. Type fast: every press makes its own ripple, and they overlap.

You can turn Ambient off to see Reactive alone, or turn Reactive off to see Ambient alone.

---

## 🎨 Changing effects (no coding)

Just use the two dropdown menus in the toolbar:

- The **🌊 Ambient** dropdown changes the moving background lighting.
- The **⚡ Reactive** dropdown changes what happens when you press a key.

Pick any option and the picture updates right away.

---

## 🛠️ Adding your own new effect (a little bit of coding)

You do **not** need to know how to code to *use* this tool. But if you want to **add a new effect**, here is the simple version:

1. Open the file **`effects-library.js`** using any plain text editor (Notepad on Windows, TextEdit on Mac — set TextEdit to "Plain Text" mode — or a code editor like [VS Code](https://code.visualstudio.com/), which is free).
2. Find the list called `REACTIVE_PRESETS` (for key-press effects) or `AMBIENT_PRESETS` (for always-moving effects).
3. Copy one of the existing effects, paste it, and give it a new name.
4. Change the numbers and colors to make it look different.
5. Save the file.
6. Refresh the `index.html` page in your browser.
7. Your new effect will now appear automatically in the dropdown menu — you do **not** need to touch the `.html` file at all.

### Don't want to write the code yourself? Ask an AI.

This tool has a **built-in prompt** you can copy and give to an AI chat assistant (such as Claude). The AI will write the effect code for you.

1. Click **💡 AI Prompt Guides** in the toolbar.
2. Click **📋 Copy Prompt** under either "Ambient" or "Reactive".
3. Paste it into an AI chat, and add your own idea at the end — for example:
   *"I want an effect that looks like: falling snow"*
4. The AI will give you back a block of code.
5. Paste that code into `effects-library.js`, following the steps above.

---

## ❓ Troubleshooting (common problems)

**The screen is black / nothing is moving.**
Make sure you opened `index.html` with `keyboard-layouts.js` and `effects-library.js` still in the same folder next to it. (An internet connection is not required.)

**Pressing keys does nothing (Reactive effect).**
- Make sure the **⚡ Reactive** checkbox is turned on.
- Typing inside the code editor never lights keys (so you can edit in peace). Press **Esc** or click the picture to hand the keyboard back to the lighting.
- If you changed a dropdown with the *keyboard*, it keeps focus so you can keep using it — press **Esc** when you're done. (After using the mouse the keyboard returns to the lighting automatically.)
- The key you pressed must exist on the selected board. A Corne has no number row, for example.

**An effect shows a red error box under the code editor.**
That means the effect's code has a typo or a bug; the message says what. If it's a *syntax error* the last working version keeps running. Fix the code and press **▶ Update Effect**.

**I changed the code and now it's broken.**
Undo your last change, save the file, and refresh the browser page. If you're not sure what went wrong, you can always re-download a clean copy of the files from this repo.

**Can I use this on my phone or tablet?**
Yes. The layout stacks on small screens and you can **tap keys on the picture** to trigger Reactive effects (multi-touch works, and dragging a finger across keys plays them in turn). A real keyboard is only needed if you want to type to trigger effects.

---

## ⚙️ Exporting for real hardware (advanced)

If you build ZMK-based keyboards (like MoErgo Glove80), the **Ambient** effect tab also has:

- **⚙️ ZMK Procedural** — generates C code you can use in your firmware.
- **🔥 Baked LUT (.dtsi)** — "bakes" the animation into a pre-calculated table your firmware can play back.

These two only work for the **Ambient** layer right now. **Reactive** (key-press) effects are a preview inside this app only — real keyboard firmware normally handles key-press lighting a different way, closer to the keyboard's own software.

---

## 🧩 Exporting for RMK (Glove80 / Go60)

The **🧩 RMK** tab has three outputs. The first is for [GLIDE4RMK](https://github.com/moosylog/glide4rmk); the other two write runtime lighting TOML for the [moergo-config](https://github.com/colonelpanic8/moergo-rmk) workflow and are enabled for Glove80 and Go60 only (pick one in the toolbar).

- **Effect code (GLIDE4RMK)** — the **Ambient** effect as it stands in the Code Editor, with your current slider values in its `/*CONFIG … CONFIG*/` block. Copy it and paste it into GLIDE4RMK's *Layout properties → RGB Studio* tab. The code is the same for every board. Where the firmware runs effect programs, GLIDE4RMK compiles it to one and the keyboard looks as in Studio; otherwise GLIDE4RMK turns it into the small stored lights a layer keeps, which are close but never exact (see *Will it look the same on the keyboard?* below). By default only Ambient is shown. A selector next to the title also offers **Reactive (Studio only)** and **Ambient + Reactive**, so you can copy the Reactive code too; GLIDE4RMK does not run Reactive effects yet (they need key presses, which the keyboard's effect program does not receive) and rejects that code on paste. With Reactive on and Ambient shown, a note above the code says the keyboard will look different from the preview, with a one-click *Show both*. The copy button is named after what it copies. On the **PaletteFX** output, a *Based on* menu (Auto, Ambient, Reactive) and a note say which Studio effect the settings come from; Auto uses Reactive when it is on. All the built-in Ambient presets work; custom code has to stay inside the JavaScript subset GLIDE4RMK compiles (it names the construct it cannot handle). The two TOML outputs below are not effect code, so they do not go into GLIDE4RMK.
- **Scene snapshot** — renders the current **Ambient** effect at a chosen time `t` and writes one `[[lighting.scene]]` cell per LED (`led = N`, `color = "#rrggbb"`, `effect = "solid"`) for the layer (or repeated layers) you pick across the board's 16 keymap layers (`0–15`). Use the **Timeline** scrubber to see how many LEDs are lit over time and jump straight to a fuller frame. Live budget chips track **Cells** (160 max), **Colours** (64 max), and **Right half** (105 max). Layers use firmware names (or your real `[[layer]]` names when imported). By default the firmware shows only the **effective layer's** scene, so layer options and the `active-stack` policy note sit under **Repeat on layers & policy**. **Skip dark** drops LEDs below the board's dark floor (`sRGB < 7` on Glove80, `sRGB < 18` on Go60), and **Keyboard output** previews the board's sRGB decode + brightness ceiling directly on the canvas. Use **Import existing TOML & check pool** to paste or load a full `config/glove80.toml` / `config/go60.toml` file (`.toml` button supported): it counts `[[lighting.scene]]`, inline `scene = [...]`, and `[[lighting.conditional_scene]]` rules, syncs `[[layer]]` names / Magic layer / `wake_layers`, reads `[lighting]` and `[lighting.effects]` (with one-click **Sync PaletteFX**), catches duplicates or collisions, and applies other layers' totals into the budgets. Paste the exported scene into `config/glove80.toml` or `config/go60.toml`, then run `just diff` and `just apply`. No firmware flash.
- **PaletteFX settings** — picks the closest compiled PaletteFX effect for the current Ambient (or Reactive) effect and writes `[lighting.effects]` plus parameters. Custom code that is not a built-in preset is flagged honestly rather than silently copying an old preset name, and selecting the **Custom** live palette shows an inline note explaining that firmware TOML uses the chosen built-in palette instead. An optional **Overlay** menu writes `overlay` (or `Auto (Reactive)` when Reactive is on and mapped). Effect and parameter names are checked by the keyboard when you run `just diff`. The FX menu lists all 12 effects the firmware has (Gradient, Flow, Vortex, Sparkle, Ripple, Rain, Reactive, Crosshair, Tracer, Keyfall, Shockwave, Comet) and the Palette menu its 16 palettes, so neither can be mistyped; parameter values are kept within the firmware's own ranges.
- **Export IDE ergonomics** — use `Ctrl/⌘+Shift+C` inside the Export tab to copy the active output. Copy falls back automatically and selects text when clipboard access is blocked in embedded previews, and both **Copy** and **Download** disable themselves whenever the pane contains only comments or non-RMK notices. Your layer, snapshot time, format, colour cap, toggles, speed, overlay, and palette selections persist across reloads.

**RMK-named effects in the dropdowns:** All 12 PaletteFX firmware effects now have built-in Studio presets:
- **Exact-parameter look-alikes:** 🌧️ **RMK Rain** (Ambient) and ✚ **RMK Crosshair**, ☄️ **RMK Comet**, 🍂 **RMK Keyfall** (Reactive). Their sliders use the PaletteFX parameter names, defaults, and exact firmware ranges from `moergo-config` / `rmk-palettefx`. Crosshair's *Motion* has Flash, Inward, Outward, and Collapse, and *Crosses* controls how many recent presses keep their cross. Keyfall's *Gravity* is a direction (Down, Up, Left, Right).
- **Visual look-alikes:** 🌀 **RMK Vortex** (Ambient) and 💧 **RMK Ripple**, 〰️ **RMK Shockwave**, ⚡ **RMK Reactive** (Reactive). These preview the remaining firmware effect styles and map cleanly to `[lighting.effects]` without inventing unverified parameter ranges.
- All visuals are browser approximations, not a port of the firmware Rust code, so fine details may differ on hardware.

### Will it look the same on the keyboard?

Above the code, the **Effect code** panel answers one question: *will it look the same on your keyboard?* Pick your **firmware** with the toggle (your choice is remembered); the card below shows that answer:

- **Runs effect programs**: *Same as Studio* when the effect compiles to a keyboard program (with its size out of 1024 bytes), or *Not possible* with the reason.
- **Only stores lights**: a score such as *"69% kept"* (how much of the effect's light the stored lights keep) and a one-line verdict: *a close match* (green), *similar in feel, but not the same picture* (amber) or *a poor match: this effect does not store well* (red).
- **The board follows the toggle by itself** while this panel is open (it sets **Preview as** for you) and goes back to what it showed when you leave the panel. If you pick *Studio (exact)* or *Still frame* in the toolbar yourself, the board stays there until you press the toggle again.
- **Tips** appear for the stored-lights answer when something specific can be improved (colour changes over time, no loop found).
- **Details, and why it can look different from Studio**: a toggle with the numbers (loop length, how many keys breathe, blink, stay steady or off, and the plain colour match) and a plain-language explanation. It stays open or closed the way you left it.

The verdict bands are set against the built-in Ambient presets (constants `FIT_GOOD`, `FIT_POOR`, `FIT_SHIFT_SHARE` and `FIT_SHIFT_HEAVY` in `index.html`): at least 50% kept with few colour shifts is green, under 40% kept (or a rainbow, or all keys steady) is red.

The LED table (`RMK_LEDS` in `keyboard-layouts.js`) maps each key in `GEO` order to its matrix position and RMK LED id. It was generated from the firmware TOMLs in moergo-config.

---

### Glove80 and Go60: what to design for

The firmware on these boards has no Custom effect yet, so a scheme is stored as per-key lights (a Solid colour or one Breathe each), drawn over the keyboard's current RGB effect. Studio shows what that costs under **Details** in the RMK tab, and the scene TOML header repeats it.

- **160 cells in total, across all layers.** One cell is one lit key on one layer. A full layer is 80 cells on the Glove80 and 60 on the Go60. GLIDE refuses to send more than 160.
- **Both halves must run the same firmware build.**
- **Keep each key's colour fixed over time.** A drifting hue is lost (the "kept" score drops).
- **Loop exactly.** Use one period for all brightness, for example `6.2831853 * t / period` with a period of 3 s.
- **No fast noise or random sparkles.** They cannot be stored.
- **Return `transparent` for keys that should be off.** Dark keys are not stored, and the keyboard's own effect shows through. Fewer lit keys also means fewer cells.
- **64 different lights, across all layers.** Each cell's light (its colour, and for a breathe its timing) is kept once in a shared pool of 64; the keyboard refuses a table that needs more, and does not report this limit (`SCENE_STYLE_CAP` in RMK). A rainbow across every key needs one each: as stored lights, 12 of the 21 built-in Ambient presets need more than 64 on the Glove80. The RMK tab's Details counts them and warns.
- **The right half gets at most about 105 lights and status rules.** The left half stores the lights and passes the right half's share on as one burst through a queue of 112 messages (7 of them framing). With more right-half cells and rules than that, all layers together, today's firmware never sends them: the right half keeps its old lights and only the left half changes. A fix that sends them in waves is proposed upstream; GLIDE4RMK says after **Send** when the other half did not take the lights. Details shows the scheme's right-half cells.
- **A big send takes a while to answer.** The keyboard answers the commit only after it has queued every piece of the table for flash, eight cells a piece, so a large table keeps GLIDE's "saving" step on screen longer. If a send hangs, set `localStorage["rynk:debug"] = "1"` in the browser console and copy the log.
- **Custom effect (option 13)** exists only in open PR #30 on `moergo-rmk`, not yet built or tested. It needs both halves reflashed and is off by default on the Go60. Once it runs, effects play as programs with no cell limit ("Runs effect programs"). There a program gets each key's `nx`/`ny` from the firmware's own LED positions, so its picture can differ a little from Studio's and GLIDE4RMK's drawings.

Numbers by board: Glove80 has 80 LEDs (40 per half), an output ceiling of **204/255 (80%)**, and a dark floor of **sRGB 7** (values `0–6` emit nothing after sRGB decode and scaling). Go60 has 60 LEDs (30 per half), an output ceiling of **102/255 (40%)**, and a dark floor of **sRGB 18** (values `0–17` emit nothing). Both boards have 16 keymap layers (`0–15`) and hold 160 scene cells in total, so both fit 2 fully lit layers (160 used on the Glove80, 120 on the Go60 with 40 spare). Older firmware READMEs mention an outdated `230` (90%) ceiling; the driver code in `lighting_output.rs` governs actual output. On Go60, the right-half matrix/emitter layout assumes a mirrored half and should be confirmed on hardware. Putting lights on a layer replaces that layer's lights, so clear layers you don't need. Studio looks for a loop of up to about 6 s, sampled every 50 ms. The stored lights are drawn over the keyboard's own RGB effect: keys with no light show it, so turn it off with the On toggle in RGB Effects if the scheme should replace it. Nothing is live until you press **Send** in GLIDE.

**Custom effect limits (when it exists):** a program is at most 1024 bytes, 64 variables, 255 different numbers and a stack of 32. The effect must be Ambient; Reactive is Studio-only. Code rules from the firmware notes: use `Math.pow` and `fmod` instead of `**` and `%`, write numbers with a decimal point (`1.0`), keep a `/*CONFIG ... CONFIG*/` block with `slider`, `color` or `select` controls, return a CSS colour or `'transparent'`, and change only numbers while the effect runs, not text. Studio's own compiler accepts `**`, `%` and whole numbers, so it does not warn about those; only the firmware notes do (Studio adds a hint for `**` and `%`).

In the RMK tab's Details, the **Cells** row adds it up the way GLIDE does: this scheme's cells times the number of layers it is on, plus cells already on other layers. It turns red above 160 (GLIDE's "needs 204, holds 160"). A send refused with a number that is a multiple of the scheme's cell count usually means the scheme ended up on several layers.

To test: clear per-key lights on other layers, paste the effect into RGB Studio, **Put on base**, **Send**, turn the keyboard's own effect off if the scheme should replace it, and check both halves.

**Verified against:** `moergo-rmk-master` (validation report, 20 Dec 2026) and pinned references (`moergo-rmk` `ba1bca3`, RMK `39eeadc`, `rmk-palettefx` `5f9c42d`). None of these limits has been measured on physical hardware in Studio. Use **Hardware check (Glove80 / Go60)** under Scene TOML to copy a dark-floor ramp (`sRGB 4–255`) or a half/mirror diagnostic snippet and track which checks you've verified on your board.

- **Confirmed against `go60-glide4rmk.toml`:** Crosshair fallback defaults match the compiled firmware row `[0, 90, 11, 170, 1, 0, 173]` (`Arm hue=0`, `Arm width=11`, `Crosses=1`, `Duration x10ms=90`, `Key hue=173`, `Motion=0`, `Pulse width=170`), PaletteFX uses `overlay = "..."` (not `overlay_effect`), and scene entries include `effect = "solid"`.
- **Re-verification checklist on firmware updates:**
  - `RMK_LEDS` in `keyboard-layouts.js` vs `lighting.emitter` in both `keyboard.toml` files.
  - `SRGB_DECODE`, ceilings (`204` / `102`), and dark floors (`7` / `18`) vs `lighting_output.rs`.
  - `BOARD_SCENE_CAPACITY` (`160`), `SCENE_STYLE_CAP` (`64`), and split queue limit (`112` less `7` framing = `105`).
  - PaletteFX effect/palette lists, ranges, `overlay`, and Crosshair defaults.

## 🔍 Preview as the keyboard

Studio plays your effect exactly: every key's colour is worked out many times a second. What a keyboard does depends on its firmware, and **Preview as** shows both cases (the same two views as GLIDE4RMK's *RGB Studio* tab, *On the keyboard* and *In Studio*):

- **Studio (exact)** — the effect as it is. This is the default.
- **Keyboard: runs the effect** — firmware with the custom-effects feature runs the effect as a small program (at most 1024 bytes) for every LED. The page compiles your effect with GLIDE4RMK's own compiler and draws it with GLIDE4RMK's own interpreter (`keyboard-program.js`), so it looks as in Studio apart from f32 rounding. If the effect uses something the compiler cannot handle, the line next to the menu names it and the stored lights are shown instead.
- **Keyboard: breathing lights** — for firmware that only stores lights: each key breathes in the brightest colour it reaches, peaking where the effect's does; a key that barely changes stays steady. A *loop* box sets how long the effect takes to repeat, if the automatic guess is wrong.
- **Keyboard: still frame** — one moment of the effect held still. The *t* box picks the moment.

A line next to the menu says how much of the effect's light the stored lights keep (for example *"69% of the effect's light is kept"*), how long the loop is, and how many keys are breathing or steady. Move a slider and it updates.

**What stores well and what does not**
- Good: waves, pulses and glows that sweep across the board and repeat (Ocean, Ripple, Radar, Cylon, Energy Beam).
- Poor: effects where one key changes *colour* over time (rainbows), effects with several uneven passes per loop (needles that bounce), and anything random. The line says *"this effect does not store well"* when less than 40% is kept.
- Reactive effects are hidden in this view. They need key presses, which stored lights never see.

These views use the same code as GLIDE4RMK's *Layout properties → RGB Studio* tab (`src/model/lighting/studio.ts` and `program-*.ts`), so what you see here is what that tab puts on the keyboard.

---

## 🎯 Matching GLIDE4RMK (what the preview now assumes)

GLIDE4RMK's keyboard is the reference, so Studio's preview follows it:

- **Key positions (Glove80).** The key positions in `keyboard-layouts.js` are GLIDE4RMK's drawing: each key's centre, rotated about itself. `nx` and `ny` are measured over the box that contains every key *after* rotation, exactly as GLIDE4RMK does, so an effect gets the same `nx`/`ny` here as on the keyboard. (Before this change Studio drew the thumb clusters elsewhere and measured the board 6.5 tall instead of 8.15 on Glove80, so anything using `ny` looked different on the keyboard.) Other boards are unchanged, apart from the two below.
- **Go60** now uses the key and trackpad positions from MoErgo's own Go60 Layout Editor (the board is about 20 units wide instead of 17), so `nx`/`ny` on Go60 are no longer the same as in GLIDE4RMK's drawing. The key order, labels and `RMK_LEDS` table are unchanged.
- **Keychron Orca Echo** (49 keys) is new. Its positions are hand-placed from the maintainer's visualizer and approximate. The scroll pads, thumb wheel and trackball are drawn but never lit or pressed. There is no LED table for it yet, so the RMK scene and PaletteFX exports do not apply.
- **Writing effects for LEDs.** Avoid low floor or halo values; let glows reach zero quickly. The Ambient AI prompt now says so.

---

## 🙋 Questions or ideas?

Open an [Issue](../../issues) on this repository, or start a [Discussion](../../discussions) if this repo has that feature enabled.

---

## ⚡ How Reactive effects work (for people writing effects)

Each key on the screen asks your effect code, every frame: *"what colour should I be?"* For Reactive effects the code also receives a `reactive` object describing a key press:

| Field | Meaning |
|---|---|
| `reactive.nearest.dist` | How far this key is from the pressed key. `1.0` = the whole width of the keyboard. Distances are true circles. |
| `reactive.nearest.age` | Seconds since the press. |
| `reactive.nearest.dx`, `.dy` | Which direction this key is from the pressed key (for wind, trails, spikes…). |
| `reactive.nearest.down` | `true` while the pressed key is still held. |
| `reactive.nearest.releaseAge` | Seconds since release (`null` while held) — use it to fade out *after* you let go. |
| `reactive.held` | `true` if *this* key is held right now. |
| `reactive.unit` | The size of one key, in `dist` units. Handy for "2 keys wide" style settings: `2 * reactive.unit`. |

**Many presses at once.** By default the engine runs your code once for *every* active press and layers the results, newest on top. So you only write the effect for a single press and fast typing automatically gives overlapping ripples.

Two optional comment lines at the top of an effect change how it's run:

- `// MODE: combined` — run the code once and get *all* presses in `reactive.presses` (needed for chords or lightning *between* keys). Code that reads `reactive.presses` is treated as `combined` automatically.
- `// MAX_AGE: 6` — remember presses for 6 seconds. Normally this is worked out from your `duration`-style sliders, so you rarely need it.

---

## 🔧 What changed in this version

**RMK (Glove80 / Go60), checked against the firmware source**
- Details counts the stored lights' **different lights** (the keyboard keeps at most 64 across all layers and refuses more) and the cells on the **right half** (today's firmware passes at most about 105 right-half lights and rules on), and warns about each.
- The scene snapshot keeps to a **colours ≤** limit (64 by default), and its header says how many colours and right-half cells it has, and that a key named twice on one layer is refused, rather than that a scene replaces the layer's cells.
- The PaletteFX output lists all 12 firmware effects and its 16 palettes, maps more Ambient presets (Starry → Sparkle, Aurora and Ocean → Flow), and keeps every parameter within the firmware's range.
- RMK Rain, Crosshair, Comet and Keyfall: sliders now cover exactly the firmware's ranges; Crosshair has the firmware's four motions and *Crosses* means what it does there; Keyfall's *Gravity* is a direction.

**Reactive engine**
- Overlapping presses all show now (before, each key only ever drew the single *nearest* press, so fast typing looked patchy).
- Ripples are true circles (distances used to be stretched by the keyboard's aspect ratio) and are measured from each key's *centre*, including rotated thumb keys.
- Click / tap / drag on the picture to press keys; works with multi-touch.
- Choosing a preset with the mouse no longer steals the keyboard.
- Held keys can no longer get stuck (window blur, tab switch, macOS ⌘-combos).
- Presses are remembered as long as the effect needs (long `duration` sliders used to be cut off at 4 s).
- *Pulse & Hold* now fades after you **release** the key; *Chain Lightning* draws one bolt through your latest presses.

**Colour + rendering**
- Fixed a colour-parsing bug where very small opacities (like `1.2e-7`) were read as fully opaque, causing random bright flashes; negative or >360° hues now wrap correctly; named colours work.
- Effects are layered like real LEDs: background → ambient → reactive, each properly blended.
- Crisp rendering on HiDPI/retina screens.

**Quality of life / best practices**
- A red error box (and ⚠️ on the tab) explains typos in effect code instead of silently showing nothing.
- `Tab` is no longer swallowed, so the toolbar is reachable with the keyboard; visible focus outlines; labels for screen readers.
- Starts with Ambient off if your system asks for reduced motion.
- Custom Effects library (`localStorage`) lets you save, rename, delete, import, and export your own effects as JSON.
- Unified clipboard copying with `execCommand` fallback, automatic text selection when blocked, `Ctrl/⌘+Shift+C` inside Export, `Custom` palette support, and disabled Copy/Download buttons when output isn't actionable.
- Export preferences and the hardware verification checklist persist across reloads.
- Automated smoke suite (`npm test`) covers syntax, firmware bytecode compilation, PaletteFX coverage across all 12 effects, Scene TOML import parsing & collision checks, diagnostic TOML generation, clipboard fallback behavior, preference persistence, and orphaned DOM lookups.
- Works (without syntax colours) even if the code-highlighting CDN can't load.
- Small-screen layout.
