import type { BootState, FaultId, L } from '@/sim/types';

const t = (en: string, ms: string): L => ({ en, ms });

export const BOOT_STATE: Record<BootState, { name: L; about: L }> = {
  NO_EXTERNAL_POWER: { name: t('No external power', 'Tiada kuasa luaran'), about: t('Nothing reaches the power supply from the wall.', 'Tiada kuasa dari dinding sampai ke bekalan kuasa.') },
  PSU_OFF: { name: t('Power supply off', 'Bekalan kuasa dimatikan'), about: t('The rear switch is at O, so there is no standby voltage.', 'Suis belakang pada O, jadi tiada voltan siap sedia.') },
  STANDBY: { name: t('Standby power', 'Kuasa siap sedia'), about: t('A small 5 V supply waits for the power button.', 'Bekalan kecil 5 V menunggu butang kuasa.') },
  POWER_BUTTON: { name: t('Power button', 'Butang kuasa'), about: t('The button closes a circuit on the front panel header.', 'Butang melengkapkan litar pada pengepala panel hadapan.') },
  POWER_VALIDATION: { name: t('Power check', 'Semakan kuasa'), about: t('The power supply starts its main rails and signals that they are good.', 'Bekalan kuasa menghidupkan rel utama dan memberi isyarat ia baik.') },
  CPU_INIT: { name: t('CPU start', 'Permulaan CPU'), about: t('The CPU runs its first instruction from the firmware chip.', 'CPU menjalankan arahan pertama daripada cip perisian tegar.') },
  MEMORY_INIT: { name: t('Memory training', 'Latihan memori'), about: t('The board finds the modules and tunes the signal timing.', 'Papan mencari modul dan menala pemasaan isyarat.') },
  GRAPHICS_INIT: { name: t('Graphics start', 'Permulaan grafik'), about: t('A graphics device is chosen and the first picture appears.', 'Peranti grafik dipilih dan gambar pertama muncul.') },
  STORAGE_DETECT: { name: t('Drive detection', 'Pengesanan pemacu'), about: t('SATA and NVMe drives answer the firmware.', 'Pemacu SATA dan NVMe menjawab perisian tegar.') },
  POST_COMPLETE: { name: t('Self-test complete', 'Ujian kendiri selesai'), about: t('Every essential part has answered.', 'Setiap bahagian penting telah menjawab.') },
  BIOS_AVAILABLE: { name: t('BIOS available', 'BIOS tersedia'), about: t('You can press Delete to open the firmware setup.', 'Anda boleh tekan Delete untuk membuka tetapan perisian tegar.') },
  BOOT_SEARCH: { name: t('Boot device search', 'Carian peranti but'), about: t('The firmware follows the boot order and looks for a bootloader.', 'Perisian tegar mengikut urutan but dan mencari pemuat but.') },
  OS_LOADING: { name: t('System loading', 'Sistem dimuatkan'), about: t('The bootloader copies the operating system into memory.', 'Pemuat but menyalin sistem pengendalian ke memori.') },
  OPERATIONAL: { name: t('Running', 'Berjalan'), about: t('The operating system is in control.', 'Sistem pengendalian mengawal komputer.') },
  THERMAL_PROTECTION: { name: t('Thermal protection', 'Perlindungan haba'), about: t('The CPU got too hot and cut the power.', 'CPU terlalu panas dan memutuskan kuasa.') },
  DIAGNOSTIC_FAILURE: { name: t('Stopped with a fault', 'Berhenti dengan kerosakan'), about: t('The start-up cannot continue.', 'Permulaan tidak dapat diteruskan.') },
};
export const NORMAL_PATH: BootState[] = ['STANDBY', 'POWER_BUTTON', 'POWER_VALIDATION', 'CPU_INIT', 'MEMORY_INIT', 'GRAPHICS_INIT', 'STORAGE_DETECT', 'POST_COMPLETE', 'BIOS_AVAILABLE', 'BOOT_SEARCH', 'OS_LOADING', 'OPERATIONAL'];

export const EXPERIMENTS: { group: L; ids: FaultId[] }[] = [
  { group: t('Power', 'Kuasa'), ids: ['no-ac', 'psu-switch', 'no-psu', 'atx24', 'eps', 'fp-power', 'short-risk'] },
  { group: t('CPU and cooling', 'CPU dan penyejukan'), ids: ['no-cpu', 'cpu-loose', 'cpu-firmware', 'no-cooler', 'no-paste', 'cpu-fan'] },
  { group: t('Memory', 'Memori'), ids: ['no-ram', 'ram-unseated', 'ram-slots', 'ram-unstable'] },
  { group: t('Graphics and monitor', 'Grafik dan monitor'), ids: ['no-graphics', 'gpu-unseated', 'gpu-power', 'display-port', 'monitor-input'] },
  { group: t('Storage and system', 'Storan dan sistem'), ids: ['no-storage', 'no-os', 'm2-unseated', 'sata-data', 'sata-power'] },
  { group: t('Does not stop the start', 'Tidak menghalang permulaan'), ids: ['airflow', 'cmos', 'led-reversed', 'front-usb', 'no-keyboard'] },
];
