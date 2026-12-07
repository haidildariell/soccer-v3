# Derbi Senja v3

Game sepak bola 5v5 + kiper: **Garuda Senja** (merah-emas) vs **Komodo Biru** (biru-putih) di Stadion Senja. Bangun serangan dengan operan dan operan terobosan, tekan balik saat kehilangan bola, sprint pakai stamina, tembak yang terangkat ke pojok gawang, dan rayakan gol bersama crowd — sampai peluit akhir 90 menit.

Entri untuk bounty [Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600) di make.fun.

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600/haidildariell/soccer-v3/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600/haidildariell/soccer-v3/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

## Cara main

- **WASD / panah** — gerakkan pemain yang dikontrol (cincin kuning); kontrol mengikuti pembawa bola Garuda
- **Klik mouse** — operan ke rekan searah klik
- **Q** — operan terobosan ke ruang di depan
- **Spasi** — tembak ke pojok gawang (bola terangkat; stamina penuh = tembakan lebih keras)
- **Shift** — sprint (menguras stamina, pulih saat jalan; bar stamina ada di scoreboard dan di bawah pemain)
- **Tab / L** — ganti pemain yang dikontrol ke rekan terdekat dari bola
- **Enter** — kickoff dari layar judul · **R** — main lagi setelah peluit akhir

Lawan menekan pembawa bola berdua, rekan membuka jalur operan dan lari menusuk, kiper menjaga garis dan menukik menepis tembakan. Gol memicu banner GOL, confetti, dan sorakan crowd. Semua suara sintetis WebAudio (tendangan, peluit, crowd), tanpa file eksternal dan tanpa jaringan.

## Yang baru di v3

- Pemain bergambar kostum penuh: baju bergaris klub, celana, nomor, penanda arah, bayangan tanah — bukan lagi lingkaran polos
- Bola dengan tinggi (z): tembakan naik dan jatuh dengan bayangan tanah yang menyusut, plus jejak kecepatan saat bola melaju — operan yang berjalan dan tembakan yang terangkat terbaca di screenshot
- Adegan screenshot baru: operan yang sedang berjalan ke pelari di sepertiga akhir, dan panel peluit akhir berisi statistik pertandingan (tembakan & operan)
- Kontrol tambahan: operan terobosan (Q) dan ganti pemain (Tab), bar stamina di scoreboard

## Screenshot deterministik

Buka dengan `?shot=cover|attack|goal|fulltime` untuk frame kickoff, serangan dengan operan berjalan, perayaan gol, dan panel hasil akhir. Keempatnya render asli dari kode game yang sama, dipentaskan di `game/src/shots.js`.

## Jalankan

```sh
node serve.ts        # http://localhost:8080/
MAKEFUN_OUTPUT_DIR=out node main.ts   # tulis game/ + screenshots/ + dossier.json
```

Game statis murni (canvas 2D, modul ES, tanpa library luar, tanpa request jaringan). Struktur sumber: `game/src/` dipecah per tugas — `config` konstanta, `world` state pertandingan, `physics` gerak & bola, `ai` keputusan pemain, `input` kontrol manusia, `render` semua gambar, `audio` suara sintetis, `shots` adegan screenshot, `main` loop & fase.
