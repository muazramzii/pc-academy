# Changelog

This project follows [semantic versioning](https://semver.org).

## 2.0.3 (2026-12-25)

### Fixed

- Restoring progress from a file that the browser cannot read, because it was moved, deleted or locked, now shows a message. Before, nothing happened

## 2.0.2 (2026-12-25)

### Fixed

- The "CPU socket" camera view showed only the top of the cooler. A fitted cooler and its hoses are now left out of that view, and a label says so
- See-through in the explorer: the radiator, hoses and memory boards were too dark to make out. Clear layers are now lighter than the dark background, and the pieces inside them get a lighter colour while they are shown
- Names of small partitions in the system installation were cut off. They now stand below the bar in full

## 2.0.1 (2026-12-25)

### Fixed

- The light that parts reflect was painted again at every temperature reading in the airflow and performance labs. Computers without a graphics card now draw these labs about five times faster
- Automatic graphics quality starts at Low when the browser has no graphics card to draw with, and it reacts when single frames take longer than a quarter of a second. Such frames were taken for pauses, so the slowest computers could stay on High
- Anything typed or chosen before the scripts of a page arrive now counts. On a slow connection the glossary search, part lists, budget and settings showed the new value and kept the old one

### Tests

- Browser tests against the live site accept the refused Cloudflare analytics script

## 2.0.0 (2026-12-25)

The realistic hardware update. Progress and builds saved by version 1 are kept.

### New

- Repair shop: 17 customer jobs over four ranks, with diagnostic tools, a notebook, a report and a score
- Airflow lab: direction, speed and power of every fan, side panel, dust and cables, with before and after
- System installation: a simulated Windows-style or Linux-style setup with partitions, drivers and backup
- PC budget builder: a parts list for a purpose and a budget in ringgit, with trade-offs and next upgrades
- Learning paths for beginner, intermediate and advanced learners, each with a printable certificate
- Component mastery, five more achievements and a score for lesson questions
- Two courses and ten lessons, four workloads, a dual-tower cooler
- Live site at https://pcacademy.kisahkitadigital.com

### Better

- All component models rebuilt with connectors, retention, orientation marks and distinct materials, in three workbench rooms
- Homepage takes a computer apart in eight stops, with a memory puzzle and an airflow preview that use the real engine
- Thermal paste by hand, screws turned one at a time in the right order, cable channels, a fan hub
- Boot order can now decide whether a computer starts, and 16 power states are named and logged
- Airflow depends on the position, direction and speed of each fan
- Compatibility checks for memory capacity, card thickness and memory under the cooler, and a "not verified" result when a limit is unknown
- Camera presets, labels, outlines, sensitivity, and movement you can interrupt
- Sounds for every kind of action, all synthesised, with separate volumes
- Phone layout with a folding panel, landscape support and two-finger camera
- Automatic graphics quality, recovery from a lost graphics context, and still scenes that no longer redraw

### Safer

- Stored data has versions, migration, a backup and recovery from damage
- Content security policy with script fingerprints on every page, HSTS and stricter permissions
- Imported progress files are limited in size and checked field by field

### Fixed

- Header too wide on tablets, progress table too wide on phones, a small button on phones
- Layout shift on the explorer page
- See-through view that skipped most outer layers

## 1.0.0 (2026-12-24)

First release.

- Landing page with a computer that comes apart and goes back together as you scroll
- Interactive demo in ten scenes with a deliberate CPU power fault
- Guided build with 17 stages and a dependency map
- Free build workshop with undo, redo, saving, exploded, X-ray, airflow and first-person views
- Hardware explorer, compatibility lab, BIOS and boot simulator, performance lab
- 25 troubleshooting missions with randomised causes, hints and proof of repair
- 8 courses with 43 lessons, a glossary, challenges, achievements and progress
- English and Bahasa Melayu, dark and light themes, 2D list view, reduced motion, high contrast, text size
- Unit, integration and browser tests, Docker image and continuous integration
