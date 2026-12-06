export const extendedFeaturesMigration = {
  id: '002_extended_features',
  up(db) {
    db.exec(`
      CREATE TABLE IF NOT EXISTS user_profiles (
        user_id INTEGER PRIMARY KEY,
        registered INTEGER NOT NULL DEFAULT 0,
        display_name TEXT DEFAULT '',
        age INTEGER,
        birthday TEXT DEFAULT '',
        referral_code TEXT UNIQUE,
        referred_by TEXT DEFAULT '',
        level INTEGER NOT NULL DEFAULT 1,
        exp INTEGER NOT NULL DEFAULT 0,
        limit_count INTEGER NOT NULL DEFAULT 25,
        energy INTEGER NOT NULL DEFAULT 100,
        balance INTEGER NOT NULL DEFAULT 100,
        bank INTEGER NOT NULL DEFAULT 0,
        last_daily TEXT DEFAULT '',
        last_weekly TEXT DEFAULT '',
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS rpg_inventories (
        user_id INTEGER NOT NULL,
        item_key TEXT NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (user_id, item_key),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS clans (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        description TEXT DEFAULT '',
        leader_jid TEXT NOT NULL,
        level INTEGER NOT NULL DEFAULT 1,
        exp INTEGER NOT NULL DEFAULT 0,
        bank INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS clan_members (
        clan_id INTEGER NOT NULL,
        user_jid TEXT NOT NULL UNIQUE,
        role TEXT NOT NULL DEFAULT 'member',
        joined_at TEXT NOT NULL DEFAULT (datetime('now')),
        PRIMARY KEY (clan_id, user_jid),
        FOREIGN KEY (clan_id) REFERENCES clans(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS group_notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        group_jid TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        created_by TEXT NOT NULL,
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),
        UNIQUE (group_jid, title)
      );

      CREATE TABLE IF NOT EXISTS group_attendance (
        group_jid TEXT PRIMARY KEY,
        topic TEXT NOT NULL,
        attendees_json TEXT NOT NULL DEFAULT '[]',
        is_open INTEGER NOT NULL DEFAULT 1,
        created_by TEXT NOT NULL,
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS store_products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        code TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        price INTEGER NOT NULL,
        stock INTEGER NOT NULL DEFAULT 0,
        description TEXT DEFAULT '',
        category TEXT NOT NULL DEFAULT 'store',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS store_orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        buyer_jid TEXT NOT NULL,
        product_code TEXT NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        total_price INTEGER NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      CREATE TABLE IF NOT EXISTS panel_resellers (
        user_jid TEXT PRIMARY KEY,
        added_by TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);
  },
};
