import React from 'react'
import { Icon } from './ui.jsx'
import { TODAY, MONTH, YEAR, jobById } from './data.js'
import { obsKey } from './obs.js'

const PP = [
  { id: 'PP1', src: 'Henkaten', jobId: 'J02', note: 'Operator pengganti (man henkaten) mulai shift ini', day: TODAY },
  { id: 'PP2', src: 'Nutrunner Torque', jobId: 'J09', note: 'Torque seat belt LH di bawah batas 2× dalam 1 jam', day: TODAY },
  { id: 'PP3', src: 'Andon', jobId: 'J06', note: 'Andon tarik 3× – cowl louver tidak masuk clip', day: TODAY - 1 },
]

/** Poin Prioritas (DEV) – notifikasi yang memicu SWO */
export default function Prioritas({ schedule, setSchedule, go, notify }) {
  function lakukan(p) {
    const k = obsKey(p.jobId, TODAY)
    if (!schedule[k]) setSchedule((s) => ({ ...s, [k]: { status: 'Plan', ai: false, priority: true } }))
    notify(`SWO prioritas dibuat untuk ${jobById(p.jobId).name} hari ini`)
    go('jadwal', { detail: { jobId: p.jobId, day: TODAY } })
  }
  return (
    <main className="page">
      <h1 className="h1">Poin Prioritas</h1>
      <div className="card tbl-scroll">
        <table className="grid">
          <thead><tr><th>No</th><th>Tanggal</th><th>Sumber</th><th>Job / Pos</th><th>Keterangan</th><th /></tr></thead>
          <tbody>
            {PP.map((p, i) => {
              const j = jobById(p.jobId)
              const done = schedule[obsKey(p.jobId, TODAY)]?.status === 'Actual'
              return (
                <tr key={p.id}>
                  <td>{i + 1}</td><td>{p.day}/{MONTH}/{YEAR}</td><td><span className="pill-warn">{p.src}</span></td><td><b>{j.name}</b><div className="muted xs">{j.pos}</div></td><td>{p.note}</td>
                  <td>{done ? <span className="pill-green">Sudah SWO</span> : <button className="btn primary sm" onClick={() => lakukan(p)}><Icon name="next" size={13} /> Lakukan SWO</button>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="muted small">Halaman DEV yang sudah ada (tidak diubah desainnya); data di sini contoh.</p>
    </main>
  )
}
