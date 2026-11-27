import { test } from 'node:test'
import assert from 'node:assert/strict'
import { photoMessage, poseMessage, reactionsMessage } from '../src/messages.js'

const pain = { id: 'p1', name: 'Le pain' }

test('photo postée', () => {
  assert.deepEqual(photoMessage({ author: 'Navet', pose: pain }), {
    title: 'Navet a posté une photo',
    body: 'Pose « Le pain »',
    url: '/#/pose/p1',
    tag: 'photo-p1',
  })
})

test('photo remplacée', () => {
  assert.equal(photoMessage({ author: 'Lumi', pose: pain, replaced: true }).title, 'Lumi a changé sa photo')
})

test('nouvelle pose, avec ou sans autrice', () => {
  const sac = { id: 's1', name: 'Dans un sac' }
  assert.equal(poseMessage({ author: 'Navet', pose: sac }).body, '« Dans un sac », par Navet')
  assert.equal(poseMessage({ author: '', pose: sac }).body, '« Dans un sac »')
  assert.equal(poseMessage({ author: 'Navet', pose: sac }).url, '/#/pose/s1')
})

const item = (id, type, photoId, poseName = 'Superman') => ({ id, type, photoId, poseId: `pose-${photoId}`, poseName })

test('une réaction', () => {
  const m = reactionsMessage({ author: 'Lumi', items: [item('r1', 'coeur', 'ph1')] })
  assert.equal(m.title, 'Lumi a réagi à ta photo')
  assert.equal(m.body, '❤️ sur « Superman »')
  assert.equal(m.url, '/#/pose/pose-ph1')
})

test('plusieurs réactions sur la même photo : emoji sans doublon', () => {
  const m = reactionsMessage({
    author: 'Lumi',
    items: [item('r1', 'coeur', 'ph1'), item('r2', 'rire', 'ph1'), item('r3', 'coeur', 'ph1')],
  })
  assert.equal(m.body, '❤️ 😂 sur « Superman »')
})

test('réactions sur plusieurs photos : un résumé vers l’album', () => {
  const m = reactionsMessage({
    author: 'Navet',
    items: [item('r1', 'waouh', 'ph1'), item('r2', 'pouce_bas', 'ph2', 'Le pain'), item('r3', 'waouh', 'ph2', 'Le pain')],
  })
  assert.equal(m.title, 'Navet a réagi à tes photos')
  assert.equal(m.body, '😮 👎 · 3 réactions sur 2 photos')
  assert.equal(m.url, '/#/')
})
