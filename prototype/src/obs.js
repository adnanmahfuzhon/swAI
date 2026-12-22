import { elementsOf, SW_COLS, M3_COLS, ITEMS, jobById } from './data.js'
import { cycleStats } from './ai.js'
import { uid } from './store.js'

export const obsKey = (jobId, day) => `${jobId}|${day}`

export function emptyObs(jobId, day) {
  return {
    jobId, day, model: '', sw: { cells: {}, body: {}, saved: false }, m3: { cells: {}, body: {}, saved: false },
    safety: {}, cycles: [], cycleVideo: [], video: null, evidence: null, ai: null, actual: false,
  }
}

/** Hasil gabungan satu item check (kolom) untuk tabel Detail SWO. */
export function colResult(o, part, col) {
  if (!o) return null
  const els = elementsOf(o.jobId)
  const vals = els.map((e) => o[part].cells[`${e.no}|${col}`]?.res)
  if (vals.some((v) => v === 'NG')) return 'NG'
  if (vals.every((v) => v === 'OK')) return 'OK'
  return null
}

/** Validasi check sheet satu bagian (SW / 3M). Mengembalikan daftar pesan error. */
export function validatePart(o, part) {
  const cols = part === 'sw' ? SW_COLS : M3_COLS
  const errs = []
  const els = elementsOf(o.jobId)
  for (const c of cols) {
    for (const e of els) {
      const cell = o[part].cells[`${e.no}|${c.key}`]
      if (!cell?.res) { errs.push(`${c.short} elemen ${e.no}: Hasil belum diisi`); continue }
      if (cell.res === 'NG') {
        if (part === 'sw' && !cell.detail?.trim()) errs.push(`${c.short} elemen ${e.no}: detail NG belum diisi`)
        if (part === 'm3' && !cell.temuan) errs.push(`${c.short} elemen ${e.no}: temuan NG belum dipilih`)
        if (!cell.photo) errs.push(`${c.short} elemen ${e.no}: bukti foto NG belum ada`)
      }
    }
  }
  return errs
}

/** Temuan (NG) dari satu observasi → baris Rangkuman Temuan SWO. */
export function findingsFromObs(o) {
  const out = []
  const els = elementsOf(o.jobId)
  for (const [part, cols] of [['sw', SW_COLS], ['m3', M3_COLS]])
    for (const c of cols)
      for (const e of els) {
        const cell = o[part].cells[`${e.no}|${c.key}`]
        if (cell?.res !== 'NG') continue
        const aiCell = part === 'sw' ? o.ai?.cells?.[`${e.no}|${c.key}`] : null
        out.push({
          id: uid(), day: o.day, jobId: o.jobId, model: o.model, item: c.short, col: c.key, elNo: e.no, elName: e.el,
          detail: part === 'sw' ? cell.detail : cell.temuan, source: cell.src || 'MANUAL', status: 'Open',
          memberVoice: '', countermeasure: '', due: '', bukti: cell.photo || null,
          video: o.video && aiCell ? { ...o.video, ts: aiCell.ts, te: aiCell.te } : null,
          frames: [cell.photo].filter(Boolean),
        })
      }
  for (const it of ITEMS.filter((i) => i.cat === 'SAFETY'))
    if (o.safety[it.id] === 'NG')
      out.push({ id: uid(), day: o.day, jobId: o.jobId, model: o.model, item: it.item, col: it.id, elNo: null, detail: o.safety[`${it.id}_detail`] || 'Temuan safety', source: 'MANUAL', status: 'Open', memberVoice: '', countermeasure: '', due: '', bukti: null, video: null, frames: [] })
  const st = cycleStats(o.cycles || [])
  if (st?.over)
    out.push({ id: uid(), day: o.day, jobId: o.jobId, model: o.model, item: 'Waktu siklus', col: 'cycle', elNo: null, detail: `Rata-rata ${st.avg} dtk melebihi takt (+${st.lebih} dtk)`, source: o.cycleVideo?.some(Boolean) ? 'AI' : 'MANUAL', status: 'Open', memberVoice: '', countermeasure: '', due: '', bukti: null, video: o.video ? { ...o.video, ts: 0, te: Math.min(o.video.dur || 0, 8) } : null, frames: [] })
  return out
}

/**
 * Konfirmasi observer atas usulan AI → data latih (AN-04, usulan).
 * Sama dengan AI → langsung label valid; beda dengan AI → masuk antrian Review & Validasi.
 */
export function feedbackFromObs(o) {
  const agree = []
  const differ = []
  if (!o.ai) return { agree, differ }
  for (const [k, aiCell] of Object.entries(o.ai.cells)) {
    const [elNo, col] = k.split('|')
    const res = o.sw.cells[k]?.res
    if (!res) continue
    if (aiCell.ai === res) agree.push(k)
    else differ.push({ id: uid(), jobId: o.jobId, elNo: Number(elNo), col, label: res, ai: aiCell.ai === 'MANUAL' ? 'cek manual' : aiCell.ai, aiConf: aiCell.conf, annotator: 'WAWAN SISMANTO (observer)', ts: aiCell.ts, note: o.sw.cells[k]?.detail || '', status: 'Menunggu', video: o.video, vehicle: o.model, source: 'Konfirmasi observer' })
  }
  return { agree, differ }
}

export const jobLabel = (id) => { const j = jobById(id); return j ? `${j.name}` : id }
