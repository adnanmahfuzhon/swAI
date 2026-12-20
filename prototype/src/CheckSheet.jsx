import React, { useEffect, useRef, useState } from 'react'
import { Icon, AiChip, SaveWarn } from './ui.jsx'
import PhotoInput from './PhotoInput.jsx'
import { VideoPanel, frameAt } from './Evidence.jsx'
import { JOBS, MODELS, OBSERVER, SHIFT, ORG, SW_COLS, M3_COLS, TEMUAN_3M, MONTH, YEAR, elementsOf, jobById, aiCats, MIN_CYCLES, vehOf } from './data.js'
import { obsKey, emptyObs, validatePart } from './obs.js'
import { videoDb, useVideoUrl, uid } from './store.js'

const LEFT = [
  { k: 'no', label: 'No', w: 44 }, { k: 'kata', label: 'Kata Kerja', w: 120 }, { k: 'name', label: 'Element Kerja', w: 230 },
  { k: 'eis', label: 'No EIS /SOP', w: 96 }, { k: 'rank', label: 'RANK (SERA)', w: 78 }, { k: 'variant', label: 'Variant', w: 70 },
]
const LEFT_X = LEFT.reduce((a, c, i) => [...a, i ? a[i - 1] + LEFT[i - 1].w : 0], [])

/** SWO Check Sheet (DEV) + panel evidence Video AI (A0 → A7). part: 'sw' | 'm3' */
export default function CheckSheet({ route, obs, updObs, go, notify, aiReady, queue, aiModels, annotations = [], review = [] }) {
  const { jobId, day, part = 'sw', readOnly } = route
  const key = obsKey(jobId, day)
  const job = jobById(jobId)
  const o = obs[key] || emptyObs(jobId, day)
  const set = (fn) => updObs(key, (x) => fn(x || emptyObs(jobId, day)))
  const els = elementsOf(jobId)
  const cols = part === 'sw' ? SW_COLS : M3_COLS
  const ready = aiReady(jobId, o.model)
  const url = useVideoUrl(o.video?.videoId)
  const evUrl = useVideoUrl(o.evidence?.videoId)
  const [warn, setWarn] = useState(null)
  const [kata, setKata] = useState('Semua')
  const [freeze, setFreeze] = useState(6)
  const [fOpen, setFOpen] = useState(false)
  const [busy, setBusy] = useState('')
  const fileRef = useRef(null)
  const camRef = useRef(null)
  const pending = queue.find((q) => q.key === key)

  // Pra-isi Hasil dari usulan AI (observer tetap memutuskan final)
  useEffect(() => {
    if (part !== 'sw' || !o.ai || o.sw.aiPrefilled || readOnly) return
    set((x) => {
      const cells = { ...x.sw.cells }
      for (const [k, c] of Object.entries(x.ai.cells))
        if (!cells[k]?.res && c.ai !== 'MANUAL') cells[k] = { ...cells[k], res: c.ai, src: 'AI', detail: c.ai === 'NG' ? c.detail : '' }
      return { ...x, sw: { ...x.sw, cells, aiPrefilled: true } }
    })
  }, [o.ai]) // eslint-disable-line

  const cell = (elNo, col) => o[part].cells[`${elNo}|${col}`] || {}
  const setCell = (elNo, col, patch) => set((x) => {
    const k = `${elNo}|${col}`
    const prev = x[part].cells[k] || {}
    const next = { ...prev, ...patch }
    if ('res' in patch && part === 'sw') {
      const a = x.ai?.cells?.[k]
      next.src = a ? (a.ai === patch.res ? 'AI' : 'AI_OVERRIDDEN') : 'MANUAL'
      if (patch.res !== 'NG') { next.detail = ''; next.photo = null }
      else if (!prev.detail && a?.ai === 'NG') next.detail = a.detail
    }
    if ('res' in patch && part === 'm3' && patch.res !== 'NG') { next.temuan = ''; next.photo = null }
    return { ...x, [part]: { ...x[part], cells: { ...x[part].cells, [k]: next }, saved: false } }
  })

  async function fromVideo(elNo, col) {
    const a = o.ai?.cells?.[`${elNo}|${col}`]
    setBusy(`${elNo}|${col}`)
    try {
      const img = await frameAt(o.video, url, a ? (a.ts + a.te) / 2 : 1)
      setCell(elNo, col, { photo: img, photoSrc: 'video' })
      notify('Frame bukti diambil dari video')
    } catch (e) { notify(e.message, 'warn') }
    setBusy('')
  }

  async function pickEvidence(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!/^video\//.test(f.type) && !/\.(mp4|mov|webm)$/i.test(f.name)) return notify('Format harus MP4 / MOV', 'warn')
    if (f.size > 100e6) return notify('Maks 100 MB (VA-04)', 'warn')
    const id = uid()
    await videoDb.put(id, f)
    set((x) => ({ ...x, evidence: { videoId: id, name: f.name } }))
    notify('Evidence video tersimpan')
  }

  function doSave() {
    set((x) => ({ ...x, [part]: { ...x[part], saved: true } }))
    notify(`Check sheet ${part === 'sw' ? 'Standarize Work' : '3M'} tersimpan`)
    go('jadwal', { detail: { jobId, day } })
  }
  function save() {
    const e = [...(o.model ? [] : ['Model kendaraan belum dipilih']), ...validatePart(o, part)]
    if (e.length) return setWarn(e)
    doSave()
  }

  const verbs = [...new Set(els.map((e) => e.kata))]
  const rows = els.filter((e) => kata === 'Semua' || e.kata === kata)
  const ngRow = (elNo) => cols.some((c) => cell(elNo, c.key).res === 'NG')
  const dateTxt = `${MONTH}/${day}/${YEAR}`

  return (
    <main className="page">
      <div className="crumbs mb"><button className="link" onClick={() => go('jadwal', { detail: { jobId, day } })}>Jadwal</button><i>/</i><span>Detail SWO</span><i>/</i><b>{part === 'sw' ? 'SWO Check Sheet · Standarize Work' : 'SWO Check Sheet · 3M'}</b></div>
      <section className="card cs-head">
        <div className="cs-form">
          <label className="fld">Job / Pos<input disabled value={`${job.name} · ${job.pos}`} /></label>
          <label className="fld">Pilih model kendaraan
            <select value={o.model} disabled={readOnly || !!o.video} onChange={(e) => set((x) => ({ ...x, model: e.target.value }))}>
              <option value="">Pilih model</option>{MODELS.map((m) => <option key={m}>{m}</option>)}
            </select></label>
          <label className="fld">Observee<input disabled value={job.observee} /></label>
          <label className="fld">Observer<input disabled value={OBSERVER.name} /></label>
          <div className="cs-3">
            <label className="fld">Tanggal pengecekan<input disabled value={dateTxt} /></label>
            <label className="fld">Shift<input disabled value={SHIFT} /></label>
            <label className="fld">Line<input disabled value={ORG.line} /></label>
          </div>
          <div className="row gap-s"><button className="btn primary sm" onClick={() => notify(`TSKK ${job.name} (${job.eis}) – dokumen dari Qualias`, 'info')}><Icon name="file" size={13} /> Buka TSKK</button>
            <button className="btn primary sm" onClick={() => notify(`TSK ${job.name} (${job.eis}) – dokumen dari Qualias`, 'info')}><Icon name="file" size={13} /> Buka TSK</button></div>
        </div>

        <div className="ev-card">
          <div className="row between"><span className="lbl-caps">Evidance video observasi</span>
            {o.ai && <span className="pill-green"><Icon name="sparkle" size={11} /> Analisa AI selesai</span>}
            {pending && !o.ai && <span className="pill-warn"><Icon name="wifioff" size={11} /> Menunggu upload</span>}
          </div>
          {o.video ? (
            <>
              <VideoPanel video={o.video} ai={o.ai} jobId={jobId} />
              {pending && !o.ai && <button className="btn primary block mt-s" onClick={() => go('video', { jobId, day, key, resume: pending.id })}><Icon name="upload" size={14} /> Upload &amp; analisa sekarang</button>}
              {!readOnly && part === 'sw' && <button className="link small mt-s" onClick={() => { if (window.confirm('Rekam ulang? Hasil analisa AI dan isian yang dipra-isi AI akan diganti.')) go('video', { jobId, day, key }) }}>Rekam ulang video AI</button>}
            </>
          ) : o.evidence ? (
            <div className="vpanel"><video className="vp-player" src={evUrl || undefined} controls playsInline /><div className="muted xs">{o.evidence.name}</div>
              {!readOnly && <button className="link small" onClick={() => set((x) => ({ ...x, evidence: null }))}>Hapus evidence</button>}</div>
          ) : (
            <>
              <div className="ev-empty"><Icon name="video" size={26} /><span>Belum ada evidence video</span></div>
              {!readOnly && part === 'sw' && (ready.ok ? (
                <>
                  <button className="btn primary block ai-btn" onClick={() => (o.model ? go('video', { jobId, day, key }) : notify('Pilih model kendaraan dulu', 'warn'))}>
                    <Icon name="sparkle" size={16} /> Rekam dengan Video AI</button>
                  <div className="ok-note"><Icon name="check" size={12} stroke={3} /> Posisi kamera tersedia · model AI aktif ({ready.model.version}){o.model ? ` · sudah belajar ${o.model}` : ''}</div>
                </>
              ) : (
                <AiSteps ready={ready} jobId={jobId} annotations={annotations} review={review} go={go} />
              ))}
              {!readOnly && (
                <div className="row gap-s mt-s">
                  <button className="btn ghost sm grow" onClick={() => fileRef.current.click()}><Icon name="upload" size={13} /> Pilih file video</button>
                  <button className="btn ghost sm grow" onClick={() => camRef.current.click()}><Icon name="camera" size={13} /> Kamera</button>
                  <input ref={fileRef} type="file" accept="video/*" hidden onChange={pickEvidence} />
                  <input ref={camRef} type="file" accept="video/*" capture="environment" hidden onChange={pickEvidence} />
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <section className="card mt">
        <div className="row between">
          <b className="tbl-title"><span className="bar" /> TABEL POINT CHECK {part === 'sw' ? 'SW OBSERVASI' : '3M'} <span className="muted small">({rows.length} dari {els.length} item)</span></b>
          <span className="row gap-s">
            {readOnly && <span className="chip-grey">Hanya lihat – sudah Actual</span>}
            <span className="freeze">
              <button className="fz-btn" onClick={() => setFOpen(!fOpen)}><Icon name="layers" size={14} /> Kolom Freeze ({freeze}/6) <Icon name="chevron" size={13} /></button>
              {fOpen && <div className="dropdown right">{[6, 5, 4, 3, 2, 1, 0].map((n) => <button key={n} className={n === freeze ? 'on' : ''} onClick={() => { setFreeze(n); setFOpen(false) }}>{n ? `Freeze ${n} kolom pertama` : 'Tanpa freeze'}</button>)}</div>}
            </span>
          </span>
        </div>
        <div className="pc-wrap">
          <table className="pc">
            <thead>
              <tr>
                {LEFT.map((c, i) => (
                  <th key={c.k} rowSpan={3} className={`lc ${i < freeze ? 'fz' : ''} ${i === freeze - 1 ? 'fz-last' : ''}`} style={i < freeze ? { left: LEFT_X[i], minWidth: c.w, width: c.w } : { minWidth: c.w, width: c.w }}>
                    {c.k === 'kata' ? (
                      <div className="kata-h">Kata Kerja
                        <select value={kata} onChange={(e) => setKata(e.target.value)} aria-label="Filter kata kerja">
                          <option value="Semua">Semua ({verbs.length})</option>{verbs.map((v) => <option key={v}>{v}</option>)}
                        </select></div>
                    ) : c.label}
                  </th>
                ))}
                <th colSpan={cols.length * 3} className="pc-top">POINT CHECK {part === 'sw' ? 'OBSERVASI' : '3M (MURI MURA MUDA)'}</th>
              </tr>
              <tr>{cols.map((c) => (
                <th key={c.key} colSpan={3} className="grp">{c.short}{part === 'sw' && o.ai && !aiCats(aiModels[jobId]).includes(c.key) && <span className="ai-none blk-sm">AI belum bisa dipakai – belum ada pembelajaran</span>}
                  <span className="body-no">Body No. <input placeholder="No. Body" disabled={readOnly} value={o[part].body?.[c.key] || ''} onChange={(e) => set((x) => ({ ...x, [part]: { ...x[part], body: { ...x[part].body, [c.key]: e.target.value } } }))} /></span>
                </th>))}</tr>
              <tr>{cols.map((c) => (
                <React.Fragment key={c.key}><th className="h">Hasil</th><th className="d">{part === 'sw' ? 'Detail (Free Text)' : 'Temuan / Detail'}</th><th className="h2">Bukti Foto</th></React.Fragment>))}</tr>
            </thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.no} className={ngRow(e.no) ? 'ngrow' : ''}>
                  {LEFT.map((c, i) => (
                    <td key={c.k} className={`lc ${c.k} ${i < freeze ? 'fz' : ''} ${i === freeze - 1 ? 'fz-last' : ''}`} style={i < freeze ? { left: LEFT_X[i] } : undefined}>
                      {c.k === 'no' ? e.no : c.k === 'kata' ? e.kata : c.k === 'name' ? e.name : c.k === 'eis' ? e.eis : c.k === 'rank' ? <b>{e.rank}</b> : e.variant}
                    </td>
                  ))}
                  {cols.map((c) => {
                    const v = cell(e.no, c.key)
                    const a = part === 'sw' ? o.ai?.cells?.[`${e.no}|${c.key}`] : null
                    return (
                      <React.Fragment key={c.key}>
                        <td className="hasil">
                          <select className={`res-sel ${v.res === 'OK' ? 'ok' : v.res === 'NG' ? 'ng' : ''}`} disabled={readOnly} value={v.res || ''} aria-label={`Hasil ${c.short} elemen ${e.no}`}
                            onChange={(ev) => setCell(e.no, c.key, { res: ev.target.value || null })}>
                            <option value="">-</option><option value="OK">OK</option><option value="NG">NG</option>
                          </select>
                          {a && <AiChip cell={a} small />}
                          {v.src === 'AI_OVERRIDDEN' && <span className="ovr">diubah</span>}
                        </td>
                        <td className="det">
                          {part === 'sw' ? (
                            <input className={`free ${v.res === 'NG' && !v.detail ? 'need' : ''}`} disabled={readOnly} placeholder={v.res === 'NG' ? 'Detail NG' : ''} value={v.detail || ''} onChange={(ev) => setCell(e.no, c.key, { detail: ev.target.value })} aria-label={`Detail ${c.short} elemen ${e.no}`} />
                          ) : (
                            <select className="free" disabled={readOnly} value={v.temuan || ''} onChange={(ev) => setCell(e.no, c.key, { temuan: ev.target.value })} aria-label={`Temuan ${c.short} elemen ${e.no}`}>
                              <option value="">{v.res === 'NG' ? `Pilih temuan ${c.short}` : '-'}</option>{TEMUAN_3M[c.key].map((t) => <option key={t}>{t}</option>)}
                            </select>
                          )}
                        </td>
                        <td className="foto">
                          {readOnly ? (v.photo ? <img className="thumb" src={v.photo} alt="Bukti" /> : '') : (
                            <div className="col-c">
                              <PhotoInput value={v.photo} onChange={(ph) => setCell(e.no, c.key, { photo: ph, photoSrc: 'upload' })} label="" small />
                              {!v.photo && o.video && part === 'sw' && v.res === 'NG' && <button className="link xs" disabled={busy === `${e.no}|${c.key}`} onClick={() => fromVideo(e.no, c.key)}>{busy === `${e.no}|${c.key}` ? '…' : 'Dari video'}</button>}
                            </div>
                          )}
                        </td>
                      </React.Fragment>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <footer className="card foot mt">
        <span className="small"><Icon name="info" size={14} className="txt-ok" /> Pastikan seluruh temuan NG telah diverifikasi dengan bukti foto dan tindakan perbaikan langsung.</span>
        <span className="grow" />
        <button className="btn ghost" onClick={() => go('jadwal', { detail: { jobId, day } })}>Kembali</button>
        {!readOnly && <button className="btn success" onClick={save}><Icon name="check" size={14} stroke={3} /> Simpan SW Observasi Checksheet</button>}
      </footer>
      {warn && <SaveWarn items={warn} onCancel={() => setWarn(null)} onSave={() => { setWarn(null); doSave() }} />}
    </main>
  )
}

/** Kenapa Video AI belum bisa dipakai + langkah berikutnya (posisi kamera → anotasi 3 siklus → review GL & latih otomatis). */
function AiSteps({ ready, jobId, annotations, review, go }) {
  const veh = ready.veh
  const anns = annotations.filter((a) => a.jobId === jobId && (!veh || a.cycles.some((c) => (c.model || a.model) === veh)))
  const draft = anns.filter((a) => a.status === 'Draft').length
  const waitCycles = new Set(review.filter((r) => r.jobId === jobId && r.status === 'Menunggu' && (!veh || vehOf(r) === veh)).map((r) => `${r.annId || r.source}|${r.cycle || 1}`)).size
  const ok = ready.cycles
  const steps = [
    { done: ready.pos.length > 0, title: 'Master posisi kamera', info: ready.pos.length ? `${ready.pos.length} posisi Active` : 'Belum ada posisi Active', btn: 'Atur posisi', to: () => go('posisi') },
    { done: ready.covered || ok + waitCycles >= MIN_CYCLES, title: `Anotasi min. ${MIN_CYCLES} siklus${veh ? ` model ${veh}` : ''}`,
      info: ready.covered ? 'Sudah cukup' : `${ok}/${MIN_CYCLES} siklus disetujui${waitCycles ? ` · ${waitCycles} menunggu review` : ''}${draft ? ` · ${draft} draft` : ''}`,
      btn: draft ? 'Lanjutkan anotasi' : 'Tambah anotasi', to: () => go('anotasi') },
    { done: ready.covered, title: 'Review GL/SH → AI dilatih otomatis', info: ready.covered ? `Model ${ready.model.version} aktif` : waitCycles ? `${waitCycles} siklus menunggu disetujui` : 'Belum ada yang perlu direview', btn: 'Buka Review', to: () => go('review') },
  ]
  const next = steps.findIndex((x) => !x.done)
  return (
    <div className="ai-steps mt-s">
      <div className="ai-steps-h"><Icon name="sparkle" size={14} /> Video AI belum bisa dipakai{veh ? ` untuk ${veh}` : ' untuk job ini'}</div>
      {ready.model && veh && !ready.covered && <div className="muted xs">AI job ini baru belajar: {ready.vehicles.join(', ')}.</div>}
      <ol>
        {steps.map((x, i) => (
          <li key={x.title} className={x.done ? 'done' : i === next ? 'now' : ''}>
            <span className="dot">{x.done ? <Icon name="check" size={11} stroke={3} /> : i + 1}</span>
            <div className="grow"><b>{x.title}</b><small>{x.info}</small></div>
            {i === next && <button className="btn sm outline" onClick={x.to}>{x.btn}</button>}
          </li>
        ))}
      </ol>
      <div className="muted xs">Setelah semua langkah selesai, tombol <b>Rekam dengan Video AI</b> muncul di sini.</div>
    </div>
  )
}
