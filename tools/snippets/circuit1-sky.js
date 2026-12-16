/* Implementation note: Circuit 01's sky extension is embedded in index.html
   beside VR_CITY_LENGTH. It is intentionally not a separate browser dependency,
   preserving the game's single-file/offline export. The integrated version
   includes wrapped lap-distance handling, immutable 4 km city sampling,
   a quintic 600 m climb (28.125% peak grade), SI grade gravity,
   rolling/aerodynamic resistance, tyre-limited drive/braking, yaw-aware rail
   contact and surface-distance correction. Downtown routing remains unchanged.
   Regression checks: node volt-rush/tools/check-sky.cjs
   Browser checks: node volt-rush/tools/vr-shot.mjs <local-url> --steps=volt-rush/tools/sky-regression.json
*/
