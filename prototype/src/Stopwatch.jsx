import React, { useEffect, useRef, useState } from 'react'
import { Modal, Icon, fmt1 } from './ui.jsx'
import { cycleStats } from './ai.js'
import { TAKT } from './data.js'

/** A8 – Stopwatch 5X. Terisi otomatis dari penanda siklus video bila ada; observer tetap bisa ukur ulang / ubah. */
export default function Stopwatch({ cycles, fromVideo, job, onApply, onClose }) {
  const [vals, setVals] = useState(() => [0, 1, 2, 3, 4].map((i) => (cycles?.[i] ? String(cycles[i]) : '')))
  const [src, setSrc] = useState(() => [0, 1, 2, 3, 4].map((i) => !!fromVideo?.[i] && !!cycles?.[i]))
  const [run, setRun] = useState(false)
  const [now, setNow] = useState(0)
  const t0 = useRef(0)
  const lapStart = useRef(0)

  useEffect(() => {
    if (!run) return
    const id = setInterval(() => setNow((performance.now() - t0.current) / 1000), 100)
    return () => clearInterval(id)
  }, [run])

  const next = vals.findIndex((v) => !v)
  function toggle() {
    if (!run) { t0.current = performance.now() - now * 1000; lapStart.current = now; setRun(true); return }
    lap()
  }
  function lap() {
    if (next < 0) return setRun(false)
    const cur = (performance.now() - t0.current) / 1000
    const sec = Math.round((cur - lapStart.current) * 10) / 10
    lapStart.current = cur
    setVals((v) => v.map((x, i) => (i === next ? String(sec) : x)))
    setSrc((s) => s.map((x, i) => (i === next ? false : x)))
    if (next === 4) setRun(false)
  }
  function reset() { setRun(false); setNow(0); setVals(['', '', '', '', '']); setSrc([false, false, false, false, false]) }

  const st = cycleStats(vals.map((v) => Number(String(v).replace(',', '.'))))
  const anyVideo = src.some(Boolean)

  return (
    <Modal onClose={onClose} className="sw-modal">
      <div className="m-head"><h2>Stopwatch 5X</h2><button className="icon-btn" onClick={onClose} aria-label="Tutup"><Icon name="x" /></button></div>
      <div className="m-body">
        <div className="muted small">{job.name} · {job.pos} · Takt time {TAKT} dtk</div>
        {anyVideo && <div className="banner ai"><Icon name="sparkle" size={14} /> Terisi otomatis dari video (penanda siklus C1–C5). Ubah nilai atau ukur ulang bila perlu.</div>}
        <div className="sw-clock">
          <div className="sw-time">{fmt1(now)}</div>
          <div className="row gap">
            <button className={`btn ${run ? 'danger' : 'primary'}`} onClick={toggle} disabled={next < 0 && !run}>
              {run ? (next === 4 ? 'Stop' : `Lap → Cycle ${next + 1}`) : next < 0 ? 'Semua cycle terisi' : `Start Cycle ${next + 1}`}
            </button>
          </div>
        </div>
        <div className="sw-grid">
          {vals.map((v, i) => (
            <label key={i} className={`sw-cell ${Number(v) > TAKT ? 'over' : ''}`}>
              <span>Cycle {i + 1} {src[i] && <em className="vchip"><Icon name="video" size={10} /> video</em>}</span>
              <input inputMode="decimal" value={v} placeholder="00,0" aria-label={`Cycle ${i + 1} detik`}
                onChange={(e) => { const x = e.target.value.replace(/[^0-9.,]/g, ''); setVals((a) => a.map((y, j) => (j === i ? x : y))); setSrc((s) => s.map((y, j) => (j === i ? false : y))) }} />
              <small>dtk</small>
            </label>
          ))}
        </div>
        <div className="stats4">
          <div><span>Rata-rata</span><b>{st ? `${String(st.avg).replace('.', ',')} dtk` : '-'}</b></div>
          <div><span>Fluktuasi</span><b>{st ? `${String(st.fluk).replace('.', ',')} dtk` : '-'}</b></div>
          <div><span>Efisiensi</span><b>{st ? `${String(st.eff).replace('.', ',')}%` : '-'}</b></div>
          <div><span>Status</span><b className={st ? (st.over ? 'txt-ng' : 'txt-ok') : ''}>{st ? (st.over ? `OVER +${st.lebih} dtk` : 'OK') : '-'}</b></div>
        </div>
      </div>
      <div className="m-foot">
        <button className="btn ghost" onClick={reset}><Icon name="refresh" size={14} /> Reset 5 Cycle ke 00:00</button>
        <span className="grow" />
        <button className="btn success" disabled={!st}
          onClick={() => onApply(vals.map((v) => Number(String(v).replace(',', '.'))), src)}>Selesai &amp; Terapkan Waktu</button>
      </div>
    </Modal>
  )
}
