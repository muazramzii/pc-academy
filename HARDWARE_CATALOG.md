# Hardware catalogue

48 fictional parts. Sockets, sizes, connectors and limits follow real standards. Names, scores and prices are invented for this project, and power figures are representative values, not measurements.

This file is written from `src/data/hardware.ts`. After you change a part, run `npx vitest run tests/unit/catalog.test.ts -u`. The test suite fails when the file is out of date.

## Processors

| Name | Id | Socket | Cores / threads | Memory | Graphics | Peak W | Score | Price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Kestrel 5 560G | `kestrel-5-560g` | AM4 | 6 / 12 | DDR4-3200 | yes | 88 | 52 | RM 520 |
| Kestrel 7 580X | `kestrel-7-580x` | AM4 | 8 / 16 | DDR4-3200 | no | 142 | 66 | RM 780 |
| Kestrel 5 760 | `kestrel-5-760` | AM5 | 6 / 12 | DDR5-5200 | yes | 88 | 76 | RM 950 |
| Kestrel 9 990X | `kestrel-9-990x` | AM5 | 16 / 32 | DDR5-5600 | yes | 230 | 100 | RM 2690 |
| Meridian i3 121F | `meridian-i3-121f` | LGA1700 | 4 / 8 | DDR4-3200, DDR5-4800 | no | 89 | 48 | RM 430 |
| Meridian i5 136K | `meridian-i5-136k` | LGA1700 | 14 / 20 | DDR4-3200, DDR5-5600 | yes | 181 | 86 | RM 1290 |
| Meridian i9 149K | `meridian-i9-149k` | LGA1700 | 24 / 32 | DDR4-3200, DDR5-5600 | yes | 253 | 98 | RM 2490 |
| Meridian Core 5 245 | `meridian-u5-245` | LGA1851 | 14 / 14 | DDR5-6400 | yes | 159 | 88 | RM 1390 |

## Motherboards

| Name | Id | Socket | Form | Memory | Slots | Limit GB | M.2 | SATA | Firmware | Shows faults with | Price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Aurora B650 Studio | `aurora-b650` | AM5 | ATX | DDR5-6400 | 4 | 128 | 2 | 4 | 2 of 3 | lights | RM 820 |
| Aurora B450M Core | `aurora-b450m` | AM4 | mATX | DDR4-3600 | 4 | 64 | 1 | 6 | 2 of 3 | beeps | RM 340 |
| Summit B760 Pro D4 | `summit-b760` | LGA1700 | ATX | DDR4-3600 | 4 | 128 | 2 | 4 | 2 of 3 | lights | RM 690 |
| Summit Z790 Apex | `summit-z790` | LGA1700 | ATX | DDR5-7800 | 4 | 192 | 2 | 6 | 2 of 3 | lights and code | RM 1250 |
| Summit H610M Base | `summit-h610m` | LGA1700 | mATX | DDR4-3200 | 2 | 64 | 1 | 4 | 1 of 3 | nothing | RM 360 |
| Nova Z890 Frame | `nova-z890` | LGA1851 | ATX | DDR5-8000 | 4 | 256 | 2 | 4 | 1 of 2 | lights and code | RM 1290 |
| Aurora B650I Compact | `aurora-b650i` | AM5 | ITX | DDR5-6400 | 2 | 96 | 1 | 2 | 2 of 3 | lights | RM 1050 |

## Memory

| Name | Id | Type | GB | MT/s | CL | Height mm | Price |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Slate DDR4-3200 8 GB | `ddr4-8-3200` | DDR4 | 8 | 3200 | 16 | 31 | RM 90 |
| Slate DDR4-3600 16 GB | `ddr4-16-3600` | DDR4 | 16 | 3600 | 18 | 34 | RM 170 |
| Slate DDR5-5600 16 GB | `ddr5-16-5600` | DDR5 | 16 | 5600 | 36 | 34 | RM 260 |
| Slate DDR5-6000 32 GB | `ddr5-32-6000` | DDR5 | 32 | 6000 | 30 | 40 | RM 560 |
| Slate X DDR5-7600 16 GB | `ddr5-16-7600` | DDR5 | 16 | 7600 | 38 | 44 | RM 480 |

## Graphics cards

| Name | Id | Length mm | Slots | Peak W | Power | Memory GB | Score | Price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Vantage G3 4 GB | `vantage-g3` | 172 | 2 | 75 | from the slot | 4 | 28 | RM 590 |
| Vantage G5 8 GB | `vantage-g5` | 245 | 2 | 115 | 1 × 8-pin | 8 | 58 | RM 1390 |
| Vantage G7 12 GB | `vantage-g7` | 300 | 2.5 | 220 | 2 × 8-pin | 12 | 78 | RM 2890 |
| Vantage G9 24 GB | `vantage-g9` | 348 | 3.5 | 430 | 1 × 12V-2x6 | 24 | 100 | RM 7990 |

## Storage

| Name | Id | Form | Interface | GB | Reads MB/s | Price |
| --- | --- | --- | --- | --- | --- | --- |
| Flint NVMe 1 TB | `nvme-1tb` | M.2 | NVMe, PCIe 4.0 | 1000 | 7000 | RM 340 |
| Flint NVMe Gen5 2 TB | `nvme-2tb` | M.2 | NVMe, PCIe 5.0 | 2000 | 12000 | RM 690 |
| Flint M.2 SATA 500 GB | `m2-sata-500` | M.2 | SATA | 500 | 550 | RM 180 |
| Flint SATA SSD 500 GB | `ssd-500` | 2.5 | SATA | 500 | 550 | RM 170 |
| Basalt HDD 4 TB | `hdd-4tb` | 3.5 | SATA | 4000 | 180 | RM 430 |

## Power supplies

| Name | Id | Watts | Form | Efficiency | Modular | EPS | PCIe 8-pin | 12V-2x6 | SATA | Price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Volt 350 W | `volt-350` | 350 | ATX | 80 PLUS | no | 1 | 1 | 0 | 3 | RM 130 |
| Volt 650 W Gold | `volt-650` | 650 | ATX | 80 PLUS Gold | full | 1 | 2 | 0 | 6 | RM 340 |
| Volt 850 W Gold ATX 3.1 | `volt-850` | 850 | ATX | 80 PLUS Gold | full | 2 | 3 | 1 | 8 | RM 590 |
| Volt 1200 W Platinum | `volt-1200` | 1200 | ATX | 80 PLUS Platinum | full | 2 | 6 | 1 | 12 | RM 1050 |
| Volt SFX 600 W Gold | `volt-sfx-600` | 600 | SFX | 80 PLUS Gold | full | 1 | 2 | 0 | 4 | RM 560 |

## CPU coolers

| Name | Id | Type | Sockets | Height mm | Radiator mm | Rated W | Paste included | Price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Breeze Stock AM | `breeze-stock-am` | stock | AM4, AM5 | 54 |  | 90 | yes | RM 45 |
| Breeze Stock LGA | `breeze-stock-lga` | stock | LGA1700, LGA1851 | 47 |  | 90 | yes | RM 45 |
| Breeze Tower 120 | `breeze-tower-120` | tower | AM4, AM5, LGA1200, LGA1700, LGA1851 | 158 |  | 180 | no | RM 140 |
| Breeze Twin Tower | `breeze-twin-140` | dual tower | AM4, AM5, LGA1700, LGA1851 | 164 |  | 250 | no | RM 320 |
| Breeze Tower 92 (LGA1200) | `breeze-legacy` | tower | LGA1200 | 135 |  | 120 | no | RM 90 |
| Breeze Liquid 240 | `breeze-aio-240` | liquid | AM4, AM5, LGA1700, LGA1851 | 55 | 240 | 240 | yes | RM 420 |
| Breeze Liquid 360 | `breeze-aio-360` | liquid | AM4, AM5, LGA1700, LGA1851 | 55 | 360 | 320 | no | RM 690 |

## Cases

| Name | Id | Boards | Card mm | Card slots | Cooler mm | Power supply | Radiators mm | Bays 3.5 / 2.5 | Price |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Frame Mid Tower | `frame-mid` | ATX, mATX, ITX | 360 | 4 | 170 | ATX, SFX up to 200 mm | 240, 360 | 1 / 1 | RM 320 |
| Frame Micro | `frame-micro` | mATX, ITX | 290 | not stated | 150 | ATX, SFX up to 160 mm | 240 | 1 / 1 | RM 170 |
| Frame Mini ITX | `frame-mini` | ITX | 260 | 2.5 | 75 | SFX up to 130 mm | none | 0 / 1 | RM 480 |

## Fans and peripherals

| Name | Id | Kind |
| --- | --- | --- |
| Breeze Fan 120 PWM | `breeze-fan-120` | case fan, 1500 rpm |
| Pane 27 Monitor | `monitor-27` | monitor |
| Tactile TKL Keyboard | `keyboard-tkl` | keyboard |
| Glide Mouse | `mouse-wired` | mouse |

"Not stated" is deliberate. Some makers do not publish every limit, and the compatibility check then answers "not verified" instead of guessing.
