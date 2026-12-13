/* 有备（工作名）· 离线缓存
   只缓存最核心的静态页面，供断网时查阅。
   未通过审核的草稿页和演示页不进入离线包。视频体积大，不缓存；只缓存封面。
   页面上的“更新时间”不因离线而改变含义。 */
var CACHE = 'youbel-v0.4.0-2026-12-14';
var CORE = [
  './', './index.html', './emergency.html', './scenario-warning.html',
  './scenario-outage.html', './scenario-scam.html', './unpublished.html',
  './offline.html', './channels.html', './resources.html', './search.html', './validation.html', './assets/style.css', './assets/app.js',
  './assets/img/hero-signal.svg', './assets/img/warning-levels.svg', './assets/img/local-device.svg',
  './assets/video/warning-poster.jpg'
];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* 策略：网络优先并用新版本更新缓存；网络不可用时回退到缓存副本。
   回退时页面顶部的离线提示会提醒用户核对更新时间。 */
self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request).then(function (res) {
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(event.request, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(event.request).then(function (hit) { return hit || caches.match('./offline.html'); });
    })
  );
});
