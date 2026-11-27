// Icônes des trophées en pixel art : une grille 16 × 16 par trophée.
// Chaque caractère est un pixel ('.' = transparent), sa couleur vient de PALETTE.
// Les lignes sont alignées à gauche ; le dessin est recentré automatiquement.

export const PALETTE: Record<string, string> = {
  k: '#231F20', // contour (encre)
  w: '#FFFFFF',
  c: '#FFF4E4', // crème
  g: '#B8B0A8', // gris
  G: '#8C837C', // gris foncé
  d: '#4A4446', // pelage de Navet
  y: '#FFD23F', // or
  Y: '#E2A100', // or foncé
  o: '#FF9640', // abricot (Lumi)
  r: '#E5484D', // rouge
  R: '#B32F35', // rouge foncé
  p: '#FF8FAB', // rose
  b: '#5BA8F5', // bleu
  B: '#2F7FE0', // bleu foncé
  l: '#E8B878', // mie
  n: '#B5702F', // croûte
}

export const TROPHY_PIXELS: Record<string, string[]> = {
  // Appareil photo
  'premier-clic': [
    '....kkkkk',
    '...kgggggk',
    'kkkkkkkkkkkkkk',
    'kggggggggggyyk',
    'kgggkkkkkggggk',
    'kggkbbbwbkgggk',
    'kggkbbbbbkgggk',
    'kggkBbbbBkgggk',
    'kgggkkkkkggggk',
    'kggggggggggggk',
    'kkkkkkkkkkkkkk',
  ],
  // Lumi (calico) et Navet (noir) côte à côte
  duo: [
    'k.....kk.....k',
    'kk...kkkk...kk',
    'kwkkkokkdkkkdk',
    'kwwwookkdddddk',
    'kwkwkokkdydydk',
    'kwwpwwkkddpddk',
    '.kkkkk..kkkkk',
  ],
  // Pain fumant
  boulanger: [
    '....g...g',
    '.....g...g',
    '....g...g',
    '',
    '...kkkkkkkk',
    '.kkllllllllkk',
    'kllnllnllnlllk',
    'klnllnllnllllk',
    'kllllllllllllk',
    'knnnnnnnnnnnnk',
    '.kkkkkkkkkkkk',
  ],
  // Chat qui déborde d'un bol
  'chat-liquide': [
    '.k......k',
    '.kk....kk',
    '.kwkkkkwk',
    'kwwwwwwwwk',
    'kwkwwwwkwk',
    'kwwwppwwwk.k',
    'kwwwwwwwwwkwk',
    'kkkkkkkkkkkkkk',
    'kBbbbbbbbbbbBk',
    '.kbwbbbbbbbbk',
    '..kbbbbbbbbk',
    '...kkkkkkkk',
  ],
  // Médaille des poses difficiles
  acrobate: [
    'krrk..kbbk',
    '.krrkkbbk',
    '..krrbbk',
    '...kkkk',
    '..kkkkkk',
    '.kyyyyyyk',
    'kyyYYYYyyk',
    'kyYwyyyYyk',
    'kyYyyyyYyk',
    'kyYyyyyYyk',
    'kyyYYYYyyk',
    '.kyyyyyyk',
    '..kkkkkk',
  ],
  // Éclair
  eclair: [
    '.....kkkk',
    '....kwyyk',
    '...kwyyk',
    '..kyyyk',
    '.kyyyk',
    'kyyyykkkk',
    'kyyyyyyyk',
    'kkkkyyyk',
    '...kyyk',
    '..kyyk',
    '.kyyk',
    '.kyk',
    '.kk',
  ],
  // Coupe en or
  'album-complet': [
    '..kkkkkkkkkk',
    'kkkyywyyyyykkk',
    'k.kyywyyyyyk.k',
    'k.kywyyyyyyk.k',
    '.kkyyyyyyyykk',
    '...kyyyyyyk',
    '....kyyyyk',
    '.....kYYk',
    '.....kYYk',
    '....kkkkkk',
    '...kYYYYYYk',
    '...kkkkkkkk',
  ],
  // Cœur
  'coup-de-coeur': [
    '.kkkk..kkkk',
    'krrrrkkrrrrk',
    'krwwrrrrrrrrk',
    'krwrrrrrrrrrk',
    'krrrrrrrrrRRk',
    '.krrrrrrrRRk',
    '..krrrrrRRk',
    '...krrrRRk',
    '....krRRk',
    '.....kRk',
    '......k',
  ],
  // Visage « waouh »
  jumeaux: [
    '....kkkk',
    '..kkyyyykk',
    '.kyyyyyyyyk',
    '.kywyyyyyyk',
    'kyyykyykyyyk',
    'kyyykyykyyyk',
    'kyyyyyyyyyyk',
    'kyyyykkyyyyk',
    '.kyykrrkyyk',
    '.kyyykkyyyk',
    '..kkyyyykk',
    '....kkkk',
  ],
}

export interface PixelRect {
  x: number
  y: number
  w: number
  color: string
}

/** Convertit une grille en rectangles (pixels voisins de même couleur fusionnés), centrée en 16 × 16. */
export function pixelRects(rows: string[], size = 16): PixelRect[] {
  const width = Math.max(...rows.map((r) => r.length))
  const dx = Math.floor((size - width) / 2)
  const dy = Math.floor((size - rows.length) / 2)
  const rects: PixelRect[] = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      let end = x + 1
      while (end < row.length && row[end] === ch) end++
      if (ch !== '.' && PALETTE[ch]) rects.push({ x: x + dx, y: y + dy, w: end - x, color: PALETTE[ch] })
      x = end
    }
  })
  return rects
}
