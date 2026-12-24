import type { Category, FaultExplanation, FaultId, L, Outcome } from '@/sim/types';

type T = [string, string];
const l = ([en, ms]: T): L => ({ en, ms });

interface Row {
  title: T; symptom: T; cause: T; why: T; repair: T; prevention: T; area: T;
  /** Can boot, can reach BIOS, affects performance. */
  flags: [boolean, boolean, boolean];
  affects: Category[]; lesson: string; safety?: T;
}

const AREA = {
  mains: ['the path from the wall to the power supply', 'laluan dari soket dinding ke bekalan kuasa'] as T,
  boardPower: ['the power cables that reach the motherboard', 'kabel kuasa yang sampai ke papan induk'] as T,
  front: ['the front panel header at the bottom right of the board', 'pengepala panel hadapan di bahagian bawah kanan papan'] as T,
  mounting: ['how the motherboard sits in the case', 'cara papan induk dipasang dalam casis'] as T,
  cpu: ['the CPU socket and its power connector', 'soket CPU dan penyambung kuasanya'] as T,
  memory: ['the memory slots', 'slot memori'] as T,
  graphics: ['the graphics card and its slot', 'kad grafik dan slotnya'] as T,
  display: ['the monitor and its cables', 'monitor dan kabelnya'] as T,
  storage: ['the storage drive and its connections', 'pemacu storan dan sambungannya'] as T,
  cooling: ['the CPU cooler', 'penyejuk CPU'] as T,
  airflow: ['the case fans and filters', 'kipas dan penapis casis'] as T,
  psu: ['the power supply', 'bekalan kuasa'] as T,
  ports: ['the small headers along the board edge', 'pengepala kecil di tepi papan'] as T,
};

const rows: Record<FaultId, Row> = {
  'no-ac': {
    title: ['AC power cord disconnected', 'Kord kuasa AC tidak disambung'], symptom: ['No lights, fans or sound when you press the button.', 'Tiada lampu, kipas atau bunyi apabila butang ditekan.'],
    cause: ['The power cord is not plugged into the power supply.', 'Kord kuasa tidak dipalam ke bekalan kuasa.'], why: ['Every voltage in the computer starts as mains power. Without it, even the standby circuit is off.', 'Setiap voltan dalam komputer bermula daripada kuasa utama. Tanpanya, litar siap sedia pun tidak hidup.'],
    repair: ['Push the cord fully into the power supply and the wall socket.', 'Tolak kord sepenuhnya ke bekalan kuasa dan soket dinding.'], prevention: ['Check the cord, the socket and the switch before you open the case.', 'Semak kord, soket dan suis sebelum membuka casis.'], area: AREA.mains, flags: [false, false, false], affects: ['psu', 'motherboard'], lesson: 'no-power',
  },
  'psu-switch': {
    title: ['Power supply switch is off', 'Suis bekalan kuasa dimatikan'], symptom: ['The computer is completely dead although the cord is plugged in.', 'Komputer langsung tidak hidup walaupun kord dipalam.'],
    cause: ['The rocker switch on the back of the power supply is set to O.', 'Suis di belakang bekalan kuasa berada pada O.'], why: ['The switch cuts mains power before any conversion happens, so there is no standby voltage.', 'Suis memutuskan kuasa utama sebelum penukaran berlaku, jadi tiada voltan siap sedia.'],
    repair: ['Set the switch to I, then press the case power button.', 'Tetapkan suis kepada I, kemudian tekan butang kuasa casis.'], prevention: ['After working inside a computer, switch the power supply back on as the last step.', 'Selepas bekerja di dalam komputer, hidupkan semula bekalan kuasa sebagai langkah terakhir.'], area: AREA.mains, flags: [false, false, false], affects: ['psu', 'motherboard'], lesson: 'no-power',
  },
  'no-psu': {
    title: ['No power supply installed', 'Tiada bekalan kuasa dipasang'], symptom: ['The computer cannot react in any way.', 'Komputer tidak boleh bertindak balas langsung.'],
    cause: ['The power supply bay is empty.', 'Ruang bekalan kuasa kosong.'], why: ['The power supply converts mains AC into the 12 V, 5 V and 3.3 V DC that every component needs.', 'Bekalan kuasa menukar AC utama kepada DC 12 V, 5 V dan 3.3 V yang diperlukan setiap komponen.'],
    repair: ['Install a power supply that fits the case and has enough capacity.', 'Pasang bekalan kuasa yang muat dalam casis dan mempunyai kapasiti mencukupi.'], prevention: ['Plan the power supply together with the CPU and graphics card.', 'Rancang bekalan kuasa bersama CPU dan kad grafik.'], area: AREA.psu, flags: [false, false, false], affects: ['motherboard', 'cpu', 'gpu', 'storage'], lesson: 'psu',
  },
  'psu-dead': {
    title: ['Power supply has failed', 'Bekalan kuasa telah rosak'], symptom: ['Mains power reaches the unit, but nothing comes out of it.', 'Kuasa utama sampai ke unit, tetapi tiada keluaran.'],
    cause: ['An internal part of the power supply has failed.', 'Bahagian dalaman bekalan kuasa telah rosak.'], why: ['With no standby output, the motherboard cannot see the power button.', 'Tanpa keluaran siap sedia, papan induk tidak dapat mengesan butang kuasa.'],
    repair: ['Replace the whole unit. Reconnect only the cables that come with the new one.', 'Gantikan keseluruhan unit. Sambungkan hanya kabel yang datang dengan unit baharu.'], prevention: ['Keep its filter clean and choose a unit with headroom.', 'Pastikan penapisnya bersih dan pilih unit dengan ruang kuasa.'], safety: ['Never open a power supply. Its capacitors hold a dangerous charge even when unplugged.', 'Jangan sekali-kali membuka bekalan kuasa. Kapasitornya menyimpan cas berbahaya walaupun dicabut.'], area: AREA.psu, flags: [false, false, false], affects: ['motherboard', 'cpu', 'gpu', 'storage'], lesson: 'no-power',
  },
  atx24: {
    title: ['24-pin ATX cable disconnected', 'Kabel ATX 24-pin tidak disambung'], symptom: ['The power button does nothing and the standby light is off.', 'Butang kuasa tidak berfungsi dan lampu siap sedia mati.'],
    cause: ['The main power cable is missing or not fully latched.', 'Kabel kuasa utama tiada atau tidak dikunci sepenuhnya.'], why: ['This cable carries main power and the standby voltage that lets the board notice the power button.', 'Kabel ini membawa kuasa utama dan voltan siap sedia yang membolehkan papan mengesan butang kuasa.'],
    repair: ['Press the 24-pin plug into the right edge of the board until its latch clicks.', 'Tekan palam 24-pin ke tepi kanan papan sehingga selaknya berbunyi klik.'], prevention: ['Pull gently on the plug after connecting it. A latched plug does not move.', 'Tarik palam perlahan-lahan selepas menyambungnya. Palam yang terkunci tidak bergerak.'], area: AREA.boardPower, flags: [false, false, false], affects: ['motherboard', 'cpu', 'ram'], lesson: 'power-connectors',
  },
  'no-motherboard': {
    title: ['No motherboard installed', 'Tiada papan induk dipasang'], symptom: ['There is nothing for the power button to control.', 'Tiada apa-apa untuk dikawal oleh butang kuasa.'],
    cause: ['The motherboard position is empty.', 'Kedudukan papan induk kosong.'], why: ['The motherboard links every component and starts the boot process.', 'Papan induk menghubungkan setiap komponen dan memulakan proses but.'],
    repair: ['Install a motherboard that matches the CPU socket and the case.', 'Pasang papan induk yang sepadan dengan soket CPU dan casis.'], prevention: ['Choose the CPU and motherboard as a pair.', 'Pilih CPU dan papan induk sebagai pasangan.'], area: AREA.mounting, flags: [false, false, false], affects: ['cpu', 'ram', 'gpu', 'storage'], lesson: 'motherboard-tour',
  },
  'no-case': {
    title: ['Motherboard is still on the bench', 'Papan induk masih di atas meja'], symptom: ['The case power button has no effect.', 'Butang kuasa casis tidak memberi kesan.'],
    cause: ['The board is not mounted, so the case cables cannot reach it.', 'Papan belum dipasang, jadi kabel casis tidak sampai.'], why: ['The case holds the power button, the power supply and the ports that connect to the board.', 'Casis memegang butang kuasa, bekalan kuasa dan port yang bersambung ke papan.'],
    repair: ['Fit the standoffs, mount the board and fasten its screws.', 'Pasang standoff, pasang papan dan ketatkan skru.'], prevention: ['Follow the assembly checklist before the first power-on.', 'Ikut senarai semak pemasangan sebelum menghidupkan kali pertama.'], area: AREA.mounting, flags: [false, false, false], affects: ['motherboard', 'case'], lesson: 'assembly-order',
  },
  'fp-power': {
    title: ['Case power switch not connected', 'Suis kuasa casis tidak disambung'], symptom: ['Pressing the button does nothing, although the board has standby power.', 'Menekan butang tidak memberi kesan, walaupun papan mempunyai kuasa siap sedia.'],
    cause: ['The power switch lead is not on the front panel header.', 'Wayar suis kuasa tidak berada pada pengepala panel hadapan.'], why: ['The button only closes a small circuit between two pins. Without the lead, the board never gets the signal.', 'Butang hanya menutup litar kecil antara dua pin. Tanpa wayar, papan tidak menerima isyarat.'],
    repair: ['Place the power switch lead on pins 6 and 8 of the front panel header.', 'Letakkan wayar suis kuasa pada pin 6 dan 8 pengepala panel hadapan.'], prevention: ['Check the header diagram in the board manual. The layout differs between boards.', 'Semak rajah pengepala dalam manual papan. Susunannya berbeza antara papan.'], area: AREA.front, flags: [false, false, false], affects: ['case', 'motherboard'], lesson: 'no-power',
  },
  'fp-power-wrong': {
    title: ['Power switch lead on the wrong pins', 'Wayar suis kuasa pada pin yang salah'], symptom: ['The button does nothing, but a lead is plugged into the header.', 'Butang tidak berfungsi, tetapi wayar dipalam pada pengepala.'],
    cause: ['The power switch lead sits on pins meant for something else.', 'Wayar suis kuasa berada pada pin untuk fungsi lain.'], why: ['Each pair of pins has one job. The board only listens for the button on the power switch pair.', 'Setiap pasangan pin mempunyai satu tugas. Papan hanya mengesan butang pada pasangan suis kuasa.'],
    repair: ['Move the lead to pins 6 and 8.', 'Alihkan wayar ke pin 6 dan 8.'], prevention: ['Connect front panel leads one at a time with the diagram in view.', 'Sambungkan wayar panel hadapan satu demi satu sambil merujuk rajah.'], area: AREA.front, flags: [false, false, false], affects: ['case', 'motherboard'], lesson: 'no-power',
  },
  'short-risk': {
    title: ['Short-circuit risk under the motherboard', 'Risiko litar pintas di bawah papan induk'], symptom: ['The simulator refuses to power on.', 'Simulator enggan menghidupkan kuasa.'],
    cause: ['The standoffs do not match the holes in the board.', 'Standoff tidak sepadan dengan lubang papan.'], why: ['The back of the board is covered in live solder joints. Standoffs hold it away from the metal tray, and only touch it at the grounded holes.', 'Belakang papan dipenuhi sambungan pateri yang hidup. Standoff menjauhkannya daripada dulang logam, dan hanya menyentuhnya pada lubang yang dibumikan.'],
    repair: ['Take the board out, place one standoff under every mounting hole and nowhere else, then mount it again.', 'Keluarkan papan, letakkan satu standoff di bawah setiap lubang pemasangan sahaja, kemudian pasang semula.'], prevention: ['Hold the board over the tray and count holes against standoffs before you lower it.', 'Pegang papan di atas dulang dan kira lubang berbanding standoff sebelum menurunkannya.'], safety: ['A short circuit can destroy the board, the CPU and the power supply.', 'Litar pintas boleh merosakkan papan, CPU dan bekalan kuasa.'], area: AREA.mounting, flags: [false, false, false], affects: ['motherboard', 'cpu', 'psu'], lesson: 'assembly-order',
  },
  'foreign-cables': {
    title: ['Modular cable from another power supply', 'Kabel modular daripada bekalan kuasa lain'], symptom: ['The simulator refuses to power on.', 'Simulator enggan menghidupkan kuasa.'],
    cause: ['A modular cable from a different unit is plugged in.', 'Kabel modular daripada unit lain dipalam.'], why: ['The plug at the power supply end has no standard pin order. The wrong cable can put 12 V where 5 V or ground belongs.', 'Palam di hujung bekalan kuasa tiada susunan pin standard. Kabel yang salah boleh meletakkan 12 V di tempat 5 V atau bumi.'],
    repair: ['Swap it for the cable that came with the installed unit.', 'Tukar dengan kabel yang datang bersama unit yang dipasang.'], prevention: ['Store modular cables with the power supply they belong to.', 'Simpan kabel modular bersama bekalan kuasanya.'], safety: ['Mixed modular cables have destroyed drives, boards and graphics cards.', 'Kabel modular bercampur pernah merosakkan pemacu, papan dan kad grafik.'], area: AREA.psu, flags: [false, false, false], affects: ['psu', 'storage', 'motherboard'], lesson: 'power-connectors',
  },
  'no-cpu': {
    title: ['No CPU installed', 'Tiada CPU dipasang'], symptom: ['Fans may spin, but the screen stays black and POST never finishes.', 'Kipas mungkin berpusing, tetapi skrin kekal gelap dan POST tidak selesai.'],
    cause: ['The CPU socket is empty.', 'Soket CPU kosong.'], why: ['The CPU executes instructions and initializes essential system operations. Without a functional CPU, the motherboard cannot complete the normal boot process.', 'CPU melaksanakan arahan dan memulakan operasi sistem yang penting. Tanpa CPU yang berfungsi, papan induk tidak dapat melengkapkan proses but biasa.'],
    repair: ['Install a CPU that matches the socket, then close the retention lever.', 'Pasang CPU yang sepadan dengan soket, kemudian tutup tuil penahan.'], prevention: ['Install the CPU while the board is on the bench, where you can see the socket.', 'Pasang CPU semasa papan di atas meja, supaya soket mudah dilihat.'], area: AREA.cpu, flags: [false, false, false], affects: ['ram', 'gpu', 'storage'], lesson: 'processor',
  },
  'cpu-loose': {
    title: ['CPU not locked in its socket', 'CPU tidak dikunci dalam soket'], symptom: ['The CPU indicator lights up and there is no picture.', 'Penunjuk CPU menyala dan tiada paparan.'],
    cause: ['The retention lever is open, so the contacts do not press firmly.', 'Tuil penahan terbuka, jadi sentuhan tidak ditekan dengan kuat.'], why: ['Hundreds of contacts need even pressure. If some float, the CPU cannot start.', 'Ratusan sentuhan memerlukan tekanan sekata. Jika ada yang terapung, CPU tidak boleh bermula.'],
    repair: ['Remove the cooler, check the CPU position and close the lever.', 'Tanggalkan penyejuk, semak kedudukan CPU dan tutup tuil.'], prevention: ['Close the lever as soon as the CPU sits flat.', 'Tutup tuil sebaik CPU terletak rata.'], area: AREA.cpu, flags: [false, false, false], affects: ['motherboard', 'ram'], lesson: 'sockets',
  },
  'cpu-socket': {
    title: ['CPU does not match the socket', 'CPU tidak sepadan dengan soket'], symptom: ['The CPU cannot sit in the socket.', 'CPU tidak boleh diletakkan dalam soket.'],
    cause: ['The CPU and motherboard use different sockets.', 'CPU dan papan induk menggunakan soket berbeza.'], why: ['Sockets differ in size, contact count and signal layout.', 'Soket berbeza dari segi saiz, bilangan sentuhan dan susunan isyarat.'],
    repair: ['Change either the CPU or the motherboard so the sockets match.', 'Tukar CPU atau papan induk supaya soket sepadan.'], prevention: ['Compare socket names before buying.', 'Bandingkan nama soket sebelum membeli.'], area: AREA.cpu, flags: [false, false, false], affects: ['motherboard'], lesson: 'sockets',
  },
  'cpu-firmware': {
    title: ['Motherboard firmware is too old for this CPU', 'Perisian tegar papan induk terlalu lama untuk CPU ini'], symptom: ['The CPU indicator stays on although the CPU is seated and powered.', 'Penunjuk CPU kekal menyala walaupun CPU dipasang dan berkuasa.'],
    cause: ['The board was made before this CPU and does not recognise it.', 'Papan dibuat sebelum CPU ini dan tidak mengenalinya.'], why: ['Firmware holds the start-up instructions for each supported CPU. A newer CPU needs a newer version, even when the socket matches.', 'Perisian tegar menyimpan arahan permulaan untuk setiap CPU yang disokong. CPU baharu memerlukan versi baharu walaupun soket sepadan.'],
    repair: ['Shut down and use USB flashback to update the firmware.', 'Matikan komputer dan gunakan USB flashback untuk mengemas kini perisian tegar.'], prevention: ['Look up the CPU support list on the board maker’s website.', 'Semak senarai sokongan CPU di laman web pengeluar papan.'], area: AREA.cpu, flags: [false, false, false], affects: ['cpu', 'motherboard'], lesson: 'sockets',
  },
  eps: {
    title: ['CPU EPS power disconnected', 'Kuasa EPS CPU tidak disambung'], symptom: ['The fans may move, but the CPU indicator lights up and there is no picture.', 'Kipas mungkin bergerak, tetapi penunjuk CPU menyala dan tiada paparan.'],
    cause: ['The 8-pin EPS cable at the top left of the board is not connected.', 'Kabel EPS 8-pin di bahagian atas kiri papan tidak disambung.'], why: ['The 24-pin cable feeds the board, but the CPU draws far more current than it can carry. The CPU voltage regulators get their own 12 V feed from the EPS cable.', 'Kabel 24-pin membekalkan papan, tetapi CPU menggunakan arus jauh lebih tinggi. Pengatur voltan CPU mendapat bekalan 12 V sendiri daripada kabel EPS.'],
    repair: ['Shut down, switch the power supply off and plug the cable marked CPU into the 8-pin EPS connector.', 'Matikan komputer, matikan suis bekalan kuasa dan palamkan kabel bertanda CPU ke penyambung EPS 8-pin.'], prevention: ['Connect EPS before the graphics card and top fans block the corner.', 'Sambungkan EPS sebelum kad grafik dan kipas atas menghalang sudut itu.'], area: AREA.cpu, flags: [false, false, false], affects: ['cpu', 'motherboard'], lesson: 'cpu-power',
  },
  'eps-wrong': {
    title: ['Wrong cable in the CPU power connector', 'Kabel salah pada penyambung kuasa CPU'], symptom: ['The simulator refuses to power on.', 'Simulator enggan menghidupkan kuasa.'],
    cause: ['A PCIe cable was forced into the EPS connector.', 'Kabel PCIe dipaksa masuk ke penyambung EPS.'], why: ['EPS and PCIe plugs look alike, but 12 V and ground are on opposite sides.', 'Palam EPS dan PCIe kelihatan serupa, tetapi 12 V dan bumi berada di sisi bertentangan.'],
    repair: ['Remove it and use the cable marked CPU or EPS.', 'Tanggalkan dan gunakan kabel bertanda CPU atau EPS.'], prevention: ['Read the label on the plug. Never force a connector.', 'Baca label pada palam. Jangan memaksa penyambung.'], safety: ['Power on this way would short the 12 V supply.', 'Menghidupkan kuasa begini akan melitar pintas bekalan 12 V.'], area: AREA.cpu, flags: [false, false, false], affects: ['cpu', 'motherboard', 'psu'], lesson: 'power-connectors',
  },
  'no-ram': {
    title: ['No memory installed', 'Tiada memori dipasang'], symptom: ['The memory indicator or a repeating beep, and no picture.', 'Penunjuk memori atau bunyi bip berulang, dan tiada paparan.'],
    cause: ['All memory slots are empty.', 'Semua slot memori kosong.'], why: ['The CPU needs working memory to hold the programs it runs, starting with the firmware itself. Storage is far too slow to take its place.', 'CPU memerlukan memori kerja untuk menyimpan program yang dijalankan, bermula dengan perisian tegar. Storan terlalu perlahan untuk menggantikannya.'],
    repair: ['Install at least one matching module, ideally two in slots A2 and B2.', 'Pasang sekurang-kurangnya satu modul sepadan, sebaiknya dua dalam slot A2 dan B2.'], prevention: ['Add memory to your pre-boot checklist.', 'Tambah memori dalam senarai semak sebelum but.'], area: AREA.memory, flags: [false, false, false], affects: ['cpu', 'gpu', 'storage'], lesson: 'ram-basics',
  },
  'ram-unseated': {
    title: ['Memory module not fully seated', 'Modul memori tidak dipasang sepenuhnya'], symptom: ['POST stops at memory, or some memory is missing from the total.', 'POST berhenti pada memori, atau sebahagian memori hilang daripada jumlah.'],
    cause: ['A module is in its slot but the clips have not closed.', 'Modul berada dalam slot tetapi klip belum tertutup.'], why: ['The contacts at the bottom edge must all touch. A module that sits slightly high looks fine but is not connected.', 'Sentuhan di tepi bawah mesti semuanya bersentuh. Modul yang sedikit tinggi kelihatan baik tetapi tidak bersambung.'],
    repair: ['Shut down, then press both ends of the module until the clips click.', 'Matikan komputer, kemudian tekan kedua-dua hujung modul sehingga klip berbunyi.'], prevention: ['Look along the slots. All modules should sit at the same height.', 'Lihat sepanjang slot. Semua modul patut berada pada ketinggian sama.'], area: AREA.memory, flags: [false, false, true], affects: ['cpu'], lesson: 'no-post',
  },
  'ram-generation': {
    title: ['Wrong memory generation', 'Generasi memori salah'], symptom: ['The module does not fit, or memory is never detected.', 'Modul tidak muat, atau memori tidak dikesan.'],
    cause: ['The module and the board use different DDR generations.', 'Modul dan papan menggunakan generasi DDR berbeza.'], why: ['DDR4 and DDR5 use different voltages and signals. The notch is placed differently to prevent mixing them.', 'DDR4 dan DDR5 menggunakan voltan dan isyarat berbeza. Takuk diletakkan berbeza untuk mengelakkan percampuran.'],
    repair: ['Use modules of the generation printed next to the slots.', 'Gunakan modul generasi yang dicetak di sebelah slot.'], prevention: ['Check the board specification before you buy memory.', 'Semak spesifikasi papan sebelum membeli memori.'], area: AREA.memory, flags: [false, false, false], affects: ['motherboard', 'cpu'], lesson: 'ddr',
  },
  'ram-defective': {
    title: ['Defective memory module', 'Modul memori rosak'], symptom: ['The memory indicator stays on even though the modules are seated.', 'Penunjuk memori kekal menyala walaupun modul dipasang.'],
    cause: ['One module has failed.', 'Satu modul telah rosak.'], why: ['During memory training the board tests every module. One bad chip can stop the whole system.', 'Semasa latihan memori, papan menguji setiap modul. Satu cip rosak boleh menghentikan seluruh sistem.'],
    repair: ['Test one module at a time, then replace the bad one.', 'Uji satu modul pada satu masa, kemudian gantikan yang rosak.'], prevention: ['Handle modules by their edges and discharge static first.', 'Pegang modul di tepi dan nyahcas statik dahulu.'], area: AREA.memory, flags: [false, false, false], affects: ['cpu', 'motherboard'], lesson: 'no-post',
  },
  'ram-slots': {
    title: ['Memory modules share one channel', 'Modul memori berkongsi satu saluran'], symptom: ['The computer works, but memory runs in single channel.', 'Komputer berfungsi, tetapi memori berjalan dalam satu saluran.'],
    cause: ['Both modules are on the same channel.', 'Kedua-dua modul berada pada saluran sama.'], why: ['Each channel is a separate path to the CPU. Two modules on one path share its bandwidth and leave the other path idle.', 'Setiap saluran ialah laluan berasingan ke CPU. Dua modul pada satu laluan berkongsi lebar jalur dan laluan lain terbiar.'],
    repair: ['Move the modules to slots A2 and B2.', 'Alihkan modul ke slot A2 dan B2.'], prevention: ['Follow the slot order printed on the board.', 'Ikut susunan slot yang dicetak pada papan.'], area: AREA.memory, flags: [true, true, true], affects: ['cpu'], lesson: 'channels',
  },
  'ram-single': {
    title: ['One memory module', 'Satu modul memori'], symptom: ['The computer works with reduced memory bandwidth.', 'Komputer berfungsi dengan lebar jalur memori berkurangan.'],
    cause: ['Only one module is installed.', 'Hanya satu modul dipasang.'], why: ['One module can only use one of the two memory channels.', 'Satu modul hanya boleh menggunakan satu daripada dua saluran memori.'],
    repair: ['Add a matching second module when you can. This is not a fault.', 'Tambah modul kedua yang sepadan jika boleh. Ini bukan kerosakan.'], prevention: ['Buy memory as a matched pair.', 'Beli memori sebagai pasangan sepadan.'], area: AREA.memory, flags: [true, true, true], affects: ['cpu'], lesson: 'channels',
  },
  'ram-unstable': {
    title: ['Memory settings are unstable', 'Tetapan memori tidak stabil'], symptom: ['Memory training fails after a settings change.', 'Latihan memori gagal selepas perubahan tetapan.'],
    cause: ['The memory profile asks for more speed than this board and CPU can hold.', 'Profil memori meminta kelajuan melebihi keupayaan papan dan CPU ini.'], why: ['Rated memory speeds are overclocks. If the signals cannot stay clean at that speed, the board fails its memory test.', 'Kelajuan memori yang dinilai ialah overclock. Jika isyarat tidak kekal bersih pada kelajuan itu, papan gagal ujian memori.'],
    repair: ['Clear the CMOS to restore defaults, then choose a slower profile.', 'Kosongkan CMOS untuk memulihkan tetapan lalai, kemudian pilih profil lebih perlahan.'], prevention: ['Stay within the board’s supported memory speed.', 'Kekal dalam kelajuan memori yang disokong papan.'], area: AREA.memory, flags: [false, false, true], affects: ['cpu', 'motherboard'], lesson: 'instability',
  },
  'no-graphics': {
    title: ['No working graphics device', 'Tiada peranti grafik berfungsi'], symptom: ['The graphics indicator lights up and the screen stays black.', 'Penunjuk grafik menyala dan skrin kekal gelap.'],
    cause: ['There is no graphics card, and this CPU has no integrated graphics.', 'Tiada kad grafik, dan CPU ini tiada grafik bersepadu.'], why: ['Something has to turn data into a picture. Integrated graphics live inside some CPUs. A discrete card is a separate device with its own memory.', 'Sesuatu mesti menukar data kepada gambar. Grafik bersepadu berada dalam sesetengah CPU. Kad diskret ialah peranti berasingan dengan memori sendiri.'],
    repair: ['Install a graphics card, or use a CPU with integrated graphics.', 'Pasang kad grafik, atau gunakan CPU dengan grafik bersepadu.'], prevention: ['Check whether the CPU name or specification lists integrated graphics.', 'Semak sama ada nama atau spesifikasi CPU menyenaraikan grafik bersepadu.'], area: AREA.graphics, flags: [false, false, false], affects: ['cpu', 'peripheral'], lesson: 'integrated-graphics',
  },
  'gpu-unseated': {
    title: ['Graphics card not fully seated', 'Kad grafik tidak dipasang sepenuhnya'], symptom: ['The graphics indicator lights up and the card is not detected.', 'Penunjuk grafik menyala dan kad tidak dikesan.'],
    cause: ['The card is not pushed all the way into the PCIe slot.', 'Kad tidak ditolak sepenuhnya ke dalam slot PCIe.'], why: ['The edge contacts must line up with the slot contacts. A heavy card that sags can also pull itself loose.', 'Sentuhan tepi mesti sejajar dengan sentuhan slot. Kad berat yang melendut juga boleh terlepas.'],
    repair: ['Shut down, press the card until the slot latch clicks, then fasten the bracket.', 'Matikan komputer, tekan kad sehingga selak slot berbunyi klik, kemudian pasang pendakap.'], prevention: ['Fasten the bracket screws, and support long cards.', 'Ketatkan skru pendakap, dan sokong kad yang panjang.'], area: AREA.graphics, flags: [false, false, false], affects: ['peripheral'], lesson: 'pcie',
  },
  'gpu-unsecured': {
    title: ['Graphics card bracket not fastened', 'Pendakap kad grafik tidak diketatkan'], symptom: ['The card works but can move.', 'Kad berfungsi tetapi boleh bergerak.'],
    cause: ['The bracket screws are missing.', 'Skru pendakap tiada.'], why: ['The slot alone cannot hold the weight of a graphics card.', 'Slot sahaja tidak mampu menampung berat kad grafik.'],
    repair: ['Fasten the bracket to the case.', 'Pasang pendakap pada casis.'], prevention: ['Always finish with the bracket screws.', 'Sentiasa selesaikan dengan skru pendakap.'], area: AREA.graphics, flags: [true, true, false], affects: ['motherboard'], lesson: 'pcie',
  },
  'gpu-power': {
    title: ['Graphics card power missing', 'Kuasa kad grafik tiada'], symptom: ['The graphics indicator lights up, or the card shows a power warning.', 'Penunjuk grafik menyala, atau kad menunjukkan amaran kuasa.'],
    cause: ['The power cable is not connected to the card.', 'Kabel kuasa tidak disambung ke kad.'], why: ['The PCIe slot supplies up to 75 W. Cards that need more will not start without their own cable.', 'Slot PCIe membekalkan sehingga 75 W. Kad yang memerlukan lebih tidak akan bermula tanpa kabel sendiri.'],
    repair: ['Shut down and connect the PCIe power cable until it latches.', 'Matikan komputer dan sambungkan kabel kuasa PCIe sehingga terkunci.'], prevention: ['Check that every power socket on the card is filled.', 'Pastikan setiap soket kuasa pada kad diisi.'], area: AREA.graphics, flags: [false, false, false], affects: ['peripheral'], lesson: 'gpu-power',
  },
  'display-port': {
    title: ['Monitor plugged into an inactive output', 'Monitor disambung ke output tidak aktif'], symptom: ['The computer sounds normal, but the monitor says there is no signal.', 'Komputer berbunyi normal, tetapi monitor menyatakan tiada isyarat.'],
    cause: ['The display cable goes to an output that no active graphics device uses.', 'Kabel paparan disambung ke output yang tidak digunakan peranti grafik aktif.'], why: ['When a graphics card is active, most boards switch their own video outputs off. Without a card, only the motherboard outputs work.', 'Apabila kad grafik aktif, kebanyakan papan mematikan output video sendiri. Tanpa kad, hanya output papan induk berfungsi.'],
    repair: ['Move the cable to the graphics card. If there is no card, use the motherboard output.', 'Alihkan kabel ke kad grafik. Jika tiada kad, gunakan output papan induk.'], prevention: ['The right ports sit in the horizontal row of the graphics card, lower down.', 'Port yang betul berada di baris mendatar kad grafik, di bahagian bawah.'], area: AREA.display, flags: [true, false, false], affects: ['gpu', 'peripheral'], lesson: 'no-display',
  },
  'display-cable': {
    title: ['Monitor not connected', 'Monitor tidak disambung'], symptom: ['The computer runs, but there is no picture.', 'Komputer berjalan, tetapi tiada gambar.'],
    cause: ['The display cable is unplugged.', 'Kabel paparan tidak dipalam.'], why: ['The picture has no path to the monitor. The computer itself is fine.', 'Gambar tiada laluan ke monitor. Komputer itu sendiri baik.'],
    repair: ['Connect a DisplayPort or HDMI cable at both ends.', 'Sambungkan kabel DisplayPort atau HDMI di kedua-dua hujung.'], prevention: ['Check both ends of the cable first when a screen is blank.', 'Semak kedua-dua hujung kabel dahulu apabila skrin kosong.'], area: AREA.display, flags: [true, false, false], affects: ['peripheral'], lesson: 'no-display',
  },
  'monitor-input': {
    title: ['Monitor set to the wrong input', 'Monitor ditetapkan pada input salah'], symptom: ['The monitor is on but reports no signal.', 'Monitor hidup tetapi melaporkan tiada isyarat.'],
    cause: ['The monitor is listening on a different socket from the one in use.', 'Monitor memantau soket yang berbeza daripada yang digunakan.'], why: ['Monitors have several inputs and show one at a time.', 'Monitor mempunyai beberapa input dan menunjukkan satu pada satu masa.'],
    repair: ['Choose the input that matches the cable in the monitor menu.', 'Pilih input yang sepadan dengan kabel dalam menu monitor.'], prevention: ['Turn on automatic input detection if the monitor has it.', 'Hidupkan pengesanan input automatik jika monitor menyokongnya.'], area: AREA.display, flags: [true, false, false], affects: ['peripheral'], lesson: 'display-connections',
  },
  'monitor-power': {
    title: ['Monitor has no power', 'Monitor tiada kuasa'], symptom: ['The monitor light is off, while the computer runs normally.', 'Lampu monitor mati, sedangkan komputer berjalan normal.'],
    cause: ['The monitor power cord is not connected.', 'Kord kuasa monitor tidak disambung.'], why: ['A monitor is a separate device with its own power cord.', 'Monitor ialah peranti berasingan dengan kord kuasa sendiri.'],
    repair: ['Connect the monitor power cord.', 'Sambungkan kord kuasa monitor.'], prevention: ['Look for the monitor power light before you open the computer.', 'Lihat lampu kuasa monitor sebelum membuka komputer.'], area: AREA.display, flags: [true, false, false], affects: ['peripheral'], lesson: 'no-display',
  },
  'no-storage': {
    title: ['No storage drive', 'Tiada pemacu storan'], symptom: ['POST passes, then the screen says there is no bootable device.', 'POST lulus, kemudian skrin menyatakan tiada peranti boleh but.'],
    cause: ['No drive is installed.', 'Tiada pemacu dipasang.'], why: ['Memory forgets everything without power. Storage keeps the operating system, so without a drive there is nothing to load.', 'Memori melupakan semuanya tanpa kuasa. Storan menyimpan sistem pengendalian, jadi tanpa pemacu tiada apa untuk dimuatkan.'],
    repair: ['Install a drive that contains an operating system.', 'Pasang pemacu yang mengandungi sistem pengendalian.'], prevention: ['Check that the drive appears in the BIOS after assembly.', 'Pastikan pemacu muncul dalam BIOS selepas pemasangan.'], area: AREA.storage, flags: [false, true, false], affects: ['motherboard'], lesson: 'boot-drives',
  },
  'no-os': {
    title: ['No operating system on the drive', 'Tiada sistem pengendalian pada pemacu'], symptom: ['The drive is detected, but the computer reports no bootable device.', 'Pemacu dikesan, tetapi komputer melaporkan tiada peranti boleh but.'],
    cause: ['The drive is empty.', 'Pemacu kosong.'], why: ['A new drive is blank. The operating system is software that you install onto it.', 'Pemacu baharu kosong. Sistem pengendalian ialah perisian yang anda pasang padanya.'],
    repair: ['Install an operating system from a USB installer.', 'Pasang sistem pengendalian daripada pemasang USB.'], prevention: ['Prepare a USB installer before you build.', 'Sediakan pemasang USB sebelum membina.'], area: AREA.storage, flags: [false, true, false], affects: ['storage'], lesson: 'operating-systems',
  },
  'sata-data': {
    title: ['SATA data cable disconnected', 'Kabel data SATA tidak disambung'], symptom: ['The drive has power but does not appear in the BIOS.', 'Pemacu mempunyai kuasa tetapi tidak muncul dalam BIOS.'],
    cause: ['The data cable between the drive and the motherboard is missing.', 'Kabel data antara pemacu dan papan induk tiada.'], why: ['A SATA drive needs two connections. Power runs it, and the data cable lets it talk to the board.', 'Pemacu SATA memerlukan dua sambungan. Kuasa menghidupkannya, dan kabel data membolehkannya berkomunikasi dengan papan.'],
    repair: ['Shut down and connect the small L-shaped data cable at both ends.', 'Matikan komputer dan sambungkan kabel data kecil berbentuk L di kedua-dua hujung.'], prevention: ['Count two cables for every SATA drive.', 'Kira dua kabel untuk setiap pemacu SATA.'], area: AREA.storage, flags: [false, true, false], affects: ['storage', 'motherboard'], lesson: 'storage-interfaces',
  },
  'sata-power': {
    title: ['SATA power cable disconnected', 'Kabel kuasa SATA tidak disambung'], symptom: ['The drive makes no sound and does not appear in the BIOS.', 'Pemacu tidak berbunyi dan tidak muncul dalam BIOS.'],
    cause: ['The power cable from the power supply is missing.', 'Kabel kuasa daripada bekalan kuasa tiada.'], why: ['The data cable carries no operating power, so the drive never starts.', 'Kabel data tidak membawa kuasa operasi, jadi pemacu tidak bermula.'],
    repair: ['Shut down and connect the wide SATA power plug.', 'Matikan komputer dan sambungkan palam kuasa SATA yang lebar.'], prevention: ['Count two cables for every SATA drive.', 'Kira dua kabel untuk setiap pemacu SATA.'], area: AREA.storage, flags: [false, true, false], affects: ['storage', 'psu'], lesson: 'storage-interfaces',
  },
  'sata-disabled': {
    title: ['SATA ports disabled in the BIOS', 'Port SATA dimatikan dalam BIOS'], symptom: ['Both cables are connected, but the drive is not listed.', 'Kedua-dua kabel disambung, tetapi pemacu tidak disenaraikan.'],
    cause: ['The SATA controller is switched off in the firmware settings.', 'Pengawal SATA dimatikan dalam tetapan perisian tegar.'], why: ['A disabled controller ignores every drive attached to it.', 'Pengawal yang dimatikan mengabaikan setiap pemacu yang disambung.'],
    repair: ['Enter the BIOS and enable SATA, or restore defaults.', 'Masuk ke BIOS dan hidupkan SATA, atau pulihkan tetapan lalai.'], prevention: ['Note what you change in the BIOS.', 'Catat apa yang anda ubah dalam BIOS.'], area: AREA.storage, flags: [false, true, false], affects: ['storage'], lesson: 'storage-interfaces',
  },
  'm2-protocol': {
    title: ['M.2 slot does not support this drive', 'Slot M.2 tidak menyokong pemacu ini'], symptom: ['The drive fits, but the BIOS does not list it.', 'Pemacu muat, tetapi BIOS tidak menyenaraikannya.'],
    cause: ['The drive speaks SATA and the slot is wired for NVMe only, or the other way round.', 'Pemacu menggunakan SATA dan slot hanya untuk NVMe, atau sebaliknya.'], why: ['M.2 is only a shape. The slot decides whether PCIe lanes or a SATA link reach the drive.', 'M.2 hanyalah bentuk. Slot menentukan sama ada lorong PCIe atau pautan SATA sampai ke pemacu.'],
    repair: ['Use a drive with the right protocol, or move it to a slot that supports it.', 'Gunakan pemacu dengan protokol betul, atau alihkan ke slot yang menyokongnya.'], prevention: ['Read the M.2 table in the board manual.', 'Baca jadual M.2 dalam manual papan.'], area: AREA.storage, flags: [false, true, false], affects: ['storage', 'motherboard'], lesson: 'storage-interfaces',
  },
  'm2-unseated': {
    title: ['M.2 drive not secured', 'Pemacu M.2 tidak dikemaskan'], symptom: ['The drive is missing from the BIOS and one end stands up.', 'Pemacu tiada dalam BIOS dan satu hujungnya terangkat.'],
    cause: ['The mounting screw is missing, so the drive springs up.', 'Skru pemasangan tiada, jadi pemacu terangkat.'], why: ['The connector is sprung. The screw keeps the drive flat and its contacts pressed.', 'Penyambung mempunyai spring. Skru mengekalkan pemacu rata dan sentuhannya tertekan.'],
    repair: ['Shut down, press the drive flat and fasten its screw.', 'Matikan komputer, tekan pemacu rata dan pasang skru.'], prevention: ['Keep the tiny M.2 screw in a dish while you work.', 'Simpan skru kecil M.2 dalam bekas semasa bekerja.'], area: AREA.storage, flags: [false, true, false], affects: ['storage'], lesson: 'nvme',
  },
  'storage-intermittent': {
    title: ['Failing SATA data cable', 'Kabel data SATA yang semakin rosak'], symptom: ['The drive appears on some starts and vanishes on others.', 'Pemacu muncul pada sesetengah permulaan dan hilang pada yang lain.'],
    cause: ['The SATA data cable is damaged inside.', 'Kabel data SATA rosak di dalam.'], why: ['A broken conductor connects or not depending on how the cable lies. Faults that come and go often live in cables and connectors.', 'Konduktor yang putus bersambung atau tidak bergantung pada kedudukan kabel. Kerosakan sekejap-sekejap selalunya pada kabel dan penyambung.'],
    repair: ['Replace the SATA data cable, then start the computer twice to confirm.', 'Gantikan kabel data SATA, kemudian mulakan komputer dua kali untuk pengesahan.'], prevention: ['Avoid sharp bends in data cables.', 'Elakkan lenturan tajam pada kabel data.'], area: AREA.storage, flags: [false, true, true], affects: ['storage'], lesson: 'instability',
  },
  'no-cooler': {
    title: ['CPU has no cooler', 'CPU tiada penyejuk'], symptom: ['A safety warning before power-on. If started, the system shuts down within seconds.', 'Amaran keselamatan sebelum dihidupkan. Jika dimulakan, sistem terpadam dalam beberapa saat.'],
    cause: ['No CPU cooler is installed.', 'Tiada penyejuk CPU dipasang.'], why: ['The CPU turns all its power into heat in an area smaller than a stamp. Without a cooler, that heat has nowhere to go, so protection circuits cut the power.', 'CPU menukar semua kuasanya kepada haba dalam kawasan lebih kecil daripada setem. Tanpa penyejuk, haba tiada tempat keluar, jadi litar perlindungan memutuskan kuasa.'],
    repair: ['Fit a compatible cooler with thermal paste and connect its fan.', 'Pasang penyejuk serasi dengan pes haba dan sambungkan kipasnya.'], prevention: ['Never start a computer without a mounted cooler, even for a quick test.', 'Jangan mulakan komputer tanpa penyejuk, walaupun untuk ujian singkat.'], safety: ['Do not try this on a real computer. Repeated overheating shortens the life of the CPU.', 'Jangan cuba pada komputer sebenar. Kepanasan berulang memendekkan hayat CPU.'], area: AREA.cooling, flags: [false, false, true], affects: ['cpu', 'motherboard'], lesson: 'thermal-protection',
  },
  'cooler-loose': {
    title: ['CPU cooler is loose', 'Penyejuk CPU longgar'], symptom: ['The computer starts, then slows down as temperatures climb.', 'Komputer bermula, kemudian menjadi perlahan apabila suhu naik.'],
    cause: ['The cooler screws are not tightened evenly.', 'Skru penyejuk tidak diketatkan secara sekata.'], why: ['Heat crosses only where metal and paste press together. A tilted cooler leaves gaps of air, which insulates.', 'Haba hanya berpindah di mana logam dan pes bersentuhan. Penyejuk yang senget meninggalkan ruang udara, yang menebat.'],
    repair: ['Shut down and tighten the screws in a cross pattern.', 'Matikan komputer dan ketatkan skru dalam corak silang.'], prevention: ['Turn each screw a little at a time, corner to opposite corner.', 'Putar setiap skru sedikit demi sedikit, dari sudut ke sudut bertentangan.'], area: AREA.cooling, flags: [true, true, true], affects: ['cpu'], lesson: 'overheating',
  },
  'cooler-film': {
    title: ['Protective film left on the cooler', 'Filem pelindung tertinggal pada penyejuk'], symptom: ['CPU temperature jumps as soon as there is a load.', 'Suhu CPU melonjak sebaik ada beban.'],
    cause: ['The plastic film was not removed from the contact plate.', 'Filem plastik tidak ditanggalkan dari plat sentuhan.'], why: ['Plastic conducts heat hundreds of times worse than copper.', 'Plastik mengalirkan haba ratusan kali lebih teruk daripada tembaga.'],
    repair: ['Remove the cooler, peel off the film, apply fresh paste and mount it again.', 'Tanggalkan penyejuk, tanggalkan filem, sapukan pes baharu dan pasang semula.'], prevention: ['Look at the contact plate right before you mount the cooler.', 'Lihat plat sentuhan sejurus sebelum memasang penyejuk.'], area: AREA.cooling, flags: [true, true, true], affects: ['cpu'], lesson: 'thermal-paste',
  },
  'no-paste': {
    title: ['No thermal paste', 'Tiada pes haba'], symptom: ['The CPU runs hot and slows down under load.', 'CPU panas dan menjadi perlahan semasa beban.'],
    cause: ['There is no thermal compound between the CPU and the cooler.', 'Tiada sebatian haba antara CPU dan penyejuk.'], why: ['Both metal surfaces are slightly rough. Without paste, the tiny gaps fill with air and block heat.', 'Kedua-dua permukaan logam sedikit kasar. Tanpa pes, ruang kecil dipenuhi udara dan menyekat haba.'],
    repair: ['Remove the cooler, clean both surfaces and apply a pea-sized amount.', 'Tanggalkan penyejuk, bersihkan kedua-dua permukaan dan sapukan saiz kacang pis.'], prevention: ['Check whether the cooler has pre-applied paste.', 'Semak sama ada penyejuk mempunyai pes siap sapu.'], area: AREA.cooling, flags: [true, true, true], affects: ['cpu'], lesson: 'thermal-paste',
  },
  'paste-amount': {
    title: ['Wrong amount of thermal paste', 'Jumlah pes haba salah'], symptom: ['Temperatures are a little higher than expected.', 'Suhu sedikit lebih tinggi daripada jangkaan.'],
    cause: ['Too much or too little paste was applied.', 'Pes disapu terlalu banyak atau terlalu sedikit.'], why: ['Paste should fill gaps, not form a thick layer. Too little leaves dry spots.', 'Pes patut mengisi ruang, bukan membentuk lapisan tebal. Terlalu sedikit meninggalkan tompok kering.'],
    repair: ['Clean the surfaces and apply a pea-sized amount.', 'Bersihkan permukaan dan sapukan saiz kacang pis.'], prevention: ['Follow the amount in the cooler manual.', 'Ikut jumlah dalam manual penyejuk.'], area: AREA.cooling, flags: [true, true, true], affects: ['cpu'], lesson: 'thermal-paste',
  },
  'paste-uneven': {
    title: ['Thermal paste on one side only', 'Pes haba pada satu sisi sahaja'], symptom: ['The CPU runs a little hot, and some cores are hotter than others.', 'CPU sedikit panas, dan sesetengah teras lebih panas daripada yang lain.'],
    cause: ['The dab of paste was off centre, so part of the lid stayed dry.', 'Titik pes tidak di tengah, jadi sebahagian penutup kekal kering.'], why: ['The cooler presses paste outward from where it lands. A dab near the edge never reaches the far side.', 'Penyejuk menekan pes keluar dari tempat ia diletakkan. Titik berhampiran tepi tidak sampai ke sisi yang jauh.'],
    repair: ['Remove the cooler, clean both surfaces and put one dab in the middle.', 'Tanggalkan penyejuk, bersihkan kedua-dua permukaan dan letak satu titik di tengah.'], prevention: ['Aim for the centre of the lid.', 'Sasarkan bahagian tengah penutup.'], area: AREA.cooling, flags: [true, true, true], affects: ['cpu'], lesson: 'thermal-paste',
  },
  'cooler-uneven': {
    title: ['Uneven cooler pressure', 'Tekanan penyejuk tidak sekata'], symptom: ['Every cooler screw is tight, but the CPU is hotter than it should be.', 'Semua skru penyejuk ketat, tetapi CPU lebih panas daripada sepatutnya.'],
    cause: ['One side was tightened before the other, so the base sits at an angle.', 'Satu sisi diketatkan sebelum yang lain, jadi tapaknya condong.'], why: ['A tilted base touches only one edge of the CPU. The paste is thick on the other side.', 'Tapak yang condong hanya menyentuh satu tepi CPU. Pes menjadi tebal di sisi yang lain.'],
    repair: ['Loosen the screws and tighten them again a little at a time, corner to corner.', 'Longgarkan skru dan ketatkan semula sedikit demi sedikit, dari sudut ke sudut.'], prevention: ['Cross to the opposite screw after every turn.', 'Menyeberang ke skru bertentangan selepas setiap pusingan.'], area: AREA.cooling, flags: [true, true, true], affects: ['cpu', 'cooler'], lesson: 'air-cooling',
  },
  'board-loose': {
    title: ['Motherboard screws missing', 'Skru papan induk tiada'], symptom: ['The board moves when you plug something in.', 'Papan bergerak apabila sesuatu dipalam.'],
    cause: ['The board rests on its standoffs without all of its screws.', 'Papan terletak di atas standoff tanpa semua skrunya.'], why: ['The screws stop the board from bending and connect it to the case earth.', 'Skru menghalang papan daripada melentur dan menyambungkannya ke bumi casis.'],
    repair: ['Fasten every screw until it is snug.', 'Pasang setiap skru sehingga kemas.'], prevention: ['Count the screws against the holes in the board.', 'Kira skru berbanding lubang pada papan.'], area: AREA.mounting, flags: [true, true, false], affects: ['motherboard', 'case'], lesson: 'motherboard-tour',
  },
  'fan-hub': {
    title: ['Fan hub has no power', 'Hab kipas tiada kuasa'], symptom: ['The CPU fan turns, but every case fan stands still.', 'Kipas CPU berpusing, tetapi semua kipas casis tidak bergerak.'],
    cause: ['The SATA power plug of the fan hub is not connected.', 'Palam kuasa SATA untuk hab kipas tidak disambung.'], why: ['A hub takes its power from the power supply. The motherboard header only tells it how fast to run.', 'Hab mengambil kuasa dari bekalan kuasa. Pengepala papan induk hanya memberitahu kelajuannya.'],
    repair: ['Connect a SATA power plug to the hub.', 'Sambungkan palam kuasa SATA ke hab.'], prevention: ['When all case fans stop together, look for what they share.', 'Apabila semua kipas casis berhenti serentak, cari apa yang dikongsi.'], area: AREA.airflow, flags: [true, true, true], affects: ['fan', 'case'], lesson: 'airflow',
  },
  'boot-order': {
    title: ['Wrong boot order', 'Susunan but salah'], symptom: ['POST passes, the drive is listed, and the screen still says that nothing can start.', 'POST lulus, pemacu disenaraikan, dan skrin masih menyatakan tiada apa yang boleh dimulakan.'],
    cause: ['The firmware tries a device without a system first, and is not allowed to try the next one.', 'Perisian tegar mencuba peranti tanpa sistem dahulu, dan tidak dibenarkan mencuba yang seterusnya.'], why: ['The firmware follows its list. A forgotten USB stick or a new drive at the top hides the drive that holds the system.', 'Perisian tegar mengikut senarainya. Pemacu USB yang tertinggal atau pemacu baharu di atas senarai menyembunyikan pemacu yang mempunyai sistem.'],
    repair: ['Move the drive with the system to the top of the boot order in the BIOS, or unplug the USB stick.', 'Alihkan pemacu yang mempunyai sistem ke atas susunan but dalam BIOS, atau cabut pemacu USB.'], prevention: ['Unplug USB sticks when you finish with them.', 'Cabut pemacu USB selepas digunakan.'], area: AREA.storage, flags: [false, true, false], affects: ['storage', 'motherboard'], lesson: 'boot-drives',
  },
  'cpu-fan': {
    title: ['CPU fan disconnected', 'Kipas CPU tidak disambung'], symptom: ['The firmware warns about the CPU fan, and the CPU heats up.', 'Perisian tegar memberi amaran tentang kipas CPU, dan CPU menjadi panas.'],
    cause: ['The fan cable is not on the CPU_FAN header.', 'Kabel kipas tidak berada pada pengepala CPU_FAN.'], why: ['The heatsink needs moving air to release its heat. The board also reads the fan speed from this header, so it can warn you.', 'Sink haba memerlukan udara bergerak untuk melepaskan haba. Papan juga membaca kelajuan kipas dari pengepala ini untuk memberi amaran.'],
    repair: ['Shut down and connect the fan to CPU_FAN.', 'Matikan komputer dan sambungkan kipas ke CPU_FAN.'], prevention: ['Connect the fan as soon as the cooler is mounted.', 'Sambungkan kipas sebaik penyejuk dipasang.'], area: AREA.cooling, flags: [true, true, true], affects: ['cpu'], lesson: 'overheating',
  },
  pump: {
    title: ['Liquid cooler pump disconnected', 'Pam penyejuk cecair tidak disambung'], symptom: ['The computer starts, then shuts down as the CPU overheats.', 'Komputer bermula, kemudian terpadam apabila CPU terlalu panas.'],
    cause: ['The pump cable is not connected to AIO_PUMP.', 'Kabel pam tidak disambung ke AIO_PUMP.'], why: ['Still liquid cannot carry heat to the radiator. The fans may spin, but they cool a radiator that never gets warm.', 'Cecair yang pegun tidak dapat membawa haba ke radiator. Kipas mungkin berpusing, tetapi menyejukkan radiator yang tidak pernah panas.'],
    repair: ['Shut down and connect the pump cable.', 'Matikan komputer dan sambungkan kabel pam.'], prevention: ['Check the pump speed in the BIOS after building.', 'Semak kelajuan pam dalam BIOS selepas membina.'], area: AREA.cooling, flags: [false, true, true], affects: ['cpu'], lesson: 'liquid-cooling',
  },
  airflow: {
    title: ['Poor case airflow', 'Aliran udara casis lemah'], symptom: ['The computer boots normally, but heat builds up under long loads.', 'Komputer but dengan normal, tetapi haba terkumpul semasa beban panjang.'],
    cause: ['Case fans are missing, unplugged or all pointing the same way.', 'Kipas casis tiada, dicabut atau semuanya menghala arah sama.'], why: ['Coolers move heat into the case air. That air must leave and be replaced by cool air.', 'Penyejuk memindahkan haba ke udara casis. Udara itu mesti keluar dan digantikan dengan udara sejuk.'],
    repair: ['Set front fans to pull air in and rear or top fans to push it out, and connect them.', 'Tetapkan kipas depan menarik udara masuk dan kipas belakang atau atas menolak keluar, dan sambungkan.'], prevention: ['Follow the arrow on the fan frame. It shows the airflow direction.', 'Ikut anak panah pada bingkai kipas. Ia menunjukkan arah aliran udara.'], area: AREA.airflow, flags: [true, true, true], affects: ['cpu', 'gpu'], lesson: 'airflow',
  },
  dust: {
    title: ['Dust blocks the airflow', 'Habuk menyekat aliran udara'], symptom: ['Loud fans, high temperatures and slow performance under load.', 'Kipas bising, suhu tinggi dan prestasi perlahan semasa beban.'],
    cause: ['Filters and heatsinks are clogged with dust.', 'Penapis dan sink haba tersumbat dengan habuk.'], why: ['Dust blocks the gaps between fins, so the fans cannot push air through.', 'Habuk menyekat ruang antara sirip, jadi kipas tidak dapat menolak udara.'],
    repair: ['Shut down, then clean the filters, fans and heatsinks.', 'Matikan komputer, kemudian bersihkan penapis, kipas dan sink haba.'], prevention: ['Clean the filters every few months.', 'Bersihkan penapis setiap beberapa bulan.'], area: AREA.airflow, flags: [true, true, true], affects: ['cpu', 'gpu'], lesson: 'overheating',
  },
  'psu-weak': {
    title: ['Power supply too small for the load', 'Bekalan kuasa terlalu kecil untuk beban'], symptom: ['The computer works on the desktop and shuts off during games or rendering.', 'Komputer berfungsi di desktop dan terpadam semasa permainan atau rendering.'],
    cause: ['Estimated peak power is higher than the rating of the unit.', 'Anggaran kuasa puncak melebihi penarafan unit.'], why: ['Idle parts draw little power. Under load the CPU and graphics card draw several times more, and overload protection cuts the power.', 'Bahagian yang terbiar menggunakan sedikit kuasa. Semasa beban, CPU dan kad grafik menggunakan beberapa kali ganda, dan perlindungan beban lampau memutuskan kuasa.'],
    repair: ['Fit a power supply with enough headroom and use its own cables.', 'Pasang bekalan kuasa dengan ruang mencukupi dan gunakan kabelnya sendiri.'], prevention: ['Leave roughly 20 to 30 percent above the estimated peak.', 'Tinggalkan kira-kira 20 hingga 30 peratus melebihi anggaran puncak.'], area: AREA.psu, flags: [true, true, true], affects: ['cpu', 'gpu'], lesson: 'instability',
  },
  'psu-loose': {
    title: ['Power supply not fastened', 'Bekalan kuasa tidak diketatkan'], symptom: ['The unit can move when you push in the cord.', 'Unit boleh bergerak apabila kord ditolak.'],
    cause: ['The rear screws are missing.', 'Skru belakang tiada.'], why: ['A heavy unit that moves can strain its cables.', 'Unit berat yang bergerak boleh menegangkan kabelnya.'],
    repair: ['Fasten the four rear screws.', 'Pasang empat skru belakang.'], prevention: ['Secure it before you connect cables.', 'Kemaskan sebelum menyambung kabel.'], area: AREA.psu, flags: [true, true, false], affects: ['case'], lesson: 'psu',
  },
  'psu-vent': {
    title: ['Power supply fan is blocked', 'Kipas bekalan kuasa tersekat'], symptom: ['The unit runs hotter and louder.', 'Unit lebih panas dan bising.'],
    cause: ['The fan faces the shroud instead of the vent.', 'Kipas menghala ke penutup dan bukannya lubang udara.'], why: ['The unit needs its own supply of fresh air.', 'Unit memerlukan udara segarnya sendiri.'],
    repair: ['Turn the unit so its fan faces the vented panel.', 'Pusingkan unit supaya kipas menghala ke panel berlubang.'], prevention: ['Find the case vent before you slide the unit in.', 'Cari lubang udara casis sebelum memasukkan unit.'], area: AREA.psu, flags: [true, true, true], affects: ['psu'], lesson: 'psu',
  },
  cmos: {
    title: ['CMOS battery missing or flat', 'Bateri CMOS tiada atau habis'], symptom: ['The clock and settings may reset after the power is unplugged.', 'Jam dan tetapan mungkin diset semula selepas kuasa dicabut.'],
    cause: ['The coin cell on the board is missing or empty.', 'Bateri syiling pada papan tiada atau habis.'], why: ['It keeps the clock running while the computer has no power. Many boards store settings in flash memory instead, so the effect varies.', 'Ia mengekalkan jam semasa komputer tiada kuasa. Banyak papan menyimpan tetapan dalam memori flash, jadi kesannya berbeza.'],
    repair: ['Fit a new CR2032 cell and set the clock.', 'Pasang sel CR2032 baharu dan tetapkan jam.'], prevention: ['Replace it when the clock starts to drift, usually after several years.', 'Gantikan apabila jam mula lari, biasanya selepas beberapa tahun.'], area: AREA.ports, flags: [true, true, false], affects: ['motherboard'], lesson: 'motherboard-tour',
  },
  'led-reversed': {
    title: ['LED lead reversed', 'Wayar LED terbalik'], symptom: ['A case light stays dark. Everything else works.', 'Lampu casis kekal gelap. Yang lain berfungsi.'],
    cause: ['Plus and minus are swapped on an LED lead.', 'Positif dan negatif bertukar pada wayar LED.'], why: ['An LED only conducts in one direction. Reversing it does no harm and does not affect the boot.', 'LED hanya mengalirkan arus satu arah. Menterbalikkannya tidak berbahaya dan tidak menjejaskan but.'],
    repair: ['Turn the lead around so plus meets plus.', 'Terbalikkan wayar supaya positif bertemu positif.'], prevention: ['The coloured wire is usually plus.', 'Wayar berwarna biasanya positif.'], area: AREA.front, flags: [true, true, false], affects: ['case'], lesson: 'motherboard-tour',
  },
  'front-usb': {
    title: ['Front USB not connected', 'USB hadapan tidak disambung'], symptom: ['The front USB ports do nothing.', 'Port USB hadapan tidak berfungsi.'],
    cause: ['The USB cable is not on its header.', 'Kabel USB tidak berada pada pengepalanya.'], why: ['Front ports are only sockets. The motherboard does the work.', 'Port hadapan hanyalah soket. Papan induk yang melakukan kerja.'],
    repair: ['Connect the wide USB 3 plug. Line up the key and do not bend the pins.', 'Sambungkan palam USB 3 yang lebar. Sejajarkan kunci dan jangan bengkokkan pin.'], prevention: ['Test every front port after the build.', 'Uji setiap port hadapan selepas binaan.'], area: AREA.ports, flags: [true, true, false], affects: ['case'], lesson: 'motherboard-tour',
  },
  'front-audio': {
    title: ['Front audio not connected', 'Audio hadapan tidak disambung'], symptom: ['The front headset jack is silent.', 'Bicu set kepala hadapan senyap.'],
    cause: ['The HD_AUDIO cable is unplugged.', 'Kabel HD_AUDIO dicabut.'], why: ['The jack needs a link to the audio chip on the board.', 'Bicu memerlukan pautan ke cip audio pada papan.'],
    repair: ['Connect it to HD_AUDIO at the bottom left of the board.', 'Sambungkan ke HD_AUDIO di bahagian bawah kiri papan.'], prevention: ['Route this cable early. It has to travel far.', 'Susun kabel ini awal. Ia perlu melalui jarak jauh.'], area: AREA.ports, flags: [true, true, false], affects: ['case'], lesson: 'motherboard-tour',
  },
  'no-keyboard': {
    title: ['No keyboard detected', 'Tiada papan kekunci dikesan'], symptom: ['The computer starts, but you cannot type or enter the BIOS.', 'Komputer bermula, tetapi anda tidak boleh menaip atau memasuki BIOS.'],
    cause: ['The keyboard is not plugged in.', 'Papan kekunci tidak dipalam.'], why: ['Input devices are not needed for POST, but you need one to control the computer.', 'Peranti input tidak diperlukan untuk POST, tetapi anda memerlukannya untuk mengawal komputer.'],
    repair: ['Plug the keyboard into a rear USB port.', 'Palamkan papan kekunci ke port USB belakang.'], prevention: ['Use a wired keyboard for the first start.', 'Gunakan papan kekunci berwayar untuk permulaan pertama.'], area: AREA.display, flags: [true, true, false], affects: ['peripheral'], lesson: 'input-output',
  },
};

export const faults: Record<FaultId, FaultExplanation> = Object.fromEntries(
  Object.entries(rows).map(([id, r]) => [id, {
    title: l(r.title), symptom: l(r.symptom), cause: l(r.cause), why: l(r.why), repair: l(r.repair), prevention: l(r.prevention), area: l(r.area),
    boots: r.flags[0], bios: r.flags[1], performance: r.flags[2], affects: r.affects, lesson: r.lesson, safety: r.safety && l(r.safety),
  }]),
) as Record<FaultId, FaultExplanation>;

const general: Record<Outcome, L> = {
  blocked: { en: 'The simulator stopped you for safety. Look for something that could cause damage, not something that is merely missing.', ms: 'Simulator menghentikan anda demi keselamatan. Cari sesuatu yang boleh menyebabkan kerosakan, bukan sekadar bahagian yang tiada.' },
  'no-power': { en: 'Nothing at all happens, so power never reaches the board. Start at the wall and follow the power.', ms: 'Tiada apa-apa berlaku, jadi kuasa tidak sampai ke papan. Mulakan dari dinding dan ikut laluan kuasa.' },
  'no-start': { en: 'Power is available, but the board does not start. Either the board or the button signal is missing something.', ms: 'Kuasa tersedia, tetapi papan tidak bermula. Papan atau isyarat butang kekurangan sesuatu.' },
  'post-fail': { en: 'The board starts and then stops at a self-test. The indicator tells you which stage failed.', ms: 'Papan bermula dan kemudian berhenti pada ujian kendiri. Penunjuk memberitahu peringkat yang gagal.' },
  'no-display': { en: 'The computer may well be working. Follow the path of the picture from the graphics device to the screen.', ms: 'Komputer mungkin berfungsi. Ikut laluan gambar dari peranti grafik ke skrin.' },
  'no-boot-device': { en: 'POST passed, so the CPU, memory and graphics are fine. The computer cannot find an operating system.', ms: 'POST lulus, jadi CPU, memori dan grafik baik. Komputer tidak dapat mencari sistem pengendalian.' },
  installer: { en: 'The computer started from the USB installer. That is not a fault.', ms: 'Komputer bermula dari pemasang USB. Itu bukan kerosakan.' },
  os: { en: 'The computer boots, so look at what happens under load or what performs worse than it should.', ms: 'Komputer berjaya but, jadi lihat apa yang berlaku semasa beban atau prestasi yang lebih rendah daripada sepatutnya.' },
  'thermal-shutdown': { en: 'The system started and then protected itself from heat.', ms: 'Sistem bermula dan kemudian melindungi dirinya daripada haba.' },
};

/** Three hints, from a general reading of the symptom to the full answer. */
export function hintsFor(id: FaultId, outcome: Outcome): [L, L, L] {
  const f = faults[id];
  return [
    general[outcome],
    { en: `Inspect ${f.area.en}.`, ms: `Periksa ${f.area.ms}.` },
    { en: `${f.cause.en} ${f.repair.en}`, ms: `${f.cause.ms} ${f.repair.ms}` },
  ];
}
