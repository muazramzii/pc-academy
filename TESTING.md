# Testing

| Command | What it covers |
| --- | --- |
| `npm run typecheck` | TypeScript in strict mode |
| `npm run lint` | ESLint with the Next.js rules |
| `npm run test:unit` | Compatibility, assembly, boot, thermal model, content and the demo script |
| `npm run test:integration` | All 17 guided stages in three different orders, a complete free build, recovery from mistakes, every mission, BIOS, saved builds, language, stored progress |
| `npm run test:e2e` | The production build in a real browser |

## Browser tests

Run `npm run build` first. Playwright starts the server on port 3100.

To test the static files that Cloudflare publishes, run `npm run build:static`, serve them with `npx wrangler dev --port 3100`, then run `npm run test:e2e`. Playwright uses the server that is already running. If Wrangler cannot open its database on Windows because the project path is long, add `--persist-to` with a short folder.

To test the live site, set `PW_BASE_URL=https://pcacademy.kisahkitadigital.com` before `npm run test:e2e`.

- `site.spec.ts` opens every page, follows every link, uses the menus by keyboard, switches language, passes a lesson.
- `demo.spec.ts` plays the whole demo, including the failure, the repair and the successful start.
- `workshop.spec.ts` covers the guided build, a free build, a missing part and a saved build.
- `missions.spec.ts` solves missions and challenges.
- `scene.spec.ts` checks that the 3D canvas is really drawn, and that the workshop still works without WebGL.
- `layout.spec.ts` checks 20 pages in both languages for sideways overflow, on a desktop and a phone size.

Every browser test fails on a script error, a console error or a failed request.

Set `PW_CHANNEL=chrome` or `msedge` to use an installed browser.

## Last local run

24 December 2026, Windows 11, Node.js 22.14, Google Chrome.

| Suite | Result |
| --- | --- |
| Unit | 155 passed |
| Integration | 51 passed |
| Browser | 54 passed |
| `npm audit` | 0 known vulnerabilities |

## Checks by eye

Done in Chrome against the running application: landing page scroll sequence, demo, workshop, explorer, BIOS, performance lab, missions, challenges and lessons; ATX, Micro-ATX, Mini-ITX and liquid-cooled builds; exploded, X-ray, airflow and first-person views; dark and light themes; English and Bahasa Melayu; desktop and phone sizes; installing a CPU with the mouse.

Not covered: Firefox and Safari, real phones and tablets, screen reader software, and low-end graphics hardware. The automated suite uses the 2D view for long flows and checks 3D separately.
