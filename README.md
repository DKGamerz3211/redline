# REDLINE

A browser-based 3D driving and motorsport game focused on simulation-oriented vehicle handling.

## Current milestone

**Foundation / 3D application bootstrap**

The current foundation includes:
- TypeScript + Vite application setup
- Three.js renderer wrapper
- Central game lifecycle
- Animation loop with delta-time clamping
- Scene and camera manager
- Basic lighting and temporary test environment

Vehicle physics, driving controls, racing, progression, and multiplayer are not implemented yet.

## Requirements

- Node.js LTS
- npm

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

The repository is intended to be connected to Vercel. Production deployments will be created from pushes to the repository's production branch.

## Technology

- TypeScript
- Three.js
- Rapier 3D (reserved for the upcoming physics milestone)
- Vite