# Aset dan dependency

- `public/assets/ghaffi-mascot.png`: disalin tanpa perubahan dari lampiran pengguna, hanya untuk trial keluarga. Tidak ada izin publikasi pihak ketiga yang diasumsikan.
- `src/components/Art.tsx`: ilustrasi SVG lokal dibuat untuk aplikasi ini.
- Font memakai fallback sistem, tanpa unduhan font.
- Dependency React, React DOM, Vite, TypeScript, Vitest, jsdom mengikuti lisensi masing-masing paket. Bundle produksi menyertakan lisensi React yang dipertahankan bundler. Source/lockfile disertakan agar versi dapat direproduksi.

- `public/videos/*.mp4` dan `*.jpg`: animasi ilustrasi edukasi lokal dari `scripts/generate-videos.py`, tanpa footage pihak ketiga atau rekaman suara. Font DejaVu dipakai saat render aset, tidak diunduh browser.
- `public/photos/*.webp`: foto nyata dari Wikimedia Commons dan Openverse, hanya lisensi bebas (domain publik, CC0, CC BY, CC BY-SA), dipotong persegi 640px dan dikonversi ke WebP. Judul, fotografer, lisensi dan tautan sumber tiap foto ada di `public/photos/credits.json` dan halaman `public/photos/credits.html` (ditautkan dari footer aplikasi). Dibuat ulang dengan `scripts/build-photos.py`; kandidat dicari dengan `scripts/fetch-photo-*.py`.
- `src/components/Art.tsx`: ilustrasi SVG tetap dipakai untuk menu, dekorasi, huruf, angka, warna dan bentuk.
- `src/assets/fonts/baloo2-*.woff2`: font Baloo 2 (Copyright 2019 The Baloo 2 Project Authors), lisensi SIL Open Font License 1.1; teks lisensi di `public/assets/fonts/OFL.txt`. Di-bundle lokal agar tampilan tetap sama saat offline.
- `src/components/Scene.tsx`: ilustrasi adegan SVG (dunia, lagu, video, cerita, stiker) dibuat khusus untuk aplikasi ini.
