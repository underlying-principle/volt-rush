# Victory ceremony art

`<name>-fg.webp` / `<name>-bg.webp` / `rig.js` are generated from the roster
portraits by `tools/build_victory.py`. `../victory.js` animates them live.

## Using real video clips instead (optional)

The live animation moves the still portrait, so it cannot invent new limb poses
(raising an arm, turning round). For that, use an image-to-video tool:

1. Upload `public/drivers/<name>.webp` as the start frame.
2. Prompt, e.g. "The racer celebrates winning: pumps a fist, laughs, turns to the
   car and back. Same face, body and suit. Locked camera, 6 seconds, seamless loop."
3. Save the result as `public/victory/<name>.mp4` (H.264).
4. Add `<name>: 'victory/<name>.mp4'` to `CLIPS` at the top of `public/victory.js`.
