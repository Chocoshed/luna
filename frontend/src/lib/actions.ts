import type { RecordModel } from 'pocketbase'
import { pb } from './pb'
import { compressImage } from './image'
import type { Difficulty, Photo, Pose, Reaction, ReactionType } from './types'

export type UploadPhase = 'preparation' | 'envoi'
export type Progress = (phase: UploadPhase, ratio: number) => void

/** Envoi multipart avec suivi de progression (le SDK ne la fournit pas). */
function sendForm(method: 'POST' | 'PATCH', path: string, form: FormData, onProgress?: (ratio: number) => void) {
  return new Promise<RecordModel>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open(method, pb.buildURL(path))
    xhr.setRequestHeader('Authorization', pb.authStore.token)
    xhr.responseType = 'json'
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(e.loaded / e.total)
    }
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response as RecordModel)
      else reject(new Error(describeError(xhr.status, xhr.response)))
    }
    xhr.onerror = () => reject(new Error(describeError(0)))
    xhr.send(form)
  })
}

export function describeError(status: number, body?: { message?: string; data?: Record<string, { message?: string }> }): string {
  if (status === 0 || !navigator.onLine) return "Pas de réseau : l'envoi nécessite une connexion. Réessaie plus tard."
  if (status === 401 || status === 403) return 'Session expirée : rouvre ton lien privé.'
  if (status === 413) return 'Fichier trop lourd.'
  const field = body?.data && Object.values(body.data)[0]?.message
  return `L'envoi a échoué (${field || body?.message || `erreur ${status}`}).`
}

/** Ajoute ou remplace la photo de la joueuse pour une pose. */
export async function uploadPhoto(opts: {
  pose: string
  player: string
  existing?: Photo
  file: File
  onProgress?: Progress
}): Promise<Photo> {
  opts.onProgress?.('preparation', 0)
  const img = await compressImage(opts.file)
  const ext = img.type === 'image/webp' ? 'webp' : 'jpg'
  const form = new FormData()
  form.append('image', img.blob, `photo.${ext}`)
  const progress = (r: number) => opts.onProgress?.('envoi', r)
  progress(0)
  let record: RecordModel
  if (opts.existing) {
    // Remplacer = nouvelle photo : le hook serveur supprime ses réactions.
    record = await sendForm('PATCH', `/api/collections/photos/records/${opts.existing.id}`, form, progress)
  } else {
    form.append('pose', opts.pose)
    form.append('player', opts.player)
    record = await sendForm('POST', '/api/collections/photos/records', form, progress)
  }
  return record as unknown as Photo
}

export async function toggleReaction(photo: string, player: string, type: ReactionType, mine?: Reaction) {
  if (mine) {
    await pb.collection('reactions').delete(mine.id)
    return null
  }
  return pb.collection('reactions').create<Reaction>({ photo, player, type })
}

export interface PoseInput {
  name: string
  description: string
  difficulty: Difficulty
  /** File = nouvelle image ; null = retirer ; undefined = ne pas toucher. */
  image?: File | null
}

export async function createPose(input: PoseInput, order: number, createdBy: string): Promise<Pose> {
  const form = new FormData()
  form.append('name', input.name.trim())
  form.append('description', input.description.trim())
  form.append('difficulty', input.difficulty)
  form.append('order', String(order))
  form.append('created_by', createdBy)
  if (input.image) form.append('image', input.image)
  return pb.collection('poses').create<Pose>(form)
}

export async function updatePose(id: string, input: PoseInput): Promise<Pose> {
  const form = new FormData()
  form.append('name', input.name.trim())
  form.append('description', input.description.trim())
  form.append('difficulty', input.difficulty)
  if (input.image) form.append('image', input.image)
  else if (input.image === null) form.append('image', '')
  return pb.collection('poses').update<Pose>(id, form)
}

export async function deletePose(id: string) {
  await pb.collection('poses').delete(id)
}

/** Supprime sa propre photo (ses réactions partent en cascade côté serveur). */
export async function deletePhoto(id: string) {
  await pb.collection('photos').delete(id)
}
