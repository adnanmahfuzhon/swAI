import React, { useEffect, useRef, useState } from 'react'
import Overlay from './Overlay.jsx'
import { TAKT_TIME } from './data.js'
import { fmtTs } from './logic.js'
import { videoDb, uid } from './store.js'

const MAX_MB = 100 // VA-04 (usulan)

/** Gambar adegan conveyor simulasi (dipakai bila kamera tidak tersedia). */
function drawSim(ctx, w, h, t, job) {
  const g = ctx.createLinearGradient(0, 0, 0, h)
  g.addColorStop(0, '#3a4049'); g.addColorStop(1, '#22262c')
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
  // lampu & rangka
  ctx.fillStyle = '#4b525c'
  for (let i = 0; i < 6; i++) ctx.fillRect(i * w / 5 - 6, 0, 12, h * 0.62)
  ctx.fillStyle = '#f4f1d0'
  for (let i = 0; i < 5; i++) ctx.fillRect(i * w / 5 + w / 10 - 50, 18, 100, 6)
  // conveyor
  const cy = h * 0.74
  ctx.fillStyle = '#15181c'; ctx.fillRect(0, cy, w, h * 0.08)
  ctx.fillStyle = '#e8b400'
  const dir = job.area.conveyor === 'L2R' ? 1 : -1
  for (let x = -60; x < w + 60; x += 46) ctx.fillRect(((x + dir * t * 18) % (w + 92) + w + 92) % (w + 92) - 46, cy + 4, 22, 4)
  // unit mobil (bergerak pelan, berulang tiap takt)
  const phase = (t % 12) / 12
  const ux = w * (0.22 + 0.18 * phase) * (dir > 0 ? 1 : -1) + (dir > 0 ? 0 : w * 0.95)
  const uy = cy - h * 0.25
  ctx.fillStyle = '#c9ced6'
  ctx.beginPath()
  ctx.roundRect(ux, uy + h * 0.08, w * 0.4, h * 0.17, 14)
  ctx.roundRect(ux + w * 0.08, uy, w * 0.22, h * 0.12, 18)
  ctx.fill()
  ctx.fillStyle = '#6f7f92'
  ctx.fillRect(ux + w * 0.1, uy + h * 0.02, w * 0.08, h * 0.07)
  ctx.fillRect(ux + w * 0.2, uy + h * 0.02, w * 0.08, h * 0.07)
  ctx.fillStyle = '#111'
  ctx.beginPath(); ctx.arc(ux + w * 0.08, cy, h * 0.045, 0, 7); ctx.arc(ux + w * 0.32, cy, h * 0.045, 0, 7); ctx.fill()
  // operator
  const ox = w * (job.area.side === 'LH' ? 0.3 : 0.66) + Math.sin(t * 1.3) * w * 0.04
  const oy = cy - h * 0.02
  ctx.strokeStyle = '#1f6feb'; ctx.lineWidth = 10; ctx.lineCap = 'round'
  ctx.beginPath(); ctx.moveTo(ox, oy - h * 0.2); ctx.lineTo(ox, oy - h * 0.08)
  ctx.moveTo(ox, oy - h * 0.08); ctx.lineTo(ox - 14, oy); ctx.moveTo(ox, oy - h * 0.08); ctx.lineTo(ox + 14, oy)
  const arm = Math.sin(t * 2.2) * 22
  ctx.moveTo(ox, oy - h * 0.17); ctx.lineTo(ox + 30, oy - h * 0.13 + arm * 0.4)
  ctx.moveTo(ox, oy - h * 0.17); ctx.lineTo(ox - 22, oy - h * 0.11)
  ctx.stroke()
  ctx.fillStyle = '#f2c28a'; ctx.beginPath(); ctx.arc(ox, oy - h * 0.24, 14, 0, 7); ctx.fill()
  ctx.fillStyle = '#fff'; ctx.fillRect(ox - 15, oy - h * 0.265, 30, 8)
  // goyangan handheld
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.font = '600 14px system-ui'
  ctx.fillText('SIMULASI KAMERA (data dummy)', 16, h - 16)
}

export default function CameraModal({ job, purpose = 'ai', onCancel, onDone }) {
  const isAi = purpose === 'ai'
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const fileRef = useRef(null)
  const streamRef = useRef(null)
  const recRef = useRef(null)
  const chunksRef = useRef([])
  const startRef = useRef(0)
  const [mode, setMode] = useState('init') // init | camera | sim
  const [camError, setCamError] = useState('')
  const [recording, setRecording] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [align, setAlign] = useState(0.92)
  const [fileErr, setFileErr] = useState('')
  const [saving, setSaving] = useState(false)

  // Buka kamera belakang tablet; bila gagal pakai simulasi
  useEffect(() => {
    let cancelled = false
    async function open() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('Browser tidak mendukung kamera')
        const s = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false,
        })
        if (cancelled) { s.getTracks().forEach((t) => t.stop()); return }
        streamRef.current = s
        videoRef.current.srcObject = s
        await videoRef.current.play().catch(() => {})
        setMode('camera')
      } catch (e) {
        if (!cancelled) { setCamError(e?.message || 'Kamera tidak tersedia'); setMode('sim') }
      }
    }
    open()
    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((t) => t.stop())
    }
  }, [])

  // Animasi simulasi
  useEffect(() => {
    if (mode !== 'sim') return
    const c = canvasRef.current
    const ctx = c.getContext('2d')
    let raf
    const t0 = performance.now()
    const loop = (now) => {
      drawSim(ctx, c.width, c.height, (now - t0) / 1000, job)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [mode, job])

  // Timer rekam + indikator kesesuaian area (mock, D-2 handheld)
  useEffect(() => {
    const id = setInterval(() => {
      if (recording) setElapsed((performance.now() - startRef.current) / 1000)
      setAlign((a) => Math.min(0.99, Math.max(0.6, a + (Math.random() - 0.48) * 0.06)))
    }, 250)
    return () => clearInterval(id)
  }, [recording])

  function start() {
    const stream = mode === 'camera' ? streamRef.current : canvasRef.current.captureStream?.(30)
    chunksRef.current = []
    if (stream && window.MediaRecorder) {
      try {
        const rec = new MediaRecorder(stream)
        rec.ondataavailable = (e) => e.data.size && chunksRef.current.push(e.data)
        rec.start(500)
        recRef.current = rec
      } catch { recRef.current = null }
    }
    startRef.current = performance.now()
    setElapsed(0)
    setRecording(true)
  }

  function stop() {
    const dur = (performance.now() - startRef.current) / 1000
    setRecording(false)
    const rec = recRef.current
    const finish = async () => {
      const blob = chunksRef.current.length ? new Blob(chunksRef.current, { type: chunksRef.current[0].type || 'video/webm' }) : null
      setSaving(true)
      const id = blob ? uid() : null
      if (blob) await videoDb.put(id, blob)
      onDone({ videoId: id, durationSec: dur, source: mode === 'camera' ? 'Kamera' : 'Simulasi', name: `SWO_${job.id}_${Date.now()}.webm`, sizeMb: blob ? blob.size / 1e6 : 0 })
    }
    if (rec && rec.state !== 'inactive') { rec.onstop = finish; rec.stop() } else finish()
  }

  async function pickFile(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setFileErr('')
    if (!/^video\/(mp4|quicktime|webm)$/.test(f.type) && !/\.(mp4|mov|webm)$/i.test(f.name)) return setFileErr('Format harus MP4 / MOV (VA-04).')
    if (f.size > MAX_MB * 1e6) return setFileErr(`Ukuran ${(f.size / 1e6).toFixed(0)} MB melebihi batas ${MAX_MB} MB (VA-04).`)
    setSaving(true)
    const id = uid()
    const url = await videoDb.put(id, f)
    const v = document.createElement('video')
    v.preload = 'metadata'
    const done = (d) => onDone({ videoId: id, durationSec: d, source: 'File', name: f.name, sizeMb: f.size / 1e6 })
    v.onloadedmetadata = () => done(isFinite(v.duration) ? v.duration : TAKT_TIME)
    v.onerror = () => { setSaving(false); setFileErr('Video tidak bisa dibaca browser ini.') }
    v.src = url
  }

  const progress = Math.min(1, elapsed / TAKT_TIME)
  const aligned = align >= 0.8

  return (
    <div className="modal-back dark">
      <div className="cam">
        <div className="cam-top">
          <div>
            <div className="cam-title">{isAi ? <>Rekam Video AI <span className="tag-new">BARU</span></> : 'Rekam Evidence Video'}</div>
            <div className="cam-sub">{job.pos} · {job.name} · Takt {TAKT_TIME} s{isAi ? ' · rekam minimal 1 cycle' : ''}</div>
          </div>
          <button className="btn ghost light" onClick={onCancel} disabled={recording || saving}>Batal</button>
        </div>

        <div className="cam-stage">
          <video ref={videoRef} playsInline muted className={mode === 'camera' ? '' : 'hidden'} />
          {mode === 'sim' && <canvas ref={canvasRef} width={1280} height={720} />}
          {mode === 'init' && <div className="cam-init">Membuka kamera…</div>}
          {mode !== 'init' && isAi && job.refImg && <img className="ref-ghost" src={job.refImg} alt="" />}
          {mode !== 'init' && isAi && <Overlay job={job} aligned={aligned} />}
          {saving && <div className="cam-init">Menyimpan video…</div>}
          {mode !== 'init' && isAi && (
            <div className={`align-pill ${aligned ? 'ok' : 'warn'}`}>
              {aligned ? '✓ Area kerja terdeteksi' : '⚠ Arahkan kamera ke kotak area kerja'} · {Math.round(align * 100)}%
            </div>
          )}
          {recording && <div className="rec-pill"><span className="dot" /> REC {fmtTs(elapsed)}</div>}
          {mode === 'sim' && <div className="sim-note">Kamera tidak tersedia ({camError}). Memakai simulasi.</div>}
        </div>

        <div className="cam-bottom">
          {isAi && (
            <div className="cam-guide">
              <b>Panduan:</b> {job.note} Pegang tablet stabil; posisi boleh bergeser, asalkan pos tetap di dalam kotak.
            </div>
          )}
          {fileErr && <div className="cam-err">{fileErr}</div>}
          <div className="cycle">
            <div className="cycle-bar"><div style={{ width: `${progress * 100}%` }} className={progress >= 1 ? 'full' : ''} /></div>
            <div className="cycle-txt">{fmtTs(elapsed)} / {fmtTs(TAKT_TIME)} (1 cycle)</div>
          </div>
          <div className="cam-actions">
            {!recording ? (
              <>
                <button className="btn ghost light" disabled={saving} onClick={() => fileRef.current.click()}>Pilih file video</button>
                <button className="rec-btn" onClick={start} disabled={mode === 'init' || saving} aria-label="Mulai rekam"><span /></button>
                <span style={{ width: 150 }} />
              </>
            ) : (
              <>
                <span className="cam-warn">{!isAi ? '' : progress < 1 ? 'Belum 1 cycle – untuk demo boleh dihentikan.' : '1 cycle tercapai.'}</span>
                <button className="rec-btn on" onClick={stop} aria-label="Stop rekam"><span /></button>
                <span style={{ width: 150 }} />
              </>
            )}
            <input ref={fileRef} type="file" accept="video/mp4,video/quicktime,video/*" hidden onChange={pickFile} />
          </div>
        </div>
      </div>
    </div>
  )
}
