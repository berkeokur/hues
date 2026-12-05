<p align="center">
  <img src="docs/banner.svg" alt="hues" width="100%">
</p>

<p align="center">
  <b>A fast, friendly color palette generator that runs entirely in your browser.</b><br>
  Press the spacebar, lock what you like, export what you need.
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-3E7C8C?style=flat-square">
  <img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-0-E9A86B?style=flat-square">
  <img alt="Vanilla JS" src="https://img.shields.io/badge/built%20with-vanilla%20JS-1B3A4B?style=flat-square">
  <img alt="No build step" src="https://img.shields.io/badge/build%20step-none-C4553D?style=flat-square">
</p>

<p align="center">
  <img src="docs/generator.jpg" alt="The hues palette generator" width="820">
</p>

---

## ✨ Features

| | |
|---|---|
| 🎲 **Spacebar to generate** | Every press builds a harmonious palette: analogous, complementary, triadic, square and more. |
| 🔒 **Lock colors** | Keep the colors you love. New palettes are built around the locked ones. |
| 🎚️ **Edit any color** | Click a hex code for hue, saturation and lightness sliders, a hex field and a color picker. |
| 🌗 **Shades** | See 21 tints and shades of any color and swap one in with a click. |
| ↔️ **Drag to reorder** | Grab a color's handle and drop it anywhere in the palette. |
| ➕ **Add & remove** | 2 to 10 colors. Hover the border between two colors to insert a blend of both. |
| 🏷️ **Color names** | Each color gets its nearest human-readable name, or show RGB, HSL, HSB, CMYK or LAB instead. |
| ♿ **Contrast check** | WCAG contrast ratios against white and black, with AA / AAA grades. |
| ↩️ **Undo / redo** | Full history with ⌘/Ctrl + Z and ⌘/Ctrl + Shift + Z. |
| 🔗 **Shareable URLs** | The palette lives in the address bar, so a link always reopens the same colors. |
| 📦 **Export** | CSS variables, SCSS, Tailwind, JSON, array, SVG and PNG. |
| 🖼️ **Collages** | Turn a palette into a mosaic, circles, stripes or cards image. |
| 🧘 **Zen & isolate modes** | Hide every control, or separate the colors into tiles to judge each on its own. |
| 💾 **Library & history** | Save palettes and favorite colors. Every palette you generate is kept in history. |
| 📱 **Mobile friendly** | Colors stack into rows on small screens. |

## 📸 A closer look

<table>
  <tr>
    <td width="50%"><img src="docs/shades.jpg" alt="Shades panel and a locked color"><br><sub><b>Shades & locking.</b> Pick a lighter or darker tone; locked colors survive every regenerate.</sub></td>
    <td width="50%"><img src="docs/export.jpg" alt="Export dialog"><br><sub><b>Export.</b> Copy code for your stack or download an image.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/collage.jpg" alt="Collage maker"><br><sub><b>Collages.</b> Four layouts, ready to share.</sub></td>
    <td width="50%"><img src="docs/menu.jpg" alt="More menu and color tools"><br><sub><b>More tools.</b> Generate method, settings, history and a guided tour.</sub></td>
  </tr>
</table>

<p align="center">
  <img src="docs/mobile.jpg" alt="hues on a phone" width="260"><br>
  <sub>On a phone</sub>
</p>

## 🚀 Getting started

No install, no build. Clone it and serve the folder with any static server:

```bash
git clone https://github.com/berkeokur/hues.git
cd hues
python3 -m http.server 5173
```

Then open **http://localhost:5173**. Opening `index.html` directly in a browser works too.

## ⌨️ Keyboard shortcuts

| Key | Action |
|---|---|
| <kbd>Space</kbd> | Generate a new palette |
| <kbd>⌘/Ctrl</kbd> + <kbd>Z</kbd> | Undo |
| <kbd>⌘/Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd> | Redo |
| <kbd>⌘/Ctrl</kbd> + <kbd>E</kbd> | Export |
| <kbd>⌘/Ctrl</kbd> + <kbd>I</kbd> | Quick view |
| <kbd>⌘/Ctrl</kbd> + <kbd>S</kbd> | Save palette |
| <kbd>⌘/Ctrl</kbd> + <kbd>P</kbd> | Open library |
| <kbd>Esc</kbd> | Close dialogs, shades or zen mode |

## 🎨 How palettes are generated

1. Pick a **harmony**: analogous, monochromatic, shades, complementary, split complementary, triadic or square (or let *Auto* choose).
2. Choose a **base hue**, taken from a locked color when there is one, so new colors fit with the ones you kept.
3. Spread **lightness** across the palette so it always has darks, mid-tones and lights.
4. Soften **saturation** at the extremes, since very light and very dark colors look better muted.

Colors are named by finding the nearest of ~250 named colors in the perceptual CIELAB color space.

## 🗂️ Project structure

```
index.html   page markup and toolbar
styles.css   all styling, including the mobile layout
colors.js    color math, naming and palette generation
app.js       state, history, rendering, dialogs and shortcuts
docs/        README images
```

Settings, saved palettes and history are stored in your browser's `localStorage`. Nothing leaves your machine.

## 🙏 Acknowledgements

Inspired by the workflow of [Coolors](https://coolors.co). Hues is an independent project, written from scratch and not affiliated with it.

## 📄 License

[MIT](LICENSE) © 2026 berkeokur
