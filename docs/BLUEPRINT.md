# DOKUMENTASI LENGKAP PROYEK WHATSAPP BOT RYE

**Status:** Dokumen Spesifikasi Awal (Dibangun dari nol)  
**Catatan Referensi:** `RTXZY-MD` tidak menjadi fondasi wajib (hanya referensi opsional). Daftar fitur `xorizn-bot` digunakan sebagai target adopsi fitur secara bertahap dengan arsitektur mandiri RYE.

---

## 1. Identitas Proyek

- **Nama Proyek:** RYE (`RYE WhatsApp Bot`)
- **Deskripsi:** Personal AI Assistant & Multi-purpose WhatsApp Bot
- **Platform:** WhatsApp
- **Bahasa Pemrograman:** JavaScript
- **Runtime:** Node.js
- **Database:** SQLite
- **Target Penggunaan:** Laptop Windows secara lokal
- **Sistem AI:** Hybrid / Multi-provider
- **Sistem Memori:** Advanced Memory System

### Visi Proyek
RYE dirancang sebagai bot WhatsApp multifungsi yang bukan sekadar kumpulan perintah otomatis, melainkan asisten pribadi berbasis AI yang mampu:
- Menjadi teman percakapan dan teman curhat.
- Membantu pekerjaan sehari-hari.
- Menjawab pertanyaan dan membantu pemrograman.
- Memahami konteks percakapan sebelumnya.
- Mengingat informasi penting dari pengguna.
- Mengelola aktivitas grup WhatsApp.
- Menjalankan berbagai tools, permainan, fitur hiburan, dan kategori fitur lanjutan secara modular.
- Memiliki sistem pengguna, role, hak akses, dan konfigurasi yang terstruktur.

**Prinsip Utama:** Modular, mudah dikembangkan, memiliki memori yang baik, dan tidak bergantung pada satu penyedia AI saja.

---

## 2. Teknologi yang Digunakan

| Komponen | Teknologi |
| --- | --- |
| Bahasa | JavaScript |
| Runtime | Node.js |
| Database | SQLite |
| Koneksi WhatsApp | Library WhatsApp Web yang sesuai dan masih aktif |
| AI | Multi-provider API |
| Penyimpanan data | SQLite dan file lokal |
| Sistem konfigurasi | Environment variables (`.env`) dan konfigurasi internal |
| Pengembangan | VS Code |
| Sistem operasi | Windows |
| Hosting awal | Laptop lokal |

### Mengapa Sistem Hybrid AI?
RYE tidak boleh bergantung pada satu penyedia AI saja. Sistem hybrid memungkinkan beberapa provider digunakan secara bergantian, misalnya:
- Provider AI utama.
- Provider AI alternatif / cadangan (fallback otomatis saat gangguan atau limit).
- Provider khusus coding.
- Provider khusus percakapan.
- Provider khusus analisis gambar atau dokumen.

Pemilihan provider harus dapat diatur melalui konfigurasi, bukan di-hardcode.

---

## 3. Sistem Pengguna dan Hak Akses (RBAC + Granular Permissions)

### Role Pengguna
- **Owner:** Pemilik utama bot dengan kendali penuh.
- **Admin:** Mengelola pengguna, grup, moderasi, dan fitur administratif sesuai izin.
- **Premium:** Mendapatkan akses ke fitur premium dan batas penggunaan yang lebih tinggi.
- **Member:** Pengguna umum yang dapat menggunakan fitur standar.
- **Banned:** Pengguna yang dibatasi atau dilarang menggunakan bot.

### Hak Akses Granular
Selain role, RYE memiliki sistem izin terpisah per pengguna dan per grup (misalnya Admin A boleh mengelola grup tetapi tidak mengubah konfigurasi AI; setiap grup bisa memiliki aturan akses yang berbeda). Sistem izin dirancang agar mudah diperluas saat fitur baru ditambahkan.

---

## 4. Mode Operasional Bot

| Mode | Fungsi |
| --- | --- |
| `Public` | Semua pengguna yang tidak diblokir dapat menggunakan bot sesuai izin. |
| `Self` | Bot hanya merespons Owner. |
| `Group Only` | Bot hanya aktif di grup. |
| `Private Only` | Bot hanya aktif di chat pribadi. |
| `Silent` | Bot tidak memberikan respons otomatis. |
| `AI Only` | Bot hanya merespons melalui sistem AI. |
| `Maintenance` | Bot masuk ke mode pemeliharaan dan membatasi penggunaan. |

Mode harus dapat diubah melalui perintah bot maupun konfigurasi lokal.

---

## 5. Sistem AI dan Percakapan

- **A. AI Chat:** Menjawab pertanyaan umum, menjelaskan materi, mencari ide, membantu menulis, menerjemahkan, merangkum, berdiskusi, memahami konteks, dan menyesuaikan gaya bahasa.
- **B. AI Teman Curhat:** Mendengarkan cerita, respons empatik, sudut pandang lain, mengingat konteks yang diizinkan disimpan, gaya percakapan santai/tidak kaku.
- **C. AI Coding Assistant:** Menjelaskan kode, membuat kode, memperbaiki error, menganalisis log, menjelaskan struktur proyek, berbagai bahasa pemrograman.
- **D. AI Character:** Karakter dapat dikonfigurasi melalui system prompt dan profil karakter (santai, profesional, lucu, pendamping belajar, teman diskusi).
- **E. Multi-provider AI:** Daftar provider, API key lokal (tidak ditampilkan ke user biasa), pemilihan model, provider utama & cadangan, batas penggunaan, penanganan error/fallback, dan riwayat penggunaan AI.

---

## 6. Advanced Memory System

Menggunakan SQLite untuk menyimpan dan mengambil konteks secara terisolasi:
- **A. Personal Memory:** Nama panggilan, preferensi komunikasi, topik yang dipelajari, proyek yang dikerjakan, hal yang diminta untuk diingat, konteks jangka panjang.
- **B. Group Memory:** Identitas grup, aturan grup, preferensi komunikasi, info kegiatan, konteks diskusi, kesepakatan penting (terisolasi antar grup).
- **C. Long-Term Memory:** Penyimpanan, pengambilan berbasis konteks, pencarian, pembaruan, penghapusan, kategori, dan relevansi.
- **D. Context Retrieval:** Menggabungkan pesan terbaru, riwayat percakapan, Personal Memory, Group Memory, dan Long-Term Memory sebagai konteks AI.
- **E. Memory Management:** Perintah melihat, menambah, memperbarui, menghapus memori tertentu/semua, serta pengaturan memori otomatis.
- **Privasi:** Informasi pribadi satu pengguna tidak boleh bocor ke pengguna lain, termasuk di grup.

---

## 7. Fitur Manajemen Grup WhatsApp

- **A. Administrasi Grup:** Tag all, mention all, daftar anggota, info grup, pengumuman, buka/tutup grup, deskripsi, nama, aturan grup.
- **B. Welcome & Goodbye:** Pesan masuk/keluar anggota, template dapat diubah, aktif/nonaktif per grup.
- **C. Moderasi Grup:** Anti-link, anti-spam, anti-flood, anti-toxic, peringatan otomatis, sistem pelanggaran, hapus pesan, kick (jika bot admin), pengecualian admin/user tertentu.
- **D. Pengaturan Per Grup:** Konfigurasi independen per grup.

---

## 8. Fitur Multimedia & Downloader

- **A. Sticker:** Gambar/video pendek ke stiker, stiker ke gambar, metadata pack name & author.
- **B. Audio:** Olah audio, ubah format ke format yang sesuai untuk WhatsApp, kirim audio/voice note.
- **C. Video & Gambar:** Resize, kompres, olah gambar/video, thumbnail.
- **D. Downloader:** Sistem modular agar sumber baru mudah ditambahkan tanpa mengubah sistem utama.

---

## 9. Games dan Hiburan

- **Game:** Impostor, Werewolf, Mafia, Truth or Dare, RPG, serta ekspansi game interaktif bertahap.
- **Sistem Pendukung:** Buat sesi, gabung/keluar sesi, atur giliran, kelola peran, tentukan pemenang, statistik permainan, akhiri game, cegah konflik sesi. Setiap game dibuat sebagai modul terpisah.

---

## 10. Tools dan Utilitas

Kalkulator, konversi satuan, pengolah teks, penerjemah, generator teks, informasi waktu, pengolahan data, tools pemrograman, pencarian informasi, serta utilitas tambahan secara bertahap.

---

## 11. Typing Indicator dan Simulasi Respons

- Jeda respons acak (default 5–15 detik), dapat diatur atau dinonaktifkan, dan disesuaikan per mode.
- Tidak boleh menghambat antrean pesan; indikator mengetik digunakan jika didukung oleh library WhatsApp yang dipilih.

---

## 12. Sistem Command dan Plugin Internal

- Sistem modular: handler utama, deteksi prefix, deteksi command, cek hak akses, cek konteks chat, pemanggilan modul fitur, penanganan error, dan format respons yang konsisten.

---

## 13. Database SQLite

Rancangan awal tabel: `users`, `roles`, `permissions`, `role_permissions`, `user_permissions`, `groups`, `group_settings`, `messages`, `personal_memories`, `group_memories`, `memory_embeddings`, `ai_providers`, `ai_usage_logs`, `banned_users`, `premium_users`, `games`, `game_players`, `warnings`, `bot_settings`.  
*(Tabel tambahan untuk kategori ekspansi seperti Toko, Panel, Saluran, Broadcast, dan RPG/Ekonomi akan dirancang saat modul terkait masuk tahap pengembangan.)*

---

## 14. Arsitektur Proyek

```text
RYE/
├── docs/
├── src/
│   ├── core/
│   ├── config/
│   ├── database/
│   ├── services/
│   ├── handlers/
│   ├── plugins/
│   ├── middleware/
│   ├── utils/
│   └── index.js
├── database/
├── storage/
├── logs/
├── tests/
├── .env
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 15. Keamanan dan Privasi

- API key tidak ditulis di source code; `.env` tidak masuk Git.
- Validasi role & permission sebelum eksekusi command.
- Isolasi memori pribadi dan memori grup.
- Validasi input pengguna; pesan error tidak membocorkan rahasia.
- Pembersihan berkala file sementara di `storage/temp/`.
- Gunakan nomor khusus bot (bukan nomor utama) jika memakai library WhatsApp Web tidak resmi.

---

## 16. Tahapan Pengembangan (1–18)

1. Persiapan lingkungan Windows  
2. Membuat proyek RYE dari nol  
3. Fondasi sistem dan konfigurasi  
4. Database SQLite  
5. Koneksi WhatsApp  
6. Role dan permission  
7. Command handler dan plugin  
8. AI multi-provider  
9. AI chat, coding, character, teman curhat  
10. Advanced Memory System  
11. Fitur administrasi grup  
12. Multimedia dan sticker  
13. Downloader  
14. Games  
15. Tools dan utilitas  
16. Keamanan dan privasi  
17. Pengujian menyeluruh  
18. Dokumentasi dan penyelesaian  

---

## 17. Aturan Pengerjaan Bersama

1. Mulai benar-benar dari folder kosong.
2. Tidak menggunakan `RTXZY-MD` sebagai kode dasar.
3. Setiap tahap diselesaikan dan diuji sebelum lanjut.
4. Setiap file yang dibuat dicatat lokasi lengkap dan daftar progresnya.
5. Jika muncul error, fokus menyelesaikan error tersebut terlebih dahulu.
6. Tidak langsung membuat fitur kompleks sebelum fondasi dan database siap.
