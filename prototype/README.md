# Prototipe Video AI – SW Observation (tablet)

Prototipe web untuk mencoba alur fitur Video AI. **Analisa AI masih mock (data dummy)**, tidak ada model AI sungguhan.

## Cara menjalankan (Windows, copy-paste)
1. Install Node.js LTS dari https://nodejs.org (sekali saja).
2. Buka Command Prompt, lalu:
   ```
   cd %USERPROFILE%\dev
   git clone https://github.com/adnanmahfuzhon/sw-observation-video-ai.git
   cd sw-observation-video-ai
   git checkout feature/video-ai
   cd prototype
   npm install
   npm run dev
   ```
3. Buka alamat yang muncul (mis. `http://localhost:5173`) di Chrome. Untuk tablet di jaringan yang sama, buka alamat `Network:`.
   Catatan: kamera tablet hanya bisa dibuka lewat `https` atau `localhost`; bila tidak bisa, prototipe otomatis memakai **simulasi kamera**.

`npm run build:single` menghasilkan satu file `dist-single/index.html` yang bisa dibuka langsung.

## Alur yang bisa dicoba
1. **Detail SW Observasi** (layar existing F-06) → panel Evidence Video → tombol **Rekam Video AI** (BARU).
2. **Kamera + overlay area kerja job**: kotak pos conveyor, posisi unit, zona operator, arah conveyor, indikator "area kerja terdeteksi" (handheld, D-2), progress 1 cycle vs Takt Time. Bisa juga **Pilih file video** (MP4/MOV).
3. **Analisa AI berjalan** (mock ±4 detik).
4. **Hasil Analisa Video AI**: per elemen kerja × kolom (Urutan Kerja, FS, Key Point mata/tangan/kaki, Muri, Mura, Muda) → OK / NG / Tidak Terdeteksi + confidence + timestamp (klik untuk loncat ke video). Ambang confidence bisa digeser (VA-02, default 70%). Ketuk sel untuk **override** OK/NG; NG wajib detail (SW: teks, 3M: pilihan temuan).
5. **Terapkan ke Checksheet** → hasil masuk ke Detail SW & checksheet F-08/F-09 dengan badge sumber `AI` / `Override` / `Manual` (VA-01).
6. **Simpan & Rekam Actual** ditolak bila masih ada sel Tidak Terdeteksi (VA-02) atau NG tanpa detail (BR-05); bila lolos, temuan masuk Summary dengan sumbernya (BR-07).
7. Menu **Master › Area Kerja Job** (BARU, D-3): atur pos, arah conveyor, sisi operator, kotak area & catatan posisi kamera per job.

## Batasan / asumsi (usulan)
- Layar existing (Detail SW, Checksheet, Stopwatch 5X) disusun dari FSD v0.1, **belum dari screenshot layar DEV**. Bagian baru ditandai badge ungu **BARU**.
- Data job, elemen kerja, operator dan hasil AI adalah dummy (`src/data.js`, fungsi `mockAnalyze`).
- VA-03 (isi Stopwatch 5X dari video) hanya ditampilkan sebagai estimasi, belum mengisi F-07.
- Tidak ada backend; data hilang saat halaman di-refresh.

## Struktur kode
| File | Isi |
|---|---|
| `src/App.jsx` | Detail SW Observasi, alur, validasi simpan |
| `src/CameraModal.jsx` | Kamera / simulasi, rekam, pilih file |
| `src/Overlay.jsx` | Overlay panduan area kerja job |
| `src/Analysis.jsx` | Status analisa (mock) |
| `src/AiResult.jsx` | Hasil AI, confidence, timestamp, override |
| `src/Checksheet.jsx` | Checksheet F-08 / F-09 + badge sumber |
| `src/MasterArea.jsx` | Master Area Kerja Job |
| `src/data.js` | Data dummy & mock AI |
| `src/logic.js` | Aturan VA-01, VA-02, turunan hasil item |
