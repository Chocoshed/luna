import { describe, expect, it } from 'vitest'
import { decodeToken, encodeToken } from '../token'

describe('jeton du lien privé', () => {
  it('fait un aller-retour identifiant / mot de passe', () => {
    const creds = { identity: 'lumi@luna.local', password: 'Abc123:xyz-_é' }
    const token = encodeToken(creds)
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(decodeToken(token)).toEqual(creds)
  })

  it('rejette un jeton invalide', () => {
    expect(decodeToken('')).toBeNull()
    expect(decodeToken('pas un jeton!')).toBeNull()
    expect(decodeToken(encodeToken({ identity: 'sansmotdepasse', password: '' }))).toBeNull()
  })
})
