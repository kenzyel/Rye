import { listCharacters } from '../../services/ai/characters.js';

export const plugins = [
  {
    name: 'ai',
    aliases: ['chat', 'ask'],
    category: 'ai',
    permission: 'ai.chat',
    description: 'Tanya atau mengobrol dengan AI RYE',
    cooldownMs: 2000,
    async execute({ rawArgs, msg, user, reply, conversationService }) {
      if (!rawArgs) {
        await reply('Format: .ai <pertanyaan atau pesan>');
        return;
      }
      const res = await conversationService.ask({ msg, user, prompt: rawArgs });
      await reply(res.text);
    },
  },
  {
    name: 'curhat',
    category: 'ai',
    permission: 'ai.chat',
    description: 'Mengobrol dengan RYE mode teman curhat empatik',
    cooldownMs: 2000,
    async execute({ rawArgs, msg, user, reply, conversationService }) {
      if (!rawArgs) {
        await reply('Format: .curhat <cerita atau perasaanmu>');
        return;
      }
      const res = await conversationService.ask({
        msg,
        user,
        prompt: rawArgs,
        modeOverride: 'curhat',
      });
      await reply(res.text);
    },
  },
  {
    name: 'code',
    aliases: ['coding'],
    category: 'ai',
    permission: 'ai.chat',
    description: 'Bantuan pemrograman, debug error, dan review kode',
    cooldownMs: 2000,
    async execute({ rawArgs, msg, user, reply, conversationService }) {
      if (!rawArgs) {
        await reply('Format: .code <pertanyaan kode / error / log>');
        return;
      }
      const res = await conversationService.ask({
        msg,
        user,
        prompt: rawArgs,
        modeOverride: 'coding',
      });
      await reply(res.text);
    },
  },
  {
    name: 'character',
    aliases: ['char'],
    category: 'ai',
    permission: 'ai.chat',
    description: 'Lihat atau ubah karakter AI untuk chat ini',
    async execute({ args, msg, reply, conversationService }) {
      const target = args[0]?.toLowerCase();
      if (!target) {
        const current = conversationService.getCharacterName(msg.chatId);
        const list = listCharacters()
          .map((c) => `- *${c.name}*: ${c.label}`)
          .join('\n');
        await reply(`Karakter aktif: *${current}*\n\nDaftar karakter:\n${list}`);
        return;
      }
      const chosen = conversationService.setCharacter(msg.chatId, target);
      await reply(`Karakter AI diubah ke *${chosen.name}* (${chosen.label}).`);
    },
  },
  {
    name: 'resetai',
    category: 'ai',
    permission: 'ai.chat',
    description: 'Hapus riwayat percakapan AI di chat ini',
    async execute({ msg, reply, conversationService }) {
      conversationService.reset(msg.chatId);
      await reply('Riwayat percakapan AI di chat ini telah direset.');
    },
  },
];
