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

## V2 — Grade 1 to SHS
The original ten open laboratories remain available. /lab now adds 60 grade-specific lessons (five each for Primary 1–6, JHS 1–3 and SHS 1–3) across number, algebra, geometry/measurement and data. See src/lab/curriculum.ts. These are original pilot lessons informed by Ghana's NaCCA documents: lower and upper primary (2019), JHS Common Core Programme (2020), and SHS secondary mathematics (2023). They are not claimed to cover every curriculum indicator or to be officially approved. Teacher review is required.

/lab/instruments provides interactive practice with ruler, protractor, compass, circle, measuring cylinder, balance, calculator, stopwatch and graphing tools. /lab/progress provides local pseudonymous learner profiles, real best scores, attempt tracking, CSV review, JSON export/import with merging by learner ID. No cloud account, automatic cross-device sync, school authentication or secured teacher role yet. The original demo dashboard values are explicitly labelled. Export/import uses trusted local files; users should use aliases and protect shared devices.

The explicit offline copy installer uses a versioned same-origin cache of built static resources; an online HTTP error is not bypassed. Offline copy retains private app content locally, so use only trusted devices and remove it when finished. It does not sync progress. The source build emits the service worker after Vite. VR calibration and gaze duration persist locally, with a motion-data check before headset mode; real headset test still required.
