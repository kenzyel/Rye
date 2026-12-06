const DEFAULT_PANEL_PLANS = [
  { code: 'panel1gb', name: 'Panel 1GB RAM', price: 3000 },
  { code: 'panel2gb', name: 'Panel 2GB RAM', price: 5000 },
  { code: 'panel4gb', name: 'Panel 4GB RAM', price: 9000 },
  { code: 'panelunli', name: 'Panel Unlimited', price: 15000 },
];

export const plugins = [
  {
    name: 'panel',
    aliases: ['menupanel', 'panelmenu', 'produkpanel', 'shoppanel'],
    category: 'panel',
    description: 'Lihat paket panel hosting dan cara pemesanan',
    async execute({ reply }) {
      const lines = DEFAULT_PANEL_PLANS.map(
        (p) => `- \`${p.code}\` — *${p.name}*: Rp ${p.price.toLocaleString('id-ID')}`
      );
      await reply(
        `*Katalog Panel Hosting*\n${lines.join('\n')}\n\nPesan: \`.orderpanel <kode_paket>\``
      );
    },
  },
  {
    name: 'orderpanel',
    aliases: ['belipanel', 'buypanel'],
    category: 'panel',
    description: 'Buat pesanan paket panel hosting (.orderpanel <kode>)',
    async execute({ args, msg, reply, db }) {
      const code = args[0]?.toLowerCase();
      const plan = DEFAULT_PANEL_PLANS.find((p) => p.code === code);
      if (!plan) {
        await reply(`Kode paket tidak ditemukan. Cek \`.panel\`.`);
        return;
      }
      const info = db
        .prepare(
          `INSERT INTO store_orders (buyer_jid, product_code, quantity, total_price, status)
           VALUES (?, ?, 1, ?, 'pending')`
        )
        .run(msg.senderJid, plan.code, plan.price);
      await reply(
        `*Order Panel #${info.lastInsertRowid}*\nPaket: ${plan.name}\nTotal: *Rp ${plan.price.toLocaleString('id-ID')}*\nStatus: pending (menunggu konfirmasi owner).`
      );
    },
  },
  {
    name: 'addreseller',
    aliases: ['addseller'],
    category: 'panel',
    role: 'owner',
    description: 'Tambahkan reseller panel (.addreseller <nomor>)',
    async execute({ args, msg, reply, db }) {
      const digits = String(args[0] || '').replace(/\D/g, '');
      if (!digits) {
        await reply('Format: .addreseller <nomor>');
        return;
      }
      const jid = `${digits}@s.whatsapp.net`;
      db.prepare('INSERT OR IGNORE INTO panel_resellers (user_jid, added_by) VALUES (?, ?)').run(
        jid,
        msg.senderJid
      );
      await reply(`Reseller panel \`${digits}\` berhasil ditambahkan.`);
    },
  },
  {
    name: 'listreseller',
    aliases: ['listseller'],
    category: 'panel',
    role: 'owner',
    description: 'Lihat daftar reseller panel',
    async execute({ reply, db }) {
      const rows = db.prepare('SELECT user_jid FROM panel_resellers ORDER BY created_at DESC').all();
      if (rows.length === 0) {
        await reply('Belum ada reseller panel terdaftar.');
        return;
      }
      await reply(
        `*Daftar Reseller Panel (${rows.length})*\n${rows.map((r) => `- ${r.user_jid.split('@')[0]}`).join('\n')}`
      );
    },
  },
];
