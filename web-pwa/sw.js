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
/* 2026-11-13 升 v5：iOS「添加到主屏幕」是独立 WKWebView 分区，与 Safari 不共享缓存。
 * v3 长期未变导致旧 CSS 被留住；v4 为了强制换版做了「响应重组 + 主动导航」，
 * 结果在 standalone 上把导航响应挂成无限等待（服务器超时）。
 * v5 定案：SW 只负责缓存带 hash 的静态资源 + 断网兜底，
 * 页面导航原样透传、不重组、不改写窗口地址；关键样式写在根 index.html 内联，
 * 不依赖任何带 hash 的 CSS chunk。 */
// 2026-11-14 曾 bump v6：当次改了小六壬「拆开看」深读卡（kex 分包 chunk 带 hash 会变，
// 但 SW 自身内容也变 → 客户端会重新 install 新 SW，activate 时清掉旧 cache 重新拉取，
// 避免 iOS 主屏独立 WKWebView 分区卡在旧版（v5 从 10-17 卡到 11-13 的教训）。
// 2026-11-15 发版 bump v7：小六壬换江氏一脉一期（起课引擎 + 起课页）上线。
// 2026-11-15 18:14 再 bump v8：v3.1「问的方向框架改造」上线 —— 该科专属分类断法、
// 第二层对象位、结果页结论前置；起课算法一字未动，只读法与结果页整块换过。
// 2026-11-15 20:01 再 bump v9：v4「转太极重贴」上线 —— 第二层不再覆盖主科用神，
// 改换看盘原点（taijiPalace）把六亲整盘重贴，主科原来那张名牌在重贴盘重新落宫；
// 七个非六亲类科第二层置灰。用神类别与专属断法表恒由主科定，60 组串味从 55 降到 0，
// 起课骨架一字未动。
// 2026-11-16 再 bump v10：马前课独立开课上线 —— 首页观象 tab 由一张卡变两张并列
// （江氏小六壬 / 马前课）；新增独立的三转引擎、六宫配表、9+1 分科读法、掌诀图与结果页，
// 打包出新的带 hash chunk。江氏侧零改动。SW 自身内容一变，客户端才会重新 install 并清旧
// cache，这是 iOS 主屏独立 WKWebView 分区能拿到新入口卡的前提。
// 2026-11-16 14:2x 再 bump v11：马前课分科一处显示名改词（主人拍板，只换显示层
// 两个字，内部代号与断法表未动）。改动极小，但 chunk 带 hash 会变，故照例 bump 一次。
// 2026-11-16 21:3x 再 bump v12：二十一日入口暂收（主人拍板，单一开关隐藏，
// 只动显示层、代码一行不删）。府邸底部由五格变四格、内嵌面板不渲染、独立页换中性兜底卡；
// chunk 带 hash 会变，故照例 bump 一次。
// 2026-11-18 15:0x 再 bump v13：电脑版流月横排「拉不动」修复上线 —— 鼠标环境放开
// 横向 6px 细滚动条（纵向仍隐藏、触屏不生效），chart 页 wheel 代理把纵向滚量转成
// 横排横滚、滚到头放行页面上下滚；App.vue / chart.vue 各一处显示层改动，算法零触碰。
// chunk 带 hash 会变，故照例 bump 一次。
// 2026-12-02 13:2x 再 bump v14：紫微斗数接入历象上线 —— 底栏中间格（原二十一日，
// 隐藏态由紫微顶上）新增完整排盘页，iztro 2.6.5 UMD 单文件进包（新增带 hash chunk
// pkg-tool-pages-ziwei-ziwei.*.js，约 493 KB，按需加载不影响首页）。免费开放、
// 优先复用命籍主位；package.json 零新增依赖，八字/六壬引擎未动。
// chunk 带 hash 会变，故照例 bump 一次。
// 2026-12-02 17:1x 再 bump v15：紫微排盘页补第五段白话解读 —— 新增独立语料模块
// ziwei-read.js（十四主星/辅星/十二宫/四化的口语化倾向语料，纯函数只读结构不出断语），
// 先报宫星坐标再翻人话；排盘引擎与命籍主位复用逻辑一字未动，MP 仍是兜底卡。
// chunk 带 hash 会变，故照例 bump 一次。
// 2026-12-04 11:0x 再 bump v16：紫微排盘页补分维度深度解读（主人盘预置）上线 ——
// 新增 ziwei-deep-owner.js 静态语料模块（源项目 13 维解读数据集 CC BY 4.0，署名使用），
// 仅主人盘（1987-11-11 子时女）显示 13 维 tab + 四段式正文，他人仍走白话解读；
// 健康/感情/子女/父母四维按红线整维软化，排盘引擎与命籍主位逻辑一字未动，MP 仍是兜底卡。
// chunk 带 hash 会变，故照例 bump 一次。
// 2026-12-08 10:2x 再 bump v17：开场录入页做减法 —— 去掉「你穿越回了长安」标题与
// 那段司天监开场故事卡，录入表单直接顶到页首；主按钮「入 监 学 习」改「进入」。
// 纯显示层文字增减，录入逻辑、落档规则、命籍主位复用一字未动，MP 同步改字。
// chunk 带 hash 会变，故照例 bump 一次。
// 只改这一行常量与上方说明，fetch 段沿用第四修定案：导航响应原样透传、
// 不重组、不改写窗口地址。SW 自身内容一变，客户端才会重新 install 并清旧 cache，
// 这是 iOS 主屏独立 WKWebView 分区能拿到新版的前提。
const CACHE = 'lixiang-v17';
// 离线兜底页在 CacheStorage 里的固定 key（不用 navigate Request 当 key）
const PAGE_KEY = '/__lixiang_last_page__';

self.addEventListener('install', (e) => {
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
      .catch(() => {})
  );
  /* 2026-11-13 第四修：撤掉上一版「SW 接管时强制 navigate 旧窗口」的自救。
   * iOS 主屏 standalone 对无用户手势的 clients.navigate 会挂起或拒绝，
   * 与页面内 controllerchange reload 并发时还会互相抢导航 —— 表现是「一直转圈 /
   * 服务器超时」。版本更新改由浏览器自身的冷启动加载 + 根 index.html 的
   * controllerchange 监听负责，SW 不再主动改写任何窗口地址。 */
});

self.addEventListener('fetch', (e) => {
  const req = e.request;

  // 只处理 GET
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // 跨域（云同步等）不拦，交给网络
  if (url.origin !== self.location.origin) return;

  // 页面导航：绕过 HTTP 缓存拿最新 index.html，但【绝不重构造响应】。
  // 2026-11-13 第四修（服务器超时 RCA）：上一版为了给响应加 Cache-Control，
  // 删掉 content-length / content-encoding 后构造新的流式响应对象重组。
  // iOS 主屏 WKWebView 对这种无长度的流式导航响应会一直等 body 结束，
  // 页面就卡在转圈直到报「服务器超时」；桌面 Edge 不复现，探针全绿也测不出。
  // 现在导航响应一律原样透传（含平台网关的 Set-Cookie），SW 只旁路存一份
  // 离线兜底；断网时再从缓存取。用固定字符串 key，避开 navigate Request
  // 作为 CacheStorage key 在 WebKit 上的兼容问题。
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((res) => {
          if (res && res.ok) {
            const snapshot = res.clone();
            caches.open(CACHE).then((cache) => cache.put(PAGE_KEY, snapshot)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches
            .open(CACHE)
            .then((cache) => cache.match(PAGE_KEY))
            .then((hit) => hit || Response.error())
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
