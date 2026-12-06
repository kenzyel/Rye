export function csvToJson(csvText) {
  const lines = String(csvText || '')
    .trim()
    .split(/\r?\n/)
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const vals = line.split(',').map((v) => v.trim());
    return Object.fromEntries(headers.map((h, i) => [h, vals[i] ?? '']));
  });
}

export function jsonToCsv(jsonText) {
  const arr = JSON.parse(jsonText);
  if (!Array.isArray(arr) || arr.length === 0) return '';
  const headers = Object.keys(arr[0]);
  const rows = arr.map((obj) => headers.map((h) => String(obj[h] ?? '')).join(','));
  return [headers.join(','), ...rows].join('\n');
}

export const plugins = [
  {
    name: 'csv2json',
    category: 'dokumen',
    permission: 'tools.use',
    description: 'Konversi teks CSV menjadi format JSON',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) {
        await reply('Format: .csv2json <baris header + baris data CSV>');
        return;
      }
      const result = csvToJson(rawArgs);
      await reply(`\`\`\`json\n${JSON.stringify(result, null, 2)}\n\`\`\``);
    },
  },
  {
    name: 'json2csv',
    category: 'dokumen',
    permission: 'tools.use',
    description: 'Konversi array JSON menjadi format CSV',
    async execute({ rawArgs, reply }) {
      if (!rawArgs) {
        await reply('Format: .json2csv [{"nama":"RYE","versi":"1"}]');
        return;
      }
      try {
        const csv = jsonToCsv(rawArgs);
        await reply(csv || 'Data JSON kosong.');
      } catch (err) {
        await reply(`JSON tidak valid: ${err.message}`);
      }
    },
  },
];
