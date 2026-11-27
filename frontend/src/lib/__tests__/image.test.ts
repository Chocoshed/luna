import { describe, expect, it } from 'vitest'
import { compressImage, fitWithin, MAX_SIDE, type ImageDeps } from '../image'

describe('fitWithin', () => {
  it('ramène le plus grand côté à 1600 px en gardant les proportions', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 1600, height: 1200 })
    expect(fitWithin(3000, 4000)).toEqual({ width: 1200, height: 1600 })
    expect(fitWithin(4032, 1816)).toEqual({ width: 1600, height: 721 })
  })

  it("n'agrandit jamais une petite image", () => {
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 })
    expect(fitWithin(1600, 1600)).toEqual({ width: 1600, height: 1600 })
  })

  it('refuse une image vide', () => {
    expect(() => fitWithin(0, 10)).toThrow()
  })
})

/** Faux navigateur : on observe les dimensions et les encodages demandés. */
function fakeDeps(width: number, height: number, encodable: string[], sizes: number[] = [100_000]) {
  const calls = {
    surface: null as null | { width: number; height: number },
    drawn: null as null | { w: number; h: number },
    encodes: [] as [string, number][],
    closed: false,
  }
  let i = 0
  const deps: ImageDeps = {
    async decode() {
      return { width, height, source: {} as CanvasImageSource, close: () => (calls.closed = true) }
    },
    createSurface(w, h) {
      calls.surface = { width: w, height: h }
      return {
        draw(_source, dw, dh) {
          calls.drawn = { w: dw, h: dh }
        },
        async toBlob(type, quality) {
          calls.encodes.push([type, quality])
          // un navigateur qui ne sait pas encoder ce type renvoie du PNG
          const out = encodable.includes(type) ? type : 'image/png'
          return new Blob([new Uint8Array(sizes[Math.min(i++, sizes.length - 1)])], { type: out })
        },
      }
    },
  }
  return { deps, calls }
}

describe('compressImage', () => {
  const file = new Blob(['x'], { type: 'image/jpeg' })

  it('redimensionne puis encode en WebP qualité 0,8', async () => {
    const { deps, calls } = fakeDeps(4000, 3000, ['image/webp', 'image/jpeg'])
    const out = await compressImage(file, deps)
    expect(calls.surface).toEqual({ width: 1600, height: 1200 })
    expect(calls.drawn).toEqual({ w: 1600, h: 1200 })
    expect(out.type).toBe('image/webp')
    expect(out.blob.type).toBe('image/webp')
    expect(calls.encodes[0]).toEqual(['image/webp', 0.8])
    expect(Math.max(out.width, out.height)).toBeLessThanOrEqual(MAX_SIDE)
    expect(calls.closed).toBe(true)
  })

  it('garde les dimensions d’une photo déjà petite', async () => {
    const { deps, calls } = fakeDeps(1200, 900, ['image/webp'])
    const out = await compressImage(file, deps)
    expect(calls.surface).toEqual({ width: 1200, height: 900 })
    expect(out).toMatchObject({ width: 1200, height: 900, type: 'image/webp' })
  })

  it('bascule sur JPEG si le WebP est indisponible', async () => {
    const { deps } = fakeDeps(2000, 1000, ['image/jpeg'])
    const out = await compressImage(file, deps)
    expect(out.type).toBe('image/jpeg')
    expect(out.blob.type).toBe('image/jpeg')
    expect(out).toMatchObject({ width: 1600, height: 800 })
  })

  it('baisse la qualité si le fichier reste trop lourd', async () => {
    const { deps, calls } = fakeDeps(1000, 1000, ['image/webp'], [900_000, 600_000, 300_000])
    const out = await compressImage(file, deps)
    expect(calls.encodes.map((e) => e[1])).toEqual([0.8, 0.7, 0.6])
    expect(out.blob.size).toBe(300_000)
  })

  it('donne une erreur claire si la photo est illisible', async () => {
    const deps: ImageDeps = {
      decode: () => Promise.reject(new Error('x')),
      createSurface: () => {
        throw new Error('non')
      },
    }
    await expect(compressImage(file, deps)).rejects.toThrow(/Impossible de lire/)
  })
})
