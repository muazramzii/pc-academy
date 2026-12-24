# Assets and licences

## Made for this project

| Asset | How it is made | Licence |
| --- | --- | --- |
| All 3D models | Built in code, `src/scene/models`. Simplified and original, not copied from a manufacturer | MIT, with the source |
| Circuit patterns, labels and screens | Drawn on canvases at run time, `src/scene/gfx.ts` | MIT |
| Lighting environment | Generated from light shapes in code, no image file | MIT |
| Diagrams | SVG written in `src/components/Diagram.tsx` | MIT |
| Icons and site icon | SVG in the source | MIT |
| Sound effects | Synthesised with the Web Audio API, `src/lib/sound.ts`. No recordings and no audio files, see the list below | MIT |
| Pictures in the parts list, `public/parts` | Rendered from the 3D models with `scripts/thumbs.mjs` | MIT |
| Certificate | HTML and SVG, `src/components/Certificate.tsx` | MIT |
| Part and brand names | Invented. Any similarity to a real product is accidental | |
| Screenshots in `docs/screenshots` | Taken from the running application with `npm run screenshots` | MIT |

Sockets, connectors and standards such as AM5, LGA1700, DDR5, PCIe, NVMe, SATA, ATX, HDMI and DisplayPort are named to describe compatibility. The names belong to their owners, who are not connected with this project.

## Sounds

Creator: PC Academy. Source: `src/lib/sound.ts`. Licence: MIT. Attribution: none required.

| Sound | Heard when |
| --- | --- |
| `select`, `pick`, `place`, `lift` | A part is selected, taken from the list, put in place or removed |
| `latch`, `ram`, `gpu`, `pcie` | The CPU lever closes, memory clips lock, a card slides in, the card lock clicks |
| `screw`, `tight` | A screw turns, the last one is tight |
| `plug`, `unplug`, `cable` | A cable goes in, comes out or is routed |
| `panel`, `soft`, `switch`, `power` | Case panels and covers, paste and film, the rear switch, the power button |
| Fan start, running and stop | The computer runs. Loudness and pitch follow the simulated speed |
| Beep codes | The self-test fails on a board with a speaker |
| `warn`, `error`, `complete` | A warning, a refused action, a finished stage or repair |

## External asset

| Asset | Source | Licence |
| --- | --- | --- |
| Manrope variable font | The Manrope Project Authors, https://github.com/googlefonts/manrope, through the package `@fontsource-variable/manrope` | SIL Open Font License 1.1 |

The font is served from the application. No font or script is loaded from another site.

## Libraries in the browser

| Library | Licence |
| --- | --- |
| Next.js, React, Three.js, React Three Fiber, Drei, Zustand | MIT |
| GSAP | Standard "no charge" licence, https://gsap.com/standard-license. It is not an open-source licence, so read it before you use this project in another product |

`package-lock.json` lists the exact version of every dependency.
