import type { L } from '@/sim/types';

type T = readonly [string, string];
const l = ([en, ms]: T): L => ({ en, ms });

export type PathId = 'beginner' | 'intermediate' | 'advanced';
export interface LearningPath { id: PathId; title: L; about: L; topics: { name: L; lesson: string }[]; /** Practice outside the lessons that belongs to this path. */ practice: { name: L; href: string }[] }
const path = (id: PathId, title: T, about: T, topics: (readonly [string, T])[], practice: (readonly [string, T])[]): LearningPath => ({ id, title: l(title), about: l(about), topics: topics.map(([lesson, name]) => ({ lesson, name: l(name) })), practice: practice.map(([href, name]) => ({ href, name: l(name) })) });

/** Three routes through the lessons. A lesson finished anywhere counts in every path. */
export const paths: LearningPath[] = [
  path('beginner', ['Beginner', 'Pemula'], ['No experience needed. At the end you can name every part and put a computer together.', 'Tiada pengalaman diperlukan. Pada akhirnya anda boleh menamakan setiap bahagian dan memasang komputer.'], [
    ['what-is-a-computer', ['What is a computer?', 'Apakah komputer?']], ['major-parts', ['Major computer components', 'Komponen utama komputer']], ['hardware-safety', ['Hardware safety', 'Keselamatan perkakasan']], ['cables', ['Understanding cables', 'Memahami kabel']], ['assembly-order', ['Building a first computer', 'Membina komputer pertama']], ['first-boot', ['First successful boot', 'But pertama yang berjaya']],
  ], [['/demo', ['Interactive demo', 'Demo interaktif']], ['/build', ['Guided build', 'Binaan berpandu']]]),
  path('intermediate', ['Intermediate', 'Pertengahan'], ['You have seen the inside of a computer. Now learn why parts match and how they behave.', 'Anda pernah melihat bahagian dalam komputer. Kini pelajari mengapa bahagian sepadan dan bagaimana ia berfungsi.'], [
    ['processor', ['CPU architecture concepts', 'Konsep seni bina CPU']], ['channels', ['Memory channels', 'Saluran memori']], ['storage-interfaces', ['Storage technologies', 'Teknologi storan']], ['form-factors', ['Motherboard form factors', 'Faktor bentuk papan induk']], ['psu', ['Power supply fundamentals', 'Asas bekalan kuasa']], ['airflow', ['Cooling and airflow', 'Penyejukan dan aliran udara']], ['bios-boot', ['BIOS and boot process', 'BIOS dan proses but']],
  ], [['/airflow', ['Airflow lab', 'Makmal aliran udara']], ['/compatibility', ['Compatibility lab', 'Makmal keserasian']]]),
  path('advanced', ['Advanced', 'Lanjutan'], ['For people who repair, tune and advise. Expect real decisions with more than one good answer.', 'Untuk mereka yang membaiki, menala dan memberi nasihat. Jangkakan keputusan sebenar dengan lebih daripada satu jawapan baik.'], [
    ['no-post', ['Hardware diagnosis', 'Diagnosis perkakasan']], ['bottlenecks', ['Performance bottlenecks', 'Kekangan prestasi']], ['upgrade-planning', ['Upgrade planning', 'Perancangan naik taraf']], ['thermal-protection', ['Thermal management', 'Pengurusan haba']], ['firmware-settings', ['Firmware configuration', 'Konfigurasi perisian tegar']], ['multi-fault', ['Multi-fault troubleshooting', 'Penyelesaian pelbagai kerosakan']],
  ], [['/career', ['Repair shop', 'Kedai pembaikan']], ['/performance', ['Performance lab', 'Makmal prestasi']]]),
];

/** What a learner can do after each lesson. */
const OBJ: Record<string, T> = {
  'what-is-a-computer': ['Explain in your own words what a computer does with your input.', 'Terangkan dengan ayat sendiri apa yang komputer lakukan dengan input anda.'],
  'input-output': ['Sort everyday devices into input, processing, output and storage.', 'Kelaskan peranti harian kepada input, pemprosesan, output dan storan.'],
  'how-parts-talk': ['Say which parts are linked to the CPU and which go through the chipset.', 'Nyatakan bahagian yang bersambung ke CPU dan yang melalui cipset.'],
  'power-and-data': ['Tell a power connection from a data connection.', 'Bezakan sambungan kuasa dengan sambungan data.'],
  'major-parts': ['Name the eight main parts and what each one does.', 'Namakan lapan bahagian utama dan fungsi setiap satu.'],
  'hardware-safety': ['Make a computer safe to work on, for you and for its parts.', 'Jadikan komputer selamat untuk dikerjakan, bagi anda dan bahagiannya.'],
  processor: ['Describe the fetch, decode and execute cycle and what cores add.', 'Terangkan kitaran ambil, nyahkod dan laksana serta faedah teras.'],
  sockets: ['Decide whether a CPU fits a socket.', 'Tentukan sama ada CPU muat pada soket.'],
  chipsets: ['Explain which ports come from the chipset.', 'Terangkan port yang datang daripada cipset.'],
  'cpu-power': ['Find and connect the cable that feeds the CPU.', 'Cari dan sambungkan kabel yang membekalkan CPU.'],
  'integrated-graphics': ['Tell whether a CPU can show a picture without a graphics card.', 'Tentukan sama ada CPU boleh memaparkan gambar tanpa kad grafik.'],
  'motherboard-tour': ['Point out the main connectors on any desktop board.', 'Tunjukkan penyambung utama pada mana-mana papan induk.'],
  'ram-basics': ['Explain the difference between memory and storage.', 'Terangkan perbezaan antara memori dan storan.'],
  ddr: ['Recognise DDR4 and DDR5 and why they do not mix.', 'Kenal pasti DDR4 dan DDR5 serta sebab ia tidak boleh dicampur.'],
  capacity: ['Estimate how much memory a kind of work needs.', 'Anggarkan jumlah memori yang diperlukan sesuatu kerja.'],
  channels: ['Place two modules so that both channels are used.', 'Pasang dua modul supaya kedua-dua saluran digunakan.'],
  'speed-latency': ['Compare two memory kits by speed and latency.', 'Bandingkan dua kit memori mengikut kelajuan dan kependaman.'],
  'memory-compat': ['Check in three steps whether memory suits a computer.', 'Semak dalam tiga langkah sama ada memori sesuai untuk komputer.'],
  hdd: ['Explain how a hard disk stores data and when it is a good choice.', 'Terangkan cara cakera keras menyimpan data dan bila ia pilihan baik.'],
  'sata-ssd': ['Connect a SATA SSD with both of its cables.', 'Sambungkan SSD SATA dengan kedua-dua kabelnya.'],
  nvme: ['Explain why NVMe drives are faster than SATA drives.', 'Terangkan sebab pemacu NVMe lebih laju daripada pemacu SATA.'],
  'boot-drives': ['Choose which drive the computer starts from.', 'Pilih pemacu yang digunakan komputer untuk bermula.'],
  'operating-systems': ['Describe what an operating system does for hardware and programs.', 'Terangkan fungsi sistem pengendalian untuk perkakasan dan program.'],
  'storage-interfaces': ['Match a drive to the right slot or port.', 'Padankan pemacu dengan slot atau port yang betul.'],
  igpu: ['Decide when integrated graphics are enough.', 'Tentukan bila grafik bersepadu mencukupi.'],
  dgpu: ['Name the parts of a graphics card and what they do.', 'Namakan bahagian kad grafik dan fungsinya.'],
  pcie: ['Read what x16, x4 and a PCIe generation mean.', 'Fahami maksud x16, x4 dan generasi PCIe.'],
  vram: ['Explain what happens when video memory runs out.', 'Terangkan apa yang berlaku apabila memori video habis.'],
  'display-connections': ['Connect a monitor to the port that carries the picture.', 'Sambungkan monitor ke port yang membawa gambar.'],
  'gpu-power': ['Choose the right power cable for a graphics card.', 'Pilih kabel kuasa yang betul untuk kad grafik.'],
  psu: ['Choose a power supply with enough room to spare.', 'Pilih bekalan kuasa dengan ruang lebihan yang mencukupi.'],
  'power-connectors': ['Recognise the five common power plugs.', 'Kenal pasti lima palam kuasa yang biasa.'],
  'thermal-paste': ['Apply the right amount of thermal paste.', 'Sapukan jumlah pes haba yang betul.'],
  'air-cooling': ['Follow the heat from the CPU to the air.', 'Ikuti haba dari CPU ke udara.'],
  'liquid-cooling': ['Explain what the pump, radiator and fans each do.', 'Terangkan fungsi pam, radiator dan kipas.'],
  airflow: ['Set up case fans so that air crosses the hot parts.', 'Susun kipas casis supaya udara melalui bahagian panas.'],
  'thermal-protection': ['Recognise throttling and find its cause.', 'Kenal pasti pendikitan dan cari puncanya.'],
  'assembly-order': ['Plan the steps of a build in a workable order.', 'Rancang langkah pemasangan dalam urutan yang sesuai.'],
  'pre-boot-check': ['Inspect a finished build before the first start.', 'Periksa binaan siap sebelum permulaan pertama.'],
  cables: ['Match every plug to its socket and route it neatly.', 'Padankan setiap palam dengan soketnya dan lalukan dengan kemas.'],
  'first-boot': ['Tell a normal first start from a real problem.', 'Bezakan permulaan pertama yang biasa dengan masalah sebenar.'],
  'bios-boot': ['Name the steps between the power button and the desktop.', 'Namakan langkah antara butang kuasa dan desktop.'],
  'firmware-settings': ['Change the four settings that matter, and know the risk of an update.', 'Tukar empat tetapan yang penting, dan ketahui risiko kemas kini.'],
  'form-factors': ['Choose a board size that suits the case and the job.', 'Pilih saiz papan yang sesuai dengan casis dan tugas.'],
  bottlenecks: ['Find the part that limits a certain kind of work.', 'Cari bahagian yang mengehadkan sesuatu jenis kerja.'],
  'upgrade-planning': ['Plan an upgrade with all the parts it brings along.', 'Rancang naik taraf bersama semua bahagian yang terlibat.'],
  'no-power': ['Trace a dead computer from the wall to the board.', 'Jejaki komputer mati dari dinding ke papan.'],
  'no-post': ['Use lights and beeps to find the part that stops the self-test.', 'Gunakan lampu dan bunyi bip untuk mencari bahagian yang menghentikan ujian kendiri.'],
  'no-display': ['Separate a computer fault from a picture fault.', 'Asingkan kerosakan komputer daripada kerosakan gambar.'],
  'no-boot-device': ['Find out why the system does not start after the self-test.', 'Ketahui sebab sistem tidak bermula selepas ujian kendiri.'],
  overheating: ['Work out why a computer gets too hot.', 'Kenal pasti sebab komputer terlalu panas.'],
  instability: ['Narrow down crashes that come and go.', 'Kecilkan punca ranap yang datang dan pergi.'],
  'multi-fault': ['Repair several faults in a sensible order and prove each step.', 'Baiki beberapa kerosakan dalam urutan yang wajar dan buktikan setiap langkah.'],
};
export const OBJECTIVES: Record<string, L> = Object.fromEntries(Object.entries(OBJ).map(([k, v]) => [k, l(v)]));
