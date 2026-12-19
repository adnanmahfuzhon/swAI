# HANDOFF – Ringkasan Diskusi AI (claude.ai → Claude Code)

Tanggal serah terima: 19-12-2026 · Owner: Adnan (system analyst, tidak coding sendiri)
Sumber: semua diskusi di Project claude.ai "SW observation" (Okt–Des 2026).
Claude Code: **baca file ini + `CLAUDE.md` sebelum mengerjakan apa pun.**

---

## 1. Status project saat ini
| Area | Status |
|---|---|
| Prototipe | Google AI Studio: https://sw-observation.ai.studio |
| Aplikasi DEV (sudah dikembangkan vendor) | mfg-connectivity-dev.toyota.co.id (Manufacturing Connectivity Platform) → menu **SWObservation** → masukkan **noreg** untuk bertindak sebagai role (user uji: DpH, SH Red, GL Final Red, TL Red) |
| FSD | v0.1 draft (`docs/FSD_Digital_SW_Observation_v0.1.md`), aslinya Word |
| UISS | 11 file `uiss/DR_1.1.x` (ada salah nomor, lihat `docs/UISS-index.md`) |
| ST Script | 4 file `st-script/` (1.1.13, 1.1.14, 1.1.16, 1.1.20), format reuse dari ST Sparepart Module |
| BCT | 23 test script (1.1.1–1.8.2) dibuat 14-12-2026, format NVCS "Test Script BCT"; dasar `bct/bct matrix.xlsx`; keputusan terbuka di `docs/BCT-keputusan-terbuka.md` |
| Otorisasi | Matriks role × permission + seed SQL (`docs/Otorisasi_SW_Observation.md`) |
| Manual book | Figma file **"SW-Observation"**, page **"manual book"**, gaya mengikuti manual book Sparepart Modul; harus sesuai layar DEV |
| Topologi | Diagram DEV/PROD mengikuti template Henkaten/MACO |
| User trial | Peserta login ke DEV pakai akun & noreg masing-masing |
| GitHub | **Belum ada repo.** Akan dibuat untuk fitur baru Video AI |

## 2. Keputusan desain yang sudah final
1. **Master SW Observation (1.1, master level-1) BERBEDA dengan Master Checksheet Observation (1.2).** Jangan menyebut Master SW Observation sebagai "checksheet".
2. Item master checksheet diambil dari **Henkaten** lewat tombol **"Cari / Sync Qualias"** – hanya daftar job + nomor dokumen EIS.
3. **PDF EIS diupload di SWO sebagai master sendiri** (bukan ditarik dari Qualias).
4. Area yang boleh di-set master data oleh user **dibatasi role/area dari HR Portal**.
5. TL di Master Observation (1.1.1) **hanya VIEW** (confirmed 16-12-2026).
6. Untuk desain fitur baru: **layar yang sudah ada di DEV tidak boleh didesain ulang / dikarang** – pakai layar DEV apa adanya, hanya tambahkan bagian baru.

## 3. Fitur baru yang sedang dikerjakan: Video AI
Detail lengkap: `docs/FEATURE_Video-AI.md`. Ringkasnya:
- Observer merekam video 1 job → AI menilai item check OK/NG otomatis.
- Rekam di **tablet atau web, bukan HP**; **handheld** oleh petugas lapangan (posisi kamera berubah-ubah).
- Area rekam/posisi kamera didefinisikan **per area kerja job**, bukan per item check.
- Area kerja = **pos di conveyor line perakitan mobil**.
- Diminta juga: desain UI sebagai page baru di Figma "SW-Observation" dan **addendum FSD (Word)** untuk Video AI.

## 4. Masih terbuka (belum diputuskan)
- Konflik role BCT matrix vs UISS (lihat `docs/BCT-keputusan-terbuka.md` bagian A).
- Satuan Tack Time (2.5 di master vs 60 s di stopwatch).
- Lingkup DpH, siapa boleh ganti Tanggal Berjalan, `SUM.CLOSE` untuk DpH, QD Engineer jadi role ke-5? (Otorisasi bagian 6).
- UISS belum ada: Critical POS / Priority Point (F-13), Viewer EIS/SOP, Header/Login (F-14).
- Video AI: model AI (cloud/on-prem), item check yang realistis dinilai AI, ambang confidence, retensi video.

## 5. Langkah berikutnya
1. Buat repo GitHub private `sw-observation-video-ai` dari folder ini (`git init` → `gh repo create`).
2. Buat prototipe web Video AI (tampilan tablet), analisa AI pakai **data dummy**.
3. Tampilan ikut layar DEV → acuan: screenshot di folder `screenshots/` (Adnan akan menaruhnya) atau Figma manual book.
4. Kerja di branch `feature/video-ai`, lewat Pull Request.

## 6. Cara kerja dengan Adnan
- Bahasa Indonesia, singkat, langsung.
- Output siap pakai (file Word/Excel/PPT, kode jalan), bukan sekadar penjelasan.
- Asumsi ditandai **(usulan)**, pertanyaan masuk tabel Open Issues.
- Adnan bukan programmer: jelaskan langkah teknis (install, perintah) secara copy-paste.
