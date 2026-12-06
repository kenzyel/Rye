function gcd(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
}

function isPrime(n) {
  if (n < 2) return false;
  if (n % 2 === 0) return n === 2;
  for (let i = 3; i * i <= n; i += 2) {
    if (n % i === 0) return false;
  }
  return true;
}

export const plugins = [
  {
    name: 'bmr',
    aliases: ['kalori', 'tdee'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Hitung BMR kalori harian (.bmr <pria|wanita> <berat_kg> <tinggi_cm> <umur>)',
    async execute({ args, reply }) {
      const gender = args[0]?.toLowerCase();
      const w = Number(args[1]);
      const h = Number(args[2]);
      const age = Number(args[3]);
      if (!['pria', 'wanita'].includes(gender) || !w || !h || !age) {
        await reply('Format: .bmr <pria|wanita> <berat_kg> <tinggi_cm> <umur>\nContoh: .bmr pria 65 170 22');
        return;
      }
      const bmr =
        gender === 'pria'
          ? 10 * w + 6.25 * h - 5 * age + 5
          : 10 * w + 6.25 * h - 5 * age - 161;
      await reply(
        `*Kalkulator BMR (${gender})*\nBMR Dasar: *${Math.round(bmr)} kkal/hari*\nAktivitas Ringan: ~${Math.round(bmr * 1.375)} kkal\nAktivitas Sedang: ~${Math.round(bmr * 1.55)} kkal`
      );
    },
  },
  {
    name: 'beratideal',
    category: 'tools',
    permission: 'tools.use',
    description: 'Hitung berat badan ideal Broca (.beratideal <pria|wanita> <tinggi_cm>)',
    async execute({ args, reply }) {
      const gender = args[0]?.toLowerCase();
      const h = Number(args[1]);
      if (!['pria', 'wanita'].includes(gender) || !h || h < 100) {
        await reply('Format: .beratideal <pria|wanita> <tinggi_cm>');
        return;
      }
      const base = h - 100;
      const ideal = gender === 'pria' ? base - base * 0.1 : base - base * 0.15;
      await reply(`Berat badan ideal (${gender}, ${h} cm): *${ideal.toFixed(1)} kg*`);
    },
  },
  {
    name: 'diskon',
    aliases: ['discount'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Hitung harga setelah diskon (.diskon <harga> <persen>)',
    async execute({ args, reply }) {
      const price = Number(args[0]);
      const pct = Number(args[1]);
      if (Number.isNaN(price) || Number.isNaN(pct) || price <= 0) {
        await reply('Format: .diskon <harga> <persen>\nContoh: .diskon 250000 20');
        return;
      }
      const cut = (price * pct) / 100;
      const finalPrice = price - cut;
      await reply(
        `*Kalkulator Diskon*\nHarga Awal: Rp ${price.toLocaleString('id-ID')}\nPotongan (${pct}%): Rp ${Math.round(cut).toLocaleString('id-ID')}\nHarga Akhir: *Rp ${Math.round(finalPrice).toLocaleString('id-ID')}*`
      );
    },
  },
  {
    name: 'ppn',
    category: 'tools',
    permission: 'tools.use',
    description: 'Hitung pajak PPN (.ppn <harga> [persen=11])',
    async execute({ args, reply }) {
      const price = Number(args[0]);
      const rate = Number(args[1] ?? 11);
      if (Number.isNaN(price) || price <= 0) {
        await reply('Format: .ppn <harga> [persen]');
        return;
      }
      const tax = (price * rate) / 100;
      await reply(
        `*Kalkulator PPN (${rate}%)*\nSubtotal: Rp ${price.toLocaleString('id-ID')}\nPPN: Rp ${Math.round(tax).toLocaleString('id-ID')}\nTotal: *Rp ${Math.round(price + tax).toLocaleString('id-ID')}*`
      );
    },
  },
  {
    name: 'splitbill',
    aliases: ['patungan'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Bagi tagihan patungan (.splitbill <total> <jumlah_orang> [pajak_persen])',
    async execute({ args, reply }) {
      const total = Number(args[0]);
      const people = Number.parseInt(args[1], 10);
      const taxPct = Number(args[2] ?? 0);
      if (!total || !people || people < 1) {
        await reply('Format: .splitbill <total> <jumlah_orang> [pajak_persen]');
        return;
      }
      const grand = total * (1 + taxPct / 100);
      const each = Math.ceil(grand / people);
      await reply(
        `*Split Bill (${people} orang)*\nTotal (+${taxPct}%): Rp ${Math.round(grand).toLocaleString('id-ID')}\nPer orang: *Rp ${each.toLocaleString('id-ID')}*`
      );
    },
  },
  {
    name: 'cicilan',
    aliases: ['kredit'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Simulasi cicilan flat per bulan (.cicilan <pokok> <bunga_persen_tahun> <bulan>)',
    async execute({ args, reply }) {
      const principal = Number(args[0]);
      const annualRate = Number(args[1]);
      const months = Number.parseInt(args[2], 10);
      if (!principal || Number.isNaN(annualRate) || !months || months < 1) {
        await reply('Format: .cicilan <pokok> <bunga_tahun_%> <tenor_bulan>');
        return;
      }
      const totalInterest = principal * (annualRate / 100) * (months / 12);
      const monthly = Math.ceil((principal + totalInterest) / months);
      await reply(
        `*Simulasi Cicilan Flat*\nPokok: Rp ${principal.toLocaleString('id-ID')}\nTenor: ${months} bulan (${annualRate}%/thn)\nCicilan/bulan: *Rp ${monthly.toLocaleString('id-ID')}*`
      );
    },
  },
  {
    name: 'fpbkpk',
    category: 'tools',
    permission: 'tools.use',
    description: 'Hitung FPB dan KPK dua bilangan (.fpbkpk <a> <b>)',
    async execute({ args, reply }) {
      const a = Number.parseInt(args[0], 10);
      const b = Number.parseInt(args[1], 10);
      if (Number.isNaN(a) || Number.isNaN(b) || a === 0 || b === 0) {
        await reply('Format: .fpbkpk <angka1> <angka2>');
        return;
      }
      const fpb = gcd(a, b);
      const kpk = Math.abs((a * b) / fpb);
      await reply(`Angka: ${a} & ${b}\nFPB: *${fpb}*\nKPK: *${kpk}*`);
    },
  },
  {
    name: 'prima',
    aliases: ['primecalc'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Cek apakah suatu angka adalah bilangan prima',
    async execute({ args, reply }) {
      const n = Number.parseInt(args[0], 10);
      if (Number.isNaN(n)) {
        await reply('Format: .prima <angka>');
        return;
      }
      await reply(`Angka *${n}* ${isPrime(n) ? 'adalah bilangan PRIMA ✅' : 'BUKAN bilangan prima ❌'}.`);
    },
  },
  {
    name: 'fibonacci',
    category: 'tools',
    permission: 'tools.use',
    description: 'Tampilkan deret Fibonacci sebanyak N angka (.fibonacci <1-30>)',
    async execute({ args, reply }) {
      const count = Math.max(1, Math.min(30, Number.parseInt(args[0], 10) || 10));
      const seq = [0, 1];
      while (seq.length < count) seq.push(seq[seq.length - 1] + seq[seq.length - 2]);
      await reply(`*Deret Fibonacci (${count}):*\n${seq.slice(0, count).join(', ')}`);
    },
  },
  {
    name: 'pythagoras',
    aliases: ['sisimiring'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Hitung sisi miring segitiga siku-siku (.pythagoras <a> <b>)',
    async execute({ args, reply }) {
      const a = Number(args[0]);
      const b = Number(args[1]);
      if (!a || !b || a <= 0 || b <= 0) {
        await reply('Format: .pythagoras <sisi_a> <sisi_b>');
        return;
      }
      const c = Math.hypot(a, b);
      await reply(`Sisi a=${a}, b=${b} → Sisi miring c = *${Number(c.toFixed(4))}*`);
    },
  },
  {
    name: 'umur',
    aliases: ['age', 'usia'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Hitung umur tepat dari tanggal lahir (.umur YYYY-MM-DD)',
    async execute({ args, reply }) {
      const dob = new Date(`${args[0]}T00:00:00Z`);
      if (Number.isNaN(dob.getTime())) {
        await reply('Format: .umur YYYY-MM-DD (contoh: .umur 2003-05-12)');
        return;
      }
      const now = new Date();
      let years = now.getUTCFullYear() - dob.getUTCFullYear();
      let months = now.getUTCMonth() - dob.getUTCMonth();
      if (now.getUTCDate() < dob.getUTCDate()) months -= 1;
      if (months < 0) {
        years -= 1;
        months += 12;
      }
      await reply(`Umur saat ini: *${years} tahun ${months} bulan*`);
    },
  },
  {
    name: 'wrml',
    aliases: ['wrmlbb', 'winrate', 'hitungwrmlbb'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Hitung butuh berapa win streak untuk target winrate (.wrml <total_match> <wr_skrg> <wr_target>)',
    async execute({ args, reply }) {
      const total = Number(args[0]);
      const currentWr = Number(args[1]);
      const targetWr = Number(args[2]);
      if (!total || Number.isNaN(currentWr) || Number.isNaN(targetWr) || targetWr <= currentWr || targetWr >= 100) {
        await reply('Format: .wrml <total_match> <wr_sekarang> <wr_target>\nContoh: .wrml 200 52 60');
        return;
      }
      const currentWins = (total * currentWr) / 100;
      const needed = Math.ceil(((targetWr / 100) * total - currentWins) / (1 - targetWr / 100));
      await reply(
        `*Kalkulator Winrate*\nTotal Match: ${total} (${currentWr}%)\nTarget: ${targetWr}%\nButuh *${needed} kemenangan beruntun* tanpa kalah!`
      );
    },
  },
];
