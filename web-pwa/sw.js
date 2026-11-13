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
/* 2026-11-13 升 v4：iOS「添加到主屏幕」是独立 WKWebView 分区，与 Safari 不共享缓存，
 * 且常驻内存不重新 load。v3 从 10-17 起内容未变，那份 SW 就一直没被换掉，
 * 缓存里还留着旧版带 hash 的 CSS —— 浏览器已是新版，主屏 App 却停在旧版。
 * 换版本号 → activate 清掉旧分区缓存；配合根 index.html 的 updateViaCache:none
 * 与响应 no-store，主屏重新打开时必定拿到最新入口。 */
const CACHE = 'lixiang-v4';

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
      /* 2026-11-13 补：iOS 主屏里那份旧入口 HTML 没有 controllerchange 监听，
       * 光把 SW 换掉，已经渲染的旧画面不会自己刷新 —— 表现就是「线上发了几版，
       * 图标里永远是旧样子」。由 SW 主动把已打开的窗口导航到带标记的同址，
       * 强制走一次 navigate 分支拿最新入口。每个 SW 版本只 activate 一次；
       * 标记防重复，任何一步失败都静默，绝不影响页面本身。 */
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((list) =>
        Promise.all(
          list.map((c) => {
            if (!c.navigate) return Promise.resolve(null);
            try {
              const u = new URL(c.url);
              if (u.searchParams.get('_sw') === 'v4b') return Promise.resolve(null);
              u.searchParams.set('_sw', 'v4b');
              return c.navigate(u.href).catch(() => null);
            } catch (err) {
              return Promise.resolve(null);
            }
          })
        )
      )
      .catch(() => {})
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;

  // 只处理 GET
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 跨域（云同步等）不拦，交给网络
  if (url.origin !== self.location.origin) return;

  // 页面导航：强制拿最新 index.html（启发式缓存之鉴）；断网时退回缓存里最后一份。
  // 2026-11-13 补：iOS 主屏 standalone 会把整页留在 WKWebView page cache，
  // 单靠 fetch(cache:'no-store') 压不住，必须在响应上明写 Cache-Control:no-store。
  // 同时把最新页面写进当前版本缓存，activate 清掉旧缓存后断网兜底依然在。
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (!res || !res.ok) return res;
          let out = res;
          try {
            const headers = new Headers(res.headers);
            // body 是解码后的字节，这两个头留着会让浏览器误判长度/编码
            headers.delete('content-encoding');
            headers.delete('content-length');
            headers.set('Cache-Control', 'no-store, no-cache, must-revalidate');
            headers.set('Pragma', 'no-cache');
            const source = res.clone();
            out = new Response(source.body, {
              status: res.status,
              statusText: res.statusText,
              headers,
            });
          } catch (err) {
            out = res; // 老 WebKit 不支持从流构造 Response 时，退回原始响应
          }
          const snapshot = out.clone();
          caches.open(CACHE).then((cache) => cache.put(req, snapshot)).catch(() => {});
          return out;
        })
        .catch(() =>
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
