const GAME_CONFIGS = {
  impostor: {
    title: 'Impostor',
    minPlayers: 3,
    assignRoles(players) {
      const idx = Math.floor(Math.random() * players.length);
      return players.map((p, i) => ({
        jid: p.user_jid,
        role: i === idx ? 'Impostor' : 'Crewmate',
      }));
    },
  },
  werewolf: {
    title: 'Werewolf',
    minPlayers: 4,
    assignRoles(players) {
      const shuffled = [...players].sort(() => Math.random() - 0.5);
      return shuffled.map((p, i) => {
        let role = 'Villager';
        if (i === 0) role = 'Werewolf';
        else if (i === 1) role = 'Seer';
        else if (i === 2 && shuffled.length >= 5) role = 'Guardian';
        return { jid: p.user_jid, role };
      });
    },
  },
  mafia: {
    title: 'Mafia',
    minPlayers: 4,
    assignRoles(players) {
      const shuffled = [...players].sort(() => Math.random() - 0.5);
      return shuffled.map((p, i) => {
        let role = 'Warga';
        if (i === 0) role = 'Mafia';
        else if (i === 1) role = 'Detektif';
        else if (i === 2 && shuffled.length >= 5) role = 'Dokter';
        return { jid: p.user_jid, role };
      });
    },
  },
};

function createSocialDeductionPlugin(gameType, aliases = []) {
  const cfg = GAME_CONFIGS[gameType];
  return {
    name: gameType,
    aliases,
    category: 'games',
    permission: 'game.play',
    scope: 'group',
    description: `Mainkan game ${cfg.title} di grup (create/join/leave/start/status/end)`,
    async execute({ args, msg, reply, gameEngine, whatsapp }) {
      const sub = (args[0] || 'status').toLowerCase();
      const session = gameEngine.getActiveSession(msg.chatId, gameType);

      if (sub === 'create') {
        const created = gameEngine.createSession({
          chatId: msg.chatId,
          gameType,
          createdBy: msg.senderJid,
          initialState: { round: 1 },
        });
        await reply(
          `Sesi *${cfg.title}* #${created.id} dibuat! Ketik \`.${gameType} join\` untuk bergabung (min ${cfg.minPlayers} pemain).`
        );
        return;
      }

      if (!session) {
        await reply(`Belum ada sesi *${cfg.title}* aktif. Mulai dengan \`.${gameType} create\`.`);
        return;
      }

      if (sub === 'join') {
        const players = gameEngine.joinSession(session.id, msg.senderJid);
        await reply(`Pemain bergabung! Total pemain ${cfg.title}: ${players.length}.`);
        return;
      }

      if (sub === 'leave') {
        const left = gameEngine.leaveSession(session.id, msg.senderJid);
        await reply(left ? 'Anda keluar dari sesi.' : 'Anda belum bergabung di sesi ini.');
        return;
      }

      if (sub === 'start') {
        if (session.status !== 'waiting') {
          await reply('Sesi sudah berjalan.');
          return;
        }
        const players = gameEngine.getPlayers(session.id);
        if (players.length < cfg.minPlayers) {
          await reply(`Minimal ${cfg.minPlayers} pemain untuk memulai ${cfg.title} (saat ini: ${players.length}).`);
          return;
        }
        const assignments = cfg.assignRoles(players);
        for (const a of assignments) {
          gameEngine.setPlayerRole(session.id, a.jid, a.role);
          if (whatsapp) {
            await whatsapp
              .sendMessage(a.jid, { text: `Peran Anda di *${cfg.title}* grup ini: *${a.role}*` })
              .catch(() => {});
          }
        }
        gameEngine.updateSession(session.id, { status: 'playing' });
        await reply(`Game *${cfg.title}* dimulai dengan ${players.length} pemain! Peran rahasia telah dikirim.`);
        return;
      }

      if (sub === 'end') {
        gameEngine.endSession(session.id);
        await reply(`Sesi *${cfg.title}* #${session.id} diakhiri.`);
        return;
      }

      const players = gameEngine.getPlayers(session.id);
      await reply(
        `*${cfg.title}* #${session.id}\nStatus: ${session.status}\nPemain (${players.length}):\n` +
          players.map((p, idx) => `${idx + 1}. @${p.user_jid.split('@')[0]}`).join('\n')
      );
    },
  };
}

export const plugins = [
  createSocialDeductionPlugin('impostor'),
  createSocialDeductionPlugin('werewolf', ['ww']),
  createSocialDeductionPlugin('mafia'),
];
