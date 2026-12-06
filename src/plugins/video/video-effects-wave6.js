function getVideoMessage(rawMsg) {
  const direct = rawMsg?.message;
  if (direct?.videoMessage) return rawMsg;
  const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (quoted?.videoMessage) return { key: rawMsg.key, message: quoted };
  return null;
}

export const plugins = [
  {
    name: 'boomerang',
    category: 'video',
    permission: 'media.use',
    cooldownMs: 6000,
    description: 'Buat efek video boomerang (maju lalu mundur, maks 5 detik)',
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getVideoMessage(msg.raw);
      if (!target) return reply('Kirim atau balas video pendek dengan `.boomerang`.');
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp4', 'mp4', buf, (inPath, outPath) => [
        '-t', '5', '-i', inPath,
        '-filter_complex', '[0:v]split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1:a=0[v]',
        '-map', '[v]', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p',
        outPath,
      ]);
      await whatsapp.sendMessage(msg.chatId, { video: out, caption: 'Boomerang selesai!' }, { quoted: msg.raw });
    },
  },
  {
    name: 'vfade',
    category: 'video',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Tambahkan efek fade-in 1.5 detik di awal video',
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getVideoMessage(msg.raw);
      if (!target) return reply('Kirim atau balas video dengan `.vfade`.');
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp4', 'mp4', buf, (inPath, outPath) => [
        '-i', inPath, '-vf', 'fade=t=in:st=0:d=1.5', '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'copy', outPath,
      ]);
      await whatsapp.sendMessage(msg.chatId, { video: out, caption: 'Efek fade-in selesai.' }, { quoted: msg.raw });
    },
  },
  {
    name: 'vgif',
    category: 'video',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Ubah video pendek menjadi animasi GIF WhatsApp',
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getVideoMessage(msg.raw);
      if (!target) return reply('Kirim atau balas video dengan `.vgif`.');
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp4', 'mp4', buf, (inPath, outPath) => [
        '-t', '8', '-i', inPath, '-an', '-vf', 'scale=480:-2', '-c:v', 'libx264', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', outPath,
      ]);
      await whatsapp.sendMessage(msg.chatId, { video: out, gifPlayback: true }, { quoted: msg.raw });
    },
  },
  {
    name: 'vinfo',
    category: 'video',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Lihat metadata dasar video yang dibalas',
    async execute({ msg, reply }) {
      const target = getVideoMessage(msg.raw);
      if (!target) return reply('Balas video dengan `.vinfo`.');
      const v = target.message.videoMessage;
      const sizeKb = v.fileLength ? (Number(v.fileLength) / 1024).toFixed(1) : '?';
      await reply(
        `*Info Video*\n` +
        `• Resolusi: ${v.width || '?'}x${v.height || '?'}\n` +
        `• Durasi: ${v.seconds || '?'} detik\n` +
        `• Ukuran: ${sizeKb} KB\n` +
        `• Mimetype: ${v.mimetype || 'video/mp4'}\n` +
        `• GIF Mode: ${v.gifPlayback ? 'Ya' : 'Tidak'}`
      );
    },
  },
  {
    name: 'vloop',
    category: 'video',
    permission: 'media.use',
    cooldownMs: 6000,
    description: 'Ulangi video 2 kali (.vloop [2-4])',
    async execute({ args, msg, reply, whatsapp, mediaService }) {
      const target = getVideoMessage(msg.raw);
      if (!target) return reply('Kirim atau balas video pendek dengan `.vloop [2-4]`.');
      const loops = Math.min(4, Math.max(2, Number.parseInt(args[0] || '2', 10) || 2));
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp4', 'mp4', buf, (inPath, outPath) => [
        '-stream_loop', String(loops - 1), '-i', inPath, '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'aac', outPath,
      ]);
      await whatsapp.sendMessage(msg.chatId, { video: out, caption: `Video diulang ${loops}x.` }, { quoted: msg.raw });
    },
  },
  {
    name: 'vresize',
    category: 'video',
    permission: 'media.use',
    cooldownMs: 6000,
    description: 'Ubah lebar resolusi video (.vresize <lebar>, misal 480)',
    async execute({ args, msg, reply, whatsapp, mediaService }) {
      const target = getVideoMessage(msg.raw);
      if (!target) return reply('Kirim atau balas video dengan `.vresize 480`.');
      const w = Math.min(1280, Math.max(160, Number.parseInt(args[0] || '480', 10) || 480));
      const evenW = w % 2 === 0 ? w : w - 1;
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp4', 'mp4', buf, (inPath, outPath) => [
        '-i', inPath, '-vf', `scale=${evenW}:-2`, '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'copy', outPath,
      ]);
      await whatsapp.sendMessage(msg.chatId, { video: out, caption: `Video di-resize ke lebar ${evenW}px.` }, { quoted: msg.raw });
    },
  },
  {
    name: 'vrotate',
    category: 'video',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Putar video 90 derajat searah jarum jam',
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getVideoMessage(msg.raw);
      if (!target) return reply('Kirim atau balas video dengan `.vrotate`.');
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp4', 'mp4', buf, (inPath, outPath) => [
        '-i', inPath, '-vf', 'transpose=1', '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'copy', outPath,
      ]);
      await whatsapp.sendMessage(msg.chatId, { video: out, caption: 'Video diputar 90°.' }, { quoted: msg.raw });
    },
  },
  {
    name: 'vspeed',
    aliases: ['slowmo'],
    category: 'video',
    permission: 'media.use',
    cooldownMs: 6000,
    description: 'Ubah kecepatan video (.vspeed <0.5|1.5|2>)',
    async execute({ args, msg, reply, whatsapp, mediaService }) {
      const target = getVideoMessage(msg.raw);
      if (!target) return reply('Kirim atau balas video dengan `.vspeed 1.5` (0.5 s/d 2.0).');
      const speed = Math.min(2, Math.max(0.5, Number.parseFloat(args[0] || '1.5') || 1.5));
      const pts = (1 / speed).toFixed(3);
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp4', 'mp4', buf, (inPath, outPath) => [
        '-i', inPath, '-vf', `setpts=${pts}*PTS`, '-af', `atempo=${speed}`, '-c:v', 'libx264', '-preset', 'veryfast', outPath,
      ]);
      await whatsapp.sendMessage(msg.chatId, { video: out, caption: `Kecepatan video diatur ke ${speed}x.` }, { quoted: msg.raw });
    },
  },
  {
    name: 'vsquare',
    category: 'video',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Potong video jadi rasio persegi 1:1 (512x512)',
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getVideoMessage(msg.raw);
      if (!target) return reply('Kirim atau balas video dengan `.vsquare`.');
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp4', 'mp4', buf, (inPath, outPath) => [
        '-i', inPath, '-vf', 'crop=min(iw\\,ih):min(iw\\,ih),scale=512:512', '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'copy', outPath,
      ]);
      await whatsapp.sendMessage(msg.chatId, { video: out, caption: 'Video rasio 1:1 selesai.' }, { quoted: msg.raw });
    },
  },
  {
    name: 'vstory',
    category: 'video',
    permission: 'media.use',
    cooldownMs: 6000,
    description: 'Ubah rasio video ke Story 9:16 (540x960)',
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getVideoMessage(msg.raw);
      if (!target) return reply('Kirim atau balas video dengan `.vstory`.');
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp4', 'mp4', buf, (inPath, outPath) => [
        '-i', inPath, '-vf', 'scale=540:960:force_original_aspect_ratio=decrease,pad=540:960:(ow-iw)/2:(oh-ih)/2:black',
        '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'copy', outPath,
      ]);
      await whatsapp.sendMessage(msg.chatId, { video: out, caption: 'Video rasio Story 9:16 selesai.' }, { quoted: msg.raw });
    },
  },
  {
    name: 'vtrim',
    category: 'video',
    permission: 'media.use',
    cooldownMs: 5000,
    description: 'Potong video (.vtrim <mulai_detik> <durasi_detik>)',
    async execute({ args, msg, reply, whatsapp, mediaService }) {
      const target = getVideoMessage(msg.raw);
      if (!target) return reply('Kirim atau balas video dengan `.vtrim 0 5`.');
      const start = Math.max(0, Number.parseFloat(args[0] || '0') || 0);
      const dur = Math.min(60, Math.max(1, Number.parseFloat(args[1] || '5') || 5));
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp4', 'mp4', buf, (inPath, outPath) => [
        '-ss', String(start), '-t', String(dur), '-i', inPath, '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'aac', outPath,
      ]);
      await whatsapp.sendMessage(msg.chatId, { video: out, caption: `Video dipotong mulai ${start}s selama ${dur}s.` }, { quoted: msg.raw });
    },
  },
  {
    name: 'vwm',
    category: 'video',
    permission: 'media.use',
    cooldownMs: 6000,
    description: 'Tambahkan teks watermark pada video (.vwm <teks>)',
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      const target = getVideoMessage(msg.raw);
      if (!target || !rawArgs) return reply('Kirim atau balas video dengan `.vwm <teks watermark>`.');
      const safe = rawArgs.replace(/[:'\\]/g, '').slice(0, 40);
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('mp4', 'mp4', buf, (inPath, outPath) => [
        '-i', inPath,
        '-vf', `drawtext=text='${safe}':fontcolor=white@0.85:fontsize=26:box=1:boxcolor=black@0.45:boxborderw=8:x=w-tw-16:y=h-th-16`,
        '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'copy',
        outPath,
      ]);
      await whatsapp.sendMessage(msg.chatId, { video: out, caption: 'Watermark video selesai.' }, { quoted: msg.raw });
    },
  },
];
