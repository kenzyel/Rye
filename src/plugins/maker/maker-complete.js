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

async function renderMakerPng(mediaService, { title, body, bg = '#0f172a', fg = '#f8fafc', accent = '#38bdf8' }) {
  const id = crypto.randomBytes(6).toString('hex');
  const tf = path.join(mediaService.tempDir, `mk-t-${id}.txt`);
  const bf = path.join(mediaService.tempDir, `mk-b-${id}.txt`);
  const out = path.join(mediaService.tempDir, `mk-${id}.png`);
  const esc = (p) => p.replace(/\\/g, '/').replace(/:/g, '\\:');
  try {
    fs.writeFileSync(tf, String(title).slice(0, 50), 'utf8');
    fs.writeFileSync(bf, wrap(body, 28), 'utf8');
    const vf = [
      `drawbox=x=22:y=22:w=756:h=456:color=${accent}@0.85:t=4`,
      `drawtext=textfile='${esc(tf)}':fontcolor=${accent}:fontsize=32:x=(w-text_w)/2:y=52`,
      `drawtext=textfile='${esc(bf)}':fontcolor=${fg}:fontsize=38:x=(w-text_w)/2:y=(h-text_h)/2+26:line_spacing=12`,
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

const PHOTO_MAKER_EFFECTS = [
  { name: 'jail', aliases: ['penjara', 'prison'], vf: 'hue=s=0.3,drawgrid=w=iw/6:h=ih:t=12:c=black@0.85', desc: 'Tambahkan jeruji penjara pada foto' },
  { name: 'wasted', aliases: ['gta', 'gtawasted'], vf: "hue=s=0,eq=brightness=-0.12,drawbox=x=0:y=ih/2-48:w=iw:h=96:color=black@0.65:t=fill,drawtext=text='WASTED':fontcolor=#ef4444:fontsize=64:x=(w-text_w)/2:y=(h-text_h)/2", desc: 'Efek GTA WASTED pada foto' },
  { name: 'acrop', vf: 'crop=min(iw\\,ih):min(iw\\,ih)', desc: 'Auto-crop foto ke rasio persegi tengah' },
  { name: 'halfmirror', aliases: ['symmetry'], vf: 'crop=iw/2:ih:0:0,split[l][r];[r]hflip[rf];[l][rf]hstack', desc: 'Efek cermin simetris setengah foto' },
  { name: 'darktone', aliases: ['filterdark', 'moody', 'moody1', 'nighttone'], vf: 'eq=brightness=-0.12:contrast=1.25:saturation=0.8,vignette=PI/3.5', desc: 'Tone warna gelap moody / nighttone' },
  { name: 'vintage90s', aliases: ['flashmood', 'warmflash'], vf: 'eq=contrast=1.18:saturation=1.2:gamma_r=1.12:gamma_b=0.88,noise=alls=14:allf=t', desc: 'Efek kamera film vintage 90an' },
  { name: 'pinkgreen', vf: 'colorbalance=rs=0.25:gs=0.18:bs=0.15,eq=saturation=1.35', desc: 'Efek warna duotone pink & hijau' },
  { name: 'frame', aliases: ['polaroid2', 'hangingpolaroid', 'pola', 'story'], vf: 'pad=iw+56:ih+140:28:28:white', desc: 'Bingkai polaroid rapi pada foto' },
  { name: 'hazard', aliases: ['hazzard', 'meledak'], vf: 'eq=contrast=1.4:saturation=1.6,colorbalance=rs=0.35:gs=0.1:bs=-0.2', desc: 'Efek kontras merah api / hazard pada foto' },
];

const MAKER_CANVAS_GROUPS = [
  { name: 'logo3d', aliases: ['logo-3d', 'logo-glow', 'logo-gold', 'logo-metal', 'logoglow', 'logogold', 'logometal', 'ephoto', 'typogaleri', 'typogaleri2', 'tg2', 'kolasenama', 'knama', 'vcollagename', 'vcn'], title: '3D & EPHOTO LOGO', bg: '#09090b', fg: '#f8fafc', accent: '#38bdf8' },
  { name: 'carboncanvas', aliases: ['carbonlocal', 'carbonlv', 'carbonsnap', 'cc1', 'cc2', 'cc3'], title: 'CODE CARBON SNAP', bg: '#1e1e2e', fg: '#a6e3a1', accent: '#89b4fa' },
  { name: 'quote', aliases: ['makerquote', 'picturequote', 'qphoto', 'quoteboard', 'quotecard', 'quotephoto', 'quotepic', 'quoteschat2', 'wq', 'fq2', 'katatutur', 'pov', 'belike'], title: 'QUOTE MAKER', bg: '#0f172a', fg: '#f8fafc', accent: '#f59e0b' },
  { name: 'kamusmeme', aliases: ['defmeme', 'dictmeme', 'dictreveal', 'wordreveal', 'wmp1', 'wmp1meme', 'wmp2', 'wmpmeme', 'canvaswmp1', 'canvaswmp2', 'dmtinggi', 'hotline'], title: 'KAMUS MEME', bg: '#fafafa', fg: '#18181b', accent: '#ef4444' },
  { name: 'fakebca', aliases: ['bca', 'fbca', 'fkebca', 'fakedan', 'fgopay'], title: 'SIMULASI BUKTI (HIBURAN)', bg: '#0284c7', fg: '#ffffff', accent: '#bae6fd' },
  { name: 'fakegroup', aliases: ['fakegroupv2', 'fgc', 'chmaker', 'fch', 'faketele', 'faketelegram', 'fakett', 'fakettprofile', 'fakeigs', 'fakeigstory', 'igstoryfake', 'catataninstagram', 'noteig', 'noteinstagram', 'notesanime', 'fakenote', 'fakenotif', 'fakecal', 'fakecall2', 'wacall', 'ytcomment'], title: 'SOCIAL MOCKUP', bg: '#0b141a', fg: '#e9edef', accent: '#25d366' },
  { name: 'canvasiqc3', aliases: ['iqc3maker', 'iqcs', 'iqcsticker', 'chatiphonesticker', 'fakeiphonechat'], title: 'IPHONE QUOTE CARD', bg: '#000000', fg: '#ffffff', accent: '#38bdf8' },
  { name: 'fakeboard', aliases: ['fakebook', 'fakebuku', 'belumdownload', 'fakedl', 'fakedownload', 'fdl', 'undownload', 'fakewafat', 'na'], title: 'FUN BOARD MAKER', bg: '#1c1917', fg: '#fef3c7', accent: '#f59e0b' },
  { name: 'fakecardff3', aliases: ['fakeff3', 'fakefreefirduo', 'fffake3', 'fflobby', 'profileff3', 'fakecardml2', 'fakeml2', 'mlfake2', 'profileml2'], title: 'GAME PROFILE CARD', bg: '#1e1b4b', fg: '#fde047', accent: '#a855f7' },
  { name: 'sertifikatlemot', aliases: ['sertifikat-nasa', 'sertifnasa'], title: 'SERTIFIKAT UNIK', bg: '#fef9c3', fg: '#422006', accent: '#ca8a04' },
];

const TRANSFORM_PROMPTS = [
  'toblonde', 'tofigura', 'tofigurav2', 'tofigurav3', 'tofunk', 'tojepang',
  'tokacamata', 'tokamboja', 'tolego', 'toliquor', 'tomaid', 'topeci',
  'topiramida', 'toputih', 'toreal', 'toroblox', 'toroh', 'tosdm',
  'tosdmtinggi', 'totato', 'totua', 'tounderground', 'toviking', 'tozombie',
];

export const plugins = [
  ...PHOTO_MAKER_EFFECTS.map((ef) => ({
    name: ef.name,
    aliases: ef.aliases || [],
    category: 'maker',
    permission: 'media.use',
    cooldownMs: 3000,
    description: ef.desc,
    async execute({ msg, reply, whatsapp, mediaService }) {
      const target = getImageMsg(msg.raw);
      if (!target) return reply(`Kirim atau balas gambar dengan perintah \`.${ef.name}\`.`);
      const buf = await whatsapp.downloadMedia(target);
      const out = await mediaService.withTempFiles('png', 'png', buf, (inP, outP) => [
        '-i', inP, '-vf', ef.vf, outP,
      ]);
      await whatsapp.sendMessage(msg.chatId, { image: out, caption: `Maker *${ef.name}* selesai.` }, { quoted: msg.raw });
    },
  })),
  ...MAKER_CANVAS_GROUPS.map((g) => ({
    name: g.name,
    aliases: g.aliases || [],
    category: 'maker',
    permission: 'media.use',
    cooldownMs: 3000,
    description: `Buat gambar ${g.title.toLowerCase()} (.${g.name} <teks>)`,
    async execute({ rawArgs, msg, reply, whatsapp, mediaService }) {
      if (!rawArgs) return reply(`Gunakan: \`.${g.name} <teks>\``);
      const img = await renderMakerPng(mediaService, { title: g.title, body: rawArgs, bg: g.bg, fg: g.fg, accent: g.accent });
      await whatsapp.sendMessage(msg.chatId, { image: img, caption: `Maker *${g.name}* selesai.` }, { quoted: msg.raw });
    },
  })),
  {
    name: 'tofigura',
    aliases: TRANSFORM_PROMPTS.filter((x) => x !== 'tofigura'),
    category: 'maker',
    permission: 'media.use',
    cooldownMs: 3000,
    description: 'Buat kartu/prompt transformasi gaya karakter (.tolego / .toroblox / .tozombie <teks/deskripsi>)',
    async execute({ command, rawArgs, msg, reply, whatsapp, mediaService }) {
      const text = rawArgs || `Gaya ${command.replace(/^to/, '').toUpperCase()}`;
      const img = await renderMakerPng(mediaService, {
        title: `STYLE • ${command.toUpperCase()}`,
        body: text,
        bg: '#18181b',
        fg: '#f4f4f5',
        accent: '#38bdf8',
      });
      await whatsapp.sendMessage(msg.chatId, { image: img, caption: `Style *${command}* selesai.` }, { quoted: msg.raw });
    },
  },
  {
    name: 'web2apk',
    aliases: ['appmaker', 'makeapk', 'tobuildapk'],
    category: 'maker',
    description: 'Generate template manifest PWA Web-to-App (.web2apk NamaApp|https://url)',
    async execute({ rawArgs, msg, reply, whatsapp }) {
      const [name = 'MyApp', url = 'https://example.com'] = rawArgs.split('|').map((s) => s.trim());
      if (!rawArgs) return reply('Gunakan: `.web2apk NamaApp|https://website.com`');
      const manifest = JSON.stringify({ name, short_name: name, start_url: url, display: 'standalone', background_color: '#0f172a', theme_color: '#38bdf8' }, null, 2);
      await whatsapp.sendMessage(
        msg.chatId,
        { document: Buffer.from(manifest, 'utf8'), mimetype: 'application/json', fileName: `${name.toLowerCase().replace(/\W+/g, '-')}-manifest.json` },
        { quoted: msg.raw }
      );
    },
  },
];
