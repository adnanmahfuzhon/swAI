import React, { useState } from 'react'
import { SourceBadge } from './AiResult.jsx'
import PhotoInput from './PhotoInput.jsx'
import { fmtTs } from './logic.js'
import { useVideoUrl } from './store.js'

function VideoAt({ videoId, ts }) {
  const url = useVideoUrl(videoId)
  if (!url) return <div className="no-video sm">Video tidak tersedia di browser ini.</div>
  return <video className="sum-video" src={`${url}#t=${ts}`} controls playsInline />
}

/** F-12 Summary Temuan SW (ringkas): tindak lanjut temuan dari observasi. */
export default function Summary({ findings, setFindings }) {
  const [filter, setFilter] = useState('Open')
  const [openId, setOpenId] = useState(null)
  const [err, setErr] = useState('')
  const list = findings.filter((f) => filter === 'Semua' || f.status === filter)
  const cur = findings.find((f) => f.id === openId)
  const upd = (patch) => setFindings((fs) => fs.map((f) => (f.id === openId ? { ...f, ...patch } : f)))

  function close() {
    if (!cur.countermeasure?.trim()) return setErr('Countermeasure wajib diisi sebelum Close.')
    if (!cur.bukti) return setErr('Bukti Improvement wajib diupload sebelum Close.')
    upd({ status: 'Close' }); setErr(''); setOpenId(null)
  }

  return (
    <div className="screen">
      <div className="page-head">
        <div className="page-title">Summary Temuan SW Observasi</div>
        <div className="head-actions">
          <div className="toggle">
            {['Open', 'Close', 'Semua'].map((s) => (
              <button key={s} className={filter === s ? 'on' : ''} onClick={() => setFilter(s)}>
                {s} ({s === 'Semua' ? findings.length : findings.filter((f) => f.status === s).length})
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="card">
        <div className="table-wrap">
          <table className="grid">
            <thead>
              <tr><th>No</th><th>Tanggal</th><th>Job · Model</th><th>Item / Elemen</th><th>Temuan Problem</th><th>Sumber</th><th>Foto</th><th>Due Date</th><th className="center">Status</th><th /></tr>
            </thead>
            <tbody>
              {list.map((f, i) => (
                <tr key={f.id}>
                  <td>{i + 1}</td><td>{f.tanggal}</td><td>{f.jobName} · {f.model}</td>
                  <td>{f.item}{f.elName ? <div className="muted small">{f.elNo}. {f.elName}</div> : null}</td>
                  <td>{f.detail}</td>
                  <td><SourceBadge source={f.source} /></td>
                  <td>{f.foto ? <img className="thumb" src={f.foto} alt="" /> : '-'}</td>
                  <td>{f.due || '-'}</td>
                  <td className="center"><span className={`status ${f.status === 'Open' ? 'wait' : 'done'}`}>{f.status}</span></td>
                  <td className="right"><button className="btn ghost sm" onClick={() => { setOpenId(f.id); setErr('') }}>Tindak lanjut</button></td>
                </tr>
              ))}
              {!list.length && <tr><td colSpan={10} className="muted center">Tidak ada temuan {filter !== 'Semua' ? filter : ''}. Temuan muncul setelah Simpan &amp; Rekam Actual.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {cur && (
        <div className="modal-back" onClick={() => setOpenId(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Tindak Lanjut Temuan</h3>
            <p className="muted">{cur.tanggal} · {cur.jobName} · {cur.model} · {cur.item}{cur.elName ? ` · elemen ${cur.elNo} ${cur.elName}` : ''} · <SourceBadge source={cur.source} /></p>
            <div className="fu-grid">
              <div>
                <label className="lbl">Deskripsi Temuan Problem (NG)</label>
                <div className="box">{cur.detail}</div>
                {cur.foto && <><label className="lbl">Bukti foto temuan</label><img className="thumb lg" src={cur.foto} alt="" /></>}
                {cur.videoId && <><label className="lbl">Evidence video ({fmtTs(cur.ts)})</label><VideoAt videoId={cur.videoId} ts={cur.ts} /></>}
              </div>
              <div className="form">
                <label>Immediate Action / Countermeasure
                  <textarea rows={3} value={cur.countermeasure || ''} disabled={cur.status === 'Close'} onChange={(e) => upd({ countermeasure: e.target.value })} />
                </label>
                <label>Due Date<input type="date" value={cur.due || ''} disabled={cur.status === 'Close'} onChange={(e) => upd({ due: e.target.value })} /></label>
                <label>Bukti Improvement</label>
                {cur.status === 'Close'
                  ? (cur.bukti ? <img className="thumb lg" src={cur.bukti} alt="" /> : '-')
                  : <PhotoInput value={cur.bukti} onChange={(bukti) => upd({ bukti })} label="Upload Bukti Improvement" />}
                <label>Feedback SH / DpH<textarea rows={2} value={cur.feedback || ''} onChange={(e) => upd({ feedback: e.target.value })} /></label>
                {err && <div className="txt-ng small">{err}</div>}
              </div>
            </div>
            <div className="modal-actions spread">
              <span className="muted small">Perubahan tersimpan otomatis.</span>
              <div className="row">
                {cur.status === 'Close'
                  ? <button className="btn ghost" onClick={() => upd({ status: 'Open' })}>Buka lagi (Open)</button>
                  : <button className="btn ghost" onClick={close}>Close Temuan</button>}
                <button className="btn primary" onClick={() => setOpenId(null)}>Selesai</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
