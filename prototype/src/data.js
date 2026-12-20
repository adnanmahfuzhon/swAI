// Data dummy prototipe (mengikuti contoh di desain Figma "Usulan Design · Video AI").
// Ganti dengan API backend pada tahap berikutnya.

export const OBSERVER = { name: 'WAWAN SISMANTO', role: 'Group Leader', short: 'GL' }
export const ORG = {
  divisi: 'Assy & Painting Production Div',
  dept: 'Assy Production #1 & PIO Dept',
  section: 'Assembly Area #1 Sec',
  line: 'Final 1,2 & Final 3 Lin',
  lineCode: 'FL1',
  group: '-',
}
export const YEAR = 2026
export const MONTH = 12 // Desember
export const MONTH_NAME = 'Desember'
export const DAYS_IN_MONTH = 31
export const TODAY = 19
export const SHIFT = 'RED'
export const TAKT = 60 // detik (BR-06)
export const MIN_MATCH = 85 // % kecocokan minimal posisi kamera (usulan)
export const MIN_CONF = 0.7 // di bawah ini AI = "cek manual"
export const MODELS = ['Veloz', 'Yaris', 'Avanza', 'New Yaris', 'Fortuner']

export const dateStr = (d) => `${YEAR}-${String(MONTH).padStart(2, '0')}-${String(d).padStart(2, '0')}`
export const dayName = (d) => ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'][new Date(YEAR, MONTH - 1, d).getDay()]
export const isWeekend = (d) => [0, 6].includes(new Date(YEAR, MONTH - 1, d).getDay())

export const JOBS = [
  { id: 'J01', name: 'AIR CLEANER', pos: 'Pos 01', observee: 'RIZKY HIDAYAT', eis: 'Y0003401' },
  { id: 'J02', name: 'BUMPER LH', pos: 'Pos 05', observee: 'ANDI PRATAMA', eis: 'Y0003434' },
  { id: 'J03', name: 'BUMPER RH', pos: 'Pos 06', observee: 'DEDI KURNIAWAN', eis: 'Y0003435' },
  { id: 'J04', name: 'CARPET FLOOR LH', pos: 'Pos 08', observee: 'SITI RAHMA', eis: 'Y0003450' },
  { id: 'J05', name: 'CARPET FLOOR RH', pos: 'Pos 09', observee: 'AGUS SALIM', eis: 'Y0003451' },
  { id: 'J06', name: 'COWL LOUVER', pos: 'Pos 10', observee: 'BAYU SAPUTRA', eis: 'Y0003462' },
  { id: 'J07', name: 'FR CONSOLE', pos: 'Pos 20', observee: 'AURORA ROHENDI ISHERYUDI', eis: 'Y0003478' },
  { id: 'J08', name: 'FR MOTOR WIPER', pos: 'Pos 14', observee: 'HENDRA WIJAYA', eis: 'Y0003480' },
  { id: 'J09', name: 'SEAT BELT LH', pos: 'Pos 12', observee: 'YUWAN ADITYA', eis: 'Y0003491' },
  { id: 'J10', name: 'FR SEAT RH', pos: 'Pos 22', observee: 'DEWI LESTARI', eis: 'Y0003495' },
]
export const jobById = (id) => JOBS.find((j) => j.id === id)

// Elemen kerja dari TSKK: kata kerja, elemen, No EIS/SOP, Rank SERA, Variant
const E = (no, kata, name, eis = 'Y0021167', rank = '-', variant = 'ALL') => ({ no, kata, name, eis, rank, variant, el: `${kata[0]}${kata.slice(1).toLowerCase()} ${name}` })
const SPECIFIC = {
  J09: [
    E(1, 'CHECK', 'Harigami Final 3', 'Y0021187'), E(2, 'PICK UP', 'RH,LH Cap UPR seat belt anchor cover', 'Y0021243'),
    E(3, 'PICK UP', 'LH CTR pillar G/N (UPR)', 'Y0021563', 'S, A'), E(4, 'FIT', 'LH CTR pillar G/N (UPR) X body flange', 'Y0021380', '-', 'RHD'),
    E(5, 'TIGHTEN', 'LH FR seat belt anchor bolt', 'Y0021167', 'S, A'), E(6, 'FIT', 'Cap anchor cover X seat belt anchor'),
    E(7, 'TORQUE', 'LH FR seat belt (42 N·m)', 'Y0021167', 'S, A'), E(8, 'CHECK', 'Lock retractor seat belt', 'Y0021187', '-', 'LHD'),
  ],
  J02: [
    E(1, 'CHECK', 'Harigami Final 1', 'Y0021187'), E(2, 'PICK UP', 'Bumper LH dari rak', 'Y0021243'), E(3, 'FIT', 'Clip bumper X body', 'Y0021380'),
    E(4, 'TIGHTEN', 'Baut bumper 3 titik', 'Y0021167', 'S, A'), E(5, 'CONNECT', 'Konektor fog lamp X wire harness', 'Y0021167', '-', 'RHD'), E(6, 'CHECK', 'Gap bumper X fender', 'Y0021187'),
  ],
  J07: [
    E(1, 'CHECK', 'Harigami Final 3', 'Y0021187'), E(2, 'PICK UP', 'FR console dari dolly', 'Y0021243'), E(3, 'CONNECT', 'Konektor shift lever X wire', 'Y0021167', 'S, A'),
    E(4, 'FIT', 'FR console X body', 'Y0021380'), E(5, 'TIGHTEN', 'Screw console 4 titik', 'Y0021167', 'S, A'), E(6, 'CHECK', 'Gap console X dashboard', 'Y0021187'),
  ],
}
export function elementsOf(jobId) {
  if (SPECIFIC[jobId]) return SPECIFIC[jobId]
  const n = jobById(jobId).name
  return [E(1, 'CHECK', 'Harigami Final 1', 'Y0021187'), E(2, 'PICK UP', n, 'Y0021243'), E(3, 'FIT', `${n} X body`, 'Y0021380'), E(4, 'TIGHTEN', `${n} bolt`, 'Y0021167', 'S, A'), E(5, 'CHECK', `Pemasangan ${n}`, 'Y0021187')]
}

// Item check Detail SWO (DEV) – kategori Standarize Work, 3M, Safety
export const ITEMS = [
  { id: 'uk', cat: 'SW', item: 'Check urutan kerja apakah sesuai dengan TSKK', alat: 'TSKK, TSK', metode: 'Visual Check', standar: 'Sesuai TSK, TSKK' },
  { id: 'fs', cat: 'SW', item: 'Fundamental Skill', alat: 'TSKK, TSK', metode: 'Visual Check', standar: 'Sesuai Standart FS' },
  { id: 'kp', cat: 'SW', item: 'Key Point', alat: 'EIS / SOP', metode: 'Visual Check', standar: 'Sesuai EIS / SOP' },
  { id: 'cycle', cat: 'SW', item: 'Ukur waktu kerja 1 Cylcle : 5 X', alat: 'Stop Watch', metode: 'Check dengan Stop Watch 3 X', standar: '100% Sesuai TSKK' },
  { id: 'muri', cat: '3M', item: 'Muri', alat: 'TSKK, TSK', metode: 'Visual Check', standar: 'Sesuai 20 View Point' },
  { id: 'mura', cat: '3M', item: 'Mura', alat: 'TSKK, TSK', metode: 'Visual Check', standar: 'Sesuai 20 View Point' },
  { id: 'muda', cat: '3M', item: 'Muda', alat: 'TSKK, TSK', metode: 'Visual Check', standar: 'Sesuai 20 View Point' },
  { id: 'apd', cat: 'SAFETY', item: 'Alat menggunakan pelindung diri', alat: 'STD APD', metode: 'Visual Check', standar: 'Sesuai std APD' },
  { id: 'yari', cat: 'SAFETY', item: 'Apakah ada kesulitan kerja [ Yarinikui ]', alat: 'Tdk ada tool khusus', metode: 'Visual Check', standar: 'Tdk ada kesulitan kerja' },
  { id: 'scw', cat: 'SAFETY', item: 'Apakah Mentaati Rule SCW', alat: 'Rule SCW', metode: 'Visual Check', standar: 'Taat Aturan SCW' },
]
export const SW_COLS = [
  { key: 'uk', label: 'Check urutan kerja apakah sesuai dengan TSKK', short: 'Urutan Kerja' },
  { key: 'fs', label: 'Fundamental Skill', short: 'Fundamental Skill' },
  { key: 'kp', label: 'Key Point', short: 'Key Point' },
]
export const M3_COLS = [
  { key: 'muri', label: 'Muri (Beban)', short: 'Muri' },
  { key: 'mura', label: 'Mura (Variasi)', short: 'Mura' },
  { key: 'muda', label: 'Muda (Waste)', short: 'Muda' },
]
export const AI_COLS = ['uk', 'fs', 'kp'] // AI menilai urutan kerja, FS & key point (A5)
export const colShort = (k) => [...SW_COLS, ...M3_COLS].find((c) => c.key === k)?.short || k

export const TEMUAN_3M = {
  muri: ['Posisi kerja membungkuk / postur tidak ergonomis', 'Beban part terlalu berat (> 10 kg)', 'Jangkauan tangan melebihi batas standar (> 60 cm)', 'Gerakan memutar tubuh / twisting ekstrem'],
  mura: ['Fluktuasi waktu siklus antar unit (> 5 detik)', 'Urutan pengambilan part tidak konsisten', 'Variasi metode kerja antar siklus'],
  muda: ['Pemborosan gerakan – jangkauan part terlalu jauh', 'Pemborosan menunggu (waiting)', 'Pemborosan rework / perbaikan ulang (defect)'],
}

// Jadwal awal (Plan) bulan berjalan. Key `${jobId}|${day}`
export function seedSchedule() {
  const s = {}
  const plan = { J01: [3, 17], J02: [9, 19, 23], J03: [4, 18], J04: [10, 24], J05: [11, 22], J06: [5, 26], J07: [16, 19, 30], J08: [23], J09: [12, 19, 29], J10: [15, 28] }
  for (const [j, days] of Object.entries(plan)) for (const d of days) s[`${j}|${d}`] = { status: d < TODAY ? 'Actual' : 'Plan', ai: false }
  s['J07|16'] = { status: 'Actual', ai: true, model: 'Avanza' }
  return s
}

// Master Posisi Kamera (C1) – refImg dibuat dari simulasi saat pertama dipakai
export const SEED_POSITIONS = [
  { id: 'P1', jobId: 'J09', model: 'All Model', name: 'Walkway kiri', side: 'Kiri', zone: 'Pos 12 – dari garis awal pos sampai garis akhir pos, body + jalur operator + rak part', qr: 'QR-FL1-P12-01', minMatch: 85, used: 24, status: 'Active', dist: 2.0, height: 1.6, mount: 'Tripod di walkway', orient: 'Landscape', box: { x: 6, y: 12, w: 74, h: 74 }, ref: { variant: 0 }, tested: true },
  { id: 'P2', jobId: 'J09', model: 'All Model', name: 'Tiang pos depan', side: 'Kanan', zone: 'Pos 12 – tampak depan dari tiang pos', qr: 'QR-FL1-P12-02', minMatch: 85, used: 18, status: 'Active', dist: 1.8, height: 1.7, mount: 'Clamp di tiang', orient: 'Landscape', box: { x: 10, y: 14, w: 70, h: 72 }, ref: { variant: 1 }, tested: true },
  { id: 'P3', jobId: 'J02', model: 'Veloz & Avanza', name: 'Walkway kiri', side: 'Kiri', zone: 'Pos 05 – body depan + rak bumper', qr: 'QR-FL1-P05-01', minMatch: 85, used: 12, status: 'Active', dist: 2.2, height: 1.5, mount: 'Tripod di walkway', orient: 'Landscape', box: { x: 8, y: 14, w: 72, h: 72 }, ref: { variant: 2 }, tested: true },
  { id: 'P4', jobId: 'J07', model: 'All Model', name: 'Walkway kanan', side: 'Kanan', zone: 'Pos 20 – kabin depan + dolly console', qr: 'QR-FL1-P20-01', minMatch: 85, used: 0, status: 'Draft', dist: 2.0, height: 1.6, mount: 'Dipegang', orient: 'Landscape', box: { x: 10, y: 12, w: 70, h: 74 }, ref: { variant: 3 }, tested: false },
]

// Model AI per job (hasil latih dari label valid)
export const SEED_MODELS = {
  J09: { version: 'swo-seatbelt-v3', acc: 0.88, nLabels: 640, cats: ['uk', 'fs', 'kp'], vehicles: ['Veloz', 'Yaris', 'Avanza', 'New Yaris'], trainedAt: `${dateStr(18)}T16:20:00` },
  J02: { version: 'swo-bumper-v1', acc: 0.82, nLabels: 210, cats: ['uk', 'fs'], vehicles: ['Veloz', 'Avanza'], trainedAt: `${dateStr(15)}T10:05:00` },
}

// Siklus anotasi yang sudah disetujui GL/SH per job|model kendaraan tapi belum cukup untuk dilatih (usulan)
export const MIN_CYCLES = 3
export const SEED_LEARN = { 'J09|Fortuner': 2, 'J02|Yaris': 1 }
/** Model kendaraan apa saja yang sudah dipelajari AI job ini. */
export const aiVehicles = (jobId, m) => (m ? m.vehicles || SEED_MODELS[jobId]?.vehicles || MODELS : [])
/** Kendaraan default label lama (seed) bila belum ada field vehicle. */
export const SEED_VEH = { J09: 'Fortuner', J02: 'Yaris', J07: 'Avanza' }
export const vehOf = (r) => r.vehicle || (r.source?.startsWith('Anotasi · ') ? r.source.slice(10) : SEED_VEH[r.jobId] || 'Avanza')

export const SEED_DATASET = { valid: 1240, rejected: 12, acc: 0.88 }

// Antrian review label (B2)
export const SEED_REVIEW = [
  { id: 'R1', jobId: 'J09', elNo: 3, col: 'uk', label: 'NG', ai: 'NG', aiConf: 0.81, annotator: 'Kristanto', ts: 17, note: 'Ambil pillar sebelum fitting anchor cover – urutan tertukar dgn elemen 4', status: 'Menunggu' },
  { id: 'R2', jobId: 'J09', elNo: 5, col: 'kp', label: 'NG', ai: 'OK', aiConf: 0.94, annotator: 'Kristanto', ts: 62, note: 'Tangan kiri tidak menahan belt saat pengencangan', status: 'Menunggu' },
  { id: 'R3', jobId: 'J02', elNo: 3, col: 'fs', label: 'OK', ai: 'OK', aiConf: 0.94, annotator: 'Rahmat', ts: 44, note: '', status: 'Menunggu' },
  { id: 'R4', jobId: 'J07', elNo: 5, col: 'uk', label: 'OK', ai: 'NG', aiConf: 0.81, annotator: 'Rahmat', ts: 130, note: '', status: 'Menunggu' },
  { id: 'R5', jobId: 'J09', elNo: 7, col: 'kp', label: 'OK', ai: 'OK', aiConf: 0.94, annotator: 'Kristanto', ts: 29, note: '', status: 'Menunggu' },
]

export const SEED_FINDINGS = [
  { id: 'F0', day: 14, jobId: 'J02', model: 'Veloz', item: 'Key Point', col: 'kp', elNo: 4, detail: 'Baut bumper titik 2 belum kencang penuh', source: 'MANUAL', status: 'Close', memberVoice: 'Kunci torsi sering slip', countermeasure: 'Retorque & briefing operator', due: '2026-12-16', bukti: null, feedback: '' },
]

export const CAT_NAME = { uk: 'Urutan Kerja', fs: 'Fundamental Skill', kp: 'Key Point' }
/** Kategori yang sudah dipelajari AI untuk job ini (model aktif). */
export const aiCats = (m) => (m ? m.cats || ['uk', 'fs', 'kp'] : [])
