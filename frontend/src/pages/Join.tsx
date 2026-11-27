import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { pb } from '../lib/pb'
import { decodeToken } from '../lib/token'
import type { Player } from '../lib/types'
import { Deco } from '../components/ui'
import { CatHead } from '../components/Icons'

type State =
  | { kind: 'loading' }
  | { kind: 'welcome'; player: Player }
  | { kind: 'invalid' }
  | { kind: 'network' }

export default function Join() {
  const { token = '' } = useParams()
  const navigate = useNavigate()
  const [state, setState] = useState<State>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const creds = decodeToken(token)
    if (!creds) {
      setState({ kind: 'invalid' })
      return
    }
    let cancelled = false
    let timer: number | undefined
    setState({ kind: 'loading' })
    pb.collection('players')
      .authWithPassword(creds.identity, creds.password)
      .then((res) => {
        if (cancelled) return
        setState({ kind: 'welcome', player: res.record as unknown as Player })
        timer = window.setTimeout(() => navigate('/', { replace: true }), 1800)
      })
      .catch((err) => {
        if (cancelled) return
        setState({ kind: err?.status === 0 || !navigator.onLine ? 'network' : 'invalid' })
      })
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [token, attempt, navigate])

  return (
    <div className="page center-page">
      <Deco />
      <div className="join-card">
        <h1 className="logo logo-big">
          <span className="lu">Lu</span>
          <span className="na">Na</span>
        </h1>
        {state.kind === 'loading' && <p className="join-text">Connexion…</p>}
        {state.kind === 'welcome' && (
          <>
            <CatHead kind={state.player.color} color={`var(--${state.player.color})`} />
            <p className="join-text" role="status">
              Bienvenue, propriétaire de {state.player.cat_name} !
            </p>
            <Link className="btn btn-primary" to="/" replace>
              Ouvrir l'album
            </Link>
          </>
        )}
        {state.kind === 'invalid' && (
          <p className="join-text" role="alert">
            Ce lien n'est pas valide (ou il a été réinitialisé). Demande un nouveau lien privé.
          </p>
        )}
        {state.kind === 'network' && (
          <>
            <p className="join-text" role="alert">
              Pas de connexion pour l'instant. Réessaie quand tu auras du réseau.
            </p>
            <button type="button" className="btn" onClick={() => setAttempt((n) => n + 1)}>
              Réessayer
            </button>
          </>
        )}
      </div>
    </div>
  )
}
