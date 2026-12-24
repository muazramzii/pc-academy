# Contributing

## Set up

Install Node.js 20.19 or newer, then run `npm ci` and `npm run dev`.

## Before you open a pull request

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and `npm run test:e2e`. Look at your change in a browser, in both themes and both languages.

## Rules of the project

- **Rules live in `src/sim`.** The interface and the 3D scene display results. They do not decide them.
- **Every visible text has English and Bahasa Melayu.** The `L` type requires both.
- **Be honest about estimates.** Label them, and do not present them as measurements.
- **Safety first.** Never suggest working inside a powered computer, opening a power supply, or swapping modular cables between units.
- **No fake controls.** If something is not finished, leave it out.
- **Colour is never the only signal.** Add an icon or words. Sound always has a caption.
- **Only original or properly licensed assets.** Add each external one to `ASSET_LICENSES.md`.
- **Use fictional product names** and real standards.

## Common changes

- A part: `src/data/hardware.ts`, then `npx vitest run tests/unit/catalog.test.ts -u` for the catalogue and `node scripts/thumbs.mjs <id>` for its picture
- A fault: add its id to `FaultId`, detect it in `diagnose`, explain it in `src/data/faults.ts`, inject it in `inject.ts`
- A mission: `src/data/missions.ts`. A test solves every mission with every possible cause
- A lesson: `src/data/lessons`

## Commits

Write short messages that say what changed, for example `Add radiator clearance check`. Work on a branch and open a pull request to `main`.
