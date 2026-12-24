import { findPart } from '@/data/hardware';
import type { BuildConfiguration, Category, CompatStatus, CompatibilityResult, L, StorageSlot } from './types';

export interface PartsList {
  cpu?: string;
  motherboard?: string;
  ram: string[];
  gpu?: string;
  storage: string[];
  psu?: string;
  cooler?: string;
  case?: string;
  fans: number;
  /** Firmware currently on the board. Falls back to the version it ships with. */
  firmware?: number;
}

export const emptyParts = (): PartsList => ({ ram: [], storage: [], fans: 0 });

export function partsFromBuild(b: BuildConfiguration): PartsList {
  const id = (s: keyof BuildConfiguration['slots']) => b.slots[s]?.id;
  const many = (keys: (keyof BuildConfiguration['slots'])[]) => keys.map(id).filter((x): x is string => !!x);
  return {
    cpu: id('cpu'), motherboard: id('motherboard'), gpu: id('pcie1'), psu: id('psu'), cooler: id('cooler'), case: id('case'),
    ram: many(['dimm1', 'dimm2', 'dimm3', 'dimm4']),
    storage: many(['m2_1', 'm2_2', 'bay1', 'bay2'] as StorageSlot[]),
    fans: many(['fanFront1', 'fanFront2', 'fanRear', 'fanTop']).length,
    firmware: b.firmware || undefined,
  };
}

/** Estimated peak draw in watts. An educational estimate, not an engineering guarantee. */
export function estimatePeakWatts(p: PartsList): number {
  const cpu = findPart(p.cpu, 'cpu')?.peakW ?? 0;
  const gpu = findPart(p.gpu, 'gpu')?.peakW ?? 0;
  const base = p.motherboard ? 35 : 0;
  return Math.round(cpu + gpu + base + p.ram.length * 4 + p.storage.length * 7 + p.fans * 3);
}

const rank: Record<CompatStatus, number> = { ok: 0, info: 1, unverified: 2, warning: 3, firmware: 4, incompatible: 5 };
export const worstStatus = (r: CompatibilityResult[]): CompatStatus =>
  r.reduce<CompatStatus>((w, x) => (rank[x.status] > rank[w] ? x.status : w), 'ok');

export function checkCompatibility(p: PartsList): CompatibilityResult[] {
  const out: CompatibilityResult[] = [];
  const add = (rule: string, status: CompatStatus, parts: Category[], title: L, detail: L) =>
    out.push({ rule, status, parts, title, detail });

  const cpu = findPart(p.cpu, 'cpu');
  const mb = findPart(p.motherboard, 'motherboard');
  const gpu = findPart(p.gpu, 'gpu');
  const psu = findPart(p.psu, 'psu');
  const cooler = findPart(p.cooler, 'cooler');
  const box = findPart(p.case, 'case');
  const rams = p.ram.map((id) => findPart(id, 'ram')).filter((x) => !!x);
  const drives = p.storage.map((id) => findPart(id, 'storage')).filter((x) => !!x);

  if (cpu && mb) {
    const ok = cpu.socket === mb.socket;
    add('cpu-socket', ok ? 'ok' : 'incompatible', ['cpu', 'motherboard'],
      { en: 'CPU socket', ms: 'Soket CPU' },
      ok
        ? { en: `Both use ${cpu.socket}.`, ms: `Kedua-duanya menggunakan ${cpu.socket}.` }
        : { en: `The CPU needs ${cpu.socket} but the motherboard has ${mb.socket}. It cannot be installed.`, ms: `CPU memerlukan ${cpu.socket} tetapi papan induk mempunyai ${mb.socket}. Ia tidak boleh dipasang.` });
    if (ok) {
      const need = mb.firmwareFor[cpu.id] ?? 1;
      const have = p.firmware ?? mb.shipsWithFirmware;
      const good = have >= need;
      add('cpu-firmware', good ? 'ok' : 'firmware', ['cpu', 'motherboard'],
        { en: 'Motherboard firmware', ms: 'Perisian tegar papan induk' },
        good
          ? { en: `Firmware version ${have} supports this CPU.`, ms: `Perisian tegar versi ${have} menyokong CPU ini.` }
          : { en: `This CPU needs firmware version ${need}. The board has version ${have}, so update it before the first boot.`, ms: `CPU ini memerlukan perisian tegar versi ${need}. Papan ini mempunyai versi ${have}, jadi kemas kini sebelum but pertama.` });
    }
  }

  if (rams.length && mb) {
    const wrong = rams.find((r) => r.gen !== mb.memory);
    add('ram-generation', wrong ? 'incompatible' : 'ok', ['ram', 'motherboard'],
      { en: 'Memory generation', ms: 'Generasi memori' },
      wrong
        ? { en: `The board takes ${mb.memory} but ${wrong.name} is ${wrong.gen}. The key notch is in a different place, so it will not fit.`, ms: `Papan ini menerima ${mb.memory} tetapi ${wrong.name} ialah ${wrong.gen}. Kedudukan takuk berbeza, jadi ia tidak akan muat.` }
        : { en: `Board and modules are both ${mb.memory}.`, ms: `Papan dan modul kedua-duanya ${mb.memory}.` });
    if (rams.length > mb.dimms) {
      add('ram-count', 'incompatible', ['ram', 'motherboard'], { en: 'Memory slots', ms: 'Slot memori' },
        { en: `The board has ${mb.dimms} memory slots and you chose ${rams.length} modules.`, ms: `Papan ini mempunyai ${mb.dimms} slot memori dan anda memilih ${rams.length} modul.` });
    }
    if (!wrong) {
      const gb = rams.reduce((n, r) => n + r.gb, 0);
      add('ram-capacity', !mb.maxRamGb ? 'unverified' : gb > mb.maxRamGb ? 'incompatible' : 'ok', ['ram', 'motherboard'], { en: 'Memory capacity', ms: 'Kapasiti memori' },
        !mb.maxRamGb
          ? { en: `The maker of ${mb.name} does not state a limit. Check the manual before you fit ${gb} GB.`, ms: `Pembuat ${mb.name} tidak menyatakan had. Semak manual sebelum memasang ${gb} GB.` }
          : gb > mb.maxRamGb
            ? { en: `You chose ${gb} GB and the board accepts up to ${mb.maxRamGb} GB.`, ms: `Anda memilih ${gb} GB dan papan menerima sehingga ${mb.maxRamGb} GB.` }
            : { en: `${gb} GB of the ${mb.maxRamGb} GB the board accepts.`, ms: `${gb} GB daripada ${mb.maxRamGb} GB yang diterima papan.` });
      const fast = Math.max(...rams.map((r) => r.mts));
      if (fast > mb.maxMts) {
        add('ram-speed', 'warning', ['ram', 'motherboard'], { en: 'Memory speed', ms: 'Kelajuan memori' },
          { en: `The modules are rated for ${fast} MT/s but the board supports up to ${mb.maxMts}. They will run slower, and the rated profile may be unstable.`, ms: `Modul dinilai pada ${fast} MT/s tetapi papan menyokong sehingga ${mb.maxMts}. Ia akan berjalan lebih perlahan, dan profil dinilai mungkin tidak stabil.` });
      }
      if (new Set(rams.map((r) => r.id)).size > 1) {
        add('ram-mixed', 'warning', ['ram'], { en: 'Mixed memory modules', ms: 'Modul memori bercampur' },
          { en: 'Different modules often work together, but only at the settings of the slowest one. A matched kit is safer.', ms: 'Modul berbeza selalunya berfungsi bersama, tetapi hanya pada tetapan modul paling perlahan. Kit sepadan lebih selamat.' });
      }
      if (rams.length === 1) {
        add('ram-channel', 'warning', ['ram'], { en: 'Single memory channel', ms: 'Saluran memori tunggal' },
          { en: 'One module works, but two matched modules double the available memory bandwidth.', ms: 'Satu modul berfungsi, tetapi dua modul sepadan menggandakan lebar jalur memori.' });
      }
    }
  }

  if (mb && box) {
    const ok = box.boards.includes(mb.form);
    add('board-case', ok ? 'ok' : 'incompatible', ['motherboard', 'case'], { en: 'Motherboard size', ms: 'Saiz papan induk' },
      ok
        ? { en: `The case has mounting points for ${mb.form}.`, ms: `Casis mempunyai titik pemasangan untuk ${mb.form}.` }
        : { en: `The board is ${mb.form} but the case only fits ${box.boards.join(', ')}.`, ms: `Papan ini ${mb.form} tetapi casis hanya muat ${box.boards.join(', ')}.` });
  }

  if (gpu && box) {
    const gap = box.maxGpuMm - gpu.size.l;
    add('gpu-length', gap < 0 ? 'incompatible' : gap < 15 ? 'warning' : 'ok', ['gpu', 'case'], { en: 'Graphics card clearance', ms: 'Ruang kad grafik' },
      gap < 0
        ? { en: `The card is ${gpu.size.l} mm long and the case allows ${box.maxGpuMm} mm.`, ms: `Kad ini ${gpu.size.l} mm panjang dan casis membenarkan ${box.maxGpuMm} mm.` }
        : { en: `${gap} mm to spare (${gpu.size.l} mm card, ${box.maxGpuMm} mm allowed).`, ms: `Baki ${gap} mm (kad ${gpu.size.l} mm, dibenarkan ${box.maxGpuMm} mm).` });
  }

  if (gpu && box) {
    const max = box.maxGpuSlots;
    add('gpu-thickness', max === undefined ? 'unverified' : gpu.slots > max ? 'incompatible' : 'ok', ['gpu', 'case'], { en: 'Graphics card thickness', ms: 'Ketebalan kad grafik' },
      max === undefined
        ? { en: `The card takes ${gpu.slots} slots. The maker of ${box.name} does not state how thick a card may be, so measure the space first.`, ms: `Kad ini mengambil ${gpu.slots} slot. Pembuat ${box.name} tidak menyatakan ketebalan kad yang dibenarkan, jadi ukur ruangnya dahulu.` }
        : gpu.slots > max
          ? { en: `The card takes ${gpu.slots} slots and the case has room for ${max}.`, ms: `Kad ini mengambil ${gpu.slots} slot dan casis mempunyai ruang untuk ${max}.` }
          : { en: `The card takes ${gpu.slots} slots and the case has room for ${max}.`, ms: `Kad ini mengambil ${gpu.slots} slot dan casis mempunyai ruang untuk ${max}.` });
  }

  // Tower coolers can hang over the memory slots.
  if (cooler?.type === 'tower' && rams.length) {
    const tall = Math.max(...rams.map((r) => r.size.h)); const max = cooler.ramClearanceMm;
    add('cooler-ram', max === undefined ? 'unverified' : tall > max ? 'warning' : 'ok', ['cooler', 'ram'], { en: 'Memory under the cooler', ms: 'Memori di bawah penyejuk' },
      max === undefined
        ? { en: `The modules are ${tall} mm tall. The maker of ${cooler.name} does not state the room above the memory slots.`, ms: `Modul setinggi ${tall} mm. Pembuat ${cooler.name} tidak menyatakan ruang di atas slot memori.` }
        : tall > max
          ? { en: `The modules are ${tall} mm tall and the fan leaves ${max} mm. Raise the front fan or choose lower modules.`, ms: `Modul setinggi ${tall} mm dan kipas meninggalkan ${max} mm. Naikkan kipas hadapan atau pilih modul lebih rendah.` }
          : { en: `${Math.round(max - tall)} mm to spare above the modules.`, ms: `Baki ${Math.round(max - tall)} mm di atas modul.` });
  }

  if (cooler) {
    if (cpu) {
      const ok = cooler.sockets.includes(cpu.socket);
      add('cooler-socket', ok ? 'ok' : 'incompatible', ['cooler', 'cpu'], { en: 'Cooler mounting', ms: 'Pemasangan penyejuk' },
        ok
          ? { en: `The cooler includes ${cpu.socket} mounting hardware.`, ms: `Penyejuk ini disertakan perkakasan pemasangan ${cpu.socket}.` }
          : { en: `The cooler has no bracket for ${cpu.socket}. It fits ${cooler.sockets.join(', ')}.`, ms: `Penyejuk ini tiada pendakap untuk ${cpu.socket}. Ia muat ${cooler.sockets.join(', ')}.` });
      const cap = cooler.ratedW - cpu.peakW;
      if (ok) {
        add('cooler-capacity', cap < 0 ? 'warning' : 'ok', ['cooler', 'cpu'], { en: 'Cooling capacity', ms: 'Kapasiti penyejukan' },
          cap < 0
            ? { en: `The CPU can draw about ${cpu.peakW} W and the cooler is rated for about ${cooler.ratedW} W. Expect throttling under long loads.`, ms: `CPU boleh menggunakan kira-kira ${cpu.peakW} W dan penyejuk dinilai kira-kira ${cooler.ratedW} W. Jangkakan pendikitan semasa beban panjang.` }
            : { en: `Rated for about ${cooler.ratedW} W against an estimated ${cpu.peakW} W peak.`, ms: `Dinilai kira-kira ${cooler.ratedW} W berbanding anggaran puncak ${cpu.peakW} W.` });
      }
    }
    if (box && cooler.type !== 'aio') {
      const gap = box.maxCoolerMm - cooler.heightMm;
      add('cooler-height', gap < 0 ? 'incompatible' : 'ok', ['cooler', 'case'], { en: 'Cooler height', ms: 'Ketinggian penyejuk' },
        gap < 0
          ? { en: `The cooler is ${cooler.heightMm} mm tall and the side panel closes at ${box.maxCoolerMm} mm.`, ms: `Penyejuk ini ${cooler.heightMm} mm tinggi dan panel sisi tertutup pada ${box.maxCoolerMm} mm.` }
          : { en: `${gap} mm to spare under the side panel.`, ms: `Baki ${gap} mm di bawah panel sisi.` });
    }
    if (box && cooler.radiatorMm) {
      const ok = box.radiators.includes(cooler.radiatorMm);
      add('radiator', ok ? 'ok' : 'incompatible', ['cooler', 'case'], { en: 'Radiator mounting', ms: 'Pemasangan radiator' },
        ok
          ? { en: `The case has a ${cooler.radiatorMm} mm radiator mount.`, ms: `Casis mempunyai tempat radiator ${cooler.radiatorMm} mm.` }
          : { en: `The case has no place for a ${cooler.radiatorMm} mm radiator.`, ms: `Casis tiada tempat untuk radiator ${cooler.radiatorMm} mm.` });
    }
  } else if (cpu) {
    add('cooler-missing', 'info', ['cooler', 'cpu'], { en: 'CPU cooler', ms: 'Penyejuk CPU' },
      { en: 'Choose a cooler. The CPU cannot run safely without one.', ms: 'Pilih penyejuk. CPU tidak boleh berjalan dengan selamat tanpanya.' });
  }

  if (psu) {
    if (box) {
      const fits = box.psu.includes(psu.form) && psu.size.l <= box.maxPsuMm;
      add('psu-size', fits ? 'ok' : 'incompatible', ['psu', 'case'], { en: 'Power supply size', ms: 'Saiz bekalan kuasa' },
        fits
          ? { en: `${psu.form} at ${psu.size.l} mm fits the case.`, ms: `${psu.form} pada ${psu.size.l} mm muat dalam casis.` }
          : { en: `The case takes ${box.psu.join(', ')} up to ${box.maxPsuMm} mm. This unit is ${psu.form}, ${psu.size.l} mm.`, ms: `Casis menerima ${box.psu.join(', ')} sehingga ${box.maxPsuMm} mm. Unit ini ${psu.form}, ${psu.size.l} mm.` });
    }
    if (mb && mb.eps > psu.eps) {
      add('psu-eps', 'warning', ['psu', 'motherboard'], { en: 'Second CPU power connector', ms: 'Penyambung kuasa CPU kedua' },
        { en: 'The board has two EPS connectors and the power supply has one cable. The system runs, but the second connector adds headroom for high-power CPUs.', ms: 'Papan ini mempunyai dua penyambung EPS dan bekalan kuasa mempunyai satu kabel. Sistem berfungsi, tetapi penyambung kedua menambah ruang untuk CPU berkuasa tinggi.' });
    }
    if (gpu && gpu.power.type !== 'none') {
      const ok = gpu.power.type === '8-pin' ? psu.pcie8 >= gpu.power.count : psu.pcie12v >= gpu.power.count;
      add('psu-gpu-connector', ok ? 'ok' : 'incompatible', ['psu', 'gpu'], { en: 'Graphics power connectors', ms: 'Penyambung kuasa grafik' },
        ok
          ? { en: `The power supply provides ${gpu.power.count} × ${gpu.power.type}.`, ms: `Bekalan kuasa menyediakan ${gpu.power.count} × ${gpu.power.type}.` }
          : { en: `The card needs ${gpu.power.count} × ${gpu.power.type}, which this power supply does not have.`, ms: `Kad ini memerlukan ${gpu.power.count} × ${gpu.power.type}, yang tiada pada bekalan kuasa ini.` });
    }
    const est = estimatePeakWatts(p);
    if (cpu || gpu) {
      const load = est / psu.watts;
      add('psu-power', load > 1 ? 'incompatible' : load > 0.8 ? 'warning' : 'ok', ['psu', 'cpu', 'gpu'], { en: 'Estimated power headroom', ms: 'Anggaran ruang kuasa' },
        { en: `Estimated peak ${est} W on a ${psu.watts} W unit (${Math.round(load * 100)}%). This is an estimate, not a guarantee.${load > 1 ? ' The system may shut down under load.' : load > 0.8 ? ' Leave more headroom for short power spikes.' : ''}`,
          ms: `Anggaran puncak ${est} W pada unit ${psu.watts} W (${Math.round(load * 100)}%). Ini anggaran, bukan jaminan.${load > 1 ? ' Sistem mungkin terpadam semasa beban.' : load > 0.8 ? ' Sediakan lebih ruang untuk lonjakan kuasa singkat.' : ''}` });
    }
  }

  if (drives.length && mb) {
    const m2 = drives.filter((d) => d.form === 'M.2');
    const sata = drives.filter((d) => d.form !== 'M.2');
    const free = mb.m2.map((s) => ({ ...s, used: false }));
    for (const d of m2) {
      const slot = free.find((s) => !s.used && s.protocols.includes(d.protocol) && s.lengths.includes(2280));
      if (slot) {
        slot.used = true;
        const slower = d.pcieGen && d.pcieGen > slot.pcieGen;
        add(`m2-${d.id}`, slower ? 'warning' : 'ok', ['storage', 'motherboard'], { en: `M.2 slot for ${d.name}`, ms: `Slot M.2 untuk ${d.name}` },
          slower
            ? { en: `The drive is PCIe ${d.pcieGen}.0 and the slot is PCIe ${slot.pcieGen}.0. It works at the slower speed.`, ms: `Pemacu ini PCIe ${d.pcieGen}.0 dan slot ialah PCIe ${slot.pcieGen}.0. Ia berfungsi pada kelajuan lebih perlahan.` }
            : { en: `A free slot supports ${d.protocol === 'nvme' ? 'NVMe' : 'SATA'} at 2280 length.`, ms: `Slot kosong menyokong ${d.protocol === 'nvme' ? 'NVMe' : 'SATA'} pada panjang 2280.` });
      } else {
        const any = free.some((s) => !s.used);
        add(`m2-${d.id}`, 'incompatible', ['storage', 'motherboard'], { en: `M.2 slot for ${d.name}`, ms: `Slot M.2 untuk ${d.name}` },
          any
            ? { en: `The free M.2 slots do not support ${d.protocol === 'nvme' ? 'NVMe' : 'SATA'} drives. The drive would fit the slot but never be detected.`, ms: `Slot M.2 kosong tidak menyokong pemacu ${d.protocol === 'nvme' ? 'NVMe' : 'SATA'}. Pemacu akan muat tetapi tidak dikesan.` }
            : { en: 'No free M.2 slot is left on this board.', ms: 'Tiada slot M.2 kosong pada papan ini.' });
      }
    }
    if (sata.length > mb.sataPorts) {
      add('sata-ports', 'incompatible', ['storage', 'motherboard'], { en: 'SATA ports', ms: 'Port SATA' },
        { en: `The board has ${mb.sataPorts} SATA ports.`, ms: `Papan ini mempunyai ${mb.sataPorts} port SATA.` });
    }
    if (psu && sata.length > psu.sata) {
      add('sata-power', 'incompatible', ['storage', 'psu'], { en: 'SATA power connectors', ms: 'Penyambung kuasa SATA' },
        { en: `The power supply has ${psu.sata} SATA power connectors.`, ms: `Bekalan kuasa mempunyai ${psu.sata} penyambung kuasa SATA.` });
    }
    if (box) {
      const need35 = sata.filter((d) => d.form === '3.5').length;
      if (need35 > box.bays35) {
        add('bays', 'incompatible', ['storage', 'case'], { en: 'Drive bays', ms: 'Ruang pemacu' },
          { en: `The case has ${box.bays35} bay(s) for 3.5-inch drives.`, ms: `Casis mempunyai ${box.bays35} ruang untuk pemacu 3.5 inci.` });
      }
      const need25 = sata.length - need35; const room25 = box.bays25 + Math.max(0, box.bays35 - need35);
      if (need35 <= box.bays35 && need25 > room25) {
        add('bays-25', 'incompatible', ['storage', 'case'], { en: '2.5-inch mounts', ms: 'Tempat 2.5 inci' },
          { en: `You chose ${need25} drives of 2.5 inches and ${room25} can be mounted.`, ms: `Anda memilih ${need25} pemacu 2.5 inci dan ${room25} boleh dipasang.` });
      }
    }
  }

  if (cpu && !gpu) {
    const ok = cpu.igpu && (!mb || mb.displayOutputs.length > 0);
    add('graphics', ok ? 'ok' : 'incompatible', ['cpu', 'gpu'], { en: 'Display output', ms: 'Output paparan' },
      ok
        ? { en: 'The CPU has integrated graphics, so a graphics card is optional.', ms: 'CPU mempunyai grafik bersepadu, jadi kad grafik adalah pilihan.' }
        : { en: 'This CPU has no integrated graphics. Add a graphics card to get a picture.', ms: 'CPU ini tiada grafik bersepadu. Tambah kad grafik untuk mendapatkan paparan.' });
  }

  const missing: [boolean, Category, L][] = [
    [!cpu, 'cpu', { en: 'CPU', ms: 'CPU' }],
    [!mb, 'motherboard', { en: 'Motherboard', ms: 'Papan induk' }],
    [!rams.length, 'ram', { en: 'Memory', ms: 'Memori' }],
    [!psu, 'psu', { en: 'Power supply', ms: 'Bekalan kuasa' }],
    [!box, 'case', { en: 'Case', ms: 'Casis' }],
  ];
  for (const [miss, cat, name] of missing) {
    if (miss) {
      add(`missing-${cat}`, 'info', [cat], name,
        { en: 'Not selected yet. Checks that depend on it are waiting.', ms: 'Belum dipilih. Semakan yang bergantung padanya sedang menunggu.' });
    }
  }
  return out;
}
