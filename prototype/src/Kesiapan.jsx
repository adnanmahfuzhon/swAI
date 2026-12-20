import React from 'react'
import { JOBS, MODELS, MIN_CYCLES, CAT_NAME, aiCats, aiVehicles, vehOf } from './data.js'

/** Kesiapan Video AI per job × model kendaraan: posisi kamera, siklus anotasi disetujui, model aktif. */
export default function Kesiapan({ aiModels, positions, learn, review }) {
  const waiting = {}
  const seen = new Set()
  for (const r of review) {
    if (r.status !== 'Menunggu') continue
    const k = `${r.jobId}|${vehOf(r)}`
    const c = `${k}|${r.annId || r.source}|${r.cycle || 1}`
    if (seen.has(c)) continue
    seen.add(c)
    waiting[k] = (waiting[k] || 0) + 1
  }
  return (
    <div className="tbl-scroll">
      <table className="grid kesiapan">
        <thead><tr><th>Job / Pos</th><th>Posisi kamera</th>{MODELS.map((m) => <th key={m}>{m}</th>)}<th>Kategori dipelajari</th></tr></thead>
        <tbody>
          {JOBS.map((j) => {
            const m = aiModels[j.id]
            const veh = aiVehicles(j.id, m)
            const pos = positions.filter((x) => x.jobId === j.id && x.status === 'Active').length
            return (
              <tr key={j.id}>
                <td><b>{j.name}</b><div className="muted xs">{j.pos}</div></td>
                <td>{pos ? <span className="st-pill ok">{pos} aktif</span> : <span className="st-pill grey">Belum diatur</span>}</td>
                {MODELS.map((v) => {
                  if (veh.includes(v)) return <td key={v}><span className="st-pill ok" title={m.version}>AI siap</span></td>
                  const n = learn[`${j.id}|${v}`] || 0
                  const w = waiting[`${j.id}|${v}`] || 0
                  if (!n && !w) return <td key={v} className="muted xs">Belum ada</td>
                  return (
                    <td key={v}>
                      <span className="meter sm"><div className="ok" style={{ width: `${Math.min(100, (n / MIN_CYCLES) * 100)}%` }} /></span>
                      <div className="xs">{n}/{MIN_CYCLES} siklus{w ? <span className="txt-warn"> · {w} review</span> : ''}</div>
                    </td>
                  )
                })}
                <td className="xs">{m ? aiCats(m).map((c) => CAT_NAME[c]).join(', ') : <span className="ai-none">Belum ada pembelajaran</span>}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
