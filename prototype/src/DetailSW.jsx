import React, { useState } from 'react'
import { OBSERVER, SCHEDULE, MODELS, ITEM_CHECKS, ALL_COLS, TAKT_TIME } from './data.js'
import { deriveItem, fmtTs, colLabel } from './logic.js'
import { ResultChip, SourceBadge } from './AiResult.jsx'
import { evalCycles } from './Stopwatch.jsx'
import { useVideoUrl } from './store.js'

/** F-06 Detail SW Observasi (layar existing) + blok Video AI (BARU). */
export default function DetailSW({ job, model, trained, onAnnot, setModel, elements, obs, isActual, onOpenSheet, onStopwatch, onCamera, onAiResult, onSave, onClose, onDeleteEvidence }) {
  const [temuan, setTemuan] = useState(null)
  const sheet = obs.sheet || {}
  const va = obs.ai
  const ev = obs.cycles ? evalCycles(obs.cycles) : null
  const evidenceUrl = useVideoUrl(obs.evidence?.videoId || va?.video?.videoId)
  const evidenceMeta = obs.evidence || va?.video

  const items = ITEM_CHECKS.map((it) => (it.stopwatch ? { ...it, result: ev ? (ev.over ? 'NG' : 'OK') : null } : { ...it, ...deriveItem(it, elements, sheet) }))

  const findings = []
  for (const e of elements)
    for (const c of ALL_COLS) {
      const v = sheet[`${e.no}|${c.key}`]
      if (v?.final === 'NG') findings.push({ e, col: c.key, ...v })
    }
  const pendingManual = elements.flatMap((e) => ALL_COLS.map((c) => sheet[`${e.no}|${c.key}`])).filter((v) => v?.needsManual && !v.final).length

  return (
    <div className="screen">
      <div className="page-head">
        <div className="crumb muted">Main Schedule › Tanggal Berjalan {SCHEDULE.tanggal}</div>
        <div className="page-title">
          Detail SW Observasi {isActual && <span className="status applied">Actual</span>}
        </div>
        <div className="head-actions">
          <button className="btn ghost" onClick={onClose}>Tutup</button>
          <button className="btn primary" onClick={onSave}>{isActual ? 'Simpan Ulang Actual' : 'Simpan & Rekam Actual'}</button>
        </div>
      </div>

      <div className="card hdr">
        <div><label>Observer / PIC</label><div>{OBSERVER.name} <span className="pill">{SCHEDULE.line}</span></div></div>
        <div><label>Tanggal</label><div>{SCHEDULE.tanggal}</div></div>
        <div><label>Shift</label><div><span className="pill red">{SCHEDULE.shift}</span></div></div>
        <div><label>Department / Section</label><div>{SCHEDULE.department} / {SCHEDULE.section}</div></div>
        <div><label>Line / Group</label><div>{SCHEDULE.line} / {SCHEDULE.group}</div></div>
        <div><label>Job</label><div><b>{job.name}</b> · {job.pos}</div></div>
        <div className="span2">
          <label>Model Kendaraan</label>
          <div className="toggle">
            {MODELS.map((m) => <button key={m} className={m === model ? 'on' : ''} onClick={() => setModel(m)}>{m}</button>)}
          </div>
        </div>
      </div>

      <div className="detail-grid">
        <div className="card">
          <table className="grid">
            <thead>
              <tr><th>Kategori</th><th>Item Check</th><th>Alat Check</th><th>Metode</th><th>Standar</th><th className="center" style={{ width: 130 }}>Hasil</th><th style={{ width: 130 }}>Temuan Problem</th></tr>
            </thead>
            <tbody>
              {items.map((it, i) => {
                const first = i === 0 || items[i - 1].cat !== it.cat
                const span = items.filter((x) => x.cat === it.cat).length
                return (
                  <tr key={it.id}>
                    {first && (
                      <td rowSpan={span} className="cat">
                        <button className="catbtn" onClick={() => onOpenSheet(it.cat === '3M' ? '3m' : 'sw')}>
                          {it.cat === '3M' ? '3M (MURI MURA MUDA)' : 'STANDARIZE WORK'}
                        </button>
                      </td>
                    )}
                    <td>{it.item}</td><td>{it.alat}</td><td>{it.metode}</td><td>{it.standar}</td>
                    <td className="center">
                      {it.stopwatch ? (
                        <div className="res">
                          {ev && <div className={ev.over ? 'txt-ng' : 'txt-ok'}><b>{ev.avg} s</b> · {ev.over ? `OVER (Lebih ${ev.lebih}s)` : 'OK'}</div>}
                          {ev && <div className="muted small">Efisiensi {ev.eff}% · C: {obs.cycles.join(', ')}</div>}
                          <button className="btn ghost sm" onClick={onStopwatch}>{ev ? 'Edit' : 'Input'} Waktu Siklus (5X)</button>
                        </div>
                      ) : (
                        <div className="res">
                          <ResultChip value={it.result} />
                          {it.anyAi && <SourceBadge source="AI" />}
                          {it.pending > 0 && <div className="txt-warn small">{it.pending} perlu dinilai</div>}
                        </div>
                      )}
                    </td>
                    <td>
                      {it.stopwatch
                        ? (ev?.over ? <span className="txt-ng">Over Cycle</span> : ev ? 'No Finding' : '')
                        : it.result === 'NG' ? <button className="link" onClick={() => setTemuan(it)}>Detail temuan</button>
                          : it.result === 'OK' ? 'No Finding' : ''}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <div className="side">
          <div className="card evidence">
            <div className="ev-title">Evidence Video Observasi</div>
            <div className="ev-box">
              {evidenceUrl ? <video src={evidenceUrl} muted playsInline controls /> : <span className="muted">{evidenceMeta ? 'Video tidak tersedia di browser ini' : 'Belum Ada Rekaman Evidance'}</span>}
            </div>
            {evidenceMeta && <div className="muted small ev-meta">{evidenceMeta.name} · {fmtTs(evidenceMeta.durationSec)}{obs.evidence && <> · <button className="link" onClick={onDeleteEvidence}>Hapus</button></>}</div>}
            <div className="ev-actions">
              <button className="btn ghost sm" onClick={() => onCamera('evidence-file')}>Pilih file video</button>
              <button className="btn ghost sm" onClick={() => onCamera('evidence')}>Kamera</button>
            </div>

            <div className="ai-block">
              <div className="ai-block-head">Video AI <span className="tag-new">BARU</span></div>
              <p className="small">Rekam 1 job di pos <b>{job.pos}</b>, AI memberi saran OK / NG per item check. Observer tetap mengkonfirmasi.</p>
              <div className={`model-line ${trained ? '' : 'warn'}`}>
                {trained ? <>Model: <b>{trained.version}</b> · {trained.nAnnotations} video anotasi</> : <>Model job belum dilatih dari anotasi. <button className="link" onClick={onAnnot}>Buka Anotasi Video AI</button></>}
              </div>
              <button className="btn ai" onClick={() => onCamera('ai')}>● {va ? 'Rekam Ulang Video AI' : 'Rekam Video AI'}</button>
              {va && (
                <div className="ai-status">
                  <div><span className="status done">Analisa selesai</span> {va.applied ? <span className="status applied">Sudah diterapkan</span> : <span className="status wait">Belum diterapkan</span>}</div>
                  <div className="muted small">{va.video.source} · {fmtTs(va.video.durationSec)} · {va.result.model_version}</div>
                  <button className="btn ghost sm" onClick={onAiResult}>Lihat Hasil AI</button>
                </div>
              )}
            </div>
          </div>

          <div className="card legend">
            <div className="ev-title">Ringkasan</div>
            <div className="small">Temuan NG: <b>{findings.length + (ev?.over ? 1 : 0)}</b> · AI: {findings.filter((f) => f.source === 'AI').length} · Override: {findings.filter((f) => f.source === 'AI_OVERRIDDEN').length} · Manual: {findings.filter((f) => f.source === 'MANUAL').length + (ev?.over ? 1 : 0)}</div>
            {pendingManual > 0 && <div className="warn-box">{pendingManual} sel Tidak Terdeteksi perlu dinilai manual di checksheet.</div>}
          </div>
        </div>
      </div>

      {temuan && (
        <div className="modal-back" onClick={() => setTemuan(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>Detail Temuan Problem – {temuan.item}</h3>
            <table className="grid">
              <thead><tr><th>Elemen</th><th>Kolom</th><th>Deskripsi Temuan (NG)</th><th>Sumber</th><th>Foto</th><th>Video</th></tr></thead>
              <tbody>
                {findings.filter((f) => temuan.cols.includes(f.col)).map((f) => (
                  <tr key={`${f.e.no}${f.col}`}>
                    <td>{f.e.no}. {f.e.el}</td><td>{colLabel(f.col)}</td>
                    <td>{f.detail || <i className="txt-warn">belum diisi</i>}</td>
                    <td><SourceBadge source={f.source} /></td>
                    <td>{f.foto ? <img className="thumb" src={f.foto} alt="" /> : '-'}</td>
                    <td>{f.ts !== undefined ? fmtTs(f.ts) : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="muted small">Immediate Action / Countermeasure diisi di menu Summary Temuan setelah Simpan &amp; Rekam Actual.</p>
            <div className="modal-actions"><button className="btn primary" onClick={() => setTemuan(null)}>Tutup</button></div>
          </div>
        </div>
      )}
    </div>
  )
}

export { TAKT_TIME }
