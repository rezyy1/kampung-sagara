# Kampung Sagara - Phase 2 (v0.4.0)

Game life-simulation pixel art desa pesisir Indonesia (HTML5 canvas + Capacitor, APK dibuild lewat GitHub Actions).
Semua pixel art dibuat dengan skill Codixel (folder `tools/`).

## Phase 2
- Memancing ala Fisch: tahan A lalu lepas untuk melempar (makin jauh makin langka), ketuk tombol "!" berkali-kali,
  lalu tahan A untuk menahan ikan di bar hijau. 12 jenis ikan, 6 tingkat kelangkaan, mutasi, Buku Ikan,
  joran (Bambu/Karbon/Emas) dan umpan di warung Bu Sari
- Rumah dan pohon jadi tembus pandang saat kamu lewat di belakangnya, dan area di belakang rumah bisa dilalui
- Hitbox pemain dikecilkan, pagar dan pohon hanya menghalangi bagian batangnya
- 35 bangunan, 16 NPC dengan dialog, hati persahabatan, dan hadiah (Hint hadiah / Beri hadiah)
- HUD baru bergaya panel oranye: hari, tanggal, jam, uang, energi, banner area
- Misi Phase 2 setelah Phase 1

## Kontrol
- HP: geser kiri layar = joystick, tombol A = aksi (tahan untuk melempar/menarik), tombol garis tiga = menu
- Keyboard: WASD/panah, E/Spasi/Enter = aksi (tahan), Esc/M = menu

## Coba di browser
    npx --yes http-server www -p 8080 -c-1

## Build APK
Push ke GitHub. Workflow `Build APK` jalan otomatis, hasil di Actions > artifact `KampungSagara-APK`.
