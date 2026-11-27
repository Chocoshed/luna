// Le lien privé contient « identifiant:mot de passe » encodé en base64url.

export interface Credentials {
  identity: string
  password: string
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function encodeToken({ identity, password }: Credentials): string {
  return toBase64Url(new TextEncoder().encode(`${identity}:${password}`))
}

export function decodeToken(token: string): Credentials | null {
  if (!/^[A-Za-z0-9_-]+$/.test(token)) return null
  try {
    const b64 = token.replace(/-/g, '+').replace(/_/g, '/')
    const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
    const text = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
    const sep = text.indexOf(':')
    if (sep <= 0 || sep === text.length - 1) return null
    return { identity: text.slice(0, sep), password: text.slice(sep + 1) }
  } catch {
    return null
  }
}
