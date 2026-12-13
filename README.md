# VOLT RUSH — World Tour Edition

A browser-based 3D arcade racing game. Single HTML file, no build step, no CDN, no network calls — Three.js r160 is embedded directly in the document, so the game runs fully offline once loaded.

## Play

**Live:** https://underlying-principle.github.io/volt-rush/

Or open `index.html` in any modern desktop or mobile browser.

## Contents

| | |
|---|---|
| Circuits | 6 — Neon Metropolitan, Azure Coast, Crimson Canyon, Alpine Pass, Midnight District, World Tour |
| Vehicles | 3 — AERON GT (Class A), VORTEX R (Class S), ZENITH X (Class S+) |
| Race modes | Grand Prix (3 laps, 10-car grid), Sprint (1 lap), Time Trial (solo, ghost replay) |
| Customisation | 8 body paints, unlockable cars purchased with race earnings |
| Rendering | Three.js r160 / WebGL, adaptive DPR, 3 quality tiers, 3 camera views |
| Persistence | `localStorage` — credits, owned cars, selected paint, best laps |

## Controls

| Action | Keyboard |
|---|---|
| Steer / throttle / brake | `W` `A` `S` `D` or arrow keys |
| Nitro | `Space` |
| Drift | `Shift` |
| Camera view | `C` |
| Pause | `P` or `Esc` |
| Restart race | `R` |
| Mute | `M` |
| Fullscreen | `F` |
| Start race / confirm | `Enter` |

Touch controls appear automatically on mobile.

## Repository layout

```text
volt-rush/
├── index.html            # the entire game (HTML + CSS + JS + embedded Three.js)
├── PROJECT_CONTEXT.md    # durable project context — read this first
├── CHANGELOG.md
├── README.md
└── .nojekyll             # serve index.html as-is on GitHub Pages
```

`index.html` is the build artefact and the source of truth right now. The modular `src/` architecture described in `PROJECT_CONTEXT.md` is the intended direction, not the current state.

## Development

There is nothing to install and nothing to compile. Edit `index.html`, refresh the browser.

For an AI-assisted workflow: read `PROJECT_CONTEXT.md` first, then `index.html`. Changes are proposed as patches against `main` and applied locally before pushing.

## Licence

Three.js is MIT licensed (© 2010–2023 Three.js Authors), embedded in `index.html`. Game code and assets: all rights reserved unless stated otherwise.
