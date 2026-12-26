# Mezzo Maths Reality Builder

A clean deployable React/Vite app for practical mathematics missions where students use maths to build real-world objects.

## Local setup

```bash
npm install
npm run dev
```

Open the local Vite URL, usually `http://localhost:5173`.

## Production build

```bash
npm run build
npm run preview
```

## Vercel deployment

- Framework: Vite
- Install command: `npm install`
- Build command: `npm run build`
- Output directory: `dist`

The included `vercel.json` supports browser refresh on nested routes.


## Mezzo VR smartphone staging upgrade

Run `npm ci`, `npm test`, `npm run typecheck`, `npm run build` and `npm run preview`. Open `/vr-preview` to choose Footbridge or Smart Parking. Static hosts without history fallback can build using `VITE_HASH_ROUTER=1 npm run build`.

- Phone viewer: Three.js stereo cameras, separate eye render targets, optional radial lens-warp adjustment, adjustable field of view and eye separation, browser orientation permission, recenter, touch controls, head-directed dwell selection and standard paired gamepad/keyboard controls.
- Footbridge: seven original missions, thirty actions, original scenario/assessment/notes/progress are retained. The shared immersive scene responds to survey/construction/test state. Navigate unlocked sessions inside the viewer; complete written calculations and choices in the original touchscreen activity. Crossing replay is limited to suitable existing test results. The visual scene is schematic, not an engineering model.
- Parking: finish six construction questions to unlock the lab; all three original puzzle levels and maths-before-movement rules are retained. One controller preserves selections, pending answers and moves when switching between 2D, 3D and phone VR; restarting the mission resets the puzzle.
- Normal browser and advanced WebXR entry remain separate from passive phone VR. Use a secure HTTPS origin, landscape phone, working WebGL2 and motion data. Confirm image clarity/eye calibration with the actual headset; no manufacturer-specific RCT-V10Pro profile has been verified.
- No paid SDKs or APIs. Existing frontend-only login/dashboard demonstrations are unchanged. Do not enter real learner information during this pilot.
- `npm test` exercises orientation helpers, visual stage gating, dwell threshold, eye-spacing bounds, collision checks and BFS solvability of all three parking levels.
- `tests/vr-smoke.mjs` is an optional browser smoke test; run against a local dev server with Playwright and working Chromium/WebGL2, specifying `PLAYWRIGHT_MODULE` and `CHROMIUM_PATH` if needed. The local automated browser binary was unavailable in the build environment. A separate cloud-browser check verified the original project UI, Footbridge assessment/session gating and parking construction/maths/mode persistence, but WebGL was disabled there. Real headset/gaze/gamepad/performance acceptance is still pending.

## Virtual Mathematics Laboratory (staging)
Open /lab (or #/lab on Sites). Ten interactive experiments: solid geometry, fractions, vectors, transformations, mensuration, trigonometry, algebra, probability, graphs and modelling. Each provides a 2D diagram, optional shared 3D / phone VR viewer, guided observations, challenge and three-question assessment. Mastery is browser-local only, not synced to teacher accounts. Footbridge and Parking include links to relevant lab topics. No new dependency, paid API, or subscription. The 3D headset path requires WebGL, suitable motion sensors, and physical headset calibration; real-world validation remains outstanding. The first release is a foundational pilot, not a full grade-by-grade curriculum.
