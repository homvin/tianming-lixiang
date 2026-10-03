// 编译前生成版本戳 src/data/app-ver.js（2026-10-03 建）
//
// 背景：APP_VER 原先写死在 App.vue 里（'2026.09.30-19.7'），靠人肉「发布时末位 +1」，
// 三天没动就成了撒谎的版本号——主人看到页脚旧号，以为跑的是旧包（其实线上早就是新的）。
// 现在每次 build:h5 / build:mp 前自动重写这个文件，页脚永远说实话。
//
// ⚠️ src/data/app-ver.js 是**生成文件**，勿手改；它提交进 git，是为了
//    万一哪端编译前没跑 stamp 也能拿到上一次的值（import 不悬空）。
// ⚠️ Node 跑 verify 时条件编译不生效——本文件无条件编译，两端共用一份，安全。

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(root, 'src/data/app-ver.js');

const d = new Date();
const pad = (x) => (x < 10 ? '0' + x : '' + x);
const ver = d.getFullYear()
  + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate())
  + '-' + pad(d.getHours()) + pad(d.getMinutes());

const body = `// ⚠️ 本文件由 tools/stamp-ver.mjs 在编译前自动生成，勿手改。
// 每次编译都会重写——控制台「[历象] 启动 ver」与入监页页脚显示的就是它，
// 号没变 = 跑的是旧包（真机白屏排查第一眼）。
export const APP_VER = '${ver}';
`;

writeFileSync(OUT, body, 'utf8');
console.log('[stamp-ver] APP_VER = ' + ver);
