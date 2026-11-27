import { useState, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../lib/data'
import { currentPlayer } from '../lib/pb'
import { scoreFor } from '../lib/score'
import { useUpload } from '../lib/upload'
import type { Photo, Player, PlayerKey, Pose, Reaction } from '../lib/types'
import { BellIcon, CatHead, CloseIcon, InfoIcon, PawIcon, TrophyIcon } from '../components/Icons'
import { PushBanner } from '../components/PushBanner'
import { PoseSketch } from '../components/Sketch'
import { Polaroid, TodoCell, UploadingCell } from '../components/Polaroid'
import { Deco, ThemeButton } from '../components/ui'

const KEYS: PlayerKey[] = ['lumi', 'navet']
const CAT: Record<PlayerKey, string> = { lumi: 'Lumi', navet: 'Navet' }

function ScoreCard({ kind, done, total }: { kind: PlayerKey; done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className={`score score-${kind}`}>
      <div className="score-top">
        <span className="score-name">{CAT[kind]}</span>
        <CatHead kind={kind} color={kind === 'lumi' ? '#231F20' : 'currentColor'} />
      </div>
      <div className="score-num">
        {done}
        <span> / {total}</span>
      </div>
      <div className="score-bar" role="progressbar" aria-label={`Score de ${CAT[kind]}`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
        <span style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function Cell({ pose, photo, kind, me, reactionsFor }: { pose: Pose; photo?: Photo; kind: PlayerKey; me: boolean; reactionsFor: (id: string) => Reaction[] }) {
  const { uploads } = useUpload()
  const state = me ? uploads[pose.id] : undefined
  if (state) return <UploadingCell state={state} />
  if (!photo) return <TodoCell poseId={pose.id} mine={me} label={`${CAT[kind]}, ${pose.name}`} />
  return (
    <Link to={`/pose/${pose.id}`} className="cell-link" aria-label={`${pose.name} : photo de ${CAT[kind]}`}>
      <Polaroid photo={photo} color={kind} alt={`Photo de ${CAT[kind]} : ${pose.name}`} reactions={reactionsFor(photo.id)} />
    </Link>
  )
}

function PoseRow({ pose, index, players, me }: { pose: Pose; index: number; players: Partial<Record<PlayerKey, Player>>; me: Player | null }) {
  const { photos, reactions } = useData()
  const [open, setOpen] = useState(false)
  const bubbleId = `bulle-${pose.id}`
  const reactionsFor = (id: string) => reactions.filter((r) => r.photo === id)
  return (
    <li className="row">
      <Link className="tile" to={`/pose/${pose.id}`} style={{ '--tile': `var(--t${(index % 4) + 1})` } as CSSProperties}>
        <PoseSketch pose={pose} className="sketch-sm" />
        <span className="tile-name">{pose.name}</span>
      </Link>
      {KEYS.map((k) => {
        const player = players[k]
        const photo = player && photos.find((p) => p.pose === pose.id && p.player === player.id)
        return <Cell key={k} pose={pose} photo={photo} kind={k} me={!!me && me.id === player?.id} reactionsFor={reactionsFor} />
      })}
      <button
        type="button"
        className="info"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={bubbleId}
        aria-label={`Description de la pose ${pose.name}`}
      >
        <InfoIcon />
      </button>
      {open && (
        <div className="bub" id={bubbleId}>
          <span>
            <b>{pose.name}</b> · {pose.description}
          </span>
          <button type="button" onClick={() => setOpen(false)} aria-label="Fermer">
            <CloseIcon />
          </button>
        </div>
      )}
    </li>
  )
}

export default function Album() {
  const { poses, photos, byColor, status } = useData()
  const me = currentPlayer()

  return (
    <div className="page has-fab">
      <Deco />
      <header className="album-head">
        <div>
          <h1 className="logo">
            <span className="lu">Lu</span>
            <span className="na">Na</span>
          </h1>
          <div className="subtitle">
            L'album de Lumi &amp; Navet{' '}
            <span className="nowrap">
              · {poses.length} pose{poses.length > 1 ? 's' : ''}
            </span>
          </div>
        </div>
        <div className="head-actions">
          <ThemeButton />
          <Link className="rbtn" to="/reglages" aria-label="Réglages et notifications">
            <BellIcon />
          </Link>
          <Link className="rbtn" to="/trophees" aria-label="Trophées">
            <TrophyIcon />
          </Link>
        </div>
      </header>

      <section className="scores" aria-label="Scores">
        {KEYS.map((k) => {
          const s = byColor[k] ? scoreFor(poses, photos, byColor[k]!.id) : { done: 0, total: poses.length }
          return <ScoreCard key={k} kind={k} done={s.done} total={s.total} />
        })}
      </section>

      {me && <PushBanner other={me.color === 'lumi' ? 'Navet' : 'Lumi'} />}

      <div className="cols" aria-hidden="true">
        <span>Croquis</span>
        <span className="c-lumi">Lumi</span>
        <span className="c-navet">Navet</span>
      </div>

      {status === 'loading' && poses.length === 0 && <p className="empty">Chargement de l'album…</p>}
      {status === 'error' && <p className="empty">Impossible de charger l'album. Vérifie ta connexion.</p>}
      {status === 'ready' && poses.length === 0 && <p className="empty">Aucune pose pour l'instant. Ajoute la première !</p>}

      <ol className="rows">
        {poses.map((pose, i) => (
          <PoseRow key={pose.id} pose={pose} index={i} players={byColor} me={me} />
        ))}
      </ol>

      <Link className="fab" to="/pose/new">
        <PawIcon />
        Nouvelle pose
      </Link>
    </div>
  )
}
