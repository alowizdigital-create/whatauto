// Service worker minimal : affiche les notifications (Android) et rouvre la plateforme quand on les touche.
// Aucune mise en cache : la plateforme est toujours chargée à jour depuis le serveur.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then(list => (list.length ? list[0].focus() : self.clients.openWindow('/'))));
});
