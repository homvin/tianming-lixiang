/**
 * 大六壬「起一课」展示层校验
 *
 * 这一层守的是三件事：
 *   ① 展示层不能把引擎算对的课说错（三基线案串到视图里逐条对）；
 *   ② 给人看的话必须过合规（禁用词 / 吉凶语境 / 断言词），且只说课式、不判结果；
 *   ③ 分端口径：起课属课式展示，小程序端整块收着（与今日一课同一条规矩）。
 *
 * 引擎自身的回归在 verify-liuren-da.mjs（210 案对账），这里不重复。
 */

import { daKeView, keTiBase } from '../src/logic/liuren-da-view.js';
import { ZHI, TIAN_JIANG, GAN_JI, ZHI_IDX } from '../src/data/liuren-da-base.js';
import { KE_TI, KE_TI_NONE, JIANG_BAI, DA_SRC, DA_DISCLAIMER, DA_GUIDE, ZHI_JIANG } from '../src/data/liuren-da-copy.js';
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

const V1 = daKeView({ date: new Date(2026, 0, 1), gan: '己', zhi: '卯', yueJiang: '寅', zhanShi: '酉' });
const V2 = daKeView({ date: new Date(2026, 0, 1), gan: '戊', zhi: '申', yueJiang: '子', zhanShi: '申' });
const V3 = daKeView({ date: new Date(2026, 0, 1), gan: '癸', zhi: '丑', yueJiang: '辰', zhanShi: '辰' });

/* ---------------- 一、基线三案串到视图层 ---------------- */
head('一、基线三案（视图层）');
A(V1.ok && V1.chuan && V1.chuan.chu === '巳' && V1.chuan.zhong === '戌' && V1.chuan.mo === '卯',
  '案01 己卯日 寅将酉时 → 巳→戌→卯', V1.chuan && [V1.chuan.chu, V1.chuan.zhong, V1.chuan.mo].join('→'));
A(V1.keTi.name === '知一', '案01 课体「知一」（与原书课体一致）', V1.keTi.full);
A(V2.ok && V2.chuan && V2.chuan.chu === '辰' && V2.chuan.zhong === '申' && V2.chuan.mo === '子',
  '案02 戊申日 子将申时 → 辰→申→子', V2.chuan && [V2.chuan.chu, V2.chuan.zhong, V2.chuan.mo].join('→'));
A(V2.keTi.name === '元首', '案02 课体「元首」（上克下，原书标注一致）', V2.keTi.full);
// 案03 的课名是「元首（伏吟有克）」：前半截说的是初传怎么取（上克下），
// 括号里说的是盘式（伏吟）—— 伏吟即使有克，中末仍走三刑，不能掉进天盘顺推。
A(V3.ok && V3.chuan && V3.chuan.chu === '丑' && V3.chuan.zhong === '戌' && V3.chuan.mo === '未',
  '案03 癸丑日 辰将辰时 → 丑→戌→未（伏吟刑取）', V3.chuan && [V3.chuan.chu, V3.chuan.zhong, V3.chuan.mo].join('→'));
A(V3.keTi.full.indexOf('伏吟') >= 0, '案03 课名标出盘式「伏吟」', V3.keTi.full);
A(!!V3.keTi.extra && V3.keTi.extra.indexOf('三刑') >= 0, '案03 有盘式补注（中末走三刑）', V3.keTi.extra);
A(V1.head.yueJiang === '寅将功曹' && V1.head.zhanShi === '酉',
  '月将显示为支名而非索引（「4将天罡」这种鬼话不能再出现）', V1.head.yueJiang);
A(ZHI_JIANG[ZHI_IDX['辰']] === '天罡' && ZHI_JIANG[ZHI_IDX['亥']] === '登明',
  '十二月将名与支对应（子神后 … 亥登明）', ZHI_JIANG.join(''));

/* ---------------- 二、视图结构完整 ---------------- */
head('二、视图结构');
A(V1.pan.length === 12, '天地盘 12 位', String(V1.pan.length));
A(V1.siKe.length === 4 && V1.siKe.map((k) => k.name).join('') === '干上干阴支上支阴',
  '四课名目：干上 / 干阴 / 支上 / 支阴', V1.siKe.map((k) => k.name).join('、'));
A(V1.chuan.items.length === 3 && V1.chuan.items.map((c) => c.pos).join('') === '初传中传末传',
  '三传三项且名目齐全', V1.chuan.items.map((c) => c.pos + c.zhi).join(' '));
A(V1.pan.every((p) => p.tian === ZHI[(p.diIdx + V1.head.offset) % 12]),
  '天盘 = 地盘 + 天地盘差（offset=' + V1.head.offset + '）');
A(V1.siKe.every((k) => !!k.jiang && TIAN_JIANG.indexOf(k.jiang) >= 0),
  '四课上神皆乘天将', V1.siKe.map((k) => k.shang + '乘' + k.jiang).join('、'));
A(V1.chuan.items.every((c) => !!JIANG_BAI[c.jiang]), '三传天将皆有释义', V1.chuan.items.map((c) => c.jiang).join('、'));
A(V1.steps.length === 6, '演课六步', String(V1.steps.length));
A(V1.steps.every((s) => s.length > 8 && s.indexOf('undefined') < 0 && s.indexOf('NaN') < 0),
  '六步文案无 undefined / NaN');
A(V1.bai.indexOf('undefined') < 0 && V1.bai.indexOf('NaN') < 0, '白话文案无 undefined / NaN');
A(!!V1.keTi.yi && !!V1.keTi.jue && !!V1.keTi.src, '课体有「义 / 古诀 / 出处」三件套', V1.keTi.name);

/* ---------------- 三、天将布法自洽 ---------------- */
head('三、十二天将');
A(V1.tianJiang.list.length === 12 && new Set(V1.tianJiang.list.map((x) => x.jiang)).size === 12,
  '十二位天将各一、无重复');
A(V1.tianJiang.list.filter((x) => x.zhi === V1.tianJiang.gui)[0].jiang === '贵人',
  '贵人加临之宫所乘正是贵人', V1.tianJiang.gui);
// 第二口径交叉验证：引擎 tianJiang.jiang[i] 是「地盘第 i 位上所乘之将」，
// 展示层 pan[i].jiang 是「地盘第 i 位上那个天盘支所乘之将」—— 同一件事的两条算法。
// 两条对不上，说明有一边把天盘/地盘弄反了（这是布将最容易错的地方）。
A(V1.tianJiang.list.map((x) => x.jiang).join('') === V1.raw.tianJiang.jiang.join(''),
  '展示层布将与引擎布将逐位一致（' + (V1.tianJiang.shun ? '顺' : '逆') + '行）',
  V1.tianJiang.list.map((x) => x.zhi + x.jiang).join(' '));
// 顺逆再按口诀独立验一遍：贵人之后顺行则螣蛇在贵人的下一宫
const guIdx = ZHI_IDX[V1.tianJiang.gui];
const nextZhi = ZHI[(guIdx + (V1.tianJiang.shun ? 1 : 11)) % 12];
const nextJiang = V1.tianJiang.list.filter((x) => x.zhi === nextZhi)[0].jiang;
A(nextJiang === '螣蛇', '贵人次宫为螣蛇（顺逆方向对）', V1.tianJiang.gui + ' → ' + nextZhi + nextJiang);
A(['昼', '夜'].indexOf(V1.tianJiang.dayNight) >= 0 && V1.head.dayNight === V1.tianJiang.dayNight,
  '昼夜贵与占时一致', V1.head.shichen + ' → ' + V1.tianJiang.dayNight + '贵');

/* ---------------- 四、真实时刻覆盖率 ---------------- */
head('四、真实时刻覆盖率（2026 全年 × 十二时辰）');
let tot = 0;
let fail = 0;
let noChuan = 0;
const t0 = Date.now();
for (let d = 0; d < 366; d++) {
  const day = new Date(2026, 0, 1 + d, 12, 0, 0);
  for (let h = 0; h < 12; h++) {
    tot++;
    let v = null;
    try {
      v = daKeView({ date: day, zhanShi: h, lng: 120 });
    } catch (e) {
      fail++;
      continue;
    }
    if (!v || !v.ok) { fail++; continue; }
    if (!v.chuan) noChuan++;
    if (!v.chuan || !v.chuan.items || v.chuan.items.length !== 3) fail++;
  }
}
A(fail === 0, '全年 4392 个时刻全部起得出课、无一抛错', 'fail=' + fail + ' / ' + tot);
A(noChuan === 0, '全年 4392 个时刻全部排得出三传', '排不出=' + noChuan);

/* ---------------- 五、降级不抛 ---------------- */
head('五、异常输入降级');
let threw = 0;
try { daKeView({ date: new Date('bad'), lng: 120 }); } catch (e) { threw++; }
try { daKeView({ date: new Date(2026, 0, 1), zhanShi: 99, yueJiang: 'xx' }); } catch (e) { threw++; }
try { daKeView(null); } catch (e) { threw++; }
A(threw === 0, '非法输入不抛（页面不许白屏）', 'threw=' + threw);
const vBad = daKeView({ date: new Date(2026, 0, 1), zhanShi: 99, yueJiang: 'xx' });
A(!!vBad && (vBad.ok === false || !!vBad.chuan), '非法输入返回可判定的结果（ok=false 或仍成一课）',
  vBad && (vBad.ok ? '成课' : vBad.why));

/* ---------------- 六、合规与口径 ---------------- */
head('六、合规与口径');
const ALL_COPY = [
  Object.keys(KE_TI).map((k) => KE_TI[k].yi + KE_TI[k].jue + KE_TI[k].src).join('\n'),
  Object.keys(JIANG_BAI).map((k) => k + JIANG_BAI[k]).join('\n'),
  KE_TI_NONE.yi, DA_SRC, DA_DISCLAIMER, DA_GUIDE,
  V1.bai, V1.steps.join('\n'), V1.keTi.yi, V1.keTi.jue, V1.keTi.src,
].join('\n');
scan('起一课文案', ALL_COPY);
scan('起一课页面', R('src/pkg-tool/pages/ke/ke.vue'));

const ASSERT_WORDS = ['注定', '必定', '百分百', '一定', '必然', '必会', '肯定', '绝对'];
const hitAssert = ASSERT_WORDS.filter((w) => ALL_COPY.indexOf(w) >= 0);
A(hitAssert.length === 0, '零断言词（' + ASSERT_WORDS.join('/') + '）', hitAssert.join('、'));
const OUTCOME = ['测算', '起卦', '预测', '断定'];
const hitOutcome = OUTCOME.filter((w) => ALL_COPY.indexOf(w) >= 0 || R('src/pkg-tool/pages/ke/ke.vue').indexOf(w) >= 0);
A(hitOutcome.length === 0, '零「测算/起卦/预测/断定」字样', hitOutcome.join('、'));
A(DA_DISCLAIMER.indexOf('不据此断事') >= 0 && V1.disclaimer.indexOf('不据此断事') >= 0,
  '声明里写明「不据此断事」');
A(V1.bai.indexOf('吉') < 0 && V1.bai.indexOf('凶') < 0, '白话不落地吉凶字', '');

/* ---------------- 七、分端与接线 ---------------- */
head('七、分端口径与接线');
const KEV = R('src/pkg-tool/pages/ke/ke.vue');
const KEX = R('src/pkg-tool/pages/kex/kex.vue');
const PJ = R('src/pages.json');
const SCH = R('src/pkg-school/pages/school/school.vue');
const HOME = R('src/pages/home/home.vue');
const TODAY = R('src/components/liuren-today/liuren-today.vue');
const CM = R('src/data/copy-mode.js');
A(PJ.indexOf('pages/ke/ke') >= 0, 'pages.json 已注册起一课页');
A(KEV.indexOf('// #ifdef H5') >= 0 && /show\s*=\s*false/.test(KEV) && /show\s*=\s*true/.test(KEV),
  '起一课页：小程序端整块不渲染（条件编译）');
// 2026-10-02 分包改造：ke 页迁往 pkg-tool，跳转串随之变成 '/pkg-tool/pages/ke/ke'。
// 断言只关心「有没有跳到起一课页」，不关心它落在主包还是分包，故两种写法都认。
const KE_URL = /['"]\/(?:pkg-tool\/)?pages\/ke\/ke['"]/;
/* 2026-10-02 主人拍板：学本事页课下不再重复挂大六壬起课 —— 府邸观象屏的两件套、
 * 今日一课弹层都有了，再挂一处是同一个入口三个地方。课下只留案卷阁（它的唯一入口）。
 * 条件编译仍须在：案卷阁同属课式展示，小程序端一样不挂。 */
A(!KE_URL.test(SCH) && SCH.indexOf('// #ifdef H5') >= 0,
  '书院课下不再挂大六壬起课（观象屏 + 今日一课已有），课式入口仍守小程序端不挂');
A(SCH.indexOf('C_LIUREN') >= 0 && SCH.indexOf('pages/cases/cases') >= 0,
  '书院课下只留案卷阁，且只在六壬课下出现');
A(KE_URL.test(TODAY), '今日一课弹层可跳大六壬起课');

/* ---------------- 八、观象下的起课两件套（主人 2026-10-01 拍板：本命神卡下，先小后大） ---------------- */
head('八、观象入口（先小六壬、后大六壬）');
A(PJ.indexOf('pages/kex/kex') >= 0, 'pages.json 已注册小六壬起课页');
const guanBlock = HOME.slice(HOME.indexOf("cur === 'guan'"), HOME.indexOf("cur === 'yuan'"));
const iGod = guanBlock.indexOf('本 命 神');
const iXiao = guanBlock.indexOf('/pages/kex/kex');
const iDa = guanBlock.indexOf('/pages/ke/ke');
A(iGod >= 0 && iXiao > iGod, '小六壬入口摆在本命神卡下面', 'god=' + iGod + ' xiao=' + iXiao);
A(iXiao >= 0 && iDa > iXiao, '大六壬排在小六壬之后（先小后大）', 'xiao=' + iXiao + ' da=' + iDa);
A(iDa > 0 && guanBlock.slice(iXiao, iDa).indexOf('两人对照') < 0, '两件套紧挨着，中间不插别的卡');
/* 2026-10-04 阿达：观象两件套从「v-if="showKe"」升级为「template 条件编译整块剔除」。
 * 判据随之改：v-if 只挡渲染，两个标题的字面量照样躺在 home.wxml 里，拆包看得见。
 * 新判据 = 有 <!-- #ifdef H5 --> 包住 + 不再有 showKe 开关 + 标题取分端常量。 */
/* 注意：只认「定义/字段」形态（showKe: / showKe =），不能简单 indexOf('showKe') < 0 ——
 * 注释里提到它也会被命中，断言就永远绿不了。 */
A(HOME.indexOf('<!-- #ifdef H5 -->') >= 0 && !/showKe\s*[:=]/.test(HOME)
  && HOME.indexOf('KE_LABEL_XIAO') >= 0 && HOME.indexOf('KE_LABEL_DA') >= 0,
  '观象课式入口：小程序端整块剔除（template 条件编译，字面量亦不进包）');
/* 2026-11-16 分家：原「小六壬」起课页改名「江氏小六壬」，马前课另起独立入口。
 * 判据本意（三元分支、字面量不进 MP 包）不变，只把江氏抬头文案翻到新值。 */
A(CM.indexOf("OPEN_COPY ? '江氏小六壬 · 起课'") >= 0 && CM.indexOf("OPEN_COPY ? '大六壬 · 起课'") >= 0
  && CM.indexOf('KE_LABEL_MAQIAN') >= 0,
  '三件套抬头写成三元分支（两端各写一份 const 切不掉字面量，2026-10-04 实测）');
A(KEX.indexOf('// #ifdef H5') >= 0 && /show\s*=\s*false/.test(KEX) && /show\s*=\s*true/.test(KEX),
  '小六壬起课页：小程序端整块不渲染');
/* 2026-11-15 江氏改造：进页仍不自动起课、起一课仍是唯一入口，
 * 但引擎换成占事两转（报一个数取余 / 按今日农历日），旧三转与报三数一律不接。 */
A(KEX.indexOf('qiKeJiangByNum') >= 0 && KEX.indexOf('qiKeJiangToday') >= 0
  && KEX.indexOf('qiKeByNums') < 0 && KEX.indexOf('qiKeBySolar') < 0,
  '小六壬页只接江氏两转（报数取余 / 今日农历日），不接旧三转');
/* 2026-10-04 阿达：报数脚注搬去 copy-mode（KE_NUM_NOTE），页内只留插值。
 * 2026-11-15 江氏改造：脚注从「古法月日时三转」改成「日与时两转、末宫是原点不是答案」。 */
A(KEX.indexOf('KE_NUM_NOTE') >= 0 && CM.indexOf('占事以日与时两转落定') >= 0
  && CM.indexOf('末宫只是这一课站的位置') >= 0
  && CM.indexOf('古法以农历月、日、时起数') < 0,
  '报数脚注走分端常量，改为江氏两转口径（末宫是原点、不是答案）');
/* 掌上版真会看见的三处（兜底卡两页 + 弹窗两处）必须走中性词常量，不得写死 */
A(KEX.indexOf('KE_HOLD_XIAO') >= 0 && KEV.indexOf('KE_HOLD_DA') >= 0,
  '两页兜底卡走分端常量（MP 端真会渲染，不能写死「起课」）');
A(KEX.indexOf('KE_TOAST') >= 0 && KEV.indexOf('KE_TOAST') >= 0,
  '路径直达的弹窗走分端常量（MP 端真会弹出）');
A(KEV.indexOf('<!-- #ifdef H5 -->') >= 0 && KEX.indexOf('<!-- #ifdef H5 -->') >= 0,
  '两个课式页整块按端切（template 条件编译，不只是 v-if="show"）');
A(KEX.indexOf('stepsDesc') < 0, 'kex 页不得渲染 stepsDesc（{i,t} 数组渲染成文本会打出原始 JSON，2026-10-01 主人报过）');
A(R('src/logic/liuren.js').indexOf('stepsDesc') < 0, '小六壬返回结构不得再带 stepsDesc 数组字段（名字像字符串，谁接谁踩）');
const SCH_BACK = SCH.indexOf('reLaunch({ url: \'/pages/home/home\' })') >= 0 && SCH.indexOf('prev.route') >= 0;
A(SCH_BACK, '书院「回府邸」必须带兜底：上一页非府邸或深链直达时 reLaunch 回府邸（2026-10-01 主人报按钮失灵）');
A(KEX.indexOf('reLaunch({ url: \'/pages/home/home\' })') >= 0, 'kex「回府邸」同口径带 reLaunch 兜底');
scan('小六壬起课页', KEX);

console.log('\n----------------------------------------');
if (bad === 0) console.log('起一课验收全绿：' + n + ' 条断言');
else console.log('起一课验收有 ' + bad + ' 条未过（共 ' + n + ' 条）');
console.log('覆盖率扫描耗时 ' + (Date.now() - t0) + 'ms / ' + tot + ' 个时刻');
process.exit(bad === 0 ? 0 : 1);
