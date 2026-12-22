import React, { useState } from 'react'
import { Icon, Modal, ResultTag, SaveWarn } from './ui.jsx'
import { JOBS, ORG, OBSERVER, SHIFT, YEAR, MONTH_NAME, DAYS_IN_MONTH, TODAY, MODELS, ITEMS, dateStr, dayName, isWeekend, jobById, elementsOf } from './data.js'
import { obsKey, emptyObs, colResult, findingsFromObs, feedbackFromObs } from './obs.js'
import { cycleStats } from './ai.js'
import Stopwatch from './Stopwatch.jsx'

const ROLES = ['TL', 'GL', 'SH']

export default function Jadwal(p) {
  const { schedule, setSchedule, signs, setSigns, route, go, notify, queue, aiReady } = p
  const [open, setOpen] = useState(route.detail || null) // { jobId, day }
  const days = Array.from({ length: DAYS_IN_MONTH }, (_, i) => i + 1)
  const mine = Object.entries(schedule).filter(([k, v]) => v.status === 'Plan' && Number(k.split('|')[1]) >= TODAY).length

  function cellClick(jobId, d) {
    const s = schedule[obsKey(jobId, d)]
    if (s) return setOpen({ jobId, day: d })
    if (d < TODAY) return notify('Tanggal sudah lewat – plan hanya bisa dibuat untuk hari ini ke depan.', 'warn')
    setSchedule((x) => ({ ...x, [obsKey(jobId, d)]: { status: 'Plan', ai: false } }))
    notify(`Plan ditambahkan: ${jobById(jobId).name}, ${d} ${MONTH_NAME}`)
  }

  function sign(d, role) {
    const cur = signs[d] || {}
    const hasActual = JOBS.some((j) => schedule[obsKey(j.id, d)]?.status === 'Actual')
    if (!hasActual) return notify('Belum ada Actual di tanggal ini untuk di-sign.', 'warn')
    if (cur[role]) return
    const idx = ROLES.indexOf(role)
    const before = ROLES.slice(0, idx).find((r) => !cur[r])
    if (before) return notify(`Urutan sign TL → GL → SH (BR-08): ${before} belum sign.`, 'warn')
    setSigns((s) => ({ ...s, [d]: { ...cur, [role]: true } }))
    notify(`Sign ${role} tanggal ${d} tersimpan`)
  }

  function mark(jobId, d) {
    const s = schedule[obsKey(jobId, d)]
    if (!s) return null
    const overdue = s.status === 'Plan' && d < TODAY
    return (
      <span className={`mk ${s.status === 'Actual' ? 'act' : overdue ? 'over' : 'plan'}`} title={s.status === 'Actual' ? 'Actual' : overdue ? 'Overdue' : 'Plan'}>
        {s.status === 'Actual' && s.ai && <span className="mk-ai" title="Actual dari observasi Video AI"><Icon name="sparkle" size={8} stroke={2.6} /></span>}
      </span>
    )
  }

  return (
    <main className="page">
      <h1 className="h1">Jadwal</h1>
      <div className="row between wrap gap">
        <label className="fld">Pilih Bulan
          <span className="input-like"><span>{MONTH_NAME} {YEAR}</span><Icon name="cal" size={16} /></span>
        </label>
      </div>

      {queue.length > 0 && (
        <div className="banner warn mt">
          <Icon name="wifioff" size={16} /> {queue.length} video observasi menunggu upload (tersimpan di tablet).
          <span className="grow" />
          {queue.map((q) => (
            <button key={q.id} className="btn primary sm" onClick={() => go('video', { jobId: q.jobId, day: q.day, key: q.key, resume: q.id })}>
              Upload {jobById(q.jobId).name}
            </button>
          ))}
        </div>
      )}

      <div className="card row between mt">
        <div className="row gap"><span className="lbl-caps"><Icon name="layers" size={14} /> Bagan Jadwal :</span>
          <span className="btn danger sm static"><Icon name="user" size={13} /> Aktivitas Saya <span className="cnt">{mine}</span></span></div>
        <button className="btn primary" onClick={() => window.print()}><Icon name="file" size={15} /> Ekspor ke PDF</button>
      </div>

      <div className="card legend mt-s">
        <span className="lbl-caps"><Icon name="info" size={13} /> Legend:</span>
        <span><i className="mk plan" /> Plan</span><span><i className="mk act" /> Actual</span>
        <span><i className="mk pp" /> Priority Point</span><span><i className="mk act2" /> Actual &gt; 1</span>
        <span><i className="mk early" /> Early</span><span><i className="mk delay" /> Delayed</span><span><i className="mk over" /> Overdue</span>
        <span className="lg-ai"><span className="mk-ai solo"><Icon name="sparkle" size={9} stroke={2.6} /></span> Actual dgn Video AI</span>
        <span><span className="ai-ready"><Icon name="sparkle" size={12} stroke={2.4} /></span> Job siap Video AI</span>
      </div>

      <div className="card cal-wrap mt-s">
        <table className="cal">
          <thead>
            <tr><th rowSpan={2}>No</th><th rowSpan={2}>Line</th><th rowSpan={2}>Pos</th><th rowSpan={2}>Observer</th><th rowSpan={2}>Shift</th>
              <th colSpan={DAYS_IN_MONTH} className="month">{MONTH_NAME.toUpperCase()} {YEAR}</th></tr>
            <tr>{days.map((d) => <th key={d} className={`d ${d === TODAY ? 'today' : ''} ${isWeekend(d) ? 'we' : ''}`}><span>{d}</span></th>)}</tr>
          </thead>
          <tbody>
            {JOBS.map((j, i) => (
              <tr key={j.id}>
                <td>{i + 1}</td><td className="small">{ORG.line}</td><td className="small b">{j.name}{aiReady(j.id).ok && <span className="ai-ready" title={`Video AI siap · ${aiReady(j.id).vehicles.join(', ')}`}><Icon name="sparkle" size={12} stroke={2.4} /></span>}</td><td className="small">{OBSERVER.name}</td><td className="small">{SHIFT}</td>
                {days.map((d) => (
                  <td key={d} className={`c ${d === TODAY ? 'today' : ''} ${isWeekend(d) ? 'we' : ''} ${d < TODAY ? 'past' : ''}`}>
                    <button onClick={() => cellClick(j.id, d)} aria-label={`${j.name} tanggal ${d}`}>{mark(j.id, d)}</button>
                  </td>
                ))}
              </tr>
            ))}
            <tr className="more"><td colSpan={5 + DAYS_IN_MONTH}><button className="btn ghost sm" disabled>Semua data ditampilkan</button></td></tr>
            {ROLES.map((r) => (
              <tr key={r} className="signrow">
                <td colSpan={5} className="b">Sign {r}</td>
                {days.map((d) => (
                  <td key={d} className={`c ${d === TODAY ? 'today' : ''} ${isWeekend(d) ? 'we' : ''}`}>
                    <button onClick={() => sign(d, r)} aria-label={`Sign ${r} tanggal ${d}`}>{signs[d]?.[r] ? <span className="signed">✓</span> : <span className="muted">-</span>}</button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small">Klik sel kosong untuk menambah Plan · klik Plan/Actual untuk membuka Detail SWO · klik baris Sign untuk sign berurutan TL → GL → SH.</p>

      {open && <DetailSWO {...p} jobId={open.jobId} day={open.day} onClose={() => { setOpen(null); if (route.detail) go('jadwal') }} />}
    </main>
  )
}

const CAT = { SW: ['STANDARIZE WORK', 'cat-sw'], '3M': ['3M (MURI MURA MUDA)', 'cat-3m'], SAFETY: ['SAFETY', 'cat-safety'] }

/** A9 – Detail SWO (modal di atas Jadwal) */
function DetailSWO({ jobId, day, onClose, obs, updObs, schedule, setSchedule, go, notify, setFindings, setReview, setDataset, findings }) {
  const key = obsKey(jobId, day)
  const job = jobById(jobId)
  const o = obs[key] || emptyObs(jobId, day)
  const sch = schedule[key]
  const isActual = sch?.status === 'Actual'
  const [sw, setSw] = useState(false)
  const [showF, setShowF] = useState(false)
  const [warn, setWarn] = useState(null)
  const set = (fn) => updObs(key, (x) => fn(x || emptyObs(jobId, day)))
  const st = cycleStats(o.cycles || [])
  const usedAi = !!o.ai || sch?.ai

  function openSheet(part) {
    if (isActual) return go('checksheet', { jobId, day, key, part, readOnly: true })
    go('checksheet', { jobId, day, key, part })
  }

  function save() {
    const errs = []
    if (!o.model) errs.push('Model kendaraan belum dipilih')
    if (!o.sw.saved) errs.push('Check sheet Standarize Work belum disimpan')
    if (!o.m3.saved) errs.push('Check sheet 3M belum disimpan')
    if (!st) errs.push('Waktu siklus 5X belum lengkap')
    for (const it of ITEMS.filter((i) => i.cat === 'SAFETY')) {
      if (!o.safety[it.id]) errs.push(`Safety "${it.item}" belum diisi`)
      else if (o.safety[it.id] === 'NG' && !o.safety[`${it.id}_detail`]?.trim()) errs.push(`Detail NG safety "${it.item}" belum diisi`)
    }
    if (errs.length) return setWarn(errs)
    doSave()
  }

  function doSave() {
    const f = findingsFromObs(o)
    const fb = feedbackFromObs(o)
    setFindings((x) => [...x.filter((y) => !(y.jobId === jobId && y.day === day)), ...f])
    if (fb.differ.length) setReview((r) => [...fb.differ, ...r])
    if (fb.agree.length) setDataset((d) => ({ ...d, valid: d.valid + fb.agree.length }))
    setSchedule((s) => ({ ...s, [key]: { ...s[key], status: 'Actual', ai: !!o.ai, model: o.model } }))
    set((x) => ({ ...x, actual: true }))
    notify(`Actual tersimpan · ${f.length} temuan ke Rangkuman Temuan${o.ai ? ` · ${fb.agree.length + fb.differ.length} konfirmasi jadi data latih AI` : ''}`)
    onClose()
  }

  const jobFindings = findings.filter((x) => x.jobId === jobId && x.day === day)
  const temuanCell = (cat) => {
    if (!isActual) {
      if (cat === 'SW' && (['uk', 'fs', 'kp'].some((c) => colResult(o, 'sw', c) === 'NG'))) return <span className="txt-ng">Ada NG</span>
      return <span className="muted">-</span>
    }
    const n = jobFindings.filter((f) => (cat === 'SW' ? ['uk', 'fs', 'kp', 'cycle'].includes(f.col) : cat === '3M' ? ['muri', 'mura', 'muda'].includes(f.col) : ['apd', 'yari', 'scw'].includes(f.col))).length
    return n ? <button className="link danger" onClick={() => setShowF(true)}>Detail temuan</button> : <span>No Finding</span>
  }

  const rows = ITEMS
  return (
    <Modal onClose={onClose} wide className="detail">
      <div className="m-head"><h2>Detail SWO</h2><button className="icon-btn" onClick={onClose} aria-label="Tutup"><Icon name="x" /></button></div>
      <div className="m-body">
        <div className="card obs-card">
          <div className="row between wrap gap">
            <div className="row gap">
              <span className="avatar"><Icon name="user" size={18} /></span>
              <div><div className="lbl-caps">Observer</div><div className="row gap-s"><b>{OBSERVER.name}</b><span className="pill-green">{ORG.line}</span>{usedAi && <span className="pill-ai"><Icon name="sparkle" size={11} /> Video AI</span>}</div></div>
            </div>
            <div className="row gap-s">
              <span className="box-chip"><Icon name="cal" size={14} /> Tanggal: <b>{dayName(day)}, {day} Des {YEAR}</b></span>
              <span className="box-chip">Shift: <b className="pill-red">{SHIFT}</b></span>
              {isActual && <span className="pill-green">Actual</span>}
            </div>
          </div>
          <div className="org-grid">
            {[['Divisi', ORG.divisi], ['Departemen', ORG.dept], ['Section', ORG.section], ['Line', ORG.line], ['Group', ORG.group], ['Job', job.name]].map(([l, v]) => <div key={l}><span>{l}</span><b>{v}</b></div>)}
          </div>
          <div className="row between wrap gap model-row">
            <div className="row gap-s"><span className="lbl-caps"><Icon name="layers" size={13} /> Model kendaraan:</span><span className="chip-grey">{o.model || 'Belum Dipilih'}</span></div>
            <div className="seg">
              {MODELS.map((m) => <button key={m} disabled={isActual || o.sw.saved} className={o.model === m ? 'on' : ''} onClick={() => set((x) => ({ ...x, model: m }))}>{m}</button>)}
            </div>
          </div>
        </div>

        <table className="grid detail-grid">
          <thead><tr><th>Kategori</th><th>Item Check</th><th>Alat Check</th><th>Metode</th><th>Standar</th><th className="center">Hasil</th><th className="center">Temuan Problem</th></tr></thead>
          <tbody>
            {rows.map((it, i) => {
              const first = i === 0 || rows[i - 1].cat !== it.cat
              const span = rows.filter((r) => r.cat === it.cat).length
              let hasil
              if (it.id === 'cycle') hasil = st ? <button className={`rbtn ${st.over ? 'ng' : 'ok'}`} onClick={() => !isActual && setSw(true)}>{String(st.avg).replace('.', ',')} dtk · {st.over ? 'OVER' : 'OK'}{o.cycleVideo?.some(Boolean) && <span className="aimini"><Icon name="sparkle" size={9} /> AI</span>}</button>
                : <button className="rbtn empty" disabled={isActual} onClick={() => setSw(true)}>Stopwatch</button>
              else if (it.cat === 'SAFETY') hasil = (
                <div className="col-c">
                  <span className="seg sm">
                    {['OK', 'NG'].map((v) => <button key={v} disabled={isActual} className={o.safety[it.id] === v ? `on ${v.toLowerCase()}` : ''} onClick={() => set((x) => ({ ...x, safety: { ...x.safety, [it.id]: x.safety[it.id] === v ? undefined : v } }))}>{v}</button>)}
                  </span>
                  {o.safety[it.id] === 'NG' && <input className="sm-in" placeholder="Detail NG" disabled={isActual} value={o.safety[`${it.id}_detail`] || ''} onChange={(e) => set((x) => ({ ...x, safety: { ...x.safety, [`${it.id}_detail`]: e.target.value } }))} />}
                </div>
              )
              else {
                const part = it.cat === 'SW' ? 'sw' : 'm3'
                const r = colResult(o, part, it.id)
                hasil = <span className="row gap-s center-x"><ResultTag v={r} />{part === 'sw' && o.ai && r && <span className="aimini"><Icon name="sparkle" size={9} /> AI</span>}</span>
              }
              return (
                <tr key={it.id}>
                  {first && (
                    <td rowSpan={span} className="catcell">
                      {it.cat === 'SAFETY' ? <span className={`catbtn ${CAT[it.cat][1]}`}>{CAT[it.cat][0]}</span>
                        : <button className={`catbtn ${CAT[it.cat][1]}`} onClick={() => openSheet(it.cat === 'SW' ? 'sw' : 'm3')}>{CAT[it.cat][0]}{(it.cat === 'SW' ? o.sw.saved : o.m3.saved) && <small>✓ tersimpan</small>}</button>}
                    </td>
                  )}
                  <td className="b">{it.item}</td><td>{it.alat}</td><td>{it.metode}</td><td>{it.standar}</td>
                  <td className="center">{hasil}</td>
                  {first && <td rowSpan={span} className="center">{temuanCell(it.cat)}</td>}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className="m-foot">
        <span className="muted small">Klik tombol kategori <b>Standarize Work</b> atau <b>3M</b> pada tabel untuk mengisi checksheet.</span>
        <span className="grow" />
        <button className="btn ghost" onClick={onClose}>Tutup</button>
        {!isActual && <button className="btn success" onClick={save}>Simpan &amp; Rekam Actual</button>}
      </div>

      {sw && <Stopwatch job={job} cycles={o.cycles} fromVideo={o.cycleVideo} onClose={() => setSw(false)}
        onApply={(c, src) => { set((x) => ({ ...x, cycles: c, cycleVideo: src })); setSw(false); notify('Waktu siklus diterapkan') }} />}
      {warn && <SaveWarn items={warn} saveLabel="Tetap Simpan & Rekam Actual" onCancel={() => setWarn(null)} onSave={() => { setWarn(null); doSave() }} />}
      {showF && (
        <Modal onClose={() => setShowF(false)}>
          <div className="m-head"><h2>Temuan · {job.name} · {day} Des</h2><button className="icon-btn" onClick={() => setShowF(false)}><Icon name="x" /></button></div>
          <div className="m-body">
            {jobFindings.map((f) => <div key={f.id} className="find-line"><ResultTag v="NG" /> <b>{f.item}</b>{f.elNo ? ` · elemen ${f.elNo}` : ''} – {f.detail} {f.source !== 'MANUAL' && <span className="aimini"><Icon name="sparkle" size={9} /> AI</span>}</div>)}
          </div>
          <div className="m-foot"><span className="grow" /><button className="btn primary" onClick={() => go('rangkuman')}>Buka Rangkuman Temuan</button></div>
        </Modal>
      )}
    </Modal>
  )
}
