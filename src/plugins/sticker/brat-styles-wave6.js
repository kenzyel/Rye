import { renderTextSticker } from './text-stickers.js';

const BRAT_VARIANTS = [
  { name: 'bratblue', bgColor: '#1d4ed8', fontColor: 'white', desc: 'Stiker brat latar biru elektrik' },
  { name: 'bratwhite', bgColor: '#f8fafc', fontColor: '#0f172a', desc: 'Stiker brat latar putih bersih' },
  { name: 'bratred', bgColor: '#dc2626', fontColor: 'white', desc: 'Stiker brat latar merah tegas' },
  { name: 'bratyellow', bgColor: '#facc15', fontColor: '#111827', desc: 'Stiker brat latar kuning cerah' },
  { name: 'bratpurple', bgColor: '#7e22ce', fontColor: 'white', desc: 'Stiker brat latar ungu elegan' },
  { name: 'bratcyan', bgColor: '#06b6d4', fontColor: '#083344', desc: 'Stiker brat latar cyan segar' },
  { name: 'bratgold', bgColor: '#1c1917', fontColor: '#fbbf24', desc: 'Stiker brat teks emas mewah' },
  { name: 'bratsunset', bgColor: '#f97316', fontColor: '#fff7ed', desc: 'Stiker brat nuansa oranye sunset' },
  { name: 'bratneon', bgColor: '#09090b', fontColor: '#39ff14', desc: 'Stiker brat teks hijau neon' },
  { name: 'bratmint', bgColor: '#a7f3d0', fontColor: '#064e3b', desc: 'Stiker brat nuansa hijau mint' },
  { name: 'bratpastel', bgColor: '#fbcfe8', fontColor: '#831843', desc: 'Stiker brat nuansa pastel lembut' },
  { name: 'bratdark', bgColor: '#111827', fontColor: '#e5e7eb', desc: 'Stiker brat dark mode minimalis' },
  { name: 'teksstiker', aliases: ['stikerteks', 'tekss'], bgColor: '#ffffff', fontColor: '#111111', fontSize: 48, desc: 'Ubah teks biasa menjadi stiker WhatsApp' },
  { name: 'quotesticker', aliases: ['qsticker'], bgColor: '#1e1b4b', fontColor: '#f8fafc', fontSize: 40, desc: 'Ubah kutipan teks menjadi stiker gelap' },
  { name: 'attp', aliases: ['attp2'], bgColor: '#0f172a', fontColor: '#38bdf8', fontSize: 52, desc: 'Buat stiker teks bergaya ATTP' },
];

export const plugins = BRAT_VARIANTS.map((v) => ({
  name: v.name,
  aliases: v.aliases || [],
  category: 'sticker',
  permission: 'media.use',
  cooldownMs: 3000,
  description: `${v.desc} (.${v.name} <teks>)`,
  async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
    if (!rawArgs) {
      await reply(`Gunakan: \`.${v.name} <teks>\``);
      return;
    }
    const sticker = await renderTextSticker(mediaService, {
      text: rawArgs,
      bgColor: v.bgColor,
      fontColor: v.fontColor,
      fontSize: v.fontSize || 54,
      packName: `RYE ${v.name}`,
      author: msg.pushName || 'RYE Bot',
    });
    await whatsapp.sendMessage(msg.chatId, { sticker }, { quoted: msg.raw });
  },
}));
