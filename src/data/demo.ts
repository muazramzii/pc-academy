import { emptyBuild, isLive } from '@/sim/build';
import type { Task } from '@/sim/guide';
import type { BuildConfiguration, CableId, L } from '@/sim/types';

const t = (en: string, ms: string): L => ({ en, ms });
const on = (b: BuildConfiguration, ...c: CableId[]) => c.every((x) => b.cables[x] === 'on');
const fixed = (b: BuildConfiguration, s: keyof BuildConfiguration['slots']) => !!b.slots[s]?.secured && !!b.slots[s]?.seated;
const DESK: CableId[] = ['fpPower', 'fpPowerLed', 'usb3', 'hdAudio', 'fanFront1', 'fanFront2', 'fanRear', 'display', 'monitorPower', 'keyboard', 'mouse', 'ac'];

export interface DemoScene { id: string; title: L; text: L; tasks: Task[]; learn?: { h: L; b: L } }

/** The case arrives prepared, with its fans, standoffs and desk equipment in place. */
export function demoStart(): BuildConfiguration {
  const b = emptyBuild();
  const put = (slot: keyof BuildConfiguration['slots'], id: string) => { b.slots[slot] = { id, seated: true, secured: true }; };
  put('case', 'frame-mid'); put('fanFront1', 'breeze-fan-120'); put('fanFront2', 'breeze-fan-120'); put('fanRear', 'breeze-fan-120');
  put('monitor', 'monitor-27'); put('keyboard', 'keyboard-tkl'); put('mouse', 'mouse-wired');
  return { ...b, standoffs: 'correct', ioShield: true, slotCoversOpen: true, coolerFilm: false, osOn: ['m2_1'], routed: ['atx24', 'eps1', 'gpuPower', 'fpPower', 'fpPowerLed', 'usb3', 'hdAudio', 'fanFront1', 'fanFront2', 'fanRear'] };
}

export const DEMO_TRAY = ['aurora-b650', 'kestrel-5-760', 'breeze-stock-am', 'ddr5-16-5600', 'ddr5-16-5600', 'vantage-g5', 'nvme-1tb', 'volt-650'];

export const demoScenes: DemoScene[] = [
  { id: 'welcome', title: t('Welcome', 'Selamat datang'), text: t('Build your first computer and discover what happens when a component is missing.', 'Bina komputer pertama anda dan temui apa yang berlaku apabila satu komponen tiada.'), tasks: [] },
  { id: 'board', title: t('Motherboard', 'Papan induk'), text: t('Every other part plugs into this board. Brass standoffs hold it clear of the metal tray.', 'Setiap bahagian lain disambung ke papan ini. Standoff loyang memegangnya jauh dari dulang logam.'), tasks: [
    { id: 'board', label: t('Install the motherboard in the case', 'Pasang papan induk dalam casis'), help: t('Pick it up from the desk or here, then choose “Install in the case”.', 'Ambil dari meja atau di sini, kemudian pilih “Pasang dalam casis”.'), part: 'aurora-b650', at: { slot: 'motherboard' }, done: (b) => b.boardInCase, solve: [{ type: 'install', slot: 'motherboard', id: 'aurora-b650', place: 'case' }] },
    { id: 'board-screws', label: t('Fasten its screws', 'Pasang skrunya'), at: { slot: 'motherboard' }, done: (b) => b.boardInCase && fixed(b, 'motherboard'), solve: [{ type: 'secure', slot: 'motherboard' }] },
  ] },
  { id: 'cpu', title: t('CPU', 'CPU'), text: t('The CPU carries out instructions. Nothing starts without it, not even the first self-test.', 'CPU menjalankan arahan. Tiada apa yang bermula tanpanya, termasuk ujian kendiri pertama.'), learn: { h: t('Why the triangle matters', 'Mengapa segi tiga penting'), b: t('The socket has over a thousand spring contacts. The gold triangle marks the one corner that lines them all up.', 'Soket mempunyai lebih seribu sentuhan spring. Segi tiga emas menandakan satu sudut yang menyejajarkan semuanya.') }, tasks: [
    { id: 'socket', label: t('Open the socket', 'Buka soket'), at: { slot: 'cpu' }, done: (b) => b.socketOpen || !!b.slots.cpu, solve: [{ type: 'socket', open: true }] },
    { id: 'cpu', label: t('Align the CPU and set it down', 'Sejajarkan CPU dan letakkan'), help: t('Rotate it until the gold triangle meets the mark on the socket.', 'Putar sehingga segi tiga emas bertemu tanda pada soket.'), part: 'kestrel-5-760', at: { slot: 'cpu' }, done: (b) => !!b.slots.cpu, solve: [{ type: 'install', slot: 'cpu', id: 'kestrel-5-760', turns: 0 }] },
    { id: 'cpu-lock', label: t('Close the lever', 'Tutup tuil'), at: { slot: 'cpu' }, done: (b) => fixed(b, 'cpu'), solve: [{ type: 'secure', slot: 'cpu' }] },
    { id: 'cooler', label: t('Fit the cooler and its fan cable', 'Pasang penyejuk dan kabel kipasnya'), help: t('This one comes with thermal paste already applied.', 'Yang ini sudah disapu pes haba.'), at: { slot: 'cooler' }, done: (b) => fixed(b, 'cooler') && on(b, 'cpuFan'), solve: [{ type: 'install', slot: 'cooler', id: 'breeze-stock-am', turns: 0 }, { type: 'secure', slot: 'cooler' }, { type: 'connect', cable: 'cpuFan' }], button: t('Fit the cooler', 'Pasang penyejuk') },
  ] },
  { id: 'ram', title: t('Memory', 'Memori'), text: t('Memory holds what the computer is working on right now. This board wants the first pair in slots A2 and B2.', 'Memori menyimpan apa yang sedang dikerjakan komputer. Papan ini mahu pasangan pertama dalam slot A2 dan B2.'), learn: { h: t('Two channels', 'Dua saluran'), b: t('A2 and B2 sit on different channels, so the CPU can use both at once. A1 and A2 would share one.', 'A2 dan B2 berada pada saluran berbeza, jadi CPU boleh menggunakan kedua-duanya serentak. A1 dan A2 berkongsi satu.') }, tasks: [
    { id: 'ram-a', label: t('Line up the first module in slot A2', 'Sejajarkan modul pertama dalam slot A2'), help: t('Turn it until the notch meets the key.', 'Pusingkan sehingga takuk bertemu kunci.'), part: 'ddr5-16-5600', at: { slot: 'dimm2' }, done: (b) => !!b.slots.dimm2, solve: [{ type: 'install', slot: 'dimm2', id: 'ddr5-16-5600', turns: 0 }] },
    { id: 'ram-a2', label: t('Press it until both clips click', 'Tekan sehingga kedua-dua klip berbunyi'), at: { slot: 'dimm2' }, done: (b) => fixed(b, 'dimm2'), solve: [{ type: 'secure', slot: 'dimm2' }] },
    { id: 'ram-b', label: t('Line up the second module in slot B2', 'Sejajarkan modul kedua dalam slot B2'), part: 'ddr5-16-5600', at: { slot: 'dimm4' }, done: (b) => !!b.slots.dimm4, solve: [{ type: 'install', slot: 'dimm4', id: 'ddr5-16-5600', turns: 0 }] },
    { id: 'ram-b2', label: t('Press the second module home', 'Tekan modul kedua hingga masuk'), at: { slot: 'dimm4' }, done: (b) => fixed(b, 'dimm4'), solve: [{ type: 'secure', slot: 'dimm4' }] },
  ] },
  { id: 'gpu', title: t('Graphics card', 'Kad grafik'), text: t('The card draws the picture. It goes in the top slot, which has a direct link to the CPU.', 'Kad ini melukis gambar. Ia masuk ke slot atas, yang mempunyai pautan terus ke CPU.'), tasks: [
    { id: 'gpu', label: t('Line the card up with the PCIe slot', 'Sejajarkan kad dengan slot PCIe'), part: 'vantage-g5', at: { slot: 'pcie1' }, done: (b) => !!b.slots.pcie1, solve: [{ type: 'install', slot: 'pcie1', id: 'vantage-g5', turns: 0 }] },
    { id: 'gpu-press', label: t('Press it in and fasten the bracket', 'Tekan masuk dan pasang pendakap'), at: { slot: 'pcie1' }, done: (b) => fixed(b, 'pcie1'), solve: [{ type: 'secure', slot: 'pcie1' }] },
  ] },
  { id: 'power', title: t('Storage and power', 'Storan dan kuasa'), text: t('The drive keeps the operating system, and this one already has one installed. The power supply turns mains power into the low voltages the parts use.', 'Pemacu menyimpan sistem pengendalian, dan yang ini sudah ada satu. Bekalan kuasa menukar kuasa utama kepada voltan rendah.'), tasks: [
    { id: 'ssd', label: t('Slide the drive into the M.2 slot', 'Masukkan pemacu ke slot M.2'), part: 'nvme-1tb', at: { slot: 'm2_1' }, done: (b) => !!b.slots.m2_1, solve: [{ type: 'install', slot: 'm2_1', id: 'nvme-1tb', turns: 0 }] },
    { id: 'ssd-screw', label: t('Fasten its screw', 'Pasang skrunya'), at: { slot: 'm2_1' }, done: (b) => fixed(b, 'm2_1'), solve: [{ type: 'secure', slot: 'm2_1' }] },
    { id: 'psu', label: t('Slide the power supply into its bay', 'Masukkan bekalan kuasa ke ruangnya'), part: 'volt-650', at: { slot: 'psu' }, done: (b) => !!b.slots.psu, solve: [{ type: 'install', slot: 'psu', id: 'volt-650', turns: 0 }] },
    { id: 'psu-screw', label: t('Fasten its four screws', 'Pasang empat skrunya'), at: { slot: 'psu' }, done: (b) => fixed(b, 'psu'), solve: [{ type: 'secure', slot: 'psu' }] },
    { id: 'atx', label: t('Connect the wide 24-pin cable to the motherboard', 'Sambung kabel lebar 24-pin ke papan induk'), at: { cable: 'atx24' }, done: (b) => on(b, 'atx24'), solve: [{ type: 'connect', cable: 'atx24' }] },
    { id: 'gpu-power', label: t('Connect power to the graphics card', 'Sambung kuasa ke kad grafik'), at: { cable: 'gpuPower' }, done: (b) => on(b, 'gpuPower'), solve: [{ type: 'connect', cable: 'gpuPower', with: 'pcie' }] },
    { id: 'thin', label: t('Connect the case, fans and desk', 'Sambung casis, kipas dan meja'), help: t('The guided build covers each of these on its own.', 'Binaan berpandu menerangkan setiap satu.'), at: { cable: 'fpPower' }, done: (b) => on(b, ...DESK), solve: DESK.map((cable) => (cable === 'display' ? { type: 'connect' as const, cable, to: 'gpu' as const } : { type: 'connect' as const, cable })), button: t('Connect the small cables', 'Sambung kabel kecil') },
  ] },
  { id: 'failure', title: t('First start', 'Permulaan pertama'), text: t('It looks finished. Press the power button and watch the board.', 'Ia nampak siap. Tekan butang kuasa dan perhatikan papan.'), tasks: [
    { id: 'psu-on', label: t('Switch the power supply on', 'Hidupkan suis bekalan kuasa'), at: { slot: 'psu' }, sticky: true, done: (b) => b.psuSwitch, solve: [{ type: 'psuSwitch', on: true }], button: t('Switch it on at the back', 'Hidupkan suis di belakang') },
    { id: 'try', label: t('Press the power button', 'Tekan butang kuasa'), at: { slot: 'motherboard' }, power: true, done: (_b, r) => r.settled && !!r.outcome && r.outcome !== 'os' },
    { id: 'read', label: t('Read the signs', 'Baca tandanya'), help: t('Fans are turning and the screen is dark. Which light on the board stays on?', 'Kipas berpusing dan skrin gelap. Lampu mana pada papan yang kekal menyala?'), at: { slot: 'motherboard' }, ask: [
      { ok: false, t: t('DRAM', 'DRAM'), why: t('Look again at the four small lights in the top right corner of the board.', 'Lihat semula empat lampu kecil di sudut kanan atas papan.') },
      { ok: true, t: t('CPU', 'CPU'), why: t('Yes. The self-test stopped at its very first stage.', 'Ya. Ujian kendiri berhenti pada peringkat pertama.') },
      { ok: false, t: t('VGA', 'VGA'), why: t('Graphics come later. The test did not get that far.', 'Grafik datang kemudian. Ujian tidak sampai ke situ.') }] },
    { id: 'find', label: t('Find what the CPU is missing', 'Cari apa yang tiada pada CPU'), help: t('The CPU is in its socket and locked. Look around it. Click a connector on the board to inspect it.', 'CPU berada dalam soket dan dikunci. Lihat di sekelilingnya. Klik penyambung pada papan untuk memeriksanya.'), at: { cable: 'cpuFan' }, sticky: true, done: (b, r) => r.looking?.cable === 'eps1' || on(b, 'eps1') },
  ] },
  { id: 'repair', title: t('Repair', 'Pembaikan'), text: t('You found an empty socket marked CPU_PWR. Make the computer safe before you touch it.', 'Anda menemui soket kosong bertanda CPU_PWR. Pastikan komputer selamat sebelum menyentuhnya.'), learn: { h: t('Why the CPU has its own power cable', 'Mengapa CPU mempunyai kabel kuasa sendiri'), b: t('The 24-pin cable feeds the board. A CPU can draw 100 W or more, and it needs that at about 1 volt. The EPS cable brings 12 V to the regulators beside the socket, and they step it down.', 'Kabel 24-pin membekalkan papan. CPU boleh menggunakan 100 W atau lebih pada kira-kira 1 volt. Kabel EPS membawa 12 V ke pengatur di sebelah soket, dan pengatur itu menurunkannya.') }, tasks: [
    { id: 'off', label: t('Shut down and switch off at the power supply', 'Matikan komputer dan suis bekalan kuasa'), sticky: true, done: (b, r) => !r.running && !isLive(b), help: t('Cables inside are only safe to touch when the board has no standby power.', 'Kabel di dalam hanya selamat disentuh apabila papan tiada kuasa siap sedia.') },
    { id: 'eps', label: t('Connect CPU power', 'Sambung kuasa CPU'), help: t('Two cables have eight pins. Read the labels.', 'Dua kabel mempunyai lapan pin. Baca labelnya.'), at: { cable: 'eps1' }, done: (b) => on(b, 'eps1'), solve: [{ type: 'connect', cable: 'eps1', with: 'eps' }] },
  ] },
  { id: 'boot', title: t('Successful start', 'Permulaan berjaya'), text: t('Same button, one more cable.', 'Butang yang sama, satu kabel tambahan.'), tasks: [
    { id: 'psu-on2', label: t('Switch the power supply back on', 'Hidupkan semula suis bekalan kuasa'), at: { slot: 'psu' }, sticky: true, done: (b) => b.psuSwitch, solve: [{ type: 'psuSwitch', on: true }], button: t('Switch it on at the back', 'Hidupkan suis di belakang') },
    { id: 'go', label: t('Press the power button', 'Tekan butang kuasa'), help: t('Follow the self-test: CPU, memory, graphics, storage, then the operating system.', 'Ikuti ujian kendiri: CPU, memori, grafik, storan, kemudian sistem pengendalian.'), power: true, done: (_b, r) => r.goodBoots > 0 },
  ] },
  { id: 'complete', title: t('You built a computer', 'Anda telah membina komputer'), text: t('You also found and repaired a fault that stops many first builds.', 'Anda juga menemui dan membaiki kerosakan yang menghentikan banyak binaan pertama.'), tasks: [] },
];
