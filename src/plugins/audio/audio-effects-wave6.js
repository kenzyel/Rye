function getAudioMessage(rawMsg) {
  const direct = rawMsg?.message;
  if (direct?.audioMessage) return rawMsg;
  const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (quoted?.audioMessage) return { key: rawMsg.key, message: quoted };
  return null;
}

const WAVE6_AUDIO_FILTERS = [
  { name: '8d', desc: 'Efek audio 8D berputar (pakai headset)', af: 'apulsator=hz=0.125' },
  { name: 'bawahair', desc: 'Efek suara di bawah air (underwater)', af: 'lowpass=f=350,aecho=0.8:0.7:40:0.3' },
  { name: 'denoiseaudio', aliases: ['cleanaudio'], desc: 'Kurangi noise latar pada audio', af: 'afftdn=nf=-25' },
  { name: 'fadeaudio', desc: 'Tambahkan fade-in 2 detik di awal audio', af: 'afade=t=in:ss=0:d=2' },
  { name: 'karaoke', desc: 'Kurangi vokal tengah (efek karaoke)', af: 'stereotools=mlev=0.05' },
  { name: 'normalize', desc: 'Normalkan volume audio agar seimbang', af: 'loudnorm' },
  { name: 'pitch', desc: 'Naikkan nada (pitch) audio sedikit', af: 'asetrate=44100*1.15,aresample=44100,atempo=0.87' },
  { name: 'reverb', desc: 'Tambahkan efek ruangan luas (reverb)', af: 'aecho=0.8:0.9:100|180:0.4|0.25' },
  { name: 'telepon', desc: 'Efek suara seperti dari telepon lama', af: 'highpass=f=300,lowpass=f=3000,acompressor' },
  { name: 'tempo', desc: 'Percepat tempo audio 1.25x tanpa ubah pitch', af: 'atempo=1.25' },
  { name: 'tremolo', desc: 'Tambahkan efek getar volume (tremolo)', af: 'tremolo=f=6:d=0.6' },
  { name: 'vibrato', desc: 'Tambahkan efek getar nada (vibrato)', af: 'vibrato=f=6:d=0.5' },
  { name: 'vol', desc: 'Naikkan volume audio sebesar +8dB', af: 'volume=8dB' },
];

export const plugins = [
  ...WAVE6_AUDIO_FILTERS.map((ef) => ({
    name: ef.name,
    aliases: ef.aliases || [],
    category: 'audio',
    permission: 'media.use',
    cooldownMs: 4000,
    description: ef.desc,
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getAudioMessage(msg.raw);
      if (!target) {
        await reply(`Balas pesan audio dengan perintah \`.${ef.name}\`.`);
        return;
      }
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp3', 'mp3', buf, (inPath, outPath) => [
        '-i',
        inPath,
        '-af',
        ef.af,
        outPath,
      ]);
      await whatsapp.sendMessage(
        msg.chatId,
        { audio: out, mimetype: 'audio/mpeg' },
        { quoted: msg.raw }
      );
    },
  })),
  {
    name: 'toaac',
    aliases: ['tom4a'],
    category: 'audio',
    permission: 'media.use',
    cooldownMs: 4000,
    description: 'Konversi audio ke format M4A / AAC',
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getAudioMessage(msg.raw);
      if (!target) {
        await reply('Balas pesan audio dengan perintah `.toaac`.');
        return;
      }
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp3', 'm4a', buf, (inPath, outPath) => [
        '-i',
        inPath,
        '-c:a',
        'aac',
        '-b:a',
        '128k',
        outPath,
      ]);
      await whatsapp.sendMessage(
        msg.chatId,
        { document: out, mimetype: 'audio/mp4', fileName: 'rye-audio.m4a' },
        { quoted: msg.raw }
      );
    },
  },
  {
    name: 'towav',
    aliases: ['toflac'],
    category: 'audio',
    permission: 'media.use',
    cooldownMs: 4000,
    description: 'Konversi audio ke format WAV uncompressed',
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getAudioMessage(msg.raw);
      if (!target) {
        await reply('Balas pesan audio dengan perintah `.towav`.');
        return;
      }
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp3', 'wav', buf, (inPath, outPath) => [
        '-i',
        inPath,
        outPath,
      ]);
      await whatsapp.sendMessage(
        msg.chatId,
        { document: out, mimetype: 'audio/wav', fileName: 'rye-audio.wav' },
        { quoted: msg.raw }
      );
    },
  },
];
