import React, { useEffect, useImperativeHandle, useRef, useState, forwardRef } from 'react'
import { drawScene } from './sim.js'

/**
 * Tampilan kamera belakang tablet. Bila kamera tidak tersedia / ditolak → adegan simulasi (canvas).
 * ref: { source() → elemen video/canvas, stream() → MediaStream untuk direkam, mode }
 * simOff: geser/miring kamera simulasi {dx, dy, rot} (piksel / derajat)
 */
export const CamView = forwardRef(function CamView({ variant = 0, simOff, timeScale = 1, children, className = '', onMode }, ref) {
  const vRef = useRef(null)
  const cRef = useRef(null)
  const sRef = useRef(null)
  const offRef = useRef(simOff)
  offRef.current = simOff
  const [mode, setMode] = useState('init')
  const [err, setErr] = useState('')

  useEffect(() => {
    let dead = false
    ;(async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error('browser tidak mendukung kamera')
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })
        if (dead) return s.getTracks().forEach((t) => t.stop())
        sRef.current = s
        vRef.current.srcObject = s
        await vRef.current.play().catch(() => {})
        setMode('camera')
      } catch (e) {
        if (!dead) { setErr(e?.message || 'kamera tidak tersedia'); setMode('sim') }
      }
    })()
    return () => { dead = true; sRef.current?.getTracks().forEach((t) => t.stop()) }
  }, [])

  useEffect(() => { onMode?.(mode) }, [mode]) // eslint-disable-line

  useEffect(() => {
    if (mode !== 'sim') return
    const c = cRef.current
    const ctx = c.getContext('2d')
    let raf
    const t0 = performance.now()
    const loop = (now) => {
      drawScene(ctx, c.width, c.height, { variant, t: ((now - t0) / 1000) * timeScale, off: offRef.current || { dx: 0, dy: 0, rot: 0 } })
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [mode, variant, timeScale])

  useImperativeHandle(ref, () => ({
    mode,
    source: () => (mode === 'camera' ? vRef.current : cRef.current),
    stream: () => (mode === 'camera' ? sRef.current : cRef.current?.captureStream?.(25)),
    snapshot: (max = 640) => {
      const src = mode === 'camera' ? vRef.current : cRef.current
      if (!src) return null
      const w = src.videoWidth || src.width || 640, h = src.videoHeight || src.height || 360
      const s = Math.min(1, max / w)
      const c = document.createElement('canvas')
      c.width = Math.round(w * s); c.height = Math.round(h * s)
      c.getContext('2d').drawImage(src, 0, 0, c.width, c.height)
      return c.toDataURL('image/jpeg', 0.8)
    },
  }), [mode])

  return (
    <div className={`camview ${className}`}>
      <video ref={vRef} playsInline muted className={mode === 'camera' ? '' : 'hidden'} />
      {mode === 'sim' && <canvas ref={cRef} width={960} height={540} />}
      {mode === 'init' && <div className="cam-msg">Membuka kamera tablet…</div>}
      {mode === 'sim' && <div className="sim-note">Kamera tidak tersedia ({err}) · memakai simulasi</div>}
      {mode !== 'init' && children}
    </div>
  )
})

/** Perekam MediaRecorder sederhana. */
export function useRecorder() {
  const rec = useRef(null)
  const chunks = useRef([])
  return {
    start(stream) {
      chunks.current = []
      rec.current = null
      if (!stream || !window.MediaRecorder) return false
      try {
        const r = new MediaRecorder(stream)
        r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data)
        r.start(500)
        rec.current = r
        return true
      } catch { return false }
    },
    stop() {
      return new Promise((res) => {
        const r = rec.current
        const done = () => res(chunks.current.length ? new Blob(chunks.current, { type: chunks.current[0].type || 'video/webm' }) : null)
        if (r && r.state !== 'inactive') { r.onstop = done; r.stop() } else done()
      })
    },
  }
}

/**
 * Pemutar untuk anotasi / evidence: video asli (url) atau video simulasi (canvas, sim={variant,duration,scale}).
 * ref: { time(), seek(t), play(), pause(), playing }
 */
export const Player = forwardRef(function Player({ url, sim, onTime, rate = 1, loop, children, className = '', controls, autoPlay, muted = true }, ref) {
  const vRef = useRef(null)
  const cRef = useRef(null)
  const st = useRef({ t: 0, playing: false, last: 0 })
  const [, force] = useState(0)

  useEffect(() => { if (vRef.current) vRef.current.playbackRate = rate }, [rate, url])

  // jam untuk video simulasi
  useEffect(() => {
    if (!sim) return
    const c = cRef.current
    const ctx = c.getContext('2d')
    let raf
    const loopFn = (now) => {
      const s = st.current
      if (s.playing) {
        s.t += ((now - (s.last || now)) / 1000) * rate
        if (loop && s.t >= loop[1]) s.t = loop[0]
        if (s.t >= sim.duration) { s.t = sim.duration; s.playing = false; force((x) => x + 1) }
      }
      s.last = now
      drawScene(ctx, c.width, c.height, { variant: sim.variant || 0, t: s.t, off: { dx: 0, dy: 0, rot: 0 }, label: false })
      onTime?.(s.t)
      raf = requestAnimationFrame(loopFn)
    }
    raf = requestAnimationFrame(loopFn)
    return () => cancelAnimationFrame(raf)
  }, [sim, rate, loop, onTime])

  useEffect(() => {
    if (sim && loop) { st.current.t = loop[0]; if (autoPlay) st.current.playing = true }
  }, [sim, loop, autoPlay])

  // video asli: loop klip
  useEffect(() => {
    const v = vRef.current
    if (!v || sim) return
    const h = () => {
      onTime?.(v.currentTime)
      if (loop && v.currentTime >= loop[1]) v.currentTime = loop[0]
    }
    v.addEventListener('timeupdate', h)
    const meta = () => { if (loop) { v.currentTime = loop[0]; if (autoPlay) v.play().catch(() => {}) } }
    v.addEventListener('loadedmetadata', meta)
    return () => { v.removeEventListener('timeupdate', h); v.removeEventListener('loadedmetadata', meta) }
  }, [url, sim, loop, onTime, autoPlay])

  useImperativeHandle(ref, () => ({
    source: () => (sim ? cRef.current : vRef.current),
    time: () => (sim ? st.current.t : vRef.current?.currentTime || 0),
    duration: () => (sim ? sim.duration : vRef.current?.duration || 0),
    seek: (t) => {
      if (sim) { st.current.t = Math.max(0, Math.min(sim.duration, t)); onTime?.(st.current.t) }
      else if (vRef.current) vRef.current.currentTime = Math.max(0, t)
    },
    play: () => { if (sim) { st.current.playing = true; st.current.last = 0; force((x) => x + 1) } else vRef.current?.play().catch(() => {}) },
    pause: () => { if (sim) { st.current.playing = false; force((x) => x + 1) } else vRef.current?.pause() },
    playing: () => (sim ? st.current.playing : !!vRef.current && !vRef.current.paused),
    frame: () => {
      const src = sim ? cRef.current : vRef.current
      if (!src) return null
      const w = src.videoWidth || src.width, h = src.videoHeight || src.height
      if (!w) return null
      const s = Math.min(1, 640 / w)
      const c = document.createElement('canvas')
      c.width = Math.round(w * s); c.height = Math.round(h * s)
      c.getContext('2d').drawImage(src, 0, 0, c.width, c.height)
      return c.toDataURL('image/jpeg', 0.75)
    },
  }), [sim, onTime])

  return (
    <div className={`player ${className}`}>
      {sim ? <canvas ref={cRef} width={960} height={540} /> : url ? <video ref={vRef} src={url} playsInline muted={muted} controls={controls} /> : <div className="cam-msg">Video belum tersedia</div>}
      {children}
    </div>
  )
})
