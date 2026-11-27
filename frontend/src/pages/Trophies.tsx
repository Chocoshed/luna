import { useData } from '../lib/data'
import { computeTrophies, TROPHIES } from '../lib/trophies'
import type { PlayerKey } from '../lib/types'
import { TrophyBadgeIcon } from '../components/Icons'
import { BackLink, Deco, ThemeButton } from '../components/ui'

const KEYS: PlayerKey[] = ['lumi', 'navet']
const CAT: Record<PlayerKey, string> = { lumi: 'Lumi', navet: 'Navet' }

export default function Trophies() {
  const { poses, photos, reactions, byColor } = useData()

  return (
    <div className="page">
      <Deco />
      <div className="detail">
        <header className="bar-head">
          <BackLink />
          <h1 className="bar-title strong">Trophées</h1>
          <ThemeButton />
        </header>

        {KEYS.map((k) => {
          const me = byColor[k]
          const other = byColor[k === 'lumi' ? 'navet' : 'lumi']
          const unlocked = me && other ? computeTrophies({ poses, photos, reactions }, me.id, other.id) : null
          const count = unlocked ? Object.values(unlocked).filter(Boolean).length : 0
          return (
            <section className="trophy-section" key={k} aria-labelledby={`tr-${k}`}>
              <h2 id={`tr-${k}`} className={`c-${k}`}>
                {CAT[k]}
                <small>
                  {count} / {TROPHIES.length} débloqués
                </small>
              </h2>
              <ul className="badges">
                {TROPHIES.map((t) => {
                  const on = !!unlocked?.[t.id]
                  return (
                    <li key={t.id} className={`badge ${on ? `on ${k}` : 'off'}`}>
                      <TrophyBadgeIcon id={t.id} />
                      <span className="badge-title">{t.title}</span>
                      <span className="badge-cond">{t.condition}</span>
                      <span className="badge-state">{on ? 'Débloqué' : 'À débloquer'}</span>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
