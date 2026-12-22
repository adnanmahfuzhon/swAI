import React, { useMemo, useState } from 'react'
import { Icon, Modal, fmt } from './ui.jsx'
import { Player } from './cam.jsx'
import { useVideoUrl } from './store.js'
import { JOBS, ORG, SHIFT, OBSERVER, MONTH, YEAR, DAYS_IN_MONTH, jobById } from './data.js'

const PER = 10

/** A11 – Rangkuman Temuan SWO (DEV) + kolom Evidence klip video (usulan) */
export default function Rangkuman({ findings, setFindings, notify }) {
  const [from, setFrom] = useState(1)
  const [to, setTo] = useState(DAYS_IN_MONTH)
  const [status, setStatus] = useState('Semua')
  const [page, setPage] = useState(0)
  const [ev, setEv] = useState(null)
  const [draft, setDraft] = useState({})

  const rows = useMemo(() => findings
    .filter((f) => f.day >= from && f.day <= to && (status === 'Semua' || f.status === status))
    .sort((a, b) => b.day - a.day), [findings, from, to, status])
  const pages = Math.max(1, Math.ceil(rows.length / PER))
  const view = rows.slice(page * PER, page * PER + PER)

  const upd = (id, patch) => setFindings((fs) => fs.map((f) => (f.id === id ? { ...f, ...patch } : f)))
  const dv = (id, k, def) => draft[`${id}|${k}`] ?? def
  const setD = (id, k, v) => setDraft((d) => ({ ...d, [`${id}|${k}`]: v }))
  function saveField(f, k) {
    const v = dv(f.id, k, f[k]) || ''
    if (!v.trim()) return notify('Isi dulu sebelum Save', 'warn')
    upd(f.id, { [k]: v.trim() })
    notify(`${k === 'memberVoice' ? 'Member Voice' : 'Countermeasure'} tersimpan`)
  }
  function toggleStatus(f) {
    if (f.status === 'Close') return upd(f.id, { status: 'Open' })
    if (!f.countermeasure) return notify('Countermeasure wajib disimpan sebelum Close', 'warn')
    if (!f.due) return notify('Isi due date dulu', 'warn')
    upd(f.id, { status: 'Close' })
    notify('Temuan di-Close')
  }

  return (
    <main className="page">
      <h1 className="h1">Rangkuman Temuan SWO</h1>
      <div className="card row gap wrap filters">
        <label className="fld">Date Range
          <span className="row gap-s">
            <select value={from} onChange={(e) => { setFrom(Number(e.target.value)); setPage(0) }}>{Array.from({ length: DAYS_IN_MONTH }, (_, i) => <option key={i} value={i + 1}>{i + 1} Des {YEAR}</option>)}</select>
            <span>–</span>
            <select value={to} onChange={(e) => { setTo(Number(e.target.value)); setPage(0) }}>{Array.from({ length: DAYS_IN_MONTH }, (_, i) => <option key={i} value={i + 1}>{i + 1} Des {YEAR}</option>)}</select>
          </span></label>
        <label className="fld">Status
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(0) }}>{['Semua', 'Open', 'Close'].map((s) => <option key={s}>{s}</option>)}</select></label>
      </div>

      <div className="card mt-s tbl-scroll">
        <table className="grid rk">
          <thead><tr>
            <th>No</th><th>Tanggal</th><th>Line</th><th>Shift</th><th>EIS/SOP No</th><th>Job / Pos</th><th>Temuan Problem</th><th>Observee</th><th>Observer</th>
            <th>Member Voice</th><th>Countermeasure</th><th>Evidence</th><th>Due date</th><th>Status</th>
          </tr></thead>
          <tbody>
            {view.map((f, i) => {
              const j = jobById(f.jobId)
              return (
                <tr key={f.id}>
                  <td>{page * PER + i + 1}</td>
                  <td className="nowrap">{f.day}/{MONTH}/{YEAR}</td><td className="small">{ORG.line}</td><td>{SHIFT}</td><td>{j.eis}</td>
                  <td className="small"><b>{j.name}</b><br />{j.pos}</td>
                  <td className="tp"><b>{f.item}{f.elNo ? ` · elemen ${f.elNo}` : ''}</b><div>{f.detail}</div>
                    {f.source !== 'MANUAL' && <span className="pill-ai sm"><Icon name="sparkle" size={10} /> Video AI{f.source === 'AI_OVERRIDDEN' ? ' · diubah observer' : ''}</span>}</td>
                  <td className="small">{j.observee}</td><td className="small">{OBSERVER.name}</td>
                  {['memberVoice', 'countermeasure'].map((k) => (
                    <td key={k} className="inp">
                      <textarea rows={2} value={dv(f.id, k, f[k])} placeholder={k === 'memberVoice' ? 'Suara member' : 'Tindakan perbaikan'} onChange={(e) => setD(f.id, k, e.target.value)} />
                      <button className="btn primary xs" onClick={() => saveField(f, k)}>Save</button>
                      {f[k] && dv(f.id, k, f[k]) === f[k] && <span className="txt-ok xs">✓ tersimpan</span>}
                    </td>
                  ))}
                  <td className="center">
                    {f.video || f.bukti ? <button className="btn ghost xs" onClick={() => setEv(f)}><Icon name={f.video ? 'video' : 'camera'} size={12} /> Lihat</button> : <span className="muted">-</span>}
                  </td>
                  <td><input type="date" className="date" value={f.due || ''} min={`${YEAR}-12-01`} onChange={(e) => upd(f.id, { due: e.target.value })} /></td>
                  <td><button className={`stbtn ${f.status === 'Close' ? 'close' : 'open'}`} onClick={() => toggleStatus(f)} title={f.status === 'Open' ? 'Klik untuk Close' : 'Klik untuk buka lagi'}>{f.status}</button></td>
                </tr>
              )
            })}
            {!view.length && <tr><td colSpan={14} className="center muted">Belum ada temuan. Temuan muncul setelah observasi disimpan sebagai Actual.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="row between mt-s small">
        <span>Tampilkan {view.length} data dari {rows.length}</span>
        <span className="row gap-s"><button className="btn ghost xs" disabled={page === 0} onClick={() => setPage(page - 1)}>‹</button>{page + 1} / {pages}<button className="btn ghost xs" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>›</button></span>
      </div>
      {ev && <EvidencePop f={ev} onClose={() => setEv(null)} />}
    </main>
  )
}

function EvidencePop({ f, onClose }) {
  const url = useVideoUrl(f.video?.videoId)
  const [full, setFull] = useState(false)
  const loop = useMemo(() => (f.video && !full ? [f.video.ts, Math.max(f.video.te, f.video.ts + 2)] : null), [f, full])
  const frames = [f.bukti, ...(f.frames || [])].filter((x, i, a) => x && a.indexOf(x) === i)
  return (
    <Modal onClose={onClose}>
      <div className="m-head"><h2>Evidence · {f.elNo ? `Elemen ${f.elNo} · ` : ''}{jobById(f.jobId).name}</h2><button className="icon-btn" onClick={onClose} aria-label="Tutup"><Icon name="x" /></button></div>
      <div className="m-body">
        {f.video ? (
          <>
            <Player key={String(full)} url={url} sim={f.video.sim} loop={loop} autoPlay controls={full && !f.video.sim} className="ev-player" />
            <div className="row between small">
              <span>{full ? `Video lengkap · ${fmt(f.video.dur)}` : `Klip ${fmt(f.video.ts)}–${fmt(loop[1])} · diputar berulang`}</span>
              <button className="link" onClick={() => setFull(!full)}>{full ? 'Kembali ke klip' : 'Video lengkap'}</button>
            </div>
          </>
        ) : <div className="muted small">Temuan manual – tanpa video.</div>}
        {frames.length > 0 && <><b className="small mt db">Frame bukti ({frames.length})</b><div className="row gap-s">{frames.map((s, i) => <img key={i} className="thumb lg" src={s} alt={`Bukti ${i + 1}`} />)}</div></>}
        <div className="small mt-s"><b>Temuan:</b> {f.item} – {f.detail}</div>
      </div>
    </Modal>
  )
}
