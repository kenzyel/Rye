# Progres Pengembangan Proyek RYE

**Lokasi Proyek:** `C:\Users\sandi\.gemini\antigravity\scratch\RYE`  
**Status Saat Ini:** 18/18 Tahapan Selesai + Ekspansi Fitur Gelombang 5 (332 perintah dari 52 file plugin, 40/40 test lulus)

## Checklist 18 Tahapan Utama

- [x] **Tahap 1** — Persiapan lingkungan Windows (`Node.js v26.14.0`, `npm 11.21.3`, `Git 2.56.1.windows.2`, `VS Code 1.149.0`; `ffmpeg` via `ffmpeg-static`)
- [x] **Tahap 2** — Membuat proyek RYE dari nol (`package.json`, `.env`, `.env.example`, `.gitignore`, `README.md`, struktur folder `src/`, `database/`, `storage/`, `logs/`, `tests/`)
- [x] **Tahap 3** — Fondasi sistem dan konfigurasi (`config.js`, `logger.js`, `error-handler.js`, `bot.js`, `index.js`, `foundation.test.js`)
- [x] **Tahap 4** — Database SQLite (`connection.js`, `migrator.js`, `001_initial_schema.js`, `002_extended_features.js`, `default_seeder.js`, repositories, `database.test.js`)
- [x] **Tahap 5** — Koneksi WhatsApp (`@whiskeysockets/baileys`, `qrcode-terminal`, `pino`, `core/connection.js`, `core/message-handler.js`, `connection.test.js`)
- [x] **Tahap 6** — Role dan permission (`permission-service.js`, `middleware/permission.js`, `middleware/group-only.js`, `middleware/cooldown.js`, `permission.test.js`)
- [x] **Tahap 7** — Command handler dan plugin (`command-handler.js`, `plugin-loader.js`, `plugins/tools/general.js`, `plugins/admin/owner.js`, `command.test.js`)
- [x] **Tahap 8** — AI multi-provider (`config/providers.js`, `provider-adapters.js`, `ai-repository.js`, `ai-service.js`, `ai-admin.js`, `ai-provider.test.js`)
- [x] **Tahap 9** — AI chat, coding, character, teman curhat (`characters.js`, `message-repository.js`, `conversation-service.js`, `plugins/ai/chat.js`, `plugins/ai/ai-extended.js`, `ai-conversation.test.js`)
- [x] **Tahap 10** — Advanced Memory System (`memory-repository.js`, `memory-service.js`, `plugins/memory/memory.js`, `memory.test.js`)
- [x] **Tahap 11** — Fitur administrasi grup (`group-repository.js`, `group-service.js`, `plugins/group/group.js`, `plugins/group/group-extended.js`, `group.test.js`)
- [x] **Tahap 12** — Multimedia dan sticker (`ffmpeg-static`, `node-webpmux`, `media-service.js`, `temp-cleaner.js`, `plugins/sticker/`, `plugins/audio/`, `plugins/video/`, `plugins/dokumen/`, `media.test.js`)
- [x] **Tahap 13** — Downloader (`downloader-service.js`, `plugins/downloader/downloader.js`, `downloader.test.js`)
- [x] **Tahap 14** — Games (`game-engine.js`, `truth-or-dare.js`, `social-deduction.js`, `rpg.js`, `minigames.js`, `rpg-economy.js`, `games.test.js`)
- [x] **Tahap 15** — Tools dan utilitas + Ekspansi Kategori (`math-eval.js`, `utilities.js`, `info`, `profile`, `islami`, `primbon`, `fun`, `cek-cekan`, `search`, `saluran`, `toko`, `panel`, `broadcast`)
- [x] **Tahap 16** — Keamanan dan privasi (`validator.js`, retensi `pruneOldMessages`, `security.test.js`)
- [x] **Tahap 17** — Pengujian menyeluruh (`integration.test.js`, `extended-features.test.js` — 38/38 lulus)
- [x] **Tahap 18** — Dokumentasi dan penyelesaian (`README.md`, `scripts/backup-db.js`, `scripts/start-rye.ps1`)

---

## Daftar File yang Sudah Dibuat

| No | Lokasi File | Keterangan | Tahap |
| --- | --- | --- | --- |
| 1 | `docs/BLUEPRINT.md` | Spesifikasi lengkap proyek RYE | Pra-Tahap 1 |
| 2 | `docs/FEATURE_ROADMAP.md` | Peta adopsi bertahap fitur referensi `xorizn-bot` | Pra-Tahap 1 |
| 3 | `docs/PROGRESS.md` | Pelacak progres 18 tahapan dan daftar file | Pra-Tahap 1 |
| 4 | `package.json` | Manifest proyek Node.js (ESM, script `start`/`dev`/`test`) | Tahap 2 |
| 5 | `.env.example` | Template variabel lingkungan RYE | Tahap 2 |
| 6 | `.env` | Konfigurasi lingkungan lokal (diabaikan Git) | Tahap 2 |
| 7 | `.gitignore` | Aturan pengecualian Git (`.env`, SQLite, sesi WA, logs, storage) | Tahap 2 |
| 8 | `README.md` | Dokumentasi singkat proyek RYE | Tahap 2 |
| 9 | `src/config/config.js` | Loader `.env`, validasi mode & konfigurasi publik | Tahap 3 |
| 10 | `src/utils/logger.js` | Logger terstruktur (console + file harian + redaksi rahasia) | Tahap 3 |
| 11 | `src/core/error-handler.js` | `AppError`, pesan aman pengguna & global error handler | Tahap 3 |
| 12 | `src/core/bot.js` | Orchestrator modular `RyeBot` (lifecycle & mode) | Tahap 3 |
| 13 | `src/index.js` | Entry point bootstrap & graceful shutdown | Tahap 3 |
| 14 | `tests/foundation.test.js` | Unit test fondasi (4/4 lulus) | Tahap 3 |
| 15 | `src/database/connection.js` | Manager koneksi SQLite (`node:sqlite`, WAL, transaksi) | Tahap 4 |
| 16 | `src/database/migrations/migrator.js` | Runner migration dengan pelacakan `schema_migrations` | Tahap 4 |
| 17 | `src/database/migrations/001_initial_schema.js` | Skema 19 tabel awal RYE + indeks | Tahap 4 |
| 18 | `src/database/seeders/default_seeder.js` | Seeder role, permission, dan owner awal | Tahap 4 |
| 19 | `src/database/repositories/user-repository.js` | Repository pengguna dan role | Tahap 4 |
| 20 | `src/database/repositories/settings-repository.js` | Repository pengaturan global bot | Tahap 4 |
| 21 | `tests/database.test.js` | Unit test database & repository | Tahap 4 |
| 22 | `src/core/connection.js` | Koneksi WhatsApp Baileys (QR code, sesi, kirim pesan, reconnect) | Tahap 5 |
| 23 | `src/core/message-handler.js` | Normalizer pesan Baileys & pipeline handler pesan masuk | Tahap 5 |
| 24 | `tests/connection.test.js` | Unit test koneksi WhatsApp, QR & normalizer (8/8 lulus) | Tahap 5 |
| 25 | `src/services/user/permission-service.js` | Layanan RBAC, override izin granular & ban/unban | Tahap 6 |
| 26 | `src/middleware/permission.js` | Filter 7 mode operasional & otorisasi role/izin | Tahap 6 |
| 27 | `src/middleware/group-only.js` | Guard chat khusus grup / khusus pribadi | Tahap 6 |
| 28 | `src/middleware/cooldown.js` | Pelacak cooldown per pengguna/perintah | Tahap 6 |
| 29 | `tests/permission.test.js` | Unit test RBAC, mode, dan middleware (11/11 lulus) | Tahap 6 |
| 30 | `src/core/command-handler.js` | Parser prefix/command, router plugin, cooldown & typing delay | Tahap 7 |
| 31 | `src/handlers/commands/plugin-loader.js` | Loader dinamis plugin dari `src/plugins/` | Tahap 7 |
| 32 | `src/plugins/tools/general.js` | Plugin perintah dasar (`.ping`, `.info`, `.menu`) | Tahap 7 |
| 33 | `src/plugins/admin/owner.js` | Plugin admin/owner (`.setmode`, `.setrole`, `.ban`, `.unban`) | Tahap 7 |
| 34 | `tests/command.test.js` | Unit test CommandHandler & plugin (13/13 lulus) | Tahap 7 |
| 35 | `src/config/providers.js` | Katalog & penggabungan konfigurasi provider AI | Tahap 8 |
| 36 | `src/services/ai/provider-adapters.js` | Adapter HTTP OpenAI/Groq/OpenRouter, Gemini & Anthropic | Tahap 8 |
| 37 | `src/database/repositories/ai-repository.js` | Repository `ai_providers` & `ai_usage_logs` | Tahap 8 |
| 38 | `src/services/ai/ai-service.js` | Orchestrator AI multi-provider dengan fallback & limit harian | Tahap 8 |
| 39 | `src/plugins/admin/ai-admin.js` | Perintah admin AI (`.aistatus`, `.setprovider`) | Tahap 8 |
| 40 | `tests/ai-provider.test.js` | Unit test fallback, limit harian & keamanan key (15/15 lulus) | Tahap 8 |
| 41 | `src/services/ai/characters.js` | Profil karakter AI (`default`, `santai`, `profesional`, `lucu`, `belajar`, `diskusi`, `curhat`, `coding`) | Tahap 9 |
| 42 | `src/database/repositories/message-repository.js` | Repository riwayat percakapan di tabel `messages` | Tahap 9 |
| 43 | `src/services/ai/conversation-service.js` | Layanan percakapan AI dengan karakter, riwayat & reset | Tahap 9 |
| 44 | `src/plugins/ai/chat.js` | Perintah `.ai`, `.curhat`, `.code`, `.character`, `.resetai` | Tahap 9 |
| 45 | `tests/ai-conversation.test.js` | Unit test percakapan, karakter & reset (16/16 lulus) | Tahap 9 |
| 46 | `src/database/repositories/memory-repository.js` | Repository `personal_memories`, `group_memories` & `groups` | Tahap 10 |
| 47 | `src/services/memory/memory-service.js` | Layanan memori terisolasi + Context Retrieval AI | Tahap 10 |
| 48 | `src/plugins/memory/memory.js` | Perintah `.remember`, `.remembergc`, `.memory`, `.forget`, `.automemory` | Tahap 10 |
| 49 | `tests/memory.test.js` | Unit test isolasi privasi & injeksi konteks AI (19/19 lulus) | Tahap 10 |
| 50 | `src/database/repositories/group-repository.js` | Repository `groups`, `group_settings`, dan `warnings` | Tahap 11 |
| 51 | `src/services/group/group-service.js` | Layanan welcome/goodbye, moderasi & pengaturan per grup | Tahap 11 |
| 52 | `src/plugins/group/group.js` | 16 perintah grup (`.infogc`, `.tagall`, `.hidetag`, `.open`/`.close`, `.welcome`, `.antilink`, dll.) | Tahap 11 |
| 53 | `tests/group.test.js` | Unit test isolasi grup, template greeting & moderasi (21/21 lulus) | Tahap 11 |
| 54 | `src/utils/temp-cleaner.js` | Pembersih berkala file kedaluwarsa di `storage/temp/` | Tahap 12 |
| 55 | `src/services/media/media-service.js` | Layanan olah media FFmpeg (stiker EXIF, VN Opus, kompresi, thumbnail) | Tahap 12 |
| 56 | `src/plugins/sticker/media.js` | Perintah `.sticker` (`.s`), `.toimage` (`.toimg`), `.tovn`, `.compress` | Tahap 12 |
| 57 | `tests/media.test.js` | Unit test konversi PNG -> WebP -> PNG & pembersih temp (23/23 lulus) | Tahap 12 |
| 58 | `src/services/media/downloader-service.js` | Downloader modular, proteksi SSRF & batas ukuran file | Tahap 13 |
| 59 | `src/plugins/downloader/downloader.js` | Perintah `.dl` (`.download`/`.unduh`) dan `.dlinfo` | Tahap 13 |
| 60 | `tests/downloader.test.js` | Unit test validasi URL, provider kustom & batas ukuran (25/25 lulus) | Tahap 13 |
| 61 | `src/services/games/game-engine.js` | Manajemen sesi game di SQLite (`games`, `game_players`) | Tahap 14 |
| 62 | `src/plugins/games/truth-or-dare.js` | Modul game `.tod`, `.truth`, `.dare` | Tahap 14 |
| 63 | `src/plugins/games/social-deduction.js` | Modul game `.impostor`, `.werewolf` (`.ww`), `.mafia` | Tahap 14 |
| 64 | `src/plugins/games/rpg.js` | Modul RPG dasar (`.rpg`, `.hunt`, `.heal`) | Tahap 14 |
| 65 | `tests/games.test.js` | Unit test GameEngine & pembagian peran (27/27 lulus) | Tahap 14 |
| 66 | `src/utils/math-eval.js` | Parser aritmetika aman (tanpa `eval`/`Function`) | Tahap 15 |
| 67 | `src/plugins/tools/utilities.js` | 10 perintah tools (`.calc`, `.convert`, `.time`, `.text`, `.b64`, `.hash`, `.json`, `.uuid`, `.translate`, `.summarize`) | Tahap 15 |
| 68 | `tests/tools.test.js` | Unit test kalkulator aman, konversi & tools (29/29 lulus) | Tahap 15 |
| 69 | `src/utils/validator.js` | Sanitasi karakter kontrol, batas panjang & validasi nomor telepon | Tahap 16 |
| 70 | `tests/security.test.js` | Unit test `.gitignore`, validator, retensi pesan & privasi key (33/33 lulus) | Tahap 16 |
| 71 | `tests/integration.test.js` | Uji integrasi `bootstrap()` end-to-end, memori & reconnect | Tahap 17 |
| 72 | `scripts/backup-db.js` | Script backup SQLite (`VACUUM INTO`) via `npm run backup` | Tahap 18 |
| 73 | `scripts/start-rye.ps1` | Script startup cepat untuk Windows PowerShell | Tahap 18 |
| 74 | `src/database/migrations/002_extended_features.js` | Tabel profil, inventori RPG, clan, absen/catatan grup, toko & panel | Ekspansi |
| 75 | `src/database/repositories/profile-repository.js` | Repository profil, level, limit, energi, saldo, ultah & leaderboard | Ekspansi |
| 76 | `src/plugins/info/system-info.js` | Perintah `.alive`, `.sysinfo`, `.owner`, `.totalfitur`, `.carifitur`, `.cekid`, `.database` | Ekspansi |
| 77 | `src/plugins/profile/profile.js` | Perintah `.daftar`, `.unreg`, `.profil`, `.limit`, `.buylimit`, `.buyenergi`, `.setbday`, `.bdaylist`, `.leaderboard` | Ekspansi |
| 78 | `src/plugins/admin/owner-extended.js` | Perintah `.addprem`, `.delprem`, `.listprem`, `.listban`, `.listgc`, `.cleartemp`, `.backupdb`, `.addcoin`, `.broadcast` | Ekspansi |
| 79 | `src/plugins/islami/islami.js` | Perintah `.ayatkursi`, `.doaharian`, `.niatsholat`, `.asmaulhusna`, `.zikir`, `.zakat`, `.jadwalsholat`, `.alquran` | Ekspansi |
| 80 | `src/plugins/primbon/primbon.js` | Perintah `.zodiak`, `.weton`, `.artinama`, `.cocoknama`, `.nomorhoki` | Ekspansi |
| 81 | `src/plugins/fun/fun.js` & `cek-cekan.js` | Perintah `.8ball`, `.dadu`, `.koin`, `.pilih`, `.quotes`, `.pantun`, `.fakta`, `.khodam`, `.ship` + 20 perintah cek-cekan | Ekspansi |
| 82 | `src/plugins/audio/audio-effects.js` | 8 efek audio FFmpeg (`.bass`, `.chipmunk`, `.nightcore`, `.slowed`, `.deepvoice`, `.robot`, `.echo`, `.areverse`) | Ekspansi |
| 83 | `src/plugins/video/video-effects.js` | 7 efek video FFmpeg (`.vflip`, `.vmirror`, `.vbw`, `.vmute`, `.vreverse`, `.vcompress`, `.vframe`) | Ekspansi |
| 84 | `src/plugins/sticker/sticker-extra.js` & `dokumen/dokumen.js` | Perintah `.wm`/`.take` (EXIF stiker) serta `.csv2json` & `.json2csv` | Ekspansi |
| 85 | `src/plugins/games/minigames.js` & `rpg-economy.js` | Minigames (`.suit`, `.slot`, `.tebakangka`, `.susunkata`, `.kuis`) & RPG ekonomi/clan (`.dompet`, `.deposit`, `.withdraw`, `.daily`, `.work`, `.shop`, `.buy`, `.inv`, `.clan*`) | Ekspansi |
| 86 | `src/plugins/search/search.js` & `ai/ai-extended.js` | Pencarian/Stalker (`.wiki`, `.npm`, `.ghstalk`, `.gempa`, `.animesearch`) & AI tasks (`.parafrase`, `.humanize`, `.mathsolver`, `.explaincode`, `.genprompt`, `.islamai`, `.chatgpt`, `.gemini`, `.claude`) | Ekspansi |
| 87 | `src/plugins/group/group-extended.js` | Perintah `.promote`, `.demote`, `.kick`, `.warn`, `.resetwarn`, `.mulaiabsen`, `.hadir`, `.cekabsen`, `.tutupabsen`, `.addnote`, `.getnote`, `.listnote`, `.delnote` | Ekspansi |
| 88 | `src/plugins/saluran/saluran.js`, `toko/toko.js`, `panel/panel.js` | Modul Saluran (`.setch`, `.infoch`, `.postch`), Toko (`.toko`, `.addproduk`, `.beli`, `.myorder`, `.confirmorder`, `.pay`), dan Panel (`.panel`, `.orderpanel`, `.addreseller`, `.listreseller`) | Ekspansi |
| 89 | `tests/extended-features.test.js` | Unit & e2e test semua kategori lanjutan (38/38 lulus) | Ekspansi |
| 90 | `storage/assets/rye-banner.jpg` | Banner kustom RYE untuk tampilan `.menu` bergambar | Ekspansi 2 |
| 91 | `src/plugins/gambar/image-filters.js` | 13 filter & konversi format gambar FFmpeg (`.blur`, `.gray`, `.sepia`, `.pixelate`, `.tojpg`, dll.) | Ekspansi 2 |
| 92 | `src/plugins/tools/tools-extended.js` | 12 tools tambahan (`.bmi`, `.binary`, `.morse`, `.rot13`, `.caesar`, `.roman`, `.terbilang`, `.genpass`, `.dns`, `.cuaca`, `.todo`, `.qr`) | Ekspansi 2 |
| 93 | `src/plugins/downloader/gitclone.js` | Downloader repository GitHub ZIP (`.gitclone`) | Ekspansi 2 |
| 94 | `src/plugins/games/interactive-games.js` & `rpg-extra.js` | `.tictactoe`, `.blackjack`, `.caklontong`, `.family100`, `.tebakbendera`, `.transfer`, `.petgacha`, `.mypet` | Ekspansi 2 |
| 95 | `src/plugins/sticker/text-stickers.js` | Stiker teks lokal FFmpeg + EXIF (`.brat`, `.bratgreen`, `.bratblack`, `.bratpink`, `.ttp`, `.smeme`) | Ekspansi 3 |
| 96 | `src/plugins/tools/calculators.js` | 12 kalkulator (`.bmr`, `.beratideal`, `.diskon`, `.ppn`, `.splitbill`, `.cicilan`, `.fpbkpk`, `.prima`, `.fibonacci`, `.pythagoras`, `.umur`, `.wrml`) | Ekspansi 3 |
| 97 | `src/plugins/tools/dev-tools.js` | 15 tools developer/teks (`.urlencode`, `.urldecode`, `.hex`, `.unhex`, `.slug`, `.camelcase`, `.snakecase`, `.kebabcase`, `.titlecase`, `.palindrom`, `.jwt`, `.unixtime`, `.chmod`, `.httpstatus`, `.mock`) | Ekspansi 3 |
| 98 | `src/plugins/games/word-games.js` | `.wordle`, `.hangman`, `.tebakkimia`, `.riddle`, `.hilo` | Ekspansi 3 |
| 99 | `src/plugins/search/search-extra.js` | `.kurs`, `.kripto`, `.ipinfo`, `.shortlink` | Ekspansi 3 |
| 100 | `src/plugins/maker/cards.js` | Maker PNG lokal FFmpeg (`.qc`, `.carbon`, `.sertifikat`) | Ekspansi 4 |
| 101 | `src/plugins/fun/social-fun.js` | `.gombal`, `.jokes`, `.wyr`, `.nhie`, `.makanapa`, `.tarot`, `.rate`, `.menfess` | Ekspansi 4 |
| 102 | `src/plugins/tools/productivity.js` | `.note`, `.catatuang`, `.remind`, `.pomodoro`, `.datediff`/`.countdown`, `.afk` | Ekspansi 4 |
| 103 | `src/plugins/group/group-fun.js` | `.poll`, `.jodohgrup`, `.siapa`, `.giveaway`/`.undi` | Ekspansi 4 |
| 104 | `src/plugins/anime/anime-extra.js` | `.topanime`, `.animeseason`, `.animechar`, `.waifu`/`.neko` | Ekspansi 4 |
| 105 | `src/services/media/audio-sticker.js` | Engine Audio Sticker WA (ekstraksi WebP+Opus + patch encoder protobuf field 24/25/26) | Khusus |
| 106 | `src/plugins/sticker/audio-sticker.js` | Perintah `.audiosticker` (`.asticker`/`.stikeraudio`/`.soundsticker`) & `.setasticker` | Khusus |
| 107 | `tests/audio-sticker.test.js` | Unit test FFmpeg WebP+Opus & protobuf wire encoding Audio Sticker (40/40 lulus) | Khusus |
| 108 | `src/plugins/downloader/social-dl.js` | Downloader TikTok tanpa watermark & MP3 (`.tiktok`, `.tiktokmp3`) | Ekspansi 5 |
| 109 | `src/plugins/gambar/image-extra.js` | Edit gambar FFmpeg (`.crop`, `.resize`, `.watermark`) | Ekspansi 5 |
| 110 | `src/plugins/tools/text-styles.js` | `.fancy`/`.font`, `.readmore`, `.acakbaris`, `.sortir`, `.hapusdupe`, `.wame`, `.kalender` | Ekspansi 5 |
| 111 | `src/plugins/games/arcade-games.js` | `.math`/`.matematika`, `.dicebet`, `.rolet` | Ekspansi 5 |
| 112 | `src/plugins/group/group-utils.js` | `.linkgc`, `.revoke`, `.getpp`/`.ppgc`, `.rvo`/`.readviewonce` | Ekspansi 5 |
| 113 | `src/plugins/fun/cek-cekan-wave6.js` | +30 perintah cek-cekan hiburan (`.cekbaik`, `.cekkece`, `.cektsundere`, `.cekcuan`, dll.) | Ekspansi 6 |
| 114 | `src/plugins/gambar/image-filters-wave6.js` | +25 filter & efek gambar FFmpeg (`.brightness`, `.glitch`, `.vhs`, `.cinematic`, `.sketsa`, `.polaroid`, `.storyfit`, dll.) | Ekspansi 6 |
| 115 | `src/plugins/audio/audio-effects-wave6.js` | +15 efek audio & konverter FFmpeg (`.8d`, `.bawahair`, `.karaoke`, `.reverb`, `.telepon`, `.toaac`, `.towav`, dll.) | Ekspansi 6 |
| 116 | `src/plugins/video/video-effects-wave6.js` | +12 editor video FFmpeg (`.boomerang`, `.vfade`, `.vgif`, `.vinfo`, `.vloop`, `.vresize`, `.vspeed`, `.vstory`, `.vtrim`, `.vwm`, dll.) | Ekspansi 6 |
| 117 | `src/plugins/sticker/brat-styles-wave6.js` | +15 varian stiker brat & teks (`.bratblue`, `.bratgold`, `.bratneon`, `.bratsunset`, `.attp`, `.teksstiker`, `.quotesticker`, dll.) | Ekspansi 6 |
| 118 | `src/plugins/tools/calculators-wave6.js` | +30 kalkulator kesehatan, keuangan & matematika (`.airminum`, `.tdee`, `.jamtidur`, `.bep`, `.bungamajemuk`, `.roi`, `.kredit`, `.lembur`, `.thr`, `.bbm`, `.pace`, `.trigono`, `.statangka`, dll.) | Ekspansi 6 |
| 119 | `src/plugins/tools/text-dev-wave6.js` | +25 utilitas teks & developer (`.baliktext`, `.hitungkata`, `.bagitim`, `.boldtext`, `.upsidedown`, `.zalgo`, `.vigenere`, `.regextest`, `.urlparse`, `.checksum`, `.cron`, `.subnet`, `.epoch`, `.jamdunia`, dll.) | Ekspansi 6 |
| 120 | `src/plugins/games/rpg-jobs-wave6.js` | +30 aktivitas & ekonomi RPG SQLite (`.adventure`, `.mine`, `.fishing`, `.farm`, `.woodcut`, `.dungeon`, `.boss`, `.duel`, `.craft`, `.sell`, `.sellall`, `.ojek`, `.koding`, `.masak`, dll.) | Ekspansi 6 |
| 121 | `src/plugins/fun/fun-islami-primbon-wave6.js` | +33 perintah Fun, Islami, Primbon & AI Persona (`.afirmasi`, `.dadjoke`, `.fortunecookie`, `.roast`, `.ayatsurat`, `.bacaansholat`, `.sholawat`, `.artimimpi`, `.shio`, `.deepseek`, `.mistral`, `.qwen`, `.roboguru`, `.mathgpt`, `.promptgen`, dll.) | Ekspansi 6 |

### Ringkasan Wave 6
- **Total Perintah Aktif:** **547 perintah utama** (+ **531 alias**) dari **61 file plugin** (`0` konflik/warning).
- **Verifikasi:** `npm test` lulus **40/40**.

### Ekspansi Wave 7 (+520 Perintah Utama)
| # | File | Ringkasan Fitur | Tahap |
| --- | --- | --- | --- |
| 122 | `src/plugins/ai/ai-personas-wave7.js` | +65 AI persona, model style, roleplay & prompt generator (`.aichat`, `.blackbox`, `.claude45`, `.gpt4o`, `.alya`, `.bocchi`, `.kobo`, `.aihtml`, `.toanime`, `.toghibli`, dll.) | Ekspansi 7 |
| 123 | `src/plugins/maker/maker-cards-wave7.js` | +60 FFmpeg canvas logo, quote, sertifikat & kartu (`.3dlogo`, `.neonlogo`, `.goldtext`, `.berita`, `.codesnap`, `.musiccard`, `.spotifycard`, `.wantedposter`, dll.) | Ekspansi 7 |
| 124 | `src/plugins/sticker/sticker-packs-wave7.js` | +50 stiker brat tema warna/karakter & utilitas stiker (`.animebrat`, `.bratgojo`, `.bratlime`, `.iqc`, `.emix`, `.stickerinfo`, `.togif`, `.tomp4`, `.stickermark`, dll.) | Ekspansi 7 |
| 125 | `src/plugins/games/games-quiz-wave7.js` | +65 kuis tebak-tebakan interaktif & arcade/casino SQLite (`.tebakanime`, `.tebakheroml`, `.tebakkode`, `.siapakahaku`, `.coinflip`, `.crash`, `.minesweeper`, `.catur`, `.sudoku`, dll.) | Ekspansi 7 |
| 126 | `src/plugins/games/rpg-world-wave7.js` | +55 pekerjaan dunia RPG, dungeon/boss, clan war & sosial SQLite (`.berdagang`, `.gojek`, `.streamer`, `.vtuber`, `.fightnaga`, `.clanboss`, `.clanwar`, `.marry`, `.lbkaya`, dll.) | Ekspansi 7 |
| 127 | `src/plugins/fun/fun-cek-wave7.js` | +60 cek-cekan, ramalan oracle, gacha & primbon (`.cekjenius`, `.cekmager`, `.apakah`, `.kulitkerang`, `.gachabini`, `.namaff`, `.rizz`, `.umurkucing`, `.ceknomor`, dll.) | Ekspansi 7 |
| 128 | `src/plugins/tools/tools-mega-wave7.js` | +65 kalkulator sains/matematika, teks/kode, dokumen & profil (`.kuadrat`, `.matriks`, `.spldv`, `.unsur`, `.hitungipk`, `.beautify`, `.cjs2esm`, `.suratizin`, `.invoice`, `.levelup`, `.cmdpopuler`, dll.) | Ekspansi 7 |
| 129 | `src/plugins/group/group-mega-wave7.js` | +45 moderasi grup, info member, arisan & daftar catatan (`.adminonly`, `.antidelete`, `.antijudi`, `.adminlist`, `.topaktif`, `.sider`, `.tagadmin`, `.addlist`, `.pengumuman`, `.arisan`, `.couple`, dll.) | Ekspansi 7 |
| 130 | `src/plugins/islami/islami-anime-search-wave7.js` | +55 fitur Islami, Anime, MLBB, Info Negara, Toko, Panel, Saluran, Broadcast, Video/Audio & Owner (`.99names`, `.hitungramadhan2027`, `.neko`, `.heroml`, `.negara`, `.cekhost`, `.addstock`, `.jpm`, `.vcaption`, `.waveform`, `.cekhealth`, dll.) | Ekspansi 7 |

### Ringkasan Wave 7
- **Total Perintah Aktif:** **1.067 perintah utama** (+ **675 alias**) dari **70 file plugin** (`0` konflik/warning).
- **Verifikasi:** `npm test` lulus **40/40**.
