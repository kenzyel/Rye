const DOA_HARIAN = {
  makan: 'Alloohumma baarik lanaa fiimaa rozaqtanaa wa qinaa adzaaban naar.\n(Ya Allah, berkahilah rezeki yang Engkau berikan kepada kami dan lindungilah kami dari siksa api neraka.)',
  tidur: 'Bismika Alloohumma ahyaa wa bismika amuut.\n(Dengan nama-Mu ya Allah aku hidup dan dengan nama-Mu aku mati.)',
  bangun: 'Alhamdulillaahil ladzii ahyaanaa ba’da maa amaatanaa wa ilaihin nusyuur.\n(Segala puji bagi Allah yang telah menghidupkan kami setelah mematikan kami, dan kepada-Nya kami kembali.)',
  belajar: 'Robbi zidnii ‘ilmaa, warzuqnii fahmaa.\n(Ya Tuhanku, tambahkanlah ilmu kepadaku dan berilah aku pemahaman yang baik.)',
  keluar: 'Bismillaahi tawakkaltu ‘alalloohi laa haula wa laa quwwata illaa billaah.\n(Dengan nama Allah aku bertawakal kepada Allah, tiada daya dan kekuatan kecuali dengan pertolongan Allah.)',
};

const NIAT_SHOLAT = {
  subuh: 'Usholli fardhos subhi rok’ataini mustaqbilal qiblati adaa’an lillaahi ta’aalaa.',
  dzuhur: 'Usholli fardhodz dzuhri arba’a roka’aatin mustaqbilal qiblati adaa’an lillaahi ta’aalaa.',
  ashar: 'Usholli fardhol ‘ashri arba’a roka’aatin mustaqbilal qiblati adaa’an lillaahi ta’aalaa.',
  maghrib: 'Usholli fardhol maghribi tsalaatsa roka’aatin mustaqbilal qiblati adaa’an lillaahi ta’aalaa.',
  isya: 'Usholli fardhol ‘isyaa’i arba’a roka’aatin mustaqbilal qiblati adaa’an lillaahi ta’aalaa.',
};

const ASMAUL_HUSNA_SAMPLE = [
  '1. Ar-Rahman (Yang Maha Pengasih)',
  '2. Ar-Rahim (Yang Maha Penyayang)',
  '3. Al-Malik (Yang Maha Merajai)',
  '4. Al-Quddus (Yang Maha Suci)',
  '5. As-Salam (Yang Maha Memberi Kesejahteraan)',
  '6. Al-Mu’min (Yang Maha Memberi Keamanan)',
  '7. Al-Muhaimin (Yang Maha Pemelihara)',
  '8. Al-Aziz (Yang Maha Perkasa)',
  '9. Al-Jabbar (Yang Maha Memaksa)',
  '10. Al-Mutakabbir (Yang Maha Megah)',
];

export const plugins = [
  {
    name: 'ayatkursi',
    aliases: ['akursi'],
    category: 'islami',
    description: 'Tampilkan bacaan dan arti Ayat Kursi (QS. Al-Baqarah: 255)',
    async execute({ reply }) {
      await reply(
        [
          '*Ayat Kursi (QS. Al-Baqarah: 255)*',
          '',
          'Alloohu laa ilaaha illaa huwal hayyul qoyyuum, laa ta’khudzuhuu sinatuw wa laa nauum. Lahuu maa fis samaawaati wa maa fil ardh. Man dzal ladzii yasyfa’u ‘indahuu illaa bi-idznih. Ya’lamu maa baina aidiihim wa maa kholfahum, wa laa yuhiithuuna bisyai-in min ‘ilmihii illaa bimaa syaa-a. Wasi’a kursiyyuhus samaawaati wal ardh, wa laa ya-uuduhuu hifzhuhumaa, wa huwal ‘aliyyul ‘azhiim.',
          '',
          '_Artinya: Allah, tidak ada tuhan selain Dia. Yang Mahahidup, Yang terus-menerus mengurus (makhluk-Nya), tidak mengantuk dan tidak tidur..._',
        ].join('\n')
      );
    },
  },
  {
    name: 'doaharian',
    aliases: ['doa', 'berdoa'],
    category: 'islami',
    description: 'Doa harian (makan, tidur, bangun, belajar, keluar)',
    async execute({ args, reply }) {
      const key = args[0]?.toLowerCase();
      if (!key || !DOA_HARIAN[key]) {
        await reply(`Pilihan doa: ${Object.keys(DOA_HARIAN).join(', ')}\nContoh: .doa belajar`);
        return;
      }
      await reply(`*Doa ${key.toUpperCase()}*\n\n${DOA_HARIAN[key]}`);
    },
  },
  {
    name: 'niatsholat',
    aliases: ['niatshalat', 'niatsolat'],
    category: 'islami',
    description: 'Bacaan niat sholat fardhu (subuh/dzuhur/ashar/maghrib/isya)',
    async execute({ args, reply }) {
      const key = args[0]?.toLowerCase();
      if (!key || !NIAT_SHOLAT[key]) {
        await reply(`Pilihan: ${Object.keys(NIAT_SHOLAT).join(', ')}\nContoh: .niatsholat subuh`);
        return;
      }
      await reply(`*Niat Sholat ${key.toUpperCase()}*\n\n${NIAT_SHOLAT[key]}`);
    },
  },
  {
    name: 'asmaulhusna',
    aliases: ['asma', '99names', 'husna'],
    category: 'islami',
    description: 'Tampilkan Asmaul Husna (nama-nama baik Allah)',
    async execute({ reply }) {
      await reply(`*Asmaul Husna (1–10)*\n${ASMAUL_HUSNA_SAMPLE.join('\n')}`);
    },
  },
  {
    name: 'zikir',
    aliases: ['dzikir', 'zikirpagi', 'zikirpetang'],
    category: 'islami',
    description: 'Bacaan zikir harian ringkas',
    async execute({ reply }) {
      await reply(
        [
          '*Zikir Harian*',
          '- Subhanallah (33x) — Maha Suci Allah',
          '- Alhamdulillah (33x) — Segala Puji bagi Allah',
          '- Allahu Akbar (33x) — Allah Maha Besar',
          '- Astaghfirullahal ‘azhim (3x) — Aku memohon ampun kepada Allah Yang Maha Agung',
        ].join('\n')
      );
    },
  },
  {
    name: 'zakat',
    aliases: ['hitungzakat'],
    category: 'islami',
    description: 'Kalkulator zakat maal 2.5% (.zakat <jumlah_harta>)',
    async execute({ args, reply }) {
      const amount = Number(String(args[0] || '').replace(/[^\d.]/g, ''));
      if (!amount || Number.isNaN(amount) || amount <= 0) {
        await reply('Format: .zakat <total_harta_rupiah>\nContoh: .zakat 100000000');
        return;
      }
      const zakat = Math.round(amount * 0.025);
      await reply(
        `*Perhitungan Zakat Maal (2.5%)*\nTotal Harta: Rp ${amount.toLocaleString('id-ID')}\nZakat Wajib: *Rp ${zakat.toLocaleString('id-ID')}*`
      );
    },
  },
  {
    name: 'jadwalsholat',
    aliases: ['sholat'],
    category: 'islami',
    description: 'Cek jadwal sholat hari ini berdasarkan nama kota',
    async execute({ rawArgs, reply }) {
      const city = rawArgs || 'Jakarta';
      const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=Indonesia&method=20`;
      const res = await fetch(url);
      if (!res.ok) {
        await reply('Gagal mengambil jadwal sholat saat ini.');
        return;
      }
      const data = await res.json();
      const t = data?.data?.timings;
      if (!t) {
        await reply(`Jadwal sholat untuk kota '${city}' tidak ditemukan.`);
        return;
      }
      await reply(
        [
          `*Jadwal Sholat — ${city}*`,
          `Subuh: ${t.Fajr}`,
          `Terbit: ${t.Sunrise}`,
          `Dzuhur: ${t.Dhuhr}`,
          `Ashar: ${t.Asr}`,
          `Maghrib: ${t.Maghrib}`,
          `Isya: ${t.Isha}`,
        ].join('\n')
      );
    },
  },
  {
    name: 'alquran',
    aliases: ['quran', 'surah', 'ayat'],
    category: 'islami',
    description: 'Baca ayat Al-Qur’an beserta terjemahan Indonesia (.alquran 1:1)',
    async execute({ args, reply }) {
      const ref = args[0] || '1:1';
      if (!/^\d{1,3}:\d{1,3}$/.test(ref)) {
        await reply('Format: .alquran <surah>:<ayat>\nContoh: .alquran 1:1 atau .alquran 2:255');
        return;
      }
      const res = await fetch(`https://api.alquran.cloud/v1/ayah/${ref}/editions/quran-uthmani,id.indonesian`);
      if (!res.ok) {
        await reply(`Ayat ${ref} tidak ditemukan.`);
        return;
      }
      const json = await res.json();
      const [arab, indo] = json?.data || [];
      if (!arab || !indo) {
        await reply(`Ayat ${ref} tidak ditemukan.`);
        return;
      }
      await reply(
        `*QS. ${arab.surah.englishName} (${arab.surah.number}:${arab.numberInSurah})*\n\n${arab.text}\n\n_${indo.text}_`
      );
    },
  },
];
