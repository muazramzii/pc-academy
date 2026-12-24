import { readyBuild, type ReadyOptions } from '@/sim/build';
import { injectFault } from '@/sim/inject';
import type { BuildConfiguration, FaultId, L, WorkloadId } from '@/sim/types';

export interface Mission {
  id: string;
  n: number;
  level: 'beginner' | 'intermediate' | 'advanced';
  title: L;
  complaint: L;
  parts?: Partial<ReadyOptions>;
  /** Each entry is one possible hidden fault set. One is chosen per playthrough. */
  variants: FaultId[][];
  /** Faults that come from the parts themselves rather than from injection. */
  builtIn?: FaultId[];
  /** Plausible wrong answers shown beside the real cause. */
  decoys: FaultId[];
  /** Load that has to run cleanly before the repair counts as verified. */
  verifyLoad?: WorkloadId;
  /** Number of consecutive successful starts needed. */
  verifyBoots?: number;
}

const sataBoot: Partial<ReadyOptions> = { storage: { bay1: 'ssd-500' } };
const m = (n: number, id: string, level: Mission['level'], title: [string, string], complaint: [string, string], variants: FaultId[][], decoys: FaultId[], extra: Partial<Mission> = {}): Mission =>
  ({ n, id, level, title: { en: title[0], ms: title[1] }, complaint: { en: complaint[0], ms: complaint[1] }, variants, decoys, ...extra });

export const missions: Mission[] = [
  m(1, 'silent-computer', 'beginner', ['The silent computer', 'Komputer yang senyap'], ['I press the power button, but nothing happens.', 'Saya tekan butang kuasa, tetapi tiada apa-apa berlaku.'],
    [['no-ac'], ['psu-switch'], ['atx24'], ['fp-power']], ['no-ac', 'psu-switch', 'atx24', 'fp-power', 'no-ram']),
  m(2, 'moved-desk', 'beginner', ['After the desk move', 'Selepas pindah meja'], ['We moved the desk yesterday. The cord is in, but the computer is dead.', 'Kami alihkan meja semalam. Kord sudah dipalam, tetapi komputer tidak hidup.'],
    [['psu-switch']], ['no-ac', 'psu-dead', 'atx24', 'fp-power']),
  m(3, 'cleaning-day', 'beginner', ['Cleaning day', 'Hari mengemas'], ['The cleaners vacuumed behind the desk. Now there is no light anywhere on the computer.', 'Petugas membersihkan belakang meja. Sekarang tiada lampu langsung pada komputer.'],
    [['no-ac']], ['psu-switch', 'psu-dead', 'monitor-power', 'fp-power']),
  m(4, 'new-memory', 'beginner', ['New memory, no picture', 'Memori baharu, tiada paparan'], ['I added memory myself. Fans spin now, but the screen stays black.', 'Saya pasang memori sendiri. Kipas berpusing, tetapi skrin gelap.'],
    [['ram-unseated']], ['ram-defective', 'eps', 'gpu-unseated', 'display-cable']),
  m(5, 'no-boot-device', 'beginner', ['No bootable device', 'Tiada peranti boleh but'], ['It says it cannot find anything to boot from. My nephew borrowed a part last week.', 'Ia kata tiada apa untuk dibut. Anak saudara saya pinjam satu bahagian minggu lepas.'],
    [['no-storage']], ['no-os', 'm2-unseated', 'sata-disabled', 'no-ram']),
  m(6, 'no-signal', 'beginner', ['No signal', 'Tiada isyarat'], ['The computer lights up and I hear the start-up sound, but the monitor says no signal.', 'Komputer menyala dan saya dengar bunyi permulaan, tetapi monitor kata tiada isyarat.'],
    [['display-port'], ['display-cable']], ['display-port', 'display-cable', 'monitor-input', 'gpu-power']),
  m(7, 'new-case', 'beginner', ['Same parts, new case', 'Bahagian sama, casis baharu'], ['I moved everything to a new case. A light on the board is on, but the button does nothing.', 'Saya pindahkan semuanya ke casis baharu. Lampu pada papan menyala, tetapi butang tidak berfungsi.'],
    [['fp-power'], ['fp-power-wrong']], ['fp-power', 'fp-power-wrong', 'atx24', 'led-reversed']),
  m(8, 'fan-warning', 'beginner', ['Press F1 to continue', 'Tekan F1 untuk teruskan'], ['Every start shows a fan warning, and the computer gets slow after a while.', 'Setiap kali bermula ada amaran kipas, dan komputer menjadi perlahan selepas seketika.'],
    [['cpu-fan']], ['dust', 'airflow', 'cooler-loose', 'no-paste'], { verifyLoad: 'cpuStress' }),
  m(9, 'spin-no-post', 'intermediate', ['Fans spin, no POST', 'Kipas berpusing, tiada POST'], ['First build. Fans and lights work, and that is all. No picture.', 'Binaan pertama. Kipas dan lampu berfungsi, itu sahaja. Tiada paparan.'],
    [['eps']], ['no-cpu', 'cpu-loose', 'ram-unseated', 'gpu-power']),
  m(10, 'new-card', 'intermediate', ['New graphics card, black screen', 'Kad grafik baharu, skrin gelap'], ['I swapped the old card for a bigger one. Now there is no picture.', 'Saya tukar kad lama dengan yang lebih besar. Sekarang tiada paparan.'],
    [['gpu-power']], ['gpu-unseated', 'display-port', 'psu-weak', 'monitor-input'], { parts: { gpu: 'vantage-g7' } }),
  m(11, 'quiet-drive', 'intermediate', ['The invisible drive', 'Pemacu yang tidak kelihatan'], ['I tidied the cables. The drive feels warm, but the BIOS does not show it.', 'Saya kemaskan kabel. Pemacu terasa suam, tetapi BIOS tidak menunjukkannya.'],
    [['sata-data']], ['sata-power', 'sata-disabled', 'no-os', 'storage-intermittent'], { parts: sataBoot }),
  m(12, 'cold-drive', 'intermediate', ['The cold drive', 'Pemacu yang sejuk'], ['The hard drive used to hum. Now it is silent and the computer will not start.', 'Pemacu keras dahulu berdengung. Kini senyap dan komputer tidak dapat bermula.'],
    [['sata-power']], ['sata-data', 'no-os', 'sata-disabled', 'psu-weak'], { parts: { storage: { bay2: 'hdd-4tb' } } }),
  m(13, 'slow-memory', 'intermediate', ['Slower than my friend’s', 'Lebih perlahan daripada kawan'], ['My friend has the same parts, and his is faster. Everything works on mine.', 'Kawan saya ada bahagian sama, tetapi komputernya lebih laju. Semua berfungsi pada saya.'],
    [['ram-slots']], ['ram-single', 'dust', 'ram-unstable', 'airflow']),
  m(14, 'm2-mystery', 'intermediate', ['It fits, so why not?', 'Ia muat, jadi kenapa tidak?'], ['I put in a used M.2 drive with my system on it. It fits perfectly, but the BIOS sees nothing.', 'Saya pasang pemacu M.2 terpakai dengan sistem saya. Ia muat, tetapi BIOS tidak nampak apa-apa.'],
    [['m2-protocol']], ['m2-unseated', 'no-os', 'sata-disabled', 'storage-intermittent']),
  m(15, 'hot-build', 'intermediate', ['Hot after ten minutes', 'Panas selepas sepuluh minit'], ['Fresh build. The desktop is fine, but video exports take twice as long as they should.', 'Binaan baharu. Desktop baik, tetapi eksport video mengambil masa dua kali ganda.'],
    [['cooler-loose'], ['cooler-film']], ['cooler-loose', 'cooler-film', 'dust', 'psu-weak'], { parts: { cpu: 'kestrel-9-990x', cooler: 'breeze-aio-360' }, verifyLoad: 'cpuStress' }),
  m(16, 'borrowed-monitor', 'intermediate', ['The borrowed monitor', 'Monitor pinjaman'], ['Someone borrowed my monitor and brought it back. Now it only says no signal.', 'Seseorang pinjam monitor saya dan memulangkannya. Kini ia hanya kata tiada isyarat.'],
    [['monitor-input']], ['display-cable', 'monitor-power', 'display-port', 'gpu-unseated']),
  m(17, 'new-cpu', 'intermediate', ['Brand new CPU, dead board', 'CPU baharu, papan tidak hidup'], ['The shop said the socket matches. The fans run, but the CPU light on the board stays on.', 'Kedai kata soket sepadan. Kipas berpusing, tetapi lampu CPU pada papan kekal menyala.'],
    [['cpu-firmware']], ['eps', 'cpu-loose', 'no-cpu', 'ram-unseated'], { parts: { cpu: 'kestrel-9-990x', cooler: 'breeze-aio-360' } }),
  m(18, 'dies-in-render', 'advanced', ['It dies during rendering', 'Terpadam semasa rendering'], ['It browses the web all day, but it switches off as soon as I render a video.', 'Ia melayari web sepanjang hari, tetapi terpadam sebaik saya render video.'],
    [[]], ['no-paste', 'airflow', 'ram-unstable', 'dust'], { builtIn: ['psu-weak'], parts: { cpu: 'meridian-i9-149k', motherboard: 'summit-z790', gpu: 'vantage-g5', psu: 'volt-350', cooler: 'breeze-aio-360' }, verifyLoad: 'render' }),
  m(19, 'loud-and-slow', 'advanced', ['Loud and slow', 'Bising dan perlahan'], ['It was quick two years ago. Now it roars and games stutter.', 'Dua tahun lalu ia laju. Kini bising dan permainan tersekat-sekat.'],
    [['dust', 'airflow']], ['no-paste', 'psu-weak', 'ram-slots', 'cpu-fan'], { parts: { cpu: 'kestrel-9-990x', gpu: 'vantage-g7' }, verifyLoad: 'gaming' }),
  m(20, 'tuned-memory', 'advanced', ['One setting too far', 'Satu tetapan terlalu jauh'], ['I followed a video about memory speed. After the restart, nothing on the screen.', 'Saya ikut video tentang kelajuan memori. Selepas dimulakan semula, tiada apa pada skrin.'],
    [['ram-unstable']], ['ram-defective', 'ram-unseated', 'cmos', 'eps']),
  m(21, 'still-water', 'advanced', ['Still water', 'Air yang tenang'], ['The liquid cooler looks great and its fans spin, but the computer turns itself off after a minute.', 'Penyejuk cecair nampak hebat dan kipasnya berpusing, tetapi komputer terpadam selepas seminit.'],
    [['pump']], ['no-paste', 'psu-weak', 'cpu-fan', 'dust'], { parts: { cooler: 'breeze-aio-240' }, verifyLoad: 'cpuStress' }),
  m(22, 'after-shipping', 'advanced', ['After shipping', 'Selepas penghantaran'], ['It arrived by courier yesterday. It worked at the shop. Here, the screen is black.', 'Ia tiba melalui kurier semalam. Ia berfungsi di kedai. Di sini, skrin gelap.'],
    [['gpu-unseated']], ['gpu-power', 'ram-unseated', 'display-cable', 'psu-dead'], { parts: { gpu: 'vantage-g7' } }),
  m(23, 'bare-metal', 'advanced', ['Too close to the metal', 'Terlalu dekat dengan logam'], ['My cousin built it. He had some brass pieces left over and asked me to check before we turn it on.', 'Sepupu saya membinanya. Ada beberapa kepingan loyang tertinggal dan dia minta saya semak sebelum dihidupkan.'],
    [['short-risk']], ['psu-loose', 'eps-wrong', 'foreign-cables', 'gpu-unsecured']),
  m(24, 'everything-at-once', 'advanced', ['Everything at once', 'Semuanya sekali gus'], ['Three people tried to fix it before you. Good luck.', 'Tiga orang sudah cuba membaikinya sebelum anda. Semoga berjaya.'],
    [['eps', 'ram-unseated', 'display-port'], ['atx24', 'gpu-power', 'sata-data'], ['fp-power', 'eps', 'no-paste']], ['cpu-loose', 'monitor-input', 'dust'], { parts: sataBoot, verifyLoad: 'cpuStress' }),
  m(25, 'sometimes', 'advanced', ['Sometimes it works', 'Kadangkala ia berfungsi'], ['One morning it starts, the next it says no boot device. I have reinstalled the system twice.', 'Satu pagi ia bermula, esoknya kata tiada peranti but. Saya sudah pasang semula sistem dua kali.'],
    [['storage-intermittent']], ['no-os', 'sata-power', 'psu-weak', 'cmos'], { parts: sataBoot, verifyBoots: 2 }),
];

export const getMission = (id: string) => missions.find((x) => x.id === id);

/** Sets up a mission. The same seed always gives the same hidden fault. */
export function startMission(mission: Mission, seed: number): { build: BuildConfiguration; targets: FaultId[]; choices: FaultId[] } {
  const set = mission.variants[seed % mission.variants.length];
  const build = set.reduce(injectFault, readyBuild(mission.parts));
  const targets = [...set, ...(mission.builtIn ?? [])];
  const wrong = mission.decoys.filter((d) => !targets.includes(d));
  const choices = [...targets, ...wrong].sort((a, b) => ((a.charCodeAt(0) * 31 + a.length * 7 + seed) % 17) - ((b.charCodeAt(0) * 31 + b.length * 7 + seed) % 17) || a.localeCompare(b));
  return { build, targets, choices };
}
