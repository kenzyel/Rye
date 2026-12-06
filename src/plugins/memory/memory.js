import { parseCategoryContent } from '../../services/memory/memory-service.js';

export const plugins = [
  {
    name: 'remember',
    category: 'memory',
    permission: 'memory.manage',
    scope: 'private',
    description: 'Simpan informasi penting ke memori pribadi (khusus chat pribadi)',
    async execute({ rawArgs, msg, reply, memoryService }) {
      if (!rawArgs) {
        await reply('Format: .remember [kategori:] <informasi>\nContoh: .remember proyek: sedang bangun bot RYE');
        return;
      }
      const { category, content } = parseCategoryContent(rawArgs);
      const saved = memoryService.rememberPersonal({
        senderJid: msg.senderJid,
        category,
        content,
      });
      await reply(`Memori pribadi #${saved.id} [${saved.category}] disimpan.`);
    },
  },
  {
    name: 'remembergc',
    category: 'memory',
    permission: 'group.manage',
    scope: 'group',
    description: 'Simpan informasi penting ke memori grup',
    async execute({ rawArgs, msg, reply, memoryService }) {
      if (!rawArgs) {
        await reply('Format: .remembergc [kategori:] <informasi grup>');
        return;
      }
      const { category, content } = parseCategoryContent(rawArgs);
      const saved = memoryService.rememberGroup({
        groupJid: msg.chatId,
        category,
        content,
      });
      await reply(`Memori grup #${saved.id} [${saved.category}] disimpan.`);
    },
  },
  {
    name: 'memory',
    aliases: ['memori'],
    category: 'memory',
    permission: 'memory.manage',
    description: 'Lihat atau cari memori tersimpan (pribadi di DM, grup di grup)',
    async execute({ rawArgs, msg, reply, memoryService }) {
      const items = msg.isGroup
        ? memoryService.getGroupMemories(msg.chatId, rawArgs)
        : memoryService.getPersonalMemories(msg.senderJid, rawArgs);

      const label = msg.isGroup ? 'Memori Grup' : 'Memori Pribadi';
      if (items.length === 0) {
        await reply(`${label} masih kosong.`);
        return;
      }

      const lines = [`*${label}* (${items.length}):`, ''];
      for (const m of items.slice(0, 15)) {
        lines.push(`#${m.id} [${m.category}] ${m.content}`);
      }
      await reply(lines.join('\n'));
    },
  },
  {
    name: 'forget',
    aliases: ['lupakan'],
    category: 'memory',
    permission: 'memory.manage',
    description: 'Hapus memori berdasarkan ID (atau `all` di chat pribadi)',
    async execute({ args, msg, reply, memoryService, permissionService }) {
      const target = args[0];
      if (!target) {
        await reply('Format: .forget <id> (atau `.forget all` di chat pribadi)');
        return;
      }

      if (msg.isGroup) {
        if (!permissionService.hasPermission(msg.senderJid, 'group.manage')) {
          await reply('Anda tidak memiliki izin `group.manage` untuk menghapus memori grup.');
          return;
        }
        const res = memoryService.forgetGroup(msg.chatId, target);
        await reply(res.deleted ? `Memori grup #${target} dihapus.` : 'Memori grup tidak ditemukan.');
        return;
      }

      const res = memoryService.forgetPersonal(msg.senderJid, target);
      await reply(
        res.deleted > 0
          ? `${res.deleted} memori pribadi berhasil dihapus.`
          : 'Memori pribadi tidak ditemukan.'
      );
    },
  },
  {
    name: 'automemory',
    category: 'memory',
    permission: 'memory.manage',
    scope: 'private',
    description: 'Aktifkan atau nonaktifkan memori otomatis (on/off)',
    async execute({ args, msg, reply, memoryService }) {
      const flag = args[0]?.toLowerCase();
      if (!flag) {
        const status = memoryService.isAutoMemoryEnabled(msg.senderJid) ? 'aktif' : 'nonaktif';
        await reply(`Auto-memory Anda saat ini: *${status}*.\nUbah: .automemory on / off`);
        return;
      }
      if (flag !== 'on' && flag !== 'off') {
        await reply('Gunakan `.automemory on` atau `.automemory off`.');
        return;
      }
      memoryService.setAutoMemory(msg.senderJid, flag === 'on');
      await reply(`Auto-memory diubah menjadi *${flag === 'on' ? 'aktif' : 'nonaktif'}*.`);
    },
  },
];
