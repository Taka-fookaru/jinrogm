// アプリ本体：ネット優先（更新を自動反映）、つながらなければキャッシュ
// BGM：キャッシュ優先（毎回ダウンロードしない）。差し替えはアプリの「BGMを再読込」で
const C = 'jinrogm-app-v11';
const CB = 'jinrogm-bgm-v1';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './icon-180.png'];
const BGM = ['opening', 'night', 'evening', 'ending', 'haison'];
[8, 7, 6, 5, 4, 3].forEach(d => BGM.push('day' + d));

self.addEventListener('install', e => {
  e.waitUntil(Promise.all([
    caches.open(C).then(c => c.addAll(FILES)),
    // BGMは置いてあるものだけ保存（ないファイルは無視）
    caches.open(CB).then(c => Promise.all(BGM.flatMap(n => ['mp3', 'm4a'].map(e => c.add('./bgm/' + n + '.' + e).catch(() => {})))))
  ]));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C && k !== CB).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const isBgm = new URL(e.request.url).pathname.includes('/bgm/');
  if (isBgm) {
    e.respondWith(caches.open(CB).then(c => c.match(e.request).then(hit => hit || fetch(e.request).then(r => {
      if (r.ok) c.put(e.request, r.clone());
      return r;
    }))));
    return;
  }
  e.respondWith(
    fetch(e.request).then(r => {
      const cp = r.clone();
      caches.open(C).then(c => c.put(e.request, cp));
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
