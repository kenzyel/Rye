function createAiTaskPlugin({ name, aliases = [], description, systemPrompt, provider }) {
  return {
    name,
    aliases,
    category: 'ai',
    permission: 'ai.chat',
    cooldownMs: 2000,
    description,
    async execute({ rawArgs, user, reply, aiService }) {
      if (!rawArgs) {
        await reply(`Format: .${name} <teks atau pertanyaan>`);
        return;
      }
      const res = await aiService.chat({
        userId: user?.id ?? null,
        provider,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: rawArgs },
        ],
      });
      await reply(res.text);
    },
  };
}

export const plugins = [
  createAiTaskPlugin({
    name: 'parafrase',
    aliases: ['quillbot'],
    description: 'Parafrase teks agar lebih rapi dan natural',
    systemPrompt: 'Parafrase teks berikut agar lebih rapi, jelas, dan tetap mempertahankan makna aslinya.',
  }),
  createAiTaskPlugin({
    name: 'humanize',
    aliases: ['aihumanize'],
    description: 'Ubah gaya tulisan agar terdengar lebih alami seperti manusia',
    systemPrompt: 'Tulis ulang teks berikut agar terdengar natural, mengalir, dan tidak kaku seperti robot.',
  }),
  createAiTaskPlugin({
    name: 'mathsolver',
    aliases: ['mathgpt'],
    description: 'Selesaikan soal matematika beserta langkah pengerjaannya',
    systemPrompt: 'Selesaikan soal matematika berikut secara langkah demi langkah dengan jelas dan akurat.',
  }),
  createAiTaskPlugin({
    name: 'explaincode',
    description: 'Jelaskan cara kerja potongan kode secara ringkas',
    systemPrompt: 'Jelaskan cara kerja kode berikut secara terstruktur dan mudah dipahami.',
  }),
  createAiTaskPlugin({
    name: 'genprompt',
    aliases: ['promptgen'],
    description: 'Buatkan prompt AI yang efektif dari ide singkat',
    systemPrompt: 'Ubah ide singkat pengguna menjadi prompt AI yang terstruktur, detail, dan siap pakai.',
  }),
  createAiTaskPlugin({
    name: 'islamai',
    aliases: ['muslimai'],
    description: 'Tanya jawab edukasi keislaman umum melalui AI',
    systemPrompt: 'Kamu adalah asisten edukasi keislaman yang sopan, berimbang, dan merujuk pada prinsip umum yang baik.',
  }),
  createAiTaskPlugin({
    name: 'chatgpt',
    aliases: ['gpt4', 'gpt4o'],
    provider: 'openai',
    description: 'Kirim pertanyaan langsung ke provider OpenAI',
    systemPrompt: 'Kamu adalah asisten AI RYE yang ringkas dan akurat.',
  }),
  createAiTaskPlugin({
    name: 'gemini',
    provider: 'gemini',
    description: 'Kirim pertanyaan langsung ke provider Gemini',
    systemPrompt: 'Kamu adalah asisten AI RYE yang ringkas dan akurat.',
  }),
  createAiTaskPlugin({
    name: 'claude',
    provider: 'anthropic',
    description: 'Kirim pertanyaan langsung ke provider Anthropic Claude',
    systemPrompt: 'Kamu adalah asisten AI RYE yang ringkas dan akurat.',
  }),
];
