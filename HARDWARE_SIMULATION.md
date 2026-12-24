# Hardware simulation

The simulation is deterministic. The same build and the same attempt number always give the same result. Randomness is used only to choose a mission's fault and a quiz's questions, from a seed.

## Start-up states

`evaluateBoot` moves through these states and stops at the first problem that would stop a real computer.

| State | Meaning | Typical reason to stop here |
| --- | --- | --- |
| `NO_EXTERNAL_POWER` | Nothing reaches the board | No power supply, cord unplugged, failed unit |
| `PSU_OFF` | Rear switch at O | Switch |
| `STANDBY` | 5 V standby is present | 24-pin cable missing, power switch lead missing |
| `POWER_BUTTON` | The button signal arrives | |
| `POWER_VALIDATION` | Main rails start | Blocked for safety |
| `CPU_INIT` | First instructions | No CPU, not secured, EPS cable missing, old firmware |
| `MEMORY_INIT` | Memory training | No memory, not seated, defective, unstable profile |
| `GRAPHICS_INIT` | First picture | No graphics device, card not seated or not powered |
| `STORAGE_DETECT` | Drives answer | Reported, does not stop the start |
| `POST_COMPLETE` | Self-test finished | |
| `BIOS_AVAILABLE` | Setup can be opened | |
| `BOOT_SEARCH` | Looking for a bootloader | No drive detected, no operating system |
| `OS_LOADING` | Operating system loads | Pump disconnected leads to overheating |
| `OPERATIONAL` | Running | |
| `THERMAL_PROTECTION` | Too hot, power cut | |
| `DIAGNOSTIC_FAILURE` | Stopped with a fault | |

## Outcomes

`blocked`, `no-power`, `no-start`, `post-fail`, `no-display`, `no-boot-device`, `os` and `thermal-shutdown`. A computer that runs without a picture is `no-display`, which keeps it separate from one that never starts. Instability under load is found later by the thermal model.

## Motherboard profiles

Each motherboard states what it can show and how it reacts:

- debug lights: none, four lights, or lights with a code display
- speaker for beeps, or none
- standby light, or none
- fans when the CPU fails: keep spinning, twitch, or stay still
- no graphics: halt, or carry on without a picture

The same missing EPS cable therefore looks different on different boards. Beeps are always written on screen as well.

## Faults

`diagnose` lists every fault in a build with a severity:

| Severity | Meaning |
| --- | --- |
| `safety` | Power-on is refused, because it could damage hardware |
| `blocking` | The computer cannot reach a usable desktop |
| `degraded` | It runs, but slower, hotter or with something missing |
| `minor` | Worth correcting, no effect on starting |

There are 57 explained faults in `src/data/faults.ts`. Each one has symptoms, root cause, reasons, affected parts, effects on boot, BIOS and performance, risks, repair, prevention, a lesson and three levels of hints. Hints begin with the symptom, continue with the area, and only then name the cause.

Some deliberate choices:

- Two memory modules in one channel run with less bandwidth. They do not stop the start.
- A missing keyboard, front USB, case fan, CMOS battery or a reversed LED does not stop the start.
- A missing graphics card is fine when the CPU has integrated graphics and the board has an output.
- A weak power supply starts normally and trips under load.
- A cooler is required before power-on. The thermal lesson shows what would happen, in simulation only.

## Thermal model

Temperature rise is power multiplied by thermal resistance, for the CPU, the graphics card and the air in the case. Paste, protective film, mounting, fans, pump, dust and airflow change the resistance. Temperatures move toward their target with a time constant.

| Constant | Value |
| --- | --- |
| Room temperature | 25 °C |
| CPU slows down | 95 °C |
| Protective shutdown | 105 °C |
| Power supply trips | above 102% of its rating |

The numbers were chosen so that the size and direction of each effect are believable. They were not measured, and they must not be used to plan a real computer.

## Performance estimate

A relative index from the CPU and graphics scores in the database, reduced by heat, memory channels and memory capacity. The part that sets the pace is named as the limit. It is not a benchmark.

## Firmware settings

Memory profile, boot order, fan curve and SATA controller change the build and therefore the next start. An unstable profile fails memory training. Restoring defaults or clearing the settings recovers it. Nothing is ever written to the real computer.
