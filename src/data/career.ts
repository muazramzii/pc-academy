import { readyBuild } from '@/sim/build';
import { injectFault } from '@/sim/inject';
import type { BuildConfiguration, FaultId, L } from '@/sim/types';
import type { Mission } from './missions';

export type Rank = 0 | 1 | 2 | 3;
export interface CareerJob extends Mission {
  /** Who brings the computer in. */
  customer: L;
  /** Changes the finished build has before the fault goes in. */
  setup?: (b: BuildConfiguration) => BuildConfiguration;
}

const t = (en: string, ms: string): L => ({ en, ms });
const job = (n: number, id: string, level: Mission['level'], title: L, customer: L, complaint: L, variants: FaultId[][], decoys: FaultId[], extra: Partial<CareerJob> = {}): CareerJob =>
  ({ n, id, level, title, customer, complaint, variants, decoys, ...extra });

const officePc = { cpu: 'kestrel-5-560g', motherboard: 'aurora-b450m', ram: 'ddr4-8-3200', gpu: null, cooler: 'breeze-stock-am', case: 'frame-micro', storage: { bay1: 'ssd-500' } };
const shopPc = { cpu: 'meridian-i3-121f', motherboard: 'summit-h610m', ram: 'ddr4-8-3200', gpu: 'vantage-g3', cooler: 'breeze-stock-lga', case: 'frame-micro', psu: 'volt-350', storage: { bay1: 'ssd-500' } };
const studioPc = { cpu: 'kestrel-9-990x', cooler: 'breeze-aio-360', ram: 'ddr5-32-6000' };
const gamePc = { cpu: 'kestrel-7-580x', motherboard: 'aurora-b450m', ram: 'ddr4-16-3600', gpu: 'vantage-g9', psu: 'volt-850' };

/** The repair shop. Customers bring closed computers, and every job ends with a closed, tested computer and a report. */
export const career: CareerJob[] = [
  job(1, 'lan-party', 'beginner', t('Back from the LAN party', 'Pulang dari pesta LAN'), t('A student', 'Seorang pelajar'),
    t('My brother borrowed some parts to test his own computer. He says he put everything back.', 'Abang saya pinjam beberapa bahagian untuk menguji komputernya. Katanya semua sudah dipasang semula.'),
    [['no-ram']], ['cpu-loose', 'eps', 'display-cable', 'gpu-unseated']),
  job(2, 'front-desk', 'beginner', t('The front desk', 'Kaunter hadapan'), t('A clinic', 'Sebuah klinik'),
    t('The screen at reception shows nothing. The computer under the desk sounds normal.', 'Skrin di kaunter tidak menunjukkan apa-apa. Komputer di bawah meja berbunyi seperti biasa.'),
    [['display-cable'], ['monitor-power']], ['display-cable', 'monitor-power', 'monitor-input', 'no-ram'], { parts: officePc }),
  job(3, 'long-holiday', 'beginner', t('After the long holiday', 'Selepas cuti panjang'), t('A school office', 'Pejabat sekolah'),
    t('We switched everything off before the holiday. Every other computer came back except this one.', 'Kami matikan semuanya sebelum cuti. Semua komputer lain hidup semula kecuali yang ini.'),
    [['psu-switch']], ['no-ac', 'atx24', 'fp-power', 'psu-dead'], { parts: officePc }),
  job(4, 'removed-drive', 'beginner', t('The removed drive', 'Pemacu yang dikeluarkan'), t('An accountant', 'Seorang akauntan'),
    t('White text about a boot device on a black screen. The auditor took a drive full of records out yesterday.', 'Teks putih tentang peranti but pada skrin hitam. Juruaudit mengeluarkan satu pemacu penuh rekod semalam.'),
    [['no-storage']], ['no-os', 'sata-data', 'sata-disabled', 'no-ram'], { parts: officePc }),
  job(5, 'new-front-panel', 'beginner', t('A new front panel', 'Panel hadapan baharu'), t('A hobbyist', 'Seorang penggemar'),
    t('I replaced the front of the case because a USB port was broken. The power button clicks but does nothing.', 'Saya tukar bahagian depan casis kerana port USB rosak. Butang kuasa berbunyi klik tetapi tiada kesan.'),
    [['fp-power'], ['fp-power-wrong']], ['fp-power', 'fp-power-wrong', 'atx24', 'psu-switch']),

  job(6, 'half-speed', 'intermediate', t('Half the speed', 'Separuh kelajuan'), t('A programmer', 'Seorang pengatur cara'),
    t('I paid for two memory modules. My benchmark says single channel. Everything else works.', 'Saya bayar untuk dua modul memori. Ujian saya kata saluran tunggal. Yang lain semuanya berfungsi.'),
    [['ram-slots']], ['ram-single', 'ram-unstable', 'dust', 'cpu-fan']),
  job(7, 'dust-day', 'intermediate', t('The clean graphics card', 'Kad grafik yang bersih'), t('A gamer', 'Seorang pemain'),
    t('I took my graphics card out to clean it. It is back in, but its fans stay still and the screen is black.', 'Saya keluarkan kad grafik untuk dibersihkan. Ia sudah dipasang semula, tetapi kipasnya tidak berpusing dan skrin gelap.'),
    [['gpu-power']], ['gpu-unseated', 'display-cable', 'psu-weak', 'monitor-input'], { parts: { gpu: 'vantage-g7', psu: 'volt-850' } }),
  job(8, 'music-stick', 'intermediate', t('The music stick', 'Pemacu muzik'), t('A parent', 'Seorang ibu bapa'),
    t('My son pressed some keys during start-up to play music from his USB stick. Now it finds nothing to start.', 'Anak saya menekan beberapa kekunci semasa permulaan untuk memainkan muzik dari pemacu USB. Kini ia tidak menemui apa-apa untuk dimulakan.'),
    [['boot-order']], ['no-os', 'm2-unseated', 'no-storage', 'cmos']),
  job(9, 'slow-exports', 'intermediate', t('Slow exports', 'Eksport yang perlahan'), t('A photographer', 'Seorang jurugambar'),
    t('We moved the parts to a quieter case. Since then every export takes longer, and the computer gets hot.', 'Kami pindahkan bahagian ke casis yang lebih senyap. Sejak itu setiap eksport lebih lama dan komputer menjadi panas.'),
    [['cpu-fan'], ['cooler-uneven']], ['cpu-fan', 'cooler-uneven', 'dust', 'pump'], { parts: studioPc, verifyLoad: 'cpuStress' }),
  job(10, 'spring-cleaning', 'intermediate', t('After the dusting', 'Selepas dibersihkan'), t('A small shop', 'Sebuah kedai kecil'),
    t('We dusted the inside. It starts, shows the logo, and then says there is no bootable device.', 'Kami bersihkan habuk di dalam. Ia bermula, menunjukkan logo, kemudian kata tiada peranti boleh but.'),
    [['sata-data'], ['sata-power']], ['sata-data', 'sata-power', 'no-os', 'sata-disabled'], { parts: shopPc }),
  job(11, 'closed-cabinet', 'intermediate', t('Fine with the side off', 'Elok apabila panel dibuka'), t('A streamer', 'Seorang penstrim'),
    t('Games turn jerky after ten minutes. With the side panel off they stay smooth.', 'Permainan tersekat-sekat selepas sepuluh minit. Apabila panel sisi dibuka, ia kekal lancar.'),
    [['airflow'], ['fan-hub']], ['airflow', 'fan-hub', 'dust', 'cpu-fan'], { parts: gamePc, verifyLoad: 'gaming' }),

  job(12, 'three-shops', 'advanced', t('Three shops later', 'Selepas tiga kedai'), t('A designer', 'Seorang pereka'),
    t('Three shops looked at it, and each one left something undone. Please make it work.', 'Tiga kedai telah melihatnya dan setiap satu meninggalkan sesuatu yang belum siap. Tolong baiki.'),
    [['eps', 'monitor-input', 'cpu-fan'], ['gpu-unseated', 'sata-data', 'ram-slots'], ['atx24', 'display-cable', 'no-paste']], ['psu-dead', 'dust', 'cpu-loose'], { parts: { storage: { bay1: 'ssd-500' } }, verifyLoad: 'cpuStress' }),
  job(13, 'bargain-memory', 'advanced', t('Bargain memory', 'Memori murah'), t('A bargain hunter', 'Seorang pemburu tawaran'),
    t('I bought faster memory at a great price. It sits a little high in the slots, and now there is no picture.', 'Saya beli memori lebih laju dengan harga murah. Ia agak tinggi dalam slot, dan sekarang tiada paparan.'),
    [[]], ['ram-defective', 'ram-unstable', 'gpu-power', 'cpu-firmware'], { builtIn: ['ram-generation'], setup: (b) => { for (const d of ['dimm2', 'dimm4'] as const) b.slots[d] = { id: 'ddr4-16-3600', seated: false, secured: false }; return b; } }),
  job(14, 'monday-morning', 'advanced', t('Only on Mondays', 'Hanya pada hari Isnin'), t('A library', 'Sebuah perpustakaan'),
    t('Some mornings it cannot find its drive. We try again and it works. Nobody has changed anything.', 'Pada sesetengah pagi ia tidak menemui pemacunya. Kami cuba semula dan ia berfungsi. Tiada sesiapa mengubah apa-apa.'),
    [['storage-intermittent']], ['no-os', 'sata-disabled', 'boot-order', 'cmos'], { parts: officePc, verifyBoots: 2 }),
  job(15, 'new-cooler', 'advanced', t('A better cooler, a hotter CPU', 'Penyejuk lebih baik, CPU lebih panas'), t('A video editor', 'Seorang penyunting video'),
    t('I fitted a bigger cooler myself. The desktop is fine, but renders start fast and then crawl.', 'Saya pasang sendiri penyejuk lebih besar. Desktop elok, tetapi render bermula laju kemudian menjadi sangat perlahan.'),
    [['paste-uneven'], ['no-paste']], ['paste-uneven', 'no-paste', 'dust', 'pump'], { parts: { cpu: 'meridian-i9-149k', motherboard: 'summit-z790', cooler: 'breeze-aio-360', gpu: 'vantage-g7', psu: 'volt-850' }, verifyLoad: 'render' }),
  job(16, 'forum-settings', 'advanced', t('Settings from a forum', 'Tetapan dari forum'), t('A student', 'Seorang pelajar'),
    t('I copied some BIOS settings from a forum to make it faster. Now it does not reach the desktop.', 'Saya salin beberapa tetapan BIOS dari forum supaya lebih laju. Kini ia tidak sampai ke desktop.'),
    [['sata-disabled'], ['ram-unstable']], ['sata-disabled', 'ram-unstable', 'sata-data', 'ram-defective'], { parts: { storage: { bay1: 'ssd-500' } } }),
  job(17, 'workstation', 'advanced', t('The upgraded workstation', 'Stesen kerja yang dinaik taraf'), t('An engineering firm', 'Sebuah firma kejuruteraan'),
    t('New processor, old everything else. It gets hot, and it switches off in the middle of a render.', 'Pemproses baharu, yang lain semuanya lama. Ia menjadi panas dan terpadam di tengah-tengah render.'),
    [['fan-hub'], ['dust']], ['fan-hub', 'dust', 'no-paste', 'ram-unstable'], { builtIn: ['psu-weak'], parts: { cpu: 'meridian-i9-149k', motherboard: 'summit-z790', gpu: 'vantage-g5', psu: 'volt-350', cooler: 'breeze-aio-360' }, verifyLoad: 'render' }),
];

export const getJob = (id: string) => career.find((j) => j.id === id);

/** A closed computer with the hidden fault already in it. */
export function jobBuild(j: CareerJob, seed: number): BuildConfiguration {
  const b = readyBuild(j.parts); const base = j.setup ? j.setup(b) : b;
  return { ...j.variants[seed % j.variants.length].reduce(injectFault, base), sidePanel: true };
}
