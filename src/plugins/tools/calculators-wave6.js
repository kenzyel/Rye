const fmtRp = (n) => `Rp${Math.round(n).toLocaleString('id-ID')}`;

export const plugins = [
  {
    name: 'airminum',
    category: 'tools',
    description: 'Hitung kebutuhan air minum harian (.airminum <berat_kg>)',
    async execute({ args, reply }) {
      const w = Number.parseFloat(args[0]);
      if (!w || w <= 0) return reply('Gunakan: `.airminum <berat_kg>` (contoh: `.airminum 65`)');
      const ml = Math.round(w * 35);
      await reply(`*Kebutuhan Air Minum*\nBerat: ${w} kg\nTarget harian: *${(ml / 1000).toFixed(2)} liter* (~${Math.ceil(ml / 250)} gelas @250ml).`);
    },
  },
  {
    name: 'bodyfat',
    category: 'tools',
    description: 'Estimasi persentase lemak tubuh (.bodyfat <bmi> <umur> <pria|wanita>)',
    async execute({ args, reply }) {
      const bmi = Number.parseFloat(args[0]);
      const age = Number.parseFloat(args[1]);
      const gender = (args[2] || 'pria').toLowerCase();
      if (!bmi || !age) return reply('Gunakan: `.bodyfat <bmi> <umur> <pria|wanita>`');
      const sex = gender.startsWith('w') || gender.startsWith('p') && gender === 'perempuan' ? 0 : 1;
      const bf = 1.2 * bmi + 0.23 * age - 10.8 * sex - 5.4;
      await reply(`*Estimasi Body Fat*\nBMI: ${bmi} | Umur: ${age} | Gender: ${sex ? 'Pria' : 'Wanita'}\nPerkiraan lemak tubuh: *${bf.toFixed(1)}%*`);
    },
  },
  {
    name: 'tdee',
    category: 'tools',
    description: 'Hitung TDEE harian (.tdee <bmr> <1-5 tingkat aktivitas>)',
    async execute({ args, reply }) {
      const bmr = Number.parseFloat(args[0]);
      const level = Number.parseInt(args[1] || '2', 10);
      if (!bmr) return reply('Gunakan: `.tdee <bmr> <1-5>` (1=jarang olahraga .. 5=atlet)');
      const mults = { 1: 1.2, 2: 1.375, 3: 1.55, 4: 1.725, 5: 1.9 };
      const m = mults[level] || 1.375;
      const tdee = Math.round(bmr * m);
      await reply(`*Kalkulator TDEE*\nBMR: ${bmr} kkal | Faktor: ${m}x\n• Pertahankan berat: *${tdee} kkal/hari*\n• Defisit (turun): *${tdee - 400} kkal/hari*\n• Surplus (naik): *${tdee + 350} kkal/hari*`);
    },
  },
  {
    name: 'kalori',
    category: 'tools',
    description: 'Estimasi kalori terbakar saat olahraga (.kalori <berat_kg> <menit> [lari|jalan|sepeda|renang])',
    async execute({ args, reply }) {
      const w = Number.parseFloat(args[0]);
      const min = Number.parseFloat(args[1]);
      const act = (args[2] || 'lari').toLowerCase();
      if (!w || !min) return reply('Gunakan: `.kalori <berat_kg> <menit> [lari|jalan|sepeda|renang]`');
      const metMap = { lari: 9.8, jalan: 3.5, sepeda: 7.5, renang: 8.0 };
      const met = metMap[act] || 6.0;
      const kcal = Math.round((met * 3.5 * w / 200) * min);
      await reply(`*Kalori Terbakar*\nAktivitas: ${act} (${min} menit, ${w} kg)\nEstimasi terbakar: *${kcal} kkal*`);
    },
  },
  {
    name: 'makro',
    category: 'tools',
    description: 'Hitung pembagian makronutrisi harian (.makro <kalori>)',
    async execute({ args, reply }) {
      const cal = Number.parseFloat(args[0]);
      if (!cal || cal <= 0) return reply('Gunakan: `.makro <target_kalori>` (contoh: `.makro 2000`)');
      const protein = Math.round((cal * 0.3) / 4);
      const carb = Math.round((cal * 0.45) / 4);
      const fat = Math.round((cal * 0.25) / 9);
      await reply(`*Makronutrisi (${cal} kkal)*\n• Protein (30%): *${protein}g*\n• Karbohidrat (45%): *${carb}g*\n• Lemak (25%): *${fat}g*`);
    },
  },
  {
    name: 'zonajantung',
    aliases: ['detak'],
    category: 'tools',
    description: 'Hitung zona detak jantung latihan (.zonajantung <umur>)',
    async execute({ args, reply }) {
      const age = Number.parseInt(args[0], 10);
      if (!age || age < 5 || age > 110) return reply('Gunakan: `.zonajantung <umur>`');
      const maxHr = 220 - age;
      await reply(
        `*Zona Detak Jantung (Max ${maxHr} bpm)*\n` +
        `• Zona 1 (Pemanasan 50-60%): ${Math.round(maxHr * 0.5)}–${Math.round(maxHr * 0.6)} bpm\n` +
        `• Zona 2 (Bakar Lemak 60-70%): ${Math.round(maxHr * 0.6)}–${Math.round(maxHr * 0.7)} bpm\n` +
        `• Zona 3 (Aerobik 70-80%): ${Math.round(maxHr * 0.7)}–${Math.round(maxHr * 0.8)} bpm\n` +
        `• Zona 4 (Anaerobik 80-90%): ${Math.round(maxHr * 0.8)}–${Math.round(maxHr * 0.9)} bpm`
      );
    },
  },
  {
    name: 'jamtidur',
    aliases: ['sleepcalc'],
    category: 'tools',
    description: 'Hitung jadwal tidur ideal 90 menit/siklus (.jamtidur <HH:MM bangun>)',
    async execute({ args, reply }) {
      const m = /^(\d{1,2}):(\d{2})$/.exec(args[0] || '');
      if (!m) return reply('Gunakan: `.jamtidur 06:00` (jam bangun yang diinginkan)');
      const wakeMin = Number(m[1]) * 60 + Number(m[2]);
      const fmt = (mins) => {
        const t = ((mins % 1440) + 1440) % 1440;
        return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
      };
      await reply(
        `*Rekomendasi Jam Tidur (Bangun ${args[0]})*\n` +
        `• 6 siklus (9 jam): *${fmt(wakeMin - 555)}*\n` +
        `• 5 siklus (7.5 jam - ideal): *${fmt(wakeMin - 465)}*\n` +
        `• 4 siklus (6 jam): *${fmt(wakeMin - 375)}*\n` +
        `_(Sudah termasuk 15 menit waktu tertidur)_`
      );
    },
  },
  {
    name: 'kehamilan',
    aliases: ['taksiranlahir'],
    category: 'tools',
    description: 'Hitung HPL / hari perkiraan lahir (.kehamilan <YYYY-MM-DD HPHT>)',
    async execute({ args, reply }) {
      const d = new Date(args[0]);
      if (!args[0] || Number.isNaN(d.getTime())) return reply('Gunakan: `.kehamilan 2026-01-15` (tanggal HPHT)');
      const hpl = new Date(d.getTime() + 280 * 86400000);
      await reply(`*Perkiraan Hari Lahir (HPL)*\nHPHT: ${d.toISOString().slice(0, 10)}\nHPL (+280 hari): *${hpl.toISOString().slice(0, 10)}*`);
    },
  },
  {
    name: 'bep',
    aliases: ['breakeven', 'titikimpas'],
    category: 'tools',
    description: 'Hitung Break Even Point unit (.bep <biaya_tetap> <harga_jual> <biaya_variabel>)',
    async execute({ args, reply }) {
      const [fc, p, vc] = args.map(Number);
      if (!fc || !p || Number.isNaN(vc) || p <= vc) return reply('Gunakan: `.bep <biaya_tetap> <harga_jual> <biaya_variabel>`');
      const units = Math.ceil(fc / (p - vc));
      await reply(`*Break Even Point (BEP)*\nMargin/unit: ${fmtRp(p - vc)}\nBEP Unit: *${units.toLocaleString('id-ID')} unit*\nBEP Omzet: *${fmtRp(units * p)}*`);
    },
  },
  {
    name: 'bungamajemuk',
    aliases: ['compound'],
    category: 'tools',
    description: 'Simulasi bunga majemuk (.bungamajemuk <modal> <bunga_%_thn> <tahun>)',
    async execute({ args, reply }) {
      const [p, r, t] = args.map(Number);
      if (!p || !r || !t) return reply('Gunakan: `.bungamajemuk 10000000 8 5`');
      const total = p * Math.pow(1 + r / 100, t);
      await reply(`*Simulasi Bunga Majemuk*\nModal: ${fmtRp(p)}\nBunga: ${r}%/thn selama ${t} thn\nHasil akhir: *${fmtRp(total)}*\nKeuntungan: *${fmtRp(total - p)}*`);
    },
  },
  {
    name: 'roi',
    category: 'tools',
    description: 'Hitung Return on Investment (.roi <modal> <hasil_akhir>)',
    async execute({ args, reply }) {
      const [cost, ret] = args.map(Number);
      if (!cost || Number.isNaN(ret)) return reply('Gunakan: `.roi <modal> <hasil_akhir>`');
      const profit = ret - cost;
      const pct = (profit / cost) * 100;
      await reply(`*Kalkulator ROI*\nModal: ${fmtRp(cost)}\nHasil: ${fmtRp(ret)}\nLaba/Rugi: ${fmtRp(profit)}\nROI: *${pct.toFixed(2)}%*`);
    },
  },
  {
    name: 'margin',
    category: 'tools',
    description: 'Hitung profit margin & markup (.margin <hpp> <harga_jual>)',
    async execute({ args, reply }) {
      const [hpp, jual] = args.map(Number);
      if (!hpp || !jual) return reply('Gunakan: `.margin <hpp> <harga_jual>`');
      const laba = jual - hpp;
      await reply(`*Margin & Markup*\nLaba: ${fmtRp(laba)}\nProfit Margin: *${((laba / jual) * 100).toFixed(2)}%*\nMarkup: *${((laba / hpp) * 100).toFixed(2)}%*`);
    },
  },
  {
    name: 'hargajual',
    category: 'tools',
    description: 'Tentukan harga jual dari HPP & target margin% (.hargajual <hpp> <margin_%>)',
    async execute({ args, reply }) {
      const [hpp, m] = args.map(Number);
      if (!hpp || !m || m >= 100) return reply('Gunakan: `.hargajual <hpp> <target_margin_%>`');
      const price = hpp / (1 - m / 100);
      await reply(`*Rekomendasi Harga Jual*\nHPP: ${fmtRp(hpp)} | Target Margin: ${m}%\nHarga Jual: *${fmtRp(price)}* (Laba ${fmtRp(price - hpp)})`);
    },
  },
  {
    name: 'inflasi',
    category: 'tools',
    description: 'Hitung dampak inflasi masa depan (.inflasi <nominal> <inflasi_%_thn> <tahun>)',
    async execute({ args, reply }) {
      const [amt, rate, yrs] = args.map(Number);
      if (!amt || !rate || !yrs) return reply('Gunakan: `.inflasi 10000000 4 10`');
      const futureNeed = amt * Math.pow(1 + rate / 100, yrs);
      const realVal = amt / Math.pow(1 + rate / 100, yrs);
      await reply(`*Simulasi Inflasi (${rate}%/thn, ${yrs} thn)*\nNilai setara nanti: *${fmtRp(futureNeed)}*\nDaya beli riil uang sekarang: *${fmtRp(realVal)}*`);
    },
  },
  {
    name: 'tabungan',
    aliases: ['nabung'],
    category: 'tools',
    description: 'Hitung waktu mencapai target tabungan (.tabungan <target> <nabung_per_bulan>)',
    async execute({ args, reply }) {
      const [target, perMonth] = args.map(Number);
      if (!target || !perMonth || perMonth <= 0) return reply('Gunakan: `.tabungan 12000000 1000000`');
      const months = Math.ceil(target / perMonth);
      await reply(`*Target Tabungan*\nTarget: ${fmtRp(target)}\nSetoran: ${fmtRp(perMonth)}/bulan\nEstimasi tercapai: *${months} bulan* (~${(months / 12).toFixed(1)} tahun)`);
    },
  },
  {
    name: 'kredit',
    aliases: ['pinjaman'],
    category: 'tools',
    description: 'Hitung cicilan pinjaman bunga flat (.kredit <pokok> <bunga_%_thn> <bulan>)',
    async execute({ args, reply }) {
      const [pokok, rate, bulan] = args.map(Number);
      if (!pokok || Number.isNaN(rate) || !bulan) return reply('Gunakan: `.kredit 10000000 12 12`');
      const totalBunga = pokok * (rate / 100) * (bulan / 12);
      const total = pokok + totalBunga;
      await reply(`*Simulasi Kredit (Flat)*\nPokok: ${fmtRp(pokok)} | Tenor: ${bulan} bln | Bunga: ${rate}%/thn\nCicilan/bulan: *${fmtRp(total / bulan)}*\nTotal bayar: *${fmtRp(total)}*`);
    },
  },
  {
    name: 'lembur',
    category: 'tools',
    description: 'Hitung upah lembur standar UU Ketenagakerjaan (.lembur <gaji_bulanan> <jam_lembur>)',
    async execute({ args, reply }) {
      const [gaji, jam] = args.map(Number);
      if (!gaji || !jam || jam <= 0) return reply('Gunakan: `.lembur 5000000 3`');
      const upahPerJam = gaji / 173;
      const total = jam <= 1 ? upahPerJam * 1.5 * jam : upahPerJam * 1.5 + upahPerJam * 2 * (jam - 1);
      await reply(`*Estimasi Upah Lembur*\nUpah/jam (1/173): ${fmtRp(upahPerJam)}\nDurasi: ${jam} jam\nTotal Lembur: *${fmtRp(total)}*`);
    },
  },
  {
    name: 'thr',
    category: 'tools',
    description: 'Hitung estimasi THR proporsional (.thr <gaji_bulanan> <masa_kerja_bulan>)',
    async execute({ args, reply }) {
      const [gaji, bln] = args.map(Number);
      if (!gaji || !bln || bln <= 0) return reply('Gunakan: `.thr 5000000 8`');
      const thr = bln >= 12 ? gaji : (bln / 12) * gaji;
      await reply(`*Estimasi THR*\nGaji: ${fmtRp(gaji)} | Masa kerja: ${bln} bulan\nTHR diterima: *${fmtRp(thr)}*`);
    },
  },
  {
    name: 'tip',
    category: 'tools',
    description: 'Hitung tip restoran & total bayar (.tip <tagihan> <persen_tip> [jumlah_orang])',
    async execute({ args, reply }) {
      const [bill, pct, people = 1] = args.map(Number);
      if (!bill || Number.isNaN(pct)) return reply('Gunakan: `.tip 250000 10 2`');
      const tipAmt = bill * (pct / 100);
      const total = bill + tipAmt;
      await reply(`*Kalkulator Tip*\nTagihan: ${fmtRp(bill)} | Tip (${pct}%): ${fmtRp(tipAmt)}\nTotal: *${fmtRp(total)}*${people > 1 ? `\nPer orang (${people}): *${fmtRp(total / people)}*` : ''}`);
    },
  },
  {
    name: 'pajakresto',
    category: 'tools',
    description: 'Hitung PB1 10% + service charge (.pajakresto <subtotal> [service_%])',
    async execute({ args, reply }) {
      const [sub, svcPct = 5] = args.map(Number);
      if (!sub) return reply('Gunakan: `.pajakresto 200000 5`');
      const svc = sub * (svcPct / 100);
      const pb1 = (sub + svc) * 0.1;
      await reply(`*Pajak Resto (PB1)*\nSubtotal: ${fmtRp(sub)}\nService (${svcPct}%): ${fmtRp(svc)}\nPB1 (10%): ${fmtRp(pb1)}\nTotal Akhir: *${fmtRp(sub + svc + pb1)}*`);
    },
  },
  {
    name: 'bbm',
    aliases: ['bensin', 'biayaperjalanan'],
    category: 'tools',
    description: 'Hitung biaya BBM perjalanan (.bbm <jarak_km> <km_per_liter> <harga_per_liter>)',
    async execute({ args, reply }) {
      const [km, eff, price] = args.map(Number);
      if (!km || !eff || !price) return reply('Gunakan: `.bbm 120 15 10000`');
      const liter = km / eff;
      await reply(`*Estimasi Biaya BBM*\nJarak: ${km} km | Konsumsi: ${eff} km/L\nButuh BBM: *${liter.toFixed(2)} liter*\nBiaya: *${fmtRp(liter * price)}*`);
    },
  },
  {
    name: 'kecepatan',
    category: 'tools',
    description: 'Hitung kecepatan rata-rata (.kecepatan <jarak_km> <waktu_jam>)',
    async execute({ args, reply }) {
      const [d, t] = args.map(Number);
      if (!d || !t) return reply('Gunakan: `.kecepatan 150 2.5`');
      const v = d / t;
      await reply(`*Kecepatan Rata-rata*\n${d} km dalam ${t} jam = *${v.toFixed(2)} km/jam* (${(v / 3.6).toFixed(2)} m/s)`);
    },
  },
  {
    name: 'jarak',
    category: 'tools',
    description: 'Hitung jarak tempuh (.jarak <kecepatan_kmh> <waktu_jam>)',
    async execute({ args, reply }) {
      const [v, t] = args.map(Number);
      if (!v || !t) return reply('Gunakan: `.jarak 60 2.5`');
      await reply(`*Jarak Tempuh*\nKecepatan ${v} km/jam × ${t} jam = *${(v * t).toFixed(2)} km*`);
    },
  },
  {
    name: 'pace',
    aliases: ['kecepatanlari'],
    category: 'tools',
    description: 'Hitung pace lari per km (.pace <jarak_km> <menit>)',
    async execute({ args, reply }) {
      const [km, mins] = args.map(Number);
      if (!km || !mins) return reply('Gunakan: `.pace 5 28`');
      const p = mins / km;
      const m = Math.floor(p);
      const s = Math.round((p - m) * 60);
      await reply(`*Running Pace*\nJarak: ${km} km | Waktu: ${mins} menit\nPace: *${m}:${String(s).padStart(2, '0')} /km* (${(km / (mins / 60)).toFixed(2)} km/jam)`);
    },
  },
  {
    name: 'bangun',
    category: 'tools',
    description: 'Hitung luas & keliling bangun datar (.bangun <persegi|lingkaran|segitiga> <ukuran...>)',
    async execute({ args, reply }) {
      const shape = (args[0] || '').toLowerCase();
      const a = Number(args[1]);
      const b = Number(args[2]);
      if (shape === 'persegi' && a) return reply(`*Persegi (s=${a})*\nLuas: *${a * a}*\nKeliling: *${4 * a}*`);
      if (shape === 'lingkaran' && a) return reply(`*Lingkaran (r=${a})*\nLuas: *${(Math.PI * a * a).toFixed(2)}*\nKeliling: *${(2 * Math.PI * a).toFixed(2)}*`);
      if (shape === 'segitiga' && a && b) return reply(`*Segitiga (alas=${a}, tinggi=${b})*\nLuas: *${(0.5 * a * b).toFixed(2)}*`);
      return reply('Gunakan:\n• `.bangun persegi <sisi>`\n• `.bangun lingkaran <jari>`\n• `.bangun segitiga <alas> <tinggi>`');
    },
  },
  {
    name: 'bangunruang',
    aliases: ['luasvolume'],
    category: 'tools',
    description: 'Hitung volume bangun ruang (.bangunruang <kubus|bola|tabung> <ukuran...>)',
    async execute({ args, reply }) {
      const shape = (args[0] || '').toLowerCase();
      const a = Number(args[1]);
      const b = Number(args[2]);
      if (shape === 'kubus' && a) return reply(`*Kubus (s=${a})*\nVolume: *${a ** 3}*\nLuas Permukaan: *${6 * a * a}*`);
      if (shape === 'bola' && a) return reply(`*Bola (r=${a})*\nVolume: *${((4 / 3) * Math.PI * a ** 3).toFixed(2)}*\nLuas Permukaan: *${(4 * Math.PI * a * a).toFixed(2)}*`);
      if (shape === 'tabung' && a && b) return reply(`*Tabung (r=${a}, t=${b})*\nVolume: *${(Math.PI * a * a * b).toFixed(2)}*`);
      return reply('Gunakan:\n• `.bangunruang kubus <sisi>`\n• `.bangunruang bola <jari>`\n• `.bangunruang tabung <jari> <tinggi>`');
    },
  },
  {
    name: 'logaritma',
    category: 'tools',
    description: 'Hitung logaritma (.logaritma <angka> [basis])',
    async execute({ args, reply }) {
      const x = Number(args[0]);
      const base = Number(args[1] || 10);
      if (!x || x <= 0 || base <= 0 || base === 1) return reply('Gunakan: `.logaritma <angka> [basis]` (contoh: `.logaritma 100 10`)');
      const val = Math.log(x) / Math.log(base);
      await reply(`*Logaritma*\nlog_${base}(${x}) = *${val.toFixed(6)}*`);
    },
  },
  {
    name: 'trigono',
    category: 'tools',
    description: 'Hitung sin, cos, tan dari sudut derajat (.trigono <derajat>)',
    async execute({ args, reply }) {
      const deg = Number(args[0]);
      if (Number.isNaN(deg)) return reply('Gunakan: `.trigono <derajat>` (contoh: `.trigono 45`)');
      const rad = (deg * Math.PI) / 180;
      await reply(`*Trigonometri (${deg}°)*\n• sin: *${Math.sin(rad).toFixed(4)}*\n• cos: *${Math.cos(rad).toFixed(4)}*\n• tan: *${Math.abs(Math.cos(rad)) < 1e-10 ? '∞' : Math.tan(rad).toFixed(4)}*`);
    },
  },
  {
    name: 'statangka',
    aliases: ['rataan', 'statdata'],
    category: 'tools',
    description: 'Hitung mean, median, min, max, standar deviasi (.statangka <n1 n2 ...>)',
    async execute({ args, reply }) {
      const nums = args.map(Number).filter((n) => !Number.isNaN(n));
      if (nums.length < 2) return reply('Gunakan: `.statangka 10 20 30 40`');
      const sorted = [...nums].sort((a, b) => a - b);
      const sum = nums.reduce((a, b) => a + b, 0);
      const mean = sum / nums.length;
      const mid = Math.floor(sorted.length / 2);
      const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
      const variance = nums.reduce((acc, n) => acc + (n - mean) ** 2, 0) / nums.length;
      await reply(
        `*Statistik Angka (${nums.length} data)*\n` +
        `• Jumlah: *${sum}*\n• Rata-rata (Mean): *${mean.toFixed(2)}*\n` +
        `• Median: *${median}*\n• Min / Max: *${sorted[0]}* / *${sorted[sorted.length - 1]}*\n` +
        `• Std Dev: *${Math.sqrt(variance).toFixed(2)}*`
      );
    },
  },
  {
    name: 'persen',
    category: 'tools',
    description: 'Hitung persentase (.persen <bagian> <total>)',
    async execute({ args, reply }) {
      const [part, total] = args.map(Number);
      if (Number.isNaN(part) || !total) return reply('Gunakan: `.persen 25 200`');
      await reply(`*Persentase*\n${part} dari ${total} = *${((part / total) * 100).toFixed(2)}%*`);
    },
  },
];
