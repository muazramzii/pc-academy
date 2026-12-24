# Architecture

## Layers

| Layer | Folder | Knows about |
| --- | --- | --- |
| Hardware database and learning content | `src/data` | Types only |
| Engines: compatibility, assembly, boot, thermal, troubleshooting, scoring | `src/sim` | Data and types |
| Persistence and session state | `src/store` | Engines |
| Rendering | `src/scene` | Engines, stores |
| Interaction and pages | `src/components`, `src/app` | Everything above |

Dependencies point upward in this table. `src/sim` never imports React, Three.js or a store, so every rule can be tested in Node without a browser.

## One source of truth

`BuildConfiguration` in `src/sim/types.ts` is a serialisable object with the installed parts, cable states, mounting details, firmware settings and hidden faults. Nothing else stores the state of a computer. The 3D scene places a model wherever the build says there is a part. It cannot install anything by overlap.

## From click to result

1. A person drags a part, presses a button in the panel, uses a shortcut, or chooses a row in the 2D view.
2. The workshop store (`src/store/workshop.ts`) turns that into an `Action`.
3. `applyAction` in `src/sim/assembly.ts` checks compatibility, orientation, dependencies and safety. It returns a new build or a refusal with a code and a message in both languages.
4. The store records undo history, mistakes and unsafe attempts, plays a sound with a visible caption, and updates the view.
5. The power button calls `evaluateBoot` in `src/sim/boot.ts`. The result is a list of timed events. The store plays them back, and the lights, fans, monitor and captions follow.

Demo, guided build, missions, challenges and the free workshop share this path. They differ in the starting build and in what they watch for.

## Engines

| File | Purpose |
| --- | --- |
| `compat.ts` | Checks a parts list and explains each result |
| `assembly.ts` | Applies or refuses actions, assembly graph, cable score |
| `boot.ts` | Finds every fault and runs the start-up state machine |
| `thermal.ts` | Lumped thermal model, workloads, bottleneck estimate |
| `observe.ts` | What a person can see at a slot or connector, available choices, dependency graph |
| `inject.ts` | Puts a chosen fault into a working build |
| `lab.ts`, `guide.ts` | Support for the labs and the guided stages |
| `scoring.ts`, `progress.ts` | Scores, levels, achievements, reading progress of any version |
| `screws.ts`, `paste.ts` | Tightening order and passes, spread of a dab of thermal paste |
| `airlab.ts` | Airflow lab set-ups, and what the air does in words |
| `osinstall.ts` | Steps, partitions and mistakes of a system installation |
| `career.ts`, `diagnostics.ts` | Repair shop ranks and scores, readings of the diagnostic tools |
| `budget.ts` | Suggests and reviews a parts list for a purpose and a budget |
| `powerstate.ts`, `sounds.ts` | Name of the current power state, and which sound belongs to an action |
| `migrate.ts` | Reads a saved build of any version |

## Rendering

- Models are built in code in `src/scene/models` at a scale of one unit to 100 mm, from the dimensions in the parts database. Text and circuit patterns are drawn on canvases at run time, so there are no model or texture files to download.
- `src/scene/layout.ts` holds the positions of slots, connectors, cable paths and camera views. The 3D view and the interaction layer use the same numbers.
- Repeated geometry such as pins, fins and vents is instanced. Geometry and materials are cached.
- `Stage.tsx` applies the graphics preset (pixel ratio, shadow size, antialiasing, environment size, bloom), pauses when the view is off screen, recovers from a lost WebGL context, and falls back when WebGL is missing or the scene fails. **Auto** starts from the kind of device and steps down when frames are slow. It does not read or store any device details.
- `pulse.ts` draws frames on request. A still scene costs no GPU time. Shadows are drawn again only while something moves, so a running fan does not redraw them.
- The pictures in the parts list are rendered from the same models by `scripts/thumbs.mjs`. Run it again after you change a model.
- The 3D code is loaded with a dynamic import, so text pages do not wait for it.

## State and storage

| Key in local storage | Content |
| --- | --- |
| `pc-academy-settings` | Language, theme, graphics, room, volumes, motion, text size, contrast, 2D view |
| `pc-academy-progress` | Lessons, stages, missions, jobs, scores, achievements, finished paths |
| `pc-academy-build` | The build saved from the workshop |
| `pc-academy-progress-backup`, `…-damaged` | The last progress that could be read, and a copy that could not |

Stores skip automatic hydration and are loaded after the first render, so the static HTML and the browser agree. An imported progress file is checked field by field before it is accepted.

Every store has a version number. One reading function per store (`readProgress`, `readSettings`, `readBuild`) accepts any older version, keeps good values, drops impossible ones and fills in new fields. When the stored text itself is damaged, `src/store/storage.ts` sets it aside, restores the backup, and the progress page says what happened.

## Security

- No user content reaches HTML as markup. React escapes the learner's name, and nothing else is typed in.
- Each finished page carries a content security policy with the fingerprints of its own inline scripts. The browser refuses any other script. `scripts/build-static.mjs` writes it, and `security-headers.json` holds the shared headers.
- No requests leave the site: no analytics, no external fonts, no third-party scripts, no keys.
- `npm audit` runs in continuous integration and fails on high or critical findings.

## Decisions

- **No physics engine.** Snapping to typed attachment points with an orientation check teaches more than collisions, and it is deterministic. React Three Rapier would add weight without adding understanding.
- **No GLB files.** Code-built models keep licences clear, load quickly and always match the dimensions the compatibility engine uses.
- **No accounts.** Guest progress is complete without them. `src/store/progress.ts` is the single place to add sync later.
- **No artificial intelligence at run time.** Every verdict comes from a rule you can read and test.
