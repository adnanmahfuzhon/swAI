# CLAUDE.md – SW Observation (AM053)

Dipindahkan dari claude.ai Project "SW observation" pada 19-12-2026.

> **WAJIB baca `HANDOFF.md` dulu** – ringkasan semua diskusi & keputusan dari claude.ai (Claude Code tidak bisa membaca chat itu).

## Konteks
- Project: **Digital SW Observation (AM053)** – aplikasi observasi Standardized Work (SW) & 3M (Muri, Mura, Muda) di lini produksi Assy (Final 1,2 & Final 3 Line, Assembly Area #2 Sec).
- Owner: Adnan (system analyst / project owner, tidak coding sendiri).
- Prototipe: https://sw-observation.ai.studio (Google AI Studio).
- Dokumen utama: `docs/FSD_Digital_SW_Observation_v0.1.md` (FSD v0.1). Selalu jadikan FSD ini acuan; update versi & riwayat revisi bila ada perubahan.

## Struktur folder
| Folder | Isi |
|---|---|
| `docs/` | FSD v0.1, Matriks Otorisasi, Index UISS, BCT keputusan terbuka, instruksi project asli |
| `uiss/` | 11 file UISS Excel `DR_1.1.x` (sheet GD/SF/SL/ID/OD/EC/EX) |
| `st-script/` | 4 System Test script (1.1.13, 1.1.14, 1.1.16, 1.1.20) |
| `bct/` | `bct matrix.xlsx` (dasar 23 Test Script BCT 1.1.1–1.8.2) |

Catatan: nomor file UISS 1.1.17/1.1.18/1.1.19 tidak sesuai isi FO – lihat `docs/UISS-index.md`.

## Cara kerja Claude di project ini
1. Jawab dalam **Bahasa Indonesia**, singkat dan langsung.
2. Output harus siap pakai: file Word (FSD/UISS), Excel (UISS, function list, test script), atau PPT (update progres) – bukan sekadar teks.
3. Sebelum menulis spesifikasi, cek FSD dan (bila diminta) buka prototipe untuk validasi layar terbaru.
4. Gunakan ID fungsi FSD (F-01 s/d F-14) dan Business Rule (BR-01 s/d BR-13) sebagai referensi silang.
5. Format UISS mengikuti template Excel (sheet GD/SF/SL/ID/OD/EC/EX), penamaan mis. `DR_1.1.3 Master Checksheet Observation`.
6. Tandai asumsi sebagai **(usulan)** dan masukkan pertanyaan terbuka ke tabel Open Issues.
7. Video walkthrough "SWO video" belum dianalisa — bila tersedia, validasi ulang Bab 2, 5, 6 FSD.
8. Hak akses ikuti `docs/Otorisasi_SW_Observation.md` (permission `MODULE.ACTION`, data scope wajib di query backend).

## Ringkasan domain
- **Role**: SH (My/Group/Team Activity, master penuh), GL (My/Team, input master), TL (My Activity saja; Master Observation view only), DpH (feedback temuan).
- **Alur**: Master Checksheet (+Qualias) → Master Schedule → Buat Schedule (Plan) → Main Schedule → Detail SW (Standardize Work + 3M + Stopwatch 5X) → Simpan Actual → Summary Temuan (countermeasure, due date, bukti, feedback SH/DpH) → Sign TL/GL/SH.
- **Priority Point**: notifikasi dari Henkaten, Quadrant, QIS, Nutrunner Torque, Poka-Yoke, Andon, Safety System → tombol "Lakukan SWO".
- **Stopwatch 5X**: rata-rata = Σ/5, fluktuasi = max−min, efisiensi = takt ÷ rata-rata, OVER bila rata-rata > takt.
- **Istilah**: TSKK, TSK, EIS/SOP (Qualias), Rank SERA, Variant, BIRA (NG yang dicatat untuk follow-up).
