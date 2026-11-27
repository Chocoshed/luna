import { describe, expect, it } from 'vitest'
import { computeTrophies, TROPHIES } from '../trophies'
import type { Photo, Pose, Reaction } from '../types'
import { LUMI, NAVET, photo, pose, reaction } from './fixtures'

const poses = [
  pose('pain', { sketch_key: 'pain', name: 'Le pain' }),
  pose('liq', { sketch_key: 'liquide', name: 'Le chat liquide', difficulty: 'difficile' }),
  pose('saut', { sketch_key: 'saut', difficulty: 'difficile' }),
  pose('boule', { sketch_key: 'boule' }),
  pose('dos', { sketch_key: 'dos' }),
  pose('sac', { sketch_key: 'sac' }),
]

const run = (photos: Photo[] = [], reactions: Reaction[] = [], ps: Pose[] = poses) =>
  computeTrophies({ poses: ps, photos, reactions }, LUMI, NAVET)

const at = (hours: number) => new Date(Date.UTC(2026, 0, 1, hours)).toISOString().replace('T', ' ')

describe('trophées', () => {
  it('définit les 9 trophées', () => {
    expect(TROPHIES.map((t) => t.id)).toEqual([
      'premier-clic',
      'duo',
      'boulanger',
      'chat-liquide',
      'acrobate',
      'eclair',
      'album-complet',
      'coup-de-coeur',
      'jumeaux',
    ])
  })

  it('rien de débloqué sans photo', () => {
    expect(Object.values(run()).some(Boolean)).toBe(false)
  })

  it('Premier clic : première photo', () => {
    expect(run([photo('1', 'boule', LUMI)])['premier-clic']).toBe(true)
    expect(run([photo('1', 'boule', NAVET)])['premier-clic']).toBe(false)
  })

  it('Duo : une ligne avec les deux photos, commun aux deux joueuses', () => {
    const photos = [photo('1', 'boule', LUMI), photo('2', 'boule', NAVET)]
    expect(run(photos).duo).toBe(true)
    expect(computeTrophies({ poses, photos, reactions: [] }, NAVET, LUMI).duo).toBe(true)
    expect(run([photo('1', 'boule', LUMI), photo('2', 'dos', NAVET)]).duo).toBe(false)
  })

  it('Boulanger : photo de « Le pain » (par clé ou par nom)', () => {
    expect(run([photo('1', 'pain', LUMI)]).boulanger).toBe(true)
    expect(run([photo('1', 'p2', LUMI)], [], [pose('p2', { name: 'le PAIN ' })]).boulanger).toBe(true)
    expect(run([photo('1', 'boule', LUMI)]).boulanger).toBe(false)
  })

  it('Chat liquide : photo de « Le chat liquide »', () => {
    expect(run([photo('1', 'liq', LUMI)])['chat-liquide']).toBe(true)
    expect(run([photo('1', 'pain', LUMI)])['chat-liquide']).toBe(false)
  })

  it('Acrobate : toutes les poses difficiles', () => {
    expect(run([photo('1', 'liq', LUMI)]).acrobate).toBe(false)
    expect(run([photo('1', 'liq', LUMI), photo('2', 'saut', LUMI)]).acrobate).toBe(true)
    // sans pose difficile, le trophée n'est pas offert
    expect(run([photo('1', 'boule', LUMI)], [], [pose('boule')]).acrobate).toBe(false)
  })

  it("Rapide comme l'éclair : 5 photos en moins de 24 h", () => {
    const keys = ['pain', 'liq', 'saut', 'boule', 'dos']
    const fast = keys.map((p, i) => photo(`${i}`, p, LUMI, at(i * 5))) // de 0 h à 20 h
    expect(run(fast).eclair).toBe(true)
    const slow = keys.map((p, i) => photo(`${i}`, p, LUMI, at(i * 6))) // de 0 h à 24 h pile
    expect(run(slow).eclair).toBe(false)
    expect(run(fast.slice(0, 4)).eclair).toBe(false)
  })

  it('Album complet : une photo pour chaque pose', () => {
    const all = poses.map((p, i) => photo(`${i}`, p.id, LUMI))
    expect(run(all)['album-complet']).toBe(true)
    expect(run(all.slice(1))['album-complet']).toBe(false)
    expect(run([], [], [])['album-complet']).toBe(false)
  })

  it('Coup de cœur : au moins 3 réactions sur une photo', () => {
    const photos = [photo('p1', 'boule', LUMI)]
    const two = [reaction('p1', NAVET, 'coeur'), reaction('p1', NAVET, 'etoile')]
    expect(run(photos, two)['coup-de-coeur']).toBe(false)
    expect(run(photos, [...two, reaction('p1', NAVET, 'rire')])['coup-de-coeur']).toBe(true)
  })

  it("Jumeaux : un « waouh » de l'autre joueuse", () => {
    const photos = [photo('p1', 'boule', LUMI)]
    expect(run(photos, [reaction('p1', LUMI, 'waouh')]).jumeaux).toBe(false)
    expect(run(photos, [reaction('p1', NAVET, 'coeur')]).jumeaux).toBe(false)
    expect(run(photos, [reaction('p1', NAVET, 'waouh')]).jumeaux).toBe(true)
  })

  it('supprimer une pose retire les trophées qui en dépendaient', () => {
    const photos = [photo('1', 'pain', LUMI)]
    expect(run(photos, [], poses.filter((p) => p.id !== 'pain')).boulanger).toBe(false)
  })
})
