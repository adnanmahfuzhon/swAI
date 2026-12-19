import React, { useMemo, useRef, useState } from 'react'
import { SW_COLS, M3_COLS, ALL_COLS, TEMUAN_3M } from './data.js'
import { finalCell, fmtTs, pct, isM3, colLabel } from './logic.js'
import { useVideoUrl, grabFrame } from './store.js'
import PhotoInput from './PhotoInput.jsx'

const LABEL = { OK: 'OK', NG: 'NG', UNKNOWN: 'Tidak Terdeteksi' }
const SRC = { AI: 'AI', MANUAL: 'Manual', AI_OVERRIDDEN: 'Override' }

export function ResultChip({ value, small }) {
  const v = value || 'EMPTY'
  const txt = value === 'UNKNOWN' ? (small ? 'TT' : 'Tidak Terdeteksi') : value || '-'
  return <span className={`chip r-${v.toLowerCase()}`}>{txt}</span>
}
export function SourceBadge({ source }) {
  if (!source) return null
  return <span className={`src s-${source.toLowerCase()}`}>{SRC[source]}</span>
}

export default function AiResult({ job, model, video, result, threshold, setThreshold, overrides, setOverrides, onApply, onBack, onRerecord }) {
  const [tab, setTab] = useState('sw')
  const [sel, setSel] = useState(null) // key "no|col"
  const vref = useRef(null)
  const videoUrl = useVideoUrl(video.videoId)
  const [grabErr, setGrabErr] = useState('')
  const cols = tab === 'sw' ? SW_COLS : M3_COLS

  const finals = useMemo(() => {
    const m = {}
    for (const [k, cell] of Object.entries(result.cells)) m[k] = finalCell(cell, overrides[k], threshold)
    return m
  }, [result, overrides, threshold])

  const stats = useMemo(() => {
    const s = { OK: 0, NG: 0, UNKNOWN: 0, pending: 0, overridden: 0 }
    for (const f of Object.values(finals)) {
      s[f.eff]++
      if (!f.final) s.pending++
      if (f.source !== 'AI') s.overridden++
    }
    return s
  }, [finals])

  const seek = (t) => {
    const v = vref.current
    if (!v) return
    v.currentTime = t
    v.play().catch(() => {})
  }

  const setOv = (key, ov) => setOverrides((o) => {
    const n = { ...o }
    if (ov) n[key] = ov; else delete n[key]
    return n
  })
  // ubah sebagian isi override; bila belum ada override, mulai dari saran AI
  const patchOv = (key, patch) => {
    const f = finals[key]
    setOv(key, { result: f.final || 'NG', detail: f.detail, foto: f.foto, ...overrides[key], ...patch })
  }
  async function frameAsPhoto() {
    setGrabErr('')
    try { patchOv(sel, { foto: await grabFrame(videoUrl, selCell.ts + 0.2) }) } catch (e) { setGrabErr(e.message) }
  }

  const markers = Object.entries(result.cells)
    .map(([k, c]) => ({ k, c, eff: finals[k].eff, final: finals[k].final }))
    .filter((m) => m.eff !== 'OK' || m.final === 'NG')

  const selCell = sel ? result.cells[sel] : null
  const selFinal = sel ? finals[sel] : null
  const [selNo, selCol] = sel ? sel.split('|') : []
  const selEl = sel ? result.elements.find((e) => String(e.no) === selNo) : null

  return (
    <div className="screen ai-screen">
      <div className="page-head">
        <button className="btn ghost" onClick={onBack}>← Kembali ke Detail SW Observasi</button>
        <div className="page-title">Hasil Analisa Video AI <span className="tag-new">BARU</span></div>
        <div className="head-actions">
          <button className="btn ghost" onClick={onRerecord}>Rekam ulang</button>
          <button className="btn primary" onClick={() => onApply(finals)}>
            Terapkan ke Checksheet{stats.pending ? ` (${stats.pending} perlu dinilai manual)` : ''}
          </button>
        </div>
      </div>

      {!result.trained && (
        <div className="warn-box" style={{ marginBottom: 10 }}>
          Model untuk job ini belum dilatih dari anotasi, jadi confidence rendah dan banyak "Tidak Terdeteksi". Buat minimal 3 anotasi video di menu <b>Anotasi Video AI</b>, lalu Latih Model.
        </div>
      )}
      <div className="ai-grid">
        <div className="ai-left card">
          <div className="player">
            {videoUrl ? (
              <video ref={vref} src={videoUrl} controls playsInline />
            ) : (
              <div className="no-video">Rekaman tidak tersedia di browser ini.<br />Timestamp tetap ditampilkan.</div>
            )}
          </div>
          <div className="timeline">
            <div className="tl-segs">
              {result.elements.map((e, i) => {
                const sg = result.cells[`${e.no}|uk`]?.seg
                return sg ? <div key={e.no} className="tl-seg" title={`Elemen ${e.no}: ${e.el}`} style={{ left: `${(sg[0] / result.durationSec) * 100}%`, width: `${((sg[1] - sg[0]) / result.durationSec) * 100}%`, opacity: i % 2 ? 0.55 : 0.85 }}>{e.no}</div> : null
              })}
            </div>
            <div className="tl-track">
              {markers.map((m) => (
                <button key={m.k} title={`${colLabel(m.k.split('|')[1])} · elemen ${m.k.split('|')[0]} · ${fmtTs(m.c.ts)}`}
                  className={`tl-mark ${m.final === 'NG' ? 'ng' : 'unk'} ${sel === m.k ? 'sel' : ''}`}
                  style={{ left: `${(m.c.ts / result.durationSec) * 100}%` }}
                  onClick={() => { setSel(m.k); setTab(isM3(m.k.split('|')[1]) ? '3m' : 'sw'); seek(m.c.ts) }} />
              ))}
            </div>
            <div className="tl-legend"><span className="lg ng" /> NG <span className="lg unk" /> Tidak Terdeteksi · klik penanda untuk loncat ke detik video</div>
          </div>
          <dl className="meta">
            <dt>Job / Pos</dt><dd>{job.name} · {job.pos}</dd>
            <dt>Model</dt><dd>{model}</dd>
            <dt>Sumber video</dt><dd>{video.source} · {fmtTs(video.durationSec)}</dd>
            <dt>Model AI</dt><dd>{result.model_version} <span className="muted">(dummy)</span></dd>
            <dt>Segmen elemen</dt><dd>{result.trained ? 'dari template anotasi' : 'dibagi rata (belum ada model)'}</dd>
            <dt>Estimasi 1 cycle</dt><dd>{result.cycleSec} s <span className="muted">· VA-03 fase 2, belum mengisi Stopwatch 5X</span></dd>
          </dl>
          <div className="thr">
            <label>Ambang confidence (VA-02): <b>{pct(threshold)}</b></label>
            <input type="range" min="0.5" max="0.9" step="0.05" value={threshold} onChange={(e) => setThreshold(+e.target.value)} />
            <div className="muted small">Di bawah ambang → "Tidak Terdeteksi", wajib dinilai manual oleh observer.</div>
          </div>
        </div>

        <div className="ai-right">
          <div className="stats">
            <div className="stat ok"><b>{stats.OK}</b><span>OK (saran AI)</span></div>
            <div className="stat ng"><b>{stats.NG}</b><span>NG (saran AI)</span></div>
            <div className="stat unk"><b>{stats.UNKNOWN}</b><span>Tidak Terdeteksi</span></div>
            <div className="stat pend"><b>{stats.pending}</b><span>Belum dinilai</span></div>
            <div className="stat ov"><b>{stats.overridden}</b><span>Diubah observer</span></div>
          </div>

          <div className="card">
            <div className="tabs">
              <button className={tab === 'sw' ? 'on' : ''} onClick={() => setTab('sw')}>Standardize Work</button>
              <button className={tab === '3m' ? 'on' : ''} onClick={() => setTab('3m')}>3M (Muri Mura Muda)</button>
              <span className="muted small tab-hint">Ketuk sel untuk melihat detail & override</span>
            </div>
            <div className="table-wrap">
              <table className="grid ai-table">
                <thead>
                  <tr>
                    <th style={{ width: 36 }}>No</th>
                    <th>Element Kerja</th>
                    <th style={{ width: 44 }}>Rank</th>
                    {cols.map((c) => <th key={c.key} className="center">{c.label}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {result.elements.map((e) => (
                    <tr key={e.no}>
                      <td className="center">{e.no}</td>
                      <td><div className="el">{e.el}</div><div className="muted small">{e.sop}{e.variant !== 'All' ? ` · Variant ${e.variant}` : ''}</div></td>
                      <td className="center">{e.rank}</td>
                      {cols.map((c) => {
                        const k = `${e.no}|${c.key}`
                        const cell = result.cells[k]
                        const f = finals[k]
                        return (
                          <td key={c.key} className={`cell ${sel === k ? 'sel' : ''}`} onClick={() => { setSel(k); seek(cell.ts) }}>
                            <div className="cell-in">
                              <ResultChip value={f.final || (f.eff === 'UNKNOWN' ? 'UNKNOWN' : null)} small />
                              <span className={`conf ${cell.conf < threshold ? 'low' : ''}`}>{pct(cell.conf)}</span>
                            </div>
                            {f.source !== 'AI' && <SourceBadge source={f.source} />}
                          </td>
                        )
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {sel && (
            <div className="card detail-panel">
              <div className="dp-head">
                <div>
                  <div className="dp-title">{colLabel(selCol)} · Elemen {selEl.no}: {selEl.el}</div>
                  <div className="muted small">
                    Saran AI: <ResultChip value={selFinal.eff} /> confidence <b>{pct(selCell.conf)}</b> · {selCell.reason} ·{' '}
                    <button className="link" onClick={() => seek(selCell.ts)}>▶ {fmtTs(selCell.ts)}–{fmtTs(selCell.te)}</button>
                  </div>
                </div>
                <button className="btn ghost sm" onClick={() => setSel(null)}>Tutup</button>
              </div>
              <div className="dp-body">
                <div className="seg">
                  <span className="muted small">Hasil final:</span>
                  {['OK', 'NG'].map((r) => (
                    <button key={r} className={`segbtn ${selFinal.final === r ? `on ${r.toLowerCase()}` : ''}`}
                      onClick={() => setOv(sel, { result: r, detail: r === 'NG' ? (overrides[sel]?.detail ?? selCell.detail) : '', foto: r === 'NG' ? overrides[sel]?.foto : null })}>{r}</button>
                  ))}
                  {overrides[sel] && <button className="btn ghost sm" onClick={() => setOv(sel, null)}>Kembalikan ke saran AI</button>}
                  <SourceBadge source={selFinal.final ? selFinal.source : null} />
                </div>
                {selFinal.final === 'NG' && (
                  isM3(selCol) ? (
                    <select value={selFinal.detail || ''} onChange={(e) => patchOv(sel, { result: 'NG', detail: e.target.value })}>
                      <option value="">Pilih Temuan {colLabel(selCol)}…</option>
                      {TEMUAN_3M[selCol].map((t) => <option key={t}>{t}</option>)}
                    </select>
                  ) : (
                    <input type="text" placeholder="Detail temuan (wajib bila NG)" value={selFinal.detail || ''}
                      onChange={(e) => patchOv(sel, { result: 'NG', detail: e.target.value })} />
                  )
                )}
                {selFinal.final === 'NG' && (
                  <div className="row">
                    <PhotoInput value={selFinal.foto} onChange={(foto) => patchOv(sel, { foto })} />
                    {!selFinal.foto && videoUrl && <button className="btn ghost sm" onClick={frameAsPhoto}>🎞 Ambil frame {fmtTs(selCell.ts)} sebagai bukti</button>}
                    {grabErr && <span className="txt-ng small">{grabErr}</span>}
                    <span className="muted small">Potongan video {fmtTs(selCell.ts)}–{fmtTs(selCell.te)} ikut jadi Evidence.</span>
                  </div>
                )}
                {!selFinal.final && <div className="warn-box">Tidak Terdeteksi: observer wajib menilai OK / NG secara manual sebelum Simpan & Rekam Actual.</div>}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export { ALL_COLS }
