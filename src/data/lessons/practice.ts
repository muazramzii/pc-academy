import { course, lesson } from './types';

export const assembly = course('assembly', ['PC assembly', 'Pemasangan komputer'], ['A sensible order of work, and what to check before the first start.', 'Urutan kerja yang munasabah, dan apa yang perlu disemak sebelum hidup kali pertama.'], [
  lesson('assembly-order', ['The order of assembly', 'Urutan pemasangan'], ['There is no single correct order. Some steps depend on others, and the rest is about having room to work.', 'Tiada satu urutan yang betul. Sesetengah langkah bergantung pada yang lain, dan selebihnya tentang ruang untuk bekerja.'], [
    [['Prepare the board outside the case', 'Sediakan papan di luar casis'], ['CPU, memory, M.2 drive and often the cooler are easier to fit on the bench.', 'CPU, memori, pemacu M.2 dan selalunya penyejuk lebih mudah dipasang di atas meja.']],
    [['Then the case', 'Kemudian casis'], ['Standoffs and I/O shield come before the board. The graphics card comes last, because it covers so much.', 'Penyangga dan perisai I/O dahulu sebelum papan. Kad grafik paling akhir kerana ia menutup banyak bahagian.']],
    [['Protect the parts', 'Lindungi bahagian'], ['Unplug the power, touch bare metal of the case before you begin, and hold boards by their edges.', 'Cabut kuasa, sentuh logam terdedah pada casis sebelum mula, dan pegang papan di tepinya.']],
  ], ['frame-mid', 0.6], 'assembly', ['Work through the 17 stages of the guided build.', 'Lalui 17 peringkat binaan berpandu.'], '/build', [
    [['What must be done before the motherboard goes into the case?', 'Apa yang mesti dibuat sebelum papan induk masuk ke casis?'], 1,
      [['Connect the monitor', 'Sambung monitor'], ['That is one of the last steps.', 'Itu salah satu langkah terakhir.']],
      [['Set the standoffs and the I/O shield', 'Pasang penyangga dan perisai I/O'], ['Right. You cannot reach them afterwards.', 'Betul. Anda tidak boleh mencapainya selepas itu.']],
      [['Install the operating system', 'Pasang sistem pengendalian'], ['The computer has to run first.', 'Komputer mesti berfungsi dahulu.']]],
    [['Why is the graphics card fitted late?', 'Mengapa kad grafik dipasang lewat?'], 0,
      [['It blocks access to other connectors', 'Ia menghalang capaian ke penyambung lain'], ['Right. It is also heavy and easy to bump.', 'Betul. Ia juga berat dan mudah terlanggar.']],
      [['It must stay cold', 'Ia mesti kekal sejuk'], ['Nothing heats up during assembly.', 'Tiada apa yang menjadi panas semasa pemasangan.']],
      [['It only fits when power is on', 'Ia hanya muat apabila kuasa dihidupkan'], ['Never install a part with the power on.', 'Jangan pasang bahagian semasa kuasa dihidupkan.']]],
  ]),
  lesson('pre-boot-check', ['The pre-boot inspection', 'Pemeriksaan sebelum but'], ['Two minutes of checking save an hour of searching.', 'Dua minit pemeriksaan menjimatkan sejam pencarian.'], [
    [['Follow the power', 'Ikuti kuasa'], ['24-pin, EPS, graphics card, drives. Push each plug once more.', '24-pin, EPS, kad grafik, pemacu. Tolak setiap palam sekali lagi.']],
    [['Follow the heat', 'Ikuti haba'], ['Cooler secured, film removed, CPU fan or pump connected, no cable in the blades.', 'Penyejuk dikukuhkan, filem ditanggalkan, kipas CPU atau pam disambung, tiada kabel dalam bilah.']],
    [['Look for loose metal', 'Cari logam longgar'], ['A forgotten screw under the board can cause a short circuit. Count your screws.', 'Skru yang tertinggal di bawah papan boleh menyebabkan litar pintas. Kira skru anda.']],
  ], ['aurora-b650', 0], 'assembly', ['Find the safety problem in a computer that must not be switched on yet.', 'Cari masalah keselamatan pada komputer yang belum boleh dihidupkan.'], '/troubleshoot/bare-metal', [
    [['You find one screw left over. What do you do?', 'Anda mendapati satu skru berlebihan. Apa yang dibuat?'], 2,
      [['Switch on and listen', 'Hidupkan dan dengar'], ['If a screw lies under the board, that is the worst moment.', 'Jika skru berada di bawah papan, itulah saat paling buruk.']],
      [['Put it in any free hole', 'Masukkan ke mana-mana lubang kosong'], ['A wrong hole can touch the circuit board.', 'Lubang salah boleh menyentuh papan litar.']],
      [['Check where it belongs before powering on', 'Semak tempatnya sebelum menghidupkan'], ['Right. Make sure none is loose inside.', 'Betul. Pastikan tiada yang longgar di dalam.']]],
    [['Which missing item is not a reason to delay the first start?', 'Item manakah yang jika tiada bukan sebab untuk menangguhkan permulaan pertama?'], 0,
      [['Front audio cable', 'Kabel audio hadapan'], ['Right. The computer starts without it.', 'Betul. Komputer hidup tanpanya.']],
      [['CPU cooler', 'Penyejuk CPU'], ['Never start without cooling.', 'Jangan sesekali hidupkan tanpa penyejukan.']],
      [['EPS cable', 'Kabel EPS'], ['The CPU has no power without it.', 'CPU tiada kuasa tanpanya.']]],
  ]),
]);

export const troubleshooting = course('troubleshooting', ['Troubleshooting', 'Penyelesaian masalah'], ['Read the symptom, narrow down the cause, change one thing at a time.', 'Baca gejala, kecilkan punca, ubah satu perkara pada satu masa.'], [
  lesson('no-power', ['No power', 'Tiada kuasa'], ['Nothing lights up, nothing turns. Follow the electricity from the wall inward.', 'Tiada lampu, tiada yang berpusing. Ikuti elektrik dari dinding ke dalam.'], [
    [['Outside first', 'Luar dahulu'], ['Wall socket, cord, and the switch on the power supply. These cost nothing to check.', 'Soket dinding, kord, dan suis pada bekalan kuasa. Ini tidak memerlukan kos untuk disemak.']],
    [['Is there standby power?', 'Adakah kuasa siap sedia?'], ['A small light on the board means that the supply is alive. The fault is then the 24-pin plug or the power button.', 'Lampu kecil pada papan bermaksud bekalan hidup. Kerosakan mungkin pada palam 24-pin atau butang kuasa.']],
    [['The button itself', 'Butang itu sendiri'], ['The case button is only a switch on two pins. A loose lead makes it useless.', 'Butang casis hanyalah suis pada dua pin. Wayar longgar menjadikannya tidak berguna.']],
  ], ['volt-650', 0], 'triage', ['Take the silent computer. The cause changes every time.', 'Ambil komputer yang senyap. Puncanya berubah setiap kali.'], '/troubleshoot/silent-computer', [
    [['The standby light is on, but the button does nothing. Where do you look?', 'Lampu siap sedia menyala, tetapi butang tidak berfungsi. Di mana anda lihat?'], 1,
      [['The wall socket', 'Soket dinding'], ['The light proves that power arrives.', 'Lampu membuktikan kuasa tiba.']],
      [['The power switch lead on the front panel header', 'Wayar suis kuasa pada pengepala panel hadapan'], ['Right. It may be loose or on the wrong pins.', 'Betul. Ia mungkin longgar atau pada pin yang salah.']],
      [['The operating system', 'Sistem pengendalian'], ['It has not even started to load.', 'Ia belum pun mula dimuatkan.']]],
    [['No light anywhere. What is the first check?', 'Tiada lampu langsung. Apakah semakan pertama?'], 0,
      [['Cord and power supply switch', 'Kord dan suis bekalan kuasa'], ['Right. Quick, free and often the answer.', 'Betul. Cepat, percuma dan selalunya jawapannya.']],
      [['Replace the motherboard', 'Tukar papan induk'], ['That is expensive and comes last.', 'Itu mahal dan paling akhir.']],
      [['Reseat the memory', 'Pasang semula memori'], ['Memory faults still show lights and fans.', 'Kerosakan memori masih menunjukkan lampu dan kipas.']]],
  ]),
  lesson('no-post', ['No POST', 'Tiada POST'], ['Fans spin but the self-test does not finish. The computer is asking for one specific part.', 'Kipas berpusing tetapi ujian kendiri tidak selesai. Komputer meminta satu bahagian tertentu.'], [
    [['Let the lights guide you', 'Biarkan lampu membimbing'], ['CPU, DRAM, VGA, BOOT. The light that stays on names the step that failed. Not every board has them.', 'CPU, DRAM, VGA, BOOT. Lampu yang kekal menyala menamakan langkah yang gagal. Tidak semua papan memilikinya.']],
    [['Strip it down', 'Kurangkan bahagian'], ['Start with CPU, cooler, one memory module and power. Add parts until it fails again.', 'Mulakan dengan CPU, penyejuk, satu modul memori dan kuasa. Tambah bahagian sehingga ia gagal semula.']],
    [['Give it time', 'Beri masa'], ['New memory can take a minute or more to train. A black screen is not always a fault.', 'Memori baharu boleh mengambil masa seminit atau lebih untuk dilatih. Skrin hitam bukan sentiasa kerosakan.']],
  ], ['aurora-b650', 0], 'triage', ['Compare the same fault on boards with and without debug lights.', 'Bandingkan kerosakan yang sama pada papan dengan dan tanpa lampu nyahpepijat.'], '/bios?fault=no-ram', [
    [['The DRAM light stays on. First action after powering off?', 'Lampu DRAM kekal menyala. Tindakan pertama selepas mematikan kuasa?'], 0,
      [['Reseat the memory', 'Pasang semula memori'], ['Right. Then test one module at a time.', 'Betul. Kemudian uji satu modul pada satu masa.']],
      [['Replace the graphics card', 'Tukar kad grafik'], ['That would be the VGA light.', 'Itu untuk lampu VGA.']],
      [['Format the drive', 'Format pemacu'], ['You would lose data and gain nothing.', 'Anda akan kehilangan data tanpa manfaat.']]],
    [['Your board has no lights and no speaker. How do you find the faulty part?', 'Papan anda tiada lampu dan pembesar suara. Bagaimana mencari bahagian yang rosak?'], 2,
      [['It is impossible', 'Mustahil'], ['Lights help, but they are not needed.', 'Lampu membantu, tetapi tidak wajib.']],
      [['Change everything at once', 'Tukar semuanya serentak'], ['Then you never learn which part it was.', 'Maka anda tidak akan tahu bahagian yang mana.']],
      [['Test a minimal setup, one change at a time', 'Uji persediaan minimum, satu perubahan pada satu masa'], ['Right. The last change points to the fault.', 'Betul. Perubahan terakhir menunjuk kepada kerosakan.']]],
  ]),
  lesson('no-display', ['No display', 'Tiada paparan'], ['The computer runs, but nothing appears. Decide first whether the computer or the picture path is at fault.', 'Komputer berjalan tetapi tiada apa-apa dipaparkan. Tentukan dahulu sama ada komputer atau laluan gambar yang bermasalah.'], [
    [['Signs of life', 'Tanda berfungsi'], ['Start-up sound, keyboard lights that react, drive activity. These say that the system runs.', 'Bunyi permulaan, lampu papan kekunci yang bertindak balas, aktiviti pemacu. Ini menyatakan sistem berjalan.']],
    [['Monitor side', 'Bahagian monitor'], ['Power, input and cable. A monitor that shows “no signal” is itself working.', 'Kuasa, input dan kabel. Monitor yang memaparkan “tiada isyarat” sebenarnya berfungsi.']],
    [['Computer side', 'Bahagian komputer'], ['Right output, card seated, card powered.', 'Output betul, kad terpasang, kad ada kuasa.']],
  ], ['monitor-27', 0], 'outputs', ['A borrowed monitor stays dark. Work from the monitor to the computer.', 'Monitor pinjam kekal gelap. Periksa dari monitor ke komputer.'], '/troubleshoot/borrowed-monitor', [
    [['Num Lock reacts and you hear the desktop sound. What is likely?', 'Num Lock bertindak balas dan anda mendengar bunyi desktop. Apa yang berkemungkinan?'], 1,
      [['The CPU is dead', 'CPU mati'], ['A dead CPU cannot load a desktop.', 'CPU yang mati tidak dapat memuatkan desktop.']],
      [['Only the picture path is broken', 'Hanya laluan gambar terputus'], ['Right. Check port, cable and input.', 'Betul. Semak port, kabel dan input.']],
      [['The memory is missing', 'Memori tiada'], ['Without memory there is no desktop sound.', 'Tanpa memori, tiada bunyi desktop.']]],
    [['The monitor shows “no signal”. Does it have power?', 'Monitor memaparkan “tiada isyarat”. Adakah ia ada kuasa?'], 0,
      [['Yes', 'Ya'], ['Right. It could not show a message otherwise.', 'Betul. Jika tidak, ia tidak dapat memaparkan mesej.']],
      [['No', 'Tidak'], ['Without power the screen shows nothing at all.', 'Tanpa kuasa, skrin tidak memaparkan apa-apa.']],
      [['Only from the computer', 'Hanya daripada komputer'], ['The computer sends a picture, not power.', 'Komputer menghantar gambar, bukan kuasa.']]],
  ]),
  lesson('no-boot-device', ['No boot device', 'Tiada peranti but'], ['The self-test passed. What is missing is something to start.', 'Ujian kendiri lulus. Yang tiada ialah sesuatu untuk dimulakan.'], [
    [['Is the drive listed?', 'Adakah pemacu disenaraikan?'], ['Open the BIOS. A listed drive has power and data. A missing one has a connection or drive fault.', 'Buka BIOS. Pemacu yang disenaraikan ada kuasa dan data. Yang tiada mempunyai masalah sambungan atau pemacu.']],
    [['Does it hold a system?', 'Adakah ia mengandungi sistem?'], ['A new or erased drive is detected and still cannot boot.', 'Pemacu baharu atau yang dipadam dikesan tetapi masih tidak boleh but.']],
    [['Is it first in line?', 'Adakah ia yang pertama?'], ['Check the boot order and remove USB drives you forgot.', 'Semak urutan but dan tanggalkan pemacu USB yang tertinggal.']],
  ], ['ssd-500', 0], 'boot-flow', ['Decide between a missing drive and a missing system.', 'Tentukan antara pemacu yang tiada dan sistem yang tiada.'], '/troubleshoot/no-boot-device', [
    [['The drive is not in the BIOS list. What is the next step?', 'Pemacu tiada dalam senarai BIOS. Apakah langkah seterusnya?'], 2,
      [['Install the operating system', 'Pasang sistem pengendalian'], ['There is no drive to install it on.', 'Tiada pemacu untuk memasangnya.']],
      [['Replace the memory', 'Tukar memori'], ['The BIOS runs, so the memory works.', 'BIOS berjalan, jadi memori berfungsi.']],
      [['Check seating and cables of the drive', 'Semak pemasangan dan kabel pemacu'], ['Right. First make it visible.', 'Betul. Jadikan ia kelihatan dahulu.']]],
    [['Does “no bootable device” mean the CPU is faulty?', 'Adakah “tiada peranti boleh but” bermaksud CPU rosak?'], 0,
      [['No, the CPU printed that message', 'Tidak, CPU yang memaparkan mesej itu'], ['Right. The self-test has already passed.', 'Betul. Ujian kendiri sudah lulus.']],
      [['Yes', 'Ya'], ['A faulty CPU would stop much earlier.', 'CPU yang rosak akan berhenti jauh lebih awal.']],
      [['Only with a DRAM light', 'Hanya dengan lampu DRAM'], ['That light would point to memory and an earlier stop.', 'Lampu itu menunjuk kepada memori dan berhenti lebih awal.']]],
  ]),
  lesson('overheating', ['Overheating', 'Panas berlebihan'], ['Heat problems come with time and load. Ask when it happens.', 'Masalah haba datang dengan masa dan beban. Tanya bila ia berlaku.'], [
    [['Seconds', 'Saat'], ['Too hot right after power on points to the cooler: not touching, film left on, pump stopped.', 'Terlalu panas sejurus selepas dihidupkan menunjuk kepada penyejuk: tidak bersentuh, filem tertinggal, pam berhenti.']],
    [['Minutes', 'Minit'], ['Rising slowly under load points to dust, airflow or a cooler that is too small.', 'Meningkat perlahan semasa beban menunjuk kepada habuk, aliran udara atau penyejuk yang terlalu kecil.']],
    [['Measure', 'Ukur'], ['Read the temperature and fan speed in the BIOS. Zero rpm is an answer.', 'Baca suhu dan kelajuan kipas dalam BIOS. Sifar rpm ialah satu jawapan.']],
  ], ['breeze-tower-120', 0.5], 'throttle', ['A new build gets hot within seconds. Find out what is wrong with the cooler.', 'Binaan baharu menjadi panas dalam beberapa saat. Cari apa yang salah dengan penyejuk.'], '/troubleshoot/hot-build', [
    [['95 °C after ten seconds at idle. Most likely?', '95 °C selepas sepuluh saat melahu. Paling mungkin?'], 0,
      [['The cooler has no proper contact', 'Penyejuk tiada sentuhan yang baik'], ['Right. Check film, screws and paste.', 'Betul. Semak filem, skru dan pes.']],
      [['A little dust in the filter', 'Sedikit habuk dalam penapis'], ['Dust acts slowly, over minutes of load.', 'Habuk bertindak perlahan, selepas beberapa minit beban.']],
      [['The room is warm', 'Bilik panas'], ['A warm room adds a few degrees, not seventy.', 'Bilik panas menambah beberapa darjah, bukan tujuh puluh.']]],
    [['Which change tests airflow without buying anything?', 'Perubahan manakah menguji aliran udara tanpa membeli apa-apa?'], 1,
      [['Run the computer without a CPU cooler', 'Jalankan komputer tanpa penyejuk CPU'], ['Never do that.', 'Jangan sesekali buat begitu.']],
      [['Open the side panel and compare temperatures', 'Buka panel sisi dan bandingkan suhu'], ['Right. A big drop means the case is starved of air.', 'Betul. Penurunan besar bermaksud casis kekurangan udara.']],
      [['Change the boot order', 'Tukar urutan but'], ['That does not affect heat.', 'Itu tidak menjejaskan haba.']]],
  ]),
  lesson('instability', ['System instability', 'Ketidakstabilan sistem'], ['Crashes that come and go are the hardest faults. Look for a pattern.', 'Ranap yang datang dan pergi ialah kerosakan paling sukar. Cari coraknya.'], [
    [['Write it down', 'Catatkan'], ['Note time, program, temperature and what changed recently.', 'Catat masa, program, suhu dan apa yang berubah baru-baru ini.']],
    [['Usual suspects', 'Punca lazim'], ['Memory profiles, heat, a power supply at its limit, and loose drive cables.', 'Profil memori, haba, bekalan kuasa pada hadnya, dan kabel pemacu yang longgar.']],
    [['Prove the repair', 'Buktikan pembaikan'], ['One good start proves nothing here. Repeat the test that failed, several times.', 'Satu permulaan yang baik tidak membuktikan apa-apa. Ulangi ujian yang gagal, beberapa kali.']],
  ], ['ddr5-16-7600', 0.4], 'triage', ['Sometimes the drive is there, sometimes not. Repair it and prove it.', 'Kadang-kadang pemacu ada, kadang-kadang tiada. Baiki dan buktikan.'], '/troubleshoot/sometimes', [
    [['Crashes began the day you enabled a memory profile. First step?', 'Ranap bermula pada hari anda menghidupkan profil memori. Langkah pertama?'], 1,
      [['Reinstall every program', 'Pasang semula setiap program'], ['Undo the latest change first. It takes a minute.', 'Batalkan perubahan terkini dahulu. Ia mengambil masa seminit.']],
      [['Turn the profile off and test', 'Matikan profil dan uji'], ['Right. The last change is the best suspect.', 'Betul. Perubahan terakhir ialah punca paling disyaki.']],
      [['Buy a new monitor', 'Beli monitor baharu'], ['A monitor does not crash the computer.', 'Monitor tidak menyebabkan komputer ranap.']]],
    [['An intermittent fault seems repaired after one start. Are you done?', 'Kerosakan berselang kelihatan dibaiki selepas satu permulaan. Sudah selesai?'], 2,
      [['Yes, it started', 'Ya, ia hidup'], ['It also started sometimes before the repair.', 'Ia juga kadangkala hidup sebelum pembaikan.']],
      [['Yes, if the fans are quiet', 'Ya, jika kipas senyap'], ['Noise says nothing about this fault.', 'Bunyi tidak menerangkan kerosakan ini.']],
      [['No, repeat the start several times', 'Tidak, ulang permulaan beberapa kali'], ['Right. Only repetition shows it is gone.', 'Betul. Hanya pengulangan menunjukkan ia sudah hilang.']]],
  ]),
]);
