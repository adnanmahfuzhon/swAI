import React from 'react'

/**
 * Overlay panduan area kerja job (D-3 / D-4).
 * Koordinat area dalam persen terhadap frame kamera.
 */
export default function Overlay({ job, aligned = true, compact = false }) {
  const a = job.area
  const color = aligned ? '#3ddc84' : '#ffb020'
  const arrowY = a.y + a.h + 6
  const l2r = a.conveyor === 'L2R'
  const opX = a.side === 'LH' ? a.x + a.w * 0.18 : a.x + a.w * 0.82
  const L = 4 // panjang sudut bracket (%)
  const corners = [
    [a.x, a.y, 1, 1], [a.x + a.w, a.y, -1, 1],
    [a.x, a.y + a.h, 1, -1], [a.x + a.w, a.y + a.h, -1, -1],
  ]
  const lbl = (x, y, text, extra = {}) => (
    <div className="ov-label" style={{ left: `${x}%`, top: `${y}%`, ...extra }}>{text}</div>
  )
  return (
    <div className="overlay">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs>
        <mask id={`m-${job.id}`}>
          <rect width="100" height="100" fill="white" />
          <rect x={a.x} y={a.y} width={a.w} height={a.h} fill="black" />
        </mask>
      </defs>
      <rect width="100" height="100" fill="rgba(0,0,0,.35)" mask={`url(#m-${job.id})`} />
      <rect x={a.x} y={a.y} width={a.w} height={a.h} fill="none" stroke={color}
        strokeWidth=".35" strokeDasharray="1.4 1" vectorEffect="non-scaling-stroke" />
      {corners.map(([x, y, dx, dy], i) => (
        <path key={i} d={`M${x + dx * L} ${y} L${x} ${y} L${x} ${y + dy * L * 1.4}`}
          fill="none" stroke={color} strokeWidth="3" vectorEffect="non-scaling-stroke" />
      ))}
      {/* posisi unit di pos */}
      <rect x={a.x + (a.w * (a.unitX - 10)) / 100} y={a.y + a.h * 0.38} width={a.w * 0.42} height={a.h * 0.42}
        rx="2" fill="none" stroke="rgba(255,255,255,.75)" strokeWidth="1.5" strokeDasharray="4 3"
        vectorEffect="non-scaling-stroke" />
      {/* zona operator */}
      <ellipse cx={opX} cy={a.y + a.h * 0.86} rx={a.w * 0.09} ry={a.h * 0.06}
        fill="rgba(61,220,132,.18)" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      {/* arah conveyor */}
      {arrowY < 98 && (
        <g>
          <line x1={a.x + 4} y1={arrowY} x2={a.x + a.w - 4} y2={arrowY} stroke="#fff" strokeWidth="2"
            vectorEffect="non-scaling-stroke" />
          <path d={l2r
            ? `M${a.x + a.w - 6} ${arrowY - 2} L${a.x + a.w - 3} ${arrowY} L${a.x + a.w - 6} ${arrowY + 2}`
            : `M${a.x + 6} ${arrowY - 2} L${a.x + 3} ${arrowY} L${a.x + 6} ${arrowY + 2}`}
            fill="none" stroke="#fff" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </g>
      )}
    </svg>
      {!compact && lbl(a.x, a.y, `${job.pos} · ${job.name}`, { color, transform: 'translateY(-120%)', fontWeight: 700 })}
      {!compact && lbl(opX, a.y + a.h * 0.86, 'Operator', { transform: 'translate(-50%,-50%)' })}
      {!compact && arrowY < 98 && lbl(a.x + a.w / 2, arrowY, l2r ? 'Arah conveyor →' : '← Arah conveyor', { transform: 'translate(-50%, 20%)' })}
    </div>
  )
}
