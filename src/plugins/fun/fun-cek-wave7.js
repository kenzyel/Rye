const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const CEK_WAVE7 = [
  { name: 'cekberat', label: 'Prediksi Berat Ideal (Candaan)' },
  { name: 'cektinggi', label: 'Aura Tinggi Badan' },
  { name: 'cekumur', label: 'Usia Mental Hari Ini' },
  { name: 'cekkepribadian', label: 'Skor Kepribadian Unik' },
  { name: 'cekkarma', label: 'Skor Karma Baik' },
  { name: 'cekotaku', label: 'Level Otaku' },
  { name: 'cekoverpower', label: 'Level Overpower (OP)' },
  { name: 'cekprocastinator', label: 'Tingkat Suka Nunda' },
  { name: 'ceksocmed', label: 'Tingkat Kecanduan Medsos' },
  { name: 'cekbodoh', label: 'Skor Loading Lama (Candaan)' },
  { name: 'cekdosa', label: 'Pengingat Banyakin Istighfar' },
  { name: 'cekenergi', label: 'Baterai Sosial Hari Ini' },
  { name: 'cekgarang', label: 'Tingkat Kegarangan' },
  { name: 'cekimut', label: 'Tingkat Keimutan' },
  { name: 'cekjenius', label: 'Tingkat Kejeniusan' },
  { name: 'cekkalem', label: 'Tingkat Kekaleman' },
  { name: 'cekkepo', label: 'Tingkat Kekepoan' },
  { name: 'cekkeren', label: 'Tingkat Kekerenan' },
  { name: 'cekkutubuku', label: 'Jiwa Kutu Buku' },
  { name: 'cekmager', label: 'Level Mager Maksimal' },
  { name: 'cekmusuh', label: 'Sinyal Rivalitas' },
  { name: 'cekpanik', label: 'Tingkat Gampang Panik' },
  { name: 'cekpemalu', label: 'Tingkat Pemalu' },
  { name: 'cekpemberani', label: 'Tingkat Keberanian' },
  { name: 'cekpenakut', label: 'Tingkat Penakut' },
];

const ORACLE_CMDS = [
  { name: 'apakah', answers: ['Ya, pasti!', 'Sepertinya iya.', 'Bisa jadi.', 'Kayaknya nggak deh.', 'Coba tanya lagi nanti.'] },
  { name: 'akankah', answers: ['Akan terjadi dalam waktu dekat!', 'Mungkin iya kalau kamu usaha.', 'Belum tentu.', 'Kecil kemungkinannya.'] },
  { name: 'bagaimana', answers: ['Mulai dari langkah paling kecil dulu.', 'Bawa santai tapi konsisten.', 'Minta masukan orang terdekat.', 'Gas aja langsung!'] },
  { name: 'benarkah', answers: ['100% benar!', 'Setengah benar.', 'Hoax tuh kayaknya!', 'Perlu dicek lagi kebenarannya.'] },
  { name: 'berapa', answers: ['Sekitar 7 dari 10.', 'Lebih dari 9000!', 'Cuma 1.', 'Tepat 42!'] },
  { name: 'bisakah', answers: ['Bisa banget!', 'Tentu bisa asal fokus.', 'Agak susah tapi mungkin.', 'Kayaknya belum bisa sekarang.'] },
  { name: 'dimanakah', answers: ['Di dekatmu kok.', 'Di tempat yang tak terduga.', 'Di tongkrongan favoritmu.', 'Di hati yang paling dalam~'] },
  { name: 'haruskah', answers: ['Harus banget!', 'Sebaiknya iya.', 'Tunggu momen yang pas.', 'Jangan dulu deh.'] },
  { name: 'kapankah', answers: ['Minggu ini!', 'Sebentar lagi kok.', 'Saat kamu sudah siap.', 'Tahun depan mungkin!'] },
  { name: 'kenapa', answers: ['Karena takdir berkata begitu.', 'Karena kamu terlalu keren.', 'Karena sinyal semesta lagi sibuk.', 'Karena memang sudah waktunya!'] },
  { name: 'siapayang', answers: ['Orang yang terakhir ngechat kamu.', 'Kamu sendiri dong!', 'Teman paling kocak di grup ini.', 'Seseorang yang lagi mikirin kamu.'] },
  { name: 'kulitkerang', aliases: ['ajaib'], answers: ['🐚 Kulit Kerang Ajaib berkata: *Ya.*', '🐚 Kulit Kerang Ajaib berkata: *Tidak.*', '🐚 Kulit Kerang Ajaib berkata: *Coba tanya lagi.*', '🐚 Kulit Kerang Ajaib berkata: *Jangan lakukan apa-apa.*'] },
];

export const plugins = [
  ...CEK_WAVE7.map((c) => ({
    name: c.name,
    category: 'cek-cekan',
    description: `Hiburan ${c.label.toLowerCase()} (0–100%)`,
    async execute({ rawArgs, msg, reply }) {
      const target = rawArgs || msg.pushName || 'Kamu';
      const score = Math.floor(Math.random() * 101);
      const bar = '█'.repeat(Math.round(score / 10)) + '░'.repeat(10 - Math.round(score / 10));
      await reply(`*${c.label}*\nTarget: ${target}\n[${bar}] *${score}%*`);
    },
  })),
  ...ORACLE_CMDS.map((o) => ({
    name: o.name,
    aliases: o.aliases || [],
    category: 'fun',
    description: `Tanya ramalan candaan .${o.name} <pertanyaan>`,
    async execute({ rawArgs, reply }) {
      if (!rawArgs) return reply(`Gunakan: \`.${o.name} <pertanyaan>\``);
      await reply(`*Pertanyaan:* ${o.name} ${rawArgs}\n*Jawaban:* ${pick(o.answers)}`);
    },
  })),
  { name: 'angka', category: 'fun', description: 'Acak angka 1–100 (.angka [maks])', async execute({ args, reply }) { const m = Math.max(2, Number(args[0]) || 100); await reply(`🎲 Angka acak (1–${m}): *${Math.floor(Math.random() * m) + 1}*`); } },
  { name: 'angkehoki', aliases: ['luckynumber'], category: 'fun', description: 'Angka keberuntunganmu hari ini', async execute({ msg, reply }) { await reply(`🍀 Angka hoki *${msg.pushName || 'Kamu'}* hari ini: *${Math.floor(Math.random() * 99) + 1}*`); } },
  { name: 'gachabini', aliases: ['gachaistri'], category: 'fun', description: 'Gacha karakter anime waifu (hiburan)', async execute({ reply }) { await reply(`🎉 *Gacha Karakter:* Kamu mendapatkan *${pick(['Asuna', 'Rem', 'Mikasa', 'Frieren', 'Marin', 'Yor Forger', 'Makima', 'Violet Evergarden'])}* (SSR)!`); } },
  { name: 'gachasuami', category: 'fun', description: 'Gacha karakter anime husbu (hiburan)', async execute({ reply }) { await reply(`🎉 *Gacha Karakter:* Kamu mendapatkan *${pick(['Gojo Satoru', 'Levi Ackerman', 'Loid Forger', 'Killua', 'Zoro', 'Megumi', 'Sukuna', 'Todoroki'])}* (SSR)!`); } },
  { name: 'gachanasip', aliases: ['nasib'], category: 'fun', description: 'Gacha ramalan nasib hari ini', async execute({ reply }) { await reply(`🔮 *Nasib Hari Ini:* ${pick(['Hoki banget, semua lancar!', 'Rezeki tak terduga datang sore nanti.', 'Tetap tenang, semua ada jalannya.', 'Waktunya istirahat dan self-reward!'])}`); } },
  { name: 'horoskop', category: 'fun', description: 'Horoskop harian singkat (.horoskop <zodiak>)', async execute({ rawArgs, reply }) { const z = rawArgs || 'Semua Zodiak'; await reply(`✨ *Horoskop ${z}*\n${pick(['Fokus pada tujuan utama, hasil baik menanti.', 'Hari yang cocok untuk ngobrol santai dan kolaborasi.', 'Keuangan stabil, hindari belanja impulsif.', 'Energi kreatifmu lagi di puncak!'])}`); } },
  { name: 'katabaru', aliases: ['wordofday'], category: 'fun', description: 'Kosakata Bahasa Indonesia unik hari ini', async execute({ reply }) { await reply(`📖 *Kata Hari Ini:*\n${pick(['*Swakarsa* — kehendak sendiri.', '*Nirmala* — tanpa cacat; bersih; suci.', '*Asmaraloka* — dunia atau alam cinta kasih.', '*Syahdu* — khidmat, indah, dan menenangkan.', '*Bumantara* — angkasa; ruang udara.'])}`); } },
  { name: 'namafantasi', category: 'fun', description: 'Generator nama karakter fantasi RPG', async execute({ reply }) { await reply(`🧝 *Nama Fantasi:* *${pick(['Aeloria', 'Kaelen', 'Draven', 'Lyra', 'Zephyr', 'Thalor'])} ${pick(['Shadowbane', 'Starweaver', 'Frostborn', 'Nightwind', 'Ironheart'])}*`); } },
  { name: 'namaff', aliases: ['nickgen'], category: 'fun', description: 'Generator nickname keren untuk game (.namaff <nama>)', async execute({ rawArgs, reply }) { const n = rawArgs || 'Player'; await reply(`🎮 *Ide Nickname:*\n• ꧁༒${n}༒꧂\n• 亗『${n}』亗\n• ★${n}•PRO★\n• 么${n}ツ`); } },
  { name: 'rizz', aliases: ['pickup'], category: 'fun', description: 'Gombalan rizz singkat', async execute({ reply }) { await reply(`😏 ${pick(['Kamu punya peta nggak? Aku barusan tersesat di senyumanmu.', 'WiFi aja butuh password, tapi senyummu langsung auto-connect ke hati.', 'Kalau cantik/ganteng itu dosa, kamu udah kena tilang tiap hari.'])}`); } },
  { name: 'thisorthat', category: 'fun', description: 'Permainan cepat pilih ini atau itu', async execute({ reply }) { await reply(`⚖️ *This or That:*\n${pick(['Kopi ☕ atau Teh 🍵?', 'Pantai 🏖️ atau Gunung ⛰️?', 'Begadang 🌙 atau Bangun Pagi ☀️?', 'Nasi Goreng 🍛 atau Mie Ayam 🍜?', 'iOS 🍎 atau Android 🤖?'])}`); } },
  { name: 'ratemyday', category: 'fun', description: 'Skor keberuntungan harimu (1-10)', async execute({ msg, reply }) { await reply(`⭐ Skor hari ini untuk *${msg.pushName || 'Kamu'}*: *${Math.floor(Math.random() * 4) + 7}/10*!`); } },
  { name: 'tantanganharian', aliases: ['challenge'], category: 'fun', description: 'Tantangan positif kecil untuk hari ini', async execute({ reply }) { await reply(`🎯 *Tantangan Hari Ini:* ${pick(['Minum 8 gelas air putih hari ini!', 'Kirim pesan terima kasih ke 1 teman dekat.', 'Rapikan meja kerja/belajar dalam 5 menit.', 'Jalan kaki 15 menit tanpa lihat HP.'])}`); } },
  { name: 'soulmatch', category: 'fun', description: 'Cek kecocokan jiwa dua nama (.soulmatch nama1 & nama2)', async execute({ rawArgs, reply }) { if (!rawArgs) return reply('Gunakan: `.soulmatch Andi & Rina`'); const sc = 50 + (rawArgs.length * 13) % 51; await reply(`💞 *SoulMatch:* ${rawArgs}\nKecocokan: *${sc}%*`); } },
  { name: 'umuranjing', category: 'fun', description: 'Konversi umur anjing ke umur manusia (.umuranjing <tahun>)', async execute({ args, reply }) { const y = Number(args[0]); if (!y || y <= 0) return reply('Gunakan: `.umuranjing 3`'); const h = y <= 2 ? y * 10.5 : 21 + (y - 2) * 4; await reply(`🐶 Umur anjing *${y} thn* ≈ *${h} thn* usia manusia.`); } },
  { name: 'umurkucing', category: 'fun', description: 'Konversi umur kucing ke umur manusia (.umurkucing <tahun>)', async execute({ args, reply }) { const y = Number(args[0]); if (!y || y <= 0) return reply('Gunakan: `.umurkucing 4`'); const h = y === 1 ? 15 : y === 2 ? 24 : 24 + (y - 2) * 4; await reply(`🐱 Umur kucing *${y} thn* ≈ *${h} thn* usia manusia.`); } },
  { name: 'umurhewan', category: 'fun', description: 'Info rata-rata usia harapan hidup hewan', async execute({ reply }) { await reply('*Rata-rata Usia Hewan*\n• Kucing: 12–18 thn\n• Anjing: 10–15 thn\n• Kelinci: 8–12 thn\n• Kura-kura: 50–100+ thn\n• Gajah: 60–70 thn'); } },
  { name: 'ceknomor', category: 'primbon', description: 'Hiburan arti angka hoki nomor (.ceknomor <angka>)', async execute({ rawArgs, reply }) { const digits = rawArgs.replace(/\D/g, ''); if (!digits) return reply('Gunakan: `.ceknomor 08123456789`'); const sum = [...digits].reduce((a, b) => a + Number(b), 0) % 9 || 9; await reply(`🔢 *Primbon Nomor*\nAngka Inti: *${sum}*\nKarakter: ${pick(['Penuh semangat & kepemimpinan', 'Harmonis & mudah bergaul', 'Kreatif & komunikatif', 'Stabil & tekun', 'Fleksibel & penuh peluang'])}. _(Hiburan)_`); } },
  { name: 'cekpenyakit', aliases: ['potensipenyakit'], category: 'primbon', description: 'Tips jaga kesehatan harian berdasarkan weton/pola hidup', async execute({ reply }) { await reply('🩺 *Pengingat Kesehatan*\nJaga pola tidur 7-8 jam, minum air cukup, kurangi gula berlebih, dan rutin olahraga ringan 30 menit sehari!'); } },
  { name: 'artinama2', category: 'primbon', description: 'Makna positif singkat dari nama (.artinama2 <nama>)', async execute({ rawArgs, reply }) { if (!rawArgs) return reply('Gunakan: `.artinama2 <nama>`'); await reply(`📜 *Makna Nama ${rawArgs}*\nMelambangkan pribadi yang ${pick(['cerdas, ramah, dan membawa keberkahan', 'tegas, setia kawan, dan penuh inspirasi', 'tenang, bijaksana, dan mudah dipercaya'])}.`); } },
  { name: 'simi2', category: 'fun', description: 'Respon cepat kocak otomatis (.simi2 <pesan>)', async execute({ rawArgs, reply }) { if (!rawArgs) return reply('Gunakan: `.simi2 halo`'); await reply(pick(['Wkwk bener juga sih!', 'Santuy bosku, aman terkendali!', 'Lah masa iya? Serius nih?', 'Mantap jiwa, lanjutkan!', 'Hehe bisa aja kamu mah~'])); } },
  { name: 'gombalan2', category: 'fun', description: 'Gombalan maut versi 2', async execute({ reply }) { await reply(`💘 ${pick(['Kamu tahu bedanya kamu sama jam? Jam berputar terus, kalau kamu berhenti di hatiku.', 'Nggak perlu jadi magnet buat narik perhatianku, kamu diem aja udah menarik.'])}`); } },
  { name: 'pantun2', category: 'fun', description: 'Pantun jenaka & nasihat versi 2', async execute({ reply }) { await reply(pick(['Jalan-jalan ke Kota Baru,\nJangan lupa beli kedondong.\nKalau kamu lagi rindu,\nChat duluan dong!', 'Beli mangga di pasar pagi,\nManis rasanya tiada dua.\nKalau hari ini terasa berat sekali,\nIngat esok masih ada harapan baru!'])); } },
];
