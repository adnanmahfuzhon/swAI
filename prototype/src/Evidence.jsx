import React, { useCallback, useRef, useState } from 'react'
import { Player } from './cam.jsx'
import { Icon, fmt } from './ui.jsx'
import { useVideoUrl, grabFrame } from './store.js'
import { drawScene } from './sim.js'
import { elementsOf } from './data.js'

/** Ambil frame bukti dari video observasi (asli atau simulasi) pada detik t. */
export async function frameAt(video, url, t) {
  if (video?.sim) {
    const c = document.createElement('canvas')
    c.width = 640; c.height = 360
    drawScene(c.getContext('2d'), 640, 360, { variant: video.sim.variant, t, label: false })
    const ctx = c.getContext('2d')
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 330, 640, 30)
    ctx.fillStyle = '#fff'; ctx.font = '600 13px Poppins, system-ui'; ctx.fillText(`Frame ${fmt(t)} · video observasi`, 10, 350)
    return c.toDataURL('image/jpeg', 0.75)
  }
  return grabFrame(url, t)
}

/** Panel video observasi + timeline elemen per siklus (A7). */
export function VideoPanel({ video, ai, jobId, compact }) {
  const url = useVideoUrl(video?.videoId)
  const pRef = useRef(null)
  const [cyc, setCyc] = useState((ai?.focusCycle || 1) - 1)
  const [cur, setCur] = useState(null)
  const els = elementsOf(jobId)
  const segs = ai?.segments?.[cyc] || []
  const curRef = useRef(null)
  const onTime = useCallback((t) => {
    let found = null
    for (const cy of ai?.segments || []) for (const s of cy) if (t >= s.start && t < s.end) found = s.elNo
    if (found !== curRef.current) { curRef.current = found; setCur(found) }
  }, [ai])

  const status = (elNo) => {
    const cs = ['uk', 'fs', 'kp'].map((c) => ai?.cells?.[`${elNo}|${c}`]?.ai)
    return cs.includes('NG') ? 'ng' : cs.includes('MANUAL') ? 'man' : 'ok'
  }
  const curEl = els.find((e) => e.no === cur)

  return (
    <div className={`vpanel ${compact ? 'compact' : ''}`}>
      <Player ref={pRef} url={url} sim={video?.sim} onTime={onTime} controls={!video?.sim} className="vp-player">
        {curEl && <div className="el-label">Elemen {curEl.no} · {curEl.el}</div>}
        {video?.sim && <SimControls pRef={pRef} />}
      </Player>
      {ai && (
        <>
          <div className="row between mt-s">
            <b className="small">Timeline elemen · Siklus {cyc + 1}</b>
            <span className="cyc-tabs">{ai.segments.map((_, i) => <button key={i} className={i === cyc ? 'on' : ''} onClick={() => setCyc(i)}>C{i + 1}</button>)}</span>
          </div>
          <div className="tl-chips">
            {segs.map((s) => (
              <button key={s.elNo} className={`tl ${status(s.elNo)} ${cur === s.elNo ? 'cur' : ''}`} title={els.find((e) => e.no === s.elNo)?.el}
                onClick={() => { pRef.current?.seek(s.start); pRef.current?.play() }}>{s.elNo}</button>
            ))}
          </div>
          <div className="muted xs">{fmt(video.dur)} · {ai.segments.length} siklus · {els.length} elemen · C1–C{ai.segments.length} terisi · model {ai.modelVersion}</div>
        </>
      )}
    </div>
  )
}

function SimControls({ pRef }) {
  const [, f] = useState(0)
  const playing = pRef.current?.playing?.()
  return (
    <button className="sim-play" onClick={() => { playing ? pRef.current.pause() : pRef.current.play(); setTimeout(() => f((x) => x + 1), 30) }} aria-label={playing ? 'Jeda' : 'Putar'}>
      <Icon name={playing ? 'stop' : 'play'} size={22} />
    </button>
  )
}
