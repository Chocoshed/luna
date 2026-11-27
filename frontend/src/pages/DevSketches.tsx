import type { CSSProperties } from 'react'
import { BuiltinSketch, GENERIC_KEY, SKETCHES } from '../components/Sketch'

// Page de contrôle, en développement uniquement : les croquis en clair et en sombre.
const ORDER = [
  'pain', 'boule', 'baillement', 'toilette', 'regard', 'dos', 'superman', 'carton',
  'liquide', 'langue', 'clavier', 'fenetre', 'etirement', 'saut', 'patte', 'sentinelle',
  'cache', 'linge', 'chasseur', 'mi-clos', 'soleil', 'sac', 'bizarre', 'flehmen', 'chaise', 'debout', GENERIC_KEY,
]

function Sheet({ theme }: { theme: 'light' | 'dark' }) {
  return (
    <section className="dev-sheet" data-theme={theme}>
      <h2>{theme === 'light' ? 'Mode clair' : 'Mode sombre'}</h2>
      <div className="dev-grid">
        {ORDER.map((key, i) => (
          <figure key={key} style={{ '--tile': `var(--t${(i % 4) + 1})` } as CSSProperties}>
            <BuiltinSketch sketchKey={key} label={key} />
            <figcaption>
              {key !== GENERIC_KEY ? `${i + 1}. ` : ''}
              {key}
              {!SKETCHES[key] && ' (manquant)'}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

export default function DevSketches() {
  return (
    <div>
      <Sheet theme="light" />
      <Sheet theme="dark" />
    </div>
  )
}
