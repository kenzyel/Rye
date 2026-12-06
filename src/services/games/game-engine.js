import { AppError } from '../../core/error-handler.js';

/**
 * SQLite-backed game session manager supporting multi-player lobbies,
 * turn tracking, role assignment, and player statistics.
 */
export class GameEngine {
  /**
   * @param {import('node:sqlite').DatabaseSync} db
   */
  constructor(db) {
    this.db = db;
  }

  /**
   * Find an active ('waiting' or 'playing') game session in a chat.
   */
  getActiveSession(chatId, gameType = null) {
    if (gameType) {
      return this.db
        .prepare(
          `SELECT * FROM games
           WHERE chat_id = ? AND game_type = ? AND status IN ('waiting', 'playing')
           ORDER BY id DESC LIMIT 1`
        )
        .get(chatId, gameType);
    }
    return this.db
      .prepare(
        `SELECT * FROM games
         WHERE chat_id = ? AND status IN ('waiting', 'playing')
         ORDER BY id DESC LIMIT 1`
      )
      .get(chatId);
  }

  /**
   * Check whether a user is currently in any active game session.
   */
  getUserActiveGame(userJid) {
    return this.db
      .prepare(
        `SELECT g.* FROM games g
         JOIN game_players gp ON gp.game_id = g.id
         WHERE gp.user_jid = ? AND g.status IN ('waiting', 'playing')
         LIMIT 1`
      )
      .get(userJid);
  }

  /**
   * Create a new game session and automatically join the creator.
   */
  createSession({ chatId, gameType, createdBy, initialState = {} }) {
    const existingChat = this.getActiveSession(chatId);
    if (existingChat) {
      throw new AppError('Sudah ada sesi game aktif di chat ini.', {
        code: 'GAME_ALREADY_ACTIVE',
        userMessage: `Masih ada sesi *${existingChat.game_type}* yang aktif di chat ini.`,
      });
    }

    const activeForUser = this.getUserActiveGame(createdBy);
    if (activeForUser) {
      throw new AppError('Pemain masih berada di sesi lain.', {
        code: 'USER_IN_ANOTHER_GAME',
        userMessage: `Anda masih tergabung di sesi *${activeForUser.game_type}*. Keluar dulu sebelum membuat sesi baru.`,
      });
    }

    const info = this.db
      .prepare(
        `INSERT INTO games (chat_id, game_type, status, state_json, created_by)
         VALUES (?, ?, 'waiting', ?, ?)`
      )
      .run(chatId, gameType, JSON.stringify(initialState), createdBy);

    const session = this.db.prepare('SELECT * FROM games WHERE id = ?').get(info.lastInsertRowid);
    this.joinSession(session.id, createdBy);
    return session;
  }

  /**
   * Add a player to a waiting game session.
   */
  joinSession(gameId, userJid) {
    const game = this.db.prepare('SELECT * FROM games WHERE id = ?').get(gameId);
    if (!game || game.status !== 'waiting') {
      throw new AppError('Sesi game tidak menerima pemain baru.', {
        code: 'GAME_NOT_JOINABLE',
        userMessage: 'Sesi game sudah dimulai atau tidak ditemukan.',
      });
    }

    const activeOther = this.getUserActiveGame(userJid);
    if (activeOther && activeOther.id !== gameId) {
      throw new AppError('Pemain masih di sesi lain.', {
        code: 'USER_IN_ANOTHER_GAME',
        userMessage: `Anda masih berada di sesi *${activeOther.game_type}*.`,
      });
    }

    this.db
      .prepare(
        `INSERT OR IGNORE INTO game_players (game_id, user_jid)
         VALUES (?, ?)`
      )
      .run(gameId, userJid);

    return this.getPlayers(gameId);
  }

  /**
   * Remove a player from a waiting game session.
   */
  leaveSession(gameId, userJid) {
    const info = this.db
      .prepare('DELETE FROM game_players WHERE game_id = ? AND user_jid = ?')
      .run(gameId, userJid);
    return info.changes > 0;
  }

  /**
   * Get all players in a game session.
   */
  getPlayers(gameId) {
    return this.db
      .prepare('SELECT * FROM game_players WHERE game_id = ? ORDER BY id ASC')
      .all(gameId);
  }

  /**
   * Assign a role to a player in a game session.
   */
  setPlayerRole(gameId, userJid, role) {
    this.db
      .prepare('UPDATE game_players SET role = ? WHERE game_id = ? AND user_jid = ?')
      .run(role, gameId, userJid);
  }

  /**
   * Mark a player alive/eliminated.
   */
  setPlayerAlive(gameId, userJid, isAlive) {
    this.db
      .prepare('UPDATE game_players SET is_alive = ? WHERE game_id = ? AND user_jid = ?')
      .run(isAlive ? 1 : 0, gameId, userJid);
  }

  /**
   * Update game status and state JSON.
   */
  updateSession(gameId, { status, state }) {
    const game = this.db.prepare('SELECT * FROM games WHERE id = ?').get(gameId);
    if (!game) return null;

    this.db
      .prepare(
        `UPDATE games
         SET status = ?, state_json = ?, updated_at = datetime('now')
         WHERE id = ?`
      )
      .run(
        status ?? game.status,
        state ? JSON.stringify(state) : game.state_json,
        gameId
      );

    return this.db.prepare('SELECT * FROM games WHERE id = ?').get(gameId);
  }

  /**
   * End a game session and optionally award score to winning players.
   */
  endSession(gameId, winnerJids = []) {
    for (const jid of winnerJids) {
      this.db
        .prepare('UPDATE game_players SET score = score + 1 WHERE game_id = ? AND user_jid = ?')
        .run(gameId, jid);
    }
    return this.updateSession(gameId, { status: 'finished' });
  }
}
