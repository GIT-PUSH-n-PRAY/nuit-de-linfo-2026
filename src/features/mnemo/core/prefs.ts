/**
 * Player preferences, separate from the wallet: sound, the Konami "tapis vert"
 * theme, the chip avatar and the 2D/3D wheel choice. Persisted to localStorage, storage-safe.
 */
export const AVATARS = ['rouge', 'tapis', 'minuit', 'laiton', 'ivoire'] as const
export type Avatar = (typeof AVATARS)[number]

export const AVATAR_NAMES: Record<Avatar, string> = {
  rouge: 'Rouge Monte-Carlo',
  tapis: 'Tapis vert',
  minuit: 'Minuit',
  laiton: 'Laiton',
  ivoire: 'Ivoire',
}

/** `flat`: the player asked for the 2D wheel instead of the 3D one. */
export type Prefs = { sound: boolean; tapis: boolean; avatar: Avatar; flat: boolean }

const KEY = 'mnemo.prefs.v1'

/** Sound is OFF by default: nobody wants a casino shouting at them on load. */
export const defaultPrefs = (): Prefs => ({ sound: false, tapis: false, avatar: 'rouge', flat: false })

function safeStorage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

export function loadPrefs(storage: Storage | undefined = safeStorage()): Prefs {
  try {
    const raw = storage?.getItem(KEY)
    if (!raw) return defaultPrefs()
    const v = JSON.parse(raw) as Partial<Prefs>
    return {
      sound: v.sound === true,
      tapis: v.tapis === true,
      avatar: AVATARS.includes(v.avatar as Avatar) ? (v.avatar as Avatar) : 'rouge',
      flat: v.flat === true,
    }
  } catch {
    return defaultPrefs()
  }
}

export function savePrefs(p: Prefs, storage: Storage | undefined = safeStorage()): void {
  try {
    storage?.setItem(KEY, JSON.stringify(p))
  } catch {
    /* private mode: preferences last for this session only */
  }
}
