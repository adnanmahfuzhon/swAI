import React, { useEffect, useRef } from 'react'
import { detectPose, loadPose, SKELETON } from './pose.js'

const HAND = new Set([7, 8, 9, 10]) // siku & pergelangan: paling penting untuk posisi tangan

/** Lapisan skeleton (YOLO26n-pose) di atas Player. getSource() → elemen video/canvas. */
export default function SkeletonLayer({ on, getSource, onStatus, onResult }) {
  const cRef = useRef(null)
  const cb = useRef({})
  cb.current = { onStatus, onResult }
  useEffect(() => {
    const onStatus = (x) => cb.current.onStatus?.(x), onResult = (x) => cb.current.onResult?.(x)
    if (!on) return
    let dead = false, raf, busy = false, lastT = -1, last = []
    onStatus?.({ state: 'load' })
    loadPose().then(() => !dead && onStatus?.({ state: 'run', n: 0 })).catch((e) => !dead && onStatus?.({ state: 'error', msg: String(e.message || e) }))
    const draw = (src) => {
      const c = cRef.current
      if (!c) return
      const W = c.clientWidth, H = c.clientHeight
      if (c.width !== W) c.width = W
      if (c.height !== H) c.height = H
      const ctx = c.getContext('2d')
      ctx.clearRect(0, 0, W, H)
      const w = src.videoWidth || src.width, h = src.videoHeight || src.height
      const s = Math.min(W / w, H / h), ox = (W - w * s) / 2, oy = (H - h * s) / 2
      const X = (x) => ox + x * w * s, Y = (y) => oy + y * h * s
      for (const p of last) {
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(50,213,131,.9)'
        for (const [a, b] of SKELETON) {
          const A = p.kps[a], B = p.kps[b]
          if (A[2] < 0.4 || B[2] < 0.4) continue
          ctx.beginPath(); ctx.moveTo(X(A[0]), Y(A[1])); ctx.lineTo(X(B[0]), Y(B[1])); ctx.stroke()
        }
        p.kps.forEach((k, i) => {
          if (k[2] < 0.4) return
          ctx.beginPath(); ctx.arc(X(k[0]), Y(k[1]), HAND.has(i) ? 6 : 4, 0, Math.PI * 2)
          ctx.fillStyle = HAND.has(i) ? '#fd853a' : '#fff'; ctx.fill()
          ctx.lineWidth = 2; ctx.strokeStyle = '#101828'; ctx.stroke()
        })
      }
    }
    const loop = async () => {
      if (dead) return
      const src = getSource()
      const t = src?.currentTime ?? performance.now()
      if (src && !busy && (src.tagName === 'CANVAS' || t !== lastT) && (src.readyState == null || src.readyState >= 2)) {
        busy = true; lastT = t
        try {
          last = await detectPose(src)
          if (!dead) { onStatus?.({ state: 'run', n: last.length }); onResult?.(last) }
        } catch (e) { if (!dead) onStatus?.({ state: 'error', msg: String(e.message || e) }) }
        busy = false
      }
      if (src) draw(src)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => { dead = true; cancelAnimationFrame(raf); const c = cRef.current; c?.getContext('2d').clearRect(0, 0, c.width, c.height) }
  }, [on, getSource])
  return <canvas ref={cRef} className="skel-layer" aria-hidden="true" />
}
