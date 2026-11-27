// Regroupe les réactions qui arrivent d'affilée : on attend un moment de calme
// (delayMs) avant d'envoyer une seule notification, sans jamais attendre plus
// de maxWaitMs après la première. Une réaction retirée entre-temps est oubliée.

export class Grouper {
  constructor({ delayMs, maxWaitMs, onFlush }) {
    this.delayMs = delayMs
    this.maxWaitMs = maxWaitMs
    this.onFlush = onFlush
    /** clé → { items: Map(id → item), timer, firstAt } */
    this.groups = new Map()
  }

  add(key, item) {
    let group = this.groups.get(key)
    if (!group) {
      group = { items: new Map(), timer: null, firstAt: Date.now() }
      this.groups.set(key, group)
    }
    group.items.set(item.id, item)
    clearTimeout(group.timer)
    const left = this.maxWaitMs - (Date.now() - group.firstAt)
    group.timer = setTimeout(() => this.flush(key), Math.max(0, Math.min(this.delayMs, left)))
  }

  remove(id) {
    for (const [key, group] of this.groups) {
      if (group.items.delete(id) && group.items.size === 0) {
        clearTimeout(group.timer)
        this.groups.delete(key)
      }
    }
  }

  flush(key) {
    const group = this.groups.get(key)
    if (!group) return
    clearTimeout(group.timer)
    this.groups.delete(key)
    if (group.items.size) this.onFlush(key, [...group.items.values()])
  }

  flushAll() {
    for (const key of [...this.groups.keys()]) this.flush(key)
  }

  get pending() {
    return this.groups.size
  }
}
