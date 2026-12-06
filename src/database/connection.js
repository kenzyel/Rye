import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { runMigrations } from './migrations/migrator.js';
import { initialSchemaMigration } from './migrations/001_initial_schema.js';
import { extendedFeaturesMigration } from './migrations/002_extended_features.js';
import { seedDefaults } from './seeders/default_seeder.js';

/**
 * Manages the SQLite database lifecycle, migrations, and seeders.
 */
export class DatabaseManager {
  /**
   * @param {object} deps
   * @param {string} deps.dbPath
   * @param {object} deps.logger
   * @param {string[]} [deps.ownerNumbers]
   */
  constructor({ dbPath, logger, ownerNumbers = [] }) {
    this.dbPath = dbPath;
    this.logger = logger.child('DB');
    this.ownerNumbers = ownerNumbers;
    this.db = null;
  }

  /**
   * Open SQLite connection, apply pragmas, run migrations, and seed defaults.
   */
  init() {
    if (this.db) return this.db;

    if (this.dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    }

    this.db = new DatabaseSync(this.dbPath);
    this.db.exec('PRAGMA foreign_keys = ON;');
    if (this.dbPath !== ':memory:') {
      this.db.exec('PRAGMA journal_mode = WAL;');
    }

    runMigrations(this.db, [initialSchemaMigration, extendedFeaturesMigration], this.logger);
    seedDefaults(this.db, { ownerNumbers: this.ownerNumbers, logger: this.logger });

    this.logger.info(`SQLite siap: ${this.dbPath}`);
    return this.db;
  }

  /**
   * Execute a callback inside an explicit SQLite transaction.
   * @template T
   * @param {() => T} fn
   * @returns {T}
   */
  transaction(fn) {
    this.db.exec('BEGIN');
    try {
      const result = fn();
      this.db.exec('COMMIT');
      return result;
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }
  }

  /**
   * Close the SQLite connection gracefully.
   */
  stop() {
    if (this.db) {
      this.db.close();
      this.db = null;
      this.logger.info('Koneksi SQLite ditutup.');
    }
  }
}
