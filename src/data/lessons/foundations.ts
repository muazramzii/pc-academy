import { course, lesson } from './types';

export const basicsExtra = [
  lesson('major-parts', ['The major components', 'Komponen utama'], ['Eight parts make a desktop computer. Learn their names and jobs first, and everything else becomes easier.', 'Lapan bahagian membentuk komputer meja. Pelajari nama dan tugasnya dahulu, dan yang lain menjadi lebih mudah.'], [
    [['The parts that think', 'Bahagian yang berfikir'], ['The CPU calculates, memory holds what it is working on, and the graphics card draws the picture.', 'CPU mengira, memori memegang apa yang sedang dikerjakan, dan kad grafik melukis gambar.']],
    [['The part that remembers', 'Bahagian yang mengingat'], ['An SSD or hard disk keeps the operating system and your files when the power is off.', 'SSD atau cakera keras menyimpan sistem pengendalian dan fail anda apabila kuasa dimatikan.']],
    [['The parts that support them', 'Bahagian yang menyokong'], ['The motherboard connects, the power supply feeds, the cooler removes heat and the case protects.', 'Papan induk menyambung, bekalan kuasa membekalkan, penyejuk mengeluarkan haba dan casis melindungi.']],
  ], ['aurora-b650', 0.3], 'board-map', ['Open three parts in the explorer and read what happens when each one is missing.', 'Buka tiga bahagian dalam peneroka dan baca apa yang berlaku apabila setiap satu tiada.'], '/explorer', [
    [['Which part keeps your files when the computer is off?', 'Bahagian mana menyimpan fail anda apabila komputer dimatikan?'], 2,
      [['Memory', 'Memori'], ['Memory is empty as soon as the power goes.', 'Memori menjadi kosong sebaik sahaja kuasa terputus.']],
      [['The CPU', 'CPU'], ['The CPU calculates. It does not store files.', 'CPU mengira. Ia tidak menyimpan fail.']],
      [['The SSD', 'SSD'], ['Right. Storage keeps data without power.', 'Betul. Storan menyimpan data tanpa kuasa.']]],
    [['What does the motherboard do?', 'Apakah fungsi papan induk?'], 0,
      [['It connects all the other parts', 'Ia menyambungkan semua bahagian lain'], ['Right. Data and power cross it on the way to every part.', 'Betul. Data dan kuasa melaluinya untuk sampai ke setiap bahagian.']],
      [['It cools the CPU', 'Ia menyejukkan CPU'], ['That is the job of the cooler.', 'Itu tugas penyejuk.']],
      [['It turns mains power into 12 V', 'Ia menukar kuasa utama kepada 12 V'], ['The power supply does that.', 'Bekalan kuasa yang melakukannya.']]],
  ]),
  lesson('hardware-safety', ['Working safely with hardware', 'Bekerja dengan selamat'], ['Two dangers matter most: mains electricity for you, and static electricity for the parts.', 'Dua bahaya paling penting: elektrik utama kepada anda, dan elektrik statik kepada bahagian.'], [
    [['Switch off, then unplug', 'Matikan, kemudian cabut'], ['Shut the system down, set the switch on the power supply to O and pull the cord. Hold the power button for a few seconds to drain what is left.', 'Matikan sistem, tetapkan suis bekalan kuasa kepada O dan cabut kord. Tekan butang kuasa beberapa saat untuk menyahcas baki elektrik.']],
    [['Never open a power supply', 'Jangan buka bekalan kuasa'], ['Its capacitors can hold a dangerous charge for a long time after it is unplugged. A faulty unit is replaced as a whole.', 'Kapasitornya boleh menyimpan cas berbahaya lama selepas dicabut. Unit yang rosak diganti sepenuhnya.']],
    [['Discharge yourself', 'Nyahcas diri anda'], ['Touch bare metal of the case before you pick up a part, and again when you come back to the table. Hold boards by their edges.', 'Sentuh logam terdedah pada casis sebelum mengambil bahagian, dan sekali lagi apabila kembali ke meja. Pegang papan di tepinya.']],
  ], ['volt-650', 0], 'power-tree', ['Do the preparation stage of the guided build: make the workplace safe.', 'Lakukan peringkat persediaan binaan berpandu: jadikan tempat kerja selamat.'], '/build', [
    [['A power supply has failed. What do you do?', 'Bekalan kuasa rosak. Apa yang anda lakukan?'], 1,
      [['Open it and look for a blown fuse', 'Buka dan cari fius terbakar'], ['Dangerous. The charge inside can injure you even when it is unplugged.', 'Berbahaya. Cas di dalam boleh mencederakan anda walaupun sudah dicabut.']],
      [['Replace the whole unit', 'Gantikan keseluruhan unit'], ['Right. There is nothing inside for you to repair.', 'Betul. Tiada apa di dalam untuk anda baiki.']],
      [['Tap it until it works', 'Ketuk sehingga ia berfungsi'], ['That does not repair anything and can make it worse.', 'Itu tidak membaiki apa-apa dan boleh memburukkan keadaan.']]],
    [['Why touch bare metal before you handle memory?', 'Mengapa sentuh logam terdedah sebelum memegang memori?'], 0,
      [['It takes away static electricity', 'Ia menghilangkan elektrik statik'], ['Right. A spark you cannot feel can already damage a chip.', 'Betul. Percikan yang tidak terasa pun boleh merosakkan cip.']],
      [['It warms your hands', 'Ia memanaskan tangan'], ['Temperature is not the point here.', 'Suhu bukan sebabnya.']],
      [['It switches the computer off', 'Ia mematikan komputer'], ['Only the switch and the cord do that.', 'Hanya suis dan kord yang melakukannya.']]],
  ]),
];

export const assemblyExtra = [
  lesson('cables', ['Understanding cables', 'Memahami kabel'], ['Most cables carry either power or data. The shape of the plug tells you where it goes.', 'Kebanyakan kabel membawa kuasa atau data. Bentuk palam memberitahu tempatnya.'], [
    [['Power comes from one place', 'Kuasa datang dari satu tempat'], ['Every power cable starts at the power supply: 24-pin for the board, EPS for the CPU, PCIe for the graphics card, SATA for drives.', 'Setiap kabel kuasa bermula dari bekalan kuasa: 24-pin untuk papan, EPS untuk CPU, PCIe untuk kad grafik, SATA untuk pemacu.']],
    [['Small wires come from the case', 'Wayar kecil datang dari casis'], ['The power button, lights, USB and audio sockets on the front each have their own header on the board.', 'Butang kuasa, lampu, USB dan soket audio di hadapan masing-masing mempunyai pengepala sendiri pada papan.']],
    [['Tidy cables help the air', 'Kabel kemas membantu udara'], ['Lead them behind the tray and out through the nearest opening. They must never touch a fan blade.', 'Lalukan di belakang dulang dan keluarkan melalui bukaan terdekat. Ia tidak boleh menyentuh bilah kipas.']],
  ], ['volt-850', 0], 'connectors', ['Route the cables in the tidy cables challenge.', 'Lalukan kabel dalam cabaran kabel kemas.'], '/challenges/tidy-cables', [
    [['Which cable feeds the CPU?', 'Kabel mana membekalkan kuasa kepada CPU?'], 1,
      [['The SATA cable', 'Kabel SATA'], ['SATA cables belong to drives.', 'Kabel SATA untuk pemacu.']],
      [['The 8-pin EPS cable', 'Kabel EPS 8-pin'], ['Right. It plugs in near the top corner of the board.', 'Betul. Ia dipalam berhampiran sudut atas papan.']],
      [['The front USB cable', 'Kabel USB hadapan'], ['That one carries data for the front ports.', 'Kabel itu membawa data untuk port hadapan.']]],
    [['You swap a modular power supply. What about the old cables?', 'Anda menukar bekalan kuasa modular. Bagaimana dengan kabel lama?'], 2,
      [['Keep them, all cables are the same', 'Simpan, semua kabel sama'], ['The plugs may fit while the wiring differs. That destroys parts.', 'Palam mungkin muat tetapi pendawaian berbeza. Itu merosakkan bahagian.']],
      [['Keep only the SATA ones', 'Simpan yang SATA sahaja'], ['Those differ between makers as well.', 'Kabel itu juga berbeza antara pembuat.']],
      [['Replace them with the new ones', 'Gantikan dengan yang baharu'], ['Right. Only use the cables that came with the unit.', 'Betul. Guna hanya kabel yang datang bersama unit itu.']]],
  ]),
  lesson('first-boot', ['The first successful boot', 'But pertama yang berjaya'], ['The first start takes longer than any later one. Know what is normal before you worry.', 'Permulaan pertama mengambil masa lebih lama daripada yang seterusnya. Ketahui apa yang biasa sebelum risau.'], [
    [['A dark screen is normal at first', 'Skrin gelap itu biasa pada mulanya'], ['The board learns the timing of new memory. This can take a minute or more, and it may restart by itself.', 'Papan mempelajari pemasaan memori baharu. Ini boleh mengambil masa seminit atau lebih, dan ia mungkin bermula semula sendiri.']],
    [['Go into the BIOS first', 'Masuk ke BIOS dahulu'], ['Check that the CPU, all the memory and the drive are listed, and that the CPU temperature stays steady.', 'Semak bahawa CPU, semua memori dan pemacu disenaraikan, dan suhu CPU kekal stabil.']],
    [['Then install the system', 'Kemudian pasang sistem'], ['Start from a USB installer, pick the right drive, and add drivers and updates afterwards.', 'Mulakan dari pemasang USB, pilih pemacu yang betul, dan tambah pemacu peranti serta kemas kini selepas itu.']],
  ], ['kestrel-5-760', 0], 'boot-flow', ['Install a system on an empty computer, from the USB stick to the desktop.', 'Pasang sistem pada komputer kosong, dari pemacu USB hingga ke desktop.'], '/os-install', [
    [['New computer, fans spin, black screen for 40 seconds. What now?', 'Komputer baharu, kipas berpusing, skrin gelap 40 saat. Apa sekarang?'], 0,
      [['Wait a little longer', 'Tunggu sebentar lagi'], ['Right. Memory training on the first start takes time.', 'Betul. Latihan memori pada permulaan pertama mengambil masa.']],
      [['Pull the memory out while it runs', 'Cabut memori semasa ia berjalan'], ['Never remove a part with the power on.', 'Jangan tanggalkan bahagian semasa kuasa dihidupkan.']],
      [['Buy a new monitor', 'Beli monitor baharu'], ['Far too early. Nothing points to the monitor yet.', 'Terlalu awal. Belum ada tanda monitor bermasalah.']]],
    [['The BIOS lists 16 GB, but you fitted 32 GB. What does it mean?', 'BIOS menyenaraikan 16 GB, tetapi anda memasang 32 GB. Apa maksudnya?'], 1,
      [['The system will find the rest later', 'Sistem akan menjumpai yang lain kemudian'], ['What the firmware does not see, the system will not see either.', 'Apa yang tidak dilihat perisian tegar, tidak dilihat oleh sistem juga.']],
      [['One module is not seated properly', 'Satu modul tidak terpasang betul'], ['Right. Switch off, press it in until both ends click, and look again.', 'Betul. Matikan, tekan sehingga kedua-dua hujung berbunyi klik, dan semak semula.']],
      [['The drive is full', 'Pemacu penuh'], ['Storage and memory are counted separately.', 'Storan dan memori dikira berasingan.']]],
  ]),
];

export const firmware = course('firmware', ['BIOS and firmware', 'BIOS dan perisian tegar'], ['The small program that wakes the hardware and hands over to the system.', 'Program kecil yang membangunkan perkakasan dan menyerahkan kepada sistem.'], [
  lesson('bios-boot', ['From power button to desktop', 'Dari butang kuasa ke desktop'], ['Between your press and the desktop, the firmware works through a fixed list of checks.', 'Antara tekanan butang dan desktop, perisian tegar melalui senarai semakan yang tetap.'], [
    [['Power first', 'Kuasa dahulu'], ['The power supply waits for steady voltages and then signals the board. Only then does the CPU start.', 'Bekalan kuasa menunggu voltan stabil kemudian memberi isyarat kepada papan. Barulah CPU bermula.']],
    [['Then the self-test (POST)', 'Kemudian ujian kendiri (POST)'], ['CPU, memory, graphics and drives are checked in this order. The step that fails is the one to investigate.', 'CPU, memori, grafik dan pemacu diperiksa mengikut urutan ini. Langkah yang gagal ialah yang perlu disiasat.']],
    [['Then the boot order', 'Kemudian urutan but'], ['The firmware tries each device in the list until one of them holds an operating system.', 'Perisian tegar mencuba setiap peranti dalam senarai sehingga satu daripadanya mempunyai sistem pengendalian.']],
  ], ['aurora-b650', 0], 'boot-flow', ['Watch a start without memory and see which step stops it.', 'Lihat permulaan tanpa memori dan kenal pasti langkah yang menghentikannya.'], '/bios?fault=no-ram', [
    [['The DRAM light stays on. Which step failed?', 'Lampu DRAM kekal menyala. Langkah mana gagal?'], 1,
      [['Loading the operating system', 'Memuatkan sistem pengendalian'], ['The start did not get that far.', 'Permulaan belum sampai ke situ.']],
      [['The memory check', 'Semakan memori'], ['Right. The CPU already passed, memory did not.', 'Betul. CPU sudah lulus, memori belum.']],
      [['The monitor connection', 'Sambungan monitor'], ['The board cannot see whether a monitor cable is loose.', 'Papan tidak dapat mengesan kabel monitor yang longgar.']]],
    [['The self-test passes, then “no bootable device”. Where do you look?', 'Ujian kendiri lulus, kemudian “tiada peranti boleh but”. Di mana anda semak?'], 2,
      [['At the CPU cooler', 'Pada penyejuk CPU'], ['Cooling does not decide what is started.', 'Penyejukan tidak menentukan apa yang dimulakan.']],
      [['At the memory slots', 'Pada slot memori'], ['Memory passed the self-test.', 'Memori telah lulus ujian kendiri.']],
      [['At the drive and the boot order', 'Pada pemacu dan urutan but'], ['Right. Either the drive is missing, empty, or not in the list.', 'Betul. Sama ada pemacu tiada, kosong, atau tidak dalam senarai.']]],
  ]),
  lesson('firmware-settings', ['Firmware settings that matter', 'Tetapan perisian tegar yang penting'], ['Hundreds of settings exist. Four of them solve most everyday questions.', 'Terdapat ratusan tetapan. Empat daripadanya menyelesaikan kebanyakan persoalan harian.'], [
    [['Memory profile', 'Profil memori'], ['Memory starts at a safe standard speed. XMP or EXPO sets the speed on the label. That is overclocking, so test it afterwards.', 'Memori bermula pada kelajuan standard yang selamat. XMP atau EXPO menetapkan kelajuan pada label. Itu overclocking, jadi uji selepasnya.']],
    [['Boot order and fan curve', 'Urutan but dan lengkung kipas'], ['Put the drive with your system first. A fan curve trades noise against temperature.', 'Letakkan pemacu dengan sistem anda di tempat pertama. Lengkung kipas mengimbangi bunyi dengan suhu.']],
    [['Update only with a reason', 'Kemas kini hanya dengan sebab'], ['A new CPU or a known fault is a good reason. Never cut the power during the update, and use only the file for your exact board.', 'CPU baharu atau masalah yang diketahui ialah sebab yang baik. Jangan putuskan kuasa semasa kemas kini, dan guna hanya fail untuk papan anda yang tepat.']],
  ], ['ddr5-32-6000', 0.4], 'timing', ['Change the memory profile and the fan curve in the simulated BIOS. It never touches your own computer.', 'Tukar profil memori dan lengkung kipas dalam BIOS simulasi. Ia tidak menyentuh komputer anda sendiri.'], '/bios', [
    [['Your 6000 MT/s memory runs at 4800. Why?', 'Memori 6000 MT/s anda berjalan pada 4800. Mengapa?'], 0,
      [['The profile is not switched on', 'Profil belum dihidupkan'], ['Right. Boards start at the standard speed until you choose the profile.', 'Betul. Papan bermula pada kelajuan standard sehingga anda memilih profil.']],
      [['The memory is broken', 'Memori rosak'], ['Broken memory causes crashes, not a neat standard speed.', 'Memori rosak menyebabkan ranap, bukan kelajuan standard yang kemas.']],
      [['The drive is too slow', 'Pemacu terlalu perlahan'], ['The drive has no influence on memory speed.', 'Pemacu tidak mempengaruhi kelajuan memori.']]],
    [['When should you update the firmware?', 'Bila anda patut mengemas kini perisian tegar?'], 2,
      [['Every week', 'Setiap minggu'], ['Every update carries a small risk. Without a reason it gains nothing.', 'Setiap kemas kini membawa sedikit risiko. Tanpa sebab ia tiada faedah.']],
      [['During a thunderstorm, to be quick', 'Semasa ribut petir, supaya cepat'], ['A power cut during the update can leave the board unusable.', 'Putus kuasa semasa kemas kini boleh menyebabkan papan tidak boleh digunakan.']],
      [['When a new CPU or a known problem needs it', 'Apabila CPU baharu atau masalah diketahui memerlukannya'], ['Right. Read the notes for your exact board first.', 'Betul. Baca nota untuk papan anda yang tepat dahulu.']]],
  ]),
]);

export const planning = course('planning', ['Planning and upgrades', 'Perancangan dan naik taraf'], ['Choose sizes that fit, find the part that holds you back, and spend money where it counts.', 'Pilih saiz yang muat, cari bahagian yang mengekang, dan belanjakan wang di tempat yang penting.'], [
  lesson('form-factors', ['Motherboard form factors', 'Faktor bentuk papan induk'], ['A form factor fixes the size of the board and the place of its screw holes. It decides which cases fit.', 'Faktor bentuk menetapkan saiz papan dan kedudukan lubang skrunya. Ia menentukan casis yang muat.'], [
    [['ATX, micro ATX and Mini-ITX', 'ATX, micro ATX dan Mini-ITX'], ['ATX is 305 × 244 mm with room for many slots. Micro ATX is shorter. Mini-ITX is 170 × 170 mm with a single slot.', 'ATX ialah 305 × 244 mm dengan ruang untuk banyak slot. Micro ATX lebih pendek. Mini-ITX ialah 170 × 170 mm dengan satu slot.']],
    [['Small fits in large', 'Kecil muat dalam besar'], ['A big case has mounting points for smaller boards. The other way round never works.', 'Casis besar mempunyai titik pemasangan untuk papan lebih kecil. Sebaliknya tidak boleh.']],
    [['Size is not speed', 'Saiz bukan kelajuan'], ['The same CPU runs as fast on a small board. You give up slots, memory sockets and room to work.', 'CPU yang sama berjalan selaju itu pada papan kecil. Anda mengorbankan slot, soket memori dan ruang untuk bekerja.']],
  ], ['aurora-b650i', 0], 'board-map', ['Try the example with a big card in a small case.', 'Cuba contoh kad besar dalam casis kecil.'], '/compatibility?example=5', [
    [['Which board fits in a Mini-ITX case?', 'Papan mana muat dalam casis Mini-ITX?'], 2,
      [['ATX', 'ATX'], ['It is far larger than the case allows.', 'Ia jauh lebih besar daripada yang dibenarkan casis.']],
      [['Micro ATX', 'Micro ATX'], ['Still too large by several centimetres.', 'Masih terlalu besar beberapa sentimeter.']],
      [['Mini-ITX', 'Mini-ITX'], ['Right. Such a case only has mounting points for this size.', 'Betul. Casis itu hanya mempunyai titik pemasangan untuk saiz ini.']]],
    [['What do you give up with a Mini-ITX board?', 'Apa yang anda korbankan dengan papan Mini-ITX?'], 0,
      [['Expansion slots and memory sockets', 'Slot pengembangan dan soket memori'], ['Right. There is one slot and usually two memory sockets.', 'Betul. Terdapat satu slot dan biasanya dua soket memori.']],
      [['CPU speed', 'Kelajuan CPU'], ['The CPU runs at the same speed if it is cooled well.', 'CPU berjalan pada kelajuan sama jika disejukkan dengan baik.']],
      [['Internet access', 'Capaian internet'], ['Network ports exist on boards of every size.', 'Port rangkaian ada pada papan setiap saiz.']]],
  ]),
  lesson('bottlenecks', ['Performance bottlenecks', 'Kekangan prestasi'], ['At any moment one part is the slowest. Which one it is depends on the work, not only on the parts.', 'Pada setiap masa ada satu bahagian paling perlahan. Bahagian mana bergantung pada kerja, bukan hanya pada bahagian itu sendiri.'], [
    [['Look at the load, not at the price', 'Lihat beban, bukan harga'], ['A part near 100% while the others wait is the limit for this work.', 'Bahagian yang hampir 100% sementara yang lain menunggu ialah had untuk kerja ini.']],
    [['Different work, different limit', 'Kerja berbeza, had berbeza'], ['Games usually wait for the graphics card, compiling waits for the CPU, and many open programs wait for memory.', 'Permainan biasanya menunggu kad grafik, mengompil menunggu CPU, dan banyak program terbuka menunggu memori.']],
    [['No single percentage', 'Tiada satu peratusan'], ['A website that gives two parts one “bottleneck percentage” cannot be right, because the answer changes with every program.', 'Laman web yang memberi satu “peratus kekangan” untuk dua bahagian tidak mungkin tepat, kerana jawapannya berubah dengan setiap program.']],
  ], ['vantage-g5', 0.3], 'throttle', ['Run games, programming and an AI model on the same computer and watch the limit change.', 'Jalankan permainan, pengaturcaraan dan model AI pada komputer sama dan lihat had berubah.'], '/performance', [
    [['In a game the graphics card is at 99% and the CPU at 45%. What helps?', 'Dalam permainan, kad grafik 99% dan CPU 45%. Apa yang membantu?'], 1,
      [['A faster CPU', 'CPU lebih laju'], ['The CPU is already waiting.', 'CPU sudah pun menunggu.']],
      [['Lower graphics settings or a faster card', 'Tetapan grafik lebih rendah atau kad lebih laju'], ['Right. The card sets the pace here.', 'Betul. Kad menentukan kadar di sini.']],
      [['A second hard disk', 'Cakera keras kedua'], ['Storage affects loading times, not the frame rate.', 'Storan mempengaruhi masa memuat, bukan kadar bingkai.']]],
    [['Why can the same computer have two different limits?', 'Mengapa komputer sama boleh mempunyai dua had berbeza?'], 2,
      [['Its parts wear out during the day', 'Bahagiannya haus sepanjang hari'], ['Parts do not change that quickly.', 'Bahagian tidak berubah secepat itu.']],
      [['The meter is always wrong', 'Meter sentiasa salah'], ['The meters are fine. The work is different.', 'Meter itu betul. Kerjanya berbeza.']],
      [['Each program uses the parts differently', 'Setiap program menggunakan bahagian secara berbeza'], ['Right. That is why you test with your own work.', 'Betul. Sebab itu anda uji dengan kerja anda sendiri.']]],
  ]),
  lesson('upgrade-planning', ['Planning an upgrade', 'Merancang naik taraf'], ['A good upgrade removes the limit you feel, fits what you own, and leaves the rest alone.', 'Naik taraf yang baik menghilangkan had yang anda rasai, muat dengan apa yang ada, dan membiarkan yang lain.'], [
    [['Start with the problem', 'Mulakan dengan masalah'], ['Write down what is slow. Measure during that work which part is busy.', 'Tulis apa yang perlahan. Ukur semasa kerja itu bahagian mana yang sibuk.']],
    [['Follow the chain', 'Ikuti rantaiannya'], ['A bigger card may need a stronger power supply and a longer case. A new CPU may need a new board and new memory.', 'Kad lebih besar mungkin memerlukan bekalan kuasa lebih kuat dan casis lebih panjang. CPU baharu mungkin memerlukan papan dan memori baharu.']],
    [['Compare the whole cost', 'Banding kos keseluruhan'], ['When three parts have to change for one upgrade, saving for a new platform can be wiser.', 'Apabila tiga bahagian perlu ditukar untuk satu naik taraf, menyimpan wang untuk platform baharu mungkin lebih bijak.']],
  ], ['vantage-g7', 0.5], 'psu-load', ['Take a computer in the budget builder and compare the price of each next upgrade.', 'Ambil sebuah komputer dalam perancang bajet dan banding harga setiap naik taraf seterusnya.'], '/budget', [
    [['A new card needs 220 W more and your supply is almost full. What does the upgrade cost?', 'Kad baharu memerlukan 220 W lagi dan bekalan kuasa anda hampir penuh. Berapa kos naik taraf?'], 1,
      [['Only the card', 'Kad sahaja'], ['The supply would switch off under load.', 'Bekalan kuasa akan terpadam semasa beban.']],
      [['The card and a stronger power supply', 'Kad dan bekalan kuasa lebih kuat'], ['Right. Count every part that has to change.', 'Betul. Kira setiap bahagian yang perlu ditukar.']],
      [['The card and a new monitor', 'Kad dan monitor baharu'], ['The monitor does not deliver power to the card.', 'Monitor tidak membekalkan kuasa kepada kad.']]],
    [['What is the first step of an upgrade?', 'Apakah langkah pertama naik taraf?'], 0,
      [['Find out which part limits your work', 'Ketahui bahagian mana mengehadkan kerja anda'], ['Right. Otherwise you may pay for a part that was already waiting.', 'Betul. Jika tidak, anda mungkin membayar untuk bahagian yang sudah menunggu.']],
      [['Buy the most expensive CPU', 'Beli CPU paling mahal'], ['It may not even fit your board.', 'Ia mungkin tidak muat pada papan anda.']],
      [['Replace everything', 'Gantikan semuanya'], ['Most parts can usually stay.', 'Kebanyakan bahagian biasanya boleh kekal.']]],
  ]),
]);

export const troubleExtra = [
  lesson('multi-fault', ['More than one fault', 'Lebih daripada satu kerosakan'], ['Sometimes a repair works and the computer still fails. A second fault was hiding behind the first.', 'Kadangkala pembaikan berjaya tetapi komputer masih gagal. Kerosakan kedua tersembunyi di sebalik yang pertama.'], [
    [['The first fault hides the next', 'Kerosakan pertama menyembunyikan yang seterusnya'], ['Without power you cannot see that memory is loose. Repair in the order of the start: power, CPU, memory, picture, drive.', 'Tanpa kuasa anda tidak nampak memori longgar. Baiki mengikut urutan permulaan: kuasa, CPU, memori, gambar, pemacu.']],
    [['Test after every change', 'Uji selepas setiap perubahan'], ['One change, one start, one note. If the symptom moved to a later step, your repair was right and you go on.', 'Satu perubahan, satu permulaan, satu catatan. Jika gejala beralih ke langkah kemudian, pembaikan anda betul dan anda teruskan.']],
    [['Look for a common cause', 'Cari punca sama'], ['Several loose parts after a move suggest transport damage. Check everything that can shake loose.', 'Beberapa bahagian longgar selepas berpindah menunjukkan kesan pengangkutan. Periksa semua yang boleh tercabut akibat gegaran.']],
  ], ['ddr5-16-5600', 0], 'triage', ['Repair a computer that crashes only sometimes, and prove that it stays stable.', 'Baiki komputer yang hanya kadang-kadang ranap, dan buktikan ia kekal stabil.'], '/troubleshoot/sometimes', [
    [['You connect the EPS cable. Now the DRAM light is on instead of the CPU light. What does that tell you?', 'Anda menyambung kabel EPS. Kini lampu DRAM menyala menggantikan lampu CPU. Apa maksudnya?'], 0,
      [['The first repair worked, now check memory', 'Pembaikan pertama berjaya, kini semak memori'], ['Right. The start came one step further.', 'Betul. Permulaan maju satu langkah.']],
      [['The repair failed, undo it', 'Pembaikan gagal, batalkan'], ['The CPU light went out, so it did help.', 'Lampu CPU telah padam, jadi ia membantu.']],
      [['The board is broken', 'Papan rosak'], ['A new symptom further along is progress, not damage.', 'Gejala baharu pada langkah kemudian ialah kemajuan, bukan kerosakan.']]],
    [['Why change only one thing at a time?', 'Mengapa tukar satu perkara sahaja pada satu masa?'], 1,
      [['It is faster to swap everything', 'Lebih cepat menukar semuanya'], ['Then you never learn which change helped, and you may add a new fault.', 'Anda tidak akan tahu perubahan mana yang membantu, dan mungkin menambah kerosakan baharu.']],
      [['So you know which change made the difference', 'Supaya anda tahu perubahan mana yang memberi kesan'], ['Right. That is also the proof you need for the report.', 'Betul. Itu juga bukti yang anda perlukan untuk laporan.']],
      [['Because parts only fit one at a time', 'Kerana bahagian hanya muat satu demi satu'], ['Parts fit fine. This is about finding the cause.', 'Bahagian boleh dipasang. Ini tentang mencari punca.']]],
  ]),
];
