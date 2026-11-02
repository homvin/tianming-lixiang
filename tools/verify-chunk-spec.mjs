// 构建产物 chunk 命名校验（防回归）
//
// 背景（2026-11-01 线上事故，务必记牢）：
//   @tencent-ai/workbuddy-cloud-sdk 被 npm 提升（hoist）后，项目本地 node_modules 里是
//   指向「上级 node_modules」的软链。Rollup 按真实路径取 facadeModuleId，其 dirname 相对
//   项目根成为「../node_modules/...」。uni-app 的 chunkFileNames 把「/」全换成「-」，
//   于是共享 chunk 文件名形如「..-node_modules-@tencent-ai-...」。
//   该文件名能落盘，但跨 chunk 引用时 Rollup **不会补「./」前缀**（因为以「..」开头被当成
//   已相对的路径），产物里出现裸标识符「import "..-node_modules-..."」，浏览器直接报
//   “Failed to resolve module specifier”。首页 / 登录页经过 store/cloud 静态引入 SDK，
//   整段模块图解析失败 → uni 异步加载超时遮罩「连接服务器超时，点击屏幕重试」整页白屏。
//   另外当时还有一个「用时才动态 import SDK」的页面（现已下线），所以线上最初表现为
//   「有的页正常、有的页挂」，更容易被误判成网络抖动。
//
// 修法：vite.config.js 里的 sanitizeChunkSpecifier 插件，在 configResolved 中把 uni 的
//   chunkFileNames 包一层，把毒前缀「..-」换成「ext-」（字母开头），引用即变成正确的
//   「./ext-node_modules-...js」。
//
// 本脚本做两件事：① 静态断言修复还在；② 若构建产物存在，扫一遍有没有毒文件名 / 裸标识符。
import { readFileSync, readdirSync, existsSync, statSync } from 'fs';
import { join } from 'path';

const R = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
let n = 0, bad = 0;
const A = (cond, name) => { n++; if (!cond) { bad++; console.log('❌ ' + name); } else console.log('✅ ' + name); };

// ---------- ① 静态断言：修复机制必须在位 ----------
const vite = R('vite.config.js');
A(/function\s+sanitizeChunkSpecifier\s*\(/.test(vite), 'vite.config.js 有 sanitizeChunkSpecifier 插件');
A(/sanitizeChunkSpecifier\(\)/.test(vite), '插件已挂进 plugins（顺序在 uni() 之后，才能覆盖 uni 的 chunkFileNames）');
A(/configResolved/.test(vite), '走 configResolved 包装（此时 uni 的 chunkFileNames 已就位）');
A(/const\s+orig\s*=\s*out\.chunkFileNames/.test(vite), '先取到 uni 原本的 chunkFileNames 再包一层');
A(/'ext-'/.test(vite) && /\.\.\-/.test(vite) && /name\.replace\(/.test(vite), '把毒前缀「..-」换成字母开头的「ext-」');
A(/manualChunks\(id\)/.test(vite) && /@tencent-ai\/workbuddy-cloud-sdk/.test(vite), 'SDK 单独成 chunk（名 cloud-sdk，便于定位）');

// ---------- ② 产物扫描（有产物才扫，没产物不算红） ----------
const CANDIDATES = [
  'E:/本命长安/天命长安-h5/assets',
  join(new URL('../', import.meta.url).pathname.replace(/^\//, ''), 'dist/build/h5/assets'),
];
const dir = CANDIDATES.find((d) => existsSync(d) && statSync(d).isDirectory());

if (!dir) {
  console.log('\n（未找到 H5 构建产物目录，跳过产物扫描；静态断言已覆盖修复机制）');
} else {
  console.log('\n扫描产物目录：' + dir);
  const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
  A(files.length > 0, '产物里有 js chunk（' + files.length + ' 个）');

  const poisonName = files.filter((f) => f.startsWith('.') || f.startsWith('..'));
  A(poisonName.length === 0, '没有以「.」或「..」开头的 chunk 文件名' + (poisonName.length ? ' —— 发现：' + poisonName.join(', ') : ''));

  const poisonSpec = [];
  for (const f of files) {
    const s = readFileSync(join(dir, f), 'utf8');
    // 引号后紧跟「..-」即裸标识符风险（Rollup 漏补 ./ 的现场）
    if (/["']\.\.\-/.test(s)) poisonSpec.push(f);
  }
  A(poisonSpec.length === 0, '没有「..-」开头的裸模块标识符' + (poisonSpec.length ? ' —— 发现于：' + poisonSpec.join(', ') : ''));

  // SDK chunk 必须存在且以字母开头
  // 轻趣专区下线后，SDK 只剩 store/cloud 一个引用方，chunk 名直接是 cloud-sdk.*
  // （不再拼 ../node_modules 前缀）；早期则是 ext-node_modules-...-cloud-sdk.*。两种都认。
  const sdk = files.find((f) => f.includes('cloud-sdk'));
  A(!!sdk, '产物里有 SDK chunk（' + (sdk || '未找到') + '）');
  if (sdk) {
    A(/^[A-Za-z]/.test(sdk), 'SDK chunk 名以字母开头（不会触发 Rollup 漏补 ./ 的 bug）');
    // 真裸标识符的特征：引号后**直接**跟文件名（说明漏了 ./ 前缀）。
    // 注意 index 运行时里出现的是「"assets/ext-..."」预加载字符串，引号后跟的是 assets/，属正常，不能误伤。
    const bare = [];
    for (const f of files) {
      const s = readFileSync(join(dir, f), 'utf8');
      if (new RegExp('["\']' + sdk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(s)) bare.push(f);
    }
    A(bare.length === 0, '没有「引号后直接跟文件名」的裸引用（即都带了 ./ 或走 assets/ 路径）' + (bare.length ? ' —— 异常：' + bare.join(', ') : ''));
  }
}

console.log('\n===== 构建产物 chunk 校验 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
process.exit(bad === 0 ? 0 : 1);
