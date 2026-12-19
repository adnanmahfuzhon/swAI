import React, { useEffect, useRef, useState } from 'react'
import { TAKT_TIME } from './data.js'
import { fmtTs } from './logic.js'

export function evalCycles(c, takt = TAKT_TIME) {
  const vals = c.map(Number)
  if (vals.some((v) => !(v > 0))) return null
  const avg = vals.reduce((a, b) => a + b, 0) / 5
  return {
    avg: Math.round(avg * 10) / 10,
    fluk: Math.round((Math.max(...vals) - Math.min(...vals)) * 10) / 10,
    eff: Math.round((takt / avg) * 100),
    over: avg > takt,
    lebih: Math.round(avg - takt),
  }
}

/** F-07 Pengukuran Waktu Siklus 5X (layar existing, dibuat berfungsi). */
export default function Stopwatch({ initial, aiCycle, onApply, onClose }) {
  const [vals, setVals] = useState(() => initial?.length === 5 ? initial.map(String) : ['', '', '', '', ''])
  const [running, setRunning] = useState(null) // index
  const [now, setNow] = useState(0)
  const startRef = useRef(0)

  useEffect(() => {
    if (running === null) return
    const id = setInterval(() => setNow((performance.now() - startRef.current) / 1000), 100)
    return () => clearInterval(id)
  }, [running])

  const set = (i, v) => setVals((a) => a.map((x, j) => (j === i ? v : x)))
  function toggle(i) {
    if (running === i) {
      set(i, String(Math.round(((performance.now() - startRef.current) / 1000) * 10) / 10))
      setRunning(null)
    } else {
      if (running !== null) return
      startRef.current = performance.now(); setNow(0); setRunning(i)
    }
  }
  const ev = evalCycles(vals)

  return (
    <div className="modal-back">
      <div className="modal">
        <h3>Ukur Waktu Kerja 1 Cycle : 5X</h3>
        <p className="muted">Standar Takt Time: <b>{TAKT_TIME} s</b> (Master Checksheet). Tekan Start/Stop per siklus, atau ketik detiknya.</p>
        <div className="sw-grid">
          {vals.map((v, i) => {
            const n = Number(v)
            const diff = n > 0 ? Math.round(n - TAKT_TIME) : null
            return (
              <div key={i} className={`sw-cyc ${n > TAKT_TIME ? 'over' : ''}`}>
                <div className="muted small">Siklus #{i + 1}</div>
                <div className="sw-time">{running === i ? fmtTs(now) : n > 0 ? fmtTs(n) : '00:00'}</div>
                <input type="number" min="0" step="0.1" inputMode="decimal" value={v} disabled={running === i}
                  onChange={(e) => set(i, e.target.value)} aria-label={`Detik siklus ${i + 1}`} />
                {diff !== null && <span className={`badge ${diff > 0 ? 'ng' : 'ok'}`}>{diff > 0 ? `+${diff}` : diff}s</span>}
                <div className="sw-btns">
                  <button className={`btn sm ${running === i ? 'primary' : 'ghost'}`} disabled={running !== null && running !== i} onClick={() => toggle(i)}>
                    {running === i ? 'Stop' : 'Start'}
                  </button>
                  <button className="btn ghost sm" disabled={running === i} onClick={() => set(i, '')}>Reset</button>
                </div>
              </div>
            )
          })}
        </div>
        <div className="sw-sum">
          <div><span className="muted small">Rata-rata Siklus</span><b>{ev ? `${ev.avg} s` : '-'}</b></div>
          <div><span className="muted small">Fluktuasi Waktu</span><b>{ev ? `${ev.fluk} s` : '-'}</b></div>
          <div><span className="muted small">Status Efisiensi</span><b>{ev ? `${ev.eff}%` : '-'}</b></div>
          <div><span className="muted small">Status Evaluasi</span><b className={ev?.over ? 'txt-ng' : 'txt-ok'}>{ev ? (ev.over ? `OVER (Lebih ${ev.lebih}s)` : 'OK') : '-'}</b></div>
        </div>
        <div className="modal-actions spread">
          <div className="row">
            <button className="btn ghost sm" disabled={running !== null} onClick={() => setVals(['', '', '', '', ''])}>Reset 5 Cycle ke 00:00</button>
            {aiCycle && (
              <button className="btn ghost sm" disabled={running !== null || !vals.some((v) => !(Number(v) > 0))}
                onClick={() => { const i = vals.findIndex((v) => !(Number(v) > 0)); if (i >= 0) set(i, String(aiCycle)) }}>
                Isi 1 siklus dari Video AI ({aiCycle} s)
              </button>
            )}
          </div>
          <div className="row">
            <button className="btn ghost" onClick={onClose}>Batal</button>
            <button className="btn primary" disabled={!ev || running !== null} onClick={() => onApply(vals.map(Number))}>Selesai &amp; Terapkan Waktu</button>
          </div>
        </div>
      </div>
    </div>
  )
}
