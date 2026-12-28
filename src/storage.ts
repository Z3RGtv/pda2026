// Prefer storage that survives a browser restart. In restricted browsers the
// app can still run for the lifetime of the tab, or at least the current page.
function availableStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  for (const name of ['localStorage', 'sessionStorage'] as const) {
    try {
      const store = window[name]
      const probe = 'meia-noite:storage-test'
      store.setItem(probe, '1')
      store.removeItem(probe)
      return store
    } catch {
      // Browser policy can block access or writes.
    }
  }
  const memory = new Map<string, string>()
  return {
    getItem: (key) => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value),
    removeItem: (key) => memory.delete(key),
  }
}

export const storage = availableStorage()
const key = 'meia-noite:2026'

// An older tab may have its own session. Migrate once, without overriding
// a newer sign-in or restoring an old tab's token after an explicit sign-out.
try {
  if (storage !== window.sessionStorage) {
    const previous = sessionStorage.getItem(key)
    if (previous && storage.getItem(key) === null) storage.setItem(key, previous)
    sessionStorage.removeItem(key)
  }
} catch {
  // The legacy storage may be inaccessible.
}

export const session = () => storage.getItem(key) || null
export function saveSession(token: string | null) {
  // Empty value marks an explicit sign-out, distinct from a first visit.
  storage.setItem(key, token ?? '')
}
