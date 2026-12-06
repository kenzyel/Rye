import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { bootstrap } from '../src/index.js';
import { getZodiak, getWeton } from '../src/plugins/primbon/primbon.js';
import { csvToJson, jsonToCsv } from '../src/plugins/dokumen/dokumen.js';
import { renderTextSticker } from '../src/plugins/sticker/text-stickers.js';
import { renderCardPng } from '../src/plugins/maker/cards.js';
import { MediaService } from '../src/services/media/media-service.js';

test('Primbon helpers compute zodiac and weton accurately', () => {
  assert.equal(getZodiak(17, 8).name, 'Leo');
  assert.equal(getZodiak(25, 12).name, 'Capricorn');
  assert.match(getWeton('2002-08-17'), /^(Minggu|Senin|Selasa|Rabu|Kamis|Jumat|Sabtu) (Legi|Pahing|Pon|Wage|Kliwon)$/);
});

test('Dokumen helpers convert between CSV and JSON cleanly', () => {
  const arr = csvToJson('nama,role\nRYE,bot\nBudi,member');
  assert.deepEqual(arr, [
    { nama: 'RYE', role: 'bot' },
    { nama: 'Budi', role: 'member' },
  ]);
  assert.equal(jsonToCsv(JSON.stringify(arr)), 'nama,role\nRYE,bot\nBudi,member');
});

test('Extended feature categories execute end-to-end via bootstrap', async () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rye-ext-'));
  const replies = [];
  let bot;

  const prevDb = process.env.DB_PATH;
  const prevLog = process.env.LOG_DIR;
  const prevTyping = process.env.TYPING_ENABLED;
  const prevOwners = process.env.OWNER_NUMBERS;

  process.env.DB_PATH = path.join(tempDir, 'rye-ext.sqlite');
  process.env.LOG_DIR = path.join(tempDir, 'logs');
  process.env.TYPING_ENABLED = 'false';
  process.env.OWNER_NUMBERS = '628111000111';

  try {
    bot = await bootstrap({
      connectWhatsApp: false,
      replyFn: async (_msg, text) => replies.push(text),
    });

    const commandHandler = bot.getModule('commandHandler');
    const messageHandler = bot.getModule('messageHandler');
    const allCmds = commandHandler.listCommands();
    assert.ok(allCmds.length >= 130, `Minimal 130 perintah termuat, aktual: ${allCmds.length}`);

    const ownerJid = '628111000111@s.whatsapp.net';
    const groupJid = '120363555@g.us';

    const send = (text, { chatId = ownerJid, isGroup = false } = {}) =>
      messageHandler.handle({
        messageId: `m-${replies.length}`,
        chatId,
        senderJid: ownerJid,
        isGroup,
        fromMe: false,
        pushName: 'OwnerRYE',
        text,
        timestamp: Math.floor(Date.now() / 1000),
        raw: { key: { id: 'k', remoteJid: chatId } },
      });

    // Profile & Economy & Clan
    await send('.daftar Sandi.22');
    assert.match(replies.at(-1), /Pendaftaran berhasil/);

    await send('.daily');
    assert.match(replies.at(-1), /Klaim harian berhasil/);

    await send('.deposit 50');
    assert.match(replies.at(-1), /Setor \*50\* koin/);

    await send('.clancreate Nusantara');
    assert.match(replies.at(-1), /Clan \*Nusantara\* berhasil dibuat/);

    // Islami, Primbon, Fun, Cek-cekan
    await send('.zakat 100000000');
    assert.match(replies.at(-1), /2\.500\.000/);

    await send('.zodiak 17-08');
    assert.match(replies.at(-1), /Leo/);

    await send('.cekcantik RYE');
    assert.match(replies.at(-1), /Tingkat Kecantikan/);

    // Group attendance & notes
    await send('.mulaiabsen Rapat Mingguan', { chatId: groupJid, isGroup: true });
    await send('.hadir', { chatId: groupJid, isGroup: true });
    assert.match(replies.at(-1), /Total hadir: 1/);

    await send('.addnote jadwal | Setiap Senin 20:00', { chatId: groupJid, isGroup: true });
    await send('.getnote jadwal', { chatId: groupJid, isGroup: true });
    assert.match(replies.at(-1), /Setiap Senin 20:00/);

    // Toko & Panel & Saluran
    await send('.addproduk vps1 | VPS Basic | 50000 | 5 | RAM 2GB');
    await send('.beli vps1 2');
    assert.match(replies.at(-1), /Order #1 Dibuat/);

    await send('.orderpanel panel2gb');
    assert.match(replies.at(-1), /Order Panel #2/);

    await send('.setch 120363000000@newsletter');
    await send('.infoch');
    assert.match(replies.at(-1), /120363000000@newsletter/);

    // Banner menu, extended tools & interactive games
    assert.equal(
      fs.existsSync(path.join(bot.config.rootDir, 'storage', 'assets', 'rye-banner.jpg')),
      true
    );
    await send('.menu');
    assert.match(replies.at(-1), /DAFTAR KATEGORI/);

    await send('.menu ai');
    assert.match(replies.at(-1), /Ai Menu/);

    await send('.roman 2026');
    assert.match(replies.at(-1), /MMXXVI/);

    await send('.terbilang 1250');
    assert.match(replies.at(-1), /seribu dua ratus lima puluh/);

    await send('.todo add Uji bot RYE');
    await send('.todo list');
    assert.match(replies.at(-1), /Uji bot RYE/);

    await send('.ttt start');
    assert.match(replies.at(-1), /Tic-Tac-Toe Dimulai/);
    await send('.ttt end');

    // Wave 3: Calculators, Dev tools, Word games & Brat sticker
    await send('.diskon 200000 25');
    assert.match(replies.at(-1), /150\.000/);

    await send('.fpbkpk 12 18');
    assert.match(replies.at(-1), /FPB: \*6\*/);

    await send('.chmod 755');
    assert.match(replies.at(-1), /rwxr-xr-x/);

    await send('.wordle start');
    assert.match(replies.at(-1), /Wordle Dimulai/);
    await send('.wordle end');

    await send('.hangman start');
    assert.match(replies.at(-1), /Hangman Dimulai/);
    await send('.hangman end');

    const media = new MediaService({ tempDir });
    const bratWebp = await renderTextSticker(media, { text: 'halo rye bot' });
    assert.equal(bratWebp.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(bratWebp.subarray(8, 12).toString('ascii'), 'WEBP');

    // Wave 4: Maker PNG card, Productivity, Group poll
    const cardPng = await renderCardPng(media, { title: 'Test', body: 'Halo dari RYE' });
    assert.equal(cardPng.subarray(1, 4).toString('ascii'), 'PNG');

    await send('.note add belanja | kopi dan roti');
    await send('.note get belanja');
    assert.match(replies.at(-1), /kopi dan roti/);

    await send('.catatuang +100000 gaji');
    await send('.catatuang -25000 makan');
    await send('.catatuang rekap');
    assert.match(replies.at(-1), /75\.000/);

    await send('.poll Makan apa? | Bakso | Mie Ayam', { chatId: groupJid, isGroup: true });
    assert.match(replies.at(-1), /Poll dibuat/);

    // Wave 5: Text styles, calendar, wame, math quiz
    await send('.fancy Halo RYE');
    assert.match(replies.at(-1), /Bold:/);

    await send('.wame 628123456789 Halo');
    assert.match(replies.at(-1), /https:\/\/wa\.me\/628123456789\?text=Halo/);

    await send('.kalender 12 2026');
    assert.match(replies.at(-1), /Desember 2026/);

    await send('.math start');
    assert.match(replies.at(-1), /Kuis Matematika/);
    await send('.math end');
  } finally {
    if (bot) await bot.stop();
    if (prevDb !== undefined) process.env.DB_PATH = prevDb;
    else delete process.env.DB_PATH;
    if (prevLog !== undefined) process.env.LOG_DIR = prevLog;
    else delete process.env.LOG_DIR;
    if (prevTyping !== undefined) process.env.TYPING_ENABLED = prevTyping;
    else delete process.env.TYPING_ENABLED;
    if (prevOwners !== undefined) process.env.OWNER_NUMBERS = prevOwners;
    else delete process.env.OWNER_NUMBERS;
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});
