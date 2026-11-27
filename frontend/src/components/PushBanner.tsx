import { useState } from 'react'
import { STEP_LABEL, enablePush, pushSupported, type EnableStep } from '../lib/push'
import { useUpload } from '../lib/upload'
import { BellIcon } from './Icons'

const KEY = 'luna-push-banner'

function dismissed(): boolean {
  try {
    return localStorage.getItem(KEY) === 'masque'
  } catch {
    return false
  }
}

/** Invitation discrète à activer les notifications, tant qu'on n'a ni accepté ni refusé. */
export function PushBanner({ other }: { other: string }) {
  const { toast } = useUpload()
  const [visible, setVisible] = useState(() => pushSupported() && Notification.permission === 'default' && !dismissed())
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState<EnableStep>('autorisation')
  if (!visible) return null

  const hide = () => {
    try {
      localStorage.setItem(KEY, 'masque')
    } catch {
      // tant pis : le bandeau reviendra à la prochaine visite
    }
    setVisible(false)
  }

  const enable = async () => {
    setBusy(true)
    try {
      await enablePush(setStep)
      toast('Notifications activées')
      setVisible(false)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Activation impossible.', 'error')
      if (Notification.permission !== 'default') setVisible(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <aside className="push-banner" aria-label="Notifications">
      <BellIcon />
      <p>Être prévenue quand {other} poste une photo ?</p>
      <div className="push-banner-actions">
        <button type="button" className="btn btn-primary" onClick={enable} disabled={busy}>
          {busy ? STEP_LABEL[step] : 'Activer'}
        </button>
        <button type="button" className="btn-text" onClick={hide}>
          Plus tard
        </button>
      </div>
    </aside>
  )
}
