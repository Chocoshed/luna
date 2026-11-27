import { useEffect, useState } from 'react'
import { currentPlayer } from '../lib/pb'
import { useUpload } from '../lib/upload'
import { STEP_LABEL, disablePush, enablePush, myPushRecord, pushStatus, updatePrefs, type PushPrefs, type PushRecord, type PushStatus, type EnableStep } from '../lib/push'
import { BackLink, Deco, ThemeButton } from '../components/ui'

const PREFS: { key: keyof PushPrefs; label: string; hint: string }[] = [
  { key: 'notify_photos', label: 'Photos', hint: "Quand l'autre poste ou change une photo." },
  { key: 'notify_reactions', label: 'Réactions', hint: 'Quand elle réagit à tes photos (regroupées si elle en met plusieurs).' },
  { key: 'notify_poses', label: 'Nouvelles poses', hint: "Quand elle ajoute une pose à l'album." },
]

export default function Settings() {
  const { toast } = useUpload()
  const me = currentPlayer()
  const [status, setStatus] = useState<PushStatus | 'loading'>('loading')
  const [record, setRecord] = useState<PushRecord | null>(null)
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState<EnableStep>('autorisation')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const st = await pushStatus()
      const rec = st === 'on' ? await myPushRecord().catch(() => null) : null
      if (!cancelled) {
        setStatus(st)
        setRecord(rec)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const enable = async () => {
    setBusy(true)
    try {
      setRecord(await enablePush(setStep))
      setStatus('on')
      toast('Notifications activées')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Activation impossible.', 'error')
      setStatus(await pushStatus())
    } finally {
      setBusy(false)
    }
  }

  const disable = async () => {
    setBusy(true)
    try {
      await disablePush()
      setRecord(null)
      setStatus('off')
      toast('Notifications désactivées sur ce téléphone')
    } catch {
      toast('Impossible de désactiver pour le moment. Vérifie ta connexion.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const toggle = async (key: keyof PushPrefs, value: boolean) => {
    if (!record) return
    const previous = record
    setRecord({ ...record, [key]: value })
    try {
      setRecord(await updatePrefs(record.id, { [key]: value }))
    } catch {
      setRecord(previous)
      toast('Réglage non enregistré. Vérifie ta connexion.', 'error')
    }
  }

  return (
    <div className="page">
      <Deco />
      <div className="detail">
        <header className="bar-head">
          <BackLink />
          <h1 className="bar-title strong">Réglages</h1>
          <ThemeButton />
        </header>

        <section className="settings-card" aria-labelledby="notif-title">
          <h2 id="notif-title">Notifications</h2>

          {status === 'loading' && <p className="hint">Vérification…</p>}

          {status === 'unsupported' && (
            <p>
              Ce navigateur ne gère pas les notifications. Ouvre LuNa dans Chrome, Firefox ou Samsung Internet, de préférence installée sur
              l'écran d'accueil.
            </p>
          )}

          {status === 'denied' && (
            <>
              <p>Les notifications sont bloquées pour LuNa sur ce téléphone.</p>
              <p className="hint">
                Pour les débloquer : Paramètres Android → Applications → LuNa (ou ton navigateur) → Notifications. Dans le navigateur, tu
                peux aussi toucher le cadenas à côté de l'adresse → Autorisations. Reviens ensuite ici.
              </p>
            </>
          )}

          {status === 'off' && (
            <>
              <p>Sois prévenue quand l'autre poste une photo, réagit aux tiennes ou ajoute une pose, même quand l'appli est fermée.</p>
              <button type="button" className="btn btn-primary" onClick={enable} disabled={busy}>
                {busy ? STEP_LABEL[step] : 'Activer les notifications'}
              </button>
            </>
          )}

          {status === 'on' && (
            <>
              <p className="hint">Activées sur ce téléphone. Choisis ce que tu veux recevoir :</p>
              {record ? (
                <ul className="switches">
                  {PREFS.map((p) => (
                    <li key={p.key}>
                      <label className="switch">
                        <span className="switch-text">
                          <span className="switch-label">{p.label}</span>
                          <span className="hint">{p.hint}</span>
                        </span>
                        <input type="checkbox" role="switch" checked={!!record[p.key]} onChange={(e) => toggle(p.key, e.target.checked)} />
                        <span className="switch-track" aria-hidden="true" />
                      </label>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="hint">Synchronisation avec le serveur impossible pour le moment.</p>
              )}
              <button type="button" className="btn-text btn-danger" onClick={disable} disabled={busy}>
                Désactiver sur ce téléphone
              </button>
            </>
          )}

          <p className="hint">Tu ne reçois jamais de notification pour tes propres actions.</p>
        </section>

        {me && <p className="hint settings-foot">Connectée en tant que propriétaire de {me.cat_name}.</p>}
      </div>
    </div>
  )
}
