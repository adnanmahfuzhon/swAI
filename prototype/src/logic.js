import { ALL_COLS, ITEM_CHECKS, M3_COLS } from './data.js'

export const DEFAULT_THRESHOLD = 0.7 // VA-02 (usulan)

export const fmtTs = (s) => {
  const v = Math.max(0, Math.floor(s || 0))
  return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`
}
export const pct = (c) => `${Math.round(c * 100)}%`
export const isM3 = (col) => M3_COLS.some((c) => c.key === col)
export const colLabel = (col) => ALL_COLS.find((c) => c.key === col)?.label || col

/** Hasil AI efektif setelah ambang confidence (VA-02). */
export function aiEffective(cell, threshold) {
  if (!cell) return 'UNKNOWN'
  return cell.conf < threshold ? 'UNKNOWN' : cell.ai
}

/**
 * Hasil final satu sel di layar Hasil AI.
 * override: { result: 'OK'|'NG', detail } dari observer.
 * source mengikuti VA-01: AI | MANUAL | AI_OVERRIDDEN.
 */
export function finalCell(cell, override, threshold) {
  const eff = aiEffective(cell, threshold)
  if (override) {
    const same = eff !== 'UNKNOWN' && override.result === eff
    return {
      final: override.result,
      source: same ? 'AI' : eff === 'UNKNOWN' ? 'MANUAL' : 'AI_OVERRIDDEN',
      detail: override.detail ?? (same ? cell.detail : ''),
      foto: override.foto || null,
      eff,
    }
  }
  if (eff === 'UNKNOWN') return { final: null, source: 'AI', detail: '', foto: null, eff }
  return { final: eff, source: 'AI', detail: cell.detail, foto: null, eff }
}

/** Hasil item di Detail SW diturunkan dari kolom checksheet (FSD F-06, usulan). */
export function deriveItem(item, elements, sheet) {
  if (!item.cols.length) return { result: null }
  let anyNg = false
  let allOk = true
  let anyAi = false
  let pending = 0
  for (const e of elements) {
    for (const col of item.cols) {
      const c = sheet[`${e.no}|${col}`]
      if (c?.source && c.source !== 'MANUAL') anyAi = true
      if (c?.needsManual && !c.final) pending++
      if (c?.final === 'NG') anyNg = true
      if (c?.final !== 'OK') allOk = false
    }
  }
  return { result: anyNg ? 'NG' : allOk ? 'OK' : null, anyAi, pending }
}

export function sheetStats(elements, sheet, cols) {
  let ok = 0, ng = 0, empty = 0, pending = 0
  for (const e of elements)
    for (const col of cols) {
      const c = sheet[`${e.no}|${col}`]
      if (c?.final === 'OK') ok++
      else if (c?.final === 'NG') ng++
      else { empty++; if (c?.needsManual) pending++ }
    }
  return { ok, ng, empty, pending }
}

export { ITEM_CHECKS }
