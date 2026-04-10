export function listenBanglaOnce(): Promise<string> {
  return new Promise((resolve, reject) => {
    const SR =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

    if (!SR) {
      reject(new Error('SpeechRecognition not supported. Use Chrome/Edge.'))
      return
    }

    const rec = new SR()
    rec.lang = 'bn-BD'
    rec.interimResults = false
    rec.maxAlternatives = 1

    rec.onresult = (e: any) => resolve(e.results[0][0].transcript)
    rec.onerror = (e: any) => reject(new Error(e.error || 'STT error'))

    rec.start()
  })
}
