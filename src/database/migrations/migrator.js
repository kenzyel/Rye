/**
 * Execute pending database migrations in order and record them in schema_migrations.
 * @param {import('node:sqlite').DatabaseSync} db
 * @param {Array<{id: string, up: (db: import('node:sqlite').DatabaseSync) => void}>} migrations
 * @param {object} [logger]
 */
export function runMigrations(db, migrations, logger) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const checkStmt = db.prepare('SELECT id FROM schema_migrations WHERE id = ?');
  const insertStmt = db.prepare('INSERT INTO schema_migrations (id) VALUES (?)');

  for (const migration of migrations) {
    const existing = checkStmt.get(migration.id);
    if (existing) continue;

    db.exec('BEGIN');
    try {
      migration.up(db);
      insertStmt.run(migration.id);
      db.exec('COMMIT');
      logger?.info(`Migrasi diterapkan: ${migration.id}`);
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
}
