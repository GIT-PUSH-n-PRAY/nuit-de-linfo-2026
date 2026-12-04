import type { ReactNode } from 'react'
import { useHost } from '../host'

/**
 * The page's main region. Standalone, it is <main id="contenu">. Inside the museum the
 * layout already has <main id="contenu">, so this is a plain wrapper (one main, one id).
 */
export function Main({ className, children }: { className?: string; children: ReactNode }) {
  const { embedded } = useHost()
  if (embedded) return <div className={className}>{children}</div>
  return (
    <main id="contenu" className={className} tabIndex={-1}>
      {children}
    </main>
  )
}
