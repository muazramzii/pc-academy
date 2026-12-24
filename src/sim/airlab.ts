import { FAN_SLOTS, fanRuns, readyBuild } from './build';
import { airflowOf } from './thermal';
import type { BuildConfiguration, FanSlot, L } from './types';

const t = (en: string, ms: string): L => ({ en, ms });

export interface FanSetting { on: boolean; dir: 'intake' | 'exhaust'; speed: number }
/** One set-up of the airflow lab. Everything else about the computer stays the same, so a change has one cause. */
export interface AirConfig { fans: Record<FanSlot, FanSetting>; panel: boolean; cooler: string; gpu: string; dust: boolean; tidy: boolean }

const fan = (on: boolean, dir: FanSetting['dir'], speed = 1): FanSetting => ({ on, dir, speed });
export const airDefault: AirConfig = {
  fans: { fanFront1: fan(true, 'intake'), fanFront2: fan(true, 'intake'), fanRear: fan(true, 'exhaust'), fanTop: fan(false, 'exhaust') },
  panel: true, cooler: 'breeze-tower-120', gpu: 'vantage-g7', dust: false, tidy: true,
};

const all = (dir: FanSetting['dir'], on = true) => Object.fromEntries(FAN_SLOTS.map((f) => [f, fan(on, dir)])) as AirConfig['fans'];
export const AIR_PRESETS: { id: string; name: L; ask: L; set: Partial<AirConfig> }[] = [
  { id: 'front-back', name: t('Front to back', 'Depan ke belakang'), ask: t('Two fans in at the front and one out at the back. This is the usual starting point.', 'Dua kipas masuk di depan dan satu keluar di belakang. Ini titik mula yang biasa.'), set: { fans: airDefault.fans, panel: true } },
  { id: 'none', name: t('No case fans', 'Tiada kipas casis'), ask: t('The parts keep heating the same air. How far does it go?', 'Bahagian terus memanaskan udara yang sama. Sejauh mana?'), set: { fans: all('intake', false), panel: true } },
  { id: 'all-in', name: t('Every fan blows in', 'Semua kipas masuk'), ask: t('Air is pushed in with no planned way out. Is more air always better?', 'Udara ditolak masuk tanpa laluan keluar. Adakah lebih banyak udara sentiasa lebih baik?'), set: { fans: all('intake'), panel: true } },
  { id: 'rear-in', name: t('Rear fan reversed', 'Kipas belakang terbalik'), ask: t('One fan was fitted backwards. Which part notices first?', 'Satu kipas dipasang terbalik. Bahagian mana yang terkesan dahulu?'), set: { fans: { ...airDefault.fans, fanRear: fan(true, 'intake') }, panel: true } },
  { id: 'open', name: t('Side panel off', 'Panel sisi dibuka'), ask: t('Many people open the case when it runs hot. Try it with good fans, then with no fans.', 'Ramai orang membuka casis apabila ia panas. Cuba dengan kipas yang baik, kemudian tanpa kipas.'), set: { panel: false } },
  { id: 'quiet', name: t('Slow and quiet', 'Perlahan dan senyap'), ask: t('The same fans at 40%. How many degrees does silence cost?', 'Kipas yang sama pada 40%. Berapa darjah harga kesenyapan?'), set: { fans: Object.fromEntries(FAN_SLOTS.map((f) => [f, { ...airDefault.fans[f], speed: 0.4 }])) as AirConfig['fans'], panel: true } },
];

export function airBuild(c: AirConfig): BuildConfiguration {
  const b = readyBuild({ gpu: c.gpu, cooler: c.cooler, psu: 'volt-850' });
  for (const f of FAN_SLOTS) {
    b.slots[f] = { id: 'breeze-fan-120', seated: true, secured: true };
    b.cables[f] = c.fans[f].on ? 'on' : 'off'; b.fanDirection[f] = c.fans[f].dir; b.fanSpeed[f] = c.fans[f].speed;
  }
  b.sidePanel = c.panel; b.bios.fanCurve = 'performance';
  if (c.dust) b.hidden = [...b.hidden, 'dust'];
  if (!c.tidy) { b.routed = []; b.anchors = []; }
  return b;
}

export type AirPath = 'none' | 'still' | 'in-only' | 'out-only' | 'through' | 'open';
/** What the air does, in words, from the same numbers that set the temperatures. */
export function readAirflow(b: BuildConfiguration): { path: AirPath; title: L; why: L; pressure: L } {
  const a = airflowOf(b); const topIn = fanRuns(b, 'fanTop') && b.fanDirection.fanTop === 'intake';
  const pressure = !a.inFlow && !a.outFlow ? t('No fan pushes or pulls, so there is no pressure difference.', 'Tiada kipas menolak atau menarik, jadi tiada beza tekanan.') : Math.abs(a.pressure) < 0.35 ? t('Balanced pressure: about as much air enters as leaves.', 'Tekanan seimbang: udara masuk lebih kurang sama dengan yang keluar.')
    : a.pressure > 0 ? t('Positive pressure: more air is pushed in than pulled out. It leaves through the gaps, which keeps dust out of them.', 'Tekanan positif: lebih banyak udara ditolak masuk daripada ditarik keluar. Ia keluar melalui celah, jadi habuk kurang masuk di situ.')
      : t('Negative pressure: more air is pulled out than pushed in. The rest enters through unfiltered gaps and brings dust.', 'Tekanan negatif: lebih banyak udara ditarik keluar daripada ditolak masuk. Selebihnya masuk melalui celah tanpa penapis dan membawa habuk.');
  if (!b.sidePanel) return { path: 'open', title: t('The case is open', 'Casis terbuka'), why: t('Warm air drifts out of the side. That helps a case with poor airflow, and does little for one with good airflow, because the fans no longer guide air past the hot parts.', 'Udara panas keluar dari sisi. Ini membantu casis dengan aliran lemah, tetapi tidak banyak untuk casis dengan aliran baik kerana kipas tidak lagi mengarahkan udara melalui bahagian panas.'), pressure };
  if (!a.intake && !a.exhaust) return { path: 'still', title: t('The air stands still', 'Udara tidak bergerak'), why: t('Nothing carries the heat away, so the air inside warms up and every part starts from a higher temperature.', 'Tiada apa membawa haba keluar, jadi udara di dalam menjadi panas dan setiap bahagian bermula pada suhu lebih tinggi.'), pressure };
  if (!a.exhaust) return { path: 'in-only', title: t('Air goes in, but has no way out', 'Udara masuk, tetapi tiada jalan keluar'), why: t('The fans push against each other and only leaks let the warm air go. Turn one fan at the back or the top around.', 'Kipas saling menolak dan hanya celah melepaskan udara panas. Terbalikkan satu kipas di belakang atau di atas.'), pressure };
  if (!a.intake) return { path: 'out-only', title: t('Air is pulled out, but none is brought in', 'Udara ditarik keluar, tetapi tiada yang dibawa masuk'), why: t('The case breathes through every gap. Turn a front fan around so that cool air has a way in.', 'Casis bernafas melalui setiap celah. Terbalikkan kipas depan supaya udara sejuk ada laluan masuk.'), pressure };
  return { path: 'through', title: t('Air moves through the case', 'Udara bergerak melalui casis'), why: topIn ? t('The top fan pushes warm air back down, so it does less than it could. Warm air rises, so let the top blow out.', 'Kipas atas menolak udara panas ke bawah, jadi ia kurang berkesan. Udara panas naik, jadi biarkan bahagian atas meniup keluar.') : t('Cool air passes the graphics card and the CPU cooler, then leaves with their heat.', 'Udara sejuk melalui kad grafik dan penyejuk CPU, kemudian keluar bersama habanya.'), pressure };
}
