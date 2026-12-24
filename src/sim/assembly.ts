import { findPart, getPart } from '@/data/hardware';
import { DIMMS, dimmSlotsOf, isLive, part } from './build';
import { DAB, pasteFrom } from './paste';
import { allTight, fullTurns, isTight, keepsEven, screwPlan } from './screws';
import { connectors, getAttachment, getConnector, hotPluggable } from './connectors';
import type {
  AssemblyStep, BiosSettings, BuildConfiguration, CableId, CableState, Channel, Dab, FanSlot, InstallState, L, SlotId,
} from './types';

export type FrontPins = '1-3' | '2-4' | '5-7' | '6-8';
export const FRONT_PINS: Partial<Record<CableId, FrontPins>> = {
  fpHddLed: '1-3', fpPowerLed: '2-4', fpReset: '5-7', fpPower: '6-8',
};

export type Action =
  | { type: 'install'; slot: SlotId; id: string; turns?: number; place?: 'bench' | 'case' }
  | { type: 'secure'; slot: SlotId }
  | { type: 'unsecure'; slot: SlotId }
  /** Turns one screw. The part is secured when every screw is tight. */
  | { type: 'tighten'; slot: SlotId; n: number }
  | { type: 'remove'; slot: SlotId }
  | { type: 'mount' }
  | { type: 'unmount' }
  | { type: 'connect'; cable: CableId; with?: 'pcie' | 'eps' | 'foreign'; pins?: FrontPins; reversed?: boolean; to?: 'gpu' | 'motherboard' }
  | { type: 'disconnect'; cable: CableId }
  | { type: 'replaceCable'; cable: CableId }
  | { type: 'socket'; open: boolean }
  | { type: 'paste'; amount: BuildConfiguration['paste'] }
  | { type: 'dab'; dab: Dab }
  | { type: 'film' }
  | { type: 'standoffs'; value: BuildConfiguration['standoffs'] }
  | { type: 'ioShield' }
  | { type: 'slotCovers' }
  | { type: 'm2Heatsink'; on: boolean }
  | { type: 'sidePanel'; on: boolean }
  | { type: 'psuSwitch'; on: boolean }
  | { type: 'psuFan'; blocked: boolean }
  | { type: 'fanDirection'; slot: FanSlot; value: 'intake' | 'exhaust' }
  | { type: 'fanSpeed'; slot: FanSlot; value: number }
  | { type: 'fanHub'; on: boolean }
  | { type: 'route'; cable: CableId; on: boolean; via?: Channel }
  | { type: 'cableTies'; on: boolean }
  | { type: 'anchor'; n: number; on: boolean }
  | { type: 'usb'; value: BuildConfiguration['usb'] }
  | { type: 'monitorInput'; value: 'DP' | 'HDMI' }
  | { type: 'displayCable'; value: 'DP' | 'HDMI' }
  | { type: 'installOs'; slot: BuildConfiguration['osOn'][number] }
  | { type: 'firmware' }
  | { type: 'bios'; patch: Partial<BiosSettings> }
  | { type: 'clearCmos' }
  | { type: 'cmosBattery'; on: boolean }
  | { type: 'originalCables' }
  | { type: 'clean' };

export interface ActionContext {
  powered: boolean;
  /** Guided work stops a mistake on the spot. Free build lets safe mistakes through. */
  strict: boolean;
}

export type ActionCode =
  | 'ok' | 'powered' | 'live' | 'occupied' | 'wrong-type' | 'dependency' | 'incompatible' | 'misaligned' | 'blocked-by'
  | 'needs-step' | 'warning' | 'nothing';

export interface ActionResult {
  ok: boolean;
  code: ActionCode;
  message: L;
  build: BuildConfiguration;
  state?: InstallState;
  /** Counts against the accuracy score. */
  mistake?: boolean;
  /** Counts against the safety score. */
  unsafe?: boolean;
}

/** Actions that touch the inside of the computer, so mains power must be off first. */
const internal = (a: Action): boolean => {
  switch (a.type) {
    case 'psuSwitch': case 'monitorInput': case 'displayCable': case 'bios': case 'installOs': case 'firmware': case 'fanSpeed': case 'usb':
      return false;
    case 'connect': case 'disconnect': case 'replaceCable':
      return !hotPluggable.includes(a.cable);
    case 'install': case 'remove': case 'secure': case 'unsecure':
      return !['monitor', 'keyboard', 'mouse'].includes(a.slot);
    default:
      return true;
  }
};

const t = (en: string, ms: string): L => ({ en, ms });

export function applyAction(build: BuildConfiguration, action: Action, ctx: ActionContext): ActionResult {
  const fail = (code: ActionCode, message: L, extra: Partial<ActionResult> = {}): ActionResult =>
    ({ ok: false, code, message, build, ...extra });

  if (internal(action)) {
    if (ctx.powered) {
      return fail('powered', t('The computer is running. Shut it down before you touch anything inside.', 'Komputer sedang berjalan. Matikan dahulu sebelum menyentuh apa-apa di dalam.'), { unsafe: true });
    }
    if (isLive(build)) {
      return fail('live', t('The power supply is still live. Switch it off at the back before you work inside.', 'Bekalan kuasa masih hidup. Matikan suis di belakang sebelum bekerja di dalam.'), { unsafe: true });
    }
  }

  const b: BuildConfiguration = structuredClone(build);
  const done = (message: L, extra: Partial<ActionResult> = {}): ActionResult => ({ ok: true, code: 'ok', message, build: b, ...extra });
  const warn = (message: L, extra: Partial<ActionResult> = {}): ActionResult => ({ ok: true, code: 'warning', message, build: b, mistake: true, ...extra });

  const dropCables = (slot: SlotId) => {
    let n = 0;
    for (const c of connectors) {
      if (c.needs.includes(slot) && b.cables[c.id] && b.cables[c.id] !== 'off') { b.cables[c.id] = 'off'; n++; }
    }
    b.routed = b.routed.filter((c) => b.cables[c] === 'on');
    return n;
  };

  switch (action.type) {
    case 'install': {
      const point = getAttachment(action.slot);
      const item = getPart(action.id);
      if (b.slots[action.slot]) return fail('occupied', t('This position is already filled. Remove the installed part first.', 'Kedudukan ini sudah diisi. Tanggalkan bahagian yang dipasang dahulu.'));
      const misfit = physicalFit(b, action.slot, action.id);
      if (misfit) return fail(misfit.code, misfit.message, { state: misfit.code === 'dependency' ? 'available' : 'incompatible', mistake: misfit.code !== 'dependency' });
      const turns = ((action.turns ?? 0) % 4 + 4) % 4;
      if (!point.validTurns.includes(turns)) {
        const msg = item.category === 'cpu'
          ? t('The gold triangle on the CPU does not match the mark on the socket. Rotate the CPU. Never press it in.', 'Segi tiga emas pada CPU tidak sepadan dengan tanda pada soket. Putar CPU. Jangan sekali-kali menekannya.')
          : item.category === 'ram'
            ? t('The notch does not line up with the key in the slot. Turn the module around.', 'Takuk tidak sejajar dengan kunci dalam slot. Pusingkan modul.')
            : t('The part is not lined up with its mounting point. Rotate it and try again.', 'Bahagian ini tidak sejajar dengan titik pemasangannya. Putar dan cuba lagi.');
        return fail('misaligned', msg, { state: 'misaligned', mistake: true });
      }
      if (action.slot === 'cpu' && !b.socketOpen) {
        return fail('needs-step', t('The socket is closed. Lift the retention lever first.', 'Soket tertutup. Angkat tuil penahan dahulu.'));
      }
      if (action.slot === 'cooler') {
        const cooler = findPart(action.id, 'cooler')!;
        if (!b.slots.cpu!.secured) return fail('needs-step', t('Close the CPU retention lever before you fit the cooler.', 'Tutup tuil penahan CPU sebelum memasang penyejuk.'));
        const noPaste = !cooler.preAppliedPaste && b.paste === 'none';
        if (ctx.strict && b.coolerFilm) return fail('needs-step', t('The contact plate still has its protective film. Peel it off first.', 'Plat sentuhan masih ada filem pelindung. Tanggalkan dahulu.'), { mistake: true });
        if (ctx.strict && noPaste) return fail('needs-step', t('This cooler has no pre-applied thermal paste. Apply some to the CPU first.', 'Penyejuk ini tiada pes haba siap sapu. Sapukan pada CPU dahulu.'), { mistake: true });
      }
      if (action.slot === 'pcie1' && !b.slotCoversOpen) {
        return fail('needs-step', t('The expansion slot covers are still in the way. Remove them first.', 'Penutup slot pengembangan masih menghalang. Tanggalkan dahulu.'));
      }
      const place = action.slot === 'motherboard' && action.place === 'case' ? 'case' : 'bench';
      if (action.slot === 'motherboard' && place === 'case') {
        const issue = mountIssue(b, ctx.strict, action.id);
        if (issue) return fail(issue.code, issue.message);
      }
      const needsPress = item.category === 'ram' || item.category === 'gpu';
      const free = item.category === 'peripheral' || item.category === 'case';
      b.slots[action.slot] = { id: action.id, seated: !needsPress, secured: free };
      if (action.slot === 'motherboard') {
        b.firmware = findPart(action.id, 'motherboard')!.shipsWithFirmware;
        b.boardInCase = place === 'case';
        b.cmosBattery = true;
      }
      if (action.slot === 'psu') b.psuFanBlocked = turns === 2;
      if (item.category === 'storage' && item.form === 'M.2' && !slotSpeaks(b, action.slot, item.protocol)) {
        return warn(t('The drive fits, but this slot does not speak its protocol, so it will not be detected.', 'Pemacu ini muat, tetapi slot ini tidak menyokong protokolnya, jadi ia tidak akan dikesan.'), { state: 'partial' });
      }
      if (action.slot === 'cooler') {
        const cooler = findPart(action.id, 'cooler')!;
        if (b.coolerFilm) return warn(t('The cooler is in place, but its protective film is still on the contact plate.', 'Penyejuk sudah dipasang, tetapi filem pelindung masih pada plat sentuhan.'), { state: 'partial' });
        if (!cooler.preAppliedPaste && b.paste === 'none') return warn(t('The cooler is in place without thermal paste. Heat will not transfer well.', 'Penyejuk dipasang tanpa pes haba. Haba tidak akan dipindahkan dengan baik.'), { state: 'partial' });
      }
      if (item.category === 'ram' && action.slot !== 'dimm2' && action.slot !== 'dimm4') {
        const used = DIMMS.filter((s) => b.slots[s]).length;
        if (used <= 2) return done(t('The module is in the slot. Most boards want slots A2 and B2 filled first. Now press it down.', 'Modul sudah dalam slot. Kebanyakan papan mahu slot A2 dan B2 diisi dahulu. Sekarang tekan ke bawah.'), { state: 'partial' });
      }
      return done(free
        ? t(`${item.name} is in place.`, `${item.name} sudah diletakkan.`)
        : t(`${item.name} is positioned. ${point.securing.en} to finish.`, `${item.name} sudah diletakkan. ${point.securing.ms} untuk selesai.`), { state: free ? 'installed' : 'partial' });
    }

    case 'secure': {
      const s = b.slots[action.slot];
      if (!s) return fail('nothing', t('There is nothing to secure here.', 'Tiada apa-apa untuk dikemaskan di sini.'));
      if (action.slot === 'motherboard' && !b.boardInCase) return fail('needs-step', t('Mount the board in the case before you fasten its screws.', 'Pasang papan dalam casis sebelum mengetatkan skru.'));
      if (s.secured && s.seated) return fail('nothing', t('It is already secured.', 'Ia sudah dikemaskan.'));
      s.seated = true; s.secured = true;
      { const p = screwPlan(b, action.slot); if (p) { b.turns[action.slot] = fullTurns(p); if (action.slot === 'cooler') b.unevenPressure = false; } }
      if (action.slot === 'cpu') b.socketOpen = false;
      return done(t(`${getPart(s.id).name} is secured.`, `${getPart(s.id).name} sudah dikemaskan.`), { state: 'secured' });
    }

    case 'tighten': {
      const s = b.slots[action.slot]; const p = screwPlan(b, action.slot);
      if (!s || !p || !p.at[action.n]) return fail('nothing', t('There is no screw here.', 'Tiada skru di sini.'));
      if (action.slot === 'motherboard' && !b.boardInCase) return fail('needs-step', t('Mount the board in the case before you fasten its screws.', 'Pasang papan dalam casis sebelum mengetatkan skru.'));
      if (s.secured) return fail('nothing', t('Every screw is already tight.', 'Semua skru sudah ketat.'));
      const turns = b.turns[action.slot] ?? [];
      if (isTight(p, turns, action.n)) return fail('nothing', t('That screw is tight. Going further strips the thread.', 'Skru itu sudah ketat. Jika diteruskan, bebenang akan rosak.'));
      const even = keepsEven(p, turns, action.n);
      const why = p.at.length === 2
        ? t('Turn the other screw now. Two turns on the same side tilt the cooler.', 'Pusing skru yang satu lagi. Dua pusingan pada sisi yang sama mencondongkan penyejuk.')
        : t('Go to the opposite corner. Tightening neighbours first lifts the other side off the CPU.', 'Pergi ke sudut bertentangan. Mengetatkan yang bersebelahan dahulu mengangkat sisi lain dari CPU.');
      if (!even && ctx.strict) return fail('misaligned', why, { mistake: true, state: 'partial' });
      const next = [...turns, action.n]; b.turns[action.slot] = next;
      if (!even) b.unevenPressure = true;
      const left = p.at.length * p.passes - next.length;
      if (allTight(p, next)) {
        s.seated = true; s.secured = true;
        if (action.slot === 'cooler' && b.unevenPressure) return warn(t('Every screw is tight, but the pressure is uneven. Loosen the cooler and tighten corner to corner.', 'Semua skru ketat, tetapi tekanan tidak sekata. Longgarkan penyejuk dan ketatkan dari sudut ke sudut.'), { state: 'secured' });
        return done(t(`The last screw is snug. ${getPart(s.id).name} is secured.`, `Skru terakhir sudah kemas. ${getPart(s.id).name} sudah dikemaskan.`), { state: 'secured' });
      }
      if (!even) return warn(why, { state: 'partial' });
      return done(p.passes > 1 && !isTight(p, next, action.n)
        ? t(`Half a turn. ${left} to go.`, `Separuh pusingan. ${left} lagi.`)
        : t(`Snug. ${left} ${left === 1 ? 'screw' : p.passes > 1 ? 'turns' : 'screws'} to go.`, `Kemas. ${left} ${p.passes > 1 ? 'pusingan' : 'skru'} lagi.`), { state: 'partial' });
    }

    case 'unsecure': {
      const s = b.slots[action.slot];
      if (!s) return fail('nothing', t('There is nothing here.', 'Tiada apa-apa di sini.'));
      if (action.slot === 'cpu' && b.slots.cooler) return fail('blocked-by', t('The cooler covers the socket. Remove it first.', 'Penyejuk menutupi soket. Tanggalkan dahulu.'));
      s.secured = false; delete b.turns[action.slot];
      if (action.slot === 'cooler') b.unevenPressure = false;
      if (action.slot === 'cpu') b.socketOpen = true;
      return done(t(`${getPart(s.id).name} is released.`, `${getPart(s.id).name} sudah dilepaskan.`), { state: 'partial' });
    }

    case 'remove': {
      const s = b.slots[action.slot];
      if (!s) return fail('nothing', t('There is nothing to remove.', 'Tiada apa-apa untuk ditanggalkan.'));
      const blocker = removalBlocker(b, action.slot);
      if (blocker) return fail('blocked-by', blocker);
      const dropped = dropCables(action.slot);
      delete b.slots[action.slot]; delete b.turns[action.slot];
      if (action.slot === 'cooler') { b.paste = 'none'; b.pasteDab = null; b.unevenPressure = false; }
      if (action.slot === 'cpu') { b.socketOpen = true; b.paste = 'none'; b.pasteDab = null; }
      if (action.slot === 'motherboard') { b.boardInCase = false; b.socketOpen = false; b.firmware = 0; }
      if (action.slot === 'psu') { b.hidden = b.hidden.filter((h) => h !== 'psu-dead'); b.foreignCables = false; b.psuSwitch = false; }
      if (DIMMS.includes(action.slot)) b.hidden = b.hidden.filter((h) => h !== 'ram-defective');
      if (action.slot === 'case') { b.standoffs = 'none'; b.ioShield = false; b.slotCoversOpen = false; b.sidePanel = false; }
      b.osOn = b.osOn.filter((x) => x !== action.slot);
      const name = getPart(s.id).name;
      return done(dropped
        ? t(`${name} removed. ${dropped === 1 ? 'One cable was' : `${dropped} cables were`} unplugged with it.`, `${name} ditanggalkan. ${dropped} kabel dicabut bersamanya.`)
        : t(`${name} removed.`, `${name} ditanggalkan.`), { state: 'available' });
    }

    case 'mount': {
      if (!b.slots.motherboard) return fail('dependency', t('Place a motherboard on the bench first.', 'Letakkan papan induk di atas meja dahulu.'));
      if (b.boardInCase) return fail('nothing', t('The board is already in the case.', 'Papan sudah berada dalam casis.'));
      const issue = mountIssue(b, ctx.strict, b.slots.motherboard.id);
      if (issue) return fail(issue.code, issue.message);
      b.boardInCase = true;
      b.slots.motherboard.secured = false; delete b.turns.motherboard;
      return done(t('The board sits on its standoffs with the rear ports aligned. Fasten the screws.', 'Papan terletak di atas standoff dengan port belakang sejajar. Pasang skru.'), { state: 'partial' });
    }

    case 'unmount': {
      if (!b.boardInCase) return fail('nothing', t('The board is not in the case.', 'Papan tidak berada dalam casis.'));
      if (b.slots.pcie1) return fail('blocked-by', t('Remove the graphics card before you lift out the board.', 'Tanggalkan kad grafik sebelum mengangkat papan.'));
      for (const c of connectors) if (c.needs.includes('motherboard') && c.inCase) b.cables[c.id] = 'off';
      b.boardInCase = false;
      b.slots.motherboard!.secured = false; delete b.turns.motherboard;
      return done(t('The board is back on the bench. Its case cables were unplugged.', 'Papan kembali di atas meja. Kabel casis telah dicabut.'), { state: 'installed' });
    }

    case 'connect': {
      const c = getConnector(action.cable);
      const missing = c.needs.find((s) => !b.slots[s]);
      if (missing) return fail('dependency', t(`Install the ${getAttachment(missing).accepts === 'psu' ? 'power supply' : 'part'} for "${getAttachment(missing).label.en}" first.`, `Pasang bahagian untuk "${getAttachment(missing).label.ms}" dahulu.`));
      if (c.inCase && c.needs.includes('motherboard') && !b.boardInCase) return fail('dependency', t('Mount the motherboard in the case first.', 'Pasang papan induk dalam casis dahulu.'));
      const problem = cableProblem(b, action.cable);
      if (problem) return fail('incompatible', problem, { state: 'incompatible' });
      if (action.with === 'pcie' && (action.cable === 'eps1' || action.cable === 'eps2')) {
        return fail('incompatible', t('That is a PCIe graphics cable. It has 8 pins too, but its keying and pin order differ. Forcing it can destroy the board. Look for the plug marked CPU or EPS.', 'Itu kabel grafik PCIe. Ia juga mempunyai 8 pin, tetapi bentuk kunci dan susunan pin berbeza. Memaksanya boleh merosakkan papan. Cari palam bertanda CPU atau EPS.'), { mistake: true, unsafe: true, state: 'incompatible' });
      }
      if (action.with === 'eps' && action.cable === 'gpuPower') {
        return fail('incompatible', t('That is a CPU EPS cable. Graphics cards need the plug marked PCIe or 12V-2x6.', 'Itu kabel EPS CPU. Kad grafik memerlukan palam bertanda PCIe atau 12V-2x6.'), { mistake: true, unsafe: true, state: 'incompatible' });
      }
      if (action.with === 'foreign') {
        if (ctx.strict) return fail('incompatible', t('This cable came with another power supply. Modular pinouts are not standard, so it can send the wrong voltage. Use only the cables supplied with your unit.', 'Kabel ini datang dengan bekalan kuasa lain. Susunan pin modular tidak standard, jadi ia boleh menghantar voltan salah. Gunakan hanya kabel yang dibekalkan.'), { mistake: true, unsafe: true });
        b.foreignCables = true;
      }
      let state: CableState = 'on';
      const correctPins = FRONT_PINS[action.cable];
      if (correctPins && action.pins && action.pins !== correctPins) state = 'wrong';
      if (action.reversed && (action.cable === 'fpPowerLed' || action.cable === 'fpHddLed')) state = 'wrong';
      if (action.cable === 'display') {
        const to = action.to ?? (b.slots.pcie1 ? 'gpu' : 'motherboard');
        if (to === 'gpu' && !b.slots.pcie1) return fail('dependency', t('There is no graphics card to connect to.', 'Tiada kad grafik untuk disambungkan.'));
        b.displayTo = to;
      }
      b.cables[action.cable] = state;
      if (state === 'wrong') {
        const msg = t('The lead is on the header, but not on the right pins. Check the diagram.', 'Wayar berada pada pengepala, tetapi bukan pada pin yang betul. Semak rajah.');
        return ctx.strict ? fail('misaligned', msg, { mistake: true }) : warn(msg, { state: 'connected' });
      }
      return done(t(`${c.name.en} connected and locked.`, `${c.name.ms} disambung dan dikunci.`), { state: 'connected' });
    }

    case 'disconnect': {
      if (!b.cables[action.cable] || b.cables[action.cable] === 'off') return fail('nothing', t('That cable is not connected.', 'Kabel itu tidak disambung.'));
      b.cables[action.cable] = 'off';
      b.routed = b.routed.filter((x) => x !== action.cable);
      return done(t(`${getConnector(action.cable).name.en} unplugged.`, `${getConnector(action.cable).name.ms} dicabut.`), { state: 'disconnected' });
    }

    case 'replaceCable': {
      if (!b.cables[action.cable]) return fail('nothing', t('That cable is not in use.', 'Kabel itu tidak digunakan.'));
      b.cables[action.cable] = 'on';
      if (action.cable === 'sataData1' || action.cable === 'sataData2') b.hidden = b.hidden.filter((h) => h !== 'storage-intermittent');
      return done(t(`${getConnector(action.cable).name.en} replaced with a new one.`, `${getConnector(action.cable).name.ms} digantikan dengan yang baharu.`), { state: 'connected' });
    }

    case 'socket': {
      if (!b.slots.motherboard) return fail('dependency', t('Place a motherboard first.', 'Letakkan papan induk dahulu.'));
      if (b.slots.cooler) return fail('blocked-by', t('The cooler covers the socket. Remove it first.', 'Penyejuk menutupi soket. Tanggalkan dahulu.'));
      if (b.slots.cpu && !action.open) { b.slots.cpu.secured = true; }
      if (b.slots.cpu && action.open) { b.slots.cpu.secured = false; }
      b.socketOpen = action.open;
      return done(action.open
        ? t('The retention lever is up and the socket is open.', 'Tuil penahan diangkat dan soket terbuka.')
        : t('The retention lever is closed.', 'Tuil penahan ditutup.'));
    }

    case 'paste': case 'dab': {
      if (!b.slots.cpu) return fail('dependency', t('Install the CPU first.', 'Pasang CPU dahulu.'));
      if (b.slots.cooler) return fail('blocked-by', t('Remove the cooler to reach the CPU.', 'Tanggalkan penyejuk untuk mencapai CPU.'));
      const amount = action.type === 'dab' ? pasteFrom(action.dab) : action.amount;
      b.paste = amount; b.pasteDab = action.type === 'dab' ? action.dab : amount === 'none' ? null : DAB[amount];
      if (amount === 'none') return done(t('The heat spreader is clean.', 'Penyebar haba sudah bersih.'));
      if (amount !== 'good') return warn(amount === 'little'
        ? t('That is too little. Dry patches will trap heat.', 'Itu terlalu sedikit. Tompok kering akan memerangkap haba.')
        : amount === 'uneven'
          ? t('The dab is off centre, so one side of the CPU stays dry. Clean it off and try again.', 'Titik pes tidak di tengah, jadi satu sisi CPU kekal kering. Bersihkan dan cuba lagi.')
          : t('That is too much. It will squeeze out over the edges.', 'Itu terlalu banyak. Ia akan terkeluar di tepi.'));
      return done(t('A pea-sized amount is right. The cooler will spread it.', 'Saiz sebiji kacang pis adalah tepat. Penyejuk akan meratakannya.'));
    }

    case 'film':
      if (b.slots.cooler) return fail('blocked-by', t('Take the cooler off to reach the contact plate.', 'Tanggalkan penyejuk untuk mencapai plat sentuhan.'));
      b.coolerFilm = false;
      return done(t('Protective film removed from the contact plate.', 'Filem pelindung ditanggalkan dari plat sentuhan.'));

    case 'standoffs':
      if (!b.slots.case) return fail('dependency', t('Place a case first.', 'Letakkan casis dahulu.'));
      if (b.boardInCase) return fail('blocked-by', t('Take the board out to reach the standoffs.', 'Keluarkan papan untuk mencapai standoff.'));
      if (action.value !== 'correct' && ctx.strict) return fail('misaligned', t('Standoffs must sit under the board holes, and nowhere else.', 'Standoff mesti berada di bawah lubang papan sahaja.'), { mistake: true, unsafe: true });
      b.standoffs = action.value;
      return action.value === 'correct'
        ? done(t('Standoffs match every mounting hole on the board.', 'Standoff sepadan dengan setiap lubang pemasangan papan.'))
        : warn(t('The standoff layout does not match the board.', 'Susunan standoff tidak sepadan dengan papan.'), { unsafe: true });

    case 'ioShield':
      if (!b.slots.case) return fail('dependency', t('Place a case first.', 'Letakkan casis dahulu.'));
      b.ioShield = true;
      return done(t('The I/O shield is clipped into the rear opening.', 'Pelindung I/O sudah dipasang pada bukaan belakang.'));

    case 'slotCovers':
      if (!b.slots.case) return fail('dependency', t('Place a case first.', 'Letakkan casis dahulu.'));
      b.slotCoversOpen = true;
      return done(t('Two expansion slot covers removed.', 'Dua penutup slot pengembangan ditanggalkan.'));

    case 'm2Heatsink': b.m2Heatsink = action.on; return done(action.on ? t('M.2 heatsink fitted.', 'Sink haba M.2 dipasang.') : t('M.2 heatsink removed.', 'Sink haba M.2 ditanggalkan.'));

    case 'sidePanel':
      if (!b.slots.case) return fail('dependency', t('Place a case first.', 'Letakkan casis dahulu.'));
      b.sidePanel = action.on;
      return done(action.on ? t('Side panel closed.', 'Panel sisi ditutup.') : t('Side panel removed.', 'Panel sisi ditanggalkan.'));

    case 'psuSwitch':
      if (!b.slots.psu) return fail('dependency', t('Install a power supply first.', 'Pasang bekalan kuasa dahulu.'));
      b.psuSwitch = action.on;
      return done(action.on ? t('Power supply switched on.', 'Bekalan kuasa dihidupkan.') : t('Power supply switched off. The board is isolated.', 'Bekalan kuasa dimatikan. Papan sudah diasingkan.'));

    case 'psuFan': b.psuFanBlocked = action.blocked; return done(t('Power supply turned around.', 'Bekalan kuasa dipusingkan.'));
    case 'fanDirection':
      b.fanDirection[action.slot] = action.value;
      return done(action.value === 'intake' ? t('The fan now pulls air in.', 'Kipas kini menarik udara masuk.') : t('The fan now pushes air out.', 'Kipas kini menolak udara keluar.'));

    case 'route':
      if (b.cables[action.cable] !== 'on') return fail('dependency', t('Connect the cable before you route it.', 'Sambungkan kabel sebelum menyusunnya.'));
      b.routed = b.routed.filter((x) => x !== action.cable);
      delete b.channels[action.cable];
      if (action.on) { b.routed.push(action.cable); if (action.via && action.via !== naturalChannel(action.cable)) b.channels[action.cable] = action.via; }
      if (action.on && b.channels[action.cable]) return done(t('Routed behind the tray, but this opening is far from its connector. The cable takes a longer way.', 'Disusun di belakang dulang, tetapi bukaan ini jauh dari penyambungnya. Kabel mengambil laluan lebih panjang.'));
      return done(action.on ? t('Cable routed behind the tray.', 'Kabel disusun di belakang dulang.') : t('Cable moved to the front.', 'Kabel dialihkan ke hadapan.'));

    case 'fanSpeed': b.fanSpeed[action.slot] = Math.max(0, Math.min(1, action.value)); return done(t(`Fan set to ${Math.round(b.fanSpeed[action.slot] * 100)}%.`, `Kipas ditetapkan kepada ${Math.round(b.fanSpeed[action.slot] * 100)}%.`));
    case 'fanHub':
      if (!b.slots.case) return fail('dependency', t('Place a case first.', 'Letakkan casis dahulu.'));
      b.fanHub = action.on; b.cables.hubPower = 'off'; b.routed = b.routed.filter((c) => c !== 'hubPower');
      return done(action.on
        ? t('Fan hub fitted behind the tray. It needs its own SATA power plug.', 'Hab kipas dipasang di belakang dulang. Ia memerlukan palam kuasa SATA sendiri.')
        : t('Fan hub removed. Each fan uses its own header again.', 'Hab kipas ditanggalkan. Setiap kipas menggunakan pengepala sendiri semula.'));
    case 'usb': b.usb = action.value; return done(action.value === 'none' ? t('USB stick unplugged.', 'Pemacu USB dicabut.') : t('USB stick plugged into a rear port.', 'Pemacu USB dipalam ke port belakang.'));
    case 'anchor':
      if (!b.slots.case) return fail('dependency', t('Place a case first.', 'Letakkan casis dahulu.'));
      b.anchors = b.anchors.filter((n) => n !== action.n); if (action.on) b.anchors.push(action.n);
      b.cableTies = b.anchors.length === ANCHORS;
      return done(action.on ? t('Tie fastened. Leave a little slack.', 'Pengikat dipasang. Tinggalkan sedikit kelonggaran.') : t('Tie removed.', 'Pengikat ditanggalkan.'));
    case 'cableTies': b.cableTies = action.on; b.anchors = action.on ? [0, 1, 2, 3] : []; return done(action.on ? t('Cables tied down.', 'Kabel diikat.') : t('Cable ties removed.', 'Pengikat kabel ditanggalkan.'));
    case 'monitorInput': b.monitorInput = action.value; return done(t(`Monitor input set to ${action.value}.`, `Input monitor ditetapkan kepada ${action.value}.`));
    case 'displayCable': b.displayCable = action.value; return done(t(`Now using a ${action.value} cable.`, `Kini menggunakan kabel ${action.value}.`));
    case 'installOs':
      if (!b.slots[action.slot]) return fail('dependency', t('Install a drive first.', 'Pasang pemacu dahulu.'));
      if (!b.osOn.includes(action.slot)) b.osOn.push(action.slot);
      return done(t('Operating system installed on the drive.', 'Sistem pengendalian dipasang pada pemacu.'));

    case 'firmware': {
      const mb = part(b, 'motherboard', 'motherboard');
      if (!mb) return fail('dependency', t('Install a motherboard first.', 'Pasang papan induk dahulu.'));
      if (ctx.powered) return fail('powered', t('Shut the computer down before you use USB flashback.', 'Matikan komputer sebelum menggunakan USB flashback.'));
      if (!isLive(b) || b.cables.atx24 !== 'on') return fail('dependency', t('USB flashback needs standby power: connect the 24-pin cable and AC power, and switch the power supply on.', 'USB flashback memerlukan kuasa siap sedia: sambungkan kabel 24-pin dan kuasa AC, dan hidupkan bekalan kuasa.'));
      b.firmware = mb.latestFirmware;
      return done(t(`Firmware updated to version ${mb.latestFirmware}.`, `Perisian tegar dikemas kini kepada versi ${mb.latestFirmware}.`));
    }

    case 'bios': b.bios = { ...b.bios, ...action.patch }; return done(t('Settings saved.', 'Tetapan disimpan.'));
    case 'clearCmos':
      b.bios = { ...b.bios, memoryProfile: 'auto', fanCurve: 'balanced', sataEnabled: true, clockOffsetMin: 0 };
      return done(t('CMOS cleared. Firmware settings are back to their defaults.', 'CMOS dikosongkan. Tetapan perisian tegar kembali kepada lalai.'));
    case 'cmosBattery': b.cmosBattery = action.on; return done(action.on ? t('CMOS battery fitted.', 'Bateri CMOS dipasang.') : t('CMOS battery removed.', 'Bateri CMOS ditanggalkan.'));
    case 'originalCables': b.foreignCables = false; return done(t('All modular cables now belong to this power supply.', 'Semua kabel modular kini milik bekalan kuasa ini.'));
    case 'clean': b.hidden = b.hidden.filter((h) => h !== 'dust'); return done(t('Dust cleared from filters and heatsinks.', 'Habuk dibersihkan dari penapis dan sink haba.'));
  }
}

const slotSpeaks = (b: BuildConfiguration, slot: SlotId, protocol: 'nvme' | 'sata') => {
  const mb = part(b, 'motherboard', 'motherboard');
  return !!mb?.m2[slot === 'm2_1' ? 0 : 1]?.protocols.includes(protocol);
};

/** Why a part cannot go into a slot at all, or null when it physically fits. */
export function physicalFit(b: BuildConfiguration, slot: SlotId, id: string): { code: ActionCode; message: L } | null {
  const point = getAttachment(slot);
  const item = getPart(id);
  const bad = (en: string, ms: string) => ({ code: 'incompatible' as const, message: t(en, ms) });
  if (item.category !== point.accepts) return { code: 'wrong-type', message: t(`This part does not belong in "${point.label.en}".`, `Bahagian ini bukan untuk "${point.label.ms}".`) };
  const missing = point.requires.find((s) => !b.slots[s]);
  if (missing) return { code: 'dependency', message: t(`Fill "${getAttachment(missing).label.en}" first.`, `Isi "${getAttachment(missing).label.ms}" dahulu.`) };
  const mb = part(b, 'motherboard', 'motherboard');
  const box = part(b, 'case', 'case');
  switch (item.category) {
    case 'peripheral': return item.kind === slot ? null : { code: 'wrong-type', message: t('That goes somewhere else on the desk.', 'Itu diletakkan di tempat lain di atas meja.') };
    case 'motherboard': return box && !box.boards.includes(item.form) ? bad(`The case has no mounting points for ${item.form}.`, `Casis tiada titik pemasangan untuk ${item.form}.`) : null;
    case 'cpu': return mb!.socket !== item.socket ? bad(`This CPU needs ${item.socket}. The board has ${mb!.socket}, so the contacts do not match.`, `CPU ini memerlukan ${item.socket}. Papan mempunyai ${mb!.socket}, jadi sentuhan tidak sepadan.`) : null;
    case 'ram':
      if (!dimmSlotsOf(b).includes(slot)) return bad('This board does not have that memory slot.', 'Papan ini tiada slot memori itu.');
      return mb!.memory !== item.gen ? bad(`${item.gen} modules have their notch in a different place. This board takes ${mb!.memory}.`, `Modul ${item.gen} mempunyai takuk di tempat berbeza. Papan ini menerima ${mb!.memory}.`) : null;
    case 'cooler': {
      const cpu = part(b, 'cpu', 'cpu')!;
      if (!item.sockets.includes(cpu.socket)) return bad(`This cooler has no bracket for ${cpu.socket}.`, `Penyejuk ini tiada pendakap untuk ${cpu.socket}.`);
      if (box && item.type !== 'aio' && item.heightMm > box.maxCoolerMm) return bad(`The cooler is ${item.heightMm} mm tall. This case allows ${box.maxCoolerMm} mm.`, `Penyejuk ini ${item.heightMm} mm tinggi. Casis ini membenarkan ${box.maxCoolerMm} mm.`);
      if (box && item.radiatorMm && !box.radiators.includes(item.radiatorMm)) return bad(`The case has no mount for a ${item.radiatorMm} mm radiator.`, `Casis tiada tempat untuk radiator ${item.radiatorMm} mm.`);
      if (item.radiatorMm && b.slots.fanTop) return bad('The top fan is in the way of the radiator. Remove it first.', 'Kipas atas menghalang radiator. Tanggalkan dahulu.');
      return null;
    }
    case 'gpu':
      if (!b.boardInCase) return { code: 'dependency', message: t('Mount the motherboard in the case first.', 'Pasang papan induk dalam casis dahulu.') };
      return item.size.l > box!.maxGpuMm ? bad(`The card is ${item.size.l} mm long. This case allows ${box!.maxGpuMm} mm.`, `Kad ini ${item.size.l} mm panjang. Casis ini membenarkan ${box!.maxGpuMm} mm.`) : null;
    case 'storage': {
      const isM2 = slot === 'm2_1' || slot === 'm2_2';
      if (isM2 !== (item.form === 'M.2')) return bad('This drive uses a different form factor.', 'Pemacu ini menggunakan faktor bentuk berbeza.');
      if (isM2) return mb!.m2[slot === 'm2_1' ? 0 : 1] ? null : bad('This board has only one M.2 slot.', 'Papan ini hanya mempunyai satu slot M.2.');
      if ((slot === 'bay1') !== (item.form === '2.5')) return bad(slot === 'bay1' ? 'This mount takes 2.5-inch drives.' : 'This bay takes 3.5-inch drives.', slot === 'bay1' ? 'Tempat ini menerima pemacu 2.5 inci.' : 'Ruang ini menerima pemacu 3.5 inci.');
      if (slot === 'bay2' && !box!.bays35) return bad('This case has no 3.5-inch bay.', 'Casis ini tiada ruang 3.5 inci.');
      return null;
    }
    case 'psu':
      return !box!.psu.includes(item.form) || item.size.l > box!.maxPsuMm ? bad(`This case takes ${box!.psu.join(' or ')} units up to ${box!.maxPsuMm} mm.`, `Casis ini menerima unit ${box!.psu.join(' atau ')} sehingga ${box!.maxPsuMm} mm.`) : null;
    case 'fan':
      if (slot === 'fanTop' && part(b, 'cooler', 'cooler')?.type === 'aio') return bad('The radiator already fills the top mount.', 'Radiator sudah mengisi tempat atas.');
      return null;
    default: return null;
  }
}

function mountIssue(b: BuildConfiguration, strict: boolean, boardId: string): { code: ActionCode; message: L } | null {
  const box = part(b, 'case', 'case');
  const mb = findPart(boardId, 'motherboard')!;
  if (!box) return { code: 'dependency', message: t('Place a case on the bench first.', 'Letakkan casis di atas meja dahulu.') };
  if (!box.boards.includes(mb.form)) return { code: 'incompatible', message: t(`The case has no mounting points for ${mb.form}.`, `Casis tiada titik pemasangan untuk ${mb.form}.`) };
  if (b.standoffs === 'none' || (strict && b.standoffs !== 'correct')) return { code: 'needs-step', message: t('Install the standoffs first. They keep the board from touching the metal tray.', 'Pasang standoff dahulu. Ia menghalang papan daripada menyentuh dulang logam.') };
  if (strict && !b.ioShield) return { code: 'needs-step', message: t('Clip the I/O shield into the rear opening first.', 'Pasang pelindung I/O pada bukaan belakang dahulu.') };
  return null;
}

function removalBlocker(b: BuildConfiguration, slot: SlotId): L | null {
  if (slot === 'cpu' && b.slots.cooler) return t('The cooler covers the CPU. Remove it first.', 'Penyejuk menutupi CPU. Tanggalkan dahulu.');
  if (slot === 'motherboard') {
    const on = (['pcie1', 'cooler', 'cpu', ...DIMMS, 'm2_1', 'm2_2'] as SlotId[]).find((s) => b.slots[s]);
    if (on) return t(`Remove the part in "${getAttachment(on).label.en}" first.`, `Tanggalkan bahagian di "${getAttachment(on).label.ms}" dahulu.`);
  }
  if (slot === 'case') {
    const inside = (['psu', 'bay1', 'bay2', 'fanFront1', 'fanFront2', 'fanRear', 'fanTop'] as SlotId[]).find((s) => b.slots[s]);
    if (b.boardInCase) return t('Take the motherboard out of the case first.', 'Keluarkan papan induk dari casis dahulu.');
    if (inside) return t(`Remove the part in "${getAttachment(inside).label.en}" first.`, `Tanggalkan bahagian di "${getAttachment(inside).label.ms}" dahulu.`);
  }
  return null;
}

/** Why a cable cannot be used in this build, or null when it can. */
export function cableProblem(b: BuildConfiguration, cable: CableId): L | null {
  const mb = part(b, 'motherboard', 'motherboard');
  const psu = part(b, 'psu', 'psu');
  const gpu = part(b, 'pcie1', 'gpu');
  switch (cable) {
    case 'eps2':
      if (mb && mb.eps < 2) return t('This board has one CPU power connector.', 'Papan ini mempunyai satu penyambung kuasa CPU.');
      if (psu && psu.eps < 2) return t('This power supply has one EPS cable.', 'Bekalan kuasa ini mempunyai satu kabel EPS.');
      return null;
    case 'gpuPower':
      if (gpu?.power.type === 'none') return t('This card runs from the PCIe slot and has no power connector.', 'Kad ini menggunakan kuasa slot PCIe dan tiada penyambung kuasa.');
      if (gpu && psu && (gpu.power.type === '8-pin' ? psu.pcie8 : psu.pcie12v) < gpu.power.count) return t(`The card needs ${gpu.power.count} × ${gpu.power.type} and the power supply does not provide it.`, `Kad ini memerlukan ${gpu.power.count} × ${gpu.power.type} dan bekalan kuasa tidak menyediakannya.`);
      return null;
    case 'hubPower': return b.fanHub ? null : t('There is no fan hub in this build.', 'Tiada hab kipas dalam binaan ini.');
    case 'pump': return part(b, 'cooler', 'cooler')?.type === 'aio' ? null : t('This cooler has no pump.', 'Penyejuk ini tiada pam.');
    case 'usbC': return mb && !mb.usbC ? t('This board has no USB-C header.', 'Papan ini tiada pengepala USB-C.') : null;
    default: return null;
  }
}

/** Cables that make sense for the parts in the build. */
export const availableCables = (b: BuildConfiguration): CableId[] =>
  connectors
    .filter((c) => c.needs.every((s) => b.slots[s]) && !cableProblem(b, c.id) && (!c.inCase || !c.needs.includes('motherboard') || b.boardInCase))
    .map((c) => c.id);

/** Slots where a part can go right now, and slots of the right kind where it cannot. */
export function candidateSlots(b: BuildConfiguration, id: string): { valid: SlotId[]; invalid: SlotId[] } {
  const cat = getPart(id).category;
  const valid: SlotId[] = [];
  const invalid: SlotId[] = [];
  for (const slot of allSlots) {
    if (getAttachment(slot).accepts !== cat || b.slots[slot]) continue;
    const fit = physicalFit(b, slot, id);
    if (!fit) valid.push(slot);
    else if (fit.code === 'incompatible') invalid.push(slot);
  }
  return { valid, invalid };
}

export const allSlots: SlotId[] = [
  'case', 'motherboard', 'cpu', 'cooler', 'dimm1', 'dimm2', 'dimm3', 'dimm4', 'pcie1', 'm2_1', 'm2_2', 'bay1', 'bay2', 'psu',
  'fanFront1', 'fanFront2', 'fanRear', 'fanTop', 'monitor', 'keyboard', 'mouse',
];

/** Which guided stages depend on which. Several orders are valid. */
export const assemblyGraph: AssemblyStep[] = [
  { id: 'prep', requires: [] },
  { id: 'cpu', requires: ['prep'] },
  { id: 'paste', requires: ['cpu'] },
  { id: 'cooler', requires: ['paste'] },
  { id: 'ram', requires: ['prep'] },
  { id: 'm2', requires: ['prep'] },
  { id: 'case', requires: ['prep'] },
  { id: 'board', requires: ['case'] },
  { id: 'psu', requires: ['case'] },
  { id: 'power', requires: ['board', 'psu'] },
  { id: 'gpu', requires: ['board', 'psu'] },
  { id: 'sata', requires: ['board', 'psu'] },
  { id: 'fans', requires: ['board'] },
  { id: 'front', requires: ['board'] },
  { id: 'cables', requires: ['power', 'gpu'] },
  { id: 'external', requires: ['psu', 'gpu'] },
  { id: 'inspect', requires: ['cooler', 'ram', 'm2', 'power', 'gpu', 'front', 'external'] },
];

/** Tie points behind the tray. */
export const ANCHORS = 4;
const TOP: CableId[] = ['eps1', 'eps2', 'fanTop', 'fanRear'];
const LOW: CableId[] = ['sataPower1', 'sataPower2', 'sataData1', 'sataData2', 'fpPower', 'fpReset', 'fpPowerLed', 'fpHddLed', 'hdAudio', 'hubPower'];
/** The tray opening closest to where a cable plugs in. */
export const naturalChannel = (c: CableId): Channel => (TOP.includes(c) ? 'top' : LOW.includes(c) ? 'low' : 'side');
export const channelOf = (b: BuildConfiguration, c: CableId): Channel => b.channels[c] ?? naturalChannel(c);

export interface CableReport { score: number; fanHazard: CableId[]; loose: CableId[]; detours: CableId[]; missing: CableId[]; ties: number }
/** Cable management quality from 0 to 100, with everything that costs points. */
export function cableScore(b: BuildConfiguration): CableReport {
  const inside = connectors.filter((c) => c.inCase && b.cables[c.id] === 'on').map((c) => c.id);
  const missing = b.boardInCase ? (['atx24', 'eps1', 'fpPower', ...(b.slots.pcie1 && part(b, 'pcie1', 'gpu')?.power.type !== 'none' ? ['gpuPower'] : [])] as CableId[]).filter((c) => b.cables[c] !== 'on') : [];
  const ties = b.anchors.length;
  if (!inside.length) return { score: 0, fanHazard: [], loose: [], detours: [], missing, ties };
  const loose = inside.filter((c) => !b.routed.includes(c));
  const fanHazard = loose.filter((c) => ['eps1', 'gpuPower', 'hdAudio', 'usb3'].includes(c));
  const detours = inside.filter((c) => b.routed.includes(c) && b.channels[c] && b.channels[c] !== naturalChannel(c));
  const routed = (inside.length - loose.length) / inside.length;
  return { score: Math.max(0, Math.round(routed * 80 + (ties / ANCHORS) * 20 - fanHazard.length * 5 - detours.length * 3 - missing.length * 10)), fanHazard, loose, detours, missing, ties };
}
