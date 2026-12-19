import React from 'react'
import { SW_COLS, M3_COLS, TEMUAN_3M, OBSERVER, SCHEDULE } from './data.js'
import { ResultChip, SourceBadge } from './AiResult.jsx'
import { sheetStats } from './logic.js'
import PhotoInput from './PhotoInput.jsx'

/** Layar existing F-08 (Standardize Work) / F-09 (3M). Tambahan Video AI hanya badge sumber hasil. */
export default function Checksheet({ kind, job, model, elements, sheet, setCell, onBack }) {
  const cols = kind === 'sw' ? SW_COLS : M3_COLS
  const st = sheetStats(elements, sheet, cols.map((c) => c.key))

  function cycle(key) {
    const c = sheet[key] || {}
    const next = !c.final ? 'OK' : c.final === 'OK' ? 'NG' : null
    const fromAi = c.aiFinal !== undefined
    setCell(key, {
      ...c,
      final: next,
      detail: next === 'NG' ? c.detail || '' : '',
      foto: next === 'NG' ? c.foto || null : null,
      source: !fromAi || c.aiFinal === null ? 'MANUAL' : next === c.aiFinal ? 'AI' : 'AI_OVERRIDDEN',
    })
  }

  return (
    <div className="screen">
      <div className="page-head">
        <button className="btn ghost" onClick={onBack}>← Kembali ke Detail SW Observasi</button>
        <div className="page-title">
          SW Observasi Checksheet – {kind === 'sw' ? 'Urutan Kerja, Fundamental Skill, dan Key Point' : 'Muri, Mura, Muda'}
        </div>
        <div className="head-actions">
          <span className="pill">Observer: {OBSERVER.name}</span>
          <span className="pill">{SCHEDULE.tanggal} · {SCHEDULE.shift}</span>
        </div>
      </div>

      <div className="card params">
        <div><label>Job / Stasiun Kerja</label><div>{job.name}</div></div>
        <div><label>Model Kendaraan</label><div>{model}</div></div>
        <div><label>Nama Operator</label><div>{job.operator}</div></div>
        <div><label>Check By</label><div>{OBSERVER.role}</div></div>
        <div><label>Line / Section</label><div>{SCHEDULE.line} / {SCHEDULE.section}</div></div>
        <div><label>Isian</label><div>{st.ok} OK · {st.ng} NG · {st.empty} kosong{st.pending ? <b className="txt-warn"> · {st.pending} perlu dinilai manual</b> : ''}</div></div>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table className="grid">
            <thead>
              <tr>
                <th style={{ width: 36 }}>No</th><th style={{ width: 90 }}>Kata Kerja</th><th>Element Kerja</th>
                <th style={{ width: 110 }}>No EIS/SOP</th><th style={{ width: 44 }}>Rank</th><th style={{ width: 60 }}>Variant</th>
                {cols.map((c) => <th key={c.key} className="center" style={{ minWidth: 120 }}>{c.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {elements.map((e) => (
                <tr key={e.no}>
                  <td className="center">{e.no}</td><td>{e.verb}</td><td>{e.el}</td><td>{e.sop}</td>
                  <td className="center">{e.rank}</td><td className="center">{e.variant}</td>
                  {cols.map((c) => {
                    const k = `${e.no}|${c.key}`
                    const v = sheet[k] || {}
                    return (
                      <td key={c.key} className={`cell ${v.needsManual && !v.final ? 'need' : ''}`}>
                        <div className="cell-in" onClick={() => cycle(k)} role="button">
                          <ResultChip value={v.final} />
                          {v.final && <SourceBadge source={v.source} />}
                          {v.needsManual && !v.final && <span className="src s-unk">TT · nilai manual</span>}
                        </div>
                        {v.final === 'NG' && (kind === 'sw' ? (
                          <input className="mini" placeholder="Detail (wajib)" value={v.detail || ''}
                            onChange={(ev) => setCell(k, { ...v, detail: ev.target.value })} />
                        ) : (
                          <select className="mini" value={v.detail || ''} onChange={(ev) => setCell(k, { ...v, detail: ev.target.value })}>
                            <option value="">Pilih Temuan…</option>
                            {TEMUAN_3M[c.key].map((t) => <option key={t}>{t}</option>)}
                          </select>
                        ))}
                        {v.final === 'NG' && <PhotoInput small label="Foto" value={v.foto} onChange={(foto) => setCell(k, { ...v, foto })} />}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small" style={{ marginTop: 8 }}>
          Klik Hasil: "-" → OK → NG → "-". Badge <SourceBadge source="AI" /> <SourceBadge source="AI_OVERRIDDEN" /> <SourceBadge source="MANUAL" /> = sumber hasil (VA-01, tambahan Video AI).
        </p>
      </div>
    </div>
  )
}
