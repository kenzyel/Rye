export const plugins = [
  {
    name: 'poll',
    aliases: ['polling', 'vote'],
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Buat polling native WhatsApp (.poll Pertanyaan | Opsi 1 | Opsi 2)',
    async execute({ rawArgs, msg, reply, whatsapp }) {
      const parts = String(rawArgs || '').split('|').map((s) => s.trim()).filter(Boolean);
      if (parts.length < 3) {
        return reply('Format: .poll Pertanyaan | Opsi 1 | Opsi 2 | Opsi 3');
      }
      const [name, ...values] = parts;
      if (whatsapp) {
        await whatsapp.sendMessage(msg.chatId, {
          poll: { name, values: values.slice(0, 12), selectableCount: 1 },
        });
      } else {
        await reply(`Poll dibuat: ${name} (${values.length} opsi).`);
      }
    },
  },
  {
    name: 'jodohgrup',
    aliases: ['couple'],
    category: 'group',
    scope: 'group',
    description: 'Pasangkan 2 anggota grup secara acak untuk hiburan',
    async execute({ msg, reply, whatsapp }) {
      const meta = await whatsapp?.getGroupMetadata(msg.chatId);
      const list = meta?.participants?.map((p) => p.id) || [];
      if (list.length < 2) return reply('Butuh minimal 2 anggota grup.');
      const shuffled = [...list].sort(() => Math.random() - 0.5);
      const [a, b] = shuffled;
      const pct = 50 + Math.floor(Math.random() * 51);
      await whatsapp.sendMessage(
        msg.chatId,
        {
          text: `💘 *Pasangan Acak Grup*\n@${a.split('@')[0]} ❤️ @${b.split('@')[0]}\nKecocokan: *${pct}%*`,
          mentions: [a, b],
        },
        { quoted: msg.raw }
      );
    },
  },
  {
    name: 'siapa',
    aliases: ['siapayang', 'randomtag'],
    category: 'group',
    scope: 'group',
    description: 'Pilih 1 anggota grup secara acak (.siapa paling rajin?)',
    async execute({ rawArgs, msg, reply, whatsapp }) {
      const meta = await whatsapp?.getGroupMetadata(msg.chatId);
      const list = meta?.participants?.map((p) => p.id) || [];
      if (list.length === 0) return reply('Metadata anggota grup tidak tersedia.');
      const chosen = list[Math.floor(Math.random() * list.length)];
      const q = rawArgs ? `Pertanyaan: _Siapa ${rawArgs}_\n` : '';
      await whatsapp.sendMessage(
        msg.chatId,
        { text: `${q}👉 Jawabannya adalah @${chosen.split('@')[0]}!`, mentions: [chosen] },
        { quoted: msg.raw }
      );
    },
  },
  {
    name: 'giveaway',
    aliases: ['undi', 'acakmember'],
    category: 'group',
    permission: 'group.manage',
    scope: 'group',
    description: 'Undi 1 pemenang acak dari anggota grup (.giveaway [hadiah])',
    async execute({ rawArgs, msg, reply, whatsapp }) {
      const meta = await whatsapp?.getGroupMetadata(msg.chatId);
      const list = meta?.participants?.map((p) => p.id) || [];
      if (list.length === 0) return reply('Metadata anggota grup tidak tersedia.');
      const winner = list[Math.floor(Math.random() * list.length)];
      await whatsapp.sendMessage(
        msg.chatId,
        {
          text: `🎉 *PEMENANG UNDIAN*\nSelamat kepada @${winner.split('@')[0]}!${rawArgs ? `\nHadiah: *${rawArgs}*` : ''}`,
          mentions: [winner],
        },
        { quoted: msg.raw }
      );
    },
  },
];
