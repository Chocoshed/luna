/** Rotation légère et stable (en degrés) dérivée d'un identifiant. */
export function stableRotation(id: string, max = 2.5): number {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  const unit = ((h >>> 0) % 1000) / 999 // 0..1
  return Math.round((unit * 2 - 1) * max * 10) / 10
}
