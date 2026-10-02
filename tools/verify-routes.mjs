/**
 * verify-routes —— 页面跳转路径守卫（2026-10-02 立，为 H5 / 小程序双端协作而建）
 *
 * 为什么需要它：
 *   小程序端**没有** H5 那层编译期路径映射兜底 —— 源码里写错一个路径，
 *   H5 侥幸能跑通（路由表被映射成 /pages/xxx），小程序端直接「页面不存在」白屏，
 *   而编译时**不报任何错**。这是最容易漏网、也最伤人的一类问题。
 *
 * 查三件事：
 *   ① 源码里所有 navigateTo / redirectTo / reLaunch / switchTab 的目标路径，
 *      必须在 pages.json 里有注册（含 H5 别名口径）。
 *   ② 不得再出现 /pkg-tool/pkg-tool/pages/xxx 这类「双 root」写法
 *      （H5 侥幸可用，小程序端必白屏）。
 *   ③ pages.json 里注册的每个页面，磁盘上必须有对应的 .vue 文件。
 *
 * 用法：node tools/verify-routes.mjs
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

let pass = 0;
const fails = [];
function A(cond, msg, extra) {
  if (cond) { pass++; return true; }
  fails.push(msg + (extra ? '  →  ' + extra : ''));
  return false;
}

/* ---------------- 一、收集合法路由 ---------------- */
const pagesJson = JSON.parse(readFileSync(join(ROOT, 'src/pages.json'), 'utf8'));
const routes = new Set();
(pagesJson.pages || []).forEach((p) => routes.add('/' + p.path));
(pagesJson.subPackages || []).forEach((sp) => {
  (sp.pages || []).forEach((p) => routes.add('/' + sp.root + '/' + p.path));
});

// H5 编译期会把 /pkg-xxx/pages/y 映射成 /pages/y，故两种口径都算「有注册」
const aliases = new Set();
routes.forEach((r) => {
  const m = r.match(/^\/(pkg-[a-z-]+)\/(pages\/.+)$/);
  if (m) aliases.add('/' + m[2]);
});
const legal = new Set([...routes, ...aliases]);

A(routes.size > 0, 'pages.json 至少注册了一个页面', '实际 ' + routes.size);

/* ---------------- 二、扫源码里的跳转 ---------------- */
const files = [];
(function walk(d) {
  for (const f of readdirSync(d)) {
    if (f === 'node_modules' || f === 'dist' || f === '.git') continue;
    const p = join(d, f);
    const s = statSync(p);
    if (s.isDirectory()) walk(p);
    else if (/\.(vue|js)$/.test(f)) files.push(p);
  }
})(join(ROOT, 'src'));

const NAV_RE = /navigateTo|redirectTo|reLaunch|switchTab/;
const URL_RE = /url:\s*['"`]\s*([^'"`]+)/;

const used = new Set();
const unregistered = [];
const doubleRoot = [];
const badQuery = [];

for (const f of files) {
  const lines = readFileSync(f, 'utf8').split('\n');
  lines.forEach((ln, i) => {
    if (!NAV_RE.test(ln)) return;
    const m = ln.match(URL_RE);
    if (!m) return;
    const raw = m[1].trim();

    // 双 root 写法：/pkg-tool/pkg-tool/pages/xxx
    if (/\/(pkg-[a-z-]+)\/\1\//.test(raw)) {
      doubleRoot.push(rel(f) + ':' + (i + 1) + '  ' + raw);
      return;
    }

    let u = raw.split('?')[0];
    if (!u.startsWith('/')) return;      // 动态拼接（变量开头）无法静态校验，跳过
    used.add(u);

    if (!legal.has(u)) unregistered.push(rel(f) + ':' + (i + 1) + '  →  ' + u);

    // 畸形 query：字面量以裸 '?' 结尾且后面没有拼接（会真的请求 /xxx? 这种怪 URL）。
    // ⚠️ 只管字面量 —— 形如 '/ke/ke?' + qs 的拼接写法，运行时由 qs 兜底，
    //    静态扫不到 qs 是否为空，别误报（cases.vue 的照案起课就是这一类）。
    const isLiteral = !/['"`]\s*\+/.test(ln.slice(ln.indexOf(m[0])));
    if (isLiteral && /\?$/.test(u) && !/\?[a-zA-Z_]+=/.test(raw)) {
      badQuery.push(rel(f) + ':' + (i + 1) + '  ' + raw);
    }
  });
}

function rel(p) { return p.replace(ROOT, '').replace(/^[/\\]/, '').replace(/\\/g, '/'); }

A(unregistered.length === 0,
  '所有跳转路径都在 pages.json 里有注册（小程序端找不到页会白屏，编译不报错）',
  unregistered.slice(0, 3).join(' | '));

A(doubleRoot.length === 0,
  '不得出现 /pkg-x/pkg-x/pages/... 双 root 写法（H5 侥幸可用，小程序端必白屏）',
  doubleRoot.slice(0, 3).join(' | '));

A(badQuery.length === 0, '跳转 query 必须写成 ?key=value 形式',
  badQuery.slice(0, 2).join(' | '));

// 留一条兜底：源码里确实抓到了跳转（防脚本自己写错、静默放行）
A(used.size > 0, '扫描器确实抓到了跳转路径（防脚本失效静默放行）', '抓到 ' + used.size + ' 条');

/* ---------------- 三、注册的页面必须有 .vue 文件 ---------------- */
const missing = [];
routes.forEach((r) => {
  // 分包路由 /pkg-tool/pages/ke/ke → src/pkg-tool/pages/ke/ke.vue
  const rel2 = (r.startsWith('/pkg-') ? r.slice(1) : r.slice(1)).replace(/^\//, '');
  const p = join(ROOT, 'src', rel2 + '.vue');
  if (!existsSync(p)) missing.push(rel2);
});
A(missing.length === 0, 'pages.json 里注册的页面都有对应的 .vue 文件',
  missing.slice(0, 3).join(' | '));

/* ---------------- 四、新增页面必须带 root ---------------- */
// 主包只有 4 页，其余都在分包；新页若漏了 root，小程序会当主包页找，找不到
const mainPack = (pagesJson.pages || []).map((p) => '/' + p.path);
const mainLimit = 4;
A(mainPack.length <= mainLimit,
  '主包页面数不超过 ' + mainLimit + '（其余应在分包，控制主包体积）',
  '实际 ' + mainPack.length);

/* ---------------- 汇总 ---------------- */
const total = pass + fails.length;
console.log('\n[verify-routes] 路由守卫：' + total + ' 条，过 ' + pass + '，未过 ' + fails.length);
console.log('  合法路由 ' + routes.size + '（含 H5 别名 ' + aliases.size + '），源码跳转 ' + used.size + ' 条');
if (fails.length) {
  fails.forEach((f) => console.log('  ✗ ' + f));
  process.exit(1);
}
console.log('  ✅ 全绿\n');
