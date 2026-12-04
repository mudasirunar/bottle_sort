# 🍾 Bottle Sort

A fast, mobile-friendly web puzzle game inspired by the viral hidden-box bottle-sorting challenge.

Arrange your bottles above the mystery crate to match the hidden order inside. After every swap, you're told **how many bottles are in the exact right spot**—use deduction to crack the full sequence in as few moves as possible!

**Version:** `0.3.1`

## Features
- **4 Difficulty Levels:** Easy (4), Medium (5), Hard (6), and Extreme (7) with a fresh random arrangement every round.
- **Two-Stage Gameplay:** Place your bottles into the crate slots, then tap any two bottles to swap with instant auto-check feedback.
- **Custom 2.5D SVG Assets:** Hand-crafted vector bottles with unique shapes, colors, and glass highlights.
- **3D Reveal & Celebration:** Watch the mystery crate flip open to reveal the hidden bottles aligned with yours, complete with confetti.
- **Procedural Audio (`Web Audio API`):** Built-in sound effects and toggleable background music—no external audio downloads required.
- **Local High Scores:** Saves your fewest moves per difficulty in `localStorage`.
- **Mobile-First Design:** Responsive layout with tap-to-swap controls and optional haptic feedback.

## Project Structure
```text
bottle_sort/
├── index.html
├── assets/
│   └── favicon.svg
├── css/
│   ├── base.css
│   ├── screens.css
│   ├── board.css
│   └── animations.css
└── js/
    ├── config.js
    ├── storage.js
    ├── bottles.js
    ├── sound.js
    ├── game.js
    ├── effects.js
    └── ui.js