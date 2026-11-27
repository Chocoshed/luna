/// <reference lib="webworker" />
// Service worker de LuNa (vite-plugin-pwa, mode injectManifest).
// V2 : c'est ici qu'on ajoutera le gestionnaire `push` des notifications.
import { clientsClaim } from 'workbox-core'
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import { CacheFirst, StaleWhileRevalidate } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'
import { CacheableResponsePlugin } from 'workbox-cacheable-response'
import type { WorkboxPlugin } from 'workbox-core/types'

declare let self: ServiceWorkerGlobalScope

self.skipWaiting()
clientsClaim()

// Interface : tous les fichiers compilés sont mis en cache à l'installation.
precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()
registerRoute(new NavigationRoute(createHandlerBoundToURL('index.html'), { denylist: [/^\/api\//, /^\/_\//] }))

// Polices Google.
registerRoute(
  ({ url }) => url.origin === 'https://fonts.googleapis.com',
  new StaleWhileRevalidate({ cacheName: 'luna-fonts-css' }),
)
registerRoute(
  ({ url }) => url.origin === 'https://fonts.gstatic.com',
  new CacheFirst({
    cacheName: 'luna-fonts',
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({ maxEntries: 30, maxAgeSeconds: 365 * 24 * 3600 }),
    ],
  }),
)

// L'API n'est pas mise en cache, sauf les miniatures des photos.
// Le jeton d'accès aux fichiers change : on le retire de la clé de cache.
const withoutToken: WorkboxPlugin = {
  cacheKeyWillBeUsed: async ({ request }) => {
    const url = new URL(request.url)
    url.searchParams.delete('token')
    return url.href
  },
}
registerRoute(
  ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/api/files/') && url.searchParams.has('thumb'),
  new StaleWhileRevalidate({
    cacheName: 'luna-thumbs',
    plugins: [
      withoutToken,
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({ maxEntries: 250, maxAgeSeconds: 60 * 24 * 3600, purgeOnQuotaError: true }),
    ],
  }),
)

// --- Notifications (V2) --------------------------------------------------------

interface PushMessage {
  title: string
  body?: string
  url?: string
  tag?: string
}

self.addEventListener('push', (event) => {
  let msg: PushMessage
  try {
    msg = event.data?.json() as PushMessage
  } catch {
    msg = { title: 'LuNa', body: event.data?.text() }
  }
  event.waitUntil(
    self.registration.showNotification(msg.title || 'LuNa', {
      body: msg.body,
      icon: '/pwa-192x192.png',
      badge: '/badge-96x96.png',
      tag: msg.tag,
      // Une notification qui remplace la précédente (même tag) refait sonner le téléphone.
      ...(msg.tag ? { renotify: true } : {}),
      data: { url: msg.url || '/#/' },
      lang: 'fr',
    } as NotificationOptions),
  )
})

// Toucher la notification ouvre la pose concernée (dans l'appli déjà ouverte si possible).
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = new URL((event.notification.data?.url as string) || '/#/', self.location.origin).href
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      const client = windows.find((w) => new URL(w.url).origin === self.location.origin)
      if (client) {
        await client.focus()
        await client.navigate(target).catch(() => client.postMessage({ type: 'navigate', url: target }))
        return
      }
      await self.clients.openWindow(target)
    })(),
  )
})
