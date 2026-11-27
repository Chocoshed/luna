import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { uploadPhoto, type UploadPhase } from './actions'
import { currentPlayer } from './pb'
import { useData } from './data'

export interface UploadState {
  phase: UploadPhase
  ratio: number
}

interface Toast {
  id: number
  text: string
  kind: 'error' | 'info'
}

interface UploadContextValue {
  uploads: Record<string, UploadState>
  /** Ouvre le choix appareil photo / galerie puis envoie la photo pour cette pose. */
  pickPhoto: (poseId: string) => void
  toast: (text: string, kind?: Toast['kind']) => void
}

const UploadContext = createContext<UploadContextValue | null>(null)

export function UploadProvider({ children }: { children: ReactNode }) {
  const { photos, upsert } = useData()
  const [uploads, setUploads] = useState<Record<string, UploadState>>({})
  const [toasts, setToasts] = useState<Toast[]>([])
  const inputRef = useRef<HTMLInputElement>(null)
  const targetPose = useRef<string | null>(null)
  const photosRef = useRef(photos)
  photosRef.current = photos

  const toast = useCallback((text: string, kind: Toast['kind'] = 'info') => {
    const id = Date.now() + Math.random()
    setToasts((t) => [...t, { id, text, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === 'error' ? 7000 : 3500)
  }, [])

  const pickPhoto = useCallback((poseId: string) => {
    targetPose.current = poseId
    const input = inputRef.current
    if (!input) return
    input.value = ''
    input.click()
  }, [])

  const onFile = async (file: File | undefined) => {
    const poseId = targetPose.current
    const me = currentPlayer()
    if (!file || !poseId || !me) return
    if (!navigator.onLine) {
      toast("Pas de réseau : l'envoi d'une photo nécessite une connexion.", 'error')
      return
    }
    const existing = photosRef.current.find((p) => p.pose === poseId && p.player === me.id)
    const set = (s: UploadState | null) =>
      setUploads((u) => {
        const next = { ...u }
        if (s) next[poseId] = s
        else delete next[poseId]
        return next
      })
    set({ phase: 'preparation', ratio: 0 })
    try {
      const photo = await uploadPhoto({
        pose: poseId,
        player: me.id,
        existing,
        file,
        onProgress: (phase, ratio) => set({ phase, ratio }),
      })
      upsert('photos', photo)
      toast(existing ? 'Photo remplacée' : 'Photo ajoutée')
    } catch (err) {
      toast(err instanceof Error ? err.message : "L'envoi a échoué. Réessaie.", 'error')
    } finally {
      set(null)
    }
  }

  return (
    <UploadContext.Provider value={{ uploads, pickPhoto, toast }}>
      {children}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.kind}`} role={t.kind === 'error' ? 'alert' : 'status'}>
            {t.text}
          </div>
        ))}
      </div>
    </UploadContext.Provider>
  )
}

export function useUpload() {
  const ctx = useContext(UploadContext)
  if (!ctx) throw new Error('useUpload hors de UploadProvider')
  return ctx
}

export function uploadLabel(s: UploadState): string {
  return s.phase === 'preparation' ? 'Préparation…' : `Envoi… ${Math.round(s.ratio * 100)} %`
}
