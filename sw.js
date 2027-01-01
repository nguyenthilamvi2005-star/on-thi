/* Chỉ dùng để hiện thông báo nhắc học. Không lưu trang vào bộ nhớ đệm, nên bản mới luôn được tải. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
/* thông báo đẩy do nhac/gui.mjs gửi qua Firebase */
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json().data || {}; } catch {}
  e.waitUntil(self.registration.showNotification(d.t || 'Nhắc học', {body: d.b || 'Mở web để xem việc hôm nay.', tag: d.tag || 'hoc', renotify: true, icon: 'icon-192.png', lang: 'vi', data: {go: d.go || 'lich'}}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const go = e.notification.data?.go || 'lich';
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(l => { const c = l.find(x => x.url.startsWith(self.registration.scope)); if (c) { c.postMessage({go}); return c.focus(); } return self.clients.openWindow(self.registration.scope + '#mo/' + go); }));
});
