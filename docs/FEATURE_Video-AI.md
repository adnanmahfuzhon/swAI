# Fitur Baru: Video AI – Penilaian Otomatis OK/NG dari Rekaman Job

Dokumen serah-terima dari diskusi di claude.ai (Project "SW observation"), 19-12-2026.
Tujuan: Claude Code memahami keputusan yang sudah disepakati sebelum mengubah kode di repo GitHub.

## 1. Latar belakang
Ada usulan agar observer cukup **merekam video 1 job**, lalu AI menilai item check **OK / NG** secara otomatis, sehingga observer tidak perlu klik OK/NG manual satu per satu di checksheet (F-08 Standardize Work, F-09 3M).

## 2. Keputusan yang sudah disepakati (WAJIB diikuti)
| No | Keputusan |
|---|---|
| D-1 | Perekaman dilakukan di **tablet atau web**, **bukan HP**. |
| D-2 | Video direkam **handheld oleh petugas lapangan**, sehingga posisi kamera bisa berubah-ubah. AI harus tahan terhadap posisi/sudut yang tidak tetap. |
| D-3 | Posisi kamera / area rekam didefinisikan **per area kerja job** (pos di conveyor line perakitan mobil), **bukan per item check**. |
| D-4 | Area kerja = **satu pos di conveyor line assembly**; unit mobil bergerak di conveyor. |
| D-5 | **Layar yang sudah ada di DEV tidak boleh didesain ulang.** Gunakan layar & komponen yang sudah ada, hanya **tambahkan bagian baru** untuk Video AI. |

## 3. Titik masuk di aplikasi (usulan)
Fitur menempel pada layar yang sudah ada:
- **Detail SW Observasi (F-06 / FO_1.1.14)** dan **Checksheet SW / 3M (F-08, F-09, F-10 / FO_1.1.16)** → tambah tombol **"Rekam Video AI"** di panel Evidence Video yang sudah ada.
- **Master Checksheet / Master Observation** → tambah setelan **Area Kerja Job** (panduan posisi kamera per job), sesuai D-3.

## 4. Alur (usulan)
1. Observer buka Detail SW dari Main Schedule (Tanggal Berjalan, BR-01).
2. Klik **Rekam Video AI** → kamera tablet/web terbuka dengan **overlay panduan area kerja job** (dari master).
3. Rekam minimal 1 cycle (acuan Takt Time dari Master Checksheet).
4. Upload → status **Analisa AI berjalan**.
5. AI mengembalikan hasil per elemen kerja / item check: **OK / NG / Tidak Terdeteksi**, + **confidence**, + **timestamp** di video sebagai bukti.
6. Hasil masuk ke kolom Hasil checksheet sebagai **saran AI** – observer tetap bisa **override** (konfirmasi manusia sebelum Simpan & Rekam Actual).
7. Simpan & Rekam Actual → NG masuk Summary Temuan (BR-07), video + timestamp jadi Evidence.

## 5. Aturan tambahan (usulan, perlu konfirmasi)
- VA-01: Hasil AI berstatus "Saran AI" sampai dikonfirmasi observer; yang tersimpan adalah hasil final + flag `source = AI | MANUAL | AI_OVERRIDDEN`.
- VA-02: Confidence < ambang (mis. 70%) → hasil "Tidak Terdeteksi", wajib dinilai manual.
- VA-03: Waktu siklus 5X (F-07) dapat diisi otomatis dari video bila cycle terdeteksi (opsional fase 2).
- VA-04: Format video MP4/MOV, batas ukuran mengikuti F-10 (usulan 100 MB).

## 6. Data (usulan tambahan tabel)
- `M_JOB_WORK_AREA` – job_id, pos, panduan area kamera (gambar/overlay), catatan.
- `T_VIDEO_ANALYSIS` – obs_id, video_file, status (UPLOADED/PROCESSING/DONE/FAILED), model_version, started_at, finished_at.
- `T_VIDEO_AI_RESULT` – analysis_id, dtl_id, column, ai_result (OK/NG/UNKNOWN), confidence, ts_start, ts_end, final_result, source.

## 7. Open issues
| No | Pertanyaan | Status |
|---|---|---|
| 1 | Model/layanan AI yang dipakai (cloud vs on-prem)? | Open |
| 2 | Item check mana yang realistis dinilai AI (Urutan Kerja, Key Point mata/tangan/kaki, 3M)? | Open |
| 3 | Ambang confidence & siapa yang boleh override? | Open |
| 4 | Retensi & privasi video operator | Open |

## 8. Instruksi untuk Claude Code
1. Baca `CLAUDE.md`, dokumen ini, dan `docs/FSD_Digital_SW_Observation_v0.1.md`.
2. Pelajari struktur kode repo dulu; jangan ubah layar existing selain menambah bagian Video AI (D-5).
3. Kerjakan di branch baru `feature/video-ai`; buat Pull Request, jangan push langsung ke main.
4. Untuk tahap prototipe, analisa AI boleh **mock** (hasil dummy) dulu agar alur UI bisa dicoba.
