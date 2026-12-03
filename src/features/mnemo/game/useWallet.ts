import { createContext, useCallback, useContext, useState } from 'react'
import { loadWallet, saveWallet, type Wallet } from '../core/wallet'

export type UpdateWallet = (fn: (w: Wallet) => Wallet) => void

/** The wallet in React state, persisted to localStorage on every change. */
export function useWalletState() {
  const [wallet, setWallet] = useState<Wallet>(() => loadWallet())
  const update = useCallback<UpdateWallet>((fn) => {
    setWallet((w) => {
      const next = fn(w)
      saveWallet(next)
      return next
    })
  }, [])
  return [wallet, update] as const
}

/** Shared by the casino and the carnet (provided by MnemoApp). */
export const WalletContext = createContext<readonly [Wallet, UpdateWallet] | null>(null)

export function useWallet() {
  const ctx = useContext(WalletContext)
  if (!ctx) throw new Error('useWallet must be used inside <MnemoApp>')
  return ctx
}
