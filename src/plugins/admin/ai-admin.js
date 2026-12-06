export const plugins = [
  {
    name: 'aistatus',
    category: 'owner',
    permission: 'ai.config',
    description: 'Lihat status provider AI tanpa menampilkan API key',
    async execute({ reply, aiService }) {
      const statuses = aiService.getPublicProviderStatus();
      const lines = ['*Status Provider AI*', ''];
      for (const s of statuses) {
        const badge = s.isPrimary ? '[UTAMA]' : s.configured ? '[SIAP]' : '[BELUM ADA KEY]';
        const limitText = s.dailyLimit > 0 ? `${s.usedToday}/${s.dailyLimit}` : `${s.usedToday}/∞`;
        lines.push(`- *${s.name}* ${badge} | model: \`${s.model}\` | pakai hari ini: ${limitText}`);
      }
      await reply(lines.join('\n'));
    },
  },
  {
    name: 'setprovider',
    category: 'owner',
    permission: 'ai.config',
    description: 'Ubah provider AI utama (dan opsional modelnya)',
    async execute({ args, reply, aiService }) {
      const [providerName, model] = args;
      if (!providerName) {
        await reply('Format: .setprovider <openai|gemini|anthropic|groq|openrouter> [model]');
        return;
      }
      aiService.setPrimaryProvider(providerName, model);
      await reply(
        `Provider AI utama diubah ke *${providerName.toLowerCase()}*${model ? ` (model: \`${model}\`)` : ''}.`
      );
    },
  },
];
