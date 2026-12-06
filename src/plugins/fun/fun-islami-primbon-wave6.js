const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const FUN_BANKS = {
  afirmasi: {
    aliases: ['affirmation'],
    desc: 'Kata afirmasi positif untuk hari ini',
    list: [
      'Kamu cukup, kamu berharga, dan kamu pantas mendapatkan hal-hal baik hari ini.',
      'Setiap langkah kecil yang kamu ambil hari ini tetap membawamu maju.',
      'Kamu mampu melewati tantangan hari ini dengan tenang dan bijak.',
      'Progres lebih penting daripada kesempurnaan. Terus melangkah!',
    ],
  },
  alasan: {
    aliases: ['excuse', 'ngeles'],
    desc: 'Generator alasan kocak buat ngeles',
    list: [
      'Maaf baru balas, tadi WiFi-nya lagi ikut upacara bendera.',
      'Lagi nge-charge energi sosial, baru 12% nih.',
      'Tadi HP-nya jatuh ke kasur, terus ketiduran bareng.',
      'Sinyalnya lagi pulang kampung, baru balik barusan.',
    ],
  },
  bijak: {
    aliases: ['katabijak', 'mutiara'],
    desc: 'Kata-kata bijak & mutiara kehidupan',
    list: [
      'Orang kuat bukan yang tak pernah jatuh, tapi yang selalu bangkit setiap kali jatuh.',
      'Jangan bandingkan bab 1 hidupmu dengan bab 20 hidup orang lain.',
      'Waktu terbaik menanam pohon adalah 20 tahun lalu. Waktu terbaik kedua adalah hari ini.',
      'Kesederhanaan adalah puncak dari kecanggihan.',
    ],
  },
  compliment: {
    aliases: ['puji'],
    desc: 'Beri pujian manis untuk seseorang (.compliment [nama])',
    list: [
      'Energi positifmu selalu bikin suasana jadi lebih nyaman!',
      'Kamu punya cara berpikir yang keren dan bikin orang lain terinspirasi.',
      'Kehadiranmu itu selalu jadi nilai plus di tongkrongan.',
      'Kamu lebih hebat dari yang kamu kira—jangan pernah ragu sama dirimu sendiri!',
    ],
  },
  dadjoke: {
    aliases: ['lawak'],
    desc: 'Lelucon bapak-bapak receh',
    list: [
      'Kenapa ayam kalau berkokok matanya merem? Karena sudah hafal liriknya!',
      'Ikan apa yang paling sopan? Ikan permisi!',
      'Kenapa komputer sering masuk angin? Karena kebanyakan buka Windows!',
      'Sapi apa yang bisa nempel di dinding? Sapiderman!',
    ],
  },
  faktaunik: {
    aliases: ['lifefact'],
    desc: 'Fakta unik & menarik dari seluruh dunia',
    list: [
      'Gurita memiliki tiga jantung dan darah berwarna biru.',
      'Madu alami tidak pernah basi—madu berusia 3.000 tahun di makam Mesir masih bisa dimakan.',
      'Satu hari di Venus lebih lama daripada satu tahun di Venus.',
      'Pisang secara botani adalah buah beri, sedangkan stroberi bukan!',
    ],
  },
  fortunecookie: {
    aliases: ['fortune'],
    desc: 'Buka kue keberuntungan (fortune cookie)',
    list: [
      '🥠 Peluang tak terduga akan datang dari percakapan sederhana minggu ini.',
      '🥠 Keputusan yang sempat kamu tunda akan terasa jauh lebih mudah hari ini.',
      '🥠 Kebaikan kecil yang kamu beri akan kembali berlipat ganda.',
      '🥠 Fokus pada satu hal penting hari ini; hasilnya akan mengejutkanmu.',
    ],
  },
  galau: {
    aliases: ['sad', 'quotesgalau'],
    desc: 'Kata-kata galau & senja',
    list: [
      'Lucu ya, dulu kita cerita semua hal, sekarang cuma jadi penonton story masing-masing.',
      'Yang paling berat bukan melepaskan, tapi menerima bahwa kita memang hanya sebatas singgah.',
      'Hujan selalu tahu cara membawa pulang kenangan yang susah payah dilupakan.',
      'Terkadang diam adalah cara paling sopan untuk bilang bahwa hati sedang lelah.',
    ],
  },
  katacinta: {
    aliases: ['romanticquotes', 'quotebucin'],
    desc: 'Kata-kata romantis & cinta',
    list: [
      'Dari sekian banyak kebetulan di dunia, bertemu denganmu adalah yang paling aku syukuri.',
      'Rumah bukan sekadar tempat, tapi seseorang yang bikin hati terasa tenang.',
      'Kamu itu seperti kopi pagi: sederhana, tapi selalu bikin hari terasa lengkap.',
      'Cinta terbaik adalah yang bikin kamu tumbuh jadi versi terbaik dirimu.',
    ],
  },
  motivasi: {
    aliases: ['quotesmotivasi'],
    desc: 'Kata motivasi penyemangat kerja & belajar',
    list: [
      'Disiplin adalah memilih antara apa yang kamu inginkan sekarang dan apa yang paling kamu inginkan nanti.',
      'Lelah itu wajar—istirahat sebentar, bukan berhenti.',
      'Skill besar dibangun dari konsistensi kecil yang dilakukan setiap hari.',
      'Jangan tunggu mood datang; mulai dulu, nanti semangatnya ikut menyusul.',
    ],
  },
  moveon: {
    aliases: ['lupakan'],
    desc: 'Saran & kata penyemangat buat move on',
    list: [
      'Berhenti membaca ulang bab lama kalau kamu ingin melihat akhir cerita yang lebih indah.',
      'Kalau memang untukmu, tidak akan pergi; kalau pergi, berarti ada yang lebih baik menanti.',
      'Fokus upgrade diri sendiri—itu balas dendam paling elegan.',
      'Tutup pintunya pelan-pelan, lalu buka jendela baru.',
    ],
  },
  puisi: {
    aliases: ['sajak', 'senja'],
    desc: 'Puisi pendek bertema senja & kehidupan',
    list: [
      'Di ujung senja yang merona,\nKita belajar tentang jeda,\nBahwa tak semua yang pergi harus dikejar,\nCukup dikenang dengan hati yang lapang.',
      'Angin malam membawa kabar sunyi,\nLampu kota berkedip pelan,\nDi antara riuh dan lelah hari ini,\nSemoga esok datang dengan harapan baru.',
    ],
  },
  receh: {
    aliases: ['tebaktebakan'],
    desc: 'Tebak-tebakan receh Indonesia',
    list: [
      'Kopi apa yang bisa nyanyi? Kopi-kan kuingat selalu~',
      'Buah apa yang selalu bangun pagi? Apel pagi!',
      'Hewan apa yang paling jago renang? Bebek—soalnya dari lahir udah punya ban renang!',
      'Kenapa ban sepeda warnanya hitam? Kalau putih nanti dikira donat gula!',
    ],
  },
  roast: {
    aliases: ['ejek'],
    desc: 'Roasting candaan ringan (.roast [nama])',
    list: [
      'HP-nya flagship, tapi balas chat-nya masih delay 3 hari kerja.',
      'Bilangnya mau tidur jam 10, eh jam 2 pagi masih scroll video kucing.',
      'Niat olahraganya kuat banget, sayangnya kasurnya punya gravitasi 10x lipat.',
      'Dompetnya sering diet ketat padahal baru tanggal muda.',
    ],
  },
  semangat: {
    aliases: ['healing'],
    desc: 'Kirim kata penyemangat untuk diri sendiri atau teman',
    list: [
      'Semangat terus! Hari yang berat juga pasti berakhir di jam 23:59 kok.',
      'Tarik napas pelan, minum air putih, lalu gas lagi pelan-pelan!',
      'Kamu sudah sejauh ini—bangga sedikit sama dirimu sendiri ya!',
    ],
  },
};

const ISLAMI_LIST = [
  {
    name: 'ayatsurat',
    aliases: ['ayatpilihan'],
    desc: 'Tampilkan ayat Al-Quran pilihan penenang hati',
    text: () => pick([
      '*QS. Al-Insyirah: 5-6*\n_"Karena sesungguhnya sesudah kesulitan itu ada kemudahan. Sesungguhnya sesudah kesulitan itu ada kemudahan."_',
      '*QS. Al-Baqarah: 286*\n_"Allah tidak membebani seseorang melainkan sesuai dengan kesanggupannya."_',
      '*QS. Ar-Ra\'d: 28*\n_"Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram."_',
    ]),
  },
  {
    name: 'bacaansholat',
    aliases: ['bacaansolat'],
    desc: 'Ringkasan bacaan rukun sholat (Ruku, I\'tidal, Sujud)',
    text: () =>
      '*Bacaan Sholat Ringkas*\n' +
      '• *Ruku:* _Subhaana rabbiyal \'azhiimi wa bihamdih_ (3x)\n' +
      '• *I\'tidal:* _Sami\'allaahu liman hamidah. Rabbanaa lakal hamdu..._\n' +
      '• *Sujud:* _Subhaana rabbiyal a\'laa wa bihamdih_ (3x)\n' +
      '• *Duduk antara 2 sujud:* _Rabbighfirlii warhamnii wajburnii warfa\'nii warzuqnii wahdinii wa\'aafinii wa\'fu \'annii_',
  },
  {
    name: 'doatahlil',
    aliases: ['tahlil'],
    desc: 'Doa ringkas untuk orang tua & ahli kubur',
    text: () =>
      '*Doa untuk Orang Tua & Ahli Kubur*\n' +
      '_Allaahummaghfir lahum warhamhum wa \'aafihim wa\'fu \'anhum._\n' +
      'Artinya: "Ya Allah, ampunilah mereka, rahmatilah mereka, sejahterakanlah mereka, dan maafkanlah kesalahan mereka."',
  },
  {
    name: 'doataubat',
    aliases: ['taubat', 'sayyidulistighfar'],
    desc: 'Bacaan Sayyidul Istighfar & doa taubat',
    text: () =>
      '*Sayyidul Istighfar*\n' +
      '_Allaahumma anta rabbii laa ilaaha illaa anta khalaqtanii wa ana \'abduka wa ana \'alaa \'ahdika wa wa\'dika mastatha\'tu, a\'uudzu bika min syarri maa shana\'tu, abuu-u laka bini\'matika \'alayya wa abuu-u bidzanbii faghfir lii fa-innahuu laa yaghfirudz dzunuuba illaa anta._',
  },
  {
    name: 'istighfar',
    aliases: ['wirid'],
    desc: 'Bacaan istighfar & dzikir harian',
    text: () =>
      '*Bacaan Istighfar*\n' +
      '1. _Astaghfirullaahal \'azhiim_ (33x / 100x)\n' +
      '2. _Subhaanallaah_ (33x), _Alhamdulillaah_ (33x), _Allaahu Akbar_ (33x)\n' +
      '3. _Laa ilaaha illallaah wahdahuu laa syariika lah..._',
  },
  {
    name: 'kisahnabi',
    aliases: ['nabi'],
    desc: 'Kisah singkat teladan para Nabi',
    text: () => pick([
      '*Kisah Nabi Ibrahim AS*\nDikenal sebagai Khalilullah (kekasih Allah). Keteguhan tauhid dan ketaatannya bersama Nabi Ismail AS menjadi teladan keikhlasan sepanjang masa.',
      '*Kisah Nabi Yunus AS*\nSaat berada dalam perut ikan paus, beliau berdoa: _Laa ilaaha illaa anta subhaanaka innii kuntu minazh zhaalimiin_. Allah pun menyelamatkannya.',
      '*Kisah Nabi Ayyub AS*\nTeladan kesabaran luar biasa saat diuji dengan penyakit dan kehilangan harta, hingga Allah mengembalikan kesehatan dan keberkahannya.',
    ]),
  },
  {
    name: 'puasasunnah',
    aliases: ['puasa'],
    desc: 'Daftar puasa sunnah utama dalam Islam',
    text: () =>
      '*Daftar Puasa Sunnah*\n' +
      '• *Senin & Kamis* — dianjurkan setiap pekan\n' +
      '• *Ayyamul Bidh* — tanggal 13, 14, 15 bulan Hijriyah\n' +
      '• *Puasa Syawal* — 6 hari di bulan Syawal\n' +
      '• *Puasa Arafah* — 9 Dzulhijjah\n' +
      '• *Puasa Asyura* — 10 Muharram\n' +
      '• *Puasa Dawud* — sehari puasa, sehari berbuka',
  },
  {
    name: 'sholawat',
    aliases: ['shalawat', 'selawat'],
    desc: 'Bacaan sholawat Nabi Muhammad SAW',
    text: () =>
      '*Bacaan Sholawat Nabi*\n' +
      '• _Allaahumma shalli \'alaa sayyidinaa Muhammad wa \'alaa aali sayyidinaa Muhammad._\n' +
      '• _Shallallaahu \'alaa Muhammad._\n\nSemoga kita mendapat syafaat beliau di hari akhir. Aamiin.',
  },
];

const SHIO_LIST = ['Tikus', 'Kerbau', 'Macan', 'Kelinci', 'Naga', 'Ular', 'Kuda', 'Kambing', 'Monyet', 'Ayam', 'Anjing', 'Babi'];

const AI_PERSONAS = [
  { name: 'deepseek', desc: 'Tanya AI dengan gaya analitis ala DeepSeek (.deepseek <pertanyaan>)', sys: 'Jawab secara terstruktur, logis, langkah demi langkah, dan ringkas dalam Bahasa Indonesia.' },
  { name: 'mistral', desc: 'Tanya AI dengan gaya cepat & lugas ala Mistral (.mistral <pertanyaan>)', sys: 'Jawab secara langsung, padat, praktis, dan jelas dalam Bahasa Indonesia.' },
  { name: 'qwen', desc: 'Tanya AI dengan gaya teknikal & detail ala Qwen (.qwen <pertanyaan>)', sys: 'Berikan jawaban teknis yang rapi, akurat, dan mudah dipahami dalam Bahasa Indonesia.' },
  { name: 'roboguru', desc: 'Tutor belajar PR & materi sekolah (.roboguru <soal/pertanyaan>)', sys: 'Kamu adalah tutor ramah bernama RoboGuru. Jelaskan konsep dan langkah penyelesaian soal secara mudah dipahami pelajar Indonesia.' },
  { name: 'mathgpt', desc: 'Bantu jelaskan langkah penyelesaian soal matematika (.mathgpt <soal>)', sys: 'Kamu adalah guru matematika. Tunjukkan langkah perhitungan yang runtut dan berikan jawaban akhir yang jelas.' },
  { name: 'promptgen', aliases: ['promptai'], desc: 'Bantu susun prompt AI gambar/teks yang detail (.promptgen <ide>)', sys: 'Ubah ide singkat pengguna menjadi 2 versi prompt AI yang sangat detail, terstruktur, dan siap pakai (Bahasa Inggris + terjemahan singkat).' },
];

export const plugins = [
  ...Object.entries(FUN_BANKS).map(([name, cfg]) => ({
    name,
    aliases: cfg.aliases || [],
    category: 'fun',
    description: cfg.desc,
    async execute({ rawArgs, reply }) {
      const target = rawArgs ? `*Untuk ${rawArgs}:*\n` : '';
      await reply(`${target}${pick(cfg.list)}`);
    },
  })),
  ...ISLAMI_LIST.map((item) => ({
    name: item.name,
    aliases: item.aliases || [],
    category: 'islami',
    description: item.desc,
    async execute({ reply }) {
      await reply(item.text());
    },
  })),
  {
    name: 'artimimpi',
    aliases: ['tafsirmimpi'],
    category: 'primbon',
    description: 'Tafsir singkat arti mimpi (.artimimpi <kata_kunci>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.artimimpi ular` atau `.artimimpi terbang`');
      const k = rawArgs.toLowerCase();
      const map = {
        ular: 'Pertanda kewaspadaan atau datangnya rezeki/perubahan besar tergantung konteks mimpi.',
        terbang: 'Melambangkan ambisi tinggi, kebebasan, atau keinginan lepas dari beban pikiran.',
        air: 'Sering dikaitkan dengan kondisi emosi, ketenangan, atau awal baru.',
        gigi: 'Dalam primbon sering ditafsirkan sebagai rasa cemas terhadap perubahan atau keluarga.',
        uang: 'Melambangkan harapan akan kestabilan atau peluang baru yang sedang dicari.',
      };
      const hit = Object.entries(map).find(([key]) => k.includes(key));
      await reply(`*Tafsir Mimpi: ${rawArgs}*\n${hit ? hit[1] : 'Mimpi ini mencerminkan refleksi pikiran bawah sadar tentang aktivitas atau harapanmu belakangan ini.'}\n_(Sekadar hiburan & referensi primbon)_`);
    },
  },
  {
    name: 'ramalanjodoh',
    category: 'primbon',
    description: 'Hiburan ramalan kecocokan pasangan (.ramalanjodoh <nama1> & <nama2>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.ramalanjodoh Budi & Ani`');
      const score = 45 + (rawArgs.length * 17) % 55;
      await reply(`*Ramalan Jodoh*\nPasangan: *${rawArgs}*\nTingkat Kecocokan: *${score}%*\nPesan: Komunikasi yang jujur dan saling menghargai adalah kunci utamanya! _(Hiburan)_`);
    },
  },
  {
    name: 'sifatbisnis',
    aliases: ['usahabisnis'],
    category: 'primbon',
    description: 'Hiburan karakter usaha berdasarkan nama (.sifatbisnis <nama_usaha>)',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply('Gunakan: `.sifatbisnis Warung Kopi`');
      const traits = [
        'Cocok di bidang kreatif, digital, dan pelayanan pelanggan.',
        'Kuat di kestabilan jangka panjang dan kepercayaan relasi.',
        'Cepat berkembang jika fokus pada inovasi dan pemasaran rutin.',
      ];
      await reply(`*Primbon Usaha: ${rawArgs}*\nKarakter: ${traits[rawArgs.length % traits.length]}\n_(Hiburan)_`);
    },
  },
  {
    name: 'shio',
    category: 'primbon',
    description: 'Cek Shio berdasarkan tahun lahir (.shio <tahun_lahir>)',
    async execute({ args, reply }) {
      const y = Number.parseInt(args[0], 10);
      if (!y || y < 1900 || y > 2100) return reply('Gunakan: `.shio 2002`');
      const shio = SHIO_LIST[((y - 1900) % 12 + 12) % 12];
      await reply(`*Cek Shio*\nTahun lahir: *${y}*\nShio kamu: *${shio}*`);
    },
  },
  ...AI_PERSONAS.map((p) => ({
    name: p.name,
    aliases: p.aliases || [],
    category: 'ai',
    permission: 'ai.chat',
    cooldownMs: 4000,
    description: p.desc,
    async execute({ rawArgs, user, reply, aiService }) {
      if (!rawArgs) return reply(`Gunakan: \`.${p.name} <pertanyaan>\``);
      const res = await aiService.chat({
        userId: user?.id ?? null,
        messages: [
          { role: 'system', content: p.sys },
          { role: 'user', content: rawArgs },
        ],
      });
      await reply(res.text || 'AI tidak mengembalikan jawaban.');
    },
  })),
];
