import { useEffect, useMemo, useRef, useState } from 'react'
import { LOTS, ME, type Lot } from '../data'
import { ROUTES } from '../routes'
import { freeIn, status, STATUS_COLOR, type Spaces } from '../sensors'

/** Visible map window, in map units (1 unit = 1 CSS px at zoom 15). */
export const MAP_W = 390
export const MAP_H = 620

// Real basemap: OpenStreetMap, rendered once at zoom 16 and stitched into /campus-map.jpg (2 px per map unit).
// Map units are Web Mercator pixels at zoom 15; the image covers this box.
const Z = 15
const TILE = 256
const minX = 1347192.739
const minY = 3252256.630
const W = 680.635
const H = 984.923

/** Web Mercator: lat/lng to world pixels at zoom Z. */
function project(lat: number, lng: number) {
  const n = TILE * 2 ** Z
  const s = Math.sin((lat * Math.PI) / 180)
  return { x: ((lng + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n }
}

/** Map units for a lat/lng (origin at the image's top left). */
const at = (lat: number, lng: number) => {
  const p = project(lat, lng)
  return { x: p.x - minX, y: p.y - minY }
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const clampPan = (p: { x: number; y: number }) => ({ x: clamp(p.x, 0, W - MAP_W), y: clamp(p.y, 0, H - MAP_H) })

/** Pan so a point sits horizontally centered, `top` units from the window's top. */
const panTo = (pt: { x: number; y: number }, top: number) => clampPan({ x: pt.x - MAP_W / 2, y: pt.y - top })

export function CampusMap({
  spaces,
  usable,
  selected,
  onSelect,
  route,
}: {
  spaces: Spaces
  /** Per lot, the space indices the current permit may use right now. */
  usable: Record<string, number[]>
  selected: string | null
  onSelect: (id: string) => void
  route?: Lot | null
}) {
  const me = useMemo(() => at(ME.lat, ME.lng), [])
  const [pan, setPan] = useState(() => panTo(me, MAP_H * 0.45))
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{ sx: number; sy: number; px: number; py: number; moved: boolean; scale: number } | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)

  // With a sheet open, bring the focused lot into the visible top part; while navigating, frame the route.
  useEffect(() => {
    const id = selected ?? route?.id
    const lot = LOTS.find((l) => l.id === id)
    if (!lot) return
    const p = at(lot.lat, lot.lng)
    if (route) setPan(panTo({ x: (p.x + me.x) / 2, y: (p.y + me.y) / 2 }, MAP_H * 0.32))
    else setPan(panTo(p, 150))
  }, [selected, route, me])

  const onDown = (e: React.PointerEvent) => {
    const r = svgRef.current?.getBoundingClientRect()
    // The viewBox uses "slice", so one map unit is max(sx, sy) screen px.
    const scale = r ? Math.max(r.width / MAP_W, r.height / MAP_H) : 1
    drag.current = { sx: e.clientX, sy: e.clientY, px: pan.x, py: pan.y, moved: false, scale }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dx = (e.clientX - d.sx) / d.scale
    const dy = (e.clientY - d.sy) / d.scale
    if (!d.moved && Math.hypot(dx, dy) > 4) {
      d.moved = true
      setDragging(true)
      ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    }
    if (d.moved) setPan(clampPan({ x: d.px - dx, y: d.py - dy }))
  }
  const onUp = () => {
    // Let the click that ends a drag see `moved` before clearing it.
    setTimeout(() => (drag.current = null), 0)
    setDragging(false)
  }
  const tap = (id: string) => {
    if (drag.current?.moved) return
    onSelect(id)
  }

  return (
    <div className="map-wrap">
      <svg
        ref={svgRef}
        className={`map ${dragging ? 'dragging' : ''}`}
        viewBox={`0 0 ${MAP_W} ${MAP_H}`}
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label="Map of Stanford campus with parking lots"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <rect width={MAP_W} height={MAP_H} fill="#f2efe9" />
        <g className="pan" style={{ transform: `translate(${-pan.x}px, ${-pan.y}px)` }}>
          <image href="/campus-map.jpg" x="0" y="0" width={W} height={H} preserveAspectRatio="none" />

          {route && <Route lot={route} />}

          {LOTS.map((lot) => {
            const idx = usable[lot.id]
            const free = freeIn(spaces[lot.id], idx)
            const st = idx.length ? status(free, idx.length) : 'full'
            const isSel = selected === lot.id
            const p = at(lot.lat, lot.lng)
            const color = idx.length ? STATUS_COLOR[st] : '#b9bcc6'
            return (
              <g
                key={lot.id}
                className={`lot ${isSel ? 'selected' : ''} ${idx.length ? '' : 'disallowed'}`}
                transform={`translate(${p.x} ${p.y})`}
                onClick={() => tap(lot.id)}
                role="button"
                tabIndex={0}
                aria-label={`${lot.name}: ${idx.length ? `${free} open for you` : 'not valid for your permit'}`}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onSelect(lot.id)}
              >
                <circle r={isSel ? 9 : 7} fill={idx.length ? color : '#eceef2'} stroke="#fff" strokeWidth="2.5" className="lot-shape" />
                {lot.garage && <rect x="-2.5" y="-2.5" width="5" height="5" rx="1" fill="#fff" opacity=".85" />}
                <g transform="translate(0 -20)" className="lot-pin">
                  <rect x="-16" y="-10" width="32" height="19" rx="9.5" fill="#fff" stroke={color} strokeWidth="2" />
                  <text textAnchor="middle" y="4" className="lot-count">
                    {idx.length ? free : '–'}
                  </text>
                </g>
              </g>
            )
          })}

          {/* You are here */}
          <circle cx={me.x} cy={me.y} r="16" fill="#4a7bf7" opacity=".18" className="pulse" />
          <circle cx={me.x} cy={me.y} r="7" fill="#4a7bf7" stroke="#fff" strokeWidth="3" />
        </g>
      </svg>
      <div className="map-credit">© OpenStreetMap contributors</div>
    </div>
  )
}

function Route({ lot }: { lot: Lot }) {
  const r = ROUTES[lot.id]
  const target = at(lot.lat, lot.lng)
  const me = at(ME.lat, ME.lng)
  const line = r ? r.pts.map(([la, lo]) => at(la, lo)) : []
  const d = 'M' + [me, ...line, target].map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' L')
  return (
    <g>
      <path d={d} stroke="#2f9e45" strokeWidth="9" fill="none" strokeLinejoin="round" strokeLinecap="round" opacity=".25" />
      <path d={d} stroke="#2f9e45" strokeWidth="4" fill="none" strokeLinejoin="round" strokeLinecap="round" className="route" />
    </g>
  )
}
