import { validatePublicHttpUrl } from '../../services/media/downloader-service.js';

export const plugins = [
  {
    name: 'kurs',
    aliases: ['currency'],
    category: 'pencarian',
    permission: 'tools.use',
    description: 'Konversi kurs mata uang live (.kurs <jumlah> <DARI> <KE>, mis. .kurs 10 USD IDR)',
    async execute({ args, reply }) {
      const amount = Number(args[0] || 1);
      const from = (args[1] || 'USD').toUpperCase();
      const to = (args[2] || 'IDR').toUpperCase();
      if (Number.isNaN(amount) || amount <= 0) {
        return reply('Format: .kurs <jumlah> <DARI> <KE>\nContoh: .kurs 10 USD IDR');
      }
      const res = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(from)}`);
      if (!res.ok) return reply('Gagal mengambil data kurs saat ini.');
      const data = await res.json();
      const rate = data?.rates?.[to];
      if (!rate) return reply(`Mata uang '${to}' tidak ditemukan.`);
      const converted = amount * rate;
      await reply(
        `*Kurs Live*\n${amount.toLocaleString('id-ID')} ${from} = *${converted.toLocaleString('id-ID', { maximumFractionDigits: 2 })} ${to}*`
      );
    },
  },
  {
    name: 'kripto',
    aliases: ['crypto'],
    category: 'pencarian',
    permission: 'tools.use',
    description: 'Cek harga kripto live USD/IDR (.kripto bitcoin)',
    async execute({ args, reply }) {
      const coin = (args[0] || 'bitcoin').toLowerCase();
      const res = await fetch(
        `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(coin)}&vs_currencies=usd,idr`
      );
      if (!res.ok) return reply('Gagal mengambil harga kripto saat ini.');
      const data = (await res.json())?.[coin];
      if (!data) return reply(`Koin '${coin}' tidak ditemukan (gunakan id CoinGecko, mis. bitcoin, ethereum, solana).`);
      await reply(
        `*Harga ${coin.toUpperCase()}*\nUSD: $${Number(data.usd).toLocaleString('en-US')}\nIDR: Rp ${Number(data.idr).toLocaleString('id-ID')}`
      );
    },
  },
  {
    name: 'ipinfo',
    aliases: ['iplookup', 'ip'],
    category: 'pencarian',
    permission: 'tools.use',
    description: 'Cek informasi publik lokasi & ISP dari IP (.ipinfo 8.8.8.8)',
    async execute({ args, reply }) {
      const ip = args[0]?.trim();
      if (!ip || !/^[0-9a-fA-F.:]+$/.test(ip)) {
        return reply('Format: .ipinfo <alamat_ip>');
      }
      const res = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}`);
      if (!res.ok) return reply('Gagal mengecek IP saat ini.');
      const d = await res.json();
      if (d.status !== 'success') return reply(`IP '${ip}' tidak ditemukan atau bersifat privat.`);
      await reply(
        `*IP Info: ${d.query}*\nNegara: ${d.country} (${d.city})\nISP: ${d.isp}\nOrg: ${d.org}`
      );
    },
  },
  {
    name: 'shortlink',
    aliases: ['shorten', 'shorturl', 'tinyurl'],
    category: 'tools',
    permission: 'tools.use',
    description: 'Perpendek URL menggunakan TinyURL (.shortlink https://...)',
    async execute({ args, reply }) {
      const target = validatePublicHttpUrl(args[0]);
      const res = await fetch(
        `https://tinyurl.com/api-create.php?url=${encodeURIComponent(target.toString())}`
      );
      if (!res.ok) return reply('Gagal memperpendek URL.');
      const shortUrl = (await res.text()).trim();
      await reply(`*Shortlink Berhasil:*\n${shortUrl}`);
    },
  },
];
