self.addEventListener('notificationclick', (event) => {
  if (event.notification.tag !== 'cyinc-focus-phase') return
  event.notification.close()
  const room = new URL('app/pomo', self.registration.scope)

  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const tab = windows.find(client => new URL(client.url).pathname === room.pathname)
    return tab ? tab.focus() : self.clients.openWindow(room.href)
  })())
})
