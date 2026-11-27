import type { TrophyId } from '../lib/trophies'
import { pixelRects, TROPHY_PIXELS } from './trophyPixels'

/** Icône de trophée en pixel art (grille 16 × 16, pixels nets). */
export function TrophyPixel({ id, size = 48 }: { id: TrophyId; size?: number }) {
  return (
    <svg className="pixel" width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {pixelRects(TROPHY_PIXELS[id]).map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.color} />
      ))}
    </svg>
  )
}
