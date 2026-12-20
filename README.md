# Kampung Sagara - Phase 1

Game life-simulation pixel art desa pesisir Indonesia (HTML5 canvas + Capacitor, build APK lewat GitHub Actions).

## Isi Phase 1
- Menu utama dengan logo, simpan/lanjut otomatis
- Desa pesisir: rumah, warung Bu Sari, dermaga, kebun, pantai
- Memancing (mini-game timing), bertani jagung (cangkul, tanam, siram, panen)
- Jual hasil di warung, beli benih/kopi/nasi bungkus
- Energi, siklus hari-malam, tidur untuk ganti hari
- Rangkaian misi tutorial (6 misi) lalu Phase 1 selesai

## Kontrol
- HP: geser di sisi kiri layar (joystick), tombol A di kanan bawah, tombol garis tiga untuk menu
- Keyboard: WASD/panah, E/Spasi/Enter = aksi, Esc/M = menu

## Coba di browser
    npx --yes http-server www -p 8080 -c-1

## Build APK
Push ke GitHub, workflow `Build APK` jalan otomatis. APK ada di Actions > artifact `KampungSagara-APK`.
