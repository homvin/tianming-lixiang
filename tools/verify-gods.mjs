// 本命神资产（神像图 + 封号）验收
//
// 守两条主人拍板的规矩（2026-09-29）：
//   ① 神像图只在 H5 / App 打包，小程序走纯样式的「云纹神位牌」——12 张约 917KB，占主包一半
//   ② 本命神名字不再挂日主五行尾缀（「灵宝天尊·甲木」→「灵宝天尊」）
// 这些都是**哨兵性**的：一旦有人把图塞回小程序依赖链、或把五行写回神名，这里立刻报红。

import { existsSync, readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { godOf, GUARD, ZHI_PIN, GOD_CDN, godStageOf, godReact, GOD_STAGES, GOD_REACT } from '../src/logic/chart-view.js';
import { makeScan } from './_ban.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const ROOT = join(HERE, '..');
const R = (p) => join(ROOT, p);

let n = 0;
let bad = 0;
function head(t) { console.log('\n===== ' + t + ' ====='); }
function A(cond, msg, extra) {
  n += 1;
  if (!cond) { bad += 1; console.log('✗ ' + msg + (extra === undefined ? '' : '  → ' + extra)); }
}
const scan = makeScan(A);

const read = (p) => (existsSync(R(p)) ? readFileSync(R(p), 'utf8') : '');
const cvSrc = read('src/logic/chart-view.js');
const homeSrc = read('src/pages/home/home.vue');
const viteSrc = read('vite.config.js');

/* ---------- 1. 封号：不带日主五行 ---------- */
head('本命神封号');
const mk = (zhi, gan) => ({ pillars: [{ gz: [gan || '甲', zhi] }], dayGan: gan || '甲' });
const SHEN = Object.keys(GUARD);
A(SHEN.length === 12, '十二守护神齐备', SHEN.length);

const names = [];
for (const zhi of SHEN) {
  const g = godOf(mk(zhi));
  names.push(g.name);
  A(g.name === GUARD[zhi], zhi + ' 封号就是守护神尊号', g.name);
  A(!/[·•]/.test(g.name), zhi + ' 封号不含「·」分隔的尾缀', g.name);
  A(!/[甲乙丙丁戊己庚辛壬癸][木火土金水]/.test(g.name), zhi + ' 封号不含日主干支与五行', g.name);
  A(g.name.length >= 3 && g.name.length <= 7, zhi + ' 封号长度适合神位牌排版', g.name.length);
  scan(zhi + ' 封号', g.name);
}
for (const gan of ['甲', '癸', '壬', '丙']) {
  const g = godOf(mk('子', gan));
  A(g.name === '真武大帝', '日主换成' + gan + '，封号不变（不含' + gan + '）', g.name);
}
A(new Set(names).size === 12, '十二封号互不重复', new Set(names).size);
const emptyGod = godOf({ pillars: [] });
A(typeof emptyGod.name === 'string', '空盘神名为字符串（页面有兜底文案）', JSON.stringify(emptyGod.name));
A(emptyGod.name === '', '空盘神名为空串 → 页面走「本命神」兜底', JSON.stringify(emptyGod.name));

/* ---------- 2. 神像：只在 H5 / App 打进包 ---------- */
head('神像图 · 包体策略');
// 图放在 assets/ 而非 static/ —— static 会被 uni 全量拷进每一个平台，assets 默认都不拷
const godDir = R('src/assets/gods');
A(existsSync(godDir), '神像目录在 src/assets/gods（不在 static 里，才不会被全端打包）');

const strayDir = R('src/static/gods');
const stray = existsSync(strayDir) ? readdirSync(strayDir).filter((f) => /\.png$/.test(f)) : [];
A(stray.length === 0, 'src/static/gods 里不能有神像图（放这儿会进小程序包）', stray.join(','));

const files = existsSync(godDir) ? readdirSync(godDir).filter((f) => /\.png$/.test(f)) : [];
A(files.length === 12, '十二张神像图在位', files.length);

let total = 0;
for (const zhi of SHEN) {
  const pin = ZHI_PIN[zhi];
  const f = join(godDir, pin + '.png');
  A(existsSync(f), zhi + ' 有对应图 ' + pin + '.png');
  if (existsSync(f)) total += statSync(f).size;
}
const totalKb = Math.round(total / 1024);
console.log('神像总量：' + totalKb + 'KB / 12 张');
A(totalKb < 1024, '神像总量控制在 1MB 内（H5 首屏友好）', totalKb + 'KB');

/* 关键：本地图路径必须被 #ifndef MP-WEIXIN 包住 —— 小程序端不能引用包内图 */
const ifndef = cvSrc.indexOf('#ifndef MP-WEIXIN');
A(ifndef > 0, 'chart-view 有 #ifndef MP-WEIXIN 分支（H5/App 才用包内图）');
A(/\/static\/gods\//.test(cvSrc), '存在包内图路径（给 H5/App 用）');
const gdBlk = cvSrc.slice(cvSrc.indexOf('export function godImgOf'));
A(gdBlk.indexOf('#ifndef MP-WEIXIN') < gdBlk.indexOf('/static/gods/'),
  'godImgOf 里：先声明 #ifndef 再写包内路径（顺序不能反）');
A(typeof GOD_CDN === 'string', 'GOD_CDN 远程底座常量存在（留空即走神位牌）', JSON.stringify(GOD_CDN));
A(GOD_CDN === '' || /^https:\/\//.test(GOD_CDN), 'GOD_CDN 要么留空要么是 https 地址', GOD_CDN);

/* ---------- 3. 页面：小程序端整块不留图位（2026-09-29 主人拍板，云纹神位牌方案作废） ---------- */
head('小程序端布局');
A(!/godtablet/.test(homeSrc), '云纹神位牌已整体移除');
A(!/\.gt-/.test(homeSrc), '神位牌样式已清干净');
const mpStart = homeSrc.indexOf('#ifndef MP-WEIXIN');
const mpEnd = homeSrc.indexOf('#endif', mpStart);
A(mpStart > 0 && mpEnd > mpStart, '模板里有非小程序专属分支');
const h5OnlyBlk = homeSrc.slice(mpStart, mpEnd);
A(h5OnlyBlk.indexOf('godframe') >= 0 && h5OnlyBlk.indexOf('<image') >= 0, '神像图框只在非小程序分支渲染');
const mpTpl = homeSrc.replace(h5OnlyBlk, '');
A(!/godframe/.test(mpTpl.slice(0, mpTpl.indexOf('<style'))), '小程序模板里没有图框（整块去掉，不是藏起来）');
A(/ god\.name \|\| '本命神'/.test(homeSrc), '神名空盘有兜底');
A(/守护神由出生年支而定/.test(homeSrc), '底部文案已同步（不再写「日主五行入封号」）');
A(!/日主五行入封号/.test(homeSrc), '旧文案「日主五行入封号」已清除');

/* ---------- 4. 构建：剔除动作只在小程序端发生 ---------- */
head('构建投放（按平台，不删除）');
A(/gods-assets/.test(viteSrc), 'vite 插件 gods-assets 已注册');
A(/godsAssets\(\)/.test(viteSrc), '插件已挂到 plugins（没挂等于没写）');
A(/src\/assets\/gods/.test(viteSrc), '图源在 src/assets/gods');
A(/process\.env\.UNI_PLATFORM/.test(viteSrc), '按平台变量判定投放端');
A(/=== 'mp-weixin'/.test(viteSrc) && /platform === 'mp-weixin'\)[\s\S]{0,120}return/.test(viteSrc), "小程序端提前 return，一张图也不投");
A(/copyFileSync/.test(viteSrc), 'H5/App 走拷贝投放');
A(!/unlinkSync|rmSync|rmdirSync/.test(viteSrc), '全程不做删除（避免触发批量删除保护，也更安全）');
A(/configureServer/.test(viteSrc), 'dev 预览也能看到神像（中间件把路径指到 assets）');

/* ---------- 5. 灵泉 → 本命神成长阶 ---------- */
head('灵泉 · 本命神成长');
A(Array.isArray(GOD_STAGES) && GOD_STAGES.length >= 5, '成长阶至少 5 阶', (GOD_STAGES || []).length);
A(GOD_STAGES[0].at === 0, '首阶从 0 灵泉起（无灵泉也能显示）', GOD_STAGES[0].at);
// 阈值单调递增
let mono = true;
for (let k = 1; k < GOD_STAGES.length; k++) if (GOD_STAGES[k].at <= GOD_STAGES[k - 1].at) mono = false;
A(mono, '各阶阈值严格递增（否则进度条会倒退）');
// 边界：0 / 跨阶 / 满阶
const s0 = godStageOf(0);
A(s0.i === 0 && s0.pct === 0 && !s0.maxed, '0 灵泉 → 首阶、进度 0', JSON.stringify(s0));
const s1 = godStageOf(8);
A(s1.i === 1 && s1.pct === 0, '恰达阈值 8 → 进阶且进度归零', JSON.stringify(s1));
const sMid = godStageOf(14);
A(sMid.i === 1 && sMid.pct === Math.round(((14 - 8) / (20 - 8)) * 100), '中段进度计算正确', JSON.stringify(sMid));
const sTop = godStageOf(99999);
A(sTop.maxed && sTop.pct === 100, '溢出阈值 → 满阶、进度 100', JSON.stringify(sTop));
A(typeof godReact(0) === 'string' && godReact(0).length > 0, '沉眠阶也有反应台词');
A(typeof godReact(6) === 'string' && godReact(99) === godReact(GOD_REACT.length - 1), '反应台词按阶取、越界兜底');

console.log('\n===== 合计 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
process.exit(bad === 0 ? 0 : 1);
