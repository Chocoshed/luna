import { test, mock, beforeEach, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import { Grouper } from '../src/grouper.js'

beforeEach(() => mock.timers.enable({ apis: ['setTimeout', 'Date'] }))
afterEach(() => mock.timers.reset())

function setup() {
  const flushed = []
  const g = new Grouper({ delayMs: 30_000, maxWaitMs: 120_000, onFlush: (key, items) => flushed.push({ key, ids: items.map((i) => i.id) }) })
  return { g, flushed }
}

test('plusieurs réactions d’affilée → une seule notification', () => {
  const { g, flushed } = setup()
  g.add('lumi', { id: 'r1' })
  mock.timers.tick(10_000)
  g.add('lumi', { id: 'r2' })
  mock.timers.tick(29_000)
  assert.equal(flushed.length, 0) // on attend encore un moment de calme
  mock.timers.tick(1_000)
  assert.deepEqual(flushed, [{ key: 'lumi', ids: ['r1', 'r2'] }])
})

test('jamais plus de maxWait après la première réaction', () => {
  const { g, flushed } = setup()
  for (let t = 0; t < 10; t++) {
    g.add('lumi', { id: `r${t}` })
    mock.timers.tick(20_000) // toujours moins que le délai de calme
  }
  assert.equal(flushed.length, 1)
  assert.equal(flushed[0].ids.length, 6) // envoyé à 120 s, avec les 6 premières
})

test('une réaction retirée avant l’envoi est oubliée', () => {
  const { g, flushed } = setup()
  g.add('lumi', { id: 'r1' })
  g.add('lumi', { id: 'r2' })
  g.remove('r1')
  mock.timers.tick(30_000)
  assert.deepEqual(flushed, [{ key: 'lumi', ids: ['r2'] }])
})

test('tout retirer annule la notification', () => {
  const { g, flushed } = setup()
  g.add('lumi', { id: 'r1' })
  g.remove('r1')
  mock.timers.tick(200_000)
  assert.equal(flushed.length, 0)
  assert.equal(g.pending, 0)
})

test('chaque destinataire a son propre groupe', () => {
  const { g, flushed } = setup()
  g.add('lumi', { id: 'r1' })
  g.add('navet', { id: 'r2' })
  mock.timers.tick(30_000)
  assert.equal(flushed.length, 2)
})

test('flushAll envoie tout immédiatement (arrêt du service)', () => {
  const { g, flushed } = setup()
  g.add('lumi', { id: 'r1' })
  g.flushAll()
  assert.equal(flushed.length, 1)
  mock.timers.tick(60_000)
  assert.equal(flushed.length, 1)
})
