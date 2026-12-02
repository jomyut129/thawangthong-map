// Service worker: ให้แอพเปิดได้แม้ไม่มีอินเทอร์เน็ต (ตัวแอพและไลบรารี) ข้อมูลจากกูเกิลชีทและภาพแผนที่ต้องออนไลน์
const VER = 'twt-v2';
const SHELL = ['./', 'index.html', 'seed-data.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];
const LIBS = [
  'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css',
  'https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js',
  'https://cdn.jsdelivr.net/npm/@geoman-io/leaflet-geoman-free@2.17.0/dist/leaflet-geoman.css',
  'https://cdn.jsdelivr.net/npm/@geoman-io/leaflet-geoman-free@2.17.0/dist/leaflet-geoman.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/Turf.js/6.5.0/turf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'
];
const CDN = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VER).then(async c => {
    await c.addAll(SHELL);
    await Promise.allSettled(LIBS.map(u => c.add(u)));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // ไม่เก็บภาพแผนที่ และไม่เก็บข้อมูลจาก Apps Script (ต้องสดใหม่เสมอ)
  if (url.origin === location.origin) {
    // ไฟล์ของแอพ: ลองออนไลน์ก่อนเพื่อให้ได้เวอร์ชันใหม่ ถ้าไม่ได้ใช้ที่เก็บไว้
    e.respondWith(fetch(req).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(VER).then(c => c.put(req, copy)); }
      return r;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
  } else if (CDN.includes(url.hostname)) {
    // ไลบรารีและฟอนต์ (ระบุเวอร์ชันตายตัว): ใช้ที่เก็บไว้ก่อน
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(VER).then(c => c.put(req, copy)); }
      return r;
    })));
  }
});
