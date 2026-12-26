/**
 * Appelle `beat` toutes les `ms` millisecondes, même onglet caché. Le navigateur ralentit les minuteries
 * d'une page cachée à une par seconde, mais pas celles d'un Worker. Renvoie de quoi l'arrêter.
 */
export function startTicker(beat: () => void, ms: number): () => void {
  const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${ms})`], { type: 'text/javascript' }))
  const worker = new Worker(url)
  worker.onmessage = beat
  return () => {
    worker.terminate()
    URL.revokeObjectURL(url)
  }
}
