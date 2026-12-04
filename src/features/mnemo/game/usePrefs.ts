import { createContext, useCallback, useContext, useState } from 'react'
import { loadPrefs, savePrefs, type Prefs } from '../core/prefs'

export type UpdatePrefs = (patch: Partial<Prefs>) => void

/** Preferences in React state, persisted on every change. */
export function usePrefsState() {
  const [prefs, setPrefs] = useState<Prefs>(() => loadPrefs())
  const update = useCallback<UpdatePrefs>((patch) => {
    setPrefs((p) => {
      const next = { ...p, ...patch }
      savePrefs(next)
      return next
    })
  }, [])
  return [prefs, update] as const
}

export const PrefsContext = createContext<readonly [Prefs, UpdatePrefs] | null>(null)

export function usePrefs() {
  const ctx = useContext(PrefsContext)
  if (!ctx) throw new Error('usePrefs must be used inside <MnemoApp>')
  return ctx
}
