import { describe, expect, it } from 'vitest'
import { scoreFor } from '../score'
import { LUMI, NAVET, photo, pose } from './fixtures'

describe('scoreFor', () => {
  const poses = [pose('a'), pose('b'), pose('c')]

  it('compte 1 point par photo, sur le total des poses', () => {
    const photos = [photo('1', 'a', LUMI), photo('2', 'b', LUMI), photo('3', 'a', NAVET)]
    expect(scoreFor(poses, photos, LUMI)).toEqual({ done: 2, total: 3 })
    expect(scoreFor(poses, photos, NAVET)).toEqual({ done: 1, total: 3 })
  })

  it('vaut 0 / 0 sans pose', () => {
    expect(scoreFor([], [], LUMI)).toEqual({ done: 0, total: 0 })
  })

  it("ignore les photos d'une pose supprimée", () => {
    const photos = [photo('1', 'a', LUMI), photo('2', 'zzz', LUMI)]
    expect(scoreFor(poses, photos, LUMI)).toEqual({ done: 1, total: 3 })
  })

  it('ajouter une pose augmente le total des deux joueuses', () => {
    const photos = [photo('1', 'a', LUMI), photo('2', 'a', NAVET)]
    const more = [...poses, pose('d')]
    expect(scoreFor(more, photos, LUMI).total).toBe(4)
    expect(scoreFor(more, photos, NAVET).total).toBe(4)
  })
})
