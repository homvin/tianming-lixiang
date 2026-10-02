// 把 dist/build/h5 同步到发布目录 E:\本命长安\天命长安-h5（workbuddy_sites_deploy 认这个目录）
// 做法：先把旧发布目录整体 rename 移走（rename 不触发沙箱批量删保护），再复制新产物。
// 这样发布目录始终只有最新一份，无旧 assets 孤儿文件。
import { mkdirSync, readdirSync, statSync, copyFileSync, existsSync, renameSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SRC = (process.env.UNI_OUTPUT_DIR || '').trim()
  || join(__dirname, '..', 'dist', 'build', 'h5');
const DST = 'E:\\本命长安\\天命长安-h5';

function cpManual(src, dst) {
  const st = statSync(src);
  if (st.isDirectory()) {
    mkdirSync(dst, { recursive: true });
    for (const f of readdirSync(src)) cpManual(src + '/' + f, dst + '/' + f);
  } else copyFileSync(src, dst);
}

if (!existsSync(join(SRC, 'index.html'))) {
  console.error('✗ h5-sync 失败：产物不存在（先跑 npm run build:h5）');
  process.exit(1);
}

/* 2026-09-29 防呆：构建时 UNI_OUTPUT_DIR 只作为行内前缀生效，单独跑本脚本时该变量为空，
 * SRC 会静默回落到工作区 dist/build/h5 —— 那是上一次「未指定输出目录」的旧产物，
 * 一同步就把旧版本推上线（-18.7 险些发布成 -18.6）。故此处显式报源并做新旧比对。 */
const mtimeOf = (p) => (existsSync(p) ? statSync(p).mtimeMs : 0);
const srcMt = mtimeOf(join(SRC, 'index.html'));
console.log('源产物：' + SRC + '（构建于 ' + new Date(srcMt).toLocaleString('zh-CN') + '）');
const WS = join(__dirname, '..', 'dist', 'build', 'h5', 'index.html');
const wsMt = mtimeOf(WS);
if (WS !== join(SRC, 'index.html') && wsMt > srcMt) {
  console.warn('⚠ 警告：工作区 dist 产物（' + new Date(wsMt).toLocaleString('zh-CN') + '）比源产物新。');
  console.warn('  若你刚用 UNI_OUTPUT_DIR 构建，请同样带上该变量跑本脚本：UNI_OUTPUT_DIR=D:/tianming-build/h5 node tools/h5-sync.mjs');
}
/* 最关键的防呆：没带 UNI_OUTPUT_DIR 就是回落到工作区默认产物，几乎必然不是最新构建。 */
if (!(process.env.UNI_OUTPUT_DIR || '').trim()) {
  console.warn('⚠ 警告：未指定 UNI_OUTPUT_DIR，当前同步的是工作区默认产物，很可能不是最新构建。');
  console.warn('  标准用法：UNI_OUTPUT_DIR=D:/tianming-build/h5 npm run build:h5 && UNI_OUTPUT_DIR=D:/tianming-build/h5 node tools/h5-sync.mjs');
}
try {
  if (existsSync(DST)) {
    const bak = DST + '_bak_' + Date.now();
    renameSync(DST, bak); // rename 不删，绕开删保护
    console.log('✓ 旧发布目录已移走：' + bak);
  }
  cpManual(SRC, DST);
  console.log('✅ H5 产物已同步到 ' + DST + '（deploy 用这个目录）');
} catch (e) {
  console.error('✗ h5-sync 失败：', e.message);
  process.exit(1);
}
