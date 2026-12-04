# GM DRIFT: UZBEKISTAN — v0.1

Android-first, mobile-browser 3D driving prototype featuring the supplied Chevrolet Onix GLB model.

## Current prototype
- Loads `public/models/chevrolet_onix.glb`
- Lightweight Three.js scene with a starter road district
- Touch controls: steering, throttle, brake, handbrake
- Follow camera and speed display
- Low-cost rendering defaults (no real-time shadows, capped pixel ratio)

## Run locally
1. Install Node.js (18+ recommended).
2. In this folder run `npm install`.
3. Run `npm run dev`.
4. Open the shown local URL on a phone on the same Wi-Fi, or use the browser on the computer.

## Deploy to Vercel
Import this GitHub repository in Vercel and keep the detected Vite settings:
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm install`

The deployable site is generated in `dist/`.

## Notes
This is an early playable prototype, not a finished open-world game. The current vehicle movement is arcade-style placeholder physics; the next development pass should add proper wheel colliders/suspension, collision boundaries, a larger streamed map, and mobile performance testing.
