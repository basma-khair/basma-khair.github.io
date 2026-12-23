/* بصمة خير — offline shell */
const VERSION = 'v31';
const CACHE = 'bx-shell-' + VERSION;
const CORE = [
  './quran-offline.js?v=' + VERSION,
  './', './index.html', './manifest.json', './mark.png',
  './icon-180.png', './icon-192.png', './icon-512.png', './icon-512-maskable.png',
  './style.css?v=' + VERSION, './app.js?v=' + VERSION, './data.js?v=' + VERSION
];
const FONT_CSS = 'https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&family=Amiri:wght@400;700&family=Amiri+Quran&family=Noto+Naskh+Arabic:wght@400;700&family=Aref+Ruqaa:wght@400;700&display=swap';

async function cacheFonts(c) {
  try {
    const res = await fetch(FONT_CSS, { mode: 'cors' });
    if (!res || !res.ok) return;
    const text = await res.clone().text();
    await c.put(FONT_CSS, res);
    const urls = Array.from(text.matchAll(/url\((https:[^)]+?\.woff2)\)/g)).map((m) => m[1]);
    await Promise.all(urls.map((u) => c.add(new Request(u, { mode: 'cors' })).catch(() => {})));
  } catch (e) { /* الخطوط بتحاول، ولو فشلت التطبيق بيفضل شغال */ }
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await Promise.all(CORE.map((u) => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await cacheFonts(c);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    // لو التحميل الأول قطع قبل ما يخلص، نكمّل الناقص
    const c = await caches.open(CACHE);
    await Promise.all(CORE.map(async (u) => {
      const hit = await c.match(u);
      if (!hit) await c.add(new Request(u, { cache: 'reload' })).catch(() => {});
    }));
    await self.clients.claim();
  })());
});

async function matchByPath(path) {
  const c = await caches.open(CACHE);
  const keys = await c.keys();
  const hit = keys.find((k) => new URL(k.url).pathname === path);
  return hit ? c.match(hit) : null;
}

async function cacheFirst(req) {
  const hit = await caches.match(req, { ignoreSearch: false });
  if (hit) return hit;
  const url = new URL(req.url);
  const byPath = await matchByPath(url.pathname);
  if (byPath) return byPath;
  try {
    const res = await fetch(req);
    if (res && res.ok) {
      const c = await caches.open(CACHE);
      c.put(req, res.clone()).catch(() => {});
    }
    return res;
  } catch (e) {
    const shell = await caches.match('./index.html');
    return shell || Response.error();
  }
}

async function netFirst(req) {
  try {
    const res = await fetch(req);
    if (res && res.ok) {
      const c = await caches.open(CACHE);
      c.put(req, res.clone()).catch(() => {});
    }
    return res;
  } catch (e) {
    const hit = await caches.match(req);
    if (hit) return hit;
    const url = new URL(req.url);
    const byPath = await matchByPath(url.pathname);
    if (byPath) return byPath;
    return new Response('', { status: 504, statusText: 'offline' });
  }
}

function navHandler(req) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (res) => { if (!done) { done = true; resolve(res); } };
    const timer = setTimeout(async () => {
      const hit = (await caches.match(req)) || (await caches.match('./index.html'));
      if (hit) finish(hit);
    }, 3500);
    fetch(req).then(async (res) => {
      clearTimeout(timer);
      if (res && res.ok) {
        const c = await caches.open(CACHE);
        c.put(req, res.clone()).catch(() => {});
        // نسخة الاحتياط للـ shell بتتكتب من صفحة التطبيق بس، مش من أي صفحة تانية
        const path = new URL(req.url).pathname;
        if (path === '/' || path === '/index.html') c.put('./index.html', res.clone()).catch(() => {});
      }
      finish(res);
    }).catch(async () => {
      clearTimeout(timer);
      const hit = (await caches.match(req)) || (await caches.match('./index.html')) || (await matchByPath('/index.html'));
      finish(hit || new Response('<h1>مفيش نت</h1>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } }));
    });
  });
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.headers.get('range')) return;                       // صوت: نسيب الطلب للنت
  if (url.origin !== location.origin) {
    if (/mp3quran\.net|radiojar\.com|qurango\.net|qurancdn\.com/.test(url.hostname)) return;  // بثّ وصوت
    if (/fonts\.(googleapis|gstatic)\.com/.test(url.hostname)) { e.respondWith(cacheFirst(req)); return; }
    if (/alquran\.cloud|aladhan\.com|hadeethenc\.com|hisnmuslim\.com|bigdatacloud\.net/.test(url.hostname)) {
      e.respondWith(netFirst(req));
      return;
    }
    return;
  }
  if (req.mode === 'navigate') { e.respondWith(navHandler(req)); return; }
  e.respondWith(cacheFirst(req));
});
