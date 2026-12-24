# PC Academy

Build. Learn. Diagnose.

Open it at https://pcacademy.kisahkitadigital.com.

PC Academy is a browser-based 3D simulator that teaches how a desktop computer works, how to assemble one, and how to find out why it does not start. It is made for beginners, students, teachers and future technicians. It runs entirely in the browser. There is no account, no server-side data and no paid service behind it.

![The landing page with a computer rendered in real time](docs/screenshots/landing.png)

## What you can do

| Area | What it offers |
| --- | --- |
| Interactive demo | Ten scenes, about three to five minutes. Build a computer, meet a deliberate fault, repair it, start it. |
| Guided build | 17 stages with a dependency map. Each stage has a demonstration, checks, common mistakes, undo and restart. |
| Free build workshop | 48 parts, 28 cables and an empty case. Paste is applied by hand, screws are turned one by one, cables are routed. Incomplete builds are allowed, so you can see how they fail. |
| Hardware explorer | 14 kinds of part to rotate, take apart, see through and compare. The camera moves to each point of interest. |
| Compatibility lab | Instant checks for socket, firmware, memory, clearances, power, connectors, storage and display output. It says "not verified" when a limit is unknown. |
| PC budget builder | Suggests and reviews a parts list for a purpose and a budget in ringgit, with fictional prices. |
| Troubleshooting lab | 25 missions. The fault is drawn from a list of valid causes, and a repair must be proven by a successful start. |
| Repair shop | 17 customer jobs over four ranks, with diagnostic tools, notes and a report. |
| BIOS and boot simulator | Break one thing, watch the start-up sequence, enter a simulated firmware setup and change settings that matter. |
| System installation | Partition a drive and install a simulated Windows-style or Linux-style system. |
| Airflow lab | Turn, slow down or stop each fan, open the panel, and compare the temperatures. |
| Performance lab | 11 workloads with estimated temperature, fan speed, power and bottlenecks, and a comparison of two computers. |
| Learning academy | 10 courses and 53 lessons with a 3D part, a diagram, a task and a knowledge check, in three learning paths. |
| Challenge center | Fix-the-list puzzles, a flawless build, cable management, a mystery fault and a knowledge test. |
| Progress | Component mastery, 15 achievements, a printable certificate per learning path, and a progress file you can save and restore. |

Everything is available in English and Bahasa Melayu, in a dark and a light theme, and in a 2D list view that needs neither WebGL nor a mouse.

## Screenshots

| | |
| --- | --- |
| ![The computer taken apart on the homepage](docs/screenshots/landing-exploded.png)<br>The computer taken apart on the homepage | ![The CPU stage of the guided build](docs/screenshots/cpu.png)<br>The CPU stage of the guided build |
| ![A finished computer in the free build workshop](docs/screenshots/workshop.png)<br>A finished computer in the free build workshop | ![A failed start with the CPU indicator lit](docs/screenshots/boot-failure.png)<br>A failed start with the CPU indicator lit |
| ![The simulated firmware setup](docs/screenshots/bios.png)<br>The simulated firmware setup | ![A successful start with its log](docs/screenshots/boot-success.png)<br>A successful start with its log |
| ![The airflow lab](docs/screenshots/airflow.png)<br>The airflow lab | ![The performance lab during a gaming workload](docs/screenshots/performance.png)<br>The performance lab during a gaming workload |
| ![A repair shop job](docs/screenshots/repair-shop.png)<br>A repair shop job | ![A troubleshooting mission](docs/screenshots/troubleshooting.png)<br>A troubleshooting mission |
| ![The hardware explorer](docs/screenshots/explorer.png)<br>The hardware explorer | ![The same card with a see-through shell](docs/screenshots/xray.png)<br>The same card with a see-through shell |
| ![The compatibility lab in the light theme](docs/screenshots/compatibility.png)<br>The compatibility lab in the light theme | ![A lesson in Bahasa Melayu](docs/screenshots/lesson-malay.png)<br>A lesson in Bahasa Melayu |
| ![The interactive demo](docs/screenshots/demo.png)<br>The interactive demo | ![The first stage of the guided build](docs/screenshots/guided-build.png)<br>The first stage of the guided build |
| ![The 2D list view of a mission](docs/screenshots/list-view.png)<br>The 2D list view of a mission | ![The memory stage of the guided build](docs/screenshots/memory.png)<br>The memory stage of the guided build |

<img src="docs/screenshots/mobile.png" width="260" alt="The guided build on a phone">

## How a build is learned

```mermaid
flowchart LR
  A[Learn the part] --> B[Watch the demonstration]
  B --> C[Install it yourself]
  C -->|refused| D[Read why]
  D --> C
  C -->|accepted| E[Check the stage]
  E --> F{All 17 stages done?}
  F -->|no| A
  F -->|yes| G[Start the computer]
```

## How a fault is found

```mermaid
flowchart LR
  A[Complaint] --> B[Reproduce it]
  B --> C[Look, and use the tools]
  C --> D[Name the cause]
  D --> E[Repair]
  E --> F{Does it start?}
  F -->|no| C
  F -->|yes| G[Report and score]
```

A score counts the diagnosis, the steps, the repair and the proof. Replacing healthy parts, unsafe work and hints cost points. Accessibility tools and time never do.

## Technology

Next.js 16, React 19, TypeScript, Three.js with React Three Fiber and Drei, GSAP, Zustand, Tailwind CSS 4, Vitest and Playwright. The simulation is plain TypeScript with no dependency on React or Three.js.

## How it fits together

```mermaid
flowchart TD
  UI[Interface: 3D view, 2D list, panels] -->|action| ST[Workshop store]
  ST --> AS[applyAction: accept or refuse, and say why]
  AS --> B[(BuildConfiguration)]
  B --> CO[Compatibility]
  B --> BO[evaluateBoot: start-up states and faults]
  B --> TH[Thermal and performance model]
  DB[Parts, faults, lessons] --> AS & CO & BO & TH
  CO & BO & TH --> ST
  ST -->|state| UI
  ST --> SN[Sounds and captions]
```

```
src/data      parts, lessons, missions, jobs, stages, faults (typed content)
src/sim       compatibility, assembly, boot, thermal, scoring (pure functions)
src/store     Zustand stores: workshop, progress, guide, settings
src/scene     Three.js models and scenes (reads the build, never decides)
src/components, src/app   interface and routes
tests         unit, integration and browser tests
```

One plain object, `BuildConfiguration`, describes a computer. Every view and every engine reads that object, and only `applyAction` changes it.

- **Compatibility** compares measurements and standards from the parts database. Each rule returns a verdict with a reason. [COMPATIBILITY_RULES.md](COMPATIBILITY_RULES.md)
- **Start-up** walks through 16 states and stops at the first fault that would stop a real computer. [SIMULATION_ENGINE.md](SIMULATION_ENGINE.md)
- **Heat** is power multiplied by thermal resistance. Paste, mounting pressure, fans, their direction, dust and cables change the resistance. [SIMULATION_ENGINE.md](SIMULATION_ENGINE.md#thermal-model)

More: [ARCHITECTURE.md](ARCHITECTURE.md), [HARDWARE_CATALOG.md](HARDWARE_CATALOG.md), [DEPLOYMENT.md](DEPLOYMENT.md), [CHANGELOG.md](CHANGELOG.md).

## Accessibility

- Every task works in the 2D list view, with buttons, a keyboard and a screen reader in mind.
- Dragging is never required. Shortcuts are listed under **Shortcuts** in the workshop.
- Sound always has a caption or a message. Status is shown with an icon and words, never with colour alone.
- Settings for text size, high contrast, reduced motion, captions, camera speed and three volumes.
- The browser tests check names, headings, contrast in both themes, keyboard use and touch sizes. This is not a formal WCAG audit.

## Test it

```
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

To use a browser that is already installed, set `PW_CHANNEL=chrome` or `PW_CHANNEL=msedge` and skip the install step. See [TESTING.md](TESTING.md).

## Deploy it

The live site runs on Cloudflare Workers as plain files. A push to `main` publishes it. Docker and Node.js hosting work too. See [DEPLOYMENT.md](DEPLOYMENT.md).

## Known limitations

- Part names are fictional. The 3D models are simplified originals made in code. They show where things are and how they connect, and they are not manufacturer-accurate or photorealistic.
- Temperatures, power and performance are educational estimates. They show direction and rough size, not what a specific product will do.
- Motherboard behaviour is described by profiles. Real boards differ, so the manual for your own board always wins.
- Progress lives in one browser. There is no cloud sync. Use **Save to a file** on the progress page to move it.
- Budget prices are invented. They keep a believable order and are not offers.
- A certificate shows that a learning path was completed here. It is not an accredited qualification, and the data behind it can be edited by the person using the browser.
- Rigid-body physics is not used. Parts move along defined paths to defined attachment points, because correct seating matters here and tumbling does not.
- PGA sockets are represented by the AM4 boards. Older sockets, workstations, laptops, overclocking beyond memory profiles, and custom water loops are not covered.
- The Bahasa Melayu text has not been reviewed by a professional translator.
- The 3D workshop works on a phone, in portrait and landscape, but is more comfortable on a larger screen.
- Scores are stored in the browser and can be edited by the person using it. Do not use them as a formal assessment.

## Licence

The source code is under the [MIT licence](LICENSE). Dependencies and the font keep their own licences, listed in [ASSET_LICENSES.md](ASSET_LICENSES.md).
