/// <reference path="../pb_data/types.d.ts" />

// Réglages de l'instance : nom de l'appli et en-tête de proxy de confiance
// (Nginx transmet la vraie IP dans X-Real-IP).

migrate((app) => {
  const settings = app.settings()
  settings.meta.appName = "LuNa"
  settings.trustedProxy.headers = ["X-Real-IP"]
  settings.trustedProxy.useLeftmostIP = false
  settings.logs.maxDays = 14
  app.save(settings)
}, (app) => {
  const settings = app.settings()
  settings.trustedProxy.headers = []
  app.save(settings)
})
