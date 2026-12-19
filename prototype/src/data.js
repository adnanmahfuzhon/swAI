// Data dummy untuk prototipe. Ganti dengan API backend pada tahap berikutnya.

export const OBSERVER = { name: 'Budi Santoso', role: 'Group Leader', badge: 'GL Final Red' }

export const SCHEDULE = {
  tanggal: '19-12-2026',
  shift: 'RED',
  divisi: 'Production Assy',
  department: 'Assembly Production Dept',
  section: 'Assembly Area #2 Sec',
  line: 'Final 1',
  group: 'Red',
}

export const MODELS = ['Veloz', 'Yaris', 'Zenix']

export const TAKT_TIME = 60 // detik (acuan BR-06 / BCT 1.5.x)

// Master Area Kerja Job (M_JOB_WORK_AREA, usulan D-3 / D-4)
export const JOBS = [
  {
    id: 'J01', name: 'BUMPER LH', pos: 'Pos 12', operator: 'Andi Pratama',
    area: { conveyor: 'L2R', side: 'LH', x: 18, y: 22, w: 64, h: 58, unitX: 30 },
    note: 'Berdiri ±2 m dari sisi LH unit, frame mencakup bumper & rak part.',
  },
  {
    id: 'J02', name: 'PAD STEERING', pos: 'Pos 21', operator: 'Rizky Hidayat',
    area: { conveyor: 'L2R', side: 'RH', x: 24, y: 18, w: 54, h: 64, unitX: 38 },
    note: 'Ambil dari pintu depan RH, frame mencakup kabin & tangan operator.',
  },
  {
    id: 'J03', name: 'SEAT BELT LH', pos: 'Pos 27', operator: 'Dewi Lestari',
    area: { conveyor: 'R2L', side: 'LH', x: 20, y: 20, w: 60, h: 60, unitX: 46 },
    note: 'Frame mencakup pilar B LH dan posisi kaki operator.',
  },
]

// Elemen kerja per job (dari Master Checksheet / Qualias)
export const ELEMENTS = {
  J01: [
    { no: 1, verb: 'Ambil', el: 'Ambil bumper LH dari rak', sop: 'EIS-AS2-0112', rank: 'S', variant: 'All' },
    { no: 2, verb: 'Pasang', el: 'Pasang clip bumper ke body', sop: 'EIS-AS2-0113', rank: 'A', variant: 'All' },
    { no: 3, verb: 'Kencangkan', el: 'Kencangkan baut bumper 3 titik', sop: 'EIS-AS2-0114', rank: 'S', variant: 'All' },
    { no: 4, verb: 'Sambung', el: 'Sambung konektor fog lamp', sop: 'EIS-AS2-0115', rank: 'A', variant: 'Zenix' },
    { no: 5, verb: 'Cek', el: 'Cek gap bumper – fender', sop: 'EIS-AS2-0116', rank: 'R', variant: 'All' },
    { no: 6, verb: 'Tandai', el: 'Beri marking OK pada bumper', sop: 'EIS-AS2-0117', rank: 'E', variant: 'All' },
  ],
  J02: [
    { no: 1, verb: 'Ambil', el: 'Ambil pad steering & cek nomor', sop: 'EIS-AS2-0210', rank: 'S', variant: 'All' },
    { no: 2, verb: 'Sambung', el: 'Sambung konektor airbag', sop: 'EIS-AS2-0211', rank: 'S', variant: 'All' },
    { no: 3, verb: 'Pasang', el: 'Pasang pad ke steering wheel', sop: 'EIS-AS2-0212', rank: 'A', variant: 'All' },
    { no: 4, verb: 'Kencangkan', el: 'Kencangkan baut pad (nutrunner)', sop: 'EIS-AS2-0213', rank: 'S', variant: 'All' },
    { no: 5, verb: 'Cek', el: 'Cek horn berfungsi', sop: 'EIS-AS2-0214', rank: 'R', variant: 'All' },
  ],
  J03: [
    { no: 1, verb: 'Ambil', el: 'Ambil seat belt LH', sop: 'EIS-AS2-0301', rank: 'A', variant: 'All' },
    { no: 2, verb: 'Pasang', el: 'Pasang retractor di pilar B', sop: 'EIS-AS2-0302', rank: 'S', variant: 'All' },
    { no: 3, verb: 'Kencangkan', el: 'Kencangkan baut anchor atas', sop: 'EIS-AS2-0303', rank: 'S', variant: 'All' },
    { no: 4, verb: 'Kencangkan', el: 'Kencangkan baut anchor bawah', sop: 'EIS-AS2-0304', rank: 'S', variant: 'All' },
    { no: 5, verb: 'Cek', el: 'Tarik belt, cek lock retractor', sop: 'EIS-AS2-0305', rank: 'R', variant: 'All' },
    { no: 6, verb: 'Rapikan', el: 'Rapikan cover pilar', sop: 'EIS-AS2-0306', rank: 'E', variant: 'Yaris' },
  ],
}

// Kolom point check (F-08 & F-09)
export const SW_COLS = [
  { key: 'uk', label: 'Urutan Kerja' },
  { key: 'fs', label: 'Fundamental Skill' },
  { key: 'kpm', label: 'Key Point (mata)' },
  { key: 'kpt', label: 'Key Point (tangan)' },
  { key: 'kpk', label: 'Key Point (kaki)' },
]
export const M3_COLS = [
  { key: 'muri', label: 'Muri' },
  { key: 'mura', label: 'Mura' },
  { key: 'muda', label: 'Muda' },
]
export const ALL_COLS = [...SW_COLS, ...M3_COLS]

// Item check di Detail SW (F-06) dan kolom checksheet yang menurunkan hasilnya
export const ITEM_CHECKS = [
  { id: 'i1', cat: 'Standarize Work', item: 'Check urutan kerja', alat: 'TSKK, TSK', metode: 'Visual Check', standar: 'Sesuai TSK, TSKK', cols: ['uk'] },
  { id: 'i2', cat: 'Standarize Work', item: 'Fundamental Skill', alat: 'TSKK, TSK', metode: 'Visual Check', standar: 'Sesuai Standart FS', cols: ['fs'] },
  { id: 'i3', cat: 'Standarize Work', item: 'Key Point', alat: 'EIS/SOP', metode: 'Visual Check', standar: 'Sesuai EIS/SOP', cols: ['kpm', 'kpt', 'kpk'] },
  { id: 'i4', cat: 'Standarize Work', item: 'Key Point (mata)', alat: 'EIS/SOP', metode: 'Visual Check', standar: 'Sesuai SOP Pandangan Mata', cols: ['kpm'] },
  { id: 'i5', cat: 'Standarize Work', item: 'Key Point (tangan)', alat: 'EIS/SOP', metode: 'Visual Check', standar: 'Sesuai SOP Gerakan Tangan', cols: ['kpt'] },
  { id: 'i6', cat: 'Standarize Work', item: 'Key Point (kaki)', alat: 'EIS/SOP', metode: 'Visual Check', standar: 'Sesuai SOP Tumpuan Kaki', cols: ['kpk'] },
  { id: 'i7', cat: 'Standarize Work', item: 'Ukur waktu kerja 1 Cycle : 5X', alat: 'Stop Watch', metode: 'Check dengan Stop Watch', standar: '100% Sesuai TSKK', cols: [], stopwatch: true },
  { id: 'i8', cat: '3M', item: 'Muri', alat: 'TSKK, TSK', metode: 'Visual Check', standar: 'Sesuai 20 View Point', cols: ['muri'] },
  { id: 'i9', cat: '3M', item: 'Mura', alat: 'TSKK, TSK', metode: 'Visual Check', standar: 'Sesuai 20 View Point', cols: ['mura'] },
  { id: 'i10', cat: '3M', item: 'Muda', alat: 'TSKK, TSK', metode: 'Visual Check', standar: 'Sesuai 20 View Point', cols: ['muda'] },
]

// Master pilihan temuan 3M (FSD F-09)
export const TEMUAN_3M = {
  muri: [
    'Posisi kerja membungkuk / postur tidak ergonomis',
    'Beban part / komponen terlalu berat (> 10 kg)',
    'Jangkauan tangan melebihi batas standar (> 60 cm)',
    'Gerakan memutar tubuh / twisting yang ekstrem',
  ],
  mura: [
    'Fluktuasi waktu siklus kerja antar unit (> 5 detik)',
    'Urutan pengambilan part tidak konsisten antar siklus',
    'Variasi metode kerja antar siklus operasi',
  ],
  muda: [
    'Pemborosan gerakan (motion) – jangkauan part terlalu jauh',
    'Pemborosan menunggu (waiting) – menunggu mesin / siklus lain',
    'Pemborosan rework / perbaikan ulang baut atau part (defect)',
  ],
}

const SW_NG_TEXT = {
  uk: 'Urutan langkah tertukar dengan elemen berikutnya',
  fs: 'Posisi tangan tidak sesuai standar FS saat memegang part',
  kpm: 'Mata tidak melihat titik cek sebelum melanjutkan',
  kpt: 'Tangan kiri tidak menahan part saat pengencangan',
  kpk: 'Tumpuan kaki keluar dari marking area kerja',
}
const NG_REASON = {
  uk: 'Urutan gerakan berbeda dari TSK',
  fs: 'Pose tangan berbeda dari pola FS',
  kpm: 'Arah pandang tidak ke titik cek',
  kpt: 'Gerakan tangan tidak sesuai SOP',
  kpk: 'Posisi kaki di luar zona',
  muri: 'Pose tubuh di luar batas ergonomi',
  mura: 'Durasi elemen bervariasi',
  muda: 'Gerakan tanpa nilai tambah',
}
const UNKNOWN_REASON = [
  'Area tangan tertutup body unit',
  'Kamera bergeser keluar area kerja',
  'Operator keluar frame',
  'Pencahayaan kurang',
]

// RNG deterministik supaya hasil dummy bisa diulang
function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
function hash(str) {
  let h = 2166136261
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

export const MIN_ANNOTATIONS = 3 // usulan: minimal video teranotasi per job sebelum model dilatih

/**
 * Template waktu elemen dari anotasi: rata-rata posisi relatif (0..1) mulai/selesai tiap elemen,
 * plus frekuensi NG per elemen × kolom. Dipakai "model" untuk memotong video & menilai.
 */
export function buildTemplate(annotations, elements) {
  const tpl = {}
  for (const e of elements) {
    const segs = annotations.map((a) => ({ seg: a.segments.find((s) => s.elNo === e.no), dur: a.durationSec })).filter((x) => x.seg && x.dur > 0 && x.seg.end > x.seg.start)
    if (!segs.length) continue
    const ng = {}
    for (const col of ALL_COLS) ng[col.key] = segs.filter((x) => x.seg.labels?.[col.key] === 'NG').length / segs.length
    tpl[e.no] = {
      s: segs.reduce((a, x) => a + x.seg.start / x.dur, 0) / segs.length,
      e: segs.reduce((a, x) => a + x.seg.end / x.dur, 0) / segs.length,
      n: segs.length,
      ng,
    }
  }
  return tpl
}

/**
 * MOCK analisa AI. Mengembalikan raw confidence per elemen × kolom.
 * - trained: model job hasil "Latih Model" dari anotasi ({ version, template, nAnnotations }).
 *   Tanpa model, confidence rendah sehingga banyak "Tidak Terdeteksi".
 * - Waktu elemen di video mengikuti template anotasi (bila ada), selain itu dibagi rata.
 * ai_result OK/NG ditentukan "model"; UNKNOWN diterapkan di UI lewat ambang (VA-02).
 */
export function mockAnalyze({ jobId, model, durationSec, run, trained }) {
  const r = rng(hash(`${jobId}|${model}|${run}`))
  const elements = ELEMENTS[jobId].filter((e) => e.variant === 'All' || e.variant === model)
  const dur = durationSec > 0 ? durationSec : TAKT_TIME
  const tpl = trained?.template || {}
  const n = trained?.nAnnotations || 0
  // makin banyak anotasi, makin yakin (maks +0.08); tanpa model -0.25
  const boost = trained ? Math.min(0.08, n * 0.015) : -0.25
  const cells = {}
  let ngBudget = 2 + Math.floor(r() * 2)
  elements.forEach((e, i) => {
    const t = tpl[e.no]
    const t0 = t ? t.s * dur : (i * dur) / elements.length
    const t1 = t ? t.e * dur : ((i + 1) * dur) / elements.length
    for (const col of ALL_COLS) {
      const roll = r()
      const ngChance = 0.1 + (t ? t.ng[col.key] * 0.5 : 0)
      let ai = 'OK'
      let conf = 0.8 + r() * 0.19
      if (roll < ngChance && ngBudget > 0) {
        ai = 'NG'; ngBudget--; conf = 0.74 + r() * 0.22
      } else if (roll < ngChance + (trained ? 0.08 : 0.1)) {
        conf = 0.38 + r() * 0.3
      }
      conf = Math.max(0.2, Math.min(0.99, conf + boost))
      const ts = t0 + r() * (t1 - t0) * 0.6
      const isM3 = M3_COLS.some((c) => c.key === col.key)
      cells[`${e.no}|${col.key}`] = {
        ai,
        conf: Math.round(conf * 100) / 100,
        ts: Math.round(Math.min(dur, ts) * 10) / 10,
        te: Math.round(Math.min(dur, Math.max(ts + 0.5, t1)) * 10) / 10,
        seg: [Math.round(t0 * 10) / 10, Math.round(t1 * 10) / 10],
        reason: ai === 'NG' ? NG_REASON[col.key] : conf < 0.7 ? (trained ? UNKNOWN_REASON[Math.floor(r() * UNKNOWN_REASON.length)] : 'Model job belum dilatih dari anotasi') : 'Sesuai pola anotasi standar',
        detail: ai === 'NG' ? (isM3 ? TEMUAN_3M[col.key][Math.floor(r() * TEMUAN_3M[col.key].length)] : SW_NG_TEXT[col.key]) : '',
      }
    }
  })
  // VA-03 (fase 2): estimasi waktu 1 cycle dari video
  const cycleSec = Math.round((TAKT_TIME - 4 + r() * 10) * 10) / 10
  return {
    model_version: trained ? trained.version : 'belum-dilatih (baseline)',
    trained: !!trained,
    elements,
    cells,
    cycleSec,
    durationSec: dur,
  }
}
