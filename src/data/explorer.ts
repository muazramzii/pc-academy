import type { HardwareComponent, L } from '@/sim/types';
import { findPart, getPart } from './hardware';

type T = [string, string];
export type KindId = 'cpu' | 'motherboard' | 'ram' | 'gpu' | 'm2' | 'ssd' | 'hdd' | 'psu' | 'aircooler' | 'aio' | 'case' | 'fan' | 'monitor' | 'input';
export const FIELDS = ['what', 'does', 'why', 'talks', 'where', 'power', 'compat', 'mistakes', 'fails', 'fix', 'missing', 'need'] as const;
export type Field = (typeof FIELDS)[number];
export interface KindInfo { id: KindId; name: L; need: 'required' | 'depends' | 'optional'; parts: string[]; text: Record<Field, L>; advanced: L; lesson: string }

const l = ([en, ms]: T): L => ({ en, ms });
const kind = (id: KindId, name: T, need: KindInfo['need'], lesson: string, parts: string[], text: T[], advanced: T): KindInfo => ({ id, name: l(name), need, parts, lesson, text: Object.fromEntries(FIELDS.map((f, i) => [f, l(text[i])])) as Record<Field, L>, advanced: l(advanced) });

export const kinds: KindInfo[] = [
  kind('cpu', ['CPU', 'CPU'], 'required', 'processor', ['kestrel-5-760', 'kestrel-9-990x', 'kestrel-5-560g', 'kestrel-7-580x', 'meridian-i3-121f', 'meridian-i5-136k', 'meridian-i9-149k', 'meridian-u5-245'], [
    ['The central processing unit, a small package with billions of transistors under a metal lid.', 'Unit pemprosesan pusat, pakej kecil dengan berbilion transistor di bawah penutup logam.'],
    ['It carries out the instructions of every program and starts the rest of the computer.', 'Ia melaksanakan arahan setiap program dan memulakan bahagian lain komputer.'],
    ['Nothing runs without it. The firmware itself is a program that the CPU has to execute.', 'Tiada apa-apa berjalan tanpanya. Perisian tegar sendiri ialah program yang perlu dilaksanakan oleh CPU.'],
    ['Directly with memory and the main PCIe slot, and through the chipset with storage, USB and network.', 'Terus dengan memori dan slot PCIe utama, dan melalui cipset dengan storan, USB dan rangkaian.'],
    ['In the socket near the top of the motherboard, under the cooler.', 'Dalam soket berhampiran bahagian atas papan induk, di bawah penyejuk.'],
    ['From the 8-pin EPS cable. Regulators beside the socket turn 12 V into the roughly 1 V it uses.', 'Daripada kabel EPS 8-pin. Pengatur di sebelah soket menukar 12 V kepada kira-kira 1 V yang digunakannya.'],
    ['Same socket as the board, a firmware version that knows the CPU, and supported memory.', 'Soket yang sama dengan papan, versi perisian tegar yang mengenali CPU, dan memori yang disokong.'],
    ['Forcing it in the wrong orientation, touching the contacts, or closing the lever before it lies flat.', 'Memaksanya dalam orientasi salah, menyentuh sentuhan, atau menutup tuil sebelum ia rata.'],
    ['The CPU light stays on, there is no picture, or the computer restarts under load.', 'Lampu CPU kekal menyala, tiada gambar, atau komputer bermula semula semasa beban.'],
    ['Check the EPS cable, then the firmware version, then reseat the CPU and look for bent pins.', 'Semak kabel EPS, kemudian versi perisian tegar, kemudian pasang semula CPU dan periksa pin bengkok.'],
    ['Fans may spin, but the self-test stops at the first step and nothing appears on the screen.', 'Kipas mungkin berpusing, tetapi ujian kendiri berhenti pada langkah pertama dan tiada apa-apa di skrin.'],
    ['Mandatory in every computer.', 'Wajib dalam setiap komputer.'],
  ], ['LGA packages have flat pads and the pins sit in the socket. PGA packages carry the pins themselves. Peak package power can be far above the figure on the box, so size the cooler and the regulators for the peak.', 'Pakej LGA mempunyai pad rata dan pin berada dalam soket. Pakej PGA membawa pin sendiri. Kuasa puncak boleh jauh melebihi angka pada kotak, jadi pilih penyejuk dan pengatur untuk nilai puncak.']),

  kind('motherboard', ['Motherboard', 'Papan induk'], 'required', 'motherboard-tour', ['aurora-b650', 'aurora-b450m', 'aurora-b650i', 'summit-b760', 'summit-z790', 'summit-h610m', 'nova-z890'], [
    ['The large circuit board that every other part plugs into.', 'Papan litar besar tempat semua bahagian lain dipasang.'],
    ['It carries data and power between the parts and stores the firmware that starts the computer.', 'Ia membawa data dan kuasa antara bahagian serta menyimpan perisian tegar yang memulakan komputer.'],
    ['The parts have no other way to reach each other.', 'Bahagian lain tiada cara lain untuk berhubung.'],
    ['Through copper traces: memory lanes, PCIe lanes, SATA, USB and small control signals.', 'Melalui laluan kuprum: lorong memori, lorong PCIe, SATA, USB dan isyarat kawalan kecil.'],
    ['On brass standoffs inside the case, with its ports facing the rear opening.', 'Di atas penyangga loyang dalam casis, dengan port menghadap bukaan belakang.'],
    ['From the 24-pin ATX cable, plus one or two 8-pin EPS cables for the CPU.', 'Daripada kabel ATX 24-pin, serta satu atau dua kabel EPS 8-pin untuk CPU.'],
    ['CPU socket, memory generation, and a case with mounting points for its size.', 'Soket CPU, generasi memori, dan casis dengan titik pemasangan untuk saiznya.'],
    ['A forgotten I/O shield, a missing or extra standoff, or front panel wires on the wrong pins.', 'Perisai I/O terlupa, penyangga hilang atau berlebihan, atau wayar panel hadapan pada pin salah.'],
    ['No reaction at all, ports that stop working, or a self-test that stops at a different place each time.', 'Tiada tindak balas, port berhenti berfungsi, atau ujian kendiri berhenti di tempat berbeza setiap kali.'],
    ['Start with a minimal setup: CPU, cooler, one memory module and power. Add one part at a time.', 'Mulakan dengan persediaan minimum: CPU, penyejuk, satu modul memori dan kuasa. Tambah satu bahagian pada satu masa.'],
    ['There is nothing to connect the parts to, so the computer cannot exist.', 'Tiada tempat untuk menyambung bahagian, jadi komputer tidak boleh wujud.'],
    ['Mandatory in every computer.', 'Wajib dalam setiap komputer.'],
  ], ['The chipset shares one link to the CPU among SATA, USB and the lower slots. Some boards switch off SATA ports or halve a slot when a second M.2 drive is fitted, so read the lane table in the manual.', 'Cipset berkongsi satu pautan ke CPU untuk SATA, USB dan slot bawah. Sesetengah papan mematikan port SATA atau mengurangkan slot apabila pemacu M.2 kedua dipasang, jadi baca jadual lorong dalam manual.']),

  kind('ram', ['Memory', 'Memori'], 'required', 'ram-basics', ['ddr5-16-5600', 'ddr5-32-6000', 'ddr5-16-7600', 'ddr4-8-3200', 'ddr4-16-3600'], [
    ['Fast working memory on narrow modules, also called RAM.', 'Memori kerja pantas pada modul nipis, juga dipanggil RAM.'],
    ['It holds the programs and data that the CPU uses right now.', 'Ia menyimpan program dan data yang sedang digunakan oleh CPU.'],
    ['Drives are far too slow to feed a CPU directly.', 'Pemacu terlalu perlahan untuk membekalkan CPU secara terus.'],
    ['Straight to the memory controller in the CPU, over one or two channels.', 'Terus ke pengawal memori dalam CPU, melalui satu atau dua saluran.'],
    ['In the long slots beside the CPU. Two modules usually go in slots A2 and B2.', 'Dalam slot panjang di sebelah CPU. Dua modul biasanya dipasang pada slot A2 dan B2.'],
    ['Through the slot, about 1.1 V for DDR5 and 1.2 V for DDR4. It needs no cable.', 'Melalui slot, kira-kira 1.1 V untuk DDR5 dan 1.2 V untuk DDR4. Ia tidak memerlukan kabel.'],
    ['DDR generation must match the board. Speed depends on both the board and the CPU.', 'Generasi DDR mesti sepadan dengan papan. Kelajuan bergantung pada papan dan CPU.'],
    ['A module that is not clicked in at both ends, or two modules in the same channel.', 'Modul yang tidak berbunyi klik di kedua-dua hujung, atau dua modul dalam saluran yang sama.'],
    ['The DRAM light stays on, programs crash at random, or less memory is detected than fitted.', 'Lampu DRAM kekal menyala, program ranap secara rawak, atau memori dikesan kurang daripada yang dipasang.'],
    ['Reseat the modules, test one at a time in slot A2, and turn the memory profile off.', 'Pasang semula modul, uji satu demi satu dalam slot A2, dan matikan profil memori.'],
    ['Memory training fails and the computer never reaches the BIOS.', 'Latihan memori gagal dan komputer tidak sampai ke BIOS.'],
    ['Mandatory. One module is enough to start.', 'Wajib. Satu modul cukup untuk bermula.'],
  ], ['Rated speeds above the standard need an XMP or EXPO profile, which is overclocking. Real latency in nanoseconds is 2000 × CL ÷ MT/s, so a higher CL at a higher speed can still be quicker.', 'Kelajuan kadaran melebihi standard memerlukan profil XMP atau EXPO, iaitu overclocking. Kependaman sebenar dalam nanosaat ialah 2000 × CL ÷ MT/s, jadi CL lebih tinggi pada kelajuan lebih tinggi masih boleh lebih pantas.']),

  kind('gpu', ['Graphics card', 'Kad grafik'], 'depends', 'dgpu', ['vantage-g5', 'vantage-g3', 'vantage-g7', 'vantage-g9'], [
    ['A separate board with a graphics processor, its own memory and its own cooler.', 'Papan berasingan dengan pemproses grafik, memori sendiri dan penyejuk sendiri.'],
    ['It draws the picture and speeds up work that can be split into many small parts.', 'Ia melukis gambar dan mempercepat kerja yang boleh dipecahkan kepada banyak bahagian kecil.'],
    ['Games, 3D and video work need far more parallel power than a CPU has.', 'Permainan, 3D dan kerja video memerlukan lebih banyak kuasa selari daripada CPU.'],
    ['With the CPU over 16 PCIe lanes, and with the monitor through DisplayPort or HDMI.', 'Dengan CPU melalui 16 lorong PCIe, dan dengan monitor melalui DisplayPort atau HDMI.'],
    ['In the top long PCIe slot, screwed to the rear of the case.', 'Dalam slot PCIe panjang paling atas, diskru pada belakang casis.'],
    ['Up to 75 W from the slot. Larger cards add 8-pin or 12V-2x6 cables from the power supply.', 'Sehingga 75 W daripada slot. Kad lebih besar menambah kabel 8-pin atau 12V-2x6 daripada bekalan kuasa.'],
    ['Length and thickness against the case, and the right plugs and capacity in the power supply.', 'Panjang dan ketebalan berbanding casis, serta palam dan kapasiti yang betul pada bekalan kuasa.'],
    ['Leaving the power cable off, or plugging the monitor into the motherboard instead of the card.', 'Tidak menyambung kabel kuasa, atau memalam monitor ke papan induk dan bukan ke kad.'],
    ['The VGA light, no signal, coloured blocks on the screen, or crashes only in games.', 'Lampu VGA, tiada isyarat, blok berwarna pada skrin, atau ranap hanya dalam permainan.'],
    ['Reseat the card until the latch clicks, check its power cable, then try another slot or output.', 'Pasang semula kad sehingga selak berbunyi klik, semak kabel kuasa, kemudian cuba slot atau output lain.'],
    ['With integrated graphics you still get a picture from the motherboard port. Without it, the screen stays black.', 'Dengan grafik bersepadu, gambar masih keluar dari port papan induk. Tanpanya, skrin kekal hitam.'],
    ['Optional if the CPU has integrated graphics, otherwise required for a picture.', 'Pilihan jika CPU ada grafik bersepadu, jika tidak ia diperlukan untuk gambar.'],
  ], ['Video memory holds textures and frames. When it runs out, data moves over PCIe at a small fraction of the speed and frame times become uneven, even if the average frame rate looks fine.', 'Memori video menyimpan tekstur dan bingkai. Apabila habis, data bergerak melalui PCIe pada sebahagian kecil kelajuan dan masa bingkai menjadi tidak sekata, walaupun purata kadar bingkai nampak baik.']),

  kind('m2', ['M.2 SSD', 'SSD M.2'], 'depends', 'nvme', ['nvme-1tb', 'nvme-2tb', 'm2-sata-500'], [
    ['A drive the size of a stick of gum that lies flat on the motherboard.', 'Pemacu sebesar sekeping gula-gula getah yang terletak rata pada papan induk.'],
    ['It stores the operating system, programs and files, also when the power is off.', 'Ia menyimpan sistem pengendalian, program dan fail, walaupun kuasa dimatikan.'],
    ['Some drive has to hold the operating system. M.2 NVMe is the fastest common choice.', 'Sesuatu pemacu mesti menyimpan sistem pengendalian. M.2 NVMe ialah pilihan biasa paling pantas.'],
    ['NVMe drives use four PCIe lanes. M.2 SATA drives use the SATA protocol in the same shape.', 'Pemacu NVMe menggunakan empat lorong PCIe. Pemacu M.2 SATA menggunakan protokol SATA dalam bentuk yang sama.'],
    ['In an M.2 slot, often under a metal heatsink, held by one small screw.', 'Dalam slot M.2, selalunya di bawah heatsink logam, dipegang oleh satu skru kecil.'],
    ['Through the slot at 3.3 V. There are no cables.', 'Melalui slot pada 3.3 V. Tiada kabel.'],
    ['The slot must support its protocol and its length. 2280 means 22 mm wide and 80 mm long.', 'Slot mesti menyokong protokol dan panjangnya. 2280 bermaksud lebar 22 mm dan panjang 80 mm.'],
    ['Buying M.2 SATA for a slot that only takes NVMe, or leaving the film on the thermal pad.', 'Membeli M.2 SATA untuk slot yang hanya menerima NVMe, atau meninggalkan filem pada pad haba.'],
    ['It disappears from the BIOS, files fail to open, or it slows down when hot.', 'Ia hilang daripada BIOS, fail gagal dibuka, atau ia perlahan apabila panas.'],
    ['Reseat it, check the slot in the manual, and see whether the BIOS lists it.', 'Pasang semula, semak slot dalam manual, dan lihat sama ada BIOS menyenaraikannya.'],
    ['The computer passes its self-test and then reports that no bootable device exists.', 'Komputer lulus ujian kendiri kemudian melaporkan tiada peranti boleh but.'],
    ['One boot drive of any type is needed for normal use. It does not have to be M.2.', 'Satu pemacu but daripada sebarang jenis diperlukan untuk kegunaan biasa. Ia tidak semestinya M.2.'],
  ], ['M.2 is a shape, NVMe is a protocol and PCIe is the link. A key-M connector carries four lanes. Drives keep a fast cache, so long writes slow down once it is full.', 'M.2 ialah bentuk, NVMe ialah protokol dan PCIe ialah pautan. Penyambung kunci-M membawa empat lorong. Pemacu mempunyai cache pantas, jadi penulisan panjang menjadi perlahan apabila ia penuh.']),

  kind('ssd', ['2.5-inch SSD', 'SSD 2.5 inci'], 'optional', 'sata-ssd', ['ssd-500'], [
    ['A flat box with memory chips and no moving parts.', 'Kotak rata dengan cip memori tanpa bahagian bergerak.'],
    ['It stores files and can also start the operating system.', 'Ia menyimpan fail dan juga boleh memulakan sistem pengendalian.'],
    ['It is a simple way to add quiet storage when the M.2 slots are full.', 'Ia cara mudah menambah storan senyap apabila slot M.2 penuh.'],
    ['With the chipset over a SATA data cable, at up to 6 Gb/s.', 'Dengan cipset melalui kabel data SATA, sehingga 6 Gb/s.'],
    ['On a bracket behind the motherboard tray or in a drive bay.', 'Pada pendakap di belakang dulang papan induk atau dalam ruang pemacu.'],
    ['From a flat 15-pin SATA cable from the power supply.', 'Daripada kabel SATA 15-pin rata dari bekalan kuasa.'],
    ['A free SATA port, a free SATA power plug and a mounting place.', 'Port SATA kosong, palam kuasa SATA kosong dan tempat pemasangan.'],
    ['Connecting only one of its two cables.', 'Menyambung hanya satu daripada dua kabelnya.'],
    ['It vanishes for a moment, copies stop, or it is missing in the BIOS.', 'Ia hilang seketika, salinan terhenti, atau tiada dalam BIOS.'],
    ['Swap the data cable first. It is cheap and often the cause.', 'Tukar kabel data dahulu. Ia murah dan selalunya punca masalah.'],
    ['Nothing changes unless it held the operating system.', 'Tiada perubahan melainkan ia menyimpan sistem pengendalian.'],
    ['Optional when another boot drive exists.', 'Pilihan apabila terdapat pemacu but lain.'],
  ], ['SATA tops out near 550 MB/s after encoding overhead, so all good SATA SSDs perform about the same in long transfers. Small random reads are still far quicker than on a hard disk.', 'SATA mencapai had sekitar 550 MB/s selepas overhed pengekodan, jadi semua SSD SATA yang baik hampir sama untuk pemindahan panjang. Bacaan rawak kecil masih jauh lebih pantas daripada cakera keras.']),

  kind('hdd', ['Hard disk drive', 'Pemacu cakera keras'], 'optional', 'hdd', ['hdd-4tb'], [
    ['A metal box with spinning magnetic platters and a moving arm.', 'Kotak logam dengan piring magnet berputar dan lengan bergerak.'],
    ['It stores large amounts of data at a low price.', 'Ia menyimpan data yang banyak pada harga rendah.'],
    ['It suits backups, video and archives where speed matters less.', 'Ia sesuai untuk sandaran, video dan arkib yang tidak memerlukan kelajuan.'],
    ['With the chipset over a SATA data cable.', 'Dengan cipset melalui kabel data SATA.'],
    ['In a 3.5-inch bay, away from vibration.', 'Dalam ruang 3.5 inci, jauh daripada getaran.'],
    ['From a SATA power plug. The motor uses 12 V and the electronics use 5 V.', 'Daripada palam kuasa SATA. Motor menggunakan 12 V dan elektronik menggunakan 5 V.'],
    ['A 3.5-inch bay, a SATA port and a SATA power plug.', 'Ruang 3.5 inci, port SATA dan palam kuasa SATA.'],
    ['Mounting it loosely, or moving the computer while the disk spins.', 'Memasangnya dengan longgar, atau mengalihkan komputer semasa cakera berputar.'],
    ['Clicking or grinding sounds, very slow folders, or missing files.', 'Bunyi klik atau geseran, folder sangat perlahan, atau fail hilang.'],
    ['Copy important data first. Then test the cable, and replace the drive if the noise stays.', 'Salin data penting dahulu. Kemudian uji kabel, dan ganti pemacu jika bunyi berterusan.'],
    ['Nothing changes unless it held the operating system.', 'Tiada perubahan melainkan ia menyimpan sistem pengendalian.'],
    ['Optional.', 'Pilihan.'],
  ], ['Each random read waits for the arm to move and the platter to turn, about 10 to 15 ms at 5400 rpm. An SSD answers in well under 0.2 ms, which is why it feels quicker even at similar transfer rates.', 'Setiap bacaan rawak menunggu lengan bergerak dan piring berputar, kira-kira 10 hingga 15 ms pada 5400 rpm. SSD menjawab dalam masa kurang daripada 0.2 ms, sebab itu ia terasa lebih pantas walaupun kadar pemindahan serupa.']),

  kind('psu', ['Power supply', 'Bekalan kuasa'], 'required', 'psu', ['volt-650', 'volt-350', 'volt-850', 'volt-1200', 'volt-sfx-600'], [
    ['A closed metal box that converts mains power for the computer.', 'Kotak logam tertutup yang menukar kuasa utama untuk komputer.'],
    ['It turns AC from the wall into steady 12 V, 5 V and 3.3 V DC.', 'Ia menukar AC dari dinding kepada 12 V, 5 V dan 3.3 V DC yang stabil.'],
    ['Computer parts need low, clean DC voltage. Mains power would destroy them.', 'Bahagian komputer memerlukan voltan DC rendah dan bersih. Kuasa utama akan memusnahkannya.'],
    ['It answers the PS_ON signal from the board and replies with “power good” when the voltages are stable.', 'Ia menjawab isyarat PS_ON daripada papan dan membalas “power good” apabila voltan stabil.'],
    ['In the compartment at the bottom of the case, fan toward a filtered opening.', 'Dalam ruang di bawah casis, kipas menghadap bukaan bertapis.'],
    ['From the wall through the power cord. A switch on the back cuts it off.', 'Dari dinding melalui kord kuasa. Suis di belakang memutuskannya.'],
    ['Enough capacity with headroom, the right plugs, and a size that fits the case.', 'Kapasiti mencukupi dengan ruang lebihan, palam yang betul, dan saiz yang muat dalam casis.'],
    ['Using modular cables from another power supply. The plugs may fit while the wiring differs.', 'Menggunakan kabel modular daripada bekalan kuasa lain. Palam mungkin muat tetapi pendawaian berbeza.'],
    ['Dead computer, sudden shutdowns under load, or a burning smell.', 'Komputer mati, terpadam tiba-tiba semasa beban, atau bau terbakar.'],
    ['Check the cord and switch, then test with a known good unit. Never open the box, because it can hold a dangerous charge.', 'Semak kord dan suis, kemudian uji dengan unit yang diketahui baik. Jangan buka kotaknya kerana ia boleh menyimpan cas berbahaya.'],
    ['No lights, no fans, no reaction to the button.', 'Tiada lampu, tiada kipas, tiada tindak balas kepada butang.'],
    ['Mandatory in every desktop computer.', 'Wajib dalam setiap komputer meja.'],
  ], ['Efficiency ratings describe loss as heat, not quality or safety. Modern graphics cards draw short spikes well above their average, and ATX 3.x units are specified to ride through them.', 'Penarafan kecekapan menerangkan kehilangan sebagai haba, bukan kualiti atau keselamatan. Kad grafik moden menarik lonjakan singkat jauh melebihi purata, dan unit ATX 3.x dispesifikasikan untuk menanganinya.']),

  kind('aircooler', ['Air cooler', 'Penyejuk udara'], 'required', 'air-cooling', ['breeze-tower-120', 'breeze-stock-am', 'breeze-stock-lga', 'breeze-legacy'], [
    ['A metal block with fins and a fan that sits on the CPU.', 'Blok logam dengan sirip dan kipas yang terletak di atas CPU.'],
    ['It pulls heat out of the CPU and hands it to the air.', 'Ia menarik haba keluar daripada CPU dan menyerahkannya kepada udara.'],
    ['A CPU without cooling reaches its limit within seconds.', 'CPU tanpa penyejukan mencapai hadnya dalam beberapa saat.'],
    ['Its fan reports speed to the board, and the board sets the speed from the CPU temperature.', 'Kipasnya melaporkan kelajuan kepada papan, dan papan menetapkan kelajuan berdasarkan suhu CPU.'],
    ['On top of the CPU with a thin layer of thermal paste between them.', 'Di atas CPU dengan lapisan nipis pes haba di antaranya.'],
    ['The fan runs from the 4-pin CPU_FAN header at 12 V.', 'Kipas menggunakan pengepala CPU_FAN 4-pin pada 12 V.'],
    ['A bracket for the socket, height below the case limit, and capacity above the heat of the CPU.', 'Pendakap untuk soket, ketinggian di bawah had casis, dan kapasiti melebihi haba CPU.'],
    ['Leaving the protective film on, tightening one side first, or forgetting the fan cable.', 'Meninggalkan filem pelindung, mengetatkan sebelah dahulu, atau terlupa kabel kipas.'],
    ['High temperatures, loud fans, slower speed under load, or a fan warning at start-up.', 'Suhu tinggi, kipas bising, kelajuan menurun semasa beban, atau amaran kipas semasa hidup.'],
    ['Check the fan first, then the mounting screws, then clean and renew the paste.', 'Semak kipas dahulu, kemudian skru pemasangan, kemudian bersihkan dan gantikan pes.'],
    ['The CPU overheats and switches the computer off to protect itself.', 'CPU terlampau panas dan mematikan komputer untuk melindungi diri.'],
    ['Mandatory. Any suitable cooler will do, air or liquid.', 'Wajib. Mana-mana penyejuk yang sesuai boleh digunakan, udara atau cecair.'],
  ], ['Heat pipes hold a little fluid that boils at the hot end and condenses in the fins. A cooler moves heat, it cannot go below room temperature, and rising case air raises the CPU temperature by nearly the same amount.', 'Paip haba mengandungi sedikit bendalir yang mendidih di hujung panas dan terpeluwap dalam sirip. Penyejuk memindahkan haba, ia tidak boleh lebih rendah daripada suhu bilik, dan kenaikan suhu udara casis menaikkan suhu CPU hampir sama banyak.']),

  kind('aio', ['Liquid cooler', 'Penyejuk cecair'], 'optional', 'liquid-cooling', ['breeze-aio-240', 'breeze-aio-360'], [
    ['A sealed loop with a pump on the CPU, two tubes and a radiator.', 'Gelung tertutup dengan pam pada CPU, dua tiub dan radiator.'],
    ['Liquid carries heat to the radiator, where fans blow it away.', 'Cecair membawa haba ke radiator, tempat kipas meniupnya keluar.'],
    ['It moves the heat of strong CPUs to a place with more room for fans.', 'Ia memindahkan haba CPU berkuasa tinggi ke tempat yang mempunyai lebih ruang untuk kipas.'],
    ['Pump and fans report their speed to the board through their headers.', 'Pam dan kipas melaporkan kelajuan kepada papan melalui pengepalanya.'],
    ['The block sits on the CPU, and the radiator at the top or front of the case.', 'Blok terletak pada CPU, dan radiator di bahagian atas atau hadapan casis.'],
    ['The pump from AIO_PUMP, which should run at full speed, and the fans from CPU_FAN.', 'Pam daripada AIO_PUMP, yang patut berjalan pada kelajuan penuh, dan kipas daripada CPU_FAN.'],
    ['A socket bracket and a mounting place for a 240 or 360 mm radiator.', 'Pendakap soket dan tempat pemasangan untuk radiator 240 atau 360 mm.'],
    ['Leaving the pump cable off, or mounting the radiator so that air collects in the pump.', 'Tidak menyambung kabel pam, atau memasang radiator supaya udara terkumpul dalam pam.'],
    ['The temperature climbs in seconds, a tube stays cool, or the pump gurgles.', 'Suhu naik dalam beberapa saat, satu tiub kekal sejuk, atau pam berbunyi.'],
    ['Check that the BIOS shows a pump speed. A failed pump means a new cooler.', 'Semak bahawa BIOS menunjukkan kelajuan pam. Pam yang rosak bermaksud penyejuk baharu.'],
    ['Without this or an air cooler, the CPU shuts the computer down.', 'Tanpa ini atau penyejuk udara, CPU mematikan komputer.'],
    ['Optional. A good air cooler is enough for most CPUs.', 'Pilihan. Penyejuk udara yang baik mencukupi untuk kebanyakan CPU.'],
  ], ['The liquid stores heat, so temperatures rise slowly and short bursts look excellent. In steady state only the radiator area and airflow matter. Keep the pump below the highest point of the radiator.', 'Cecair menyimpan haba, jadi suhu naik perlahan dan beban singkat nampak sangat baik. Dalam keadaan mantap hanya luas radiator dan aliran udara penting. Pastikan pam lebih rendah daripada titik tertinggi radiator.']),

  kind('case', ['Case', 'Casis'], 'depends', 'assembly-order', ['frame-mid', 'frame-micro', 'frame-mini'], [
    ['The frame and panels that hold every part.', 'Rangka dan panel yang memegang setiap bahagian.'],
    ['It supports the parts, guides cool air past them and offers the power button and front ports.', 'Ia menyokong bahagian, mengalirkan udara sejuk melaluinya dan menyediakan butang kuasa serta port hadapan.'],
    ['It protects people from moving fans and protects parts from dust and knocks.', 'Ia melindungi orang daripada kipas berputar dan melindungi bahagian daripada habuk serta hentakan.'],
    ['Its button, lights, USB and audio ports connect to small headers on the motherboard.', 'Butang, lampu, port USB dan audionya disambung ke pengepala kecil pada papan induk.'],
    ['On or beside the desk with free space at the front, top and rear.', 'Di atas atau di sebelah meja dengan ruang kosong di hadapan, atas dan belakang.'],
    ['It needs none itself. The lights and ports are fed by the motherboard.', 'Ia sendiri tidak memerlukan kuasa. Lampu dan port dibekalkan oleh papan induk.'],
    ['Motherboard size, graphics card length, cooler height, power supply size and radiator places.', 'Saiz papan induk, panjang kad grafik, ketinggian penyejuk, saiz bekalan kuasa dan tempat radiator.'],
    ['Standoffs in the wrong places, or a front panel pressed against a wall.', 'Penyangga di tempat yang salah, atau panel hadapan rapat ke dinding.'],
    ['Rattling, hot air inside, or a power button that sticks.', 'Bunyi gegaran, udara panas di dalam, atau butang kuasa yang tersekat.'],
    ['Clean the filters, tighten the screws, and test the button leads on the header.', 'Bersihkan penapis, ketatkan skru, dan uji wayar butang pada pengepala.'],
    ['The computer can run on a bench for testing, but nothing protects it.', 'Komputer boleh berjalan di atas meja untuk ujian, tetapi tiada perlindungan.'],
    ['Needed for daily use, not for a short test on a bench.', 'Diperlukan untuk kegunaan harian, bukan untuk ujian ringkas di atas meja.'],
  ], ['Slightly more intake than exhaust keeps dust out of gaps. Standoffs carry the board and keep solder joints clear of the steel tray. An extra one under the board can short it.', 'Kemasukan udara sedikit melebihi ekzos menghalang habuk daripada masuk melalui celah. Penyangga memegang papan dan menjauhkan pateri daripada dulang keluli. Satu penyangga tambahan di bawah papan boleh menyebabkan litar pintas.']),

  kind('fan', ['Case fan', 'Kipas casis'], 'depends', 'airflow', ['breeze-fan-120'], [
    ['A 120 mm fan in a square frame.', 'Kipas 120 mm dalam bingkai segi empat.'],
    ['It brings cool air in or pushes warm air out.', 'Ia membawa udara sejuk masuk atau menolak udara panas keluar.'],
    ['Coolers can only release heat into air that is cooler than they are.', 'Penyejuk hanya boleh membebaskan haba ke dalam udara yang lebih sejuk daripadanya.'],
    ['It reports its speed on one wire and receives a speed signal on another.', 'Ia melaporkan kelajuan pada satu wayar dan menerima isyarat kelajuan pada wayar lain.'],
    ['Intake at the front or bottom, exhaust at the rear or top.', 'Kemasukan di hadapan atau bawah, ekzos di belakang atau atas.'],
    ['From a 4-pin system fan header or a fan hub, at 12 V.', 'Daripada pengepala kipas sistem 4-pin atau hab kipas, pada 12 V.'],
    ['Fan size against the mounting holes, and enough headers on the board.', 'Saiz kipas berbanding lubang pemasangan, dan pengepala yang mencukupi pada papan.'],
    ['Mounting it backwards. Air leaves on the side with the frame struts.', 'Memasangnya terbalik. Udara keluar pada bahagian yang mempunyai jejari bingkai.'],
    ['Rattling, no rotation, or rising temperatures after some minutes of load.', 'Bunyi gegaran, tidak berpusing, atau suhu meningkat selepas beberapa minit beban.'],
    ['Look for a cable in the blades, clean the dust, and try another header.', 'Cari kabel dalam bilah, bersihkan habuk, dan cuba pengepala lain.'],
    ['Many computers still start and work. Heat builds up under long, heavy load.', 'Banyak komputer masih hidup dan berfungsi. Haba terkumpul semasa beban berat yang panjang.'],
    ['Depends on the heat of the parts. It is not needed for the self-test.', 'Bergantung pada haba bahagian. Ia tidak diperlukan untuk ujian kendiri.'],
  ], ['A PWM fan keeps 12 V and takes a 25 kHz control signal. A 3-pin fan is slowed by lowering the voltage. High-pressure fans suit radiators and dense filters.', 'Kipas PWM mengekalkan 12 V dan menerima isyarat kawalan 25 kHz. Kipas 3-pin diperlahankan dengan menurunkan voltan. Kipas tekanan tinggi sesuai untuk radiator dan penapis padat.']),

  kind('monitor', ['Monitor', 'Monitor'], 'depends', 'display-connections', ['monitor-27'], [
    ['The screen, with its own electronics and power supply.', 'Skrin, dengan elektronik dan bekalan kuasa sendiri.'],
    ['It shows the picture that the graphics processor sends.', 'Ia memaparkan gambar yang dihantar oleh pemproses grafik.'],
    ['It is how you read what the computer reports, including start-up errors.', 'Ia cara anda membaca laporan komputer, termasuk ralat semasa hidup.'],
    ['With the active graphics output over DisplayPort or HDMI.', 'Dengan output grafik yang aktif melalui DisplayPort atau HDMI.'],
    ['On the desk, connected to the graphics card if one is fitted.', 'Di atas meja, disambung ke kad grafik jika ada.'],
    ['From its own power cord. The computer does not power it.', 'Daripada kord kuasanya sendiri. Komputer tidak membekalkan kuasa kepadanya.'],
    ['A matching cable type at both ends, and a version that supports the resolution.', 'Jenis kabel yang sepadan di kedua-dua hujung, dan versi yang menyokong resolusi.'],
    ['Using the motherboard port while a graphics card is fitted, or the wrong input on the monitor.', 'Menggunakan port papan induk semasa kad grafik dipasang, atau input yang salah pada monitor.'],
    ['“No signal”, flicker, or lines that stay when you change the cable.', '“Tiada isyarat”, kelipan, atau garisan yang kekal apabila kabel ditukar.'],
    ['Check power, input and cable in that order. Then try another screen.', 'Semak kuasa, input dan kabel mengikut urutan itu. Kemudian cuba skrin lain.'],
    ['The computer can start normally while you see nothing.', 'Komputer boleh hidup seperti biasa walaupun anda tidak melihat apa-apa.'],
    ['Needed to use the computer directly. A server can run without one.', 'Diperlukan untuk menggunakan komputer secara terus. Pelayan boleh berjalan tanpanya.'],
  ], ['The monitor announces its modes over a small data channel. A damaged cable can pass a picture at low resolution and fail at high refresh rates, because the needed bandwidth is higher.', 'Monitor mengumumkan modnya melalui saluran data kecil. Kabel rosak boleh menghantar gambar pada resolusi rendah tetapi gagal pada kadar segar semula tinggi kerana lebar jalur yang diperlukan lebih tinggi.']),

  kind('input', ['Keyboard and mouse', 'Papan kekunci dan tetikus'], 'depends', 'input-output', ['keyboard-tkl', 'mouse-wired'], [
    ['The usual devices for typing and pointing.', 'Peranti biasa untuk menaip dan menunjuk.'],
    ['They turn your movements into data the computer can use.', 'Ia menukar pergerakan anda kepada data yang boleh digunakan oleh komputer.'],
    ['You need a way to give input, for example to open the BIOS.', 'Anda memerlukan cara memberi input, contohnya untuk membuka BIOS.'],
    ['Over USB. The computer asks each device for changes many times per second.', 'Melalui USB. Komputer bertanya setiap peranti tentang perubahan berkali-kali sesaat.'],
    ['In the USB ports at the rear of the motherboard.', 'Pada port USB di belakang papan induk.'],
    ['From the USB port at 5 V.', 'Daripada port USB pada 5 V.'],
    ['Any free USB port. Basic keyboards work in the BIOS without a driver.', 'Mana-mana port USB kosong. Papan kekunci asas berfungsi dalam BIOS tanpa pemacu.'],
    ['Plugging them into a front port whose header cable is not connected.', 'Memalamnya ke port hadapan yang kabel pengepalanya tidak disambung.'],
    ['Missed keys, a frozen pointer, or devices that connect again and again.', 'Kekunci tidak dikesan, penunjuk beku, atau peranti yang bersambung berulang kali.'],
    ['Try another rear port, then another computer.', 'Cuba port belakang lain, kemudian komputer lain.'],
    ['The computer still starts. Some boards show a “no keyboard” notice.', 'Komputer masih hidup. Sesetengah papan memaparkan notis “tiada papan kekunci”.'],
    ['Needed to work with the computer, not to start it.', 'Diperlukan untuk bekerja dengan komputer, bukan untuk menghidupkannya.'],
  ], ['USB input devices follow the HID standard, which is why they work before an operating system loads. Rear ports often reach the CPU more directly than ports behind a hub.', 'Peranti input USB mengikut piawaian HID, sebab itu ia berfungsi sebelum sistem pengendalian dimuatkan. Port belakang selalunya sampai ke CPU dengan lebih terus berbanding port di belakang hab.']),
];

export function kindOf(partId: string): KindInfo | undefined { return kinds.find((k) => k.parts.includes(partId)); }

// ---------- Hotspots ----------

type V3 = [number, number, number];
export interface Hotspot {
  id: string;
  at: V3;
  name: L;
  text: L;
  /** Hidden by an outer layer until the part comes apart. */
  inside?: boolean;
  /** How far this point travels when the model is fully exploded. */
  away?: V3;
}
const mm = (v: number) => v / 100;
const h = (id: string, at: V3, name: T, text: T, inside = false, away?: V3): Hotspot => ({ id, at, name: l(name), text: l(text), inside, away });

/** Points of interest in the local coordinates of each 3D model. `board` supplies the slot positions of motherboards. */
export function hotspots(p: HardwareComponent, board: (id: string) => { w: number; h: number; socket: [number, number]; dimms: Record<string, [number, number]>; pcie: [number, number][]; m2: [number, number][]; battery: [number, number]; chipset: [number, number]; headers: Record<string, [number, number]>; leds: [number, number] }): Hotspot[] {
  switch (p.category) {
    case 'cpu': { const w = mm(p.size.w); const q = mm(p.size.l); return [
      h('lid', [0, q * 0.2, 0.045], ['Heat spreader', 'Penyebar haba'], ['A nickel-plated copper lid. The cooler presses here, with thermal paste in between.', 'Penutup kuprum bersalut nikel. Penyejuk menekan di sini dengan pes haba di antaranya.'], false, [0, 0, 0.24]),
      h('marker', [-w / 2 + 0.03, -q / 2 + 0.03, 0.015], ['Orientation triangle', 'Segi tiga orientasi'], ['Match it with the triangle on the socket. The CPU then drops in without any force.', 'Padankan dengan segi tiga pada soket. CPU kemudian masuk tanpa sebarang tekanan.']),
      p.package === 'PGA' ? h('contacts', [w * 0.3, -q / 2, -0.02], ['Pins', 'Pin'], ['On this type the pins are on the CPU. Hold it by the edges and never slide it on a table.', 'Bagi jenis ini, pin berada pada CPU. Pegang di tepi dan jangan geserkannya di atas meja.'])
        : h('contacts', [w * 0.3, -q / 2, -0.01], ['Contact pads', 'Pad sentuhan'], ['Flat gold pads underneath touch springy pins in the socket. Finger grease can spoil the contact.', 'Pad emas rata di bawah menyentuh pin berpegas dalam soket. Minyak jari boleh menjejaskan sentuhan.']),
      h('die', [0, 0, 0.02], ['Silicon die', 'Die silikon'], ['The working part of the CPU, much smaller than the lid. All the heat starts here.', 'Bahagian CPU yang berfungsi, jauh lebih kecil daripada penutup. Semua haba bermula di sini.'], true, [0, 0, 0.09]),
    ]; }
    case 'motherboard': { const b = board(p.id); const z = 0.1; const at = (v?: [number, number], k = z): V3 => [v?.[0] ?? 0, v?.[1] ?? 0, k]; return [
      h('socket', at(b.socket), ['CPU socket', 'Soket CPU'], [`An ${p.socket} socket with a lever that holds the CPU.`, `Soket ${p.socket} dengan tuil yang memegang CPU.`]),
      h('vrm', [-b.w / 2 + 0.33, b.socket[1], 0.4], ['Voltage regulators (VRM)', 'Pengatur voltan (VRM)'], ['Power stages under this heatsink turn 12 V into the roughly 1 V the CPU uses. They get warm, so they need airflow.', 'Peringkat kuasa di bawah heatsink ini menukar 12 V kepada kira-kira 1 V yang digunakan CPU. Ia menjadi panas, jadi ia memerlukan aliran udara.']),
      h('dimm', at(b.dimms.dimm4, 0.12), ['Memory slots', 'Slot memori'], [`${p.dimms} slots for ${p.memory}. The notch only lines up one way.`, `${p.dimms} slot untuk ${p.memory}. Takuk hanya sejajar satu arah.`]),
      h('eps', at(b.headers.eps1, 0.14), ['CPU power (EPS)', 'Kuasa CPU (EPS)'], ['The 8-pin connector that feeds only the CPU regulators.', 'Penyambung 8-pin yang membekalkan pengatur CPU sahaja.']),
      h('atx', at(b.headers.atx24, 0.14), ['Main power (24-pin)', 'Kuasa utama (24-pin)'], ['Feeds the board, the slots, memory and standby circuits.', 'Membekalkan papan, slot, memori dan litar siap sedia.']),
      h('fan', at(b.headers.cpuFan), ['CPU fan header', 'Pengepala kipas CPU'], ['The board warns at start-up when no speed signal arrives here.', 'Papan memberi amaran semasa hidup apabila tiada isyarat kelajuan di sini.']),
      h('m2', at(b.m2[0], 0.1), ['M.2 slot', 'Slot M.2'], ['For a small SSD. The first slot usually connects straight to the CPU.', 'Untuk SSD kecil. Slot pertama biasanya bersambung terus ke CPU.']),
      h('pcie', at(b.pcie[0], 0.12), ['PCIe x16 slot', 'Slot PCIe x16'], ['The place for a graphics card, with 16 lanes to the CPU.', 'Tempat untuk kad grafik, dengan 16 lorong ke CPU.']),
      h('chipset', at(b.chipset, 0.12), ['Chipset', 'Cipset'], [`${p.chipset}, under this heatsink. It handles SATA, USB and the slower slots.`, `${p.chipset}, di bawah heatsink ini. Ia mengendalikan SATA, USB dan slot yang lebih perlahan.`]),
      h('battery', at(b.battery, 0.05), ['CMOS battery', 'Bateri CMOS'], ['Keeps the clock and settings alive without mains power. It lasts for years.', 'Mengekalkan jam dan tetapan tanpa kuasa utama. Ia bertahan bertahun-tahun.']),
      h('front', at(b.headers.fpPower), ['Front panel header', 'Pengepala panel hadapan'], ['Tiny pins for the power button, reset and lights of the case.', 'Pin kecil untuk butang kuasa, set semula dan lampu casis.']),
      h('usb', at(b.headers.usb3, 0.1), ['Front USB header', 'Pengepala USB hadapan'], ['Carries the USB ports on the front of the case. Its pins bend easily, so line the plug up first.', 'Membawa port USB di hadapan casis. Pinnya mudah bengkok, jadi sejajarkan palam dahulu.']),
      ...(b.headers.fanFront1 ? [h('casefans', at(b.headers.fanFront1, 0.06), ['Case fan headers', 'Pengepala kipas casis'], ['Small four-pin plugs that power the case fans and set their speed.', 'Palam kecil empat pin yang membekalkan kuasa kipas casis dan menetapkan kelajuannya.'])] : []),
      h('sata', at(b.headers.sataData1), ['SATA ports', 'Port SATA'], [`${p.sataPorts} data ports for SSDs and hard disks.`, `${p.sataPorts} port data untuk SSD dan cakera keras.`]),
      h('leds', at(b.leds, 0.05), ['Debug lights', 'Lampu nyahpepijat'], p.profile.debug === 'none' ? ['This board has none. You diagnose it by symptoms and by swapping parts.', 'Papan ini tiada lampu. Anda mendiagnosis melalui gejala dan menukar bahagian.'] : ['CPU, DRAM, VGA and BOOT. The one that stays on names the step that failed.', 'CPU, DRAM, VGA dan BOOT. Lampu yang kekal menyala menunjukkan langkah yang gagal.']),
      h('io', [-b.w / 2 + 0.12, b.h / 2 - 0.62, 0.38], ['Rear ports', 'Port belakang'], ['USB, network, audio and display outputs for integrated graphics.', 'USB, rangkaian, audio dan output paparan untuk grafik bersepadu.']),
    ]; }
    case 'ram': { const n = p.gen === 'DDR5' ? 0.035 : 0.085; const t = mm(p.size.h); return [
      h('edge', [0.03, -0.4, 0.02], ['Contact edge', 'Tepi sentuhan'], ['Gold contacts carry data, addresses and power. Hold the module above them.', 'Sentuhan emas membawa data, alamat dan kuasa. Pegang modul di atasnya.']),
      h('notch', [0.03, n, 0.02], ['Key notch', 'Takuk kunci'], ['Its place differs between DDR4 and DDR5, so the wrong type cannot go in.', 'Kedudukannya berbeza antara DDR4 dan DDR5, jadi jenis yang salah tidak boleh masuk.']),
      h('spreader', [0.045, 0.35, t * 0.75], ['Heat spreader', 'Penyebar haba'], ['Aluminium plates that even out the temperature of the chips.', 'Plat aluminium yang menyeragamkan suhu cip.'], false, [0.22, 0, 0]),
      h('chips', [0.03, -0.1, t * 0.55], ['Memory chips', 'Cip memori'], ['Eight per side. Together they answer 64 bits at a time.', 'Lapan setiap sisi. Bersama-sama ia menjawab 64 bit pada satu masa.'], true),
    ]; }
    case 'gpu': { const L = mm(p.size.l); const W = mm(p.size.w); const D = mm(p.size.h); const out: Hotspot[] = [
      h('fans', [L * 0.3, -D, W / 2], ['Fans', 'Kipas'], ['They push air through the fins. Many cards stop them when idle.', 'Ia menolak udara melalui sirip. Banyak kad menghentikannya semasa melahu.'], false, [0, -0.95, 0]),
      h('edge', [1.05, 0, -0.05], ['PCIe connector', 'Penyambung PCIe'], ['Sixteen lanes of data and up to 75 W of power.', 'Enam belas lorong data dan sehingga 75 W kuasa.']),
      h('ports', [-0.03, -0.08, 0.6], ['Display outputs', 'Output paparan'], [`${p.outputs.join(', ')}. Connect the monitor here, not to the motherboard.`, `${p.outputs.join(', ')}. Sambung monitor di sini, bukan ke papan induk.`]),
      h('bracket', [0, -D / 2, W + 0.05], ['Mounting bracket', 'Pendakap pemasangan'], ['Screws to the case and carries the weight of the card.', 'Diskru pada casis dan menampung berat kad.']),
      h('chip', [L * 0.42, -0.03, W * 0.5], ['Graphics chip', 'Cip grafik'], ['Thousands of small cores, with video memory placed around them.', 'Beribu-ribu teras kecil, dengan memori video di sekelilingnya.'], true),
      h('fins', [L * 0.85, -D / 2, W * 0.6], ['Heatsink', 'Heatsink'], ['Copper pipes spread the heat over aluminium fins.', 'Paip kuprum menyebarkan haba ke sirip aluminium.'], true, [0, -0.45, 0]),
    ]; if (p.power.type !== 'none') out.push(h('power', [L * 0.72, -0.08, W + 0.04], ['Power connector', 'Penyambung kuasa'], p.power.type === '12V-2x6' ? ['A 12V-2x6 plug. Push it in until no gap is left, and do not bend it close to the plug.', 'Palam 12V-2x6. Tolak sehingga tiada celah, dan jangan bengkokkan dekat dengan palam.'] : [`${p.power.count} × 8-pin PCIe. The cable is marked PCIe, not CPU.`, `${p.power.count} × PCIe 8-pin. Kabelnya bertanda PCIe, bukan CPU.`])); return out; }
    case 'storage':
      if (p.form === 'M.2') return [
        h('edge', [-0.385, 0, 0.01], ['Edge connector', 'Penyambung tepi'], p.protocol === 'nvme' ? ['Key M, one notch. It carries four PCIe lanes and 3.3 V.', 'Kunci M, satu takuk. Ia membawa empat lorong PCIe dan 3.3 V.'] : ['Keys B and M, two notches. The drive speaks SATA.', 'Kunci B dan M, dua takuk. Pemacu ini menggunakan SATA.']),
        h('screw', [0.4, 0, 0.01], ['Screw notch', 'Takuk skru'], ['One small screw or a clip holds the free end down.', 'Satu skru kecil atau klip memegang hujung bebas.']),
        h('controller', [-0.2, 0, 0.02], ['Controller', 'Pengawal'], ['A small processor that decides where data goes. It gets warmest.', 'Pemproses kecil yang menentukan lokasi data. Ia paling panas.'], true),
        h('flash', [0.15, 0, 0.02], ['Flash chips', 'Cip flash'], ['Hold your data without power.', 'Menyimpan data anda tanpa kuasa.'], true)];
      if (p.form === '2.5') return [
        h('data', [0.17, -0.52, 0], ['SATA data', 'Data SATA'], ['The short connector. Its L shape fits only one way.', 'Penyambung pendek. Bentuk L muat satu arah sahaja.']),
        h('power', [-0.1, -0.52, 0], ['SATA power', 'Kuasa SATA'], ['The long connector, from the power supply.', 'Penyambung panjang, daripada bekalan kuasa.']),
        h('board', [0, -0.2, 0.02], ['Flash and controller', 'Flash dan pengawal'], ['The working board fills only part of the box.', 'Papan berfungsi hanya mengisi sebahagian kotak.'], true, [0, 0, 0.12])];
      return [
        h('connectors', [-0.75, -0.06, 0.1], ['SATA data and power', 'Data dan kuasa SATA'], ['The same two connectors as a 2.5-inch SSD.', 'Dua penyambung yang sama seperti SSD 2.5 inci.']),
        h('platter', [-0.2, 0.1, 0.2], ['Platters', 'Piring'], ['Magnetic disks that spin thousands of times per minute.', 'Cakera magnet yang berputar beribu kali seminit.'], true),
        h('arm', [0.35, 0.1, 0.15], ['Arm and heads', 'Lengan dan kepala'], ['The heads float a hair above the surface. That is why shocks are dangerous.', 'Kepala terapung sangat hampir di atas permukaan. Sebab itu hentakan berbahaya.'], true),
        h('lid', [0.45, 0.14, -0.3], ['Sealed lid', 'Penutup kedap'], ['Never open it. One dust grain can scratch the platter.', 'Jangan buka. Sebutir habuk boleh mencalarkan piring.'], false, [0, 0.5, 0])];
    case 'psu': { const L = mm(p.size.l); const H = mm(p.size.h); const W = mm(p.size.w); const out: Hotspot[] = [
      h('ac', [-L / 2 - 0.02, 0.02, W * 0.3], ['AC inlet', 'Salur masuk AC'], ['Mains power enters here.', 'Kuasa utama masuk di sini.']),
      h('switch', [-L / 2 - 0.02, 0.02, W * 0.3 - 0.32], ['Power switch', 'Suis kuasa'], ['I is on, O is off. Switch it off before you work inside.', 'I bermaksud hidup, O bermaksud mati. Matikan sebelum bekerja di dalam.']),
      h('fan', [0, -H / 2 - 0.02, W * 0.2], ['Fan', 'Kipas'], ['Pulls air through the box. It must face a free opening.', 'Menarik udara melalui kotak. Ia mesti menghadap bukaan yang bebas.'], false, [0, -0.5, 0]),
      h('caps', [-L * 0.3, H / 2 - 0.3, W * 0.1], ['High-voltage capacitors', 'Kapasitor voltan tinggi'], ['They keep a dangerous charge after the cord is out. Look at them here, never in a real unit.', 'Ia menyimpan cas berbahaya walaupun kord sudah ditanggalkan. Lihat di sini, bukan pada unit sebenar.'], true),
      h('transformer', [0.05, H / 2 - 0.4, 0.05], ['Transformer', 'Pengubah'], ['Steps the voltage down and separates you from the mains.', 'Menurunkan voltan dan mengasingkan anda daripada kuasa utama.'], true),
      h('label', [L * 0.25, 0.1, W / 2 + 0.01], ['Rating', 'Kadaran'], [`Rated for ${p.watts} W. It only delivers what the parts ask for.`, `Dinilai ${p.watts} W. Ia hanya membekalkan apa yang diminta oleh bahagian.`]),
    ]; if (p.modular !== 'none') out.push(h('ports', [L / 2 + 0.03, 0.15, 0.15], ['Modular ports', 'Port modular'], ['Attach only the cables you need, and only the ones that came with this unit.', 'Pasang hanya kabel yang diperlukan, dan hanya kabel yang disertakan dengan unit ini.'])); return out; }
    case 'cooler': { const H = mm(p.heightMm);
      if (p.type === 'aio') return [
        h('pump', [0, 0, 0.43], ['Pump', 'Pam'], ['Moves the liquid. Its cable belongs on the AIO_PUMP header.', 'Menggerakkan cecair. Kabelnya disambung pada pengepala AIO_PUMP.'], false, [0, 0, 0.3]),
        h('plate', [0.26, -0.26, 0.02], ['Cold plate', 'Plat sejuk'], ['Copper with fine channels inside. Remove the film first.', 'Kuprum dengan saluran halus di dalam. Tanggalkan filem dahulu.']),
        h('radiator', [0.4, 1.62, 0.6], ['Radiator', 'Radiator'], [`${p.radiatorMm} mm long. Thin fins hand the heat to the air.`, `Panjang ${p.radiatorMm} mm. Sirip nipis menyerahkan haba kepada udara.`], false, [0, 0.4, 0]),
        h('fans', [-0.6, 1.1, 0.6], ['Radiator fans', 'Kipas radiator'], ['Push air through the radiator.', 'Menolak udara melalui radiator.'], false, [0, -0.1, 0])];
      if (p.type === 'stock') return [
        h('fan', [0, 0, H], ['Fan', 'Kipas'], ['Blows down through the fins and over the board.', 'Meniup ke bawah melalui sirip dan ke atas papan.'], false, [0, 0, 0.5]),
        h('fins', [0.38, -0.2, H * 0.35], ['Fins', 'Sirip'], ['More surface means more heat to the air.', 'Lebih luas permukaan, lebih banyak haba ke udara.']),
        h('base', [0, -0.2, 0.01], ['Contact surface', 'Permukaan sentuhan'], ['Stock coolers often come with paste already applied.', 'Penyejuk asal selalunya sudah disapu pes.'])];
      return [
        h('base', [0.2, -0.22, 0.02], ['Base plate', 'Plat tapak'], ['Touches the CPU. Film off, paste on.', 'Menyentuh CPU. Tanggalkan filem, sapu pes.']),
        h('pipes', [0.12, -0.32, 0.3], ['Heat pipes', 'Paip haba'], ['Carry heat from the base up into the fins.', 'Membawa haba dari tapak ke sirip.']),
        h('fins', [-0.24, 0, H * 0.65], ['Fins', 'Sirip'], ['Dozens of thin plates with a large surface.', 'Berpuluh-puluh plat nipis dengan permukaan luas.']),
        h('fan', [0.5, 0, H * 0.65], ['Fan', 'Kipas'], ['Pushes air through the fins toward the rear of the case.', 'Menolak udara melalui sirip ke arah belakang casis.'], false, [0.7, 0, 0])]; }
    case 'case': { const L = mm(p.size.l); const H = mm(p.size.h); const W = mm(p.size.w); return [
      h('button', [L / 2 - 0.3, H + 0.05, 0.6], ['Power button', 'Butang kuasa'], ['Only a small switch. It asks the motherboard to start.', 'Hanya suis kecil. Ia meminta papan induk untuk bermula.'], false, [0, 0.55, 0]),
      h('ports', [L / 2 - 0.3, H + 0.03, 0.05], ['Front ports', 'Port hadapan'], ['USB and audio. Each needs its header cable.', 'USB dan audio. Setiap satu memerlukan kabel pengepala.'], false, [0, 0.55, 0]),
      h('front', [L / 2 + 0.03, H * 0.5, 0], ['Front panel and filter', 'Panel hadapan dan penapis'], ['Cool air enters here. Clean the filter every few months.', 'Udara sejuk masuk di sini. Bersihkan penapis setiap beberapa bulan.'], false, [0.7, 0, 0]),
      h('panel', [0.5, H * 0.6, W / 2 + 0.03], ['Glass side panel', 'Panel sisi kaca'], ['Four thumbscrews. Lay the glass flat on something soft.', 'Empat skru tangan. Letakkan kaca rata di atas sesuatu yang lembut.'], false, [0, 0, 2.4]),
      h('tray', [-0.2, H * 0.6, -W / 2 + 0.3], ['Motherboard tray', 'Dulang papan induk'], ['Standoffs hold the board off this steel plate. The openings are for cables.', 'Penyangga menjauhkan papan daripada plat keluli ini. Bukaan adalah untuk kabel.'], true),
      h('shroud', [-L / 4, p.id === 'frame-mini' ? 0.5 : 0.6, W / 2 - 0.1], ['Power supply compartment', 'Ruang bekalan kuasa'], ['Hides the power supply and spare cable.', 'Menyembunyikan bekalan kuasa dan lebihan kabel.'], true),
      h('slots', [-L / 2 - 0.02, H * 0.38, 0.1], ['Expansion slot covers', 'Penutup slot pengembangan'], ['Remove the ones in front of your graphics card.', 'Tanggalkan yang berada di hadapan kad grafik anda.']),
      h('top', [-0.3, H + 0.03, 0], ['Top vent', 'Bolong atas'], ['Warm air rises and leaves here. A radiator can fit below it.', 'Udara panas naik dan keluar di sini. Radiator boleh dipasang di bawahnya.'], false, [0, 0.75, 0]),
    ]; }
    case 'fan': return [
      h('blades', [0.3, 0.2, 0.12], ['Blades', 'Bilah'], ['Their curve decides the direction. Air enters on the open side.', 'Lengkungnya menentukan arah. Udara masuk pada sisi terbuka.']),
      h('frame', [-0.55, -0.55, 0.12], ['Frame and holes', 'Bingkai dan lubang'], ['Four screws, 105 mm apart on a 120 mm fan.', 'Empat skru, berjarak 105 mm pada kipas 120 mm.']),
      h('struts', [0.25, -0.25, -0.12], ['Struts', 'Jejari'], ['Air leaves on this side. Use them to check the direction.', 'Udara keluar pada sisi ini. Gunakannya untuk menyemak arah.'])];
    default: return [];
  }
}

/** Parts of one kind that make a sensible pair to compare. */
export const comparePair = (k: KindInfo, id: string): string | undefined => k.parts.find((q) => q !== id && getPart(q).category === getPart(id).category) && k.parts[(k.parts.indexOf(id) + 1) % k.parts.length];
export const isLiquid = (id: string) => findPart(id, 'cooler')?.type === 'aio';
