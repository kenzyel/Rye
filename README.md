# RYE — Personal AI Assistant & Multi-purpose WhatsApp Bot

RYE adalah asisten pribadi WhatsApp berbasis **Node.js** dan **SQLite** (`node:sqlite`) yang dibangun dari nol dengan arsitektur modular, koneksi WhatsApp QR (`@whiskeysockets/baileys`), sistem memori terisolasi (**Personal**, **Group**, dan **Long-Term Memory**), **Hybrid Multi-Provider AI**, kontrol akses **RBAC + granular permissions**, administrasi & moderasi grup, multimedia/stiker (`ffmpeg-static`), downloader modular, games, dan tools utilitas.

---

## Prasyarat

- **Node.js** >= 22 (diuji pada `v26.14.0`)
- **npm** (diuji pada `11.21.3`)
- **Nomor WhatsApp khusus bot** (disarankan bukan nomor pribadi utama)

---

## Konfigurasi Awal (`.env`)

1. Salin atau edit file `.env` dari `.env.example`.
2. Isi nomor Owner pada `OWNER_NUMBERS` (format internasional tanpa `+`, contoh: `6281234567890`).
3. Isi API key AI yang ingin dipakai (`OPENAI_API_KEY`, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `GROQ_API_KEY`, atau `OPENROUTER_API_KEY`) dan atur `AI_PRIMARY_PROVIDER` serta `AI_FALLBACK_PROVIDERS`.

> **Catatan Keamanan:** File `.env`, database SQLite, dan folder sesi WhatsApp (`sessions/`) sudah dikecualikan di `.gitignore`. Jangan pernah membagikan file `.env` Anda.

---

## Menjalankan Bot (Scan QR)

```powershell
npm start
```

Saat pertama kali dijalankan, QR Code akan muncul di terminal. Buka **WhatsApp → Perangkat Tertaut → Tautkan Perangkat**, lalu scan QR tersebut. Sesi akan tersimpan di `sessions/rye/`.

Mode pengembangan (auto-reload):
```powershell
npm run dev
```

Startup cepat di Windows:
```powershell
.\scripts\start-rye.ps1
```

---

## Pengujian & Backup Database

Jalankan seluruh unit & integration test:
```powershell
npm test
```

Buat backup database SQLite secara aman (`VACUUM INTO`):
```powershell
npm run backup
```
Hasil backup tersimpan di `database/backups/rye-backup-YYYY-MM-DDTHH-mm-ss.sqlite`.

---

## Monitoring Log

Log harian tersimpan otomatis di `logs/rye-YYYY-MM-DD.log` dengan redaksi otomatis field sensitif (`key`, `token`, `secret`, `password`, `auth`).

Pantau log secara live di PowerShell:
```powershell
Get-Content .\logs\rye-*.log -Wait -Tail 50
```

---

## Kategori Fitur Utama

- **Info & Umum:** `.menu`, `.help`, `.ping`, `.info`
- **Owner & Admin:** `.setmode`, `.setrole`, `.ban`, `.unban`, `.aistatus`, `.setprovider`
- **AI & Persona:** `.ai`, `.curhat`, `.code`, `.character`, `.resetai`
- **Advanced Memory:** `.remember`, `.remembergc`, `.memory`, `.forget`, `.automemory`
- **Grup & Moderasi:** `.infogc`, `.tagall`, `.hidetag`, `.open`, `.close`, `.setnamegc`, `.setdesc`, `.setrules`, `.rules`, `.welcome`, `.setwelcome`, `.setgoodbye`, `.antilink`, `.antispam`, `.antitoxic`, `.gcsettings`
- **Multimedia & Stiker:** `.sticker` (`.s`), `.toimage` (`.toimg`), `.tovn`, `.compress`
- **Downloader Modular:** `.dl`, `.dlinfo`
- **Games & RPG:** `.tod`, `.truth`, `.dare`, `.impostor`, `.werewolf` (`.ww`), `.mafia`, `.rpg`, `.hunt`, `.heal`
- **Tools & Utilitas:** `.calc`, `.convert`, `.time`, `.text`, `.b64`, `.hash`, `.json`, `.uuid`, `.translate` (`.tr`), `.summarize`

---

## Dokumentasi Proyek

- [Blueprint Lengkap](docs/BLUEPRINT.md)
- [Peta Adopsi Fitur (`xorizn-bot`)](docs/FEATURE_ROADMAP.md)
- [Progres Pengembangan (18 Tahap)](docs/PROGRESS.md)
