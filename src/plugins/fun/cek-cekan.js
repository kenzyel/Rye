const CEK_DEFINITIONS = [
  { name: 'cekcantik', aliases: ['cantik'], label: 'Tingkat Kecantikan' },
  { name: 'cekganteng', aliases: ['ganteng'], label: 'Tingkat Ketampanan' },
  { name: 'cekbucin', aliases: ['bucin'], label: 'Tingkat Bucin' },
  { name: 'cekpintar', aliases: ['pintar', 'cekiq', 'iq'], label: 'Tingkat Kepintaran' },
  { name: 'cekhoki', aliases: ['hoki', 'lucky'], label: 'Tingkat Kehokian' },
  { name: 'ceksabar', aliases: ['sabar'], label: 'Tingkat Kesabaran' },
  { name: 'ceksetia', aliases: ['setia'], label: 'Tingkat Kesetiaan' },
  { name: 'cekgabut', aliases: ['gabut'], label: 'Tingkat Kegabutan' },
  { name: 'cekmalas', aliases: ['malas'], label: 'Tingkat Kemageran' },
  { name: 'cekwibu', aliases: ['wibu', 'otaku'], label: 'Tingkat Wibu' },
  { name: 'cekaura', aliases: ['aura'], label: 'Tingkat Aura' },
  { name: 'cekkaya', aliases: ['kaya'], label: 'Potensi Sultan' },
  { name: 'cekgamer', aliases: ['gamer'], label: 'Jiwa Gamer' },
  { name: 'cekkreatif', aliases: ['kreatif'], label: 'Tingkat Kreativitas' },
  { name: 'cekintrovert', aliases: ['introvert'], label: 'Tingkat Introvert' },
  { name: 'ceklucu', aliases: ['lucu'], label: 'Tingkat Kelucuan' },
  { name: 'cekramah', aliases: ['ramah'], label: 'Tingkat Keramahan' },
  { name: 'cekrajin', aliases: ['rajin'], label: 'Tingkat Kerajinan' },
  { name: 'cekmood', aliases: ['mood'], label: 'Mood Hari Ini' },
  { name: 'cekjomblo', aliases: ['jomblo'], label: 'Sinyal Jomblo' },
];

export const plugins = CEK_DEFINITIONS.map((def) => ({
  name: def.name,
  aliases: def.aliases,
  category: 'cek-cekan',
  description: `Hiburan ${def.label.toLowerCase()} (0–100%)`,
  async execute({ rawArgs, msg, reply }) {
    const target = rawArgs || msg.pushName || 'Kamu';
    const score = Math.floor(Math.random() * 101);
    const barFilled = Math.round(score / 10);
    const bar = '█'.repeat(barFilled) + '░'.repeat(10 - barFilled);
    await reply(`*${def.label}*\nTarget: ${target}\n[${bar}] *${score}%*`);
  },
}));
