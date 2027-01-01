# REDLINE // AIR COMMAND

A browser-based 3D fighter-jet flight game built with TypeScript, Three.js, and Vite.

## Current build

- Procedural fictional fighter aircraft with fuselage, canopy, wings, twin engine nacelles, tail surfaces, navigation lights, and exhaust glow.
- Island theater with ocean, runway, terrain, mountain formations, vegetation, and cloud clusters.
- Arcade flight model with throttle, pitch, roll, yaw, airbrake, and altitude floor.
- Chase, cockpit, nose, and orbit camera modes.
- Skyline Circuit training mission with eight checkpoint rings.
- Flight HUD, mission briefing, pause control, and responsive start screen.

## Controls

- W / S: increase / decrease throttle
- Arrow up / down: pitch
- Arrow left / right: roll
- Q / E: yaw
- Space or B: airbrake
- C: cycle camera
- F1: cockpit, F2: nose, F3: chase, F4: orbit
- Drag the mouse over the game view: orbit look in orbit camera

## Development

```bash
npm install
npm run dev
```

## Validation

```bash
npm run typecheck
npm run build
npm run preview
```

## Deployment

The project remains linked to the existing Vercel project. Pushes to the main branch trigger production deployments.

## Technology

- TypeScript
- Three.js
- Vite
