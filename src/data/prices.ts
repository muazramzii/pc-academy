/**
 * Invented prices in Malaysian ringgit for the fictional parts of this simulator.
 * They keep sensible proportions between parts and say nothing about real shops.
 */
export const PRICES: Record<string, number> = {
  'kestrel-5-560g': 520, 'kestrel-7-580x': 780, 'kestrel-5-760': 950, 'kestrel-9-990x': 2690,
  'meridian-i3-121f': 430, 'meridian-i5-136k': 1290, 'meridian-i9-149k': 2490, 'meridian-u5-245': 1390,
  'aurora-b450m': 340, 'aurora-b650': 820, 'aurora-b650i': 1050, 'summit-h610m': 360, 'summit-b760': 690, 'summit-z790': 1250, 'nova-z890': 1290,
  'ddr4-8-3200': 90, 'ddr4-16-3600': 170, 'ddr5-16-5600': 260, 'ddr5-32-6000': 560, 'ddr5-16-7600': 480,
  'vantage-g3': 590, 'vantage-g5': 1390, 'vantage-g7': 2890, 'vantage-g9': 7990,
  'nvme-1tb': 340, 'nvme-2tb': 690, 'm2-sata-500': 180, 'ssd-500': 170, 'hdd-4tb': 430,
  'volt-350': 130, 'volt-650': 340, 'volt-850': 590, 'volt-1200': 1050, 'volt-sfx-600': 560,
  'breeze-stock-am': 45, 'breeze-stock-lga': 45, 'breeze-legacy': 90, 'breeze-tower-120': 140, 'breeze-twin-140': 320, 'breeze-aio-240': 420, 'breeze-aio-360': 690,
  'frame-micro': 170, 'frame-mid': 320, 'frame-mini': 480, 'breeze-fan-120': 35,
};
export const priceOf = (id: string) => PRICES[id] ?? 0;
export const ringgit = (n: number) => `RM ${Math.round(n).toLocaleString('en-MY')}`;
