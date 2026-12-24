import { findPart, getPart } from '@/data/hardware';
import { cableProblem, type Action } from './assembly';
import { effectivePaste, isOn, part } from './build';
import { getAttachment, getConnector } from './connectors';
import type { BuildConfiguration, CableId, FanSlot, L, SlotId, StorageSlot } from './types';

const t = (en: string, ms: string): L => ({ en, ms });

export interface Choice { key: string; label: L; action: Action; primary?: boolean; danger?: boolean }

const isStorage = (s: SlotId): s is StorageSlot => ['m2_1', 'm2_2', 'bay1', 'bay2'].includes(s);

/** Everything the user can do to a mounting point right now. */
export function slotChoices(b: BuildConfiguration, slot: SlotId): Choice[] {
  const out: Choice[] = [];
  const it = b.slots[slot];
  const add = (key: string, label: L, action: Action, extra: Partial<Choice> = {}) => out.push({ key, label, action, ...extra });

  if (slot === 'cpu' && b.slots.motherboard && !b.slots.cooler) {
    if (!b.socketOpen && !it) add('socket', t('Open the socket', 'Buka soket'), { type: 'socket', open: true }, { primary: true });
    if (b.socketOpen && !it) add('socket', t('Close the socket', 'Tutup soket'), { type: 'socket', open: false });
  }
  if (slot === 'motherboard' && it && !b.boardInCase && b.slots.case) add('mount', t('Mount in the case', 'Pasang dalam casis'), { type: 'mount' }, { primary: true });
  if (it && !(it.secured && it.seated) && !(slot === 'motherboard' && !b.boardInCase)) add('secure', getAttachment(slot).securing, { type: 'secure', slot }, { primary: true });
  if (slot === 'cpu' && it && !b.slots.cooler) {
    if (b.paste === 'none') {
      add('paste-little', t('Apply a tiny dot of paste', 'Sapu sedikit sahaja pes'), { type: 'paste', amount: 'little' });
      add('paste-good', t('Apply a pea-sized dot of paste', 'Sapu pes sebesar kacang pis'), { type: 'paste', amount: 'good' });
      add('paste-excess', t('Cover the whole CPU in paste', 'Sapu pes di seluruh CPU'), { type: 'paste', amount: 'excess' });
    }
  }
  if (slot === 'cooler' && !it && b.coolerFilm) add('film', t('Peel off the protective film', 'Tanggalkan filem pelindung'), { type: 'film' });
  if (slot === 'case' && it) {
    if (b.standoffs !== 'correct') add('standoffs', t('Fit standoffs under every board hole', 'Pasang standoff di bawah setiap lubang papan'), { type: 'standoffs', value: 'correct' }, { primary: true });
    if (b.standoffs === 'none') {
      add('standoffs-missing', t('Fit only half of the standoffs', 'Pasang separuh standoff sahaja'), { type: 'standoffs', value: 'missing' });
      add('standoffs-extra', t('Fit a standoff in every tray hole', 'Pasang standoff pada setiap lubang dulang'), { type: 'standoffs', value: 'extra' });
    }
    if (!b.ioShield) add('io', t('Clip in the I/O shield', 'Pasang pelindung I/O'), { type: 'ioShield' });
    if (!b.slotCoversOpen) add('covers', t('Remove two slot covers', 'Tanggalkan dua penutup slot'), { type: 'slotCovers' });
    if (b.boardInCase && b.usb === 'none') add('usb-installer', t('Plug a system installer stick into a rear port', 'Palam pemacu USB pemasang sistem ke port belakang'), { type: 'usb', value: 'installer' });
    if (b.boardInCase) add('usb', b.usb === 'none' ? t('Plug a USB stick with files into a rear port', 'Palam pemacu USB berisi fail ke port belakang') : t('Unplug the USB stick', 'Cabut pemacu USB'), { type: 'usb', value: b.usb === 'none' ? 'data' : 'none' });
    add('panel', b.sidePanel ? t('Take the side panel off', 'Tanggalkan panel sisi') : t('Close the side panel', 'Tutup panel sisi'), { type: 'sidePanel', on: !b.sidePanel });
    if (b.hidden.includes('dust')) add('clean', t('Clean the filters and heatsinks', 'Bersihkan penapis dan sink haba'), { type: 'clean' });
  }
  if (slot === 'pcie1' && !it && b.slots.case && !b.slotCoversOpen) add('covers', t('Remove two slot covers', 'Tanggalkan dua penutup slot'), { type: 'slotCovers' });
  if (slot === 'psu' && it) {
    add('switch', b.psuSwitch ? t('Switch the power supply off', 'Matikan suis bekalan kuasa') : t('Switch the power supply on', 'Hidupkan suis bekalan kuasa'), { type: 'psuSwitch', on: !b.psuSwitch });
    if (b.psuFanBlocked) add('turn', t('Turn it so the fan faces the vent', 'Pusingkan supaya kipas menghadap bukaan'), { type: 'psuFan', blocked: false });
    if (b.foreignCables) add('cables', t('Refit the original cables', 'Pasang semula kabel asal'), { type: 'originalCables' }, { primary: true });
  }
  if (slot === 'motherboard' && it) {
    const mb = findPart(it.id, 'motherboard')!;
    if (b.firmware < mb.latestFirmware) add('firmware', t('Update firmware with USB flashback', 'Kemas kini perisian tegar dengan USB flashback'), { type: 'firmware' });
    if (b.bios.memoryProfile !== 'auto' || !b.bios.sataEnabled) add('cmos', t('Clear the CMOS', 'Kosongkan CMOS'), { type: 'clearCmos' });
    add('battery', b.cmosBattery ? t('Take out the CMOS battery', 'Tanggalkan bateri CMOS') : t('Fit a CMOS battery', 'Pasang bateri CMOS'), { type: 'cmosBattery', on: !b.cmosBattery });
  }
  if (it && isStorage(slot)) {
    if (!b.osOn.includes(slot)) add('os', t('Install an operating system', 'Pasang sistem pengendalian'), { type: 'installOs', slot });
    if (slot === 'm2_1') add('m2', b.m2Heatsink ? t('Remove the M.2 heatsink', 'Tanggalkan sink haba M.2') : t('Fit the M.2 heatsink', 'Pasang sink haba M.2'), { type: 'm2Heatsink', on: !b.m2Heatsink });
  }
  if (it && slot.startsWith('fan')) {
    const d = b.fanDirection[slot as FanSlot];
    add('fan', d === 'intake' ? t('Turn it to blow out', 'Pusingkan supaya meniup keluar') : t('Turn it to pull in', 'Pusingkan supaya menarik masuk'), { type: 'fanDirection', slot: slot as FanSlot, value: d === 'intake' ? 'exhaust' : 'intake' });
  }
  if (it && slot === 'monitor') {
    const other = b.monitorInput === 'DP' ? 'HDMI' : 'DP';
    add('input', t(`Switch the input to ${other}`, `Tukar input ke ${other}`), { type: 'monitorInput', value: other });
  }
  if (slot === 'motherboard' && it && b.boardInCase) add('unmount', t('Lift the board out', 'Angkat papan keluar'), { type: 'unmount' });
  if (it && it.secured && it.seated && !['case', 'monitor', 'keyboard', 'mouse'].includes(slot) && !(slot === 'motherboard' && !b.boardInCase)) add('unsecure', t('Release the fastening', 'Lepaskan pengikat'), { type: 'unsecure', slot });
  if (it) add('remove', t('Remove', 'Tanggalkan'), { type: 'remove', slot }, { danger: true });
  return out;
}

export function cableChoices(b: BuildConfiguration, cable: CableId): Choice[] {
  const out: Choice[] = [];
  const add = (key: string, label: L, action: Action, extra: Partial<Choice> = {}) => out.push({ key, label, action, ...extra });
  const state = b.cables[cable] ?? 'off';
  if (cableProblem(b, cable)) return out;
  const c = getConnector(cable);
  if (cable === 'display') {
    const mb = part(b, 'motherboard', 'motherboard');
    if (state === 'off' || b.displayTo !== 'gpu') if (b.slots.pcie1) add('to-gpu', t('Plug into the graphics card', 'Palam ke kad grafik'), { type: 'connect', cable, to: 'gpu' }, { primary: true });
    if (state === 'off' || b.displayTo !== 'motherboard') if (mb?.displayOutputs.length) add('to-board', t('Plug into the motherboard', 'Palam ke papan induk'), { type: 'connect', cable, to: 'motherboard' });
    const other = b.displayCable === 'DP' ? 'HDMI' : 'DP';
    add('type', t(`Use a ${other} cable instead`, `Guna kabel ${other}`), { type: 'displayCable', value: other });
  } else if (state !== 'on') {
    if (cable === 'eps1' || cable === 'eps2') {
      add('eps', t('Plug in the cable marked CPU', 'Palam kabel bertanda CPU'), { type: 'connect', cable, with: 'eps' }, { primary: true });
      add('pcie', t('Plug in the cable marked PCIe', 'Palam kabel bertanda PCIe'), { type: 'connect', cable, with: 'pcie' });
    } else if (cable === 'gpuPower') {
      add('pcie', t('Plug in the cable marked PCIe', 'Palam kabel bertanda PCIe'), { type: 'connect', cable, with: 'pcie' }, { primary: true });
      add('eps', t('Plug in the cable marked CPU', 'Palam kabel bertanda CPU'), { type: 'connect', cable, with: 'eps' });
    } else add('connect', t('Connect', 'Sambung'), { type: 'connect', cable }, { primary: true });
    if (c.kind === 'power' && part(b, 'psu', 'psu')?.modular !== 'none') add('foreign', t('Use a cable from another power supply', 'Guna kabel dari bekalan kuasa lain'), { type: 'connect', cable, with: 'foreign' });
  }
  if (state === 'on' && c.inCase) {
    const routed = b.routed.includes(cable);
    add('route', routed ? t('Move it to the front', 'Alihkan ke hadapan') : t('Route it behind the tray', 'Susun di belakang dulang'), { type: 'route', cable, on: !routed });
  }
  if (state !== 'off' && (cable === 'sataData1' || cable === 'sataData2')) add('replace', t('Swap in a new cable', 'Tukar dengan kabel baharu'), { type: 'replaceCable', cable });
  if (state !== 'off') add('disconnect', t('Unplug', 'Cabut'), { type: 'disconnect', cable }, { danger: true });
  return out;
}

/** What a careful look at this spot shows. It describes, and leaves the conclusion to the user. */
export function observe(b: BuildConfiguration, sel: { slot?: SlotId; cable?: CableId }): L {
  if (sel.cable) {
    const s = b.cables[sel.cable] ?? 'off'; const c = getConnector(sel.cable);
    if (cableProblem(b, sel.cable)) return cableProblem(b, sel.cable)!;
    if (sel.cable === 'display' && s !== 'off') {
      const to = b.displayTo === 'gpu' ? t('the graphics card', 'kad grafik') : t('the motherboard', 'papan induk');
      return t(`A ${b.displayCable} cable runs from ${to.en} to the monitor.`, `Kabel ${b.displayCable} bersambung dari ${to.ms} ke monitor.`);
    }
    if (s === 'off') return t(`The connector at "${c.to.en}" is empty.`, `Penyambung di "${c.to.ms}" kosong.`);
    if (s === 'partial') return t('The plug is in, but its latch has not clicked.', 'Palam sudah masuk, tetapi selaknya belum berbunyi.');
    if (s === 'wrong') return sel.cable === 'eps1' || sel.cable === 'eps2'
      ? t('A plug has been forced in. Its label reads PCIe.', 'Satu palam telah dipaksa masuk. Labelnya tertulis PCIe.')
      : t('The lead sits on the header, but its pin position does not match the diagram.', 'Wayar berada pada pengepala, tetapi kedudukan pinnya tidak sepadan dengan rajah.');
    if (c.kind === 'power' && b.foreignCables) return t('The plug is locked. The cable has a different brand printed on it than the power supply.', 'Palam dikunci. Jenama pada kabel berbeza daripada bekalan kuasa.');
    return b.routed.includes(sel.cable) || !c.inCase ? t('Connected and locked.', 'Disambung dan dikunci.') : t('Connected and locked. It hangs loose in front of the board.', 'Disambung dan dikunci. Ia tergantung longgar di hadapan papan.');
  }
  const slot = sel.slot!; const it = b.slots[slot];
  if (!it) {
    if (slot === 'cpu' && b.slots.motherboard) return b.socketOpen ? t('The socket is open and empty.', 'Soket terbuka dan kosong.') : t('The socket is empty, with its lever closed.', 'Soket kosong dan tuilnya tertutup.');
    return t('This position is empty.', 'Kedudukan ini kosong.');
  }
  switch (slot) {
    case 'case': {
      const bits: [string, string][] = [];
      if (b.standoffs === 'missing') bits.push(['Several board holes have no standoff behind them.', 'Beberapa lubang papan tiada standoff di belakangnya.']);
      if (b.standoffs === 'extra') bits.push(['Some standoffs sit where the board has no hole.', 'Beberapa standoff berada di tempat papan tiada lubang.']);
      if (b.standoffs === 'none') bits.push(['The tray has no standoffs yet.', 'Dulang belum mempunyai standoff.']);
      if (b.standoffs === 'correct') bits.push(['Standoffs match the board.', 'Standoff sepadan dengan papan.']);
      if (b.hidden.includes('dust')) bits.push(['Thick grey dust covers the front filter and the heatsinks.', 'Habuk kelabu tebal menutupi penapis depan dan sink haba.']);
      return t(bits.map((x) => x[0]).join(' '), bits.map((x) => x[1]).join(' '));
    }
    case 'cpu': return it.seated && it.secured
      ? b.slots.cooler ? t('The cooler hides the CPU.', 'Penyejuk menutupi CPU.') : t('The CPU sits flat and the lever is closed.', 'CPU terletak rata dan tuil ditutup.')
      : t('The retention lever is up. The CPU is not held down.', 'Tuil penahan terangkat. CPU tidak ditahan.');
    case 'cooler': {
      if (!it.secured) return t('The cooler wobbles when you touch it. Its screws are loose.', 'Penyejuk bergoyang apabila disentuh. Skrunya longgar.');
      const paste = effectivePaste(b);
      if (b.unevenPressure) return t('The screws are tight, but there is a gap under one side of the base.', 'Skru ketat, tetapi ada ruang di bawah satu sisi tapaknya.');
      if (b.coolerFilm) return t('The cooler is tight. A strip of clear plastic sticks out from under the base.', 'Penyejuk ketat. Jalur plastik jernih terkeluar dari bawah tapaknya.');
      if (paste === 'uneven') return t('The cooler is tight. Paste shows along one edge only.', 'Penyejuk ketat. Pes hanya kelihatan di satu tepi.');
      if (paste === 'excess') return t('The cooler is tight. Grey paste has squeezed out around the socket.', 'Penyejuk ketat. Pes kelabu terkeluar di sekeliling soket.');
      return t('The cooler is tight and level.', 'Penyejuk ketat dan rata.');
    }
    case 'dimm1': case 'dimm2': case 'dimm3': case 'dimm4': return it.seated
      ? t(`The module is level and both clips are closed. This is ${getAttachment(slot).label.en.toLowerCase()}.`, `Modul rata dan kedua-dua klip tertutup. Ini ${getAttachment(slot).label.ms.toLowerCase()}.`)
      : t('One end of the module sits higher and its clip is open.', 'Satu hujung modul lebih tinggi dan klipnya terbuka.');
    case 'pcie1': return !it.seated ? t('The card tilts slightly. Part of its gold edge is visible above the slot.', 'Kad sedikit condong. Sebahagian tepi emasnya kelihatan di atas slot.')
      : !it.secured ? t('The card is level, but its bracket has no screw.', 'Kad rata, tetapi pendakapnya tiada skru.') : t('The card is level and its bracket is fastened.', 'Kad rata dan pendakapnya diikat.');
    case 'm2_1': case 'm2_2': {
      const d = findPart(it.id, 'storage')!;
      return !it.seated || !it.secured ? t('The drive points upward. Its retaining screw is missing.', 'Pemacu mendongak ke atas. Skru penahannya tiada.')
        : t(`The drive is flat and fastened. Its label reads "${d.protocol === 'nvme' ? 'NVMe' : 'SATA 6 Gb/s'}".`, `Pemacu rata dan diikat. Labelnya tertulis "${d.protocol === 'nvme' ? 'NVMe' : 'SATA 6 Gb/s'}".`);
    }
    case 'psu': {
      const sw = b.psuSwitch ? t('The rear switch is at I.', 'Suis belakang pada I.') : t('The rear switch is at O.', 'Suis belakang pada O.');
      const fan = b.psuFanBlocked ? t(' Its fan faces a solid panel.', ' Kipasnya menghadap panel tertutup.') : t('', '');
      const scr = it.secured ? t('', '') : t(' Its screws are missing.', ' Skrunya tiada.');
      return t(sw.en + fan.en + scr.en, sw.ms + fan.ms + scr.ms);
    }
    case 'motherboard': {
      if (!b.boardInCase) return t('The board lies on the bench, on its box.', 'Papan terletak di atas meja, di atas kotaknya.');
      const mb = findPart(it.id, 'motherboard')!;
      const live = b.cables.ac === 'on' && b.psuSwitch && isOn(b, 'atx24') && !b.hidden.includes('psu-dead') && !!b.slots.psu;
      const light = !mb.profile.standbyLed ? t('This board has no standby light.', 'Papan ini tiada lampu siap sedia.') : live ? t('Its standby light is on.', 'Lampu siap sedianya menyala.') : t('Its standby light is off.', 'Lampu siap sedianya padam.');
      const scr = it.secured ? t('Every screw is in place.', 'Semua skru dipasang.') : t('Its screws are missing.', 'Skrunya tiada.');
      return t(`${light.en} ${scr.en} Firmware version ${b.firmware}.`, `${light.ms} ${scr.ms} Perisian tegar versi ${b.firmware}.`);
    }
    case 'monitor': return t(`Input is set to ${b.monitorInput}. The power light is ${isOn(b, 'monitorPower') ? 'on' : 'off'}.`, `Input ditetapkan kepada ${b.monitorInput}. Lampu kuasa ${isOn(b, 'monitorPower') ? 'menyala' : 'padam'}.`);
    default:
      if (slot.startsWith('fan')) return b.fanDirection[slot as FanSlot] === 'intake' ? t('This fan pulls air into the case.', 'Kipas ini menarik udara ke dalam casis.') : t('This fan pushes air out of the case.', 'Kipas ini menolak udara keluar dari casis.');
      return it.secured ? t('Fastened in place.', 'Diikat pada tempatnya.') : t('In place, but not fastened.', 'Pada tempatnya, tetapi tidak diikat.');
  }
}

/** Results of the bench tools, for faults nobody can see. Null when no tool applies. */
export function benchTest(b: BuildConfiguration, slot: SlotId): { label: L; result: L } | null {
  const it = b.slots[slot];
  if (!it) return null;
  if (slot === 'psu') {
    const dead = b.hidden.includes('psu-dead');
    return { label: t('Use the power supply tester', 'Guna penguji bekalan kuasa'), result: dead
      ? t('Tester: 0.0 V on every rail. The unit is dead even with mains connected. Replace it. Never open it.', 'Penguji: 0.0 V pada semua laluan. Unit rosak walaupun kuasa utama disambung. Gantikan. Jangan buka.')
      : t(`Tester: 12.1 V, 5.0 V, 3.3 V and 5 V standby are all present. Rated for ${findPart(it.id, 'psu')!.watts} W.`, `Penguji: 12.1 V, 5.0 V, 3.3 V dan 5 V siap sedia semuanya ada. Kadaran ${findPart(it.id, 'psu')!.watts} W.`) };
  }
  if (slot.startsWith('dimm')) {
    return { label: t('Test the module in the bench computer', 'Uji modul dalam komputer ujian'), result: b.hidden.includes('ram-defective')
      ? t('Memory test: errors in the first pass. This module is faulty.', 'Ujian memori: ralat pada pusingan pertama. Modul ini rosak.') : t('Memory test: four passes, no errors.', 'Ujian memori: empat pusingan, tiada ralat.') };
  }
  if (isStorage(slot)) {
    const flaky = b.hidden.includes('storage-intermittent');
    return { label: t('Read the drive health log', 'Baca log kesihatan pemacu'), result: flaky
      ? t('Health good. The log shows 214 interface CRC errors, which point to the data cable and not to the drive.', 'Kesihatan baik. Log menunjukkan 214 ralat CRC antara muka, yang merujuk kepada kabel data dan bukan pemacu.')
      : t(`Health good, no interface errors. ${b.osOn.includes(slot) ? 'It holds an operating system.' : 'It has no operating system.'}`, `Kesihatan baik, tiada ralat antara muka. ${b.osOn.includes(slot) ? 'Ia mempunyai sistem pengendalian.' : 'Ia tiada sistem pengendalian.'}`) };
  }
  return null;
}

export interface Edge { from: Node; to: Node; kind: 'power' | 'data' | 'cooling'; ok: boolean; label: L }
export type Node = 'wall' | 'psu' | 'board' | 'cpu' | 'ram' | 'gpu' | 'storage' | 'cooler' | 'monitor' | 'button';

/** Which part feeds, talks to or cools which, and whether that link works in this build. */
export function dependencies(b: BuildConfiguration): Edge[] {
  const e: Edge[] = [];
  const add = (from: Node, to: Node, kind: Edge['kind'], ok: boolean, label: L) => e.push({ from, to, kind, ok, label });
  const gpu = part(b, 'pcie1', 'gpu'); const mb = part(b, 'motherboard', 'motherboard');
  const mains = !!b.slots.psu && isOn(b, 'ac') && b.psuSwitch && !b.hidden.includes('psu-dead');
  add('wall', 'psu', 'power', mains, t('AC cord and rear switch', 'Kord AC dan suis belakang'));
  add('psu', 'board', 'power', !!mb && isOn(b, 'atx24'), t('24-pin ATX cable', 'Kabel ATX 24-pin'));
  add('psu', 'cpu', 'power', !!b.slots.cpu && isOn(b, 'eps1'), t('CPU EPS cable', 'Kabel EPS CPU'));
  add('button', 'board', 'data', b.boardInCase && isOn(b, 'fpPower'), t('Power switch lead', 'Wayar suis kuasa'));
  add('cpu', 'board', 'data', !!b.slots.cpu?.secured, t('CPU socket', 'Soket CPU'));
  add('ram', 'cpu', 'data', ['dimm1', 'dimm2', 'dimm3', 'dimm4'].some((s) => b.slots[s as SlotId]?.seated) && !b.hidden.includes('ram-defective'), t('Memory channels', 'Saluran memori'));
  if (gpu) {
    if (gpu.power.type !== 'none') add('psu', 'gpu', 'power', isOn(b, 'gpuPower'), t('Graphics power cable', 'Kabel kuasa grafik'));
    add('gpu', 'cpu', 'data', !!b.slots.pcie1?.seated, t('PCIe x16 slot', 'Slot PCIe x16'));
  }
  const drives = (['m2_1', 'm2_2', 'bay1', 'bay2'] as StorageSlot[]).filter((s) => b.slots[s]);
  const fine = drives.some((s) => {
    const d = findPart(b.slots[s]!.id, 'storage')!;
    if (s === 'bay1') return isOn(b, 'sataData1') && isOn(b, 'sataPower1') && b.bios.sataEnabled;
    if (s === 'bay2') return isOn(b, 'sataData2') && isOn(b, 'sataPower2') && b.bios.sataEnabled;
    return b.slots[s]!.seated && !!mb?.m2[s === 'm2_1' ? 0 : 1]?.protocols.includes(d.protocol);
  });
  add('storage', 'board', 'data', fine, drives.some((s) => s.startsWith('bay')) ? t('SATA data and power', 'Data dan kuasa SATA') : t('M.2 slot', 'Slot M.2'));
  add('cooler', 'cpu', 'cooling', !!b.slots.cooler?.secured && isOn(b, 'cpuFan') && (part(b, 'cooler', 'cooler')?.type !== 'aio' || isOn(b, 'pump')) && !b.coolerFilm && effectivePaste(b) !== 'none', t('Contact, paste and fan', 'Sentuhan, pes dan kipas'));
  const src: Node = b.displayTo === 'gpu' && gpu ? 'gpu' : 'board';
  const active = src === 'gpu' ? !!b.slots.pcie1?.seated && (gpu!.power.type === 'none' || isOn(b, 'gpuPower')) : !gpu && !!part(b, 'cpu', 'cpu')?.igpu;
  add(src, 'monitor', 'data', isOn(b, 'display') && isOn(b, 'monitorPower') && b.monitorInput === b.displayCable && active, t('Display cable and input', 'Kabel paparan dan input'));
  return e;
}

export const partName = (b: BuildConfiguration, slot: SlotId) => (b.slots[slot] ? getPart(b.slots[slot]!.id).name : null);

/** Whether a connected graphics output is one that carries a picture. Used by the port labels. */
export const outputActive = (b: BuildConfiguration) => dependencies(b).find((e) => e.to === 'monitor')?.ok ?? false;
