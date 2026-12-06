export const plugins = [
  {
    name: 'linkgc',
    aliases: ['linkgrup'],
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Ambil link undangan grup WhatsApp ini',
    async execute({ msg, reply, whatsapp }) {
      const code = await whatsapp?.groupInviteCode(msg.chatId);
      if (!code) return reply('Gagal mengambil link grup (pastikan bot adalah admin grup).');
      await reply(`*Link Undangan Grup:*\nhttps://chat.whatsapp.com/${code}`);
    },
  },
  {
    name: 'revoke',
    aliases: ['revokelink', 'resetlinkgc'],
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Reset / ganti link undangan grup',
    async execute({ msg, reply, whatsapp }) {
      const code = await whatsapp?.groupRevokeInvite(msg.chatId);
      if (!code) return reply('Gagal mereset link grup (pastikan bot adalah admin grup).');
      await reply(`Link grup berhasil direset!\nLink baru: https://chat.whatsapp.com/${code}`);
    },
  },
  {
    name: 'getpp',
    aliases: ['pp', 'ppgc', 'getppgc'],
    category: 'group',
    description: 'Ambil foto profil grup atau pengguna yang dibalas',
    async execute({ msg, reply, whatsapp }) {
      if (!whatsapp) return reply('WhatsApp belum terhubung.');
      const quotedSender = msg.raw?.message?.extendedTextMessage?.contextInfo?.participant;
      const targetJid = quotedSender || msg.chatId;
      try {
        const url = await whatsapp.profilePictureUrl(targetJid, 'image');
        if (!url) return reply('Foto profil tidak tersedia atau disembunyikan.');
        await whatsapp.sendMessage(msg.chatId, { image: { url }, caption: 'Foto Profil' }, { quoted: msg.raw });
      } catch {
        await reply('Foto profil tidak tersedia atau disetel privat.');
      }
    },
  },
  {
    name: 'rvo',
    aliases: ['readviewonce'],
    category: 'tools',
    permission: 'media.use',
    description: 'Buka kembali foto/video sekali lihat (View Once) yang dibalas',
    async execute({ msg, reply, whatsapp }) {
      const quoted = msg.raw?.message?.extendedTextMessage?.contextInfo?.quotedMessage;
      const vo =
        quoted?.viewOnceMessageV2?.message ||
        quoted?.viewOnceMessage?.message ||
        (quoted?.imageMessage?.viewOnce ? quoted : null) ||
        (quoted?.videoMessage?.viewOnce ? quoted : null);

      if (!vo || !whatsapp) {
        return reply('Balas pesan foto/video sekali lihat (View Once) dengan `.rvo`.');
      }

      const buf = await whatsapp.downloadMedia({ key: msg.raw.key, message: vo });
      if (vo.imageMessage) {
        await whatsapp.sendMessage(
          msg.chatId,
          { image: buf, caption: vo.imageMessage.caption || 'View Once dibuka.' },
          { quoted: msg.raw }
        );
      } else if (vo.videoMessage) {
        await whatsapp.sendMessage(
          msg.chatId,
          { video: buf, caption: vo.videoMessage.caption || 'View Once dibuka.' },
          { quoted: msg.raw }
        );
      } else {
        await reply('Tipe media View Once tidak didukung.');
      }
    },
  },
];
