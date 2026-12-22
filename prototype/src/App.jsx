import React, { useCallback, useEffect, useState } from 'react'
import { Header } from './ui.jsx'
import { usePersisted, resetAll } from './store.js'
import { seedSchedule, SEED_POSITIONS, SEED_MODELS, SEED_DATASET, SEED_REVIEW, SEED_FINDINGS, aiVehicles, vehOf, dateStr, TODAY, jobById } from './data.js'
import Jadwal from './Jadwal.jsx'
import CheckSheet from './CheckSheet.jsx'
import VideoFlow from './VideoFlow.jsx'
import Rangkuman from './Rangkuman.jsx'
import Prioritas from './Prioritas.jsx'
import Anotasi from './Anotasi.jsx'
import Review from './Review.jsx'
import { PosisiList, PosisiForm } from './PosisiKamera.jsx'

export default function App() {
  const [route, setRoute] = usePersisted('route', { name: 'jadwal' })
  const [schedule, setSchedule] = usePersisted('schedule', seedSchedule)
  const [obs, setObs] = usePersisted('obs', {})
  const [signs, setSigns] = usePersisted('signs', {})
  const [findings, setFindings] = usePersisted('findings', SEED_FINDINGS)
  const [positions, setPositions] = usePersisted('positions', SEED_POSITIONS)
  const [aiModels, setAiModels] = usePersisted('aiModels', SEED_MODELS)
  const [annotations, setAnnotations] = usePersisted('annotations', [])
  const [review, setReview] = usePersisted('review', SEED_REVIEW)
  const [dataset, setDataset] = usePersisted('dataset', SEED_DATASET)
  const [queue, setQueue] = usePersisted('uploadQueue', [])
  const [toast, setToast] = useState(null)

  // Migrasi aturan lama (min. 3 siklus): anotasi yang sudah disetujui tapi belum dilatih → langsung jadi master
  useEffect(() => {
    const pend = review.filter((r) => r.status === 'Valid' && !r.trained && r.source !== 'Konfirmasi observer')
    if (!pend.length) return
    const byJob = {}
    for (const r of pend) (byJob[r.jobId] ||= []).push(r)
    setAiModels((m) => {
      const next = { ...m }
      for (const [jobId, rs] of Object.entries(byJob)) {
        const cur = m[jobId]
        const vehs = [...new Set(rs.map(vehOf))]
        const ann = annotations.find((a) => a.id === rs.find((r) => r.annId)?.annId)
        const ver = cur ? cur.version.replace(/v(\d+)$/, (_, d) => `v${Number(d) + 1}`) : `swo-${jobById(jobId).name.toLowerCase().replace(/[^a-z]+/g, '-')}-v1`
        next[jobId] = {
          ...(cur || {}), version: ver, acc: cur?.acc || 0.76, nLabels: (cur?.nLabels || 0) + rs.length,
          cats: [...new Set([...(cur ? cur.cats || ['uk', 'fs', 'kp'] : []), ...rs.map((r) => r.col)])],
          vehicles: [...new Set([...aiVehicles(jobId, cur), ...vehs])],
          masters: { ...(cur?.masters || {}), ...Object.fromEntries(vehs.filter((v) => !cur?.masters?.[v]).map((v) => [v, { annId: ann?.id || null, code: ann?.code || 'Anotasi disetujui', at: dateStr(TODAY) }])) },
          trainedAt: `${dateStr(TODAY)}T${new Date().toTimeString().slice(0, 8)}`,
        }
      }
      return next
    })
    const ids = new Set(pend.map((r) => r.id))
    setReview((rs) => rs.map((r) => (ids.has(r.id) ? { ...r, trained: true } : r)))
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const go = useCallback((name, params = {}) => { setRoute({ name, ...params }); window.scrollTo(0, 0) }, [setRoute])
  const notify = useCallback((msg, kind = 'ok') => setToast({ msg, kind, id: Date.now() }), [])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t) }, [toast])

  async function reset() {
    if (!window.confirm('Keluar dan reset semua data prototipe ke data contoh awal?')) return
    await resetAll()
    window.location.reload()
  }

  const updObs = useCallback((key, fn) => setObs((o) => ({ ...o, [key]: fn(o[key]) })), [setObs])

  // Video AI tersedia bila job punya posisi kamera Active + model AI aktif (A0)
  // veh (opsional) = model kendaraan; AI harus sudah belajar model kendaraan itu
  const aiReady = useCallback((jobId, veh) => {
    const pos = positions.filter((p) => p.jobId === jobId && p.status === 'Active')
    const model = aiModels[jobId]
    const vehicles = aiVehicles(jobId, model)
    const covered = !!model && (!veh || vehicles.includes(veh))
    return { ok: pos.length > 0 && covered, pos, model, vehicles, covered, veh }
  }, [positions, aiModels])

  const ctx = {
    go, notify, route, schedule, setSchedule, obs, setObs, updObs, signs, setSigns, findings, setFindings,
    positions, setPositions, aiModels, setAiModels, annotations, setAnnotations, review, setReview,
    dataset, setDataset, queue, setQueue, aiReady,
  }

  let page
  const r = route.name
  if (r === 'checksheet' && jobById(route.jobId)) page = <CheckSheet key={route.key} {...ctx} />
  else if (r === 'video' && jobById(route.jobId)) page = <VideoFlow key={route.key + (route.posId || '')} {...ctx} />
  else if (r === 'rangkuman') page = <Rangkuman {...ctx} />
  else if (r === 'prioritas') page = <Prioritas {...ctx} />
  else if (r === 'anotasi') page = <Anotasi {...ctx} />
  else if (r === 'review') page = <Review {...ctx} />
  else if (r === 'posisi') page = <PosisiList {...ctx} />
  else if (r === 'posisi-form') page = <PosisiForm key={route.id || 'new'} {...ctx} />
  else page = <Jadwal {...ctx} />

  const nav = r === 'posisi-form' ? 'posisi' : r
  return (
    <div className="app">
      <Header nav={nav} go={go} onReset={reset} />
      {page}
      {toast && <div key={toast.id} className={`toast ${toast.kind}`} role="status">{toast.msg}</div>}
    </div>
  )
}
