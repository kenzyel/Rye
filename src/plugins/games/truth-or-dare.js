const TRUTHS = [
  'Apa hal paling memalukan yang pernah kamu alami minggu ini?',
  'Siapa orang terakhir yang kamu chat sebelum membuka bot ini?',
  'Apa kebiasaan kecil yang sering kamu sembunyikan dari temanmu?',
  'Pernahkah kamu pura-pura sibuk demi menghindari ajakan seseorang?',
  'Apa target terbesar yang ingin kamu capai tahun ini?',
];

const DARES = [
  'Kirim stiker paling random yang kamu punya ke chat ini!',
  'Ucapkan semangat ke 3 orang terakhir yang chat denganmu.',
  'Gunakan bahasa baku super formal selama 5 menit ke depan.',
  'Ceritakan satu fakta unik tentang dirimu dalam 2 kalimat.',
  'Kirim emoji favoritmu tanpa teks tambahan.',
];

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

export const plugins = [
  {
    name: 'tod',
    aliases: ['truthordare'],
    category: 'games',
    permission: 'game.play',
    description: 'Main Truth or Dare secara acak',
    async execute({ reply }) {
      const isTruth = Math.random() < 0.5;
      const prompt = isTruth ? pickRandom(TRUTHS) : pickRandom(DARES);
      await reply(`*${isTruth ? 'TRUTH' : 'DARE'}*\n${prompt}`);
    },
  },
  {
    name: 'truth',
    category: 'games',
    permission: 'game.play',
    description: 'Dapatkan pertanyaan Truth',
    async execute({ reply }) {
      await reply(`*TRUTH*\n${pickRandom(TRUTHS)}`);
    },
  },
  {
    name: 'dare',
    category: 'games',
    permission: 'game.play',
    description: 'Dapatkan tantangan Dare',
    async execute({ reply }) {
      await reply(`*DARE*\n${pickRandom(DARES)}`);
    },
  },
];
