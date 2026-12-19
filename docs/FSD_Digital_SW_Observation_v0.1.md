**FUNCTIONAL SPECIFICATION DOCUMENT**

**Digital SW Observation (SW Observasi)**

Project Code: AM053

| **Item**      | **Keterangan**                                                |
|---------------|---------------------------------------------------------------|
| Nama Dokumen  | FSD – Digital SW Observation                                  |
| Versi         | 0.1 (Draft)                                                   |
| Tanggal       | 8 November 2026                                               |
| Disusun oleh  | Adnan (Project Owner) – draft dibantu Claude                  |
| Basis Analisa | Prototipe https://sw-observation.ai.studio (Google AI Studio) |
| Status        | Draft untuk review user (SH / GL / TL) & DpH                  |

# Riwayat Revisi

| **Versi** | **Tanggal** | **Diubah oleh** | **Keterangan**                               |
|-----------|-------------|-----------------|----------------------------------------------|
| 0.1       | 08-11-2026  | Adnan           | Draft awal berdasarkan penelusuran prototipe |

# 1. Pendahuluan

## 1.1 Tujuan Dokumen

Dokumen ini mendefinisikan kebutuhan fungsional aplikasi Digital SW Observation, yaitu aplikasi untuk merencanakan, melaksanakan, merekam, dan menindaklanjuti observasi Standardized Work (SW) dan 3M (Muri, Mura, Muda) di lini produksi. Dokumen menjadi acuan bagi developer, QA/tester, dan user key (SH, GL, TL) dalam pengembangan dan UAT.

## 1.2 Latar Belakang

- Observasi SW saat ini dilakukan manual dengan checksheet kertas; TL/GL mencocokkan urutan kerja operator dengan SOP kertas.
- Pengukuran waktu siklus dengan stopwatch dicatat manual sehingga rata-rata, fluktuasi dan efisiensi tidak terhitung otomatis.
- Temuan (NG) sulit ditelusuri status tindak lanjutnya (countermeasure, due date, bukti improvement, feedback atasan).
- Prioritas pos yang perlu diobservasi belum terhubung dengan notifikasi dari sistem lain (Henkaten, QIS, Andon, dll).

## 1.3 Ruang Lingkup

**In-Scope**
- Master Checksheet Observation per Job/Model/Bulan
- Sinkronisasi item check dari Qualias (EIS/SOP)
- Master Schedule bulanan & Buat Schedule (Plan)
- Main Schedule SW (My/Group/Team Activity) & Sign
- Detail SW Observasi + Pengukuran Waktu Siklus 5X
- Checksheet format Standardize Work & format 3M
- Evidence video & foto
- Summary Temuan SW & tindak lanjut
- Priority Point (trigger observasi dari sistem lain)
- Hak akses berbasis role (SH, GL, TL)

**Out-of-Scope (fase ini)**
- Pembuatan/edit dokumen TSKK, TSK, EIS/SOP (tetap di sistem sumber/Qualias)
- Payroll/penilaian kinerja operator
- Analitik lanjutan (dashboard tren lintas plant)
- Aplikasi mobile native (prototipe berbasis web responsif)

## 1.4 Referensi

- Prototipe aplikasi: https://sw-observation.ai.studio
- Dokumen UISS per fungsi (template Excel, sheet GD/SF/SL/ID/OD/EC/EX), mis. DR_1.1.3 Master Checksheet Observation
- Video walkthrough "SWO video" (lihat catatan di Bab 12 – belum dapat dianalisa pada draft ini)

## 1.5 Istilah & Singkatan

| **Istilah**           | **Definisi** |
|-----------------------|--------------|
| SW / SWO              | Standardized Work / SW Observation – observasi kepatuhan operator terhadap standar kerja |
| TSKK                  | Tata Standar Kerja Khusus – dokumen visual Work Area, Action, Important Point, Safety Point |
| TSK                   | Tabel Standart Kerja – layout stasiun, urutan proses, jalur langkah operator, WIP, waktu manual/auto/jalan |
| EIS / SOP             | Element Instruction Sheet / Standard Operating Procedure – sumber item check (dari Qualias) |
| Qualias               | Sistem sumber dokumen EIS/SOP (single source of truth) |
| 3M                    | Muri (beban berlebih), Mura (variasi/ketidakstabilan), Muda (pemborosan) |
| Rank (SERA)           | Klasifikasi tingkat kepentingan elemen kerja (mis. S, A) dari Qualias |
| Variant               | Varian kendaraan yang berlaku untuk elemen kerja (ALL, RHD, LHD, dll) |
| Takt Time / Tack Time | Waktu standar per unit (detik) sebagai pembanding waktu siklus |
| Kata Kerja            | Verb elemen kerja (CHECK, PICK UP, REMOVE, FIT, CONNECT, dll) |
| Observer              | Pelaksana observasi (SH/GL/TL) |
| Observee              | Operator/member yang diobservasi |
| SH / GL / TL          | Section Head / Group Leader / Team Leader |
| DpH                   | Department Head |
| Plan / Actual         | Jadwal rencana observasi / observasi yang telah dilaksanakan & disimpan |
| Tanggal Berjalan      | Tanggal transaksi aktif (ditandai border hijau) yang boleh diisi Actual |
| BIRA                  | Temuan NG yang telah dicatat untuk ditindaklanjuti |

# 2. Gambaran Umum Sistem

## 2.1 Alur Proses Bisnis (End-to-End)

1. SH/GL membuat Master Checksheet Observation per Divisi–Dept–Section–Line–Job–Model–Bulan, termasuk Tack Time, upload TSKK & TSK, dan menarik item check (elemen kerja) dari Qualias.
2. SH/GL membuat Master Schedule bulanan (periode, target observasi, daftar observer), lalu "Buat Schedule": menambah baris kegiatan (Line, Job, Observer, Shift) dan klik tanggal untuk menandai Plan.
3. Observer membuka Main Schedule SW, memilih Tanggal Berjalan, dan klik plan di baris jadwalnya untuk membuka Detail SW Observasi.
4. Observer mengisi Detail SW: model kendaraan, hasil per item check, mengukur waktu siklus 5X dengan stopwatch, dan membuka checksheet detail (format Standardize Work atau 3M) per elemen kerja termasuk evidence video/foto.
5. Observer klik "Simpan & Rekam Actual" → status jadwal menjadi Actual, temuan NG otomatis masuk ke Summary Temuan SW (status Open).
6. Tindak lanjut di Summary Temuan: member voice, countermeasure, due date, bukti improvement, lalu feedback SH dan DpH; status diubah menjadi Close.
7. Atasan melakukan Sign (TL/GL/SH sesuai hierarki) pada kolom tanggal yang sudah Actual.
8. Paralel: Priority Point menampilkan notifikasi kritikal dari sistem lain; user dapat klik "Lakukan SWO" untuk langsung membuat observasi pada pos terkait.

## 2.2 Struktur Menu

| **Menu** | **Sub Menu / Halaman** | **Fungsi** |
|---|---|---|
| Master | Master Checksheet Observation | F-01, F-02 |
| Master | Master Schedule | F-03, F-04 |
| Main Schedule SW | Main Schedule (My / Group / Team Activity) | F-05 |
| (dari Main Schedule / Priority Point) | Detail SW Observasi (popup) | F-06, F-07 |
| (dari Detail SW) | SW Observasi Checksheet – Standardize Work / 3M | F-08, F-09, F-10, F-11 |
| Summary (badge jumlah Open) | Summary Temuan SW | F-12 |
| Priority Point | Priority Point | F-13 |
| Header | Info user, tanggal-jam, bahasa, ganti role | F-14 |

# 3. Role & Hak Akses

Aplikasi mengenal 3 role observer utama ditambah DpH sebagai pemberi feedback. Hak akses ditentukan oleh role dan area (Line/Sub Line/Pos) yang melekat pada user.

| **Fitur** | **SH** | **GL** | **TL** | **DpH\*** |
|---|---|---|---|---|
| Master Checksheet Observation (CRUD, aktif/nonaktif) | Penuh | Input/Edit | – | View |
| Master Schedule & Buat Schedule | Penuh | Input/Edit | – | View |
| Main Schedule – My Activity | Ya | Ya | Ya | – |
| Main Schedule – Group Activity | Ya | – | – | – |
| Main Schedule – Team Activity | Ya (semua GL/TL) | Ya (semua TL di bawahnya) | – | – |
| Isi Detail SW & Checksheet (Actual) | Ya | Ya | Ya (jadwal sendiri) | – |
| Sign pada Actual | Sign SH | Sign GL | Sign TL | – |
| Summary Temuan – isi countermeasure/bukti | Ya | Ya | Ya | – |
| Summary Temuan – Feedback SH | Ya | – | – | – |
| Summary Temuan – Feedback DpH | – | – | – | Ya |
| Priority Point – Lakukan SWO | Ya | Ya | Ya (pos sendiri) | – |

**Catatan:** *\* Role DpH belum ada di simulasi role prototipe; hak akses DpH di atas adalah usulan dan perlu konfirmasi.*

Aturan dari simulasi role pada prototipe:
- SH: wewenang penuh, mengelola Master Checksheet Observation, Master Schedule, dan Main Schedule dengan 3 bar aktivitas (My, Group, Team).
- GL: input Master Checksheet & Master Schedule; Main Schedule dengan 2 bar (My & Team); Group Activity ditiadakan untuk GL.
- TL: Main Schedule hanya My Activity (jadwal observasi dirinya sendiri).

# 4. Daftar Fungsi (Function List)

| **ID** | **Nama Fungsi** | **Tipe** | **Ref. UISS** |
|---|---|---|---|
| F-01 | Master Checksheet Observation – List | Master / Inquiry | DR_1.1.x |
| F-02 | Create / Edit Checksheet Observation (+ Qualias, Preview) | Master / Entry | DR_1.1.3 |
| F-03 | Master Schedule Observasi – List Bulanan | Master / Inquiry | TBD |
| F-04 | Buat Schedule SW Observasi (Plan) | Master / Entry | TBD |
| F-05 | Main Schedule SW (My / Group / Team Activity, Sign) | Transaksi | TBD |
| F-06 | Detail SW Observasi | Transaksi | TBD |
| F-07 | Pengukuran Waktu Siklus 5X (Stopwatch) | Transaksi | TBD |
| F-08 | SW Observasi Checksheet – Format Standardize Work | Transaksi | TBD |
| F-09 | SW Observasi Checksheet – Format 3M | Transaksi | TBD |
| F-10 | Evidence Video & Bukti Foto | Transaksi | TBD |
| F-11 | Viewer Dokumen TSKK / TSK / EIS-SOP | Inquiry | TBD |
| F-12 | Summary Temuan SW & Tindak Lanjut | Transaksi / Inquiry | TBD |
| F-13 | Priority Point | Inquiry / Integrasi | TBD |
| F-14 | Header, Login & Role | Umum | TBD |

# 5. Spesifikasi Fungsional

## F-01 Master Checksheet Observation – List

| **Atribut** | **Keterangan** |
|---|---|
| ID Fungsi | F-01 |
| Menu / Akses | Master > Master Checksheet Observation |
| Aktor | SH, GL |
| Tujuan | Menampilkan, mencari, dan mengelola daftar checksheet observasi per job pekerjaan. |
| Pre-condition | User login dengan role SH/GL. |
| Post-condition | Data checksheet tampil sesuai filter; status aktif dapat diubah. |

### Filter

| **Field** | **Tipe** | **Wajib** | **Sumber / Default** | **Keterangan & Validasi** |
|---|---|---|---|---|
| Divisi | Dropdown | N | Master organisasi | Mis. Assy & Painting Production Div, Body & Stamping Production Div, Quality Assurance Div |
| Department | Dropdown | N | Bergantung Divisi | Cascading dari Divisi |
| Section | Dropdown | N | Bergantung Department | Cascading |
| Line | Dropdown | N | Bergantung Section | Cascading |
| Job | Dropdown | N | Master Job | Mis. FRAME DOCKING FR RH, TUBE AC FR, SEAT BELT LH |
| Model | Dropdown | N | Master Model | Mis. Fortuner, Innova, Zenix |
| Tack Time | Numeric | N | - | Filter persis (detik) |
| Tanggal | Date | N | - | Tanggal dibuat |

### Kolom Tabel

No, Divisi, Department, Section, Line, Job, Tack Time, Model, Created By, Date, Action (Edit / Copy / Delete), Is Active (toggle).

### Aksi

| **Tombol / Aksi** | **Perilaku Sistem** |
|---|---|
| Reset | Mengosongkan semua filter dan menampilkan seluruh data. |
| Create Check Sheet | Membuka halaman F-02 mode Create. |
| Edit (ikon pensil) | Membuka F-02 mode Edit dengan data terisi. |
| Copy (ikon duplikat) | Membuka F-02 mode Create dengan data hasil salinan (untuk model/bulan lain). |
| Delete (ikon tong sampah) | Konfirmasi lalu hapus. Ditolak bila checksheet sudah dipakai transaksi Actual (gunakan nonaktif). |
| Toggle Is Active | Mengaktifkan/menonaktifkan checksheet. Hanya checksheet aktif yang dipakai saat observasi. |
| Pagination | Tampilkan 10/25/50 data per halaman, navigasi halaman. |

**Catatan:** *Judul halaman di prototipe masih tertulis "Summary Temunan SW"; seharusnya "Master Checksheet Observation".*

## F-02 Create / Edit Checksheet Observation

| **Atribut** | **Keterangan** |
|---|---|
| ID Fungsi | F-02 |
| Menu / Akses | Master Checksheet > Create Check Sheet / Edit / Copy |
| Aktor | SH, GL |
| Tujuan | Membuat standar checksheet observasi per job pekerjaan beserta daftar item check dari Qualias. |
| Pre-condition | Master organisasi, job, dan model tersedia; koneksi Qualias aktif. |
| Post-condition | Checksheet tersimpan dan tersedia untuk observasi pada bulan terkait. |

### Header Form

| **Field** | **Tipe** | **Wajib** | **Sumber / Default** | **Keterangan & Validasi** |
|---|---|---|---|---|
| Divisi | Dropdown | Y | Master organisasi | Cascading ke Department |
| Department | Dropdown | Y | - | Cascading ke Section |
| Section | Dropdown | Y | - | Cascading ke Line |
| Line | Dropdown | Y | - | - |
| Job | Dropdown | Y | Master Job | Termasuk job umum seperti "Check Harigami" |
| Model | Dropdown | Y | Master Model | Termasuk opsi "All Model" |
| Month | Dropdown | Y | Bulan berjalan | Januari–Desember tahun berjalan |
| Tack Time | Numeric | Y | - | Detik, > 0, maks 1 desimal |
| Upload TSKK | File | Y\* | - | PDF/gambar. Dipakai di viewer F-11 |
| Upload TSK | File | Y\* | - | PDF/gambar. Dipakai di viewer F-11 |

*Kombinasi Line + Job + Model + Month harus unik (tidak boleh duplikat checksheet aktif). \* Wajib atau tidak perlu konfirmasi.*

### Detail Item Check

| **Field** | **Tipe** | **Wajib** | **Sumber / Default** | **Keterangan & Validasi** |
|---|---|---|---|---|
| No | Auto | - | Urutan | Urutan elemen kerja |
| Kata Kerja | Text (editable) | Y | Qualias / manual | Mis. Check, Ambil, Fitting, Kencangkan |
| Element Kerja | Text (editable) | Y | Qualias / manual | - |
| No EIS / SOP | Text | Y | Qualias | Format Yxxxxxxx; dapat dihapus (×) |
| Rank (SERA) | Text (editable) | N | Qualias | Mis. S, A |
| Variant | Text (editable) | N | Qualias / manual | Mis. 655B w/Wier LGG, ALL, RHD, LHD |
| Aksi | Button | - | - | Hapus baris |

| **Tombol / Aksi** | **Perilaku Sistem** |
|---|---|
| Item Check from Qualias | Membuka popup sinkronisasi. Header (Divisi, Dept, Section, Line, Job Target, Model, Month, Tack Time) terisi otomatis dari form, dengan indikator "Qualias Database Connected". Tabel menampilkan: Qualias Sera ID, Nama Proses, Kata Kerja, Element Kerja, Point Penting 1–4, Rank, Variant (paging 10 data). |
| Terapkan ke Checksheet | Item terpilih dari Qualias ditambahkan ke tabel detail. |
| Add Checksheet | Menambah baris kosong untuk input manual. |
| Preview Checksheet | Popup pratinjau: header + Daftar Item Check (No, Kata Kerja, Element Kerja, No EIS/SOP, Rank, Variant). |
| Save | Validasi field wajib & keunikan, simpan, kembali ke F-01. |
| Close / Kembali ke Master Checksheet | Batal tanpa simpan (konfirmasi bila ada perubahan). |

## F-03 Master Schedule Observasi – List Bulanan

| **Atribut** | **Keterangan** |
|---|---|
| ID Fungsi | F-03 |
| Menu / Akses | Master > Master Schedule |
| Aktor | SH, GL |
| Tujuan | Mengelola periode jadwal observasi bulanan beserta target dan daftar observer. |
| Pre-condition | User login SH/GL. |
| Post-condition | Periode bulanan tersedia untuk dibuat schedule-nya. |

### Kartu Ringkasan (KPI)

| **Kartu** | **Perhitungan** |
|---|---|
| Total Jadwal Bulanan | Jumlah periode master schedule (sesuai filter) |
| Bulan Aktif Berjalan | Periode dengan status Aktif |
| Total Pos Terjadwal | Jumlah baris kegiatan (pos/job) di bulan aktif |
| Kepatuhan Observasi | Actual ÷ Plan × 100% (sampai tanggal berjalan) |

### Filter

Filter Bulan (Semua/Januari–Desember), Tahun, Status Bulan (Semua, Aktif, Terjadwal, Selesai), Reset.

### Kolom Tabel

No, Periode Jadwal Bulanan (bulan, tahun, tanggal dibuat), Divisi & Departemen, Line & Section (termasuk "Semua Line / Cross-Line"), PIC Planner (nama, role, target jumlah observasi), Observer Terjadwal (jumlah & nama-role, +n lainnya), Status, Aksi.

### Status Periode

| **Status** | **Aturan** |
|---|---|
| Terjadwal | Periode bulan yang akan datang |
| Aktif | Periode bulan berjalan |
| Selesai | Periode bulan yang sudah lewat / ditutup |

| **Tombol / Aksi** | **Perilaku Sistem** |
|---|---|
| Buat Jadwal Bulan Baru (GL) | Membuat periode baru: bulan, tahun, Divisi/Dept, Line/Section, PIC Planner, target observasi. |
| Buat Schedule | Membuka F-04 untuk periode tersebut. |
| Hapus | Hanya bila belum ada Actual. Konfirmasi wajib. |

## F-04 Buat Schedule SW Observasi (Plan)

| **Atribut** | **Keterangan** |
|---|---|
| ID Fungsi | F-04 |
| Menu / Akses | Master Schedule > Buat Schedule |
| Aktor | SH, GL |
| Tujuan | Menyusun baris kegiatan observasi dan menandai tanggal Plan pada grid bulanan. |
| Pre-condition | Periode bulanan sudah dibuat (F-03). |
| Post-condition | Plan tersimpan dan tampil di Main Schedule (F-05). |

Tampilan grid sama dengan Main Schedule (No, Line, Job, Observer, Shift, kolom tanggal 1–31 + baris Sign TL/GL/SH) dengan label "Mode Buat Schedule (Bisa Tambah Baris)". Saat dibuka, seluruh job kosong; user klik sel tanggal untuk menandai Planned (klik ulang untuk membatalkan).

### Popup Tambah Baris Kegiatan Baru

| **Field** | **Tipe** | **Wajib** | **Sumber / Default** | **Keterangan & Validasi** |
|---|---|---|---|---|
| Line Produksi | Text (locked) | Y | Line user | Terkunci sesuai line user/periode |
| Pilih Observer | Dropdown + Text | Y | Daftar TL/anggota | Pilih dari daftar Team Leader atau ketik manual |
| Job | Text / Dropdown | Y | Master Job | Job harus punya checksheet aktif (F-02) – usulan validasi |
| Shift Kerja | Text (locked) | Y | Shift user | Satu SH berada dalam 1 shift kerja (RED / WHITE) |

| **Tombol / Aksi** | **Perilaku Sistem** |
|---|---|
| Tab My Activity / Team Activity | Berpindah antara jadwal pribadi dan jadwal tim. |
| Tambah Baris → Tambah ke Tabel | Menambah baris kegiatan ke grid. |
| Klik sel tanggal | Toggle Plan pada tanggal tersebut. |
| Simpan Schedule | Menyimpan seluruh Plan. |
| Kembali ke Master | Kembali ke F-03 (konfirmasi bila belum disimpan). |

## F-05 Main Schedule SW

| **Atribut** | **Keterangan** |
|---|---|
| ID Fungsi | F-05 |
| Menu / Akses | Main Schedule SW |
| Aktor | SH, GL, TL |
| Tujuan | Memonitor Plan vs Actual observasi, membuka observasi, dan melakukan Sign. |
| Pre-condition | Schedule bulan berjalan sudah dibuat. |
| Post-condition | Observer dapat membuka Detail SW (F-06) untuk tanggal berjalan. |

### Komponen Halaman

- Info User Aktif (nama, role, line).
- Tanggal Berjalan (Aktif Transaksi): dropdown Tgl 1–31; kolom tanggal aktif diberi border/warna hijau.
- Schedule Bar: My Activity (jadwal pribadi), Group Activity (khusus SH), Team Activity (observasi seluruh TL/anggota) – lengkap dengan badge jumlah baris.
- Grid: No, Line, Job, Observer, Shift, kolom tanggal 1–31 (Sabtu/Minggu/libur diberi warna abu-abu).
- Baris Sign TL, Sign GL, Sign SH (label "Hanya pada Actual"; "(-) Strip Hierarki" bila tidak berlaku).

### Simbol Status pada Grid

| **Simbol** | **Arti** | **Keterangan** |
|---|---|---|
| Lingkaran biru | Plan (akan datang) | Belum bisa diisi |
| Lingkaran hitam | Plan jatuh tempo / tanggal berjalan | Dapat diklik untuk observasi |
| Lingkaran + badge merah "!" + panah putus-putus | Delay / Overdue | Plan lewat tanggal belum Actual, dibawa (carry-over) ke tanggal berjalan |
| Kotak hitam (penuh) | Actual | Observasi sudah disimpan |
| Tombol "Sign" | Menunggu tanda tangan | Muncul pada kolom tanggal yang sudah Actual |
| + | Slot kosong (mode Team/Buat) | Dapat ditambah plan |

**Catatan:** *Arti simbol di atas disimpulkan dari prototipe (tidak ada legenda di layar). Disarankan menambahkan legenda pada halaman.*

| **Tombol / Aksi** | **Perilaku Sistem** |
|---|---|
| Klik Plan pada tanggal berjalan | Membuka popup Detail SW Observasi (F-06) dengan data job/observer/tanggal/shift. |
| Klik Plan di luar tanggal berjalan | Ditolak dengan pesan; hanya Tanggal Berjalan yang aktif transaksi (usulan). |
| Sign TL/GL/SH | Menandatangani Actual sesuai role; tercatat nama & waktu. |
| Ganti Tanggal Berjalan | Mengubah kolom aktif (hanya untuk role yang diizinkan – perlu konfirmasi). |

## F-06 Detail SW Observasi

| **Atribut** | **Keterangan** |
|---|---|
| ID Fungsi | F-06 |
| Menu / Akses | Popup dari Main Schedule (F-05) atau Priority Point (F-13) |
| Aktor | Observer (SH/GL/TL) |
| Tujuan | Merekam hasil observasi per item check kategori Standardize Work dan 3M. |
| Pre-condition | Plan pada tanggal berjalan, checksheet aktif untuk job/model. |
| Post-condition | Actual tersimpan, temuan NG masuk Summary (F-12). |

### Header

| **Field** | **Tipe** | **Wajib** | **Sumber / Default** | **Keterangan & Validasi** |
|---|---|---|---|---|
| Observer / PIC Pelaksana | Display | - | Jadwal | Nama + badge line |
| Tanggal | Display | - | Tanggal berjalan | dd-mm-yyyy |
| Shift | Display | - | Jadwal | RED / WHITE |
| Divisi, Department, Section, Line, Group, Job | Display | - | Master organisasi & jadwal | Read only |
| Model Kendaraan | Toggle | Y | Default model pertama | Mis. Veloz / Yaris / Zenix; menentukan checksheet yang dipakai |

### Tabel Item Check

| **Kategori** | **Item Check** | **Alat Check** | **Metode** | **Standar** |
|---|---|---|---|---|
| Standarize Work | Check urutan kerja | TSKK, TSK | Visual Check | Sesuai TSK, TSKK |
| Standarize Work | Fundamental Skill | TSKK, TSK | Visual Check | Sesuai Standart FS |
| Standarize Work | Key Point | EIS/SOP | Visual Check | Sesuai EIS/SOP |
| Standarize Work | Key Point (mata) | EIS/SOP | Visual Check | Sesuai SOP Pandangan Mata |
| Standarize Work | Key Point (tangan) | EIS/SOP | Visual Check | Sesuai SOP Gerakan Tangan |
| Standarize Work | Key Point (kaki) | EIS/SOP | Visual Check | Sesuai SOP Tumpuan Kaki |
| Standarize Work | Ukur waktu kerja 1 Cycle : 5X | Stop Watch | Check dengan Stop Watch | 100% Sesuai TSKK |
| 3M | Muri | TSKK, TSK | Visual Check | Sesuai 20 View Point |
| 3M | Mura | TSKK, TSK | Visual Check | Sesuai 20 View Point |
| 3M | Muda | TSKK, TSK | Visual Check | Sesuai 20 View Point |

Kolom Hasil berisi status OK / NG / "-" (belum diisi). Kolom Temuan Problem menampilkan "No Finding" (OK), link "Detail temuan" (NG), atau "Over Cycle" (waktu siklus melebihi takt).

| **Tombol / Aksi** | **Perilaku Sistem** |
|---|---|
| Tombol kategori "STANDARIZE WORK" | Membuka checksheet F-08 (format TL: Standardize Work). |
| Tombol kategori "3M (MURI MURA MUDA)" | Membuka checksheet F-09. |
| Input / Edit Waktu Siklus (5X) | Membuka F-07. Setelah diisi, sel Hasil menampilkan rata-rata, status, efisiensi, dan daftar C1–C5. |
| Detail temuan | Popup Detail Temuan Problem: Item Check, Deskripsi Temuan Problem (NG), Immediate Action / Countermeasure, Status Tindak Lanjut (Open/Close). |
| Simpan & Rekam Actual | Validasi lalu simpan; jadwal berubah menjadi Actual; temuan NG dibuat di Summary (status Open). |
| Tutup | Menutup popup tanpa menyimpan (konfirmasi bila ada perubahan). |

*Hasil item di level Detail diturunkan dari checksheet detail (usulan): bila ada minimal 1 elemen kerja NG pada kolom terkait, hasil item = NG; bila seluruh elemen OK = OK.*

## F-07 Pengukuran Waktu Siklus 5X (Stopwatch)

| **Atribut** | **Keterangan** |
|---|---|
| ID Fungsi | F-07 |
| Menu / Akses | Popup dari Detail SW (F-06) |
| Aktor | Observer |
| Tujuan | Mengukur waktu kerja 1 cycle sebanyak 5 kali dan menghitung evaluasi otomatis. |
| Pre-condition | Tack Time tersedia dari Master Checksheet. |
| Post-condition | Hasil pengukuran tersimpan ke item "Ukur waktu kerja". |

| **Field** | **Tipe** | **Wajib** | **Sumber / Default** | **Keterangan & Validasi** |
|---|---|---|---|---|
| Standar Takt Time | Display | - | Master Checksheet | Detik |
| Siklus #1 – #5 | Timer mm:ss + input detik | Y | 0 | Tombol Start/Stop & Reset per siklus; nilai dapat diketik manual; badge selisih vs takt (mis. -2s, +15s, 0s) |
| Rata-rata Siklus | Calculated | - | - | Σ C1..C5 ÷ 5 (1 desimal) |
| Fluktuasi Waktu | Calculated | - | - | Max(C) – Min(C) |
| Status Efisiensi | Calculated | - | - | Takt ÷ Rata-rata × 100% (dibulatkan) |
| Status Evaluasi | Calculated | - | - | OVER (Lebih n s) bila rata-rata > takt; selain itu OK |

Contoh dari prototipe: Takt 60s, C1–C5 = 58, 62, 59, 75, 60 → rata-rata 62.8s, fluktuasi 17s, efisiensi 96%, status OVER (Lebih 3s). Siklus yang melebihi takt diberi warna merah.

| **Tombol / Aksi** | **Perilaku Sistem** |
|---|---|
| Start / Stop | Menjalankan & menghentikan stopwatch siklus terkait; nilai detik terisi otomatis. |
| Reset (per siklus) | Mengosongkan siklus terkait. |
| Reset 5 Cycle ke 00:00 | Mengosongkan semua siklus. |
| Selesai & Terapkan Waktu | Menyimpan hasil ke Detail SW; bila OVER maka Temuan Problem = "Over Cycle". |

## F-08 SW Observasi Checksheet – Format Standardize Work

| **Atribut** | **Keterangan** |
|---|---|
| ID Fungsi | F-08 |
| Menu / Akses | Detail SW > tombol STANDARIZE WORK |
| Aktor | Observer (format TL) |
| Tujuan | Mengisi point check per elemen kerja untuk Urutan Kerja, Fundamental Skill, dan Key Point. |
| Pre-condition | Checksheet aktif untuk job + model + bulan. |
| Post-condition | Hasil per elemen tersimpan dan merangkum hasil di Detail SW. |

Header halaman: tombol Kembali ke Detail SW Observasi, chip Role Observer (nama), chip Tgl Observasi (tanggal & shift), judul "SW Observasi Checksheet – Formulir dan Point Check Observasi: Urutan Kerja, Fundamental Skill, dan Key Point".

### Parameter Observasi & Evidence Lapangan

| **Field** | **Tipe** | **Wajib** | **Sumber / Default** | **Keterangan & Validasi** |
|---|---|---|---|---|
| Job / Stasiun Kerja | Dropdown | Y | Jadwal | Mis. BUMPER LH, LLC & WWF FILLING, PAD STEERING, SEAT BELT LH |
| Model Kendaraan | Toggle | Y | Dari Detail SW | Veloz / Yaris / Zenix |
| Nama Operator (yang diobservasi) | Text / Lookup | Y | Master operator | Observee |
| Check By (Observer) | Display | - | User login | Label menyesuaikan role (Team Leader / Group Leader) |
| Tanggal Pengecekan | Date (locked) | Y | Tanggal berjalan | - |
| Shift Kerja | Dropdown | Y | Jadwal | RED / WHITE |
| Line / Section | Display | - | Jadwal | - |
| Body No. Urutan Kerja | Text | N | - | Nomor body unit saat cek urutan kerja |
| Body No. Fundamental Skill | Text | N | - | Nomor body unit saat cek FS |
| Body No. Key Point | Text | N | - | Nomor body unit saat cek key point |

### Tabel Point Check

Kolom identitas (dapat di-freeze): No, Kata Kerja (filter multi-select), Element Kerja, No EIS/SOP, Rank (SERA), Variant.

Kolom Point Check: Urutan Kerja, Fundamental Skill, Key Point (termasuk Key Point mata / tangan / kaki) – masing-masing berisi Hasil, Detail (Free Text), Bukti Foto.

### Aturan Pengisian

- Klik sel Hasil secara bergiliran: "-" → OK (hijau) → NG (merah) → kembali "-".
- Bila NG: field Detail (free text) dan tombol Upload Bukti Foto muncul. Detail wajib diisi; foto wajib (usulan – perlu konfirmasi).
- Elemen dengan Variant tidak sesuai model terpilih dapat di-skip/disable (usulan).
- Counter "(n dari N item)" menunjukkan jumlah baris tampil setelah filter.

## F-09 SW Observasi Checksheet – Format 3M

| **Atribut** | **Keterangan** |
|---|---|
| ID Fungsi | F-09 |
| Menu / Akses | Detail SW > tombol 3M (MURI MURA MUDA) |
| Aktor | Observer |
| Tujuan | Mengisi temuan Muri, Mura, Muda per elemen kerja berdasarkan 20 View Point. |
| Pre-condition | Checksheet aktif. |
| Post-condition | Hasil 3M tersimpan; NG menjadi temuan. |

### Parameter Observasi

| **Field** | **Tipe** | **Wajib** | **Sumber / Default** | **Keterangan & Validasi** |
|---|---|---|---|---|
| Job / Stasiun Kerja | Dropdown | Y | Jadwal | Mis. BUMPER LH, LLC & WWF FILLING, PAD STEERING, SEAT BELT LH |
| Model Kendaraan | Toggle | Y | Dari Detail SW | Veloz / Yaris / Zenix |
| Nama Operator (yang diobservasi) | Text / Lookup | Y | Master operator | Observee |
| Check By (Observer) | Display | - | User login | Label menyesuaikan role (Team Leader / Group Leader) |
| Tanggal Pengecekan | Date (locked) | Y | Tanggal berjalan | - |
| Shift Kerja | Dropdown | Y | Jadwal | RED / WHITE |
| Line / Section | Display | - | Jadwal | - |
| Ref. Dokumen Muri (Beban) | Text | N | - | Nomor dokumen referensi |
| Ref. Dokumen Mura (Variasi) | Text | N | - | Nomor dokumen referensi |
| Ref. Dokumen Muda (Waste) | Text | N | - | Nomor dokumen referensi |

### Tabel Point Check

Kolom identitas sama dengan F-08. Kolom Point Check: Muri, Mura, Muda – masing-masing Hasil, Detail (Dropdown), Bukti Foto (Upload).

- Klik Hasil: "-" → OK → NG → "-". Bila NG, dropdown "Pilih Temuan Muri/Mura/Muda" dan tombol Upload aktif; pilihan temuan wajib.

### Master Pilihan Temuan (Dropdown)

| **No** | **Muri (Beban)** | **Mura (Variasi)** | **Muda (Waste)** |
|---|---|---|---|
| 1 | Posisi kerja membungkuk / postur tidak ergonomis | Fluktuasi waktu siklus kerja antar unit (> 5 detik) | Pemborosan gerakan (motion) – jangkauan part terlalu jauh |
| 2 | Beban part / komponen terlalu berat (> 10 kg) | Ritme kerja tidak stabil / tidak beraturan antar operator | Pemborosan menunggu (waiting) – menunggu mesin / siklus lain |
| 3 | Jangkauan tangan melebihi batas standar (> 60 cm) | Distribusi beban kerja antar proses tidak seimbang | Pemborosan perpindahan part tanpa nilai tambah (transportation) |
| 4 | Penggunaan tenaga dorong / tarik berlebih saat perakitan | Urutan pengambilan part tidak konsisten antar siklus | Pemborosan penyesuaian / adjustment berulang (over-processing) |
| 5 | Gerakan memutar tubuh / twisting yang ekstrem | Fluktuasi pasokan part dari logistik / AGV supply | Pemborosan part menumpuk di stasiun kerja (inventory) |
| 6 | Kelelahan fisik operator akibat ritme berlebih | Variasi metode kerja antar siklus operasi | Pemborosan rework / perbaikan ulang baut atau part (defect) |
| 7 | Pencahayaan atau visibilitas area kerja kurang memadai | Kecepatan kerja operator tergesa-gesa / tidak konstan | Pencarian alat atau part cadangan yang tidak pada tempatnya |

**Catatan:** *Dropdown temuan sebaiknya dikelola sebagai master data (bisa ditambah SH) agar sesuai "20 View Point".*

## F-10 Evidence Video & Bukti Foto

| **Atribut** | **Keterangan** |
|---|---|
| ID Fungsi | F-10 |
| Menu / Akses | Bagian dari F-08 & F-09 |
| Aktor | Observer |
| Tujuan | Melampirkan bukti visual observasi. |
| Pre-condition | Perangkat memiliki kamera atau file rekaman. |
| Post-condition | File tersimpan dan tertaut ke observasi/elemen. |

| **Field** | **Tipe** | **Wajib** | **Sumber / Default** | **Keterangan & Validasi** |
|---|---|---|---|---|
| Evidence Video Observasi | Video | N\* | Kamera / file | Panel preview; status awal "Belum Ada Rekaman Evidance". Tombol Pilih file video & Kamera |
| Bukti Foto (per elemen & kolom) | Image | Y bila NG\* | Kamera / galeri | Tombol Upload pada sel NG |

- Format video: MP4/MOV; ukuran maks diusulkan 100 MB per file (perlu konfirmasi).
- Format foto: JPG/PNG; kompresi otomatis di sisi klien; maks 5 MB.
- File dapat dipratinjau, diganti, dan dihapus sebelum Simpan.

## F-11 Viewer Dokumen TSKK / TSK / EIS-SOP

| **Atribut** | **Keterangan** |
|---|---|
| ID Fungsi | F-11 |
| Menu / Akses | Tombol Buka TSKK, Buka TSK, EIS/SOP pada F-08/F-09 |
| Aktor | Observer |
| Tujuan | Menampilkan dokumen standar sebagai acuan saat observasi. |
| Pre-condition | Dokumen sudah diupload (F-02) / tersedia di Qualias. |
| Post-condition | - |

| **Dokumen** | **Isi yang ditampilkan** |
|---|---|
| TSKK | 4 panel: 1. Work Area, 2. Action, 3. Important Point, 4. Safety Point (beserta step, catatan stasiun, standar kualitas & instruksi keselamatan). Footer referensi dokumen. |
| TSK | Header (Nama Proses, Model/Tipe, Stasiun/Line, Takt Time, kolom Dibuat/Diperiksa/Disetujui/Divisi), layout stasiun dengan urutan proses & jalur langkah operator, legenda (Standar WIP, Safety & Quality Point), tabel elemen: No, Elemen Pekerjaan, Manual, Auto, Jalan, Waktu Total, Poin Kritis. |
| EIS / SOP | Membuka dokumen EIS/SOP versi terbaru dari Qualias (prototipe hanya menampilkan notifikasi). |

Fitur viewer: zoom (+/–, %), Cetak, Tutup.

## F-12 Summary Temuan SW & Tindak Lanjut

| **Atribut** | **Keterangan** |
|---|---|
| ID Fungsi | F-12 |
| Menu / Akses | Summary (badge = jumlah temuan Open) |
| Aktor | Observer, SH, DpH |
| Tujuan | Memonitor dan menindaklanjuti seluruh temuan NG hingga Close. |
| Pre-condition | Ada temuan dari F-06/F-08/F-09. |
| Post-condition | Temuan tertutup dengan bukti improvement dan feedback. |

### Filter

Start Date, End Date, Status (All / Open / Close). Pagination 5/10/25/50.

### Kolom Tabel

| **Field** | **Tipe** | **Wajib** | **Sumber / Default** | **Keterangan & Validasi** |
|---|---|---|---|---|
| No, Line Name, Tanggal, Shift | Display | - | Observasi | - |
| EIS/SOP No, Job/Pos | Display | - | Elemen kerja | - |
| Temuan Problem | Display | - | Detail NG / pilihan dropdown | Teks dipotong, tooltip untuk teks penuh |
| Observee, Observer | Display | - | Observasi | - |
| Evidence | Upload / view | N | Observasi | Foto/video temuan |
| Member Voice | Text | N | Input | Tanggapan operator |
| Countermeasure | Text + Save | Y untuk Close | Input | Tindakan perbaikan |
| Due Date | Date | Y untuk Close | Input | ≥ tanggal temuan |
| Bukti Improvement | Upload | Y untuk Close | Input | Foto/dokumen |
| Status | Display / dropdown | - | Default Open | Open / Close |
| Feedback SH | Text | N | SH | Hanya role SH |
| Feedback DpH | Text | N | DpH | Hanya role DpH |
| Action | Button | - | - | Edit / Hapus |

- Status menjadi Close hanya jika Countermeasure, Due Date, dan Bukti Improvement terisi (usulan).
- Temuan melewati Due Date dan masih Open ditandai merah (usulan).

**Catatan:** *Ejaan header di prototipe perlu diperbaiki: CONTERMESUERME → COUNTERMEASURE, BUKTI IMPRUVMENT → BUKTI IMPROVEMENT, FEDBACK DPH → FEEDBACK DPH, EVIDANCE → EVIDENCE.*

## F-13 Priority Point

| **Atribut** | **Keterangan** |
|---|---|
| ID Fungsi | F-13 |
| Menu / Akses | Priority Point |
| Aktor | SH, GL, TL |
| Tujuan | Menampilkan notifikasi kritikal dari sistem lain sebagai prioritas pos yang harus diobservasi. |
| Pre-condition | Integrasi sistem sumber aktif. |
| Post-condition | Observasi dibuat langsung dari notifikasi (Lakukan SWO). |

### Filter

System (Henkaten, Quadrant, QIS, Nutrunner Torque, Poka-Yoke, Andon, Safety System), Detail (search), Department, Section, Line (termasuk Sub Line 1/2), POS (search), Reset.

### Kolom Tabel

No, System, Detail, Department, Section, Line, POS, Action (Lakukan SWO). Pagination 5/10/20/50.

### Contoh Data Sumber

| **System** | **Contoh Detail** |
|---|---|
| Henkaten | Henkaten Material, Henkaten Machine (4M change point) |
| Quadrant | Data Warranty (aftermarket problem) |
| QIS | Data Defect, Misspart Door, Quality Gate Defect |
| Nutrunner Torque | Torque Out-of-Spec |
| Poka-Yoke | Missing Washer Interlock |
| Andon | Line Stop Pull |
| Safety System | Light Curtain Trip |

| **Tombol / Aksi** | **Perilaku Sistem** |
|---|---|
| Lakukan SWO | Membuka Detail SW Observasi (F-06) untuk pos/job terkait dengan observer = user login, tanggal = tanggal berjalan. Job diisi "\<System\> – \<Detail\>". Hasil dicatat sebagai observasi tambahan (unplanned) dan menaut ke ID notifikasi sumber. |

**Catatan:** *Sumber lain yang pernah disebut: SQA (Daily Defect SQA), Chousa (Problem SERA), ARS Global (Pareto Line Stop Andon), Digital Henkaten Board. Daftar final sistem sumber perlu konfirmasi.*

## F-14 Header, Login & Role

| **Atribut** | **Keterangan** |
|---|---|
| ID Fungsi | F-14 |
| Menu / Akses | Global |
| Aktor | Semua user |
| Tujuan | Identitas user, waktu, bahasa dan konteks role. |
| Pre-condition | User login (SSO/AD – usulan). |
| Post-condition | - |

- Header: logo "SW Observasi", menu, ikon info, pilihan bahasa (ID), tanggal & jam real-time, profil user (inisial, nama, role, line).
- Badge merah pada menu Summary = jumlah temuan Open untuk area user.
- Prototipe menyediakan popup "Simulasi Ganti Role Pengguna" (SH, GL Final 3, GL Sub Line 1, TL Pos 12) untuk uji aturan; di produksi diganti login sebenarnya.
- Toast notifikasi muncul untuk setiap aksi (membuka checksheet, menampilkan My Activity, dsb).

# 6. Business Rules

| **ID** | **Aturan** |
|---|---|
| BR-01 | Observasi Actual hanya dapat diinput pada Tanggal Berjalan (kolom border hijau). |
| BR-02 | Plan yang lewat tanggal dan belum Actual berstatus Delay dan dibawa (carry-over) ke tanggal berjalan dengan penanda merah. |
| BR-03 | Checksheet yang digunakan = checksheet aktif dengan kombinasi Line + Job + Model + Bulan observasi. |
| BR-04 | Hasil point check memiliki 3 nilai: "-" (belum), OK, NG; input dengan klik berulang. |
| BR-05 | Setiap NG wajib memiliki detail (free text untuk SW, pilihan dropdown untuk 3M); bukti foto disarankan wajib. |
| BR-06 | Waktu siklus diukur 5 kali; rata-rata = Σ/5; fluktuasi = max–min; efisiensi = takt/rata-rata×100%; OVER bila rata-rata > takt. |
| BR-07 | Setiap NG dan Over Cycle otomatis tercatat di Summary Temuan dengan status Open. |
| BR-08 | Sign hanya dapat dilakukan pada kolom tanggal yang sudah Actual; urutan TL → GL → SH. Bila observer adalah GL, Sign TL di-strip (tidak berlaku). |
| BR-09 | Satu SH berada dalam 1 shift kerja; shift pada Tambah Baris mengikuti shift SH. |
| BR-10 | Visibilitas schedule: TL = My Activity; GL = My + Team; SH = My + Group + Team. |
| BR-11 | Kepatuhan Observasi = jumlah Actual ÷ jumlah Plan (s.d. tanggal berjalan) × 100%. |
| BR-12 | Item check (Kata Kerja, Element Kerja, No EIS/SOP, Rank, Variant) bersumber dari Qualias sebagai single source of truth; edit manual tercatat sebagai override. |
| BR-13 | Checksheet yang sudah dipakai Actual tidak dapat dihapus, hanya dinonaktifkan. |

# 7. Model Data (Ringkas)

| **Entitas** | **Atribut Utama** | **Relasi** |
|---|---|---|
| M_ORGANIZATION | divisi, department, section, line, group | - |
| M_JOB / M_MODEL | job_code, job_name, line; model_name | - |
| M_CHECKSHEET_HDR | id, org, job, model, month, tack_time, tskk_file, tsk_file, is_active, created_by, created_at | 1–n DTL |
| M_CHECKSHEET_DTL | id, hdr_id, seq, kata_kerja, element_kerja, eis_sop_no, rank_sera, variant, qualias_sera_id | n–1 HDR |
| M_FINDING_OPTION | id, category (MURI/MURA/MUDA), description, is_active | - |
| T_SCHEDULE_PERIOD | id, month, year, org, line_section, pic_planner, target, status | 1–n ROW |
| T_SCHEDULE_ROW | id, period_id, line, job, observer, shift | 1–n DAY |
| T_SCHEDULE_DAY | id, row_id, date, status (PLAN/DELAY/ACTUAL), sign_tl, sign_gl, sign_sh (user, waktu) | 1–1 OBS |
| T_OBSERVATION | id, schedule_day_id / priority_point_id, observer, observee, date, shift, model, body_no_\*, ref_doc_\*, video_file | 1–n RESULT |
| T_OBS_SUMMARY_ITEM | obs_id, item_check, hasil, temuan | n–1 OBS |
| T_OBS_RESULT | obs_id, dtl_id, column (URUTAN/FS/KP/KP_MATA/…/MURI/MURA/MUDA), hasil, detail_text, finding_option_id, photo | n–1 OBS |
| T_CYCLE_TIME | obs_id, c1..c5, takt, avg, fluktuasi, efisiensi, status | 1–1 OBS |
| T_FINDING | id, obs_result_id, problem, member_voice, countermeasure, due_date, improvement_file, status, feedback_sh, feedback_dph | n–1 RESULT |
| T_PRIORITY_POINT | id, source_system, detail, org, line, pos, source_ref, received_at, status | 1–n OBS |

# 8. Integrasi

| **Sistem** | **Arah** | **Data** | **Metode (usulan)** |
|---|---|---|---|
| Qualias | Inbound | Item check EIS/SOP (Sera ID, Nama Proses, Kata Kerja, Element Kerja, Point Penting 1–4, Rank, Variant) & dokumen EIS/SOP | API / sinkronisasi on-demand |
| Henkaten / Digital Henkaten Board | Inbound | Change point 4M | API / DB view terjadwal |
| QIS | Inbound | Pareto defect, misspart, quality gate defect | API / DB view |
| Quadrant | Inbound | Data warranty / aftermarket problem | API / DB view |
| Nutrunner Torque, Poka-Yoke, Andon, Safety System | Inbound | Event abnormal per pos | API / message |
| Master User / AD | Inbound | User, role, line, shift | SSO / LDAP |

# 9. Kebutuhan Non-Fungsional

- Responsif: dipakai di tablet di lini produksi dan desktop di kantor.
- Performa: halaman schedule & checksheet terbuka < 3 detik; upload foto dengan kompresi.
- Keamanan: akses berbasis role & area; audit trail untuk simpan, edit, sign, close temuan.
- Ketersediaan: berjalan per shift (RED/WHITE); jam server sebagai acuan tanggal berjalan.
- Bahasa antarmuka: Bahasa Indonesia (opsi multi bahasa sesuai ikon bendera).
- Retensi data & evidence: minimal sesuai kebijakan dokumen produksi (perlu konfirmasi).

# 10. Temuan Prototipe & Saran Perbaikan

| **No** | **Lokasi** | **Temuan** | **Saran** |
|---|---|---|---|
| 1 | Master Checksheet | Judul halaman "Summary Temunan SW" | Ganti "Master Checksheet Observation" |
| 2 | Summary Temuan | Ejaan header: CONTERMESUERME, IMPRUVMENT, FEDBACK, EVIDANCE | Perbaiki ejaan |
| 3 | Main Schedule | Tidak ada legenda simbol (lingkaran biru/hitam, !, kotak) | Tambah legenda |
| 4 | Checksheet | Label Check By berubah (Group Leader/Team Leader) tergantung format | Ambil dari role user login |
| 5 | Checksheet 3M | Tanggal Pengecekan 07/03/2026 vs chip 2026-07-03 (format tanggal campur) | Standarkan dd-mm-yyyy |
| 6 | EIS/SOP | Hanya toast, dokumen tidak tampil | Tampilkan viewer dokumen dari Qualias |
| 7 | Model | Daftar model berbeda antar layar (Veloz/Yaris/Zenix vs Fortuner/Innova/Zennix) | Gunakan master model tunggal; ejaan Zenix |
| 8 | Tack Time | Contoh 1.9s di master vs 60s di stopwatch | Validasi satuan (detik vs menit) |

# 11. Open Issues / Perlu Konfirmasi

| **No** | **Pertanyaan** | **PIC** | **Status** |
|---|---|---|---|
| 1 | Apakah bukti foto wajib untuk setiap NG? | SH / Adnan | Open |
| 2 | Aturan hasil item di Detail SW: diturunkan otomatis dari checksheet detail atau diisi manual? | SH | Open |
| 3 | Role DpH: akses apa saja selain Feedback DpH? | DpH | Open |
| 4 | Siapa yang boleh mengganti Tanggal Berjalan dan apakah boleh back-date? | SH | Open |
| 5 | Batas ukuran & retensi video evidence | IT | Open |
| 6 | Daftar final sistem sumber Priority Point & frekuensi sinkron | IT / Quality | Open |
| 7 | Upload TSKK/TSK wajib atau ditarik dari Qualias? | Adnan | Open |
| 8 | Observasi dari Priority Point dihitung ke Kepatuhan Observasi atau tidak? | SH | Open |

# 12. Catatan Sumber Analisa

Draft v0.1 disusun dari penelusuran langsung prototipe (seluruh menu, popup, dan simulasi role). Video walkthrough "SWO video" belum dapat diakses pada sesi penyusunan ini sehingga belum menjadi dasar analisa. Setelah video diunggah, alur & aturan pada Bab 2, 5 dan 6 perlu divalidasi ulang terhadap video.
