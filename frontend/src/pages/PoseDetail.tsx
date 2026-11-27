import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useData } from '../lib/data'
import { currentPlayer } from '../lib/pb'
import { deletePhoto, deletePose, toggleReaction } from '../lib/actions'
import { sharePose } from '../lib/share'
import { useUpload } from '../lib/upload'
import { DIFFICULTIES, REACTION_TYPES, type Photo, type PlayerKey, type ReactionType } from '../lib/types'
import { AddReactionIcon, CloseIcon, ReactionIcon, ShareIcon } from '../components/Icons'
import { PoseSketch } from '../components/Sketch'
import { Polaroid, TodoCell, UploadingCell } from '../components/Polaroid'
import { BackLink, Deco, ThemeButton } from '../components/ui'

const KEYS: PlayerKey[] = ['lumi', 'navet']
const CAT: Record<PlayerKey, string> = { lumi: 'Lumi', navet: 'Navet' }
const REACTION_LABEL: Record<ReactionType, string> = { coeur: 'Cœur', etoile: 'Étoile', rire: 'Rire', waouh: 'Waouh', pouce_bas: 'Pouce en bas' }

/**
 * Date d'ajout d'une photo. Remplacer une photo compte comme un nouvel ajout
 * (ses réactions sont effacées), et c'est la seule mise à jour possible : on lit donc `updated`.
 */
function PhotoDate({ photo }: { photo: Photo }) {
  // PocketBase renvoie « 2026-11-27 10:00:00.000Z » : on remet le « T » pour Date.
  const d = new Date((photo.updated || photo.created).replace(' ', 'T'))
  if (Number.isNaN(d.getTime())) return null
  return (
    <time className="photo-date" dateTime={d.toISOString()}>
      Ajoutée le {d.toLocaleDateString('fr-FR')}
    </time>
  )
}

function Reactions({ photo }: { photo: Photo }) {
  const { reactions, upsert, remove } = useData()
  const { toast } = useUpload()
  const me = currentPlayer()
  const [picker, setPicker] = useState(false)
  const [busy, setBusy] = useState(false)
  const pickerRef = useRef<HTMLDivElement>(null)
  const mine = reactions.filter((r) => r.photo === photo.id)
  // On ne réagit qu'aux photos de l'autre : sur la sienne, on voit seulement ce qu'on a reçu.
  const own = !!me && photo.player === me.id

  useEffect(() => {
    if (!picker) return
    const close = (e: PointerEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !pickerRef.current?.contains(e.target as Node)) setPicker(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [picker])

  const toggle = async (type: ReactionType) => {
    if (!me || own || busy) return
    const existing = mine.find((r) => r.type === type && r.player === me.id)
    setBusy(true)
    try {
      const created = await toggleReaction(photo.id, me.id, type, existing)
      if (created) upsert('reactions', created)
      else if (existing) remove('reactions', existing.id)
    } catch {
      toast('Impossible de réagir pour le moment. Vérifie ta connexion.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="chips" ref={pickerRef}>
      {REACTION_TYPES.map(({ type }) => {
        const list = mine.filter((r) => r.type === type)
        if (!list.length) return null
        const pressed = !!me && list.some((r) => r.player === me.id)
        const label = `${REACTION_LABEL[type]}, ${list.length} réaction${list.length > 1 ? 's' : ''}`
        if (own) {
          return (
            <span key={type} className="chip chip-static" aria-label={label}>
              <ReactionIcon type={type} size={18} />
              {list.length}
            </span>
          )
        }
        return (
          <button
            key={type}
            type="button"
            className="chip"
            aria-pressed={pressed}
            onClick={() => toggle(type)}
            aria-label={label}
          >
            <ReactionIcon type={type} size={18} />
            {list.length}
          </button>
        )
      })}
      {!own && (
        <button
          type="button"
          className="chip chip-add"
          aria-label="Ajouter une réaction"
          aria-expanded={picker}
          onClick={() => setPicker((p) => !p)}
        >
          <AddReactionIcon />
        </button>
      )}
      {!own && picker && (
        <div className="picker" role="group" aria-label="Choisir une réaction">
          {REACTION_TYPES.map(({ type }) => {
            const pressed = !!me && mine.some((r) => r.type === type && r.player === me.id)
            return (
              <button
                key={type}
                type="button"
                aria-pressed={pressed}
                aria-label={REACTION_LABEL[type]}
                onClick={() => {
                  toggle(type)
                  setPicker(false)
                }}
              >
                <ReactionIcon type={type} size={24} />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default function PoseDetail() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const { poses, photos, byColor, status, fileUrl, remove } = useData()
  const { pickPhoto, uploads, toast } = useUpload()
  const me = currentPlayer()
  const confirmRef = useRef<HTMLDialogElement>(null)
  const lightboxRef = useRef<HTMLDialogElement>(null)
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null)
  const [sharing, setSharing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  /** Ce que la boîte de confirmation propose de supprimer. */
  const [confirm, setConfirm] = useState<'pose' | 'photo'>('pose')
  const askConfirm = (what: 'pose' | 'photo') => {
    setConfirm(what)
    confirmRef.current?.showModal()
  }

  const index = poses.findIndex((p) => p.id === id)
  const pose = poses[index]

  useEffect(() => {
    if (zoom) lightboxRef.current?.showModal()
  }, [zoom])

  if (!pose) {
    return (
      <div className="page">
        <Deco />
        <div className="detail">
          <header className="bar-head">
            <BackLink />
            <ThemeButton />
          </header>
          <p className="empty">{status === 'loading' ? 'Chargement…' : "Cette pose n'existe pas (ou plus)."}</p>
        </div>
      </div>
    )
  }

  const photoOf = (k: PlayerKey) => {
    const player = byColor[k]
    return player ? photos.find((p) => p.pose === pose.id && p.player === player.id) : undefined
  }
  const myKey = me?.color
  const myPhoto = myKey ? photoOf(myKey) : undefined
  const uploading = uploads[pose.id]

  const onShare = async () => {
    setSharing(true)
    try {
      const l = photoOf('lumi')
      const n = photoOf('navet')
      const result = await sharePose({
        poseName: pose.name,
        tileIndex: index,
        sketchKey: pose.sketch_key,
        sketchUrl: pose.image ? fileUrl(pose) : undefined,
        lumiUrl: l ? fileUrl(l, '0x1200') : undefined,
        navetUrl: n ? fileUrl(n, '0x1200') : undefined,
      })
      if (result === 'downloaded') toast('Image téléchargée')
    } catch {
      toast("Impossible de créer l'image à partager.", 'error')
    } finally {
      setSharing(false)
    }
  }

  const onDelete = async () => {
    setDeleting(true)
    if (confirm === 'photo') {
      try {
        if (myPhoto) {
          await deletePhoto(myPhoto.id)
          remove('photos', myPhoto.id)
        }
        confirmRef.current?.close()
        toast('Photo supprimée')
      } catch {
        toast('La suppression a échoué. Vérifie ta connexion.', 'error')
      } finally {
        setDeleting(false)
      }
      return
    }
    try {
      await deletePose(pose.id)
      remove('poses', pose.id)
      confirmRef.current?.close()
      toast('Pose supprimée')
      navigate('/', { replace: true })
    } catch {
      toast('La suppression a échoué. Vérifie ta connexion.', 'error')
      setDeleting(false)
    }
  }

  const difficulty = DIFFICULTIES.find((d) => d.value === pose.difficulty)?.label

  return (
    <div className="page">
      <Deco />
      <div className="detail">
        <header className="bar-head">
          <BackLink />
          <span className="bar-title">
            Pose {index + 1} / {poses.length}
          </span>
          <ThemeButton />
        </header>

        <section className="pose-card" style={{ '--tile': `var(--t${(index % 4) + 1})` } as CSSProperties}>
          <PoseSketch pose={pose} className="sketch-lg" />
          <h1>{pose.name}</h1>
          <p>{pose.description}</p>
          {difficulty && <span className="pose-diff">{difficulty}</span>}
        </section>

        <section className="duo" aria-label="Photos">
          {KEYS.map((k) => {
            const photo = photoOf(k)
            const mine = myKey === k
            const alt = `Photo de ${CAT[k]} : ${pose.name}`
            return (
              <div className="duo-col" key={k}>
                <span className={`duo-name c-${k}`}>{CAT[k]}</span>
                {mine && uploading ? (
                  <UploadingCell state={uploading} size="lg" />
                ) : photo ? (
                  <Polaroid photo={photo} color={k} alt={alt} size="lg" onOpen={() => setZoom({ src: fileUrl(photo, '0x1200'), alt })} />
                ) : (
                  <TodoCell poseId={pose.id} mine={mine} label={`${CAT[k]}, ${pose.name}`} size="lg" />
                )}
                {photo && !(mine && uploading) && <PhotoDate photo={photo} />}
                {photo && <Reactions photo={photo} />}
              </div>
            )
          })}
        </section>

        <div className="actions">
          <div className="actions-row">
            <button type="button" className="btn btn-primary" onClick={() => pickPhoto(pose.id)} disabled={!!uploading || !me}>
              {myPhoto ? 'Remplacer ma photo' : 'Ajouter ma photo'}
            </button>
            <button type="button" className="btn" onClick={onShare} disabled={sharing}>
              <ShareIcon />
              {sharing ? 'Image…' : 'Partager'}
            </button>
          </div>
          <div className="actions-sub">
            <Link className="btn-text" to={`/pose/${pose.id}/edit`}>
              Modifier la pose
            </Link>
            {myPhoto && !uploading && (
              <button type="button" className="btn-text btn-danger" onClick={() => askConfirm('photo')}>
                Supprimer ma photo
              </button>
            )}
            <button type="button" className="btn-text btn-danger" onClick={() => askConfirm('pose')}>
              Supprimer la pose
            </button>
          </div>
        </div>
      </div>

      <dialog ref={confirmRef} aria-labelledby="confirm-title">
        <h2 className="dialog-title" id="confirm-title">
          {confirm === 'photo' ? 'Supprimer ta photo ?' : <>Supprimer « {pose.name} » ?</>}
        </h2>
        <p className="dialog-text">
          {confirm === 'photo'
            ? 'Ta photo pour cette pose et ses réactions seront supprimées définitivement. La case repassera « À faire ».'
            : 'La pose, ses photos et leurs réactions seront supprimées définitivement, pour vous deux.'}
        </p>
        <div className="dialog-actions">
          <button type="button" className="btn" onClick={() => confirmRef.current?.close()}>
            Annuler
          </button>
          <button type="button" className="btn btn-danger-fill" onClick={onDelete} disabled={deleting}>
            {deleting ? 'Suppression…' : 'Supprimer'}
          </button>
        </div>
      </dialog>

      <dialog ref={lightboxRef} className="lightbox" aria-label={zoom?.alt} onClose={() => setZoom(null)} onClick={() => lightboxRef.current?.close()}>
        {zoom && <img src={zoom.src} alt={zoom.alt} />}
        <button type="button" className="rbtn" aria-label="Fermer" onClick={() => lightboxRef.current?.close()}>
          <CloseIcon size={20} />
        </button>
      </dialog>
    </div>
  )
}
