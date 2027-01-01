// Lets the app install on iPhone / Android / Mac and open without network (shows the last saved data).
// Only the app's own files are cached; prices always come live from Upstox.
const C = 'live-app-v13-list18', FILES = ['./', './index.html', './lab/lab.js', './where/data.js', './where/where.js', './where/escape.js', './today/list20.js', './score/score.js', './plan/plan.js', './rules/rules.js', './manifest.webmanifest', './icons/icon-192.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin || e.request.method !== 'GET') return;          // Upstox / GitHub calls go straight out
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); } return r; })   // only good answers are saved (a 404 or 500 never replaces the working app)
    .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
