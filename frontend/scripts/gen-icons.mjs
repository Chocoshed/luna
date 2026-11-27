// Génère les icônes de l'appli (favicon SVG + PNG 192/512 + maskable).
// Usage : npm run icons (les fichiers produits sont versionnés dans public/).
import fs from 'node:fs'
import sharp from 'sharp'

const BG = '#FFF4E4'
const LUMI = '#FF9640'
const NAVET = '#5446C9'

/** Tête de chat au trait, centrée sur (cx, cy). */
function head(cx, cy, r, color, eyes) {
  const p = (dx, dy) => `${cx + dx * r} ${cy + dy * r}`
  const eye =
    eyes === 'dots'
      ? `<circle cx="${cx - 0.38 * r}" cy="${cy}" r="${0.11 * r}" fill="${color}" stroke="none"/><circle cx="${cx + 0.38 * r}" cy="${cy}" r="${0.11 * r}" fill="${color}" stroke="none"/>`
      : `<path d="M${p(-0.56, 0)} Q${p(-0.38, -0.2)} ${p(-0.2, 0)}"/><path d="M${p(0.2, 0)} Q${p(0.38, -0.2)} ${p(0.56, 0)}"/>`
  return `<g fill="none" stroke="${color}" stroke-width="${0.2 * r}" stroke-linecap="round" stroke-linejoin="round">
    <path d="M${p(-0.78, -0.55)} L${p(-0.74, -1.45)} L${p(-0.18, -0.95)}"/>
    <path d="M${p(0.18, -0.95)} L${p(0.74, -1.45)} L${p(0.78, -0.55)}"/>
    <circle cx="${cx}" cy="${cy}" r="${r}"/>
    ${eye}
    <path d="M${p(-0.14, 0.32)} Q${p(0, 0.44)} ${p(0.14, 0.32)}"/>
  </g>`
}

function icon({ scale = 1, radius = 0 } = {}) {
  const heads = head(158, 300, 88, LUMI, 'dots') + head(354, 300, 88, NAVET, 'closed')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" rx="${radius}" fill="${BG}"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">${heads}</g>
</svg>`
}

fs.writeFileSync('public/favicon.svg', icon({ radius: 112 }))
const standard = Buffer.from(icon({ scale: 0.92 }))
const maskable = Buffer.from(icon({ scale: 0.7 })) // zone sûre : cercle central de 80 %
await sharp(standard).resize(192, 192).png().toFile('public/pwa-192x192.png')
await sharp(standard).resize(512, 512).png().toFile('public/pwa-512x512.png')
await sharp(maskable).resize(512, 512).png().toFile('public/maskable-512x512.png')
// Badge de la barre d'état Android : silhouette blanche sur fond transparent.
const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">${head(48, 56, 28, '#FFFFFF', 'dots')}</svg>`
await sharp(Buffer.from(badge)).resize(96, 96).png().toFile('public/badge-96x96.png')
console.log('icônes générées')
