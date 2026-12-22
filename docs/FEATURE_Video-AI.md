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

## 9. Tambahan 19-12-2026: Anotasi Video sebagai data latih AI (usulan)
Permintaan Adnan: AI dinilai dari **inputan anotasi**. Rancangan di prototipe (`prototype/src/Annotation.jsx`):
| No | Aturan (usulan) |
|---|---|
| AN-01 | Menu **Anotasi Video AI** (SH/GL): upload video 1 cycle job atau pilih rekaman observasi, lalu tandai **Mulai–Selesai tiap elemen kerja** dan label **OK/NG per item check** (Urutan Kerja, FS, Key Point mata/tangan/kaki, Muri, Mura, Muda). Simpan Draft / Final. |
| AN-02 | Model AI per **job × model kendaraan**. Cukup **1 anotasi (1 siklus)** yang disetujui GL/SH; anotasi itu menjadi **master** dan AI langsung dilatih otomatis (tanpa tombol Latih). Tiap job × model hanya punya 1 master aktif; anotasi baru yang disetujui menggantikan master lama setelah konfirmasi, master lama disimpan sebagai riwayat. Koreksi observer hanya menambah data latih, tidak mengganti master. (revisi 22-12-2026, usulan Adnan) |
| AN-03 | Tanpa model terlatih, Video AI tetap jalan tetapi confidence rendah (banyak "Tidak Terdeteksi") dan segmen elemen dibagi rata. |
| AN-04 | Dengan model, segmen waktu elemen di video mengikuti **template anotasi**, dan pola NG di anotasi menjadi acuan penilaian. |
| AN-05 | Hasil AI yang dikonfirmasi observer (Terapkan ke Checksheet, termasuk override) otomatis tersimpan sebagai anotasi **Feedback observer** → dipakai saat **Latih Ulang**. |

Tabel tambahan (usulan): `T_VIDEO_ANNOTATION` (id, job_id, model, video_file, source MANUAL/FEEDBACK, status DRAFT/FINAL, created_by), `T_VIDEO_ANNOTATION_SEG` (annotation_id, element_no, ts_start, ts_end, label per kolom), `M_AI_MODEL` (job_id, version, n_annotation, accuracy, trained_at).

Open issues tambahan: (5) siapa yang boleh membuat anotasi & melatih model, (6) jumlah minimal anotasi per job/model kendaraan, (7) apakah anotasi dari feedback observer perlu di-review SH sebelum dipakai latih.
