/**
 * 案卷阁（《六壬断案》206 案）校验
 *
 * 这一层守四件事：
 *   ① 对账 —— 每一案都拿原书的日干支 / 月将 / 占时现算一遍，三传必须与原书合得上。
 *      这是案卷阁的命根子：学生照案自排，排不出邵公那一课，整个案卷阁就是假的。
 *   ② 只列课式 —— 不复述原书断语，不替古人断事（断语多涉人事，不是我们该替它说的话）。
 *   ③ 原书 26 条校勘批注（他人姓名 / 生辰 / 年龄）一律不落页面 —— 只记条数。
 *   ④ 分端口径：案卷属课式展示，小程序端整块收着（与起课页同一条规矩）。
 *
 * 引擎自身的回归在 verify-liuren-da.mjs，这里只管案卷这一层。
 */

import {
  CASE_LIST, caseTotal, caseSrc, keTiIndex, zongIndex, ganIndex,
  filterCases, caseView, panView, keQueryOf, ktNorm, zongBase, findCase,
} from '../src/logic/duanan.js';
import { DUANAN_CASES } from '../src/data/liuren-duanan-cases.js';
import { makeScan } from './_ban.mjs';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __d = dirname(fileURLToPath(import.meta.url));
const R = (p) => readFileSync(join(__d, '..', p), 'utf8');
const scan = makeScan(A);

let n = 0;
let bad = 0;
function A(cond, title, extra) {
  n++;
  if (cond) console.log('  ✓ ' + title + (extra ? '  「' + extra + '」' : ''));
  else { bad++; console.log('  ✗ ' + title + (extra ? '  「' + extra + '」' : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }

/* ---------------- 一、案源本身 ---------------- */
head('一、案源');
A(caseTotal() === 206, '案卷共 206 案', String(caseTotal()));
A((DUANAN_CASES || []).length === 206, '案源数组条数与 caseTotal 一致');
// ⚠️ 原书案 141 名下有两课（古籍编号不改），所以「案号」不唯一 —— 唯一性由 key 承担。
//    早年若拿案号当 key，第二条永远翻不到、列表还会因重复 key 渲染异常。
const NOS = (DUANAN_CASES || []).map((c) => String(c.no));
const dupNos = NOS.filter((x, i) => NOS.indexOf(x) !== i);
A(dupNos.length === 1 && dupNos[0] === '141', '撞号只有案 141 一处（原书同号两课，古籍编号不改）', dupNos.join(','));
const KEYS = CASE_LIST.map((c) => c.key);
A(new Set(KEYS).size === 206, '每案都有唯一 key（撞号案各自可翻）', '唯一 ' + new Set(KEYS).size);
const C141A = caseView('141-1');
const C141B = caseView('141-2');
A(C141A && C141B && C141A.dayGZ !== C141B.dayGZ, '案 141 两课都能翻到，且是两课',
  C141A && C141B ? C141A.dayGZ + ' / ' + C141B.dayGZ : '');
A(C141A && C141B && C141A.match && C141B.match, '案 141 两课三传都与原书对得上');
A(filterCases({ q: '141' }).total === 2, '案 141 两课都能在列表里列出来', String(filterCases({ q: '141' }).total));
A(caseSrc().indexOf('六壬断案') >= 0 && caseSrc().indexOf('邵彦和') >= 0, '出处写明《六壬断案》邵彦和', caseSrc());
A((DUANAN_CASES || []).every((c) => c.gan && c.zhi && c.yj && c.zs && c.chu && c.zhong && c.mo),
  '每案日干支 / 月将 / 占时 / 三传俱全');

/* ---------------- 二、全案对账（命根子） ---------------- */
head('二、全案对账：引擎 vs 原书三传');
let mismatch = [];
let noChuan = 0;
let noSiKe = 0;
let noJiang = 0;
(DUANAN_CASES || []).forEach((c) => {
  const v = caseView(c.no);
  if (!v) { mismatch.push('案' + c.no + ' 打不开'); return; }
  if (!v.match) mismatch.push('案' + c.no + ' 原书' + v.chuanDoc.join('>') + ' vs 引擎' + v.chuan.join('>'));
  if (v.chuan.length !== 3) noChuan++;
  if (v.siKe.length !== 4) noSiKe++;
  if (!v.tj || !v.tj.jiang || v.tj.jiang.length !== 12) noJiang++;
});
A(mismatch.length === 0, '206 案三传与原书全部对得上', mismatch.slice(0, 3).join('；') || '零出入');
A(noChuan === 0, '每案都排得出三传', '缺 ' + noChuan);
A(noSiKe === 0, '每案都排得出四课', '缺 ' + noSiKe);
A(noJiang === 0, '每案十二天将布全', '缺 ' + noJiang);

/* ---------------- 三、三条基线案逐条核 ---------------- */
head('三、基线三案（案卷视图）');
const C1 = caseView('01');
A(C1 && C1.dayGZ === '己卯' && C1.yj === '寅' && C1.zs === '酉', '案01 己卯日 寅将酉时', C1 && C1.dayGZ + ' ' + C1.yj + '将' + C1.zs + '时');
A(C1 && C1.chuan.join('>') === '巳>戌>卯', '案01 三传 巳→戌→卯', C1 && C1.chuan.join('>'));
A(C1 && C1.siKe.map((k) => k.shang).join('') === '子巳申丑', '案01 四课上神 子/巳/申/丑', C1 && C1.siKe.map((k) => k.shang + '加' + k.ben).join(' '));
A(C1 && C1.zongBase === '知一', '案01 宗门「知一」', C1 && C1.zong);
const C2 = caseView('02');
A(C2 && C2.chuan.join('>') === '辰>申>子' && C2.zongBase === '元首', '案02 辰→申→子 · 元首', C2 && C2.chuan.join('>') + ' ' + C2.zongBase);
const C3 = caseView('03');
A(C3 && C3.chuan.join('>') === '丑>戌>未', '案03（伏吟有克）三传 丑→戌→未', C3 && C3.chuan.join('>'));
A(C1 && C1.zongYi.length > 0 && C1.zongSrc.length > 0, '宗门带释义与出处', C1 && C1.zongSrc);
A(C1 && C1.chuanJiang.length === 3 && C1.chuanJiang.every((j) => !!j), '三传各乘一位天将', C1 && C1.chuanJiang.join('/'));
A(C1 && C1.siKe.every((k) => !!k.jiang), '四课各乘一位天将', C1 && C1.siKe.map((k) => k.jiang).join('/'));
A(panView(C1).length === 12 && panView(C1)[0].di === '子', '天地盘十二宫自子起', panView(C1).slice(0, 3).map((p) => p.di + '上' + p.tian).join(' '));
// ⚠️ qiKeDa 的 pan 是索引数组，不转支名就会渲染成「子上 11」—— 2026-10-02 案卷阁首测中招
const ZHI_SET = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
A(panView(C1).every((p) => ZHI_SET.indexOf(p.tian) >= 0), '天盘那一格必须是地支名，不能是数字索引',
  panView(C1).slice(0, 4).map((p) => p.di + '上' + p.tian).join(' '));
const TIAN_JIANG = ['贵人', '螣蛇', '朱雀', '六合', '勾陈', '青龙', '天空', '白虎', '太常', '玄武', '太阴', '天后'];
A(panView(C1).every((p) => TIAN_JIANG.indexOf(p.jiang) >= 0), '天地盘每宫都要标出所乘之将（天将按地盘布）',
  panView(C1).slice(0, 4).map((p) => p.di + ':' + p.jiang).join(' '));
// 案01 寅将酉时：月将寅临地盘酉 —— 天盘酉位当是寅
const PAN01 = panView(C1);
A(PAN01[ZHI_SET.indexOf('酉')].tian === '寅', '案01「寅将加酉时」：地盘酉上临寅（月将加占时）',
  '酉上' + PAN01[ZHI_SET.indexOf('酉')].tian);

/* ---------------- 三之二、与起课页对账（取将口径必须同源） ---------------- */
// 案卷页与起课页是同一套课式的两个看法：三传、四课、天地盘所乘之将必须逐一相同。
// ⚠️ 2026-10-02 首测就是这里翻的车 —— 案卷页把天盘支当地盘宫索引取将（少了减盘差），
//    同一起课案卷页说「巳乘朱雀」、起课页说「巳乘玄武」，而 verify 全绿照样放行。
head('三之二、与起课页对账');
const daKeView = (await import('../src/logic/liuren-da-view.js')).daKeView;
let jDiff = 0;
let jDiffSample = '';
const SAMPLE = ['01', '02', '03', '07', '28', '31', '60', '99', '141', '141-2', '200', '222'];
SAMPLE.forEach((no) => {
  const v = caseView(no);
  if (!v) { jDiff++; return; }
  const vk = daKeView({ date: new Date(2026, 0, 1), gan: v.gan, zhi: v.zhi, yueJiang: v.yj, zhanShi: v.zs });
  if (!vk || !vk.ok || !vk.chuan) { jDiff++; return; }
  // 三传
  const a1 = vk.chuan.items.map((x) => x.jiang).join(',');
  const b1 = v.chuanJiang.join(',');
  // 四课
  const a2 = (vk.siKe || []).map((x) => x.jiang).join(',');
  const b2 = v.siKe.map((x) => x.jiang).join(',');
  // 天地盘
  const a3 = (vk.pan || []).map((x) => x.jiang).join(',');
  const b3 = panView(v).map((x) => x.jiang).join(',');
  if (a1 !== b1 || a2 !== b2 || a3 !== b3) {
    jDiff++;
    if (!jDiffSample) jDiffSample = '案' + no + ' 三传[' + b1 + ' vs ' + a1 + '] 四课[' + b2 + ' vs ' + a2 + ']';
  }
});
A(jDiff === 0, '抽 12 案：三传 / 四课 / 天地盘所乘之将与起课页逐一相同', jDiffSample || '零出入');
const VK1 = daKeView({ date: new Date(2026, 0, 1), gan: '己', zhi: '卯', yueJiang: '寅', zhanShi: '酉' });
A(VK1 && VK1.chuan && VK1.chuan.items[0].jiang === C1.chuanJiang[0],
  '案01 初传巳所乘之将两边一致', VK1 && VK1.chuan.items[0].jiang + ' / ' + C1.chuanJiang[0]);

/* ---------------- 四、案号取值 ---------------- */
head('四、案号取值');
const BY1 = findCase(1);
const BY01 = findCase('01');
A(BY1 && BY01 && BY1.no === BY01.no, '数字 1 与字串 "01" 取到同一案（案号是定长串，URL 传来的常是数字）',
  BY1 && BY1.no);
A(findCase('222') && findCase(222), '最大案号 222 取得到');
A(findCase(999) === null, '没这个案号时返回 null 而不是报错');
A(caseView(999) === null, 'caseView 对不存在的案号返回 null（页面有兜底，不许白屏）');

/* ---------------- 五、索引与检索 ---------------- */
head('五、索引与检索');
const KT = keTiIndex();
A(KT.length > 40, '课体榜条目数合理（原书课体名近百）', String(KT.length));
const NOT_KT = ['占官职', '占终身', '未交春', '戊申年占', '天鬼；正月在酉'];
let dirty = KT.filter((x) => NOT_KT.indexOf(x.name) >= 0);
A(dirty.length === 0, '非课体的原书批注不得混进课体榜', dirty.map((x) => x.name).join(','));
let shortBad = KT.filter((x) => !(x.name.length >= 2 && x.name.length <= 4 && /^[一-龥]+$/.test(x.name)));
A(shortBad.length === 0, '课体榜里没有长句（长句＝批注）', shortBad.slice(0, 3).map((x) => x.name).join(','));
A(KT.every((x) => x.name === ktNorm(x.name)), '课体榜已归到规范名（异体不重复列）');
A(ktNorm('渉害') === '涉害' && ktNorm('反吟') === '返吟' && ktNorm('昂星') === '昴星',
  '异体归并：渉害→涉害 / 反吟→返吟 / 昂星→昴星');

const ZONG = zongIndex();
A(ZONG.length >= 9 && ZONG.length <= 12, '宗门榜覆盖九宗门（含井栏等变体）', ZONG.map((x) => x.name + ':' + x.n).join(' '));
const zongSum = ZONG.reduce((s, x) => s + x.n, 0);
A(zongSum === 206, '宗门榜案数合计 = 206', String(zongSum));
const GAN = ganIndex();
A(GAN.length === 10, '日干榜十干全列', GAN.map((x) => x.name).join(''));
const ganSum = GAN.reduce((s, x) => s + x.n, 0);
A(ganSum === 206, '日干榜案数合计 = 206', String(ganSum));

A(filterCases({}).total === 206, '不筛时得全库');
A(filterCases({ zong: '伏吟' }).total === 9, '按宗门筛：伏吟 9 案', String(filterCases({ zong: '伏吟' }).total));
A(filterCases({ gan: '甲' }).total === 22, '按日干筛：甲日 22 案', String(filterCases({ gan: '甲' }).total));
A(filterCases({ kt: '铸印' }).total > 0, '按课体筛：铸印有案', String(filterCases({ kt: '铸印' }).total));
A(filterCases({ kt: '渉害' }).total === filterCases({ kt: '涉害' }).total,
  '异体课体名筛出同一批案', String(filterCases({ kt: '涉害' }).total));
A(filterCases({ q: '己卯' }).total > 0, '搜索日干支「己卯」有结果', String(filterCases({ q: '己卯' }).total));
A(filterCases({ q: '01' }).total > 0, '搜索案号「01」有结果');
A(filterCases({ q: '巳戌卯' }).total > 0, '搜索三传「巳戌卯」有结果', String(filterCases({ q: '巳戌卯' }).total));

// 分页不重不漏：翻完全部页码，案号集合应与筛选结果一致
const all = filterCases({ gan: '甲', size: 1000 }).list.map((c) => c.no);
let paged = [];
for (let p = 0; p < 10; p++) paged = paged.concat(filterCases({ gan: '甲', page: p, size: 5 }).list.map((c) => c.no));
A(paged.length === 22 && new Set(paged).size === 22 && paged.every((x) => all.indexOf(x) >= 0),
  '分页不重不漏（甲日 22 案，每页 5 条翻完）', '收得 ' + new Set(paged).size);

/* ---------------- 六、只列课式，不录批注 ---------------- */
head('六、只列课式 · 不录原书批注');
// 原书 keti 里混着 26 条校勘批注，全是他人姓名 / 生辰 / 年龄，一律不许落页面
const NOTES = [];
(DUANAN_CASES || []).forEach((c) => {
  (c.keti || []).forEach((t) => {
    if (!(t.length >= 2 && t.length <= 4 && /^[一-龥]+$/.test(t))) NOTES.push(t);
  });
});
A(NOTES.length > 0, '案源里确有原书批注（本层才有得拦）', String(NOTES.length));
const caseVue = R('src/pkg-tool/pages/cases/cases.vue');
const duananJs = R('src/logic/duanan.js');
// 只看页面（caseView 的返回结构另有断言守着）。索引层的 KT_NOT 排除表必然含这些词，
// 那是配置不是渲染 —— 故这里剥掉注释后只查 cases.vue。
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').split('\n').map((l) => l.replace(/\/\/.*$/, '')).join('\n');
let leaked = NOTES.filter((t) => strip(caseVue).indexOf(t) >= 0);
A(leaked.length === 0, '批注原文不得出现在案卷页（涉他人姓名生辰）', leaked.slice(0, 2).join('；'));
let noteInView = 0;
(DUANAN_CASES || []).forEach((c) => {
  const v = caseView(c.no);
  if (!v) return;
  const s = JSON.stringify(v);
  if (NOTES.some((t) => s.indexOf(t) >= 0)) noteInView++;
});
A(noteInView === 0, 'caseView 的返回结构里不含任何批注原文', '命中 ' + noteInView);
const C7 = caseView('07');
A(C7 && C7.noteN > 0, '案07 记着「原书另有批注 N 条」（只记条数，不落文字）', C7 && String(C7.noteN));
A(caseVue.indexOf('涉他人姓名生辰，此处不录') >= 0, '页面上写明了为何不录批注');

/* ---------------- 七、照案起课 ---------------- */
head('七、照案起课');
const Q1 = keQueryOf('01');
A(Q1.indexOf('from=case') >= 0 && Q1.indexOf('gan=') >= 0 && Q1.indexOf('zhi=') >= 0
  && Q1.indexOf('yj=') >= 0 && Q1.indexOf('zs=') >= 0 && Q1.indexOf('no=') >= 0,
  '起课 query 带齐 from/gan/zhi/yj/zs/no', Q1);
A(decodeURIComponent(Q1).indexOf('gan=己') >= 0 && decodeURIComponent(Q1).indexOf('zhi=卯') >= 0,
  '案01 灌进去的是己卯日', Q1);
const KE = R('src/pkg-tool/pages/ke/ke.vue');
A(KE.indexOf("o.from === 'case'") >= 0 || KE.indexOf('from === \'case\'') >= 0, '起课页认 from=case（照案模式）');
A(KE.indexOf('this.lock') >= 0 && KE.indexOf('opt.gan') >= 0 && KE.indexOf('opt.zhi') >= 0,
  '起课页把案面日干支压过「今天」（否则起的是今日之课，不是邵公那一课）');
A(KE.indexOf('ZHI_IDX') >= 0, '起课页按支名换算月将 / 占时索引');
A(KE.indexOf('回 案 卷') >= 0, '照案起课的底按钮回案卷，不把人送去六壬堂');
// 照案模式下不该还摆着「前一日 / 后一日」（日干支已锁，翻日子没意义）
A(KE.indexOf('v-if="view && !lock"') >= 0, '照案模式隐藏「改日子」把手');

/* ---------------- 八、接线 ---------------- */
head('八、接线');
const PJ = JSON.parse(R('src/pages.json'));
const sub = (PJ.subPackages || []).filter((s) => s.root === 'pkg-tool')[0] || { pages: [] };
const inTool = (sub.pages || []).some((p) => p.path === 'pages/cases/cases');
A(inTool, '案卷阁路由挂在 pkg-tool 分包（与起课页同包）');
A(!(PJ.pages || []).some((p) => p.path === 'pages/cases/cases'), '案卷阁不在主包（主包只放府邸 / 命盘 / 登录 / 开屏）');
const HOME = R('src/pages/home/home.vue');
// uni 分包页面的官方写法是 /<root>/<path>（单 root）。
// 全项目另有一批 /pkg-tool/pkg-tool/... 的双 root 旧写法（H5 编译时会被映射成 /pages/... 侥幸可用，
// 小程序端则找不到页）—— 案卷阁是新页，不跟着走那条老路。
A(HOME.indexOf('/pkg-tool/pages/cases/cases') < 0, '观象屏不挂案卷阁（观象是起课测算区，案卷是学习资料，归书院）');
A(HOME.indexOf('pkg-tool/pkg-tool/pages/cases') < 0, '入口不得写成双 root（小程序端会找不到页）');
const SCH = R('src/pkg-school/pages/school/school.vue');
A(SCH.indexOf('/pkg-tool/pages/cases/cases') >= 0, '书院六壬课下挂案卷阁入口');
A(SCH.indexOf('pkg-tool/pkg-tool/pages/cases') < 0, '书院入口同口径，不写双 root');
A(SCH.indexOf('cid === C_LIUREN') >= 0, '案卷阁只在六壬课下出现（案是六壬的案）');
A(caseVue.indexOf('showKe') < 0 && caseVue.indexOf('let show = false') >= 0, '案卷页自带 H5 开关（不复用府邸的 showKe）');
A(caseVue.indexOf('// #ifdef H5') >= 0, '案卷页有条件编译，小程序端收着');
A(caseVue.indexOf('reLaunch({ url: \'/pages/home/home\' })') >= 0, '案卷页「回府邸」带 reLaunch 兜底（深链直达不会卡住）');

/* ---------------- 九、合规 ---------------- */
head('九、合规');
scan('案卷阁页面', caseVue);
scan('案卷索引层', duananJs);

console.log('\n----------------------------------------');
if (bad === 0) console.log('案卷阁验收全绿：' + n + ' 条断言');
else console.log('案卷阁验收有 ' + bad + ' 条未过（共 ' + n + ' 条）');
process.exit(bad === 0 ? 0 : 1);
