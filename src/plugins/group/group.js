function createTogglePlugin({ name, key, description }) {
  return {
    name,
    category: 'group',
    permission: 'group.moderate',
    scope: 'group',
    description,
    async execute({ args, msg, reply, groupService }) {
      const flag = args[0]?.toLowerCase();
      if (!flag) {
        const current = groupService.isEnabled(msg.chatId, key) ? 'aktif' : 'nonaktif';
        await reply(`Pengaturan *${name}* di grup ini: *${current}*.\nGunakan: .${name} on / off`);
        return;
      }
      if (flag !== 'on' && flag !== 'off') {
        await reply(`Gunakan \`.${name} on\` atau \`.${name} off\`.`);
        return;
      }
      groupService.setSetting(msg.chatId, key, flag === 'on' ? 'true' : 'false');
      await reply(`Fitur *${name}* di grup ini diubah menjadi *${flag === 'on' ? 'aktif' : 'nonaktif'}*.`);
    },
  };
}

export const plugins = [
  createTogglePlugin({
    name: 'welcome',
    key: 'welcome',
    description: 'Aktifkan/nonaktifkan pesan selamat datang dan keluar grup',
  }),
  createTogglePlugin({
    name: 'antilink',
    key: 'antilink',
    description: 'Aktifkan/nonaktifkan moderasi anti-link di grup',
  }),
  createTogglePlugin({
    name: 'antispam',
    key: 'antispam',
    description: 'Aktifkan/nonaktifkan moderasi anti-spam/flood di grup',
  }),
  createTogglePlugin({
    name: 'antitoxic',
    key: 'antitoxic',
    description: 'Aktifkan/nonaktifkan filter kata kasar di grup',
  }),
  {
    name: 'infogc',
    aliases: ['groupinfo'],
    category: 'group',
    scope: 'group',
    description: 'Tampilkan informasi grup dan jumlah anggota',
    async execute({ msg, reply, whatsapp, groupService }) {
      const meta = await whatsapp?.getGroupMetadata(msg.chatId);
      const settings = groupService.getEffectiveSettings(msg.chatId);
      if (!meta) {
        await reply(`ID Grup: ${msg.chatId}\nWelcome: ${settings.welcome} | Anti-link: ${settings.antilink}`);
        return;
      }
      const admins = meta.participants.filter((p) => p.admin).length;
      const lines = [
        `*${meta.subject}*`,
        `Anggota: ${meta.participants.length} (Admin: ${admins})`,
        `Welcome: ${settings.welcome} | Anti-link: ${settings.antilink}`,
        `Anti-spam: ${settings.antispam} | Anti-toxic: ${settings.antitoxic}`,
        meta.desc ? `\nDeskripsi:\n${meta.desc}` : '',
      ].filter(Boolean);
      await reply(lines.join('\n'));
    },
  },
  {
    name: 'tagall',
    aliases: ['mentionall'],
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Mention seluruh anggota grup',
    async execute({ rawArgs, msg, reply, whatsapp }) {
      const meta = await whatsapp?.getGroupMetadata(msg.chatId);
      if (!meta) {
        await reply('Metadata grup tidak tersedia saat ini.');
        return;
      }
      const mentions = meta.participants.map((p) => p.id);
      const header = rawArgs ? `*Pengumuman:* ${rawArgs}\n\n` : '*Tag All Anggota:*\n\n';
      const body = mentions.map((jid) => `@${jid.split('@')[0]}`).join(' ');
      await whatsapp.sendMessage(msg.chatId, { text: `${header}${body}`, mentions }, { quoted: msg.raw });
    },
  },
  {
    name: 'hidetag',
    aliases: ['announce'],
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Kirim pengumuman dengan mention tersembunyi ke semua anggota',
    async execute({ rawArgs, msg, reply, whatsapp }) {
      const meta = await whatsapp?.getGroupMetadata(msg.chatId);
      if (!meta) {
        await reply('Metadata grup tidak tersedia saat ini.');
        return;
      }
      const mentions = meta.participants.map((p) => p.id);
      const text = rawArgs || 'Pengumuman grup!';
      await whatsapp.sendMessage(msg.chatId, { text, mentions });
    },
  },
  {
    name: 'open',
    aliases: ['opengc'],
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Buka grup agar semua anggota bisa mengirim pesan',
    async execute({ msg, reply, whatsapp }) {
      await whatsapp?.groupSettingUpdate(msg.chatId, 'not_announcement');
      await reply('Grup dibuka. Semua anggota sekarang dapat mengirim pesan.');
    },
  },
  {
    name: 'close',
    aliases: ['closegc'],
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Tutup grup (hanya admin yang bisa mengirim pesan)',
    async execute({ msg, reply, whatsapp }) {
      await whatsapp?.groupSettingUpdate(msg.chatId, 'announcement');
      await reply('Grup ditutup. Hanya admin yang dapat mengirim pesan.');
    },
  },
  {
    name: 'setnamegc',
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Ubah nama grup',
    async execute({ rawArgs, msg, reply, whatsapp }) {
      if (!rawArgs) {
        await reply('Format: .setnamegc <nama baru>');
        return;
      }
      await whatsapp?.groupUpdateSubject(msg.chatId, rawArgs);
      await reply(`Nama grup diubah menjadi *${rawArgs}*.`);
    },
  },
  {
    name: 'setdesc',
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Ubah deskripsi grup',
    async execute({ rawArgs, msg, reply, whatsapp }) {
      if (!rawArgs) {
        await reply('Format: .setdesc <deskripsi baru>');
        return;
      }
      await whatsapp?.groupUpdateDescription(msg.chatId, rawArgs);
      await reply('Deskripsi grup berhasil diperbarui.');
    },
  },
  {
    name: 'setrules',
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Atur aturan grup di database RYE',
    async execute({ rawArgs, msg, reply, groupService }) {
      if (!rawArgs) {
        await reply('Format: .setrules <teks aturan grup>');
        return;
      }
      groupService.repo.setRules(msg.chatId, rawArgs);
      await reply('Aturan grup berhasil disimpan.');
    },
  },
  {
    name: 'rules',
    category: 'group',
    scope: 'group',
    description: 'Tampilkan aturan grup',
    async execute({ msg, reply, groupService }) {
      const group = groupService.repo.ensureGroup(msg.chatId);
      if (!group.rules) {
        await reply('Aturan grup belum diatur. Gunakan `.setrules <aturan>`.');
        return;
      }
      await reply(`*Aturan Grup*\n\n${group.rules}`);
    },
  },
  {
    name: 'setwelcome',
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Ubah template pesan welcome ({user}, {group})',
    async execute({ rawArgs, msg, reply, groupService }) {
      if (!rawArgs) {
        await reply('Format: .setwelcome <teks>\nPlaceholder: {user}, {group}');
        return;
      }
      groupService.setSetting(msg.chatId, 'welcome_text', rawArgs);
      await reply('Template welcome grup diperbarui.');
    },
  },
  {
    name: 'setgoodbye',
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Ubah template pesan goodbye ({user}, {group})',
    async execute({ rawArgs, msg, reply, groupService }) {
      if (!rawArgs) {
        await reply('Format: .setgoodbye <teks>\nPlaceholder: {user}, {group}');
        return;
      }
      groupService.setSetting(msg.chatId, 'goodbye_text', rawArgs);
      await reply('Template goodbye grup diperbarui.');
    },
  },
  {
    name: 'gcsettings',
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Lihat semua pengaturan aktif grup',
    async execute({ msg, reply, groupService }) {
      const s = groupService.getEffectiveSettings(msg.chatId);
      const lines = [
        '*Pengaturan Grup*',
        `- welcome: ${s.welcome}`,
        `- antilink: ${s.antilink}`,
        `- antispam: ${s.antispam}`,
        `- antitoxic: ${s.antitoxic}`,
        `- ai_enabled: ${s.ai_enabled}`,
        `- games_enabled: ${s.games_enabled}`,
        `- max_warnings: ${s.max_warnings}`,
      ];
      await reply(lines.join('\n'));
    },
  },
];
