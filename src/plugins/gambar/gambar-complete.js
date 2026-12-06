import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

function getImageMsg(rawMsg) {
  const direct = rawMsg?.message;
  if (direct?.imageMessage) return rawMsg;
  const quoted = direct?.extendedTextMessage?.contextInfo?.quotedMessage;
  if (quoted?.imageMessage) return { key: rawMsg.key, message: quoted };
  return null;
}

function wrap(text, max = 26) {
  const words = String(text || '').trim().split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > max) {
      if (cur) lines.push(cur);
      cur = w;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 7).join('\n');
}

async function renderCanvas(mediaService, { title, body, bg = '#0f172a', fg = '#f8fafc', accent = '#38bdf8' }) {
  const id = crypto.randomBytes(6).toString('hex');
  const tf = path.join(mediaService.tempDir, `gc-t-${id}.txt`);
  const bf = path.join(mediaService.tempDir, `gc-b-${id}.txt`);
  const out = path.join(mediaService.tempDir, `gc-${id}.png`);
  const esc = (p) => p.replace(/\\/g, '/').replace(/:/g, '\\:');
  try {
    fs.writeFileSync(tf, String(title).slice(0, 50), 'utf8');
    fs.writeFileSync(bf, wrap(body, 28), 'utf8');
    const vf = [
      `drawbox=x=20:y=20:w=760:h=460:color=${accent}@0.85:t=4`,
      `drawtext=textfile='${esc(tf)}':fontcolor=${accent}:fontsize=32:x=(w-text_w)/2:y=52`,
      `drawtext=textfile='${esc(bf)}':fontcolor=${fg}:fontsize=38:x=(w-text_w)/2:y=(h-text_h)/2+24:line_spacing=12`,
    ].join(',');
    await execFileAsync(
      mediaService.ffmpegPath,
      ['-y', '-f', 'lavfi', '-i', `color=c=${bg}:s=800x500:d=1`, '-vf', vf, '-frames:v', '1', out],
      { windowsHide: true }
    );
    return fs.readFileSync(out);
  } finally {
    for (const f of [tf, bf, out]) {
      try { fs.unlinkSync(f); } catch {}
    }
  }
}

const PHOTO_FILTERS = [
  { name: 'brooklyn', aliases: ['filterbrooklyn', 'tobrooklyn'], vf: 'eq=contrast=1.12:brightness=0.05:saturation=0.9,colorbalance=rs=0.06:gs=0.04:bs=-0.04', desc: 'Filter foto gaya Instagram Brooklyn' },
  { name: 'cyberpunk', aliases: ['cyberspider', 'neonglitch', 'pixelglitch'], vf: 'eq=contrast=1.3:saturation=1.6,rgbashift=rh=-10:bh=10,colorbalance=rs=0.2:bs=0.25', desc: 'Efek foto Cyberpunk neon glitch' },
  { name: 'darkness', aliases: ['drakness'], vf: 'eq=brightness=-0.22:contrast=1.25,vignette=PI/3', desc: 'Gelapkan nuansa foto (dark mood)' },
  { name: 'glow', aliases: ['lighteffects', 'neonedge'], vf: 'eq=brightness=0.1:contrast=1.2:saturation=1.4,unsharp=5:5:1.2:5:5:0', desc: 'Efek cahaya glow terang pada foto' },
  { name: 'halftone', aliases: ['scan', 'scanbw'], vf: 'hue=s=0,eq=contrast=1.8:brightness=0.05', desc: 'Efek scan dokumen hitam-putih tajam' },
  { name: 'kartun', aliases: ['cartoonstyle', 'watercolor'], vf: 'median=radius=4,eq=saturation=1.45:contrast=1.15', desc: 'Efek foto gaya kartun / cat air' },
  { name: 'pixelart', vf: 'scale=iw/14:ih/14:flags=neighbor,scale=iw*14:ih*14:flags=neighbor', desc: 'Ubah foto jadi pixel art retro' },
  { name: 'starboy', aliases: ['canvasstarboy', 'efekstarboy'], vf: 'eq=contrast=1.35:saturation=1.5,colorbalance=rs=0.3:gs=-0.1:bs=0.25,vignette=PI/3.5', desc: 'Efek warna neon merah-ungu ala Starboy' },
  { name: 'tiltshift', vf: 'eq=saturation=1.35:contrast=1.15,unsharp=5:5:1.0:5:5:0', desc: 'Efek miniatur cerah (tilt-shift feel)' },
  { name: 'tint', aliases: ['color', 'colour', 'warna', 'hapuswarna'], vf: 'hue=h=45:s=1.3', desc: 'Ubah rona warna (color tint) foto' },
  { name: 'cembung', aliases: ['pusaran', 'riak', 'kaleidoskop'], vf: 'lenscorrection=k1=-0.35:k2=0.1', desc: 'Efek lensa cembung / fisheye pada foto' },
  { name: 'sensor', vf: 'boxblur=24:4', desc: 'Efek blur tebal (sensor) pada foto' },
  { name: 'upscale', aliases: ['enhance'], vf: 'scale=iw*2:ih*2:flags=lanczos,unsharp=5:5:0.8:5:5:0', desc: 'Perbesar resolusi foto 2x + pertajam (HD)' },
  { name: 'pasfoto', vf: 'crop=min(iw\\,ih*3/4):min(ih\\,iw*4/3),scale=450:600', desc: 'Potong foto ke rasio Pas Foto 3x4 (450x600)' },
  { name: 'postfit', vf: 'scale=1080:1080:force_original_aspect_ratio=decrease,pad=1080:1080:(ow-iw)/2:(oh-ih)/2:white', desc: 'Sesuaikan foto ke rasio Feed 1:1 (1080x1080)' },
  { name: 'ratio', vf: 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:black', desc: 'Sesuaikan foto ke rasio Widescreen 16:9' },
  { name: 'splitgrid', vf: 'drawgrid=w=iw/3:h=ih/3:t=4:c=white@0.8', desc: 'Tambahkan garis grid 3x3 pada foto' },
  { name: 'wmtile', vf: "drawtext=text='RYE':fontcolor=white@0.25:fontsize=48:x=(w-text_w)/2:y=(h-text_h)/2", desc: 'Tambahkan watermark transparan di tengah foto' },
  { name: 'hapusexif', vf: 'copy', desc: 'Hapus metadata EXIF foto (re-encode bersih)' },
];

const CANVAS_CARDS = [
  { name: '1917style', aliases: ['advancedglow', 'amongustext', 'angelnick', 'blackpinkstyle', 'darkangel', 'deletingtext', 'dynamiccircular', 'dymc', 'effectclouds', 'flag3dtext', 'galaxywallpaper', 'gradient', 'makingneon', 'multicoloredneon', 'papercutstyle', 'sandsummer', 'summerbeach', 'wctext', 'writetext'], title: 'TYPOGRAPHY ART', bg: '#0f172a', fg: '#f8fafc', accent: '#38bdf8' },
  { name: 'logo', aliases: ['logoall', 'logomaker', 'brandcrowd', 'bcrowd', 'balogo', 'ba', 'freecreate', 'buatgambar', 'presetgambar', 'bgapi'], title: 'LOGO STUDIO', bg: '#1e1b4b', fg: '#ffffff', accent: '#f472b6' },
  { name: 'meme', aliases: ['meme1', 'meme2', 'meme3', '3panel', 'changemymind', 'dbm', 'dbmeme', 'memedb', 'distractedboy', 'drake', 'drakememe', 'memedrake', 'facepalm', 'jarvis', 'memejarvis', 'ohno', 'oh-no', 'ohnomeme', 'sroast', 'stickerroast'], title: 'MEME GENERATOR', bg: '#18181b', fg: '#fef08a', accent: '#f97316' },
  { name: 'animequote', aliases: ['animequote2', 'animequotes2', 'qanime2', 'quoteanime', 'quotesanime2', 'movieposterelaina', 'bratlocal', 'bratgojovid', 'bratvermeilvid', 'gojo', 'gojovid', 'gura', 'guracanvas', 'vermeil', 'vermeilvid'], title: 'ANIME QUOTE', bg: '#1e1038', fg: '#f5d0fe', accent: '#c084fc' },
  { name: 'pakustad', aliases: ['pak-ustad', 'pakustadz', 'ustad', 'ustadz', 'tanyaustad'], title: 'TANYA USTADZ (HIBURAN)', bg: '#064e3b', fg: '#ecfdf5', accent: '#34d399' },
  { name: 'nokia', aliases: ['qnokia', 'quotenokia', 'qc3', 'qc5', 'iqc-red', 'iqc-v3', 'iqc5', 'iqcv2', 'iqcv3', 'rediqc', 'igc', 'igqc', 'tiktokquote', 'ttq', 'ttqc', 'tiktokchat', 'tiktok-chat', 'ttchat', 'quotevos', 'vos', 'vos2', 'vosv2', 'quotestory', 'textcard'], title: 'QUOTE DISPLAY', bg: '#0b141a', fg: '#e9edef', accent: '#25d366' },
  { name: 'afinitas', aliases: ['afinitasml', 'afinitasml2', 'mlafinitas', 'fakeml', 'mlbbfake', 'mlcard', 'mlfake', 'juaraml', 'fakeff', 'fakeff2', 'fakeffduo', 'pff', 'profileff', 'profilff'], title: 'GAMER CARD', bg: '#09090b', fg: '#fde047', accent: '#eab308' },
  { name: 'applemusic', aliases: ['applecanvas', 'applemusic-canvas', 'albumstory', 'mcard', 'fakesp', 'spfake'], title: 'NOW PLAYING', bg: '#121212', fg: '#ffffff', accent: '#fa243c' },
  { name: 'boardingpass', aliases: ['boarding', 'fakepesawat', 'nasapass', 'fakekarcis', 'karcisfake', 'faketiket', 'faketiketfilm', 'tiketfake'], title: 'BOARDING PASS', bg: '#0c4a6e', fg: '#f0f9ff', accent: '#38bdf8' },
  { name: 'fakecallwa', aliases: ['calledit', 'fakevc', 'fakewa', 'fakeimgios', 'img2ios', 'imgios', 'toios', 'fakefbkomen', 'fbkomen', 'komenfb', 'fakengl', 'fngl', 'nglfake', 'fakestory', 'fakestory2', 'fakestory3', 'fakestory4', 'fstory', 'fstory2', 'fstory3', 'fstory4', 'igstory', 'igstory2', 'igstory3', 'igstory4', 'igstoryimage', 'igstoryimg', 'igstorypost', 'profileig'], title: 'SOCIAL PREVIEW', bg: '#111827', fg: '#f9fafb', accent: '#ec4899' },
  { name: 'atmfake', aliases: ['fakeatm', 'fakecardatm', 'kartuatm', 'danafake', 'fakebankjago', 'fake-ovo', 'djfake', 'fakedj'], title: 'SIMULASI KARTU (HIBURAN)', bg: '#1e293b', fg: '#fde68a', accent: '#f59e0b' },
  { name: 'ektp', aliases: ['ktp', 'idcardfake', 'faketanda', 'faketandapengenal', 'fakekartupelajar', 'fakestudentid', 'kartupelajarfake', 'fakekps', 'fakepassport', 'pasporfake', 'fakedev', 'fakedev2', 'fakedev3', 'fakedev4', 'fakedev7'], title: 'KARTU IDENTITAS HIBURAN', bg: '#0284c7', fg: '#ffffff', accent: '#bae6fd' },
  { name: 'fakesertifikat', aliases: ['sertifikatfake', 'fakediploma', 'ijazahfake', 'badminton', 'badmintoncert', 'juarabadminton', 'sertifikatbadminton', 'basket', 'fakemarriage', 'fakenikah', 'nikahfake', 'pacarcert', 'pacarsertifikat', 'sertifikattolol', 'sertitolol', 'p302', 'bq'], title: 'SERTIFIKAT PENGHARGAAN', bg: '#fef9c3', fg: '#422006', accent: '#ca8a04' },
  { name: 'ucapan', aliases: ['undangan', 'reminder', 'tanggalan', 'fakeijin', 'fakeizin', 'ijinfake', 'suratijin', 'fakesuratpanggil', 'suratpanggilan'], title: 'KARTU UCAPAN & SURAT', bg: '#ecfdf5', fg: '#064e3b', accent: '#10b981' },
];

export const plugins = [
  ...PHOTO_FILTERS.map((ef) => ({
    name: ef.name,
    aliases: ef.aliases || [],
    category: 'gambar',
    permission: 'media.use',
    cooldownMs: 3000,
    description: ef.desc,
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getImageMsg(msg.raw);
      if (!target) return reply(`Kirim atau balas gambar dengan perintah \`.${ef.name}\`.`);
      const buf = await whatsapp.downloadMedia(target);
      const argsBuilder = ef.vf === 'copy'
        ? (inP, outP) => ['-i', inP, '-map_metadata', '-1', outP]
        : (inP, outP) => ['-i', inP, '-vf', ef.vf, outP];
      const out = await mediaService.withTempFiles('png', 'png', buf, argsBuilder);
      await whatsapp.sendMessage(msg.chatId, { image: out, caption: `Efek *${ef.name}* selesai.` }, { quoted: msg.raw });
    },
  })),
  ...CANVAS_CARDS.map((c) => ({
    name: c.name,
    aliases: c.aliases || [],
    category: 'gambar',
    permission: 'media.use',
    cooldownMs: 3000,
    description: `Buat gambar canvas ${c.title.toLowerCase()} (.${c.name} <teks>)`,
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      if (!rawArgs) return reply(`Gunakan: \`.${c.name} <teks>\``);
      const img = await renderCanvas(mediaService, { title: c.title, body: rawArgs, bg: c.bg, fg: c.fg, accent: c.accent });
      await whatsapp.sendMessage(msg.chatId, { image: img, caption: `Canvas *${c.name}* selesai.` }, { quoted: msg.raw });
    },
  })),
  {
    name: 'caption',
    category: 'gambar',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Tambahkan teks caption di bawah foto (.caption <teks>)',
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      const target = getImageMsg(msg.raw);
      if (!target || !rawArgs) return reply('Kirim/balas gambar dengan `.caption <teks>`.');
      const safe = rawArgs.replace(/[:'\\]/g, '').slice(0, 50);
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('png', 'png', buf, (inP, outP) => [
        '-i', inP, '-vf', `pad=iw:ih+70:0:0:white,drawtext=text='${safe}':fontcolor=black:fontsize=28:x=(w-text_w)/2:y=h-52`, outP,
      ]);
      await whatsapp.sendMessage(msg.chatId, { image: out }, { quoted: msg.raw });
    },
  },
  {
    name: 'exif',
    aliases: ['imginfo'],
    category: 'gambar',
    description: 'Lihat info resolusi, ukuran & mimetype foto yang dibalas',
    async execute({ msg, reply }) {
      const target = getImageMsg(msg.raw);
      if (!target) return reply('Balas sebuah gambar dengan `.exif`.');
      const im = target.message.imageMessage;
      await reply(
        `🖼️ *Info Gambar*\n` +
        `• Resolusi: ${im.width || '?'}x${im.height || '?'}\n` +
        `• Ukuran: ${im.fileLength ? (Number(im.fileLength) / 1024).toFixed(1) : '?'} KB\n` +
        `• Mimetype: ${im.mimetype || 'image/jpeg'}`
      );
    },
  },
  {
    name: 'ascii',
    category: 'gambar',
    description: 'Ubah teks pendek menjadi blok ASCII art (.ascii <teks>)',
    async execute({ rawArgs, reply }) {
      const t = (rawArgs || 'RYE').toUpperCase().slice(0, 14);
      const border = '═'.repeat(t.length + 4);
      await reply(`\`\`\`\n╔${border}╗\n║  ${t}  ║\n╚${border}╝\n\`\`\``);
    },
  },
  {
    name: 'palette',
    aliases: ['paletgen'],
    category: 'gambar',
    description: 'Generate 5 kode warna hex palet estetik acak',
    async execute({ reply }) {
      const cols = Array.from({ length: 5 }, () => `#${crypto.randomBytes(3).toString('hex').toUpperCase()}`);
      await reply(`🎨 *Color Palette Generator*\n${cols.map((c, i) => `${i + 1}. \`${c}\``).join('\n')}`);
    },
  },
  {
    name: 'randomimage',
    aliases: ['imagerandom', 'uhdpaper', 'animeneko', 'waifu2', 'baimage', 'bluearchiveimg', 'cecanhijab', 'cecanjapan', 'cecanmalaysia', 'cecanthailand', 'ceceindo', 'cewechina', 'cewehijab', 'ceweindo', 'cewejepang', 'cewekorea', 'cewemalaysia', 'cewethai', 'cewevietnam', 'jennie', 'jmk48', 'justina', 'malaysia', 'imagepapayang', 'papayang2', 'susutaro', 'taro'],
    category: 'gambar',
    cooldownMs: 3000,
    description: 'Ambil gambar estetik/anime acak berkualitas HD',
    async execute({ command, msg, reply, whatsapp }) {
      const isAnime = ['animeneko', 'waifu2', 'baimage', 'bluearchiveimg'].includes(command);
      try {
        if (isAnime) {
          const r = await fetch('https://api.waifu.pics/sfw/waifu');
          const d = await r.json();
          if (d?.url) return whatsapp.sendMessage(msg.chatId, { image: { url: d.url }, caption: `✨ *${command}*` }, { quoted: msg.raw });
        }
        const url = `https://picsum.photos/seed/${Date.now()}/1080/1080`;
        return whatsapp.sendMessage(msg.chatId, { image: { url }, caption: `🖼️ *${command}* (HD)` }, { quoted: msg.raw });
      } catch {
        await reply('Gagal mengambil gambar acak saat ini.');
      }
    },
  },
  {
    name: 'mediamenu',
    aliases: ['listmenumedia', 'menumedia'],
    category: 'gambar',
    description: 'Tampilkan daftar lengkap perintah kategori Gambar',
    async execute({ reply, commandHandler, prefix }) {
      const cmds = commandHandler.listCommands().filter((c) => c.category === 'gambar');
      const names = [...new Set(cmds.flatMap((c) => [c.name, ...(c.aliases || [])]))].sort();
      await reply(`┌─── • *Gambar Menu (${names.length})*\n│\n${names.map((n) => `│ ◦ _${prefix}${n}_`).join('\n')}\n└─────────────── •`);
    },
  },
];
