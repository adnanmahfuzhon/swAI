import { elementsOf, AI_COLS, MIN_CONF, TAKT, aiCats } from './data.js'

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
const hash = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0 }

const NG_TEXT = {
  uk: 'Urutan tertukar dengan elemen berikutnya',
  fs: 'Posisi tangan tidak sesuai standar FS',
  kp: 'Tangan kiri tidak menahan part saat pengencangan',
}

/**
 * Siklus dari tap marker saat rekam: markers = detik mulai tiap siklus, end = detik stop rekam.
 * Mengembalikan [{ c, start, end, sec }]
 */
export function cyclesFromMarkers(markers, end) {
  const out = []
  for (let i = 0; i < markers.length; i++) {
    const s = markers[i]
    const e = i + 1 < markers.length ? markers[i + 1] : end
    if (e > s) out.push({ c: i + 1, start: Math.round(s * 10) / 10, end: Math.round(e * 10) / 10, sec: Math.round((e - s) * 10) / 10 })
  }
  return out
}

/**
 * MOCK analisa Video AI (A5): potong elemen per siklus, usulan OK/NG + keyakinan.
 * Pola potongan elemen memakai template dari label valid (bila ada), selain itu dibagi rata.
 * Hasil bergantung pada model job (lebih banyak label valid → keyakinan lebih tinggi).
 */
export function analyze({ jobId, model, cycles, aiModel, seed }) {
  const r = rng(hash(`${jobId}|${model}|${seed}`))
  const els = elementsOf(jobId)
  const tpl = aiModel?.template
  const boost = aiModel ? Math.min(0.06, (aiModel.nLabels || 0) / 20000) : -0.2
  const segments = cycles.map((cy) => {
    let acc = 0
    const weights = els.map((e) => tpl?.[e.no] || 1)
    const total = weights.reduce((a, b) => a + b, 0)
    return els.map((e, i) => {
      const s = cy.start + (acc / total) * cy.sec
      acc += weights[i]
      return { elNo: e.no, start: Math.round(s * 10) / 10, end: Math.round((cy.start + (acc / total) * cy.sec) * 10) / 10 }
    })
  })
  // satu siklus contoh tempat temuan terlihat paling jelas
  const focus = cycles.length > 1 ? 1 : 0
  const cells = {}
  let ng = 1 + Math.floor(r() * 2)
  els.forEach((e) => {
    for (const col of AI_COLS.filter((c) => aiCats(aiModel).includes(c))) {
      const roll = r()
      let ai = 'OK'
      let conf = 0.86 + r() * 0.12
      if (roll < 0.12 && ng > 0) { ai = 'NG'; ng--; conf = 0.76 + r() * 0.14 }
      else if (roll < 0.2) conf = 0.45 + r() * 0.22
      conf = Math.max(0.3, Math.min(0.99, conf + boost))
      const seg = segments[focus]?.find((s) => s.elNo === e.no)
      cells[`${e.no}|${col}`] = {
        ai: conf < MIN_CONF ? 'MANUAL' : ai,
        conf: Math.round(conf * 100) / 100,
        ts: seg ? seg.start : 0,
        te: seg ? seg.end : 0,
        cycle: focus + 1,
        detail: ai === 'NG' && conf >= MIN_CONF ? NG_TEXT[col] : '',
      }
    }
  })
  return { modelVersion: aiModel?.version || 'baseline (belum dilatih)', segments, cells, focusCycle: focus + 1 }
}

export function cycleStats(secs, takt = TAKT) {
  const v = secs.map(Number).filter((x) => x > 0)
  if (v.length < 5) return null
  const avg = v.reduce((a, b) => a + b, 0) / v.length
  return {
    avg: Math.round(avg * 10) / 10,
    fluk: Math.round((Math.max(...v) - Math.min(...v)) * 10) / 10,
    eff: Math.round((takt / avg) * 1000) / 10,
    over: avg > takt,
    lebih: Math.round(avg - takt),
  }
}

/** Template potongan elemen dari label/anotasi valid: bobot durasi rata-rata per elemen. */
export function buildTemplate(annotations) {
  const sum = {}, n = {}
  for (const a of annotations)
    for (const s of a.segments || [])
      if (s.end > s.start) { sum[s.elNo] = (sum[s.elNo] || 0) + (s.end - s.start); n[s.elNo] = (n[s.elNo] || 0) + 1 }
  const t = {}
  for (const k of Object.keys(sum)) t[k] = sum[k] / n[k]
  return Object.keys(t).length ? t : null
}
