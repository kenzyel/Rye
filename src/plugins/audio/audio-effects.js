function getAudioMessage(rawMsg) {
  const direct = rawMsg?.message;
  if (direct?.audioMessage) return rawMsg;
  const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (quoted?.audioMessage) return { key: rawMsg.key, message: quoted };
  return null;
}

const AUDIO_FILTERS = [
  { name: 'bass', desc: 'Tambahkan efek bass boost pada audio', af: 'equalizer=f=94:width_type=o:width=2:g=18' },
  { name: 'chipmunk', desc: 'Ubah suara menjadi tinggi seperti chipmunk', af: 'asetrate=44100*1.4,aresample=44100' },
  { name: 'nightcore', desc: 'Efek nightcore (tempo & pitch naik)', af: 'asetrate=44100*1.25,aresample=44100,atempo=1.05' },
  { name: 'slowed', desc: 'Perlambat audio (slowed reverb feel)', af: 'asetrate=44100*0.85,aresample=44100' },
  { name: 'deepvoice', desc: 'Ubah suara menjadi lebih berat/dalam', af: 'asetrate=44100*0.75,aresample=44100' },
  { name: 'robot', desc: 'Tambahkan efek suara robot', af: "afftfilt=real='hypot(re,im)*sin(0)':imag='hypot(re,im)*cos(0)':win_size=512:overlap=0.75" },
  { name: 'echo', desc: 'Tambahkan efek gema (echo)', af: 'aecho=0.8:0.88:60:0.4' },
  { name: 'areverse', desc: 'Putar balik audio dari belakang ke depan', af: 'areverse' },
];

export const plugins = AUDIO_FILTERS.map((ef) => ({
  name: ef.name,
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
    await whatsapp.sendMessage(msg.chatId, { audio: out, mimetype: 'audio/mpeg' }, { quoted: msg.raw });
  },
}));
