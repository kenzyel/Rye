# Peta Adopsi Fitur RYE (Referensi `xorizn-bot`)

Dokumen ini memetakan kategori fitur dari `xorizn-bot` ke dalam roadmap pengembangan **RYE** secara bertahap.  
Semua fitur akan dibangun ulang dengan arsitektur modular RYE (Node.js + SQLite + RBAC), bukan menyalin struktur proyek bot lain.

---

## Gelombang 1 — Fondasi & Inti Blueprint (Tahap 1–10)
Fokus utama membangun kerangka kerja yang stabil sebelum memperbanyak perintah:
- **INFO & PROFIL (dasar):** `menu`, `help`, `ping`, `info`, `status`, `uptime`, `daftar`, `profil`, `limit`, `level`
- **OWNER (inti kontrol):** `setmode`, `addowner`, `delowner`, `addadmin`, `deladmin`, `addprem`, `ban`, `unban`, `restart`, `backupdb`, `eval` (khusus owner)
- **AI & MEMORI (unggulan RYE):** `ai`, `chat`, `curhat`, `code`, `character`, `resetai`, `memory`, `remember`, `forget`

## Gelombang 2 — Grup, Media & Utilitas (Tahap 11–15)
Memperluas fitur operasional harian di grup dan chat pribadi:
- **GRUP:** Administrasi (`tagall`, `hidetag`, `infogc`, `open`, `close`, `setwelcome`, `setgoodbye`), moderasi (`antilink`, `antispam`, `antitoxic`, `warn`, `kick`), dan pengaturan per grup.
- **STIKER, GAMBAR, AUDIO, VIDEO, DOKUMEN:** `sticker`, `toimg`, `togif`, `brat`, `qc`, efek audio/VN, olah gambar/video (FFmpeg), konversi PDF/ZIP/OCR.
- **DOWNLOADER & PENCARIAN:** Modul downloader terstruktur (YouTube, TikTok, Instagram, Spotify, dll.) serta pencarian informasi, lirik, wiki, cuaca.
- **TOOLS:** Kalkulator, konversi satuan, QR code, shortlink, enkripsi/encoding, jadwal sholat, utilitas pemrograman.

## Gelombang 3 — Hiburan, Game & Ekonomi (Tahap 14 & Ekspansi)
- **GAME & RPG:** Impostor, Werewolf, Mafia, Truth or Dare, tebak-tebakan, minigames, serta sistem RPG/ekonomi (inventory, pet, clan, leaderboard) berbasis SQLite.
- **FUN, CEK-CEKAN, ANIME, STALKER, MAKER:** Fitur hiburan, pembuat kartu/teks 3D, info anime, dan stalker profil publik.

## Gelombang 4 — Kategori Lanjutan & Ekosistem (Ekspansi Bertahap)
Kategori dari `xorizn-bot` yang diadopsi setelah fondasi, keamanan, dan database siap:
- **ISLAMI & PRIMBON:** Al-Qur'an, doa harian, jadwal sholat, arah kiblat, arti nama, weton, zodiak.
- **SALURAN (WhatsApp Channel):** Kelola dan kirim konten ke Saluran WhatsApp (jika didukung oleh library WhatsApp yang dipilih).
- **TOKO & PANEL:** Sistem produk, stok, order otomatis, QRIS/payment gateway, serta integrasi panel hosting (opsional sesuai kebutuhan).
- **BROADCAST:** Pengumuman terjadwal ke grup/kontak dengan rate-limit aman dan kontrol Owner.
- **PREMIUM:** Fitur khusus pengguna Premium dan manajemen batas pemakaian.
- **Catatan Kebijakan (ASUPAN / NSFW):** Kategori seperti `ASUPAN` dan `NSFW` hanya akan dipertimbangkan jika benar-benar diinginkan dan harus dibatasi ketat oleh permission grup/usia/Owner (default nonaktif).
