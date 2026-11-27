// Préparation des photos avant l'envoi : orientation respectée, 1600 px max,
// ré-encodage WebP (JPEG en secours). Le passage par un canvas supprime
// toutes les métadonnées EXIF, dont la localisation GPS : c'est voulu.

export const MAX_SIDE = 1600
export const QUALITIES = [0.8, 0.7, 0.6]
/** Au-delà, on retente avec une qualité plus basse (objectif ≈ 300 Ko). */
export const TARGET_BYTES = 450 * 1024

export interface Size {
  width: number
  height: number
}

/** Dimensions qui tiennent dans max × max, sans jamais agrandir. */
export function fitWithin(width: number, height: number, max = MAX_SIDE): Size {
  if (width <= 0 || height <= 0) throw new Error('Image vide')
  const scale = Math.min(1, max / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

export interface DecodedImage {
  width: number
  height: number
  source: CanvasImageSource
  close?: () => void
}

export interface Surface {
  draw(source: CanvasImageSource, width: number, height: number): void
  toBlob(type: string, quality: number): Promise<Blob | null>
}

export interface ImageDeps {
  decode(file: Blob): Promise<DecodedImage>
  createSurface(width: number, height: number): Surface
}

export const browserDeps: ImageDeps = {
  async decode(file) {
    const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
    return { width: bitmap.width, height: bitmap.height, source: bitmap, close: () => bitmap.close() }
  },
  createSurface(width, height) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas indisponible')
    return {
      draw(source, w, h) {
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(source, 0, 0, w, h)
      },
      toBlob(type, quality) {
        return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
      },
    }
  },
}

export interface CompressedImage {
  blob: Blob
  width: number
  height: number
  type: 'image/webp' | 'image/jpeg'
}

async function encode(surface: Surface, type: 'image/webp' | 'image/jpeg'): Promise<Blob | null> {
  let best: Blob | null = null
  for (const q of QUALITIES) {
    const blob = await surface.toBlob(type, q)
    // Un navigateur qui ne sait pas encoder ce type renvoie du PNG (ou rien).
    if (!blob || blob.type !== type) return null
    best = blob
    if (blob.size <= TARGET_BYTES) break
  }
  return best
}

export async function compressImage(file: Blob, deps: ImageDeps = browserDeps): Promise<CompressedImage> {
  let decoded: DecodedImage
  try {
    decoded = await deps.decode(file)
  } catch {
    throw new Error("Impossible de lire cette image. Essaie avec une autre photo.")
  }
  try {
    const { width, height } = fitWithin(decoded.width, decoded.height)
    const surface = deps.createSurface(width, height)
    surface.draw(decoded.source, width, height)
    for (const type of ['image/webp', 'image/jpeg'] as const) {
      const blob = await encode(surface, type)
      if (blob) return { blob, width, height, type }
    }
    throw new Error("Impossible de préparer la photo sur ce téléphone.")
  } finally {
    decoded.close?.()
  }
}
