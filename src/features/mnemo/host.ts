import { createContext, useContext } from 'react'

/** What the host site (the Musée du Futur) gives MNÉMO. */
export type MnemoHost = {
  /** Inside the museum layout: the museum owns <main>, the skip link, titles and focus. */
  embedded: boolean
  /** Real cards revealed at the table: restore these museum memories (exhibit ids). */
  onRecall?: (museumIds: string[]) => void
  /** Inside the 3D museum: "Voir l'œuvre" walks to the exhibit instead of opening its page. */
  onVisit?: (museumId: string) => void
}

export const STANDALONE: MnemoHost = { embedded: false }
export const HostContext = createContext<MnemoHost>(STANDALONE)
export const useHost = () => useContext(HostContext)
