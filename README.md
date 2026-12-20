# Kampung Sagara - Phase 1 (v0.2.0)

Game life-simulation pixel art desa pesisir Indonesia (HTML5 canvas + Capacitor, APK dibuild lewat GitHub Actions).
Semua pixel art dibuat dengan skill Codixel (folder `tools/`), terinspirasi suasana game farming/village, bukan salinan.

## Isi
- Cutscene pembuka sinematik (4 adegan animasi, teks ketik, letterbox, kartu judul) + tombol Lewati
- Kampung dengan 9 bangunan: rumah kayu (rumahmu), warung, rumah biru, rumah panggung, joglo, rumah hijau,
  rumah bata, rumah pantai, balai desa
- Memancing (mini-game timing), bertani jagung, jual di warung, energi, siang-malam, tidur, simpan otomatis
- 6 misi tutorial lalu Phase 1 selesai

## Kontrol
- HP: geser kiri layar = joystick, tombol A = aksi, tombol garis tiga = menu
- Keyboard: WASD/panah, E/Spasi/Enter = aksi, Esc/M = menu

## Coba di browser
    npx --yes http-server www -p 8080 -c-1

## Build APK
Push ke GitHub. Workflow `Build APK` jalan otomatis, hasil di Actions > artifact `KampungSagara-APK`.

## Ubah cerita cutscene
Edit array `CUT` di `www/game.js`.

## Buat ulang aset pixel art
Skrip ada di `tools/` (butuh core Codixel; ubah path `lib.js` ke lokasi `core/pixel.js`), lalu `node build_assets.js`.
