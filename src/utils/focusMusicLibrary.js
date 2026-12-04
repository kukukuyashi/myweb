function openLibrary() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('cyinc-focus-music', 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore('tracks', { keyPath: 'id', autoIncrement: true })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function withTracks(mode, run) {
  const db = await openLibrary()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('tracks', mode)
      transaction.onabort = () => reject(transaction.error)
      const readResult = run(transaction.objectStore('tracks'))
      transaction.oncomplete = () => resolve(readResult())
    })
  } finally {
    db.close()
  }
}

export function readFocusTracks() {
  return withTracks('readonly', (store) => {
    const request = store.getAll()
    return () => request.result
  })
}

export function addFocusTracks(files) {
  return withTracks('readwrite', (store) => {
    const requests = files.map(file => store.add({ file }))
    return () => requests.map((request, index) => ({ id: request.result, file: files[index] }))
  })
}

export function removeFocusTrack(id) {
  return withTracks('readwrite', (store) => {
    store.delete(id)
    return () => undefined
  })
}
