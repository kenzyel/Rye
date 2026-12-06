const EXTRA_CEK = [
  { name: 'cekbaik', aliases: ['baik', 'kind'], label: 'Tingkat Kebaikan' },
  { name: 'cekjahat', aliases: ['jahat', 'evil'], label: 'Tingkat Kejahatan' },
  { name: 'cekcupu', aliases: ['cupu', 'noob'], label: 'Tingkat Cupu' },
  { name: 'cekkece', aliases: ['kece'], label: 'Tingkat Kece' },
  { name: 'cekkpopers', aliases: ['kpopers', 'kpop'], label: 'Jiwa K-Popers' },
  { name: 'ceklapar', aliases: ['lapar', 'hungry'], label: 'Tingkat Kelaparan' },
  { name: 'cekngantuk', aliases: ['ngantuk', 'sleepy'], label: 'Tingkat Ngantuk' },
  { name: 'cekpelit', aliases: ['pelit', 'kikir'], label: 'Tingkat Kepelitan' },
  { name: 'cekpro', aliases: ['pro'], label: 'Skill Pro Player' },
  { name: 'cekpsikopat', aliases: ['psikopat', 'psycho'], label: 'Sinyal Psikopat (Candaan)' },
  { name: 'ceksial', aliases: ['sial', 'apes'], label: 'Tingkat Kesialan' },
  { name: 'ceksisaumur', aliases: ['sisaumur'], label: 'Prediksi Umur Panjang' },
  { name: 'cektsundere', aliases: ['tsundere'], label: 'Tingkat Tsundere' },
  { name: 'cekyandere', aliases: ['yandere'], label: 'Tingkat Yandere' },
  { name: 'cekalay', aliases: ['alay'], label: 'Tingkat Kealayan' },
  { name: 'cekalim', aliases: ['alim'], label: 'Tingkat Kealiman' },
  { name: 'cekambis', aliases: ['ambis'], label: 'Tingkat Ambisius' },
  { name: 'cekbaper', aliases: ['baper'], label: 'Tingkat Baperan' },
  { name: 'cekbijak', aliases: ['kebijaksanaan'], label: 'Tingkat Kebijaksanaan' },
  { name: 'cekboros', aliases: ['boros'], label: 'Tingkat Keborosan' },
  { name: 'cekcerewet', aliases: ['cerewet'], label: 'Tingkat Kecerewetan' },
  { name: 'cekceria', aliases: ['ceria'], label: 'Tingkat Keceriaan' },
  { name: 'cekceroboh', aliases: ['ceroboh'], label: 'Tingkat Kecerobohan' },
  { name: 'cekcuan', aliases: ['cuan'], label: 'Hoki Cuan Hari Ini' },
  { name: 'cekcuek', aliases: ['cuek'], label: 'Tingkat Kecuekan' },
  { name: 'cekdermawan', aliases: ['dermawan'], label: 'Tingkat Kedermawanan' },
  { name: 'cekdisiplin', aliases: ['disiplin'], label: 'Tingkat Kedisiplinan' },
  { name: 'cekgalau', aliases: ['tingkatgalau'], label: 'Tingkat Kegalauan' },
  { name: 'cekgaul', aliases: ['gaul'], label: 'Tingkat Kegaulan' },
  { name: 'cekkarisma', aliases: ['karisma'], label: 'Tingkat Karisma' },
];

function getVerdict(score) {
  if (score >= 90) return '🔥 Maksimal banget!';
  if (score >= 70) return '✨ Tinggi banget, keren!';
  if (score >= 45) return '👍 Lumayan seimbang.';
  if (score >= 20) return '😅 Masih tipis-tipis.';
  return '🧊 Nyaris nol nih!';
}

export const plugins = EXTRA_CEK.map((def) => ({
  name: def.name,
  aliases: def.aliases,
  category: 'cek-cekan',
  description: `Hiburan ${def.label.toLowerCase()} (0–100%)`,
  async execute({ rawArgs, msg, reply }) {
    const target = rawArgs || msg.pushName || 'Kamu';
    const score = Math.floor(Math.random() * 101);
    const barFilled = Math.round(score / 10);
    const bar = '█'.repeat(barFilled) + '░'.repeat(10 - barFilled);
    await reply(
      `*${def.label}*\nTarget: ${target}\n[${bar}] *${score}%*\n${getVerdict(score)}`
    );
  },
}));
