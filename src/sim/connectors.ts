import type { AttachmentPoint, CableId, Connector, L, SlotId } from './types';

const l = (en: string, ms: string): L => ({ en, ms });
const psu = l('Power supply', 'Bekalan kuasa');
const board = (en: string, ms: string) => l(`Motherboard, ${en}`, `Papan induk, ${ms}`);

const c = (
  id: CableId, name: L, from: L, to: L, purpose: L, kind: Connector['kind'], needs: SlotId[], inCase = true,
): Connector => ({ id, name, from, to, purpose, kind, needs, inCase });

export const connectors: Connector[] = [
  c('atx24', l('24-pin ATX cable', 'Kabel ATX 24-pin'), psu, board('right edge', 'tepi kanan'),
    l('Main power for the motherboard, including the standby voltage that lets it react to the power button.', 'Kuasa utama untuk papan induk, termasuk voltan siap sedia yang membolehkannya bertindak balas kepada butang kuasa.'), 'power', ['psu', 'motherboard']),
  c('eps1', l('CPU EPS cable (8-pin)', 'Kabel EPS CPU (8-pin)'), psu, board('top left corner', 'sudut kiri atas'),
    l('Dedicated 12 V power for the CPU voltage regulators.', 'Kuasa 12 V khusus untuk pengatur voltan CPU.'), 'power', ['psu', 'motherboard']),
  c('eps2', l('Second CPU EPS cable', 'Kabel EPS CPU kedua'), psu, board('top left corner', 'sudut kiri atas'),
    l('Extra CPU power for high-end boards. Optional for most builds.', 'Kuasa CPU tambahan untuk papan mewah. Pilihan untuk kebanyakan binaan.'), 'power', ['psu', 'motherboard']),
  c('gpuPower', l('Graphics power cable', 'Kabel kuasa grafik'), psu, l('Graphics card', 'Kad grafik'),
    l('Power beyond the 75 W that the PCIe slot can supply.', 'Kuasa melebihi 75 W yang boleh dibekalkan oleh slot PCIe.'), 'power', ['psu', 'pcie1']),
  c('sataPower1', l('SATA power, 2.5-inch drive', 'Kuasa SATA, pemacu 2.5 inci'), psu, l('2.5-inch drive', 'Pemacu 2.5 inci'), l('Runs the drive electronics.', 'Menghidupkan elektronik pemacu.'), 'power', ['psu', 'bay1']),
  c('sataPower2', l('SATA power, 3.5-inch drive', 'Kuasa SATA, pemacu 3.5 inci'), psu, l('3.5-inch drive', 'Pemacu 3.5 inci'), l('Runs the drive motor and electronics.', 'Menghidupkan motor dan elektronik pemacu.'), 'power', ['psu', 'bay2']),
  c('sataData1', l('SATA data, 2.5-inch drive', 'Data SATA, pemacu 2.5 inci'), board('SATA ports', 'port SATA'), l('2.5-inch drive', 'Pemacu 2.5 inci'), l('Carries data between the drive and the chipset.', 'Membawa data antara pemacu dan set cip.'), 'data', ['motherboard', 'bay1']),
  c('sataData2', l('SATA data, 3.5-inch drive', 'Data SATA, pemacu 3.5 inci'), board('SATA ports', 'port SATA'), l('3.5-inch drive', 'Pemacu 3.5 inci'), l('Carries data between the drive and the chipset.', 'Membawa data antara pemacu dan set cip.'), 'data', ['motherboard', 'bay2']),
  c('cpuFan', l('CPU fan cable', 'Kabel kipas CPU'), l('CPU cooler', 'Penyejuk CPU'), board('CPU_FAN header', 'pengepala CPU_FAN'), l('Powers the cooler fan and reports its speed.', 'Menghidupkan kipas penyejuk dan melaporkan kelajuannya.'), 'signal', ['cooler', 'motherboard'], false),
  c('pump', l('Pump cable', 'Kabel pam'), l('Liquid cooler', 'Penyejuk cecair'), board('AIO_PUMP header', 'pengepala AIO_PUMP'), l('Runs the pump that moves coolant to the radiator.', 'Menghidupkan pam yang menggerakkan cecair ke radiator.'), 'signal', ['cooler', 'motherboard'], false),
  c('fanFront1', l('Upper front fan cable', 'Kabel kipas depan atas'), l('Upper front fan', 'Kipas depan atas'), board('SYS_FAN header', 'pengepala SYS_FAN'), l('Powers and controls the fan.', 'Menghidupkan dan mengawal kipas.'), 'signal', ['fanFront1', 'motherboard']),
  c('fanFront2', l('Lower front fan cable', 'Kabel kipas depan bawah'), l('Lower front fan', 'Kipas depan bawah'), board('SYS_FAN header', 'pengepala SYS_FAN'), l('Powers and controls the fan.', 'Menghidupkan dan mengawal kipas.'), 'signal', ['fanFront2', 'motherboard']),
  c('fanRear', l('Rear fan cable', 'Kabel kipas belakang'), l('Rear fan', 'Kipas belakang'), board('SYS_FAN header', 'pengepala SYS_FAN'), l('Powers and controls the fan.', 'Menghidupkan dan mengawal kipas.'), 'signal', ['fanRear', 'motherboard']),
  c('fanTop', l('Top fan cable', 'Kabel kipas atas'), l('Top fan', 'Kipas atas'), board('SYS_FAN header', 'pengepala SYS_FAN'), l('Powers and controls the fan.', 'Menghidupkan dan mengawal kipas.'), 'signal', ['fanTop', 'motherboard']),
  c('hubPower', l('Fan hub power', 'Kuasa hab kipas'), psu, l('Fan hub behind the tray', 'Hab kipas di belakang dulang'), l('Runs every fan on the hub from one SATA power plug.', 'Menghidupkan setiap kipas pada hab daripada satu palam kuasa SATA.'), 'power', ['psu', 'case']),
  c('fpPower', l('Power switch lead', 'Wayar suis kuasa'), l('Case power button', 'Butang kuasa casis'), board('front panel header', 'pengepala panel hadapan'), l('Tells the motherboard that you pressed the power button.', 'Memberitahu papan induk bahawa anda menekan butang kuasa.'), 'signal', ['case', 'motherboard']),
  c('fpReset', l('Reset switch lead', 'Wayar suis set semula'), l('Case reset button', 'Butang set semula casis'), board('front panel header', 'pengepala panel hadapan'), l('Restarts the computer without removing power.', 'Memulakan semula komputer tanpa memutuskan kuasa.'), 'signal', ['case', 'motherboard']),
  c('fpPowerLed', l('Power LED lead', 'Wayar LED kuasa'), l('Case power light', 'Lampu kuasa casis'), board('front panel header', 'pengepala panel hadapan'), l('Shows that the system is on. Polarity matters.', 'Menunjukkan sistem hidup. Kekutuban penting.'), 'signal', ['case', 'motherboard']),
  c('fpHddLed', l('Drive activity LED lead', 'Wayar LED aktiviti pemacu'), l('Case activity light', 'Lampu aktiviti casis'), board('front panel header', 'pengepala panel hadapan'), l('Blinks when storage is busy.', 'Berkelip apabila storan sibuk.'), 'signal', ['case', 'motherboard']),
  c('usb3', l('Front USB 3 cable', 'Kabel USB 3 hadapan'), l('Front USB ports', 'Port USB hadapan'), board('USB 3 header', 'pengepala USB 3'), l('Connects the front USB ports.', 'Menyambungkan port USB hadapan.'), 'data', ['case', 'motherboard']),
  c('usbC', l('Front USB-C cable', 'Kabel USB-C hadapan'), l('Front USB-C port', 'Port USB-C hadapan'), board('USB-C header', 'pengepala USB-C'), l('Connects the front USB-C port on boards that support it.', 'Menyambungkan port USB-C hadapan pada papan yang menyokongnya.'), 'data', ['case', 'motherboard']),
  c('hdAudio', l('Front audio cable', 'Kabel audio hadapan'), l('Front audio jack', 'Bicu audio hadapan'), board('HD_AUDIO header', 'pengepala HD_AUDIO'), l('Connects the front headset jack.', 'Menyambungkan bicu set kepala hadapan.'), 'signal', ['case', 'motherboard']),
  c('ac', l('AC power cord', 'Kord kuasa AC'), l('Wall socket', 'Soket dinding'), psu, l('Brings mains power to the power supply.', 'Membawa kuasa utama ke bekalan kuasa.'), 'external', ['psu'], false),
  c('monitorPower', l('Monitor power cord', 'Kord kuasa monitor'), l('Wall socket', 'Soket dinding'), l('Monitor', 'Monitor'), l('Powers the monitor.', 'Menghidupkan monitor.'), 'external', ['monitor'], false),
  c('display', l('Display cable', 'Kabel paparan'), l('Computer', 'Komputer'), l('Monitor', 'Monitor'), l('Carries the picture from the active graphics output.', 'Membawa gambar daripada output grafik yang aktif.'), 'external', ['monitor', 'motherboard'], false),
  c('keyboard', l('Keyboard cable', 'Kabel papan kekunci'), l('Keyboard', 'Papan kekunci'), l('Rear USB', 'USB belakang'), l('Connects the keyboard.', 'Menyambungkan papan kekunci.'), 'external', ['keyboard', 'motherboard'], false),
  c('mouse', l('Mouse cable', 'Kabel tetikus'), l('Mouse', 'Tetikus'), l('Rear USB', 'USB belakang'), l('Connects the mouse.', 'Menyambungkan tetikus.'), 'external', ['mouse', 'motherboard'], false),
  c('network', l('Network cable', 'Kabel rangkaian'), l('Router', 'Penghala'), l('Rear LAN port', 'Port LAN belakang'), l('Optional wired network connection.', 'Sambungan rangkaian berwayar pilihan.'), 'external', ['motherboard'], false),
];

const cIndex = new Map(connectors.map((x) => [x.id, x]));
export const getConnector = (id: CableId) => cIndex.get(id)!;

/** Cables that can be handled safely while the system is running. */
export const hotPluggable: CableId[] = ['monitorPower', 'display', 'keyboard', 'mouse', 'network', 'ac'];

const screws = l('Tighten the screws', 'Ketatkan skru');
const a = (slot: SlotId, label: L, accepts: AttachmentPoint['accepts'], requires: SlotId[], validTurns: number[], securing: L): AttachmentPoint =>
  ({ slot, label, accepts, requires, validTurns, securing });

export const attachmentPoints: AttachmentPoint[] = [
  a('case', l('Workbench', 'Meja kerja'), 'case', [], [0, 1, 2, 3], l('Place on bench', 'Letak di meja')),
  a('motherboard', l('Motherboard position', 'Kedudukan papan induk'), 'motherboard', [], [0], l('Fasten the board screws', 'Pasang skru papan')),
  a('cpu', l('CPU socket', 'Soket CPU'), 'cpu', ['motherboard'], [0], l('Close the retention lever', 'Tutup tuil penahan')),
  a('cooler', l('CPU cooler mount', 'Tempat penyejuk CPU'), 'cooler', ['motherboard', 'cpu'], [0, 2], l('Tighten the cooler evenly', 'Ketatkan penyejuk secara sekata')),
  a('dimm1', l('Memory slot A1', 'Slot memori A1'), 'ram', ['motherboard'], [0], l('Press until both clips click', 'Tekan sehingga kedua-dua klip berbunyi')),
  a('dimm2', l('Memory slot A2', 'Slot memori A2'), 'ram', ['motherboard'], [0], l('Press until both clips click', 'Tekan sehingga kedua-dua klip berbunyi')),
  a('dimm3', l('Memory slot B1', 'Slot memori B1'), 'ram', ['motherboard'], [0], l('Press until both clips click', 'Tekan sehingga kedua-dua klip berbunyi')),
  a('dimm4', l('Memory slot B2', 'Slot memori B2'), 'ram', ['motherboard'], [0], l('Press until both clips click', 'Tekan sehingga kedua-dua klip berbunyi')),
  a('pcie1', l('Primary PCIe x16 slot', 'Slot PCIe x16 utama'), 'gpu', ['motherboard', 'case'], [0], l('Press in and fasten the bracket', 'Tekan masuk dan pasang pendakap')),
  a('m2_1', l('M.2 slot 1', 'Slot M.2 1'), 'storage', ['motherboard'], [0], l('Lower the drive and fasten its screw', 'Turunkan pemacu dan pasang skru')),
  a('m2_2', l('M.2 slot 2', 'Slot M.2 2'), 'storage', ['motherboard'], [0], l('Lower the drive and fasten its screw', 'Turunkan pemacu dan pasang skru')),
  a('bay1', l('2.5-inch drive mount', 'Tempat pemacu 2.5 inci'), 'storage', ['case'], [0, 1, 2, 3], screws),
  a('bay2', l('3.5-inch drive bay', 'Ruang pemacu 3.5 inci'), 'storage', ['case'], [0, 1, 2, 3], screws),
  a('psu', l('Power supply bay', 'Ruang bekalan kuasa'), 'psu', ['case'], [0, 2], l('Fasten the four rear screws', 'Pasang empat skru belakang')),
  a('fanFront1', l('Upper front fan mount', 'Tempat kipas depan atas'), 'fan', ['case'], [0, 1, 2, 3], screws),
  a('fanFront2', l('Lower front fan mount', 'Tempat kipas depan bawah'), 'fan', ['case'], [0, 1, 2, 3], screws),
  a('fanRear', l('Rear fan mount', 'Tempat kipas belakang'), 'fan', ['case'], [0, 1, 2, 3], screws),
  a('fanTop', l('Top fan mount', 'Tempat kipas atas'), 'fan', ['case'], [0, 1, 2, 3], screws),
  a('monitor', l('Monitor position', 'Kedudukan monitor'), 'peripheral', [], [0, 1, 2, 3], l('Set in place', 'Letakkan')),
  a('keyboard', l('Keyboard position', 'Kedudukan papan kekunci'), 'peripheral', [], [0, 1, 2, 3], l('Set in place', 'Letakkan')),
  a('mouse', l('Mouse position', 'Kedudukan tetikus'), 'peripheral', [], [0, 1, 2, 3], l('Set in place', 'Letakkan')),
];

const aIndex = new Map(attachmentPoints.map((x) => [x.slot, x]));
export const getAttachment = (slot: SlotId) => aIndex.get(slot)!;
