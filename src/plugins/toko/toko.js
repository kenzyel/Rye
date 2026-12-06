export const plugins = [
  {
    name: 'toko',
    aliases: ['store', 'listproduk', 'produk'],
    category: 'toko',
    description: 'Lihat katalog produk toko yang tersedia',
    async execute({ reply, db }) {
      const rows = db
        .prepare("SELECT * FROM store_products WHERE category = 'store' ORDER BY code ASC")
        .all();
      if (rows.length === 0) {
        await reply('Katalog toko masih kosong. Admin dapat menambah lewat `.addproduk`.');
        return;
      }
      const lines = rows.map(
        (p) => `- \`${p.code}\` *${p.name}* — Rp ${p.price.toLocaleString('id-ID')} (Stok: ${p.stock})`
      );
      await reply(`*Katalog Toko RYE*\n${lines.join('\n')}\n\nOrder: \`.beli <kode> [qty]\``);
    },
  },
  {
    name: 'addproduk',
    aliases: ['addstore'],
    category: 'toko',
    role: 'owner',
    description: 'Tambah/ubah produk toko (.addproduk kode|nama|harga|stok|deskripsi)',
    async execute({ rawArgs, reply, db }) {
      const [code, name, priceRaw, stockRaw, desc = ''] = String(rawArgs || '')
        .split('|')
        .map((s) => s.trim());
      const price = Number.parseInt(priceRaw, 10);
      const stock = Number.parseInt(stockRaw, 10);
      if (!code || !name || Number.isNaN(price) || Number.isNaN(stock)) {
        await reply('Format: .addproduk kode | nama | harga | stok | deskripsi');
        return;
      }
      db.prepare(
        `INSERT INTO store_products (code, name, price, stock, description, category)
         VALUES (?, ?, ?, ?, ?, 'store')
         ON CONFLICT(code) DO UPDATE SET name = excluded.name, price = excluded.price, stock = excluded.stock, description = excluded.description`
      ).run(code.toLowerCase(), name, price, stock, desc);
      await reply(`Produk \`${code.toLowerCase()}\` (*${name}*) berhasil disimpan.`);
    },
  },
  {
    name: 'delproduk',
    aliases: ['delstore'],
    category: 'toko',
    role: 'owner',
    description: 'Hapus produk toko (.delproduk <kode>)',
    async execute({ args, reply, db }) {
      const code = args[0]?.toLowerCase();
      if (!code) {
        await reply('Format: .delproduk <kode>');
        return;
      }
      const info = db.prepare('DELETE FROM store_products WHERE code = ?').run(code);
      await reply(info.changes ? `Produk \`${code}\` dihapus.` : `Produk \`${code}\` tidak ditemukan.`);
    },
  },
  {
    name: 'beli',
    aliases: ['beliproduk', 'buyproduk', 'order'],
    category: 'toko',
    description: 'Buat pesanan produk toko (.beli <kode> [qty])',
    async execute({ args, msg, reply, db }) {
      const code = args[0]?.toLowerCase();
      const qty = Math.max(1, Number.parseInt(args[1], 10) || 1);
      if (!code) {
        await reply('Format: .beli <kode_produk> [jumlah]');
        return;
      }
      const prod = db.prepare('SELECT * FROM store_products WHERE code = ?').get(code);
      if (!prod) {
        await reply(`Produk \`${code}\` tidak ditemukan.`);
        return;
      }
      if (prod.stock < qty) {
        await reply(`Stok \`${code}\` tidak mencukupi (tersedia: ${prod.stock}).`);
        return;
      }
      const total = prod.price * qty;
      const info = db
        .prepare(
          `INSERT INTO store_orders (buyer_jid, product_code, quantity, total_price, status)
           VALUES (?, ?, ?, ?, 'pending')`
        )
        .run(msg.senderJid, prod.code, qty, total);
      db.prepare('UPDATE store_products SET stock = stock - ? WHERE id = ?').run(qty, prod.id);
      await reply(
        `*Order #${info.lastInsertRowid} Dibuat*\nProduk: ${prod.name} x${qty}\nTotal: *Rp ${total.toLocaleString('id-ID')}*\nStatus: pending\nCek instruksi pembayaran dengan \`.pay\`.`
      );
    },
  },
  {
    name: 'myorder',
    aliases: ['orderku', 'pesananku'],
    category: 'toko',
    description: 'Lihat daftar pesanan Anda',
    async execute({ msg, reply, db }) {
      const rows = db
        .prepare('SELECT * FROM store_orders WHERE buyer_jid = ? ORDER BY id DESC LIMIT 10')
        .all(msg.senderJid);
      if (rows.length === 0) {
        await reply('Anda belum memiliki pesanan.');
        return;
      }
      const lines = rows.map(
        (o) => `#${o.id} | ${o.product_code} x${o.quantity} | Rp ${o.total_price.toLocaleString('id-ID')} | *${o.status}*`
      );
      await reply(`*Pesanan Anda*\n${lines.join('\n')}`);
    },
  },
  {
    name: 'confirmorder',
    aliases: ['doneorder', 'selesaiorder'],
    category: 'toko',
    role: 'owner',
    description: 'Konfirmasi/selesaikan pesanan (.confirmorder <order_id>)',
    async execute({ args, reply, db }) {
      const id = Number.parseInt(args[0], 10);
      if (Number.isNaN(id)) {
        await reply('Format: .confirmorder <order_id>');
        return;
      }
      const info = db
        .prepare("UPDATE store_orders SET status = 'completed', updated_at = datetime('now') WHERE id = ?")
        .run(id);
      await reply(info.changes ? `Order #${id} ditandai *completed*.` : `Order #${id} tidak ditemukan.`);
    },
  },
  {
    name: 'setpay',
    aliases: ['setpayment'],
    category: 'toko',
    role: 'owner',
    description: 'Atur teks instruksi pembayaran (QRIS/E-Wallet/Bank)',
    async execute({ rawArgs, reply, settingsRepo }) {
      if (!rawArgs) {
        await reply('Format: .setpay <info pembayaran toko>');
        return;
      }
      settingsRepo.set('store_payment_info', rawArgs);
      await reply('Informasi pembayaran toko berhasil diperbarui.');
    },
  },
  {
    name: 'pay',
    aliases: ['payment', 'payqris'],
    category: 'toko',
    description: 'Lihat informasi pembayaran toko',
    async execute({ reply, settingsRepo }) {
      const info = settingsRepo.get('store_payment_info');
      await reply(info ? `*Informasi Pembayaran*\n\n${info}` : 'Info pembayaran belum diatur oleh owner.');
    },
  },
];
