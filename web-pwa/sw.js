/**
 * 历象 PWA · Service Worker
 *
 * 设计原则：**只做加速，绝不做版本绑架**。
 * 命理类内容更新频繁，最怕用户被缓存卡在旧版本上看到旧盘面，所以这里刻意保守：
 *
 *   1. 页面导航（index.html）由 SW 亲自接管：**强制绕过 HTTP 缓存**去拿最新
 *      （线上静态服务不发 Cache-Control，浏览器启发式缓存会把旧 index.html 留住，
 *      用户就会一直看到旧版本 —— v1 的「直接放行」踩过这个坑）；
 *      断网时退回缓存里最后一份页面，顺带获得离线兜底；
 *   2. 只缓存带 hash 的构建产物（assets/）和不变的图片（static/、pwa/）；
 *      文件名带 hash 意味着内容变了文件名就变，缓存它是安全的；
 *      唯独 /static/shichen/（时辰课本体）不带 hash 且常改，对它改用 networkFirst，见 fetch 段；
 *   3. 跨域请求（云同步等）一律不拦截；非 GET 一律不拦截。
 *
 * 这个 SW 的存在同时满足 Android Chrome 弹出「安装应用」的必要条件
 * （manifest + 192 图标 + 有 fetch handler 的 SW + HTTPS）。
 */
const CACHE = 'lixiang-v3';

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;

  // 只处理 GET
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 跨域（云同步等）不拦，交给网络
  if (url.origin !== self.location.origin) return;

  // 页面导航：SW 接管，强制绕过 HTTP 缓存拿最新 index.html（启发式缓存之鉴）；
  // 断网时退回缓存里最后一份页面（离线兜底，没有就报错白屏可接受）
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-store' }).catch(() =>
        caches.match(req, { ignoreSearch: true }).then((hit) => hit || Response.error())
      )
    );
    return;
  }

  // 只缓存构建产物与静态图片，其余（接口等）不拦
  if (!/^\/(assets|static|pwa)\//.test(url.pathname)) return;

  // ⚠️ 时辰课本体（/static/shichen/）不带 hash，且内容随迭代更新。
  // 若走下面的 cacheFirst，会把旧（坏）版本永久卡在真机缓存里——
  // 2026-10-17 实测「二十一日·时辰课还是空的」根因即此。
  // 对它改用 networkFirst：在线一律拉最新，离线才退回缓存兜底。
  if (/^\/static\/shichen\//.test(url.pathname)) {
    e.respondWith(
      caches.open(CACHE).then(async (cache) => {
        try {
          const res = await fetch(req);
          if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
          return res;
        } catch (err) {
          const hit = await cache.match(req);
          return hit || Response.error();
        }
      })
    );
    return;
  }

  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const hit = await cache.match(req);
      if (hit) return hit;
      try {
        const res = await fetch(req);
        if (res && res.ok && res.type === 'basic') cache.put(req, res.clone());
        return res;
      } catch (err) {
        // 离线且无缓存：让浏览器按默认行为处理（会报错，但不会白屏）
        return Response.error();
      }
    })
  );
});
