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

This project is **3 files**. Keep all 3 in the **same folder**. Do not rename them.

| File | What it is |
|---|---|
| `index.html` | The app itself. **Open this one.** |
| `keyboard-layouts.js` | The shapes of the keyboards (Go60, Glove80, etc.) |
| `effects-library.js` | The list of lighting effects |

You do not need internet access to run it. The only things loaded from the internet are the code editor's syntax colors and a design font — if you are offline the app still works, just without those.

---

## ▶️ How to open it (no install needed)

1. Click the green **Code** button on this GitHub page, then click **Download ZIP**.
2. Find the ZIP file on your computer (usually in your "Downloads" folder) and unzip it.
3. Open the unzipped folder.
4. Double-click the file named **`index.html`**.
5. It will open in your web browser (Chrome, Edge, Firefox, or Safari all work).

That's it! No installation. No account. No command line.

> 💡 **Tip:** Always keep the 3 files together in the same folder. If you move only the `.html` file somewhere else, the app will not work correctly.

---

## 🕹️ How to use it

At the top of the page (the toolbar) you will find:

- **🌗 Theme** — switch between dark and light background.
- **Keyboard dropdown** — pick which keyboard shape to preview (Go60, Glove80, Keychron Orca Echo, Corne, Voyager, ANSI 60%).
- **Labels** — show or hide the letter/name printed on each key.
- **Zoom** — make the picture bigger or smaller.
- **🌊 Ambient** — a checkbox and a dropdown. This is lighting that moves on its own (like a rainbow or a wave), all the time.
- **⚡ Reactive** — a checkbox and a dropdown. This is lighting that responds when you **press a real key** on your keyboard, or **click / tap a key** on the picture (drag across keys to play them like a piano).
- **Preview as** — switch the picture from *Studio (exact)* to *Keyboard: fitted lights* or *Keyboard: still frame*, to see what a keyboard that stores one small light per key makes of your Ambient effect. More on this [below](#-preview-as-the-keyboard).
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

- **Effect code (GLIDE4RMK)** — the **Ambient** effect as it stands in the Code Editor, with your current slider values in its `/*CONFIG … CONFIG*/` block. Copy it and paste it into GLIDE4RMK's *Layout properties → RGB Studio* tab. The code is the same for every board. The keyboard does not run it: GLIDE4RMK turns it into the small stored lights the keyboard plays, so the keyboard's copy is close but never exact (see *Will it look the same on the keyboard?* below). Reactive effects are not included: they need key presses, which the keyboard's effect program does not receive. All the built-in Ambient presets work; custom code has to stay inside the JavaScript subset GLIDE4RMK compiles (it names the construct it cannot handle). The two TOML outputs below are not effect code, so they do not go into GLIDE4RMK.
- **Scene snapshot** — renders the current **Ambient** effect at a chosen time `t` and writes one `[[lighting.scene]]` cell per LED (`led = N`, `color = "#rrggbb"`) for the layer you pick. It is a still frame: RMK has no baked-LUT or procedural hook. Paste it into `config/glove80.toml` or `config/go60.toml` (they need a `[lighting]` section), then run `just diff` and `just apply`. No firmware flash.
- **PaletteFX settings** — picks the closest compiled PaletteFX effect for the current Reactive (or Ambient) preset and writes `[lighting.effects]` plus parameters. Only some presets have a match; the output says how close it is. Effect and parameter names are checked by the keyboard when you run `just diff`.

**RMK-named effects in the dropdowns:** 🌧️ RMK Rain (Ambient) and ✚ RMK Crosshair, ☄️ RMK Comet, 🍂 RMK Keyfall (Reactive). Their sliders use the PaletteFX parameter names and defaults from moergo-config, so the PaletteFX export writes your slider values straight into `[lighting.effects.params.*]`. The visuals are approximations built from the parameter names and the config comments, not a port of the firmware code, so they may not match the keyboard exactly. Ripple, Shockwave, Vortex and Reactive have no look-alike yet.

### Will it look the same on the keyboard?

Above the code, the **Effect code** panel checks the effect you are about to copy. It fits the same stored lights as **Preview as → Keyboard: fitted lights**, in the background, and updates when you change a slider, the effect or the board. It shows:

- **A score** such as *"69% kept"*: how much of the effect's light the keyboard version keeps, with a verdict. *Should translate well* (green), *Similar in feel, but not the same picture* (amber) or *This effect does not store well* (red). It also says when every key ends up as one steady colour, so the motion is lost.
- **The detail**: the loop length found, how many keys breathe, blink, stay steady or are off, and the plain colour match (the number GLIDE4RMK calls "like the effect").
- **Reasons**, when they apply: colours that change over time on many keys (a breathe holds one colour), or no repeat found within 6 seconds so 3 seconds are used.
- **👁 Preview on the board**: switches **Preview as** to *Keyboard: fitted lights* (and back), so you can see what was scored.
- **Why can the keyboard look different from Studio?**: a toggle that opens a plain-language explanation of Studio's live code against the keyboard's stored lights. It stays open or closed the way you left it.

The verdict bands are set against the built-in Ambient presets (constants `FIT_GOOD`, `FIT_POOR`, `FIT_SHIFT_SHARE` and `FIT_SHIFT_HEAVY` in `index.html`): at least 50% kept with few colour shifts is green, under 40% kept (or a rainbow, or all keys steady) is red.

The LED table (`RMK_LEDS` in `keyboard-layouts.js`) maps each key in `GEO` order to its matrix position and RMK LED id. It was generated from the firmware TOMLs in moergo-config.

---

## 🔍 Preview as the keyboard

Studio plays your effect exactly: every key's colour is worked out many times a second. A keyboard that runs no code cannot do that. It stores **one small light per key** (steady, blinking or breathing, one colour each) and plays it on its own clock. That is why an effect can look different on the keyboard than here.

The **Preview as** menu shows the difference, so you can fix an effect here until it still looks right there:

- **Studio (exact)** — the effect as it is. This is the default.
- **Keyboard: fitted lights** — each key gets the one light that keeps the most of what the effect does there. A key whose pattern repeats several times in one loop gets a shorter light of its own, so it repeats too. A *loop* box lets you set how long the effect takes to repeat, if the automatic guess is wrong.
- **Keyboard: still frame** — one moment of the effect held still. The *t* box picks the moment.

A line next to the menu says how much of the effect's light the keyboard keeps (for example *"69% of the effect's light is kept"*), how long the loop is, and how many keys are breathing, blinking, steady or off. Move a slider and it updates. Hover over it for the same score on GLIDE4RMK's "like the effect" scale.

**What stores well and what does not**
- Good: waves, pulses and glows that sweep across the board and repeat (Ocean, Ripple, Radar, Cylon, Energy Beam).
- Poor: effects where one key changes *colour* over time (rainbows), effects with several uneven passes per loop (needles that bounce), and anything random. The line says *"this effect does not store well"* when less than 40% is kept.
- Reactive effects are hidden in this view. They need key presses, which stored lights never see.

This preview uses the same fitting as GLIDE4RMK's *Layout properties → RGB Studio* tab (`src/model/lighting/studio.ts`), so what you see here is what that tab will put on the keyboard.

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
- Works (without syntax colours) even if the code-highlighting CDN can't load.
- Small-screen layout.
