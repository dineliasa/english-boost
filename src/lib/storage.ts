/**
 * Bittet den Browser, die Daten dauerhaft zu behalten (nicht bei Speicherknappheit löschen).
 * Safari entscheidet selbst, u. a. danach, ob die App auf dem Home-Bildschirm liegt.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false
    if (await navigator.storage.persisted()) return true
    return await navigator.storage.persist()
  } catch {
    return false
  }
}
