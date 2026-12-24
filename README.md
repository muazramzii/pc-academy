# PC Academy

Build. Learn. Diagnose.

Open it at https://pcacademy.kisahkitadigital.com.

PC Academy is a browser-based 3D simulator that teaches how a desktop computer works, how to assemble one, and how to find out why it does not start. It runs entirely in the browser. There is no account, no server-side data and no paid service behind it.

![The landing page with a computer rendered in real time](docs/screenshots/landing.png)

## What you can do

| Area | What it offers |
| --- | --- |
| Interactive demo | Ten scenes, about three to five minutes. Build a computer, meet a deliberate fault, repair it, start it. |
| Guided build | 17 stages with a dependency map. Each stage has a demonstration, checks, common mistakes, undo and restart. |
| Free build workshop | 47 parts, 27 cables and an empty case. Incomplete builds are allowed, so you can see how they fail. |
| Hardware explorer | 14 kinds of part to rotate, take apart, see through and compare, with 12 topics of explanation each. |
| Compatibility lab | Instant checks for socket, firmware, memory, clearances, power, connectors, storage and display output. |
| Troubleshooting lab | 25 missions. The fault is drawn from a list of valid causes, and a repair must be proven by a successful start. |
| BIOS and boot simulator | Break one thing, watch the start-up sequence, enter a simulated firmware setup and change settings that matter. |
| Performance lab | Seven workloads with estimated temperature, fan speed, power and bottlenecks, and a comparison of two computers. |
| Learning academy | 8 courses and 43 lessons with a 3D part, a diagram, a task and a knowledge check. |
| Challenge center | Fix-the-list puzzles, a flawless build, cable management, a mystery fault and a knowledge test. |
| Achievements, progress, glossary, settings | 10 achievements, a progress file you can save and restore, 71 terms, and accessibility options. |

Everything is available in English and Bahasa Melayu, in a dark and a light theme, and in a 2D list view that needs neither WebGL nor a mouse.

| | |
| --- | --- |
| ![Exploded view with labels](docs/screenshots/landing-exploded.png) | ![A failed start with the CPU indicator lit](docs/screenshots/boot-failure.png) |
| ![The guided build](docs/screenshots/guided-build.png) | ![The simulated firmware setup](docs/screenshots/bios.png) |
| ![The performance lab during a gaming workload](docs/screenshots/performance.png) | ![A troubleshooting mission](docs/screenshots/troubleshooting.png) |
| ![The compatibility lab in the light theme](docs/screenshots/compatibility.png) | ![A lesson in Bahasa Melayu](docs/screenshots/lesson-malay.png) |

## Run it

You need Node.js 20.19 or newer.

```
npm ci
npm run dev
```

Open http://localhost:3000.

For a production build:

```
npm run build
npm start
```

With Docker:

```
docker compose up --build
```

No environment variables are required. `.env.example` lists the optional ones.

## Try the demo

1. Open the site and choose **Try interactive demo**, or go to `/demo`.
2. Follow the panel on the right. Select a part, rotate it when it does not line up, and install it. **Do this step for me** helps if you are stuck.
3. In scene 7 press the power button. The computer does not start. Look for the reason before you ask for a hint.
4. Switch the power off, connect what is missing, and start again.
5. The last screen shows what you installed, which errors you found and corrected, and your score.

Prefer the keyboard or a screen reader? Switch to **2D list** above the view. Every action is a button there.

## Technology

Next.js 16, React 19, TypeScript, Three.js with React Three Fiber and Drei, GSAP, Zustand, Tailwind CSS 4, Vitest and Playwright. The simulation is plain TypeScript with no dependency on React or Three.js.

## How it fits together

```
src/data      parts, lessons, missions, stages, faults (typed content)
src/sim       compatibility, assembly, boot, thermal, scoring (pure functions)
src/store     Zustand stores: workshop, progress, guide, settings
src/scene     Three.js models and scenes (reads the build, never decides)
src/components, src/app   interface and routes
```

One plain object, `BuildConfiguration`, describes a computer. The 3D view, the 2D view, the compatibility checks, the boot sequence and the thermal model all read that object. The interface sends actions such as `install` or `connect`; `applyAction` accepts or refuses them and explains why. When you press the power button, `evaluateBoot` walks through the start-up states and stops at the first fault that would stop a real computer.

Read more in [ARCHITECTURE.md](ARCHITECTURE.md), [HARDWARE_SIMULATION.md](HARDWARE_SIMULATION.md) and [COMPATIBILITY_RULES.md](COMPATIBILITY_RULES.md).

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

The live site runs on Cloudflare Workers as plain files. Every push to `main` is built and published by Cloudflare with these settings:

| Setting | Value |
| --- | --- |
| Build command | `npm run build:static` |
| Deploy command | `npx wrangler deploy` |
| Address and folder | [wrangler.jsonc](wrangler.jsonc) |

`npm run build:static` writes the site to `out`, with a `_headers` file made from [security-headers.json](security-headers.json). Any static host can serve that folder. To go back to an earlier version, open the `pc-academy` Worker in Cloudflare, then Deployments, and roll back.

To run your own server instead:

`npm run build` writes a standalone server to `.next/standalone`. `npm start` copies the static files next to it and starts it. The Docker image does the same as an unprivileged user on port 3000. Any host that runs Node.js or containers works. All pages are generated at build time, and no database is needed.

## Known limitations

- Part names are fictional. The 3D models are simplified originals made in code. They show where things are and how they connect, and they are not manufacturer-accurate or photorealistic.
- Temperatures, power and performance are educational estimates. They show direction and rough size, not what a specific product will do.
- Motherboard behaviour is described by profiles. Real boards differ, so the manual for your own board always wins.
- Progress lives in one browser. There is no cloud sync. Use **Save to a file** on the progress page to move it.
- Rigid-body physics is not used. Parts move along defined paths to defined attachment points, because correct seating matters here and tumbling does not.
- PGA sockets are represented by the AM4 boards. Older sockets, workstations, laptops, overclocking beyond memory profiles, and custom water loops are not covered.
- The Bahasa Melayu text has not been reviewed by a professional translator.
- The interface is designed for a desktop first. It works on a phone, but the 3D workshop is more comfortable on a larger screen.
- Scores are stored in the browser and can be edited by the person using it. Do not use them as a formal assessment.

## Licence

The source code is under the [MIT licence](LICENSE). Dependencies and the font keep their own licences, listed in [ASSET_LICENSES.md](ASSET_LICENSES.md).
