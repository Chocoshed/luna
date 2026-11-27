import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useData } from '../lib/data'
import { currentPlayer } from '../lib/pb'
import { createPose, describeError, updatePose } from '../lib/actions'
import { useUpload } from '../lib/upload'
import { DIFFICULTIES, type Difficulty } from '../lib/types'
import { ImageIcon } from '../components/Icons'
import { BuiltinSketch } from '../components/Sketch'
import { BackLink, Deco, ThemeButton } from '../components/ui'

const MAX_REF = 2 * 1024 * 1024
const REF_TYPES = ['image/svg+xml', 'image/png', 'image/jpeg', 'image/webp']

export default function PoseForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { poses, fileUrl, upsert, status } = useData()
  const { toast } = useUpload()
  const pose = id ? poses.find((p) => p.id === id) : undefined
  const editing = !!id

  const [name, setName] = useState(pose?.name ?? '')
  const [description, setDescription] = useState(pose?.description ?? '')
  const [difficulty, setDifficulty] = useState<Difficulty>(pose?.difficulty ?? 'moyen')
  /** File = nouvelle image ; null = retirée ; undefined = inchangée. */
  const [image, setImage] = useState<File | null | undefined>(undefined)
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const ids = useId()

  // La pose peut arriver après le premier rendu (chargement) : on remplit alors le formulaire.
  const filled = useRef(false)
  useEffect(() => {
    if (pose && !filled.current) {
      filled.current = true
      setName(pose.name)
      setDescription(pose.description)
      setDifficulty(pose.difficulty)
    }
  }, [pose])

  useEffect(() => {
    if (!(image instanceof File)) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(image)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [image])

  const back = editing ? `/pose/${id}` : '/'

  if (editing && !pose) {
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

  const currentImage = image instanceof File ? preview : image === null ? null : pose?.image ? fileUrl(pose) : null

  const onPick = (file?: File) => {
    if (!file) return
    if (!REF_TYPES.includes(file.type)) {
      setError('Choisis un fichier SVG, PNG, JPEG ou WebP.')
      return
    }
    if (file.size > MAX_REF) {
      setError("L'image de référence ne doit pas dépasser 2 Mo.")
      return
    }
    setError(null)
    setImage(file)
  }

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const me = currentPlayer()
    if (!me) return
    if (!name.trim() || !description.trim()) {
      setError('Le nom et la description sont obligatoires.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const input = { name, description, difficulty, image }
      const saved = editing
        ? await updatePose(id!, input)
        : await createPose(input, Math.max(0, ...poses.map((p) => p.order || 0)) + 1, me.id)
      upsert('poses', saved)
      toast(editing ? 'Pose modifiée' : 'Pose ajoutée')
      navigate(`/pose/${saved.id}`, { replace: true })
    } catch (err) {
      const e2 = err as { status?: number; response?: { message?: string; data?: Record<string, { message?: string }> } }
      setError(describeError(e2.status ?? 0, e2.response).replace("L'envoi a échoué", "L'enregistrement a échoué"))
      setSaving(false)
    }
  }

  return (
    <div className="page">
      <Deco />
      <div className="detail">
        <header className="bar-head">
          <BackLink to={back} label="Annuler et revenir" />
          <h1 className="bar-title strong">{editing ? 'Modifier la pose' : 'Nouvelle pose'}</h1>
          <ThemeButton />
        </header>

        <form className="form" onSubmit={onSubmit} noValidate>
          <div className="field">
            <label htmlFor={`${ids}-name`}>Nom de la pose</label>
            <input
              id={`${ids}-name`}
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              required
              placeholder="ex. Le pain"
              autoComplete="off"
            />
          </div>

          <div className="field">
            <label htmlFor={`${ids}-desc`}>Description courte</label>
            <textarea
              id={`${ids}-desc`}
              className="input"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={300}
              required
              placeholder="ex. Pattes repliées sous le corps, comme une miche."
            />
          </div>

          <fieldset className="field">
            <legend>Difficulté</legend>
            <div className="segmented">
              {DIFFICULTIES.map((d) => (
                <label key={d.value}>
                  <input type="radio" name="difficulty" value={d.value} checked={difficulty === d.value} onChange={() => setDifficulty(d.value)} />
                  <span>{d.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="field">
            <span className="label" id={`${ids}-ref`}>
              Image de référence <span className="hint">(facultative)</span>
            </span>
            <div className="ref-preview" aria-labelledby={`${ids}-ref`} role="group">
              <div className="ref-box">
                {currentImage ? (
                  <img src={currentImage} alt="Aperçu de l'image de référence" />
                ) : (
                  <BuiltinSketch sketchKey={editing && image !== null ? pose?.sketch_key : undefined} label="Croquis utilisé par défaut" />
                )}
              </div>
              <div className="ref-actions">
                <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
                  <ImageIcon />
                  {currentImage ? 'Changer' : 'Choisir une image'}
                </button>
                {currentImage && (
                  <button type="button" className="btn-text" onClick={() => setImage(null)}>
                    Retirer
                  </button>
                )}
              </div>
            </div>
            <span className="hint">SVG ou image, 2 Mo max. Sans image, on affiche un croquis.</span>
            <input
              ref={fileRef}
              type="file"
              accept={REF_TYPES.join(',')}
              hidden
              onChange={(e) => {
                onPick(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </div>

          {error && (
            <p className="error-text" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Enregistrement…' : editing ? 'Enregistrer' : 'Créer la pose'}
          </button>
        </form>
      </div>
    </div>
  )
}
