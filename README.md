<p align="center">
  <img src="images/logo.svg" alt="Cranberryjoy logo" width="90%">
</p>

<h1 align="center">Cranberryjoy</h1>

<p align="center"><em>A gradient studio for designing, testing, and exporting colour.</em></p>

<p align="center">
  <a href="https://darsh-sudo-cloud.github.io/gradient-studio/"><img src="https://img.shields.io/badge/Live_demo-ff4d5a?style=for-the-badge&logo=githubpages&logoColor=white" alt="Live demo"></a>
  <img src="https://img.shields.io/badge/HTML-E34F26?style=for-the-badge&logo=html5&logoColor=white" alt="HTML">
  <img src="https://img.shields.io/badge/CSS-1572B6?style=for-the-badge&logo=css3&logoColor=white" alt="CSS">
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="MIT license">
</p>

<p align="center"><b>Made by Darsh Vora</b></p>

---

## Overview

Cranberryjoy is a browser tool for designing CSS gradients. You shape the gradient on a live preview, check that text stays readable on it, and export the code in the format you need.

I built it because most gradient tools I tried were either cluttered or too basic. This one keeps every option behind a single icon rail, so the preview stays in focus. It's written in plain HTML, CSS, and JavaScript, with no libraries and no build step.

## Access it through

 https://darsh-sudo-cloud.github.io/Cranberryjoy/

## Features

**Gradient design**
- Linear, radial, and conic gradients
- Angle control, with the conic start point set by the same slider
- Two to six colour stops
- Draggable stop markers on a timeline bar, with click-to-add
- Per-stop colour picker, hex input, and position field
- Reverse and evenly-space tools for quick rearranging
- Shuffle for random starting points

**Effects and motion**
- Animated shifting gradient with adjustable speed
- Film grain overlay
- Glow from the first colour
- Overlay wash with 12 blend modes and adjustable opacity

**Background**
- Animated ambient layer that drifts in the colours of your gradient
- Light scan lines and sparks, which you can turn down or off

**Accessibility and checking**
- Contrast checker that reports the worst-case ratio across all stops, with WCAG 2.1 grades (AA and AAA)
- Reduced-motion support: the ambient background stops animating when your system asks for less motion

**Presets and saving**
- Eight starting presets
- Save favourite gradients in your browser, with names

**Export**
- CSS (with the blend mode when an overlay is on)
- Tailwind arbitrary value
- SVG linear gradient
- Hex palette list
- Copy to clipboard or download as a file

**Workflow**
- Undo and redo, with Ctrl+Z and Ctrl+Y
- Keyboard shortcuts: `R` to shuffle, `1` to `8` to open each panel

## How to use

1. Open the live demo, or open `index.html` in a browser.
2. Pick a type on the **Type** panel and set an angle.
3. Open **Stops** to add, drag, or edit colours.
4. Use **Motion** to animate the gradient or turn on the glow.
5. Check text colour on **Contrast**.
6. Save the look under **Saved**, then copy or download it from **Export**.

## Project structure

```
gradient-studio/
├── index.html      # The whole app: markup, styles, and logic in one file
├── images/
│   └── logo.svg    # Logo used at the top of this README
├── LICENSE
└── README.md
```

## Limitations

- **Saved gradients stay in the browser.** They're stored in local storage, so they won't follow you to another computer or browser.
- **SVG export is linear only.** Radial and conic gradients are exported as linear ones, so the shape will differ.
- **Tailwind export ignores the overlay.** The arbitrary value doesn't include the blend mode.
- **Contrast checks text against the stops only.** It doesn't account for the overlay wash or the ambient background, so the real result can differ.
- **Copy may fail when opened from a file.** Some browsers block clipboard access on local files. The app falls back to a manual copy, but the live demo works normally.
- **The ambient background uses animation.** It's controlled by the Ambient layer slider and is turned off when reduced motion is set. On older devices, lower it if the page feels slow.
- **Limited stop count.** The app allows two to six stops, which covers most designs but not complex multi-stop work.

## Ideas for next time

- Add a sensor-driven mode that changes colours from live temperature readings
- Support more than six stops
- Export a PNG preview
- Sync saved gradients to a file you can import

## License

MIT. See [LICENSE](LICENSE).
