import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { pb, currentPlayer } from './lib/pb'
import { ThemeProvider } from './lib/theme'
import { DataProvider } from './lib/data'
import { UploadProvider } from './lib/upload'
import { Deco, OfflineBanner, ThemeButton } from './components/ui'
import Join from './pages/Join'
import Album from './pages/Album'
import PoseDetail from './pages/PoseDetail'
import PoseForm from './pages/PoseForm'
import Trophies from './pages/Trophies'
import Settings from './pages/Settings'
import { myPushRecord } from './lib/push'

// Page de contrôle des croquis : incluse seulement en développement.
const DevSketches = import.meta.env.DEV ? lazy(() => import('./pages/DevSketches')) : null

function useSignedIn() {
  const [signedIn, setSignedIn] = useState(() => currentPlayer() !== null)
  useEffect(() => pb.authStore.onChange(() => setSignedIn(currentPlayer() !== null)), [])
  return signedIn
}

function NotConnected() {
  return (
    <div className="page center-page">
      <Deco />
      <div className="join-card">
        <div className="join-theme">
          <ThemeButton />
        </div>
        <h1 className="logo logo-big">
          <span className="lu">Lu</span>
          <span className="na">Na</span>
        </h1>
        <p className="join-text">L'album de Lumi &amp; Navet est privé.</p>
        <p className="join-hint">Pour entrer, ouvre ton lien privé sur ce téléphone.</p>
      </div>
    </div>
  )
}

function Private({ children }: { children: ReactNode }) {
  const signedIn = useSignedIn()
  // Si les notifications sont autorisées, on s'assure que cet appareil est
  // bien enregistré côté serveur (abonnement renouvelé ou nettoyé entre-temps).
  useEffect(() => {
    if (signedIn) myPushRecord().catch(() => {})
  }, [signedIn])
  if (!signedIn) return <NotConnected />
  return (
    <DataProvider>
      <UploadProvider>{children}</UploadProvider>
    </DataProvider>
  )
}

export default function App() {
  return (
    <ThemeProvider>
      <HashRouter>
        <OfflineBanner />
        <Routes>
          <Route path="/join/:token" element={<Join />} />
          {DevSketches && (
            <Route
              path="/dev/croquis"
              element={
                <Suspense fallback={null}>
                  <DevSketches />
                </Suspense>
              }
            />
          )}
          <Route
            path="*"
            element={
              <Private>
                <Routes>
                  <Route path="/" element={<Album />} />
                  <Route path="/pose/new" element={<PoseForm />} />
                  <Route path="/pose/:id" element={<PoseDetail />} />
                  <Route path="/pose/:id/edit" element={<PoseForm />} />
                  <Route path="/trophees" element={<Trophies />} />
                  <Route path="/reglages" element={<Settings />} />
                  <Route path="*" element={<Album />} />
                </Routes>
              </Private>
            }
          />
        </Routes>
      </HashRouter>
    </ThemeProvider>
  )
}
