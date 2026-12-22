# Prototipe Video AI – SW Observation (tablet)

Prototipe web alur fitur Video AI, **mengikuti desain Figma "SW Observation · Usulan Design Video AI"** (layar A0–A11, B1–B2, C1–C3).
**Analisa AI masih mock (data dummy)**, belum ada model AI sungguhan.

Coba langsung: https://adnanmahfuzhon.github.io/swAI/

## Cara menjalankan di komputer (Windows, copy-paste)
1. Install Node.js LTS dari https://nodejs.org (sekali saja).
2. Buka Command Prompt, lalu:
   ```
   cd %USERPROFILE%\dev
   git clone https://github.com/adnanmahfuzhon/swAI.git
   cd swAI
   git checkout feature/video-ai
   cd prototype
   npm install
   npm run dev
   ```
3. Buka alamat yang muncul (mis. `http://localhost:5173`) di Chrome. Kamera tablet hanya bisa dibuka lewat `https` atau `localhost`; bila tidak bisa, prototipe otomatis memakai **simulasi kamera**.

`npm run build:single` menghasilkan satu file `dist-single/index.html` yang bisa dibuka langsung.

## Alur yang bisa dicoba
| Layar Figma | Di prototipe |
|---|---|
| A10 Jadwal | Kalender bulan berjalan (Plan / Actual / Overdue, ikon AI kecil untuk Actual dari Video AI). Klik sel kosong = tambah Plan. Baris **Sign TL → GL → SH** bisa diklik berurutan (BR-08). |
| A9 Detail SWO | Klik Plan/Actual. Pilih model, klik tombol kategori **STANDARIZE WORK** / **3M** untuk mengisi check sheet, Safety OK/NG langsung, **Stopwatch** untuk waktu siklus. **Simpan & Rekam Actual** → status Actual + temuan ke Rangkuman. |
| A0 / A7 SWO Check Sheet | Tabel Point Check per elemen (Urutan Kerja / FS / Key Point, Body No., Hasil, Bukti Foto). Panel evidence: **Rekam dengan Video AI** (muncul hanya bila job punya posisi kamera Active + model AI aktif), Pilih file video, Kamera. Setelah analisa: video + timeline elemen per siklus, Hasil terisi usulan AI (chip "AI OK 94%" / "cek manual"), observer tetap memilih OK/NG final, bukti foto NG bisa **Dari video**. |
| A1–A2 Cek Posisi Kamera | Pilih posisi referensi, kecocokan % vs batas 85%, 5 syarat (QR, zona pos, body & operator, tegak, cahaya). Rekam terkunci sampai semua syarat lolos. Simulasi: pakai tombol panah untuk meluruskan kamera. |
| A3 Rekam | REC timer, Cahaya/Stabil, Siklus n dari 5, tombol **Mulai Siklus Baru** saat mobil berikutnya, **Stop Rekam**. Simulasi bisa dipercepat 10×. |
| A4 Ringkasan | Putar ulang, penanda siklus C1–C5 (merah bila > takt), cek kualitas, waktu siklus, Rekam Ulang / Upload & Lanjut. |
| A5–A6 Upload & Proses | Langkah proses + progres. Centang "Simulasikan koneksi putus" untuk layar gagal → **Upload Nanti** (antrian, tampil di Jadwal) / Coba Lagi. |
| A8 Stopwatch 5X | Terisi otomatis dari penanda siklus video (chip "video"), bisa ukur ulang / ubah; rata-rata, fluktuasi, efisiensi, OVER. |
| A11 Rangkuman Temuan SWO | Filter tanggal & status, Member Voice / Countermeasure + Save, Due date, Open/Close, **Evidence → Lihat**: klip video elemen diputar berulang + Video lengkap + frame bukti. |
| B1 Anotasi Video | **Tambah Anotasi** → pilih job → posisi kamera wajib ada (bila belum, isi langsung di sini dan tersimpan ke Master Posisi Kamera) → pilih model & kategori → **rekam** 1 siklus (bukan upload). Penilaian langsung di **list urutan kerja**: tiap poin punya Putar (dari–sampai), Mulai/Selesai di sini, OK/NG per kategori, catatan NG. Alat tandai **tangan kiri/kanan, part, titik tekan** ada di atas video. Status "AI belum bisa dipakai – belum ada pembelajaran" per job & kategori. Tambah siklus (model lain) bila perlu. |
| B2 Review & Validasi Label | Statistik dataset, filter, Valid / Ubah / Tolak, Validasi Terpilih. **Latih ulang** model per job → versi model naik dan dipakai Rekam Video AI berikutnya. |
| C1–C3 Master Posisi Kamera | Daftar posisi, Tambah/Edit 4 langkah (info & zona, cetak QR & stiker, foto referensi + tandai zona, uji kamera & aktifkan), Ambil Foto Referensi dari tablet, nonaktifkan (posisi yang sudah dipakai tidak bisa dihapus). |

Isian check sheet **tidak wajib**: saat Simpan, aplikasi hanya mengingatkan isian yang masih kosong (Lengkapi Dulu / Tetap Simpan).
Konfirmasi observer atas usulan AI otomatis jadi data latih: yang sama dengan AI langsung jadi label valid, yang berbeda masuk antrian Review (usulan, AN-04).
Semua data (termasuk video di IndexedDB) tersimpan di browser. **Keluar Aplikasi** / ikon info = reset ke data contoh.

## Batasan / asumsi (usulan)
- Analisa AI dummy (`analyze` di `src/ai.js`), kecocokan posisi kamera memakai perbandingan gambar sederhana (`src/sim.js`), bukan deteksi QR/objek sungguhan.
- Layar existing DEV (Jadwal, Detail SWO, Check Sheet, Rangkuman, Poin Prioritas) dibuat ulang dari desain Figma, bukan kode DEV.
- Tidak ada backend/login; menu **Training AI** di header adalah usulan akses ke B1/B2/C1.

## Struktur kode
| File | Isi |
|---|---|
| `src/App.jsx` | Navigasi & state (tersimpan di localStorage) |
| `src/Jadwal.jsx` | A10 Jadwal + A9 Detail SWO |
| `src/CheckSheet.jsx` | A0/A7 SWO Check Sheet (SW & 3M) |
| `src/Evidence.jsx` | Panel video + timeline elemen, ambil frame bukti |
| `src/Stopwatch.jsx` | A8 Stopwatch 5X |
| `src/VideoFlow.jsx` | A1–A6 Cek Posisi, Rekam, Ringkasan, Upload |
| `src/Rangkuman.jsx` | A11 Rangkuman Temuan SWO |
| `src/Anotasi.jsx` | B1 Anotasi Video |
| `src/Review.jsx` | B2 Review & Validasi Label + latih ulang model |
| `src/PosisiKamera.jsx` | C1–C3 Master Posisi Kamera |
| `src/Prioritas.jsx` | Poin Prioritas (DEV, contoh) |
| `src/cam.jsx` | Kamera tablet / simulasi, perekam, pemutar video |
| `src/ai.js` | Mock analisa AI, siklus, statistik stopwatch, template latih |
| `src/obs.js` | Validasi check sheet, temuan, umpan balik data latih |
| `src/sim.js` | Adegan simulasi & perbandingan gambar |
| `src/data.js` | Data contoh |
| `src/ui.jsx`, `src/store.js`, `src/PhotoInput.jsx` | Komponen UI, penyimpanan, upload foto |

## Skeleton operator (YOLO26n-pose) – usulan
- Di layar Anotasi, tombol **Skeleton** di atas video menjalankan YOLO26n-pose (Ultralytics, diekspor ke ONNX: `public/models/yolo26n-pose.onnx`) langsung di browser lewat onnxruntime-web.
- Model memberi 17 titik tubuh COCO (sampai pergelangan, tanpa jari).
- Tiap poin urutan kerja punya 1 **area kerja** + pilihan tangan wajib (kedua / kanan / kiri / salah satu). **Cek tangan otomatis** mengambil frame tiap ±0,25 dtk di rentang poin: tangan di area ≥ 0,5 dtk → OK, tidak → NG (Urutan Kerja), pergelangan tidak terlihat → "Perlu dicek". Area diperbesar 5% karena pose hanya sampai pergelangan (semua angka usulan).
- Yang sudah nyata: deteksi skeleton & cek area di layar anotasi. Yang masih simulasi: hasil AI saat observasi (Rekam dengan Video AI) dan pelatihan model.
- Lisensi: YOLO26 berlisensi AGPL-3.0. Untuk dipakai sebagai aplikasi internal perusahaan perlu Ultralytics Enterprise License (https://www.ultralytics.com/license).
