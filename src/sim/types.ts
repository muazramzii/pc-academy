/** Text that exists in every supported language. */
export interface L {
  en: string;
  ms: string;
}
export type Lang = keyof L;

// ---------- Hardware catalogue ----------

export type Category =
  | 'cpu' | 'motherboard' | 'ram' | 'gpu' | 'storage' | 'psu' | 'cooler' | 'case' | 'fan' | 'peripheral';

export type Socket = 'AM4' | 'AM5' | 'LGA1200' | 'LGA1700' | 'LGA1851';
export type MemoryGen = 'DDR4' | 'DDR5';
export type BoardSize = 'ATX' | 'mATX' | 'ITX';
export type PsuSize = 'ATX' | 'SFX';
export type StorageProtocol = 'nvme' | 'sata';
export type DisplayPortType = 'DP' | 'HDMI';
export type Tier = 'entry' | 'mid' | 'high';

interface Base {
  id: string;
  name: string;
  tier: Tier;
  year: number;
  /** Outer dimensions in millimetres. */
  size: { l: number; w: number; h: number };
}

export interface CPU extends Base {
  category: 'cpu';
  socket: Socket;
  package: 'LGA' | 'PGA';
  architecture: string;
  cores: number;
  threads: number;
  boostGHz: number;
  memory: { gen: MemoryGen; mts: number }[];
  igpu: boolean;
  baseW: number;
  peakW: number;
  /** Relative simulation score, 0 to 100. Not a benchmark. */
  score: number;
}

export interface M2Slot {
  protocols: StorageProtocol[];
  pcieGen: number;
  lengths: number[];
}

export interface BoardProfile {
  debug: 'leds' | 'leds+code' | 'none';
  speaker: boolean;
  /** What the fans do when the CPU cannot initialise. */
  fansOnCpuFail: 'spin' | 'twitch' | 'off';
  /** Whether the board halts POST or carries on when it finds no graphics. */
  onNoGraphics: 'halt' | 'continue';
  memoryTrainingMs: number;
  standbyLed: boolean;
  biosName: string;
}

export interface Motherboard extends Base {
  category: 'motherboard';
  socket: Socket;
  chipset: string;
  form: BoardSize;
  memory: MemoryGen;
  maxMts: number;
  dimms: 2 | 4;
  m2: M2Slot[];
  sataPorts: number;
  /** Most memory the board accepts. Left out when the maker does not state it. */
  maxRamGb?: number;
  eps: 1 | 2;
  pcie: { gen: number; lanes: number }[];
  shipsWithFirmware: number;
  latestFirmware: number;
  /** Minimum firmware for CPUs that the first release does not know. */
  firmwareFor: Record<string, number>;
  displayOutputs: DisplayPortType[];
  usbC: boolean;
  profile: BoardProfile;
}

export interface RAM extends Base {
  category: 'ram';
  gen: MemoryGen;
  gb: number;
  /** Speed of the rated XMP or EXPO profile. */
  mts: number;
  cl: number;
}

export interface GPU extends Base {
  category: 'gpu';
  slots: number;
  peakW: number;
  power: { type: 'none' | '8-pin' | '12V-2x6'; count: number };
  vramGb: number;
  outputs: DisplayPortType[];
  recommendedPsuW: number;
  score: number;
}

export interface Storage extends Base {
  category: 'storage';
  form: 'M.2' | '2.5' | '3.5';
  protocol: StorageProtocol;
  pcieGen?: number;
  gb: number;
  readMBs: number;
  needsHeatsink: boolean;
}

export interface PSU extends Base {
  category: 'psu';
  watts: number;
  form: PsuSize;
  efficiency: string;
  modular: 'none' | 'semi' | 'full';
  eps: number;
  pcie8: number;
  pcie12v: number;
  sata: number;
  cableFamily: string;
}

export interface Cooler extends Base {
  category: 'cooler';
  type: 'stock' | 'tower' | 'aio';
  sockets: Socket[];
  heightMm: number;
  radiatorMm?: 240 | 360;
  /** Two fin stacks with a fan between them. */
  twin?: boolean;
  ratedW: number;
  /** Tallest memory module that fits under an overhanging fan. Left out when the maker does not state it. */
  ramClearanceMm?: number;
  preAppliedPaste: boolean;
}

export interface Case extends Base {
  category: 'case';
  boards: BoardSize[];
  maxGpuMm: number;
  /** Thickest card in slots. Left out when the maker does not state it. */
  maxGpuSlots?: number;
  maxCoolerMm: number;
  psu: PsuSize[];
  maxPsuMm: number;
  radiators: number[];
  bays35: number;
  bays25: number;
}

export interface Fan extends Base {
  category: 'fan';
  rpm: number;
}

export interface Peripheral extends Base {
  category: 'peripheral';
  kind: 'monitor' | 'keyboard' | 'mouse';
  inputs?: DisplayPortType[];
}

export type HardwareComponent =
  | CPU | Motherboard | RAM | GPU | Storage | PSU | Cooler | Case | Fan | Peripheral;

// ---------- Build configuration ----------

export type DimmSlot = 'dimm1' | 'dimm2' | 'dimm3' | 'dimm4';
export type FanSlot = 'fanFront1' | 'fanFront2' | 'fanRear' | 'fanTop';
export type StorageSlot = 'm2_1' | 'm2_2' | 'bay1' | 'bay2';
export type SlotId =
  | 'case' | 'motherboard' | 'cpu' | 'cooler' | DimmSlot | 'pcie1' | StorageSlot | 'psu' | FanSlot
  | 'monitor' | 'keyboard' | 'mouse';

export type CableId =
  | 'atx24' | 'eps1' | 'eps2' | 'gpuPower'
  | 'sataPower1' | 'sataPower2' | 'sataData1' | 'sataData2'
  | 'cpuFan' | 'pump' | FanSlot
  | 'fpPower' | 'fpReset' | 'fpPowerLed' | 'fpHddLed' | 'usb3' | 'usbC' | 'hdAudio'
  | 'hubPower' | 'ac' | 'monitorPower' | 'display' | 'keyboard' | 'mouse' | 'network';

export type CableState = 'off' | 'partial' | 'on' | 'wrong';

export type InstallState =
  | 'available' | 'selected' | 'inspected' | 'positioned' | 'misaligned' | 'partial' | 'installed'
  | 'secured' | 'connected' | 'disconnected' | 'incompatible' | 'faulty';

export interface InstalledComponent {
  id: string;
  seated: boolean;
  secured: boolean;
}

/** Where the firmware can look for something to start. */
export type BootDevice = StorageSlot | 'usb';
export type Paste = 'none' | 'little' | 'good' | 'excess' | 'uneven';
/** A dab of thermal paste. Position runs from -1 to 1 across the CPU lid, amount from 0 to 1. */
export interface Dab { x: number; y: number; amount: number }
/** Openings in the motherboard tray that a cable can pass through. */
export type Channel = 'top' | 'side' | 'low';

export interface BiosSettings {
  memoryProfile: 'auto' | 'rated' | 'overclock';
  bootOrder: BootDevice[];
  /** Try the next device when the first one cannot start. */
  bootFallback: boolean;
  fanCurve: 'silent' | 'balanced' | 'performance';
  sataEnabled: boolean;
  clockOffsetMin: number;
}

export type HiddenFault = 'psu-dead' | 'ram-defective' | 'storage-intermittent' | 'dust';

export interface BuildConfiguration {
  slots: Partial<Record<SlotId, InstalledComponent>>;
  cables: Partial<Record<CableId, CableState>>;
  /** Cables the user has routed behind the tray. */
  routed: CableId[];
  cableTies: boolean;
  /** Tie points in use behind the tray, 0 to 3. */
  anchors: number[];
  /** Tray opening for each routed cable. Left out when the cable takes its natural one. */
  channels: Partial<Record<CableId, Channel>>;
  boardInCase: boolean;
  socketOpen: boolean;
  paste: Paste;
  pasteDab: Dab | null;
  /** Screws turned so far, in order. Only kept while a part is being fastened by hand. */
  turns: Partial<Record<SlotId, number[]>>;
  /** The cooler was tightened on one side first. */
  unevenPressure: boolean;
  coolerFilm: boolean;
  standoffs: 'none' | 'correct' | 'missing' | 'extra';
  ioShield: boolean;
  slotCoversOpen: boolean;
  m2Heatsink: boolean;
  sidePanel: boolean;
  psuSwitch: boolean;
  psuFanBlocked: boolean;
  foreignCables: boolean;
  displayTo: 'gpu' | 'motherboard';
  displayCable: DisplayPortType;
  monitorInput: DisplayPortType;
  fanDirection: Record<FanSlot, 'intake' | 'exhaust'>;
  /** Speed of each case fan, 0 to 1 of what the fan curve asks for. */
  fanSpeed: Record<FanSlot, number>;
  /** Case fans share a powered hub instead of using one header each. */
  fanHub: boolean;
  /** What is plugged into a rear USB port, besides the keyboard and mouse. */
  usb: 'none' | 'installer' | 'data';
  osOn: StorageSlot[];
  firmware: number;
  bios: BiosSettings;
  cmosBattery: boolean;
  hidden: HiddenFault[];
}

// ---------- Connectors and attachment points ----------

export interface Connector {
  id: CableId;
  name: L;
  /** Plain description of both ends. */
  from: L;
  to: L;
  purpose: L;
  kind: 'power' | 'data' | 'signal' | 'external';
  /** Slots that must be filled before the cable has two ends. */
  needs: SlotId[];
  inCase: boolean;
}

export interface AttachmentPoint {
  slot: SlotId;
  label: L;
  accepts: Category;
  requires: SlotId[];
  /** Quarter turns (0 to 3) that seat the part correctly. */
  validTurns: number[];
  securing: L;
}

export interface HardwareConnection {
  cable: CableId;
  state: CableState;
}

// ---------- Engines ----------

export type CompatStatus = 'ok' | 'warning' | 'firmware' | 'info' | 'incompatible' | 'unverified';

export interface CompatibilityResult {
  rule: string;
  status: CompatStatus;
  title: L;
  detail: L;
  parts: Category[];
}

export type FaultId =
  | 'no-case' | 'no-ac' | 'psu-switch' | 'no-psu' | 'psu-dead' | 'atx24' | 'no-motherboard' | 'fp-power' | 'fp-power-wrong'
  | 'short-risk' | 'foreign-cables' | 'no-cpu' | 'cpu-loose' | 'cpu-socket' | 'cpu-firmware' | 'eps' | 'eps-wrong'
  | 'no-ram' | 'ram-unseated' | 'ram-generation' | 'ram-defective' | 'ram-slots' | 'ram-single' | 'ram-unstable'
  | 'no-graphics' | 'gpu-unseated' | 'gpu-power' | 'display-port' | 'display-cable' | 'monitor-input' | 'monitor-power'
  | 'no-storage' | 'no-os' | 'sata-data' | 'sata-power' | 'sata-disabled' | 'm2-protocol' | 'm2-unseated' | 'storage-intermittent'
  | 'no-cooler' | 'cooler-loose' | 'cooler-film' | 'no-paste' | 'paste-amount' | 'cpu-fan' | 'pump' | 'airflow' | 'dust'
  | 'paste-uneven' | 'cooler-uneven' | 'board-loose' | 'fan-hub' | 'boot-order'
  | 'psu-weak' | 'psu-loose' | 'psu-vent' | 'cmos' | 'led-reversed' | 'front-usb' | 'front-audio' | 'no-keyboard' | 'gpu-unsecured';

export type FaultSeverity = 'blocking' | 'degraded' | 'minor' | 'safety';

export interface DiagnosticFault {
  id: FaultId;
  severity: FaultSeverity;
  slot?: SlotId;
  cable?: CableId;
}

export interface FaultExplanation {
  title: L;
  symptom: L;
  cause: L;
  why: L;
  repair: L;
  prevention: L;
  area: L;
  boots: boolean;
  bios: boolean;
  performance: boolean;
  safety?: L;
  affects: Category[];
  lesson: string;
}

export type BootState =
  | 'NO_EXTERNAL_POWER' | 'PSU_OFF' | 'STANDBY' | 'POWER_BUTTON' | 'POWER_VALIDATION' | 'CPU_INIT' | 'MEMORY_INIT'
  | 'GRAPHICS_INIT' | 'STORAGE_DETECT' | 'POST_COMPLETE' | 'BIOS_AVAILABLE' | 'BOOT_SEARCH' | 'OS_LOADING'
  | 'OPERATIONAL' | 'THERMAL_PROTECTION' | 'DIAGNOSTIC_FAILURE';

export type Outcome =
  | 'blocked' | 'no-power' | 'no-start' | 'post-fail' | 'no-display' | 'no-boot-device' | 'installer' | 'os' | 'thermal-shutdown';

export type DebugLed = 'CPU' | 'DRAM' | 'VGA' | 'BOOT';

export interface SimulationEvent {
  state: BootState;
  at: number;
  ok: boolean;
  note: L;
  led?: DebugLed | null;
  code?: string;
  beep?: string;
  fans?: 'off' | 'twitch' | 'spin';
}

export interface DetectedHardware {
  cpu: string | null;
  ramGb: number;
  ramMts: number;
  channels: number;
  gpu: string | null;
  storage: { slot: StorageSlot; id: string; os: boolean }[];
}

export interface BootReport {
  outcome: Outcome;
  finalState: BootState;
  events: SimulationEvent[];
  /** Fault that stopped the sequence, when there is one. */
  stoppedBy: FaultId | null;
  faults: DiagnosticFault[];
  led: DebugLed | null;
  ledsSupported: boolean;
  code: string | null;
  beep: string | null;
  fans: 'off' | 'twitch' | 'spin';
  standby: boolean;
  /** The device that started, when one did. */
  bootedFrom?: BootDevice;
  biosAccessible: boolean;
  /** Whether a picture reaches the monitor. */
  picture: boolean;
  detected: DetectedHardware;
}

export type WorkloadId = 'idle' | 'web' | 'office' | 'code' | 'gaming' | 'render' | 'render3d' | 'multitask' | 'ai' | 'cpuStress' | 'gpuStress';

export interface ThermalState {
  cpuC: number;
  gpuC: number;
  caseC: number;
  cpuFanRpm: number;
  caseFanRpm: number;
  cpuW: number;
  gpuW: number;
  systemW: number;
  psuLoad: number;
  throttled: boolean;
  shutdown: null | 'thermal' | 'psu';
}

export interface AssemblyStep {
  id: string;
  requires: string[];
}

export interface Challenge {
  id: string;
}

export interface Quiz {
  q: L;
  options: L[];
  answer: number;
  /** One explanation per option, so a wrong answer is explained too. */
  why: L[];
}

export interface Lesson {
  id: string;
  title: L;
  intro: L;
  points: { h: L; b: L }[];
  /** Hardware model shown in the interactive demonstration. */
  model: string;
  diagram: string;
  exercise: L;
  /** Hotspot the user must find in the 3D view to finish the exercise. */
  exerciseTarget: string;
  quiz: Quiz[];
}

export interface Achievement {
  id: string;
  title: L;
  desc: L;
}

export interface UserProgress {
  xp: number;
  lessons: string[];
  missions: Record<string, { best: number; hints: number }>;
  challenges: Record<string, number>;
  /** Repair shop jobs, with the best score of each. */
  career: Record<string, { best: number; hints: number }>;
  stages: string[];
  achievements: string[];
  /** One-off things done, such as opening the BIOS or finishing a lab. */
  marks: string[];
  demo: { score: number } | null;
  /** Share of right first answers per lesson, 0 to 100. */
  quiz: Record<string, number>;
  /** Learning paths finished, with the date as YYYY-MM-DD. */
  finished: Record<string, string>;
  boots: number;
  repairs: number;
  safetyViolations: number;
  mistakes: number;
  correctActions: number;
}
