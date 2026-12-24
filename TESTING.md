# Testing

| Command | What it covers |
| --- | --- |
| `npm run typecheck` | TypeScript in strict mode |
| `npm run lint` | ESLint with the Next.js rules |
| `npm run test:unit` | Compatibility, assembly, boot, thermal and airflow model, screws, paste, system installation, budget, sounds, content, the hardware catalogue and the demo script |
| `npm run test:integration` | All 17 guided stages in three different orders, a complete free build, recovery from mistakes, all 25 missions and all 17 repair shop jobs with every possible cause, BIOS, saved builds, language, stored data of version 1 and damaged data |
| `npm run test:e2e` | The production build in a real browser |

## Browser tests

Run `npm run build` first. Playwright starts the server on port 3100.

To test the static files that Cloudflare publishes, run `npm run build:static`, serve them with `npx wrangler dev --port 3100`, then run `npm run test:e2e`. Playwright uses the server that is already running. Restart Wrangler after each build. To test the live site, set `PW_BASE_URL=https://pcacademy.kisahkitadigital.com`.

| File | Checks |
| --- | --- |
| `home.spec.ts` | The computer comes apart and back together, the memory and airflow previews, the text version without 3D |
| `site.spec.ts` | Every page opens, every link leads somewhere, menus by keyboard, language and theme, a lesson, saving and restoring progress |
| `demo.spec.ts` | The whole demo with the failure, the repair and the successful start |
| `guided.spec.ts` | Each of the 17 stages by itself, every task |
| `workshop.spec.ts` | A small computer built by hand, started, broken and repaired |
| `missions.spec.ts`, `career.spec.ts` | A mission, hints, challenges, and a repair shop job from evidence to report |
| `airflow.spec.ts`, `os-install.spec.ts`, `learn.spec.ts` | Airflow lab, both system installations, budget, explorer, learning paths, performance lab |
| `progress.spec.ts` | Progress of version 1, damaged progress, a certificate, stored volumes |
| `access.spec.ts` | Names, headings, ids and contrast on 16 pages in both themes, installing a part with the keyboard, the skip link |
| `scene.spec.ts` | The 3D canvas is really drawn, and the workshop works without WebGL |
| `layout.spec.ts`, `sizes.spec.ts` | No sideways overflow in either language, and no control cut off at 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, 1366 × 768 and 1920 × 1080 |
| `mobile.spec.ts` | The folding panel, landscape, and the size of touch targets on a phone |

Every test fails on a script error, a console error or a failed request, which includes anything the content security policy blocks.

`PW_CHANNEL=chrome` or `msedge` uses an installed browser. `PW_ENGINES=1` adds Firefox and WebKit for the parts of the site that do not need 3D. Install them with `npx playwright install firefox webkit`. Continuous integration runs them on every pull request.

## Performance

`node scripts/measure.mjs / /performance` opens pages in a running build and prints load sizes, paint times, layout shift, frames per second, draw calls and memory. The table compares version 1.0 with version 2.0 on the same computer: Windows 11, Chrome, 1440 × 900, **High** graphics.

| Page | Layout shift | Frames per second | Draw calls per frame | Transferred KB | 3D ready, ms |
| --- | --- | --- | --- | --- | --- |
| Home | 0 → 0 | 60 → 59 | 676 → 419 | 712 → 834 | 2931 → 3055 |
| Demo | 0 → 0 | 60 → 60 | 442 → 0 at rest | 635 → 733 | 2260 → 2595 |
| Workshop, empty | 0.001 → 0.003 | 60 → 60 | 4 → 0 at rest | 629 → 736 | 1047 → 1058 |
| Explorer | 0.144 → 0.048 | 60 → 60 | 12 → 0 at rest | 715 → 831 | 1000 → 1072 |
| Performance lab, running | 0.007 → 0.036 | 50 → 47 | 1336 → 802 | 627 → 712 | 1925 → 2075 |
| Academy | 0 → 0 | 60 → 60 | none | 432 → 560 | no 3D |

Without a graphics card (Chrome with software rendering, airflow lab with the computer running) version 2.0.0 drew 9 frames in 8 seconds and version 2.0.1 draws 46. With a graphics card the two versions measure the same.

The models have more detail, so a page loads about 100 KB more, and the performance lab runs slightly slower at High while the airflow is shown. **Auto** steps down when frames are slow.

## Last local run

25 December 2026, Windows 11, Node.js 22.14.

| Suite | Result |
| --- | --- |
| Unit and integration | 330 passed |
| Browser, Google Chrome, all files | 103 passed |
| Browser, Microsoft Edge, all files, version 2.0.0 | 102 passed |
| `npm audit` | 0 known vulnerabilities |

## Checks by eye

Done in Chrome against the running application, from screenshots of every item: homepage and teardown, demo, guided build with the CPU and memory stages close up, workshop with a mid tower, a small ITX and a liquid-cooled computer and a dual-tower cooler, exploded and X-ray views, explorer, compatibility, troubleshooting, repair shop, failed and successful starts, BIOS, airflow, performance, certificate, settings, phone in portrait and landscape, dark and light themes, English and Bahasa Melayu.

## Not covered

- Real phones and tablets, and Safari on a Mac or iPhone. WebKit on Linux is close to Safari, not the same.
- 3D in Firefox and WebKit. The automated tests there use the 2D view.
- Screen reader software, and a formal accessibility audit.
- Sound by ear. Tests check which sound belongs to an action, not how it sounds.
- Low-end graphics hardware.
- A professional review of the Bahasa Melayu text.
