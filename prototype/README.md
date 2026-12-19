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

## Alur yang bisa dicoba (semua tombol berfungsi)
1. **Main Schedule**: daftar job Tanggal Berjalan (status Plan / Actual) → **Lakukan SWO**.
2. **Detail SW Observasi** (F-06): pilih model, buka checksheet SW / 3M, **Input Waktu Siklus (5X)** (stopwatch Start/Stop per siklus atau ketik detik; rata-rata, fluktuasi, efisiensi, OVER otomatis), **Evidence Video** (Pilih file video / Kamera).
3. **Rekam Video AI** (BARU): kamera tablet + overlay area kerja job (kotak pos conveyor, unit, zona operator, arah conveyor, gambar referensi samar), indikator area terdeteksi, progress 1 cycle vs Takt Time. Bisa juga **Pilih file video** (MP4/MOV/WebM, maks 100 MB – VA-04). Bila kamera tidak tersedia, otomatis **simulasi kamera**.
4. **Analisa AI berjalan** (mock ±4 detik), lalu **Hasil Analisa Video AI**: per elemen kerja × kolom (Urutan Kerja, FS, Key Point mata/tangan/kaki, Muri, Mura, Muda) → OK / NG / Tidak Terdeteksi + confidence + timestamp (klik untuk loncat ke video). Ambang confidence bisa digeser (VA-02, default 70%).
5. **Override** observer per sel (OK / NG / kembalikan ke saran AI). NG wajib detail (SW: teks, 3M: pilihan temuan) dan bisa diberi **bukti foto** (upload atau **ambil frame video** di timestamp temuan).
6. **Terapkan ke Checksheet** → hasil masuk Detail SW & checksheet F-08/F-09 dengan badge sumber `AI` / `Override` / `Manual` (VA-01). Sel Tidak Terdeteksi ditandai "nilai manual".
7. **Simpan & Rekam Actual**: ditolak bila masih ada sel Tidak Terdeteksi (VA-02) atau NG tanpa detail (BR-05). Bila lolos: status jadwal → Actual, temuan NG + Over Cycle masuk **Summary Temuan** (BR-07) dengan sumber, foto dan potongan video.
8. **Summary Temuan**: filter Open / Close, isi Countermeasure, Due Date, Bukti Improvement, Feedback SH/DpH; **Close** hanya bila countermeasure & bukti ada; bisa dibuka lagi.
9. **Anotasi Video AI** (BARU): upload / pilih rekaman, tandai Mulai–Selesai tiap elemen kerja (tombol atau bagi rata otomatis) dan label OK/NG per item check, simpan Draft/Final. Minimal 3 anotasi Final → **Latih Model** per job. Video AI memakai model ini (segmen elemen dari template anotasi, confidence lebih tinggi). Hasil yang dikonfirmasi observer otomatis jadi anotasi *Feedback observer*.
10. **Master Area Kerja Job** (BARU, D-3): pos, arah conveyor, sisi operator, kotak area, catatan posisi kamera, gambar referensi.
11. Semua data (termasuk video, di IndexedDB) **tersimpan di browser** dan tetap ada setelah refresh. Tombol **Reset data** di kanan atas mengosongkan semuanya.

## Batasan / asumsi (usulan)
- **Analisa AI masih dummy** (`mockAnalyze` di `src/data.js`): hasil acak tapi tetap per job/model/percobaan, belum membaca isi video. Tempat menyambungkan model AI sungguhan: ganti `mockAnalyze` dengan panggilan API (lihat Open Issue no. 1 di FEATURE_Video-AI.md).
- Layar existing (Main Schedule, Detail SW, Checksheet, Stopwatch 5X, Summary) disusun dari FSD v0.1, **belum dari screenshot layar DEV**. Bagian baru ditandai badge ungu **BARU**.
- Tidak ada backend/login; data hanya di browser yang dipakai.

## Struktur kode
| File | Isi |
|---|---|
| `src/App.jsx` | Navigasi, alur Video AI, validasi Simpan & Rekam Actual |
| `src/MainSchedule.jsx` | Main Schedule (Plan / Actual) |
| `src/DetailSW.jsx` | Detail SW Observasi + blok Video AI |
| `src/Stopwatch.jsx` | Stopwatch 5X (F-07) |
| `src/Summary.jsx` | Summary Temuan & tindak lanjut |
| `src/Annotation.jsx` | Anotasi Video AI (editor segmen & label) + Latih Model |
| `src/PhotoInput.jsx` | Upload bukti foto (kompres otomatis) |
| `src/store.js` | Simpan data (localStorage) & video (IndexedDB), ambil frame video |
| `src/CameraModal.jsx` | Kamera / simulasi, rekam, pilih file |
| `src/Overlay.jsx` | Overlay panduan area kerja job |
| `src/Analysis.jsx` | Status analisa (mock) |
| `src/AiResult.jsx` | Hasil AI, confidence, timestamp, override |
| `src/Checksheet.jsx` | Checksheet F-08 / F-09 + badge sumber |
| `src/MasterArea.jsx` | Master Area Kerja Job |
| `src/data.js` | Data dummy & mock AI |
| `src/logic.js` | Aturan VA-01, VA-02, turunan hasil item |
