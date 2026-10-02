// 把 dist/build/mp-weixin 同步到纯英文路径 E:\tianming-mp
// 背景：微信开发者工具的导入文件框对中文路径（E:\本命长安\…）可能列不出内容（看着是空的），
//      所以小程序产物统一镜像一份 ASCII 路径，开发者工具一律导入 E:\tianming-mp。
// 用法：node tools/mp-sync.mjs （已挂到 npm run build:mp 的 postbuild，编译完自动跑）
// 实现：纯 fs 手动递归复制（本机 Node22 的 cpSync 会硬崩，且沙箱里起不了子进程，勿改 spawn/robocopy）
// 注意：只做「增量覆盖复制」，不再整目录 rmSync 清空——本机 E:\tianming-mp 动辄 100+ 文件，
//       触发沙箱批量删保护（>50 需人工确认）会卡死 postbuild。-18 起未删页面/未改名模块，覆盖即干净。
import { mkdirSync, readdirSync, statSync, copyFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SRC = (process.env.UNI_OUTPUT_DIR || '').trim()
  || join(__dirname, '..', 'dist', 'build', 'mp-weixin');
// 双落点：① E:\tianming-mp（ASCII 路径镜像，开发者工具推荐导入）；② 工作区默认输出目录
// （-18.1 教训：构建产物被 UNI_OUTPUT_DIR 指到 D 盘后，只刷了镜像，工作区 dist 里留了旧版，
//   开发者工具若指向旧目录就会跑旧码——两处都刷，杜绝"一份新一份旧"）
const DSTS = ['E:\\tianming-mp', join(__dirname, '..', 'dist', 'build', 'mp-weixin')];

function cpManual(src, dst) {
  const st = statSync(src);
  if (st.isDirectory()) {
    mkdirSync(dst, { recursive: true });
    for (const f of readdirSync(src)) cpManual(src + '/' + f, dst + '/' + f);
  } else copyFileSync(src, dst);
}

if (!existsSync(join(SRC, 'app.json'))) {
  console.error('✗ mp-sync 失败：产物不存在（先跑 npm run build:mp）');
  process.exit(1);
}
try {
  // 增量覆盖复制：不清空整目录（绕开沙箱批量删保护；-18 未删页面，无孤儿文件风险）
  for (const DST of DSTS) {
    cpManual(SRC, DST);
    console.log('✅ 小程序产物已同步到 ' + DST);
  }
  console.log('（微信开发者工具：导入任一目录后点「编译」刷新）');
} catch (e) {
  console.error('✗ mp-sync 失败：', e.message);
  process.exit(1);
}
