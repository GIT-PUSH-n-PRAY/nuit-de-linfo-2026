import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import type { SpinController } from '../core/spinController'
import { collect, markJackpot, settle, spendHint, type Stake } from '../core/wallet'
import { YEARS } from '../core/years'
import { api } from './api'
import { canSpin, initialRound, roundReducer, type CardKey, type Pick } from './round'
import type { UpdateWallet } from './useWallet'
import { at } from '../core/at'

/**
 * Binds the pure round reducer to the wheel, the API and the wallet.
 * Side effects (chips, carnet) run once, in the promise callbacks, never in effects.
 */
export function useRound(
  controller: SpinController,
  updateWallet: UpdateWallet,
  onRecall?: (museumIds: string[]) => void,
) {
  const [round, dispatch] = useReducer(roundReducer, initialRound)
  const recall = useRef(onRecall)
  useEffect(() => {
    recall.current = onRecall
  }, [onRecall])
  const ref = useRef(round)
  useEffect(() => {
    ref.current = round
  }, [round])

  const [hintPending, setHintPending] = useState(false)
  const [falcPending, setFalcPending] = useState<Partial<Record<CardKey, boolean>>>({})
  const [notice, setNotice] = useState<string | null>(null)

  const spin = useCallback(() => {
    if (!canSpin(ref.current)) return
    const landed = controller.spin()
    if (!landed || controller.index === null) return
    // The year is decided before the animation: ask MNÉMO to deal right away.
    const year = at(YEARS, controller.index)
    ref.current = roundReducer(ref.current, { type: 'SPIN', year })
    dispatch({ type: 'SPIN', year })
    setNotice(null)
    api.deal(year).then(
      (deal) => dispatch({ type: 'DEALT', deal }),
      (err: Error) => dispatch({ type: 'DEAL_FAILED', year, error: err.message }),
    )
    void landed.then(() => {
      updateWallet((w) => markJackpot(w, year))
      dispatch({ type: 'LANDED' })
    })
  }, [controller, updateWallet])

  const pick = useCallback((p: Pick) => dispatch({ type: 'PICK', pick: p }), [])
  const setStake = useCallback((stake: Stake) => dispatch({ type: 'STAKE', stake }), [])

  const reveal = useCallback(() => {
    const s = ref.current
    if (s.phase !== 'betting' || s.pick === null || !s.deal) return
    const { stake, deal, pick: chosen } = s
    dispatch({ type: 'REVEAL' })
    api.reveal(deal.token, chosen).then(
      (r) => {
        const ids = r.cards.flatMap((c) => (c.id ? [c.id] : []))
        updateWallet((w) => collect(settle(w, stake, r.correct), ids))
        // The real cards were remembered: the museum restores those faded memories.
        const museumIds = r.cards.flatMap((c) => (c.museumId ? [c.museumId] : []))
        if (museumIds.length) recall.current?.(museumIds)
        dispatch({ type: 'REVEALED', reveal: r })
      },
      (err: Error) => dispatch({ type: 'REVEAL_FAILED', error: err.message }),
    )
  }, [updateWallet])

  const hint = useCallback(() => {
    const s = ref.current
    if (s.phase !== 'betting' || s.hint || !s.deal || hintPending) return
    setHintPending(true)
    const token = s.deal.token
    api
      .hint(token)
      .then(
        (h) => {
          // Only charge if the round is still the one the hint was bought for.
          if (ref.current.deal?.token !== token) return
          updateWallet(spendHint)
          dispatch({ type: 'HINT', hint: h.hint })
        },
        (err: Error) => setNotice(err.message),
      )
      .finally(() => setHintPending(false))
  }, [hintPending, updateWallet])

  const falc = useCallback((key: CardKey) => {
    const s = ref.current
    if (!s.deal || s.falc[key]) return
    const token = s.deal.token
    setFalcPending((p) => ({ ...p, [key]: true }))
    api
      .falc(token, key)
      .then(
        (f) => {
          if (ref.current.deal?.token === token) dispatch({ type: 'FALC', key, text: f.text })
        },
        (err: Error) => setNotice(err.message),
      )
      .finally(() => setFalcPending((p) => ({ ...p, [key]: false })))
  }, [])

  return { round, spin, pick, setStake, reveal, hint, falc, hintPending, falcPending, notice }
}
