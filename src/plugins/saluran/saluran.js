export const plugins = [
  {
    name: 'setch',
    aliases: ['setsaluran', 'setidsaluran'],
    category: 'saluran',
    role: 'owner',
    description: 'Simpan ID Saluran (WhatsApp Channel) default bot',
    async execute({ args, reply, settingsRepo }) {
      const chId = args[0]?.trim();
      if (!chId || !chId.includes('@newsletter')) {
        await reply('Format: .setch <id_saluran@newsletter>');
        return;
      }
      settingsRepo.set('default_channel_id', chId);
      await reply(`ID Saluran default disimpan: \`${chId}\``);
    },
  },
  {
    name: 'infoch',
    aliases: ['saluranku', 'cekidch'],
    category: 'saluran',
    description: 'Lihat ID Saluran WhatsApp default yang terpasang',
    async execute({ reply, settingsRepo }) {
      const chId = settingsRepo.get('default_channel_id');
      if (!chId) {
        await reply('ID Saluran belum diatur. Owner dapat mengatur dengan `.setch <id@newsletter>`.');
        return;
      }
      await reply(`*Saluran Default Bot*\nID: \`${chId}\``);
    },
  },
  {
    name: 'postch',
    aliases: ['upch', 'sharetoch'],
    category: 'saluran',
    role: 'owner',
    description: 'Kirim postingan teks ke Saluran WhatsApp default',
    async execute({ rawArgs, reply, settingsRepo, whatsapp }) {
      const chId = settingsRepo.get('default_channel_id');
      if (!chId) {
        await reply('Atur ID saluran dulu lewat `.setch <id@newsletter>`.');
        return;
      }
      if (!rawArgs) {
        await reply('Format: .postch <teks postingan>');
        return;
      }
      if (whatsapp) {
        await whatsapp.sendMessage(chId, { text: rawArgs });
      }
      await reply(`Postingan dikirim ke saluran \`${chId}\`.`);
    },
  },
];
