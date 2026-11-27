// Textes des notifications (fonctions pures, testées dans test/messages.test.js).

export const REACTION_EMOJI = {
  coeur: '❤️',
  etoile: '⭐',
  rire: '😂',
  waouh: '😮',
  pouce_bas: '👎',
}

const poseUrl = (poseId) => `/#/pose/${poseId}`

/** « Navet a posté une photo » — pour « Le pain ». */
export function photoMessage({ author, pose, replaced = false }) {
  return {
    title: replaced ? `${author} a changé sa photo` : `${author} a posté une photo`,
    body: `Pose « ${pose.name} »`,
    url: poseUrl(pose.id),
    tag: `photo-${pose.id}`,
  }
}

/** « Nouvelle pose ajoutée » — « Dans un sac », par Lumi. */
export function poseMessage({ author, pose }) {
  return {
    title: 'Nouvelle pose ajoutée',
    body: author ? `« ${pose.name} », par ${author}` : `« ${pose.name} »`,
    url: poseUrl(pose.id),
    tag: `pose-${pose.id}`,
  }
}

/**
 * Plusieurs réactions d'affilée donnent une seule notification.
 * items : [{ type, photoId, poseId, poseName }]
 */
export function reactionsMessage({ author, items }) {
  const photos = new Map()
  for (const it of items) photos.set(it.photoId, it)
  const emojis = [...new Set(items.map((it) => REACTION_EMOJI[it.type] ?? '✨'))].join(' ')

  if (photos.size === 1) {
    const { poseId, poseName } = items[0]
    return {
      title: `${author} a réagi à ta photo`,
      body: `${emojis} sur « ${poseName} »`,
      url: poseUrl(poseId),
      tag: 'reactions',
    }
  }
  return {
    title: `${author} a réagi à tes photos`,
    body: `${emojis} · ${items.length} réactions sur ${photos.size} photos`,
    url: '/#/',
    tag: 'reactions',
  }
}
