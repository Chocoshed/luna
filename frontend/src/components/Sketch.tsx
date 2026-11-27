import { useData } from '../lib/data'
import type { Pose } from '../lib/types'

// Croquis intégrés (nos propres fichiers, sûrs) : on peut les insérer tels quels
// pour qu'ils suivent la couleur du texte (stroke="currentColor").
const files = import.meta.glob('../sketches/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

export const SKETCHES: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([path, svg]) => [path.replace(/^.*\/(.+)\.svg$/, '$1'), svg]),
)

export const GENERIC_KEY = 'generique'

export function sketchSvg(key: string | undefined): string {
  return (key && SKETCHES[key]) || SKETCHES[GENERIC_KEY]
}

export function BuiltinSketch({ sketchKey, label, className }: { sketchKey?: string; label: string; className?: string }) {
  return <span className={`sketch ${className ?? ''}`} role="img" aria-label={label} dangerouslySetInnerHTML={{ __html: sketchSvg(sketchKey) }} />
}

/**
 * Croquis d'une pose : image envoyée par une joueuse (toujours via <img>,
 * jamais insérée dans le DOM : un SVG envoyé ne peut donc rien exécuter),
 * sinon croquis intégré, sinon croquis générique.
 */
export function PoseSketch({ pose, className }: { pose: Pose; className?: string }) {
  const { fileUrl } = useData()
  const label = `Croquis : ${pose.name}`
  if (pose.image) {
    return <img className={`sketch sketch-img ${className ?? ''}`} src={fileUrl(pose)} alt={label} loading="lazy" decoding="async" />
  }
  return <BuiltinSketch sketchKey={pose.sketch_key} label={label} className={className} />
}
