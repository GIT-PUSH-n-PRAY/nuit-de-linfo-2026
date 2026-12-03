import { lazy, Suspense, useEffect, useState } from 'react'
import { Route, Routes } from 'react-router'
import { konamiDetector } from './core/konami'
import { sound } from './core/sound'
import { PrefsContext, usePrefsState } from './game/usePrefs'
import { WalletContext, useWalletState } from './game/useWallet'
import Casino from './pages/Casino'
import { HostContext, STANDALONE, type MnemoHost } from './host'
import './styles/mnemo.css'

const Carnet = lazy(() => import('./pages/Carnet'))
const NotFound = lazy(() => import('./pages/NotFound'))
const Jackpot = lazy(() => import('./pages/Jackpot'))

/**
 * The whole casino, self-contained. The museum mounts it with ONE route:
 *   const MnemoApp = lazy(() => import('./features/mnemo/MnemoApp'))
 *   <Route path="/casino/*" element={<MnemoApp />} />
 * Styles are scoped under .mnemo-root; URLs to the museum live in config.ts.
 */
export default function MnemoApp({ host = STANDALONE }: { host?: MnemoHost }) {
  const wallet = useWalletState()
  const prefsState = usePrefsState()
  const [prefs, updatePrefs] = prefsState
  const [toast, setToast] = useState('')

  // Keep the sound board in step with the toggle.
  useEffect(() => {
    sound.setEnabled(prefs.sound)
  }, [prefs.sound])

  // Easter egg: the Konami code lays the green felt over the whole casino.
  useEffect(() => {
    let tapis = prefs.tapis
    const press = konamiDetector(() => {
      tapis = !tapis
      updatePrefs({ tapis })
      sound.play('jackpot')
      setToast(
        tapis
          ? 'Mode tapis vert activé. Le code secret le retire.'
          : 'Mode tapis vert retiré. Retour au laque de minuit.',
      )
    })
    const onKey = (e: KeyboardEvent) => press(e.key)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [prefs.tapis, updatePrefs])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(''), 6000)
    return () => clearTimeout(t)
  }, [toast])

  return (
    <HostContext value={host}>
    <WalletContext value={wallet}>
      <PrefsContext value={prefsState}>
        <div className={`mnemo-root${prefs.tapis ? ' mnemo-tapis' : ''}`} data-theme={prefs.tapis ? 'tapis' : 'minuit'}
          data-embedded={host.embedded ? 'true' : undefined}
        >
          <Suspense fallback={null}>
            <Routes>
              <Route index element={<Casino />} />
              <Route path="carnet" element={<Carnet />} />
              <Route path="2046" element={<Jackpot />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
          <p className="mnemo-toast" aria-live="polite" data-shown={toast ? 'true' : 'false'}>
            {toast}
          </p>
        </div>
      </PrefsContext>
    </WalletContext>
    </HostContext>
  )
}
