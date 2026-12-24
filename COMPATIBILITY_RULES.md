# Compatibility rules

`checkCompatibility` in `src/sim/compat.ts` takes a parts list and returns one result per rule. A rule runs only when the parts it needs are chosen.

## Verdicts

| Status | Shown as |
| --- | --- |
| `ok` | Compatible |
| `info` | Requires additional information |
| `unverified` | Not verified, because a maker does not state a limit |
| `warning` | Compatible with warning |
| `firmware` | Requires firmware update |
| `incompatible` | Incompatible |

The overall verdict is the most serious single result, in the order of this table.

## Rules

| Rule | Compares | Result when it fails |
| --- | --- | --- |
| `cpu-socket` | CPU socket and board socket | Incompatible |
| `cpu-firmware` | Firmware on the board and the version the CPU needs | Firmware update |
| `ram-generation` | DDR4 or DDR5 on module and board | Incompatible |
| `ram-capacity` | Total memory and the board's limit | Incompatible, or not verified |
| `ram-count` | Number of modules and slots | Incompatible |
| `ram-speed` | Module rating and the board's limit | Warning |
| `ram-mixed` | Different modules together | Warning |
| `ram-channel` | One module only | Warning |
| `board-case` | Board form factor and case mounting points | Incompatible |
| `gpu-length` | Card length and case limit | Incompatible, or a warning under 15 mm to spare |
| `gpu-thickness` | Slots the card takes and slots the case has | Incompatible, or not verified |
| `ram-cooler` | Module height and the room under the cooler fan | Warning, or not verified |
| `cooler-socket` | Cooler brackets and CPU socket | Incompatible |
| `cooler-capacity` | Cooler rating and estimated CPU peak | Warning |
| `cooler-height` | Air cooler height and case limit | Incompatible |
| `radiator` | Radiator size and case mounts | Incompatible |
| `cooler-missing` | A CPU without a cooler | Information needed |
| `psu-size` | Power supply form factor, length and case | Incompatible |
| `psu-eps` | EPS connectors on board and supply | Warning |
| `psu-gpu-connector` | Graphics power connectors | Incompatible |
| `psu-power` | Estimated peak and rated power | Warning above 80%, incompatible above 100% |
| `m2-…` | Drive protocol, free M.2 slots and PCIe generation | Incompatible, or a warning when the slot is slower |
| `sata-ports`, `sata-power` | SATA drives, ports and power connectors | Incompatible |
| `bays` | 3.5-inch drives and bays | Incompatible |
| `graphics` | Integrated graphics and board outputs when there is no card | Incompatible |
| `missing-…` | An essential part is not chosen | Information needed |

## Power estimate

CPU peak + graphics peak + 35 W for the board + 4 W per memory module + 7 W per drive + 3 W per fan. It is an estimate for learning. It ignores efficiency curves, ageing and very short spikes, and it is not a guarantee.

## Physical checks during assembly

The workshop also refuses actions that the parts list cannot show: a socket that is still closed, a CPU or module turned the wrong way, a cooler over an empty socket, a board without standoffs in place, a card behind closed slot covers, a cable without anything at the other end, and work inside a powered computer. These live in `src/sim/assembly.ts`.

## Modular cables

Cables are treated as belonging to one power supply model. The simulator never suggests that modular cables can be swapped between units, and it blocks power-on when foreign cables are present.

## Add a part or a rule

Add parts to `src/data/hardware.ts`. The types require every field the rules use. Add a rule in `compat.ts` with a message in both languages, then a passing and a failing case in `tests/unit/compat.test.ts`.
