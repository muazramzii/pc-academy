import { cableScore } from '@/sim/assembly';
import { FAN_SLOTS } from '@/sim/build';
import { connectors } from '@/sim/connectors';
import type { Stage, Task, TaskOption } from '@/sim/guide';
import type { BuildConfiguration, CableId, L, SlotId } from '@/sim/types';

const t = (en: string, ms: string): L => ({ en, ms });
const o = (ok: boolean, en: string, ms: string, whyEn: string, whyMs: string): TaskOption => ({ ok, t: t(en, ms), why: t(whyEn, whyMs) });
const secured = (b: BuildConfiguration, ...s: SlotId[]) => s.every((x) => b.slots[x]?.secured && b.slots[x]?.seated);
const on = (b: BuildConfiguration, ...c: CableId[]) => c.every((x) => b.cables[x] === 'on');

const SCREWDRIVER = t('Phillips #2 screwdriver', 'Pemutar skru Phillips #2');
const HANDS = t('Your hands, no tools', 'Tangan anda, tiada alat');

const boardOnBench: Task = {
  id: 'bench', label: t('Put the motherboard on its box', 'Letak papan induk di atas kotaknya'),
  help: t('A cardboard box is a safe surface. Turn the board until the rear ports face left.', 'Kotak kadbod ialah permukaan yang selamat. Putar papan sehingga port belakang menghadap kiri.'),
  part: 'aurora-b650', at: { slot: 'motherboard' }, done: (b) => !!b.slots.motherboard, solve: [{ type: 'install', slot: 'motherboard', id: 'aurora-b650', place: 'bench' }],
};

const cable = (id: CableId, label: L, help: L): Task => ({ id: `c-${id}`, label, help, at: { cable: id }, done: (b) => on(b, id), solve: [{ type: 'connect', cable: id }] });
const HEAVY: CableId[] = ['atx24', 'eps1', 'gpuPower'];
const inside = (b: BuildConfiguration) => connectors.filter((c) => c.inCase && b.cables[c.id] === 'on').map((c) => c.id);

export const stages: Stage[] = [
  {
    id: 'prep', title: t('Preparation and safety', 'Persediaan dan keselamatan'), lesson: 'assembly-order',
    objective: t('Set up a safe workspace and know what to check before you open a single box.', 'Sediakan ruang kerja yang selamat dan tahu apa yang perlu disemak sebelum membuka kotak.'),
    tools: [SCREWDRIVER, t('Thermal paste', 'Pes haba'), t('Cable ties', 'Pengikat kabel')],
    safety: t('Never open a power supply. Its capacitors can hold a dangerous charge long after it is unplugged.', 'Jangan sekali-kali membuka bekalan kuasa. Kapasitornya boleh menyimpan cas berbahaya lama selepas dicabut.'),
    explain: [
      { h: t('Static electricity', 'Elektrik statik'), b: t('You can carry thousands of volts without feeling it. Touching bare metal on the case before you handle a part brings you to the same level as the case.', 'Anda boleh membawa ribuan volt tanpa merasainya. Menyentuh logam casis sebelum memegang bahagian menyamakan anda dengan casis.') },
      { h: t('There is more than one good order', 'Ada lebih daripada satu urutan yang baik'), b: t('Some steps depend on others, and many do not. This guide unlocks a stage as soon as the stages it needs are finished.', 'Sesetengah langkah bergantung pada yang lain, dan banyak yang tidak. Panduan ini membuka peringkat sebaik sahaja peringkat yang diperlukan selesai.') },
    ],
    tasks: [
      { id: 'q-tools', label: t('Choose what you need on the bench', 'Pilih apa yang perlu ada di meja'), ask: [
        o(true, 'Phillips #2 screwdriver', 'Pemutar skru Phillips #2', 'It fits nearly every screw in a desktop computer.', 'Ia sesuai untuk hampir setiap skru dalam komputer meja.'),
        o(true, 'Thermal paste', 'Pes haba', 'The tower cooler in this build has none applied.', 'Penyejuk menara dalam binaan ini tiada pes siap sapu.'),
        o(true, 'Cable ties', 'Pengikat kabel', 'They keep cables away from the fans.', 'Ia menjauhkan kabel daripada kipas.'),
        o(false, 'Power drill', 'Gerudi kuasa', 'Too much torque. It strips threads and cracks boards.', 'Tork terlalu kuat. Ia merosakkan bebenang dan meretakkan papan.')] },
      { id: 'q-power', label: t('Make the power safe', 'Jadikan kuasa selamat'), help: t('You are about to work inside a computer that has been used before. What do you do first?', 'Anda akan bekerja di dalam komputer yang pernah digunakan. Apa yang perlu dibuat dahulu?'), ask: [
        o(false, 'Shut down from the menu, then open the case', 'Matikan dari menu, kemudian buka casis', 'The board still has standby power while the cord is in.', 'Papan masih mempunyai kuasa siap sedia selagi kord dipalam.'),
        o(true, 'Shut down, switch the power supply off and pull the cord', 'Matikan komputer, matikan suis bekalan kuasa dan cabut kord', 'That removes standby power from the board.', 'Itu membuang kuasa siap sedia dari papan.'),
        o(false, 'Leave it running so you can see what changes', 'Biarkan ia berjalan supaya perubahan dapat dilihat', 'Never work inside a powered computer.', 'Jangan sekali-kali bekerja di dalam komputer yang hidup.')] },
      { id: 'q-esd', label: t('Discharge yourself', 'Nyahcas diri anda'), help: t('How do you protect parts from static?', 'Bagaimana melindungi bahagian daripada elektrik statik?'), ask: [
        o(true, 'Touch bare metal on the case, or wear an earthed wrist strap', 'Sentuh logam casis, atau pakai gelang bumi', 'Both bring you to the same potential as the case.', 'Kedua-duanya menyamakan keupayaan anda dengan casis.'),
        o(false, 'Work on a wool carpet', 'Bekerja di atas permaidani bulu', 'Wool and nylon build up charge.', 'Bulu dan nilon mengumpulkan cas.'),
        o(false, 'Wipe each board with a dry cloth', 'Lap setiap papan dengan kain kering', 'Rubbing creates static.', 'Gosokan menghasilkan elektrik statik.')] },
      { id: 'q-hold', label: t('Hold a part correctly', 'Pegang bahagian dengan betul'), help: t('Where do you hold a memory module or a graphics card?', 'Di mana anda memegang modul memori atau kad grafik?'), ask: [
        o(true, 'By its edges', 'Pada tepinya', 'Nothing sensitive is out there.', 'Tiada apa yang sensitif di situ.'),
        o(false, 'By the gold contacts', 'Pada sentuhan emas', 'Skin oil causes poor contact.', 'Minyak kulit menyebabkan sentuhan lemah.'),
        o(false, 'By the largest chip', 'Pada cip terbesar', 'Pressure and static can both damage chips.', 'Tekanan dan elektrik statik boleh merosakkan cip.')] },
      { id: 'q-check', label: t('Inspect and check compatibility', 'Periksa dan semak keserasian'), help: t('A part has a cracked connector. What now?', 'Satu bahagian mempunyai penyambung retak. Apa tindakan anda?'), ask: [
        o(true, 'Stop and exchange it before you build', 'Berhenti dan tukar sebelum membina', 'A damaged part can harm the parts around it.', 'Bahagian rosak boleh menjejaskan bahagian lain.'),
        o(false, 'Install it and see whether it works', 'Pasang dan lihat sama ada ia berfungsi', 'A cracked power connector can overheat.', 'Penyambung kuasa yang retak boleh menjadi terlalu panas.'),
        o(false, 'Glue it', 'Gam sahaja', 'Glue insulates contacts and does not hold current-carrying parts safely.', 'Gam menebat sentuhan dan tidak memegang bahagian pembawa arus dengan selamat.')] },
    ],
    mistakes: [
      { what: t('Working on a live computer', 'Bekerja pada komputer yang hidup'), result: t('A dropped screw can short the board, and fans can catch fingers.', 'Skru yang jatuh boleh memintas papan, dan kipas boleh mencederakan jari.') },
      { what: t('Skipping the compatibility check', 'Melangkau semakan keserasian'), result: t('You find out that the CPU does not match the socket after the boxes are open.', 'Anda hanya tahu CPU tidak sepadan dengan soket selepas kotak dibuka.'), fault: 'cpu-socket' },
    ],
  },
  {
    id: 'cpu', title: t('CPU installation', 'Pemasangan CPU'), lesson: 'sockets',
    objective: t('Seat the processor in its socket without force and lock it down.', 'Letakkan pemproses dalam soket tanpa paksaan dan kunci.'),
    tools: [HANDS], safety: t('Never touch the contacts in the socket. The pins bend at the lightest touch.', 'Jangan sentuh sentuhan dalam soket. Pinnya bengkok dengan sentuhan paling ringan.'),
    explain: [
      { h: t('LGA and PGA', 'LGA dan PGA'), b: t('This AM5 board is LGA: the springy pins are in the socket and the CPU has flat pads. On a PGA socket such as AM4, the pins are on the CPU and a small lever grips them.', 'Papan AM5 ini ialah LGA: pin berada dalam soket dan CPU mempunyai pad rata. Pada soket PGA seperti AM4, pin berada pada CPU dan tuil kecil mencengkamnya.') },
      { h: t('What the CPU talks to', 'Dengan siapa CPU berhubung'), b: t('The memory slots and the first PCIe slot wire straight into the CPU. The chipset handles SATA, most USB ports and the second M.2 slot.', 'Slot memori dan slot PCIe pertama bersambung terus ke CPU. Set cip mengurus SATA, kebanyakan port USB dan slot M.2 kedua.') },
    ],
    tasks: [
      boardOnBench,
      { id: 'q-socket', label: t('Match the CPU to the socket', 'Padankan CPU dengan soket'), help: t('The board is marked AM5. Which processor fits?', 'Papan bertanda AM5. Pemproses mana yang muat?'), at: { slot: 'cpu' }, ask: [
        o(false, 'Kestrel 7 580X, AM4', 'Kestrel 7 580X, AM4', 'Same maker, different socket. The pins do not match.', 'Pembuat sama, soket berbeza. Pin tidak sepadan.'),
        o(true, 'Kestrel 5 760, AM5', 'Kestrel 5 760, AM5', 'Same socket, and this board knows it from the first firmware.', 'Soket sama, dan papan ini mengenalinya sejak perisian tegar pertama.'),
        o(false, 'Meridian i5 136K, LGA1700', 'Meridian i5 136K, LGA1700', 'A different maker and a different shape.', 'Pembuat dan bentuk yang berbeza.')] },
      { id: 'open', label: t('Release the retention lever', 'Lepaskan tuil penahan'), help: t('Push the lever down and away from its hook, then lift it. The frame opens with it.', 'Tekan tuil ke bawah dan jauhkan dari cangkuk, kemudian angkat. Bingkai terbuka bersamanya.'), at: { slot: 'cpu' }, done: (b) => b.socketOpen || !!b.slots.cpu, solve: [{ type: 'socket', open: true }] },
      { id: 'place', label: t('Align the triangle and lower the CPU', 'Sejajarkan segi tiga dan turunkan CPU'), help: t('Rotate the CPU until its gold triangle sits over the mark in the corner of the socket. Then let it drop in under its own weight.', 'Putar CPU sehingga segi tiga emas berada di atas tanda di sudut soket. Kemudian biarkan ia turun dengan beratnya sendiri.'), part: 'kestrel-5-760', at: { slot: 'cpu' }, done: (b) => !!b.slots.cpu, solve: [{ type: 'install', slot: 'cpu', id: 'kestrel-5-760', turns: 0 }] },
      { id: 'close', label: t('Close the retention lever', 'Tutup tuil penahan'), help: t('It takes a firm push and may creak. That is normal, as long as the CPU sits flat.', 'Ia memerlukan tolakan yang kuat dan mungkin berbunyi. Itu normal, asalkan CPU duduk rata.'), at: { slot: 'cpu' }, done: (b) => secured(b, 'cpu'), solve: [{ type: 'secure', slot: 'cpu' }] },
    ],
    mistakes: [
      { what: t('CPU turned the wrong way', 'CPU diputar ke arah yang salah'), result: t('It will not drop in. Forcing it bends pins and can ruin the board.', 'Ia tidak akan masuk. Memaksanya membengkokkan pin dan boleh merosakkan papan.') },
      { what: t('Lever left open', 'Tuil dibiarkan terbuka'), result: t('Contacts do not touch, so the CPU light stays on and POST fails.', 'Sentuhan tidak bersambung, jadi lampu CPU kekal menyala dan POST gagal.'), fault: 'cpu-loose' },
      { what: t('No CPU at all', 'Tiada CPU langsung'), result: t('Nothing can run the start-up program.', 'Tiada apa yang boleh menjalankan program permulaan.'), fault: 'no-cpu' },
    ],
  },
  {
    id: 'paste', title: t('Thermal paste', 'Pes haba'), lesson: 'thermal-paste',
    objective: t('Fill the microscopic gaps between the CPU and its cooler.', 'Isi ruang mikroskopik antara CPU dan penyejuknya.'),
    tools: [t('Thermal paste', 'Pes haba'), t('Lint-free cloth and isopropyl alcohol, if you clean old paste', 'Kain tanpa bulu dan alkohol isopropil, jika membersihkan pes lama')],
    safety: t('Most pastes do not conduct electricity. Liquid metal does, and it is not for a first build.', 'Kebanyakan pes tidak mengalirkan elektrik. Logam cecair mengalirkannya, dan tidak sesuai untuk binaan pertama.'),
    explain: [
      { h: t('Why two flat plates need paste', 'Mengapa dua plat rata memerlukan pes'), b: t('Even polished metal touches in only a few places. Air fills the rest, and air is a very poor conductor of heat. Paste replaces the air.', 'Logam yang digilap pun hanya bersentuh di beberapa tempat. Udara mengisi selebihnya, dan udara pengalir haba yang lemah. Pes menggantikan udara.') },
      { h: t('A mistake here is not a disaster', 'Kesilapan di sini bukan bencana'), b: t('Too little paste raises temperatures. The CPU slows itself down to stay safe, and you can clean it off and start again.', 'Pes yang terlalu sedikit menaikkan suhu. CPU memperlahankan diri supaya selamat, dan anda boleh membersihkannya dan mula semula.') },
    ],
    tasks: [
      { id: 'q-pre', label: t('Check whether the cooler already has paste', 'Semak sama ada penyejuk sudah ada pes'), help: t('The base of the Breeze Tower 120 is bare copper under a clear film. What does that tell you?', 'Tapak Breeze Tower 120 ialah kuprum terdedah di bawah filem jernih. Apa maksudnya?'), ask: [
        o(false, 'Paste is already applied', 'Pes sudah disapu', 'Pre-applied paste looks like a grey printed pad.', 'Pes siap sapu kelihatan seperti pad kelabu.'),
        o(true, 'You need to apply paste yourself', 'Anda perlu menyapu pes sendiri', 'Bare metal means no paste.', 'Logam terdedah bermaksud tiada pes.'),
        o(false, 'This cooler does not need paste', 'Penyejuk ini tidak memerlukan pes', 'Every cooler needs a thermal interface.', 'Setiap penyejuk memerlukan antara muka haba.')] },
      { id: 'film', label: t('Peel the film off the contact plate', 'Tanggalkan filem dari plat sentuhan'), help: t('It is clear and easy to miss. Look for the small tab.', 'Ia jernih dan mudah terlepas pandang. Cari tab kecil.'), at: { slot: 'cooler' }, done: (b) => !b.coolerFilm, solve: [{ type: 'film' }] },
      { id: 'dot', label: t('Apply the right amount of paste', 'Sapu jumlah pes yang betul'), help: t('One dab in the middle, about the size of a pea. The pressure of the cooler does the spreading.', 'Satu titik di tengah, lebih kurang sebesar kacang pis. Tekanan penyejuk akan meratakannya.'), at: { slot: 'cpu' }, tool: 'paste', done: (b) => b.paste === 'good' || !!b.slots.cooler, solve: [{ type: 'paste', amount: 'good' }] },
    ],
    mistakes: [
      { what: t('No paste', 'Tiada pes'), result: t('High temperature, throttling, and possibly a protective shutdown under load.', 'Suhu tinggi, pendikitan, dan mungkin penutupan perlindungan semasa beban.'), fault: 'no-paste' },
      { what: t('Film left on', 'Filem tidak ditanggalkan'), result: t('Plastic insulates the plate, so heat stays in the CPU.', 'Plastik menebat plat, jadi haba kekal dalam CPU.'), fault: 'cooler-film' },
      { what: t('Far too much paste', 'Pes terlalu banyak'), result: t('Messy and slightly warmer. Rarely harmful with ordinary paste.', 'Kotor dan sedikit lebih panas. Jarang berbahaya dengan pes biasa.'), fault: 'paste-amount' },
    ],
  },
  {
    id: 'cooler', title: t('CPU cooler', 'Penyejuk CPU'), lesson: 'air-cooling',
    objective: t('Mount the cooler evenly and give its fan power.', 'Pasang penyejuk secara sekata dan bekalkan kuasa kepada kipasnya.'),
    tools: [SCREWDRIVER], safety: t('Metal fins can be sharp. Hold the cooler by its sides.', 'Sirip logam boleh menjadi tajam. Pegang penyejuk pada sisinya.'),
    explain: [
      { h: t('Even pressure', 'Tekanan sekata'), b: t('Turn each screw a little at a time, moving corner to corner. Tightening one side first lifts the other side off the CPU.', 'Ketatkan setiap skru sedikit demi sedikit, dari sudut ke sudut. Mengetatkan satu sisi dahulu mengangkat sisi lain dari CPU.') },
      { h: t('Liquid coolers', 'Penyejuk cecair'), b: t('An AIO has a pump on the CPU and fans on a radiator. The pump needs its own header, usually AIO_PUMP, and must always run at full speed.', 'AIO mempunyai pam pada CPU dan kipas pada radiator. Pam memerlukan pengepala sendiri, biasanya AIO_PUMP, dan mesti sentiasa berjalan penuh.') },
    ],
    tasks: [
      { id: 'q-bracket', label: t('Choose the mounting bracket', 'Pilih pendakap pemasangan'), help: t('The box holds three brackets.', 'Kotak mengandungi tiga pendakap.'), ask: [
        o(false, 'LGA1700', 'LGA1700', 'Its holes are 78 mm apart. They do not meet the AM5 frame.', 'Lubangnya berjarak 78 mm. Ia tidak sepadan dengan bingkai AM5.'),
        o(true, 'AM4 / AM5', 'AM4 / AM5', 'Both sockets share the same hole pattern.', 'Kedua-dua soket berkongsi corak lubang yang sama.'),
        o(false, 'Any of them, with longer screws', 'Mana-mana, dengan skru lebih panjang', 'A bracket that does not match cannot press evenly.', 'Pendakap yang tidak sepadan tidak boleh menekan sekata.')] },
      { id: 'place', label: t('Lower the cooler onto the CPU', 'Turunkan penyejuk ke atas CPU'), help: t('The fan faces the memory, so air moves toward the rear of the case.', 'Kipas menghadap memori, jadi udara bergerak ke belakang casis.'), part: 'breeze-tower-120', at: { slot: 'cooler' }, done: (b) => !!b.slots.cooler, solve: [{ type: 'install', slot: 'cooler', id: 'breeze-tower-120', turns: 0 }] },
      { id: 'tighten', label: t('Tighten it evenly', 'Ketatkan secara sekata'), help: t('Give each side half a turn, then swap. Stop when the screws stop.', 'Beri setiap sisi separuh pusingan, kemudian tukar. Berhenti apabila skru berhenti.'), at: { slot: 'cooler' }, tool: 'screws', done: (b) => secured(b, 'cooler'), solve: [{ type: 'secure', slot: 'cooler' }] },
      cable('cpuFan', t('Connect the fan to CPU_FAN', 'Sambung kipas ke CPU_FAN'), t('Use CPU_FAN, not a case fan header. The board checks this one at start-up.', 'Guna CPU_FAN, bukan pengepala kipas casis. Papan menyemak yang ini semasa permulaan.')),
    ],
    mistakes: [
      { what: t('Fan not connected', 'Kipas tidak disambung'), result: t('A fan warning in the BIOS, then heat under load.', 'Amaran kipas dalam BIOS, kemudian panas semasa beban.'), fault: 'cpu-fan' },
      { what: t('Mounted loosely', 'Dipasang longgar'), result: t('Poor contact, high temperature and throttling.', 'Sentuhan lemah, suhu tinggi dan pendikitan.'), fault: 'cooler-loose' },
      { what: t('No cooler', 'Tiada penyejuk'), result: t('The CPU reaches its limit in seconds and shuts down.', 'CPU mencapai hadnya dalam beberapa saat dan terpadam.'), fault: 'no-cooler' },
    ],
  },
  {
    id: 'ram', title: t('Memory', 'Memori'), lesson: 'channels',
    objective: t('Fit two modules in the slots that give you dual-channel speed.', 'Pasang dua modul dalam slot yang memberi kelajuan dwi-saluran.'),
    tools: [HANDS], safety: t('Press on both ends of the module, straight down. Support the board from below if it bends.', 'Tekan pada kedua-dua hujung modul, terus ke bawah. Sokong papan dari bawah jika melentur.'),
    explain: [
      { h: t('Why A2 and B2', 'Mengapa A2 dan B2'), b: t('The board has two memory channels with two slots each. One module per channel doubles the path to the CPU. The slots furthest from the CPU, A2 and B2, give the cleanest signal.', 'Papan mempunyai dua saluran memori dengan dua slot setiap satu. Satu modul bagi setiap saluran menggandakan laluan ke CPU. Slot terjauh dari CPU, A2 dan B2, memberi isyarat paling bersih.') },
      { h: t('The wrong pair still boots', 'Pasangan salah masih boleh but'), b: t('Two modules in A1 and A2 share one channel. The computer starts, but with about half of the memory bandwidth.', 'Dua modul dalam A1 dan A2 berkongsi satu saluran. Komputer bermula, tetapi dengan kira-kira separuh lebar jalur memori.') },
    ],
    tasks: [
      boardOnBench,
      { id: 'q-gen', label: t('Check the memory generation', 'Semak generasi memori'), help: t('This board takes DDR5. What happens with a DDR4 module?', 'Papan ini menerima DDR5. Apa berlaku dengan modul DDR4?'), ask: [
        o(false, 'It runs at a lower speed', 'Ia berjalan pada kelajuan lebih rendah', 'The generations are not compatible at any speed.', 'Generasi ini tidak serasi pada mana-mana kelajuan.'),
        o(true, 'It does not fit, because the notch is in another place', 'Ia tidak muat, kerana takuk berada di tempat lain', 'The key in the slot stops it.', 'Kunci dalam slot menghalangnya.'),
        o(false, 'It works after a BIOS update', 'Ia berfungsi selepas kemas kini BIOS', 'Firmware cannot change the wiring or the voltage.', 'Perisian tegar tidak boleh mengubah pendawaian atau voltan.')] },
      { id: 'a2', label: t('Line up the first module in slot A2', 'Sejajarkan modul pertama dalam slot A2'), help: t('Open the clips. Turn the module until its notch meets the key in the slot.', 'Buka klip. Pusingkan modul sehingga takuknya bertemu kunci dalam slot.'), part: 'ddr5-16-5600', at: { slot: 'dimm2' }, done: (b) => !!b.slots.dimm2, solve: [{ type: 'install', slot: 'dimm2', id: 'ddr5-16-5600', turns: 0 }] },
      { id: 'a2-press', label: t('Press until both clips click', 'Tekan sehingga kedua-dua klip berbunyi'), help: t('Two clicks, one at each end. Look at the clips to confirm.', 'Dua bunyi klik, satu di setiap hujung. Lihat klip untuk memastikan.'), at: { slot: 'dimm2' }, done: (b) => secured(b, 'dimm2'), solve: [{ type: 'secure', slot: 'dimm2' }] },
      { id: 'b2', label: t('Line up the second module in slot B2', 'Sejajarkan modul kedua dalam slot B2'), part: 'ddr5-16-5600', at: { slot: 'dimm4' }, done: (b) => !!b.slots.dimm4, solve: [{ type: 'install', slot: 'dimm4', id: 'ddr5-16-5600', turns: 0 }] },
      { id: 'b2-press', label: t('Press the second module home', 'Tekan modul kedua hingga masuk'), at: { slot: 'dimm4' }, done: (b) => secured(b, 'dimm4'), solve: [{ type: 'secure', slot: 'dimm4' }] },
    ],
    mistakes: [
      { what: t('Not pressed all the way in', 'Tidak ditekan sepenuhnya'), result: t('The DRAM light comes on and there is no picture. The most common first-build fault.', 'Lampu DRAM menyala dan tiada paparan. Kerosakan paling biasa pada binaan pertama.'), fault: 'ram-unseated' },
      { what: t('Both modules in one channel', 'Kedua-dua modul dalam satu saluran'), result: t('It boots, with less memory bandwidth.', 'Ia but, dengan lebar jalur memori lebih rendah.'), fault: 'ram-slots' },
      { what: t('No memory', 'Tiada memori'), result: t('POST stops at memory initialisation.', 'POST berhenti pada permulaan memori.'), fault: 'no-ram' },
    ],
  },
  {
    id: 'm2', title: t('M.2 storage', 'Storan M.2'), lesson: 'nvme',
    objective: t('Fit an NVMe drive at the right angle and fasten it.', 'Pasang pemacu NVMe pada sudut yang betul dan kemaskan.'),
    tools: [t('Small Phillips screwdriver', 'Pemutar skru Phillips kecil')], safety: t('Do not push the drive flat before it is fully in the connector.', 'Jangan tekan pemacu rata sebelum ia masuk sepenuhnya ke dalam penyambung.'),
    explain: [
      { h: t('Shape and language are different things', 'Bentuk dan bahasa ialah perkara berbeza'), b: t('M.2 is a shape. SATA and NVMe are the languages a drive speaks. NVMe travels over PCIe lanes and is about ten times faster than SATA.', 'M.2 ialah bentuk. SATA dan NVMe ialah bahasa pemacu. NVMe bergerak melalui lorong PCIe dan kira-kira sepuluh kali lebih pantas daripada SATA.') },
      { h: t('Drive length', 'Panjang pemacu'), b: t('2280 means 22 mm wide and 80 mm long. The standoff for the screw has to be in the hole that matches the length.', '2280 bermaksud lebar 22 mm dan panjang 80 mm. Standoff skru mesti berada pada lubang yang sepadan dengan panjangnya.') },
    ],
    tasks: [
      boardOnBench,
      { id: 'q-proto', label: t('Check what the slot supports', 'Semak sokongan slot'), help: t('The manual lists slot 1 as “PCIe 5.0 x4, 2242 to 2280”. Which drive works?', 'Manual menyenaraikan slot 1 sebagai “PCIe 5.0 x4, 2242 hingga 2280”. Pemacu mana berfungsi?'), ask: [
        o(false, 'M.2 SATA, 2280', 'M.2 SATA, 2280', 'It fits, but the slot has no SATA signal, so nothing detects it.', 'Ia muat, tetapi slot tiada isyarat SATA, jadi ia tidak dikesan.'),
        o(true, 'NVMe PCIe 4.0, 2280', 'NVMe PCIe 4.0, 2280', 'PCIe generations work together at the slower speed.', 'Generasi PCIe berfungsi bersama pada kelajuan lebih rendah.'),
        o(false, 'NVMe PCIe 4.0, 22110', 'NVMe PCIe 4.0, 22110', 'It is 110 mm long, and there is no screw position for it.', 'Panjangnya 110 mm, dan tiada kedudukan skru untuknya.')] },
      { id: 'sink-off', label: t('Take the heatsink off the slot', 'Tanggalkan sink haba dari slot'), at: { slot: 'm2_1' }, done: (b) => !b.m2Heatsink || !!b.slots.m2_1, solve: [{ type: 'm2Heatsink', on: false }], button: t('Remove the heatsink', 'Tanggalkan sink haba') },
      { id: 'place', label: t('Slide the drive in at an angle', 'Masukkan pemacu secara condong'), help: t('About 30 degrees. It stays raised until you press it down.', 'Kira-kira 30 darjah. Ia kekal terangkat sehingga anda menekannya.'), part: 'nvme-1tb', at: { slot: 'm2_1' }, done: (b) => !!b.slots.m2_1, solve: [{ type: 'install', slot: 'm2_1', id: 'nvme-1tb', turns: 0 }] },
      { id: 'screw', label: t('Lower it and fasten the screw', 'Turunkan dan pasang skru'), at: { slot: 'm2_1' }, done: (b) => secured(b, 'm2_1'), solve: [{ type: 'secure', slot: 'm2_1' }] },
      { id: 'sink-on', label: t('Peel the film off the thermal pad and refit the heatsink', 'Tanggalkan filem pad haba dan pasang semula sink haba'), at: { slot: 'm2_1' }, done: (b) => b.m2Heatsink && secured(b, 'm2_1'), solve: [{ type: 'm2Heatsink', on: true }], button: t('Peel the film and refit the heatsink', 'Tanggalkan filem dan pasang sink haba') },
    ],
    mistakes: [
      { what: t('A SATA drive in an NVMe-only slot', 'Pemacu SATA dalam slot NVMe sahaja'), result: t('It fits perfectly and is never detected.', 'Ia muat dengan sempurna dan tidak dikesan.'), fault: 'm2-protocol' },
      { what: t('Screw left out', 'Skru tidak dipasang'), result: t('The drive springs up and loses contact.', 'Pemacu terangkat dan hilang sentuhan.'), fault: 'm2-unseated' },
      { what: t('No other drive has a system on it', 'Tiada pemacu lain yang mempunyai sistem'), result: t('POST passes, then you see “No bootable device”.', 'POST lulus, kemudian anda melihat “Tiada peranti boleh but”.'), fault: 'no-storage' },
    ],
  },
  {
    id: 'case', title: t('Case preparation', 'Persediaan casis'), lesson: 'assembly-order',
    objective: t('Get the case ready so the board goes in once and stays in.', 'Sediakan casis supaya papan dipasang sekali sahaja.'),
    tools: [SCREWDRIVER, t('Standoff driver or pliers', 'Pemutar standoff atau playar')], safety: t('Lay the glass panel flat on something soft. Tempered glass shatters when an edge hits tile.', 'Letak panel kaca rata di atas sesuatu yang lembut. Kaca terbaja berkecai apabila tepinya terkena jubin.'),
    explain: [
      { h: t('What a standoff does', 'Fungsi standoff'), b: t('It is a small brass post. It holds the board a few millimetres above the metal tray, so the solder points on the back never touch it.', 'Ia tiang loyang kecil. Ia memegang papan beberapa milimeter di atas dulang logam, supaya titik pateri di belakang tidak menyentuhnya.') },
      { h: t('Too many is as bad as too few', 'Terlalu banyak sama buruk dengan terlalu sedikit'), b: t('A standoff where the board has no hole presses on live tracks. That is a short circuit waiting to happen.', 'Standoff di tempat papan tiada lubang menekan trek hidup. Itu boleh menyebabkan litar pintas.') },
    ],
    tasks: [
      { id: 'place', label: t('Put the case on the bench', 'Letak casis di atas meja'), part: 'frame-mid', at: { slot: 'case' }, done: (b) => !!b.slots.case, solve: [{ type: 'install', slot: 'case', id: 'frame-mid' }] },
      { id: 'panel', label: t('Take the side panel off', 'Tanggalkan panel sisi'), at: { slot: 'case' }, done: (b) => !!b.slots.case && (!b.sidePanel || b.boardInCase), solve: [{ type: 'sidePanel', on: false }], button: t('Take the side panel off', 'Tanggalkan panel sisi') },
      { id: 'q-form', label: t('Match the board size', 'Padankan saiz papan'), help: t('The board is ATX, 305 by 244 mm. What should the case support?', 'Papan ialah ATX, 305 kali 244 mm. Apa yang perlu disokong oleh casis?'), ask: [
        o(true, 'ATX', 'ATX', 'The tray has a hole for every mounting point.', 'Dulang mempunyai lubang untuk setiap titik pemasangan.'),
        o(false, 'Mini-ITX only', 'Mini-ITX sahaja', 'An ATX board is almost twice as long.', 'Papan ATX hampir dua kali lebih panjang.'),
        o(false, 'It does not matter', 'Tidak penting', 'Form factor decides where the holes and slots are.', 'Faktor bentuk menentukan kedudukan lubang dan slot.')] },
      { id: 'standoffs', label: t('Fit the standoffs', 'Pasang standoff'), help: t('Choose the layout. Every board hole gets one, and nothing else does.', 'Pilih susunan. Setiap lubang papan mendapat satu, dan tidak lebih.'), at: { slot: 'case' }, done: (b) => b.standoffs === 'correct', solve: [{ type: 'standoffs', value: 'correct' }] },
      { id: 'covers', label: t('Remove two slot covers', 'Tanggalkan dua penutup slot'), help: t('They line up with the graphics card you will fit later.', 'Ia sejajar dengan kad grafik yang akan dipasang nanti.'), at: { slot: 'case' }, done: (b) => b.slotCoversOpen, solve: [{ type: 'slotCovers' }] },
      { id: 'shield', label: t('Clip in the I/O shield', 'Pasang pelindung I/O'), help: t('From the inside, until all four corners click.', 'Dari dalam, sehingga keempat-empat sudut berbunyi klik.'), at: { slot: 'case' }, done: (b) => b.ioShield, solve: [{ type: 'ioShield' }] },
    ],
    mistakes: [
      { what: t('Standoffs missing or in the wrong holes', 'Standoff tiada atau di lubang yang salah'), result: t('The board can touch the tray and short out. The simulator will not let you power on.', 'Papan boleh menyentuh dulang dan terpintas. Simulator tidak membenarkan anda menghidupkannya.'), fault: 'short-risk' },
      { what: t('Forgetting the I/O shield', 'Terlupa pelindung I/O'), result: t('You have to take the whole board out again to fit it.', 'Anda perlu mengeluarkan seluruh papan semula untuk memasangnya.') },
    ],
  },
  {
    id: 'board', title: t('Motherboard installation', 'Pemasangan papan induk'), lesson: 'motherboard-tour',
    objective: t('Lower the board onto its standoffs and fasten it without strain.', 'Turunkan papan ke atas standoff dan kemaskan tanpa tegangan.'),
    tools: [SCREWDRIVER], safety: t('Lift the board by its edges or by the cooler base, never by a memory module.', 'Angkat papan pada tepinya atau tapak penyejuk, jangan pada modul memori.'),
    explain: [
      { h: t('Two jobs at once', 'Dua tugas serentak'), b: t('The screws hold the board still, and they also connect its earth points to the case. The standoffs keep everything else apart.', 'Skru memegang papan dan menyambungkan titik buminya ke casis. Standoff memisahkan semua yang lain.') },
      { h: t('Snug, not tight', 'Kemas, bukan ketat'), b: t('Start every screw loosely, then tighten in a cross pattern. Stop when it meets resistance.', 'Mulakan setiap skru dengan longgar, kemudian ketatkan secara bersilang. Berhenti apabila terasa rintangan.') },
    ],
    tasks: [
      { id: 'mount', label: t('Lower the board into the case', 'Turunkan papan ke dalam casis'), help: t('Tilt it so the rear ports go through the I/O shield first. Then line the holes up with the standoffs.', 'Condongkan supaya port belakang melalui pelindung I/O dahulu. Kemudian sejajarkan lubang dengan standoff.'), part: 'aurora-b650', at: { slot: 'motherboard' }, done: (b) => b.boardInCase, solve: [{ type: 'install', slot: 'motherboard', id: 'aurora-b650', place: 'bench' }, { type: 'mount' }] },
      { id: 'q-screw', label: t('Decide how tight is right', 'Tentukan tahap ketatan'), ask: [
        o(false, 'As tight as you can turn them', 'Seketat yang boleh', 'That cracks the board around the holes.', 'Itu meretakkan papan di sekeliling lubang.'),
        o(true, 'Until they stop, then no further', 'Sehingga berhenti, kemudian jangan teruskan', 'Snug screws hold the board without bending it.', 'Skru yang kemas memegang papan tanpa melenturkannya.'),
        o(false, 'One screw in the middle is enough', 'Satu skru di tengah sudah cukup', 'The board flexes when you plug cables in.', 'Papan melentur apabila kabel dipalam.')] },
      { id: 'screws', label: t('Fasten all nine screws', 'Pasang kesemua sembilan skru'), at: { slot: 'motherboard' }, tool: 'screws', done: (b) => b.boardInCase && secured(b, 'motherboard'), solve: [{ type: 'secure', slot: 'motherboard' }] },
    ],
    mistakes: [
      { what: t('Rear ports not aligned', 'Port belakang tidak sejajar'), result: t('Plugs do not fit, and the board sits under tension.', 'Palam tidak muat, dan papan berada dalam tegangan.') },
      { what: t('A loose screw under the board', 'Skru longgar di bawah papan'), result: t('It can short the board. Count your screws.', 'Ia boleh memintas papan. Kira skru anda.'), fault: 'short-risk' },
    ],
  },
  {
    id: 'psu', title: t('Power supply', 'Bekalan kuasa'), lesson: 'psu',
    objective: t('Choose enough power and mount the unit so it can breathe.', 'Pilih kuasa yang mencukupi dan pasang unit supaya ia boleh bernafas.'),
    tools: [SCREWDRIVER], safety: t('Never open the unit, even when it is unplugged.', 'Jangan buka unit, walaupun sudah dicabut.'),
    explain: [
      { h: t('Headroom', 'Ruang lebihan'), b: t('This build peaks at an estimated 260 W. A 650 W unit runs quietly in the middle of its range and leaves room for a bigger card. These are estimates for learning.', 'Binaan ini memuncak pada anggaran 260 W. Unit 650 W berjalan senyap di tengah julatnya dan memberi ruang untuk kad lebih besar. Ini anggaran untuk pembelajaran.') },
      { h: t('Modular cables', 'Kabel modular'), b: t('Only use the cables that came with this exact unit. The plugs look the same across brands, but the wiring behind them does not.', 'Gunakan hanya kabel yang datang dengan unit ini. Palam nampak sama antara jenama, tetapi pendawaiannya berbeza.') },
    ],
    tasks: [
      { id: 'q-watts', label: t('Choose the rating', 'Pilih kadaran'), help: t('Estimated peak draw is about 260 W.', 'Anggaran kuasa puncak kira-kira 260 W.'), ask: [
        o(false, '350 W', '350 W', 'It would run, with little room for spikes or upgrades.', 'Ia boleh berjalan, dengan sedikit ruang untuk lonjakan atau naik taraf.'),
        o(true, '650 W', '650 W', 'Comfortable headroom, and it has the connectors this build needs.', 'Ruang lebihan yang selesa, dan ada penyambung yang diperlukan.'),
        o(false, '1200 W', '1200 W', 'It works. You would pay for power this build never uses.', 'Ia berfungsi. Anda membayar untuk kuasa yang tidak digunakan.')] },
      { id: 'q-fan', label: t('Choose which way the fan faces', 'Pilih arah kipas'), help: t('This case has a filtered vent in its floor.', 'Casis ini mempunyai bukaan bertapis di lantainya.'), ask: [
        o(true, 'Down, toward the vent', 'Ke bawah, menghadap bukaan', 'It draws cool air from outside the case.', 'Ia menarik udara sejuk dari luar casis.'),
        o(false, 'Up, toward the shroud', 'Ke atas, menghadap penutup', 'The shroud blocks it, and the unit runs hot.', 'Penutup menghalangnya, dan unit menjadi panas.')] },
      { id: 'place', label: t('Slide the unit into its bay', 'Masukkan unit ke ruangnya'), part: 'volt-650', at: { slot: 'psu' }, done: (b) => !!b.slots.psu, solve: [{ type: 'install', slot: 'psu', id: 'volt-650', turns: 0 }] },
      { id: 'vent', label: t('Check that the fan faces the vent', 'Pastikan kipas menghadap bukaan'), at: { slot: 'psu' }, done: (b) => !!b.slots.psu && !b.psuFanBlocked, solve: [{ type: 'psuFan', blocked: false }] },
      { id: 'screws', label: t('Fasten the four rear screws', 'Pasang empat skru belakang'), at: { slot: 'psu' }, tool: 'screws', done: (b) => secured(b, 'psu'), solve: [{ type: 'secure', slot: 'psu' }] },
    ],
    mistakes: [
      { what: t('Not enough power', 'Kuasa tidak mencukupi'), result: t('Fine on the desktop, then it switches off under load.', 'Baik pada desktop, kemudian terpadam semasa beban.'), fault: 'psu-weak' },
      { what: t('Cables from another unit', 'Kabel dari unit lain'), result: t('Wrong voltages can destroy drives and boards.', 'Voltan salah boleh memusnahkan pemacu dan papan.'), fault: 'foreign-cables' },
      { what: t('Fan against the shroud', 'Kipas menghadap penutup'), result: t('The unit overheats and may shut down.', 'Unit terlalu panas dan mungkin terpadam.'), fault: 'psu-vent' },
    ],
  },
  {
    id: 'power', title: t('Motherboard power', 'Kuasa papan induk'), lesson: 'power-connectors',
    objective: t('Connect both power cables the motherboard needs.', 'Sambung kedua-dua kabel kuasa yang diperlukan papan induk.'),
    tools: [HANDS], safety: t('If a plug does not go in, stop. The right one slides in and clicks.', 'Jika palam tidak masuk, berhenti. Yang betul akan masuk dan berbunyi klik.'),
    explain: [
      { h: t('Two cables, two jobs', 'Dua kabel, dua tugas'), b: t('The 24-pin cable feeds the board, its chips and its slots. The 8-pin EPS cable feeds only the CPU, through the regulators beside the socket.', 'Kabel 24-pin membekalkan papan, cip dan slotnya. Kabel EPS 8-pin hanya membekalkan CPU, melalui pengatur di sebelah soket.') },
      { h: t('EPS is not PCIe', 'EPS bukan PCIe'), b: t('Both have eight pins. Their keying differs, and the 12 V and earth sides are swapped. Read the word on the plug: CPU or PCIe.', 'Kedua-duanya ada lapan pin. Bentuk kuncinya berbeza, dan sisi 12 V dan bumi terbalik. Baca tulisan pada palam: CPU atau PCIe.') },
    ],
    tasks: [
      cable('atx24', t('Connect the 24-pin ATX cable', 'Sambung kabel ATX 24-pin'), t('It goes to the right edge of the board. Support the edge and push until the latch clicks.', 'Ia ke tepi kanan papan. Sokong tepi dan tolak sehingga selak berbunyi klik.')),
      { id: 'q-eps', label: t('Tell the 8-pin plugs apart', 'Bezakan palam 8-pin'), help: t('Two cables in the bag have eight pins. Which one powers the CPU?', 'Dua kabel dalam beg mempunyai lapan pin. Yang mana untuk CPU?'), ask: [
        o(true, 'Marked CPU, splits into 4 + 4', 'Bertanda CPU, terbahagi 4 + 4', 'That is EPS.', 'Itu EPS.'),
        o(false, 'Marked PCIe, splits into 6 + 2', 'Bertanda PCIe, terbahagi 6 + 2', 'That is for graphics cards.', 'Itu untuk kad grafik.')] },
      { ...cable('eps1', t('Connect CPU power', 'Sambung kuasa CPU'), t('Top left corner of the board. Choose the cable by its label.', 'Sudut kiri atas papan. Pilih kabel mengikut labelnya.')), solve: [{ type: 'connect', cable: 'eps1', with: 'eps' }] },
    ],
    mistakes: [
      { what: t('CPU power forgotten', 'Kuasa CPU terlupa'), result: t('On this board the fans spin, the CPU light stays on, and there is no picture.', 'Pada papan ini kipas berpusing, lampu CPU kekal menyala, dan tiada paparan.'), fault: 'eps' },
      { what: t('24-pin not connected', '24-pin tidak disambung'), result: t('No standby light and no reaction to the button.', 'Tiada lampu siap sedia dan tiada tindak balas kepada butang.'), fault: 'atx24' },
      { what: t('PCIe cable forced into the CPU socket', 'Kabel PCIe dipaksa ke penyambung CPU'), result: t('A direct short that can destroy the board.', 'Litar pintas terus yang boleh memusnahkan papan.'), fault: 'eps-wrong' },
    ],
  },
  {
    id: 'gpu', title: t('Graphics card', 'Kad grafik'), lesson: 'pcie',
    objective: t('Seat the card in the first slot, fasten it and give it power.', 'Pasang kad pada slot pertama, kemaskan dan bekalkan kuasa.'),
    tools: [SCREWDRIVER], safety: t('Hold the card until its screws are in. Its weight can damage the slot.', 'Pegang kad sehingga skru dipasang. Beratnya boleh merosakkan slot.'),
    explain: [
      { h: t('Why the top slot', 'Mengapa slot atas'), b: t('It has 16 lanes wired straight to the CPU. The lower slot has 4 and runs through the chipset.', 'Ia mempunyai 16 lorong terus ke CPU. Slot bawah mempunyai 4 dan melalui set cip.') },
      { h: t('Slot power and cable power', 'Kuasa slot dan kuasa kabel'), b: t('The slot supplies up to 75 W. This card can draw about 115 W, so the rest comes through an 8-pin cable.', 'Slot membekalkan sehingga 75 W. Kad ini boleh menggunakan kira-kira 115 W, jadi selebihnya melalui kabel 8-pin.') },
    ],
    tasks: [
      { id: 'q-clear', label: t('Check the clearance', 'Semak ruang'), help: t('The card is 245 mm long. The case allows 360 mm.', 'Kad ini 245 mm panjang. Casis membenarkan 360 mm.'), ask: [
        o(true, 'It fits, with 115 mm to spare', 'Ia muat, dengan baki 115 mm', '360 minus 245.', '360 tolak 245.'),
        o(false, 'It does not fit', 'Ia tidak muat', 'The card is shorter than the limit.', 'Kad lebih pendek daripada had.')] },
      { id: 'covers', label: t('Clear the slot covers', 'Tanggalkan penutup slot'), at: { slot: 'pcie1' }, done: (b) => b.slotCoversOpen, solve: [{ type: 'slotCovers' }] },
      { id: 'place', label: t('Line the card up with the slot', 'Sejajarkan kad dengan slot'), part: 'vantage-g5', at: { slot: 'pcie1' }, done: (b) => !!b.slots.pcie1, solve: [{ type: 'install', slot: 'pcie1', id: 'vantage-g5', turns: 0 }] },
      { id: 'press', label: t('Press it in and fasten the bracket', 'Tekan masuk dan pasang pendakap'), help: t('Push until the latch at the end of the slot clicks. Then add the two screws.', 'Tolak sehingga selak di hujung slot berbunyi klik. Kemudian pasang dua skru.'), at: { slot: 'pcie1' }, done: (b) => secured(b, 'pcie1'), solve: [{ type: 'secure', slot: 'pcie1' }] },
      { ...cable('gpuPower', t('Connect graphics power', 'Sambung kuasa grafik'), t('This time you want the plug marked PCIe.', 'Kali ini anda perlukan palam bertanda PCIe.')), solve: [{ type: 'connect', cable: 'gpuPower', with: 'pcie' }] },
    ],
    mistakes: [
      { what: t('Card not fully seated', 'Kad tidak masuk sepenuhnya'), result: t('The VGA light comes on and there is no picture.', 'Lampu VGA menyala dan tiada paparan.'), fault: 'gpu-unseated' },
      { what: t('Power cable missing', 'Kabel kuasa tiada'), result: t('The card refuses to start.', 'Kad enggan bermula.'), fault: 'gpu-power' },
      { what: t('No card, and a CPU without graphics', 'Tiada kad, dan CPU tanpa grafik'), result: t('No picture. A CPU with integrated graphics can use the motherboard output instead.', 'Tiada paparan. CPU dengan grafik bersepadu boleh menggunakan output papan induk.'), fault: 'no-graphics' },
    ],
  },
  {
    id: 'sata', title: t('SATA drives', 'Pemacu SATA'), lesson: 'storage-interfaces',
    objective: t('Mount a second drive and give it both of its cables.', 'Pasang pemacu kedua dan sambungkan kedua-dua kabelnya.'),
    tools: [SCREWDRIVER], safety: t('SATA power plugs crack when they are pulled sideways. Pull straight.', 'Palam kuasa SATA retak apabila ditarik ke sisi. Tarik lurus.'),
    explain: [{ h: t('One for data, one for power', 'Satu untuk data, satu untuk kuasa'), b: t('The narrow 7-pin cable carries data to the board. The wide 15-pin plug brings power from the power supply. A drive needs both. An M.2 drive gets both through its slot.', 'Kabel 7-pin yang sempit membawa data ke papan. Palam 15-pin yang lebar membawa kuasa dari bekalan kuasa. Pemacu memerlukan kedua-duanya. Pemacu M.2 mendapat kedua-duanya melalui slot.') }],
    tasks: [
      { id: 'place', label: t('Put the SSD on its mount', 'Letak SSD pada tempatnya'), part: 'ssd-500', at: { slot: 'bay1' }, done: (b) => !!b.slots.bay1, solve: [{ type: 'install', slot: 'bay1', id: 'ssd-500' }] },
      { id: 'screws', label: t('Fasten the drive', 'Kemaskan pemacu'), at: { slot: 'bay1' }, done: (b) => secured(b, 'bay1'), solve: [{ type: 'secure', slot: 'bay1' }] },
      cable('sataData1', t('Connect SATA data to the board', 'Sambung data SATA ke papan'), t('The L-shaped key only fits one way.', 'Kunci berbentuk L hanya muat satu arah.')),
      cable('sataPower1', t('Connect SATA power', 'Sambung kuasa SATA'), t('From the power supply.', 'Dari bekalan kuasa.')),
    ],
    mistakes: [
      { what: t('Data cable missing', 'Kabel data tiada'), result: t('The drive gets warm, but the BIOS does not list it.', 'Pemacu menjadi suam, tetapi BIOS tidak menyenaraikannya.'), fault: 'sata-data' },
      { what: t('Power cable missing', 'Kabel kuasa tiada'), result: t('The drive stays cold and silent.', 'Pemacu kekal sejuk dan senyap.'), fault: 'sata-power' },
    ],
  },
  {
    id: 'fans', title: t('Case fans', 'Kipas casis'), lesson: 'airflow',
    objective: t('Give air a clear path in at the front and out at the back.', 'Beri udara laluan masuk di hadapan dan keluar di belakang.'),
    tools: [SCREWDRIVER], safety: t('Keep loose cables away from the blades.', 'Jauhkan kabel longgar daripada bilah.'),
    explain: [
      { h: t('Read the frame', 'Baca bingkai'), b: t('Air leaves on the side with the crossbars. Many fans also have two small arrows moulded into the frame.', 'Udara keluar pada sisi yang mempunyai palang. Banyak kipas juga mempunyai dua anak panah kecil pada bingkai.') },
      { h: t('Not required for POST', 'Tidak diperlukan untuk POST'), b: t('The computer starts without case fans. It runs hotter under a long load, so the effect shows up later.', 'Komputer bermula tanpa kipas casis. Ia lebih panas semasa beban lama, jadi kesannya muncul kemudian.') },
    ],
    tasks: [
      { id: 'front1', label: t('Fit the upper front fan', 'Pasang kipas depan atas'), part: 'breeze-fan-120', at: { slot: 'fanFront1' }, done: (b) => !!b.slots.fanFront1, solve: [{ type: 'install', slot: 'fanFront1', id: 'breeze-fan-120' }] },
      { id: 'front2', label: t('Fit the lower front fan', 'Pasang kipas depan bawah'), part: 'breeze-fan-120', at: { slot: 'fanFront2' }, done: (b) => !!b.slots.fanFront2, solve: [{ type: 'install', slot: 'fanFront2', id: 'breeze-fan-120' }] },
      { id: 'rear', label: t('Fit the rear fan', 'Pasang kipas belakang'), part: 'breeze-fan-120', at: { slot: 'fanRear' }, done: (b) => !!b.slots.fanRear, solve: [{ type: 'install', slot: 'fanRear', id: 'breeze-fan-120' }] },
      { id: 'screws', label: t('Fasten all three fans', 'Kemaskan ketiga-tiga kipas'), done: (b) => secured(b, 'fanFront1', 'fanFront2', 'fanRear'), solve: [{ type: 'secure', slot: 'fanFront1' }, { type: 'secure', slot: 'fanFront2' }, { type: 'secure', slot: 'fanRear' }], button: t('Tighten the fan screws', 'Ketatkan skru kipas') },
      { id: 'q-dir', label: t('Plan the airflow', 'Rancang aliran udara'), help: t('Which arrangement moves air through the case?', 'Susunan mana menggerakkan udara melalui casis?'), ask: [
        o(true, 'Front fans pull in, rear fan pushes out', 'Kipas depan menarik masuk, kipas belakang menolak keluar', 'Cool air passes the graphics card and the CPU cooler on its way out.', 'Udara sejuk melalui kad grafik dan penyejuk CPU sebelum keluar.'),
        o(false, 'All three push out', 'Ketiga-tiganya menolak keluar', 'Air then enters through unfiltered gaps and brings dust.', 'Udara masuk melalui celah tanpa penapis dan membawa habuk.'),
        o(false, 'Front and rear both pull in', 'Depan dan belakang menarik masuk', 'Hot air has nowhere to go.', 'Udara panas tiada jalan keluar.')] },
      { id: 'wires', label: t('Connect each fan to a SYS_FAN header', 'Sambung setiap kipas ke pengepala SYS_FAN'), at: { cable: 'fanFront1' }, done: (b) => on(b, 'fanFront1', 'fanFront2', 'fanRear'), solve: [{ type: 'connect', cable: 'fanFront1' }, { type: 'connect', cable: 'fanFront2' }, { type: 'connect', cable: 'fanRear' }], button: t('Connect the three fan cables', 'Sambung tiga kabel kipas') },
      { id: 'dir', label: t('Check that air goes in at the front and out at the back', 'Pastikan udara masuk di hadapan dan keluar di belakang'), help: t('Turn on “Show airflow” in the view tools to see the path.', 'Hidupkan “Tunjuk aliran udara” dalam alat paparan untuk melihat laluannya.'), done: (b) => FAN_SLOTS.every((f) => !b.slots[f] || b.fanDirection[f] === (f.startsWith('fanFront') ? 'intake' : 'exhaust')) && !!b.slots.fanRear, solve: [] },
    ],
    mistakes: [
      { what: t('Fans not connected', 'Kipas tidak disambung'), result: t('It boots, then warms up during long loads.', 'Ia but, kemudian menjadi panas semasa beban lama.'), fault: 'airflow' },
      { what: t('Filters blocked with dust', 'Penapis tersumbat habuk'), result: t('Louder fans and lower performance.', 'Kipas lebih bising dan prestasi lebih rendah.'), fault: 'dust' },
    ],
  },
  {
    id: 'front', title: t('Front panel connections', 'Sambungan panel hadapan'), lesson: 'motherboard-tour',
    objective: t('Put four small leads on the right pins, then connect the front ports.', 'Letak empat wayar kecil pada pin yang betul, kemudian sambung port hadapan.'),
    tools: [t('The motherboard manual', 'Manual papan induk'), t('A small torch', 'Lampu suluh kecil')], safety: t('USB 3 pins bend easily. Line up the key before you push.', 'Pin USB 3 mudah bengkok. Sejajarkan kunci sebelum menolak.'),
    explain: [
      { h: t('Switches have no direction, lights do', 'Suis tiada arah, lampu ada'), b: t('A switch just closes a circuit, so either way round works. An LED only lights when its positive wire is on the positive pin. Reversed, it stays dark and nothing is harmed.', 'Suis hanya melengkapkan litar, jadi mana-mana arah berfungsi. LED hanya menyala apabila wayar positif berada pada pin positif. Jika terbalik, ia gelap dan tiada apa yang rosak.') },
      { h: t('What stops a boot and what does not', 'Apa yang menghalang but dan apa yang tidak'), b: t('Without the power switch lead, the button does nothing. Without the USB or audio cable, the computer starts normally and only those ports are dead.', 'Tanpa wayar suis kuasa, butang tidak berfungsi. Tanpa kabel USB atau audio, komputer bermula seperti biasa dan hanya port itu tidak berfungsi.') },
    ],
    tasks: [
      cable('fpPower', t('Connect the power switch', 'Sambung suis kuasa'), t('Choose POWER SW, then the pins marked PWR SW.', 'Pilih POWER SW, kemudian pin bertanda PWR SW.')),
      cable('fpReset', t('Connect the reset switch', 'Sambung suis set semula'), t('Bottom row, next to the empty corner.', 'Baris bawah, di sebelah sudut kosong.')),
      cable('fpPowerLed', t('Connect the power LED', 'Sambung LED kuasa'), t('The coloured wire goes to plus.', 'Wayar berwarna ke positif.')),
      cable('fpHddLed', t('Connect the drive activity LED', 'Sambung LED aktiviti pemacu'), t('Polarity matters here too.', 'Kekutuban juga penting di sini.')),
      cable('usb3', t('Connect front USB', 'Sambung USB hadapan'), t('The wide plug has 19 holes and one key.', 'Palam lebar mempunyai 19 lubang dan satu kunci.')),
      cable('usbC', t('Connect front USB-C', 'Sambung USB-C hadapan'), t('A small metal-edged plug. Only some boards have this header.', 'Palam kecil bertepi logam. Hanya sesetengah papan mempunyai pengepala ini.')),
      cable('hdAudio', t('Connect front audio', 'Sambung audio hadapan'), t('Bottom left of the board, marked HD_AUDIO.', 'Bahagian bawah kiri papan, bertanda HD_AUDIO.')),
    ],
    mistakes: [
      { what: t('Power switch lead missing or misplaced', 'Wayar suis kuasa tiada atau salah tempat'), result: t('The standby light is on, but the button does nothing.', 'Lampu siap sedia menyala, tetapi butang tidak berfungsi.'), fault: 'fp-power' },
      { what: t('LED reversed', 'LED terbalik'), result: t('The light stays off. The computer works.', 'Lampu tidak menyala. Komputer berfungsi.'), fault: 'led-reversed' },
      { what: t('USB cable forgotten', 'Kabel USB terlupa'), result: t('Front USB ports are dead. The computer still boots.', 'Port USB hadapan tidak berfungsi. Komputer masih but.'), fault: 'front-usb' },
    ],
  },
  {
    id: 'cables', title: t('Cable management', 'Pengurusan kabel'), lesson: 'airflow',
    objective: t('Route cables behind the tray and reach a score of at least 80.', 'Susun kabel di belakang dulang dan capai skor sekurang-kurangnya 80.'),
    tools: [t('Cable ties', 'Pengikat kabel'), t('Side cutters', 'Pemotong sisi')], safety: t('Leave a gentle curve at every connector. A cable under tension works loose.', 'Tinggalkan lengkung lembut pada setiap penyambung. Kabel yang tegang akan longgar.'),
    explain: [{ h: t('What good routing gives you', 'Manfaat susunan yang baik'), b: t('Fans keep their clearance, air passes the hot parts, and the side panel closes without pressing on a connector. The next repair is easier too.', 'Kipas kekal bebas, udara melalui bahagian panas, dan panel sisi tertutup tanpa menekan penyambung. Pembaikan seterusnya juga lebih mudah.') }],
    tasks: [
      { id: 'heavy', label: t('Route the heavy power cables first', 'Susun kabel kuasa berat dahulu'), help: t('The 24-pin, CPU and graphics cables. Loose, they can reach the fan blades.', 'Kabel 24-pin, CPU dan grafik. Jika longgar, ia boleh mencapai bilah kipas.'), at: { cable: 'atx24' }, done: (b) => HEAVY.every((c) => b.cables[c] !== 'on' || b.routed.includes(c)) && on(b, 'atx24'), solve: HEAVY.map((c) => ({ type: 'route' as const, cable: c, on: true })), button: t('Route the power cables behind the tray', 'Susun kabel kuasa di belakang dulang') },
      { id: 'rest', label: t('Route the remaining cables', 'Susun kabel selebihnya'), help: t('Choose a cable, then the opening closest to its connector. You can also drag it there.', 'Pilih kabel, kemudian bukaan yang paling hampir dengan penyambungnya. Anda juga boleh menyeretnya.'), tool: 'cables', at: { cable: 'hdAudio' }, done: (b) => on(b, 'atx24') && inside(b).every((c) => b.routed.includes(c)), solve: connectors.filter((c) => c.inCase).map((c) => ({ type: 'route' as const, cable: c.id, on: true })), button: t('Route the thin cables', 'Susun kabel nipis') },
      { id: 'ties', label: t('Tie the bundles down', 'Ikat berkas kabel'), help: t('Fasten a tie at each of the four points on the tray.', 'Pasang pengikat pada setiap satu daripada empat titik di dulang.'), tool: 'cables', done: (b) => b.cableTies, solve: [{ type: 'cableTies', on: true }], button: t('Fit the cable ties', 'Pasang pengikat kabel') },
      { id: 'score', label: t('Reach a routing score of 80', 'Capai skor susunan 80'), done: (b) => cableScore(b).score >= 80, solve: [] },
    ],
    mistakes: [{ what: t('Cable resting on a fan', 'Kabel terkena kipas'), result: t('Noise, a stopped fan, and heat.', 'Bunyi bising, kipas berhenti, dan panas.'), fault: 'airflow' }, { what: t('Sharp bend at a connector', 'Lengkung tajam pada penyambung'), result: t('The plug tilts, contact gets worse and the connector can overheat.', 'Palam condong, sentuhan menjadi lemah dan penyambung boleh terlalu panas.') }],
  },
  {
    id: 'external', title: t('External connections', 'Sambungan luaran'), lesson: 'display-connections',
    objective: t('Connect the desk and tell apart three kinds of “it does not work”.', 'Sambung peralatan meja dan bezakan tiga jenis “ia tidak berfungsi”.'),
    tools: [HANDS], safety: t('Connect mains power last.', 'Sambung kuasa utama paling akhir.'),
    explain: [{ h: t('Three different problems', 'Tiga masalah berbeza'), b: t('No lights at all means no power. Lights and fans without a picture can mean a failed self-test. If the computer sounds normal, it may be running and only the display path is wrong.', 'Tiada lampu langsung bermaksud tiada kuasa. Lampu dan kipas tanpa paparan mungkin bermaksud ujian kendiri gagal. Jika komputer berbunyi normal, ia mungkin berjalan dan hanya laluan paparan yang salah.') }],
    tasks: [
      { id: 'monitor', label: t('Place the monitor', 'Letak monitor'), part: 'monitor-27', at: { slot: 'monitor' }, done: (b) => !!b.slots.monitor, solve: [{ type: 'install', slot: 'monitor', id: 'monitor-27' }] },
      { id: 'keyboard', label: t('Place the keyboard', 'Letak papan kekunci'), part: 'keyboard-tkl', at: { slot: 'keyboard' }, done: (b) => !!b.slots.keyboard, solve: [{ type: 'install', slot: 'keyboard', id: 'keyboard-tkl' }] },
      { id: 'mouse', label: t('Place the mouse', 'Letak tetikus'), part: 'mouse-wired', at: { slot: 'mouse' }, done: (b) => !!b.slots.mouse, solve: [{ type: 'install', slot: 'mouse', id: 'mouse-wired' }] },
      { id: 'usb', label: t('Plug the keyboard and mouse into rear USB', 'Palam papan kekunci dan tetikus ke USB belakang'), at: { cable: 'keyboard' }, done: (b) => on(b, 'keyboard', 'mouse'), solve: [{ type: 'connect', cable: 'keyboard' }, { type: 'connect', cable: 'mouse' }], button: t('Plug both into rear USB', 'Palam kedua-duanya ke USB belakang') },
      { id: 'display', label: t('Connect the monitor to the active output', 'Sambung monitor ke output yang aktif'), help: t('Choose carefully. With a graphics card installed, the picture comes from the card.', 'Pilih dengan teliti. Dengan kad grafik dipasang, gambar datang dari kad itu.'), at: { cable: 'display' }, done: (b) => on(b, 'display') && b.displayTo === (b.slots.pcie1 ? 'gpu' : 'motherboard') && b.monitorInput === b.displayCable, solve: [{ type: 'connect', cable: 'display', to: 'gpu' }] },
      cable('monitorPower', t('Plug the monitor into the wall', 'Palam monitor ke dinding'), t('It has its own power cord.', 'Ia mempunyai kord kuasanya sendiri.')),
      cable('ac', t('Connect the power cord', 'Sambung kord kuasa'), t('Leave the switch off for now.', 'Biarkan suis dimatikan buat masa ini.')),
    ],
    mistakes: [
      { what: t('Monitor plugged into the motherboard', 'Monitor dipalam ke papan induk'), result: t('The computer runs, and the screen says “No signal”.', 'Komputer berjalan, dan skrin memaparkan “Tiada isyarat”.'), fault: 'display-port' },
      { what: t('Wrong monitor input', 'Input monitor salah'), result: t('The same message, with a different cause.', 'Mesej yang sama, dengan punca berbeza.'), fault: 'monitor-input' },
      { what: t('Power supply switch off', 'Suis bekalan kuasa dimatikan'), result: t('Nothing reacts at all.', 'Tiada apa yang bertindak balas.'), fault: 'psu-switch' },
    ],
  },
  {
    id: 'inspect', title: t('Pre-boot inspection', 'Pemeriksaan sebelum but'), lesson: 'pre-boot-check',
    objective: t('Check everything once, then press the button with confidence.', 'Semak semuanya sekali, kemudian tekan butang dengan yakin.'),
    tools: [t('The checklist on this page', 'Senarai semak pada halaman ini')], safety: t('If you smell burning or hear clicking, switch off at the power supply first and look later.', 'Jika anda terhidu bau hangit atau terdengar bunyi klik, matikan bekalan kuasa dahulu dan periksa kemudian.'),
    explain: [{ h: t('A first start is slow', 'Permulaan pertama perlahan'), b: t('The board trains its memory the first time, so the screen can stay dark for a while. On real DDR5 systems that can take several minutes.', 'Papan melatih memorinya pada kali pertama, jadi skrin boleh gelap seketika. Pada sistem DDR5 sebenar, ini boleh mengambil beberapa minit.') }],
    tasks: [
      { id: 'panel', label: t('Close the side panel', 'Tutup panel sisi'), at: { slot: 'case' }, done: (b) => b.sidePanel, solve: [{ type: 'sidePanel', on: true }], button: t('Close the side panel', 'Tutup panel sisi') },
      { id: 'walk', label: t('Look over the whole computer', 'Periksa keseluruhan komputer'), help: t('Go through each area and decide for yourself before you compare.', 'Teliti setiap bahagian dan buat keputusan sendiri sebelum membandingkan.'), tool: 'inspect', done: (_b, r) => r.settled, solve: [] },
      { id: 'switch', label: t('Switch the power supply on', 'Hidupkan suis bekalan kuasa'), at: { slot: 'psu' }, done: (b) => b.psuSwitch, solve: [{ type: 'psuSwitch', on: true }], button: t('Switch the power supply on', 'Hidupkan suis bekalan kuasa') },
      { id: 'press', label: t('Press the power button', 'Tekan butang kuasa'), help: t('Watch the lights on the board. What do you expect from a drive that is brand new?', 'Perhatikan lampu pada papan. Apa yang anda jangka daripada pemacu yang baharu?'), power: true, done: (_b, r) => r.settled && (r.outcome === 'no-boot-device' || r.outcome === 'os') },
      { id: 'os', label: t('Install an operating system on the NVMe drive', 'Pasang sistem pengendalian pada pemacu NVMe'), help: t('POST passed, so the hardware works. A new drive is empty, and a computer needs a system to start. In real life you do this from a USB stick.', 'POST lulus, jadi perkakasan berfungsi. Pemacu baharu kosong, dan komputer memerlukan sistem untuk bermula. Dalam dunia sebenar, anda melakukannya dari pemacu USB.'), done: (b) => b.osOn.length > 0, solve: [{ type: 'installOs', slot: 'm2_1' }], button: t('Install the system', 'Pasang sistem') },
      { id: 'boot', label: t('Start the computer to the desktop', 'Mulakan komputer sehingga ke desktop'), help: t('Shut it down if it is still running, then press the button again.', 'Matikan jika masih berjalan, kemudian tekan butang sekali lagi.'), power: true, done: (_b, r) => r.goodBoots > 0 },
    ],
    mistakes: [
      { what: t('Assuming a new drive has a system on it', 'Menganggap pemacu baharu sudah ada sistem'), result: t('“No bootable device” on a perfectly healthy computer.', '“Tiada peranti boleh but” pada komputer yang sihat.'), fault: 'no-os' },
      { what: t('Switching off during memory training', 'Mematikan semasa latihan memori'), result: t('The board starts training again from zero. Give it time.', 'Papan memulakan latihan semula dari awal. Beri ia masa.') },
    ],
  },
];

export const getStage = (id: string) => stages.find((s) => s.id === id)!;
