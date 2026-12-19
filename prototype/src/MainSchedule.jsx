import React from 'react'
import { SCHEDULE, OBSERVER } from './data.js'

/** F-05 Main Schedule (ringkas): daftar jadwal Tanggal Berjalan. */
export default function MainSchedule({ jobs, schedule, findings, onOpen }) {
  return (
    <div className="screen">
      <div className="page-head">
        <div className="page-title">Main Schedule – My Activity</div>
        <div className="head-actions"><span className="pill">Tanggal Berjalan {SCHEDULE.tanggal}</span><span className="pill red">Shift {SCHEDULE.shift}</span></div>
      </div>
      <div className="card">
        <table className="grid">
          <thead>
            <tr><th>No</th><th>Job</th><th>Pos</th><th>Operator</th><th>Observer</th><th>Model</th><th className="center">Status</th><th className="center">Temuan Open</th><th /></tr>
          </thead>
          <tbody>
            {jobs.map((j, i) => {
              const s = schedule[j.id] || { status: 'Plan' }
              const open = findings.filter((f) => f.jobId === j.id && f.status === 'Open').length
              return (
                <tr key={j.id}>
                  <td>{i + 1}</td><td><b>{j.name}</b></td><td>{j.pos}</td><td>{j.operator}</td><td>{OBSERVER.name}</td>
                  <td>{s.model || '-'}</td>
                  <td className="center"><span className={`status ${s.status === 'Actual' ? 'applied' : 'wait'}`}>{s.status}</span></td>
                  <td className="center">{open || '-'}</td>
                  <td className="right">
                    <button className={`btn sm ${s.status === 'Actual' ? 'ghost' : 'primary'}`} onClick={() => onOpen(j.id)}>
                      {s.status === 'Actual' ? 'Lihat / Edit' : 'Lakukan SWO'}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="muted small">Jadwal dummy untuk prototipe. Klik "Lakukan SWO" untuk membuka Detail SW Observasi.</p>
    </div>
  )
}
