// Partage d'une ligne : une image PNG composée dans un <canvas>
// (croquis + les deux photos + nom de la pose + « LuNa »).

import { sketchSvg } from '../components/Sketch'

const W = 1080
const H = 1350
const INK = '#231F20'
const COLORS = {
  bg: '#FFF4E4',
  lumi: '#FF9640',
  navet: '#5446C9',
  tiles: ['#BFEBD5', '#FFE37E', '#FFC9DA', '#DCD5FF'],
  ls: '#FFD7B0',
  ns: '#D3CEF7',
  muted: '#6B5E55',
  deco: '#FFB86B',
}

export interface ShareInput {
  poseName: string
  tileIndex: number
  sketchKey?: string
  /** URL d'une image de référence envoyée (même origine). */
  sketchUrl?: string
  lumiUrl?: string
  navetUrl?: string
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Image introuvable'))
    img.src = src
  })
}

async function sketchImage(input: ShareInput): Promise<HTMLImageElement | null> {
  try {
    if (input.sketchUrl) return await loadImage(input.sketchUrl)
    const svg = sketchSvg(input.sketchKey)
      .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="520" height="368" ')
      .replaceAll('currentColor', INK)
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    try {
      return await loadImage(url)
    } finally {
      URL.revokeObjectURL(url)
    }
  } catch {
    return null
  }
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

/** Carte avec contour encré et ombre décalée nette, comme dans l'appli. */
function card(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, shadow = 12) {
  roundRect(ctx, x + shadow, y + shadow, w, h, r)
  ctx.fillStyle = INK
  ctx.fill()
  roundRect(ctx, x, y, w, h, r)
  ctx.fillStyle = fill
  ctx.fill()
  ctx.lineWidth = 6
  ctx.strokeStyle = INK
  ctx.stroke()
}

function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const sw = w / scale
  const sh = h / scale
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, x, y, w, h)
}

function drawContain(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number) {
  const iw = img.naturalWidth || w
  const ih = img.naturalHeight || h
  const scale = Math.min(w / iw, h / ih)
  ctx.drawImage(img, x + (w - iw * scale) / 2, y + (h - ih * scale) / 2, iw * scale, ih * scale)
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath()
  ctx.moveTo(x, y - s)
  ctx.lineTo(x + s * 0.3, y - s * 0.3)
  ctx.lineTo(x + s, y)
  ctx.lineTo(x + s * 0.3, y + s * 0.3)
  ctx.lineTo(x, y + s)
  ctx.lineTo(x - s * 0.3, y + s * 0.3)
  ctx.lineTo(x - s, y)
  ctx.lineTo(x - s * 0.3, y - s * 0.3)
  ctx.closePath()
  ctx.fill()
}

async function polaroid(ctx: CanvasRenderingContext2D, cx: number, top: number, angle: number, name: string, color: string, bg: string, url?: string) {
  const w = 440
  const h = 540
  ctx.save()
  ctx.translate(cx, top + h / 2)
  ctx.rotate((angle * Math.PI) / 180)
  const x = -w / 2
  const y = -h / 2
  if (url) {
    card(ctx, x, y, w, h, 18, '#FFFFFF', 10)
    roundRect(ctx, x + 20, y + 20, w - 40, h - 110, 10)
    ctx.fillStyle = bg
    ctx.fill()
    try {
      const img = await loadImage(url)
      ctx.save()
      roundRect(ctx, x + 20, y + 20, w - 40, h - 110, 10)
      ctx.clip()
      drawCover(ctx, img, x + 20, y + 20, w - 40, h - 110)
      ctx.restore()
    } catch {
      // photo indisponible : on garde le fond coloré
    }
    ctx.fillStyle = color
    ctx.font = '600 44px Fredoka, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(name, 0, y + h - 45)
  } else {
    roundRect(ctx, x, y, w, h, 28)
    ctx.setLineDash([22, 16])
    ctx.lineWidth = 6
    ctx.strokeStyle = COLORS.muted
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = COLORS.muted
    ctx.font = '800 40px Nunito, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('À faire', 0, 0)
    ctx.fillStyle = color
    ctx.font = '600 44px Fredoka, sans-serif'
    ctx.fillText(name, 0, y + h - 45)
  }
  ctx.restore()
}

export async function renderShareImage(input: ShareInput): Promise<Blob> {
  await Promise.all(
    ['700 120px Fredoka', '600 44px Fredoka', '800 40px Nunito'].map((f) => document.fonts.load(f).catch(() => null)),
  )
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas indisponible')

  ctx.fillStyle = COLORS.bg
  ctx.fillRect(0, 0, W, H)
  ctx.fillStyle = COLORS.deco
  ctx.globalAlpha = 0.6
  star(ctx, 960, 110, 26)
  star(ctx, 80, 640, 20)
  star(ctx, 1010, 760, 18)
  star(ctx, 90, 1250, 24)
  ctx.globalAlpha = 1

  // Logo
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  ctx.font = '700 120px Fredoka, sans-serif'
  const lu = ctx.measureText('Lu').width
  const na = ctx.measureText('Na').width
  const lx = (W - lu - na) / 2
  ctx.fillStyle = COLORS.lumi
  ctx.fillText('Lu', lx, 150)
  ctx.fillStyle = COLORS.navet
  ctx.fillText('Na', lx + lu, 150)

  // Carte du croquis + nom de la pose
  ctx.save()
  ctx.translate(W / 2, 390)
  ctx.rotate((-1 * Math.PI) / 180)
  card(ctx, -430, -190, 860, 380, 48, COLORS.tiles[input.tileIndex % 4])
  const sketch = await sketchImage(input)
  if (sketch) drawContain(ctx, sketch, -200, -170, 400, 250)
  ctx.fillStyle = INK
  ctx.textAlign = 'center'
  let size = 64
  do {
    ctx.font = `700 ${size}px Fredoka, sans-serif`
    size -= 4
  } while (ctx.measureText(input.poseName).width > 800 && size > 30)
  ctx.fillText(input.poseName, 0, 150)
  ctx.restore()

  await polaroid(ctx, 290, 680, -2.5, 'Lumi', '#C2570F', COLORS.ls, input.lumiUrl)
  await polaroid(ctx, 790, 680, 2, 'Navet', COLORS.navet, COLORS.ns, input.navetUrl)

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Impossible de créer l'image"))), 'image/png'),
  )
}

function slug(s: string) {
  return (
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'pose'
  )
}

/** Partage natif avec fichier si possible, sinon téléchargement. */
export async function sharePose(input: ShareInput): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const blob = await renderShareImage(input)
  const file = new File([blob], `luna-${slug(input.poseName)}.png`, { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `LuNa · ${input.poseName}` })
      return 'shared'
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled'
      // sinon : on bascule sur le téléchargement
    }
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'downloaded'
}
