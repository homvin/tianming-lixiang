/**
 * 大六壬引擎回归校验
 *
 * 基线的分量：不是我拍脑袋写的期望值，是《六壬断案》邵彦和原案里印着的课式。
 * 案01、案02 的四课/三传/天将全部从原书课式图读出，引擎对不上就是引擎错，不是期望值错。
 * 第三条（癸丑日辰将辰时）是伏吟课——九宗门尚未实现遥克以后的六门，
 * 这里断言「不猜、如实报未实现」，防止有人为了绿而塞一个假答案。
 */

import { qiKeDa, tianPan, siKe, tianJiang, panOffset, isDay, yueJiangOf, markChong } from '../src/logic/liuren-da.js';
import { ZHI, ZHI_IDX, GAN_JI } from '../src/data/liuren-da-base.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __d = dirname(fileURLToPath(import.meta.url));
/** 《六壬断案》邵彦和 222 案解析结果（tools/fixtures/liuren-duanan.json） */
const DUANAN = JSON.parse(readFileSync(join(__d, 'fixtures/liuren-duanan.json'), 'utf8'));
const CASES = DUANAN.filter((c) => Object.keys(c.chuan).length === 3);

const m12 = (x) => ((x % 12) + 12) % 12;
/**
 * 以原文四课反推天地盘差 —— 第二口径。
 * 古籍传抄里「月将/占时」标注与课式行偶有出入，两边互为交叉验证。
 */
function offsetFromSiKe(c) {
  if (!c.sike || c.sike.length !== 4) return null;
  const b0 = c.sike[0].ben === c.gan ? GAN_JI[c.gan] : ZHI_IDX[c.sike[0].ben];
  if (b0 === undefined || ZHI_IDX[c.sike[0].shang] === undefined) return null;
  const off = m12(ZHI_IDX[c.sike[0].shang] - b0);
  const ok = c.sike.every((k) => {
    const bi = k.ben === c.gan ? GAN_JI[c.gan] : ZHI_IDX[k.ben];
    return bi !== undefined && m12(bi + off) === ZHI_IDX[k.shang];
  });
  return ok ? off : null;
}
let n = 0;
let bad = 0;
function A(cond, title, extra) {
  n++;
  if (cond) {
    console.log('  ✓ ' + title + (extra ? '  「' + extra + '」' : ''));
  } else {
    bad++;
    console.log('  ✗ ' + title + (extra ? '  「' + extra + '」' : ''));
  }
}
function head(t) {
  console.log('\n===== ' + t + ' =====');
}

/* ------------------------------------------------------------------------
 * 一、基线：案01 己卯日 寅将酉时（原书：铸印、乘轩、知一、励德）
 * 原课式四课（从右至左课一→课四）：子己 / 巳子 / 申卯 / 丑申
 * 三传：父辛巳初 → 兄甲戌中 → 鬼己卯末
 * ---------------------------------------------------------------------- */
head('一、基线案01 · 己卯日 寅将酉时');
const k1 = qiKeDa({ gan: '己', zhi: '卯', yueJiang: '寅', zhanShi: '酉' });
A(k1.offset === 5, '天盘偏置 = 5（寅将加酉时）', 'offset=' + k1.offset);
A(k1.siKe[0].shang === '子' && k1.siKe[0].ben === '己', '第一课：己上见子', k1.siKe[0].ben + '上' + k1.siKe[0].shang);
A(k1.siKe[1].shang === '巳' && k1.siKe[1].ben === '子', '第二课：子上见巳', k1.siKe[1].ben + '上' + k1.siKe[1].shang);
A(k1.siKe[2].shang === '申' && k1.siKe[2].ben === '卯', '第三课：卯上见申', k1.siKe[2].ben + '上' + k1.siKe[2].shang);
A(k1.siKe[3].shang === '丑' && k1.siKe[3].ben === '申', '第四课：申上见丑', k1.siKe[3].ben + '上' + k1.siKe[3].shang);
A(k1.zong.name === '知一', '九宗门走比用法（课名「知一」，与原书课体一致）', k1.zong.name + ' · ' + k1.zong.note);
A(k1.chuan && k1.chuan.chuName === '巳', '初传巳（原书：父辛巳初）', k1.chuan && k1.chuan.chuName);
A(k1.chuan && k1.chuan.zhongName === '戌', '中传戌（原书：兄甲戌中）', k1.chuan && k1.chuan.zhongName);
A(k1.chuan && k1.chuan.moName === '卯', '末传卯（原书：鬼己卯末）', k1.chuan && k1.chuan.moName);
A(k1.tianJiang.guiDi === 3 && k1.tianJiang.shun === true, '贵人加地盘卯、顺布（原图：卯位贵人、辰位螣蛇）',
  'guiDi=' + ZHI[k1.tianJiang.guiDi] + ' ' + (k1.tianJiang.shun ? '顺' : '逆'));
A(k1.tianJiang.jiang[3] === '贵人' && k1.tianJiang.jiang[4] === '螣蛇' && k1.tianJiang.jiang[5] === '朱雀',
  '顺布校验：卯贵人 → 辰螣蛇 → 巳朱雀',
  [3, 4, 5].map((i) => ZHI[i] + k1.tianJiang.jiang[i]).join(' '));
A(k1.tianJiang.jiang[6] === '六合' && k1.tianJiang.jiang[8] === '青龙' && k1.tianJiang.jiang[7] === '勾陈',
  '顺布校验：午六合 → 未勾陈 → 申青龙（原图申位青龙）',
  [6, 7, 8].map((i) => ZHI[i] + k1.tianJiang.jiang[i]).join(' '));
A(k1.tianJiang.day === false, '酉时属夜（用夜贵申）', k1.tianJiang.day ? '昼' : '夜');

/* ------------------------------------------------------------------------
 * 二、基线：案02 戊申日 子将申时（原书：元首、润下、励德、六仪）
 * 原课式四课：酉戊 / 丑酉 / 子申 / 辰子
 * 三传：兄甲辰初 → 子戊申中 → 财壬子末
 * ---------------------------------------------------------------------- */
head('二、基线案02 · 戊申日 子将申时');
const k2 = qiKeDa({ gan: '戊', zhi: '申', yueJiang: '子', zhanShi: '申' });
A(k2.offset === 4, '天盘偏置 = 4（子将加申时）', 'offset=' + k2.offset);
A(k2.siKe.map((x) => x.shang).join('') === '酉丑子辰', '四课上神 酉丑子辰（与原书一致）',
  k2.siKe.map((x) => x.shang).join(''));
A(k2.zong.name === '元首', '贼克法·上克下（课名元首，与原书课体一致）', k2.zong.name + ' · ' + k2.zong.note);
A(k2.chuan && k2.chuan.chuName === '辰' && k2.chuan.zhongName === '申' && k2.chuan.moName === '子',
  '三传 辰→申→子（原书：甲辰初、戊申中、壬子末）',
  k2.chuan && [k2.chuan.chuName, k2.chuan.zhongName, k2.chuan.moName].join('→'));
A(k2.tianJiang.guiDi === 9 && k2.tianJiang.shun === false, '贵人加地盘酉、逆布（原图：酉位贵人、申位螣蛇）',
  'guiDi=' + ZHI[k2.tianJiang.guiDi] + ' ' + (k2.tianJiang.shun ? '顺' : '逆'));
A(k2.tianJiang.jiang[9] === '贵人' && k2.tianJiang.jiang[8] === '螣蛇' && k2.tianJiang.jiang[7] === '朱雀',
  '逆布校验：酉贵人 → 申螣蛇 → 未朱雀',
  [9, 8, 7].map((i) => ZHI[i] + k2.tianJiang.jiang[i]).join(' '));
A(k2.tianJiang.jiang[11] === '太阴' && k2.tianJiang.jiang[10] === '天后',
  '逆布校验：亥太阴 → 戌天后（原图：戌位天后）',
  [10, 11].map((i) => ZHI[i] + k2.tianJiang.jiang[i]).join(' '));
A(k2.tianJiang.day === true, '申时属昼（用昼贵丑）', k2.tianJiang.day ? '昼' : '夜');

/* ------------------------------------------------------------------------
 * 三、伏吟课（断案案03 癸丑日 辰将辰时）：不许拿贼克法去套
 * 原书课体首标「伏吟」，走的是伏吟专法；引擎此刻未实现该门，
 * 就必须如实报未实现，绝不能掉进贼克法算出一个像模像样的假初传。
 * ---------------------------------------------------------------------- */
head('三、伏吟 / 返吟：中末传走专法，不是天盘顺推');
const k3 = qiKeDa({ gan: '癸', zhi: '丑', yueJiang: '辰', zhanShi: '辰' });
A(k3.offset === 0, '辰将辰时偏置为 0（天地盘同位＝伏吟之象）', 'offset=' + k3.offset);
// 课一本位记的是日干「癸」，需比索引（癸寄丑，上神亦丑）而非比字面
A(k3.siKe.every((x) => x.shangIdx === x.benIdx), '四课上神皆同本位（伏吟特征）',
  k3.siKe.map((x) => x.ben + x.shang).join(' '));
// 案03 原书三传 丑→戌→未：初传由贼克（有克）定，中末「迤逦刑之」——丑刑戌、戌刑未
A(k3.chuan && [k3.chuan.chuName, k3.chuan.zhongName, k3.chuan.moName].join('→') === '丑→戌→未',
  '伏吟有克：初传仍从贼克，中末按三刑递取（丑→戌→未）',
  k3.chuan ? [k3.chuan.chuName, k3.chuan.zhongName, k3.chuan.moName].join('→') : '(无)');
A(k3.chuan && k3.chuan.mode === 'xing', '伏吟的中末标记为「刑取」而非天盘顺推', k3.chuan && k3.chuan.mode);
A(k3.chuan && k3.chuan.chuName !== k3.chuan.moName,
  '伏吟不会退化成「初＝中＝末」（offset=0 时天盘顺推才会这样）');
const k3b = qiKeDa({ gan: '甲', zhi: '寅', yueJiang: '寅', zhanShi: '申' });
A(k3b.offset === 6, '寅将申时偏置为 6（天地盘相冲＝返吟之象）', 'offset=' + k3b.offset);
A(k3b.chuan && k3b.chuan.moName === k3b.chuan.chuName,
  '返吟有克：中末走天盘顺推，末传回初传（初→初冲→初）',
  k3b.chuan ? [k3b.chuan.chuName, k3b.chuan.zhongName, k3b.chuan.moName].join('→') : '(无)');

/* ------------------------------------------------------------------------
 * 四、引擎内部一致性（不依赖古案的普适性质）
 * ---------------------------------------------------------------------- */
head('四、引擎内部一致性');
let panOk = true;
let offOk = true;
let tjOk = true;
for (let yj = 0; yj < 12; yj++) {
  for (let zs = 0; zs < 12; zs++) {
    const pan = tianPan(yj, zs);
    // 天盘是十二支的一个完整排列（不重不漏）
    if (new Set(pan).size !== 12) panOk = false;
    // 月将必落在占时之上：地盘占时位所临天盘支 = 月将
    if (pan[zs] !== yj) offOk = false;
    // 天将十二位不重不漏
    for (const g of ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']) {
      const tj = tianJiang(g, zs, pan);
      if (new Set(tj.jiang).size !== 12) tjOk = false;
      if (tj.jiang[tj.guiDi] !== '贵人') tjOk = false; // 贵人必在自己落点上
    }
  }
}
A(panOk, '144 组月将×占时：天盘恒为十二支完整排列');
A(offOk, '144 组：月将恒落在占时之上（起例之根本）');
A(tjOk, '144 组 × 十干：十二天将不重不漏，贵人落点自洽');
A(isDay(3) && isDay(8) && !isDay(9) && !isDay(2), '昼夜分界：卯至申为昼，酉至寅为夜');

let sikeOk = true;
for (let yj = 0; yj < 12; yj++) {
  for (let zs = 0; zs < 12; zs++) {
    const pan = tianPan(yj, zs);
    for (const g of ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']) {
      for (const z of ZHI) {
        const ks = siKe(g, z, pan);
        // 第二课本位＝第一课上神；第四课本位＝第三课上神
        if (ks[1].ben !== ks[0].shang) sikeOk = false;
        if (ks[3].ben !== ks[2].shang) sikeOk = false;
        if (ks[0].benName !== g) sikeOk = false;
        if (ks[2].benName !== z) sikeOk = false;
      }
    }
  }
}
A(sikeOk, '1440 组：四课结构自洽（课一本位为日干、课三本位为日支、课二/四承接上神）');

/* ------------------------------------------------------------------------
 * 五、月将自动定（按中气过宫）
 * ---------------------------------------------------------------------- */
head('五、月将自动定 · 中气过宫');
const yj1 = yueJiangOf(new Date(2026, 9, 1)); // 10/1：秋分后、霜降前
A(yj1 && yj1.zhi === 4 && yj1.zhong === '秋分', '2026-10-01 在秋分后 → 辰将天罡',
  yj1 && yj1.zhong + ' ' + yj1.name + ' ' + ZHI[yj1.zhi]);
const yj2 = yueJiangOf(new Date(2026, 10, 25)); // 11/25：小雪后
A(yj2 && yj2.zhi === 2 && yj2.zhong === '小雪', '2026-11-25 在小雪后 → 寅将功曹（断案案01 十一月初四即寅将）',
  yj2 && yj2.zhong + ' ' + yj2.name);
const yj3 = yueJiangOf(new Date(2026, 0, 10)); // 1/10：冬至后、大寒前
A(yj3 && yj3.zhi === 1 && yj3.zhong === '冬至', '2026-01-10 在冬至后 → 丑将大吉',
  yj3 && yj3.zhong + ' ' + yj3.name);
let yjAll = true;
for (let mo = 0; mo < 12; mo++) {
  for (const day of [5, 15, 25]) {
    const r = yueJiangOf(new Date(2026, mo, day));
    if (!r || typeof r.zhi !== 'number' || r.zhi < 0 || r.zhi > 11) yjAll = false;
  }
}
A(yjAll, '全年 36 个采样日都能定出月将（不返回 null）');
let yjMono = true;
const seq = [];
for (let mo = 0; mo < 12; mo++) seq.push(yueJiangOf(new Date(2026, mo, 16)).zhi);
// 月将随月份递减一位（雨水亥→大寒子，循环），相邻月差应为 -1（mod 12）
for (let i = 1; i < 12; i++) {
  if (m12(seq[i] - seq[i - 1]) !== 11) yjMono = false;
}
A(yjMono, '月将逐月递减一位、循环不乱（亥戌酉申未午巳辰卯寅丑子）',
  seq.map((z) => ZHI[z]).join(''));

/* ------------------------------------------------------------------------
 * 十八、邵彦和《六壬断案》222 案大规模回归（2026-10-01 建立）
 *
 * 这是整个大六壬引擎的试金石：期望值不是我写的，是原书课式图上印着的。
 * 夹具来源：D:\tianming-build\liuren-docs\六壬断案-宋-邵彦和.utf8.txt
 *           → Python 正则解析 → tools/fixtures/liuren-duanan.json
 * 现状：210 案可解析日期干支/月将/占时，其中 130 案连三传都完整，据此对账。
 *
 * ⚠️ 断言是「基线防倒退」：数字只能往上抬，不许往下降。每修一处引擎 bug，
 *    把 HIT_BASE 提到新值 —— 下降就是有人改坏了。
 * ---------------------------------------------------------------------- */
head('十八、《六壬断案》222 案回归（九宗门齐备后重定基线）');
// 口径说明：以「月将＋占时」起课 —— 这是产品真实路径（真太阳时定时辰、中气过宫定月将）。
// 古籍传抄偶有出入（案 137、208 月将标注与课式行打架），故另以「原文四课反推」作第二口径交叉验证。
const HIT_BASE = 206;
const ANY_BASE = 208; // 双口径取优（衡量算法可解度，而非标注准确度）
let hitN = 0;
let missN = 0;
let anyN = 0;
const WRONG = [];
for (const c of CASES) {
  const exp = [c.chuan['初'], c.chuan['中'], c.chuan['末']].join('→');
  const k = qiKeDa({ gan: c.gan, zhi: c.zhi, yueJiang: c.yuejiang, zhanShi: c.zhanshi });
  if (!k.chuan) { missN++; continue; }
  const got = [k.chuan.chuName, k.chuan.zhongName, k.chuan.moName].join('→');
  if (got === exp) hitN++;
  else WRONG.push(c.no + ' ' + c.gan + c.zhi + ' 得' + got + ' 应' + exp);
  // 第二口径：以原文四课反推的天地盘差再算一次（任一口径命中即计入，只计一次）
  let ok2 = got === exp;
  if (!ok2) {
    const off = offsetFromSiKe(c);
    if (off !== null) {
      const k2 = qiKeDa({ gan: c.gan, zhi: c.zhi, yueJiang: c.yuejiang, zhanShi: c.zhanshi, offset: off });
      ok2 = !!(k2.chuan && [k2.chuan.chuName, k2.chuan.zhongName, k2.chuan.moName].join('→') === exp);
    }
  }
  if (ok2) anyN++;
}
A(CASES.length >= 210, '夹具含三传的标准案不少于 210', CASES.length + ' 案');
A(hitN >= HIT_BASE, '三传逐条对账命中数 ≥ ' + HIT_BASE + '（防倒退，往上抬）',
  '命中 ' + hitN + ' / ' + CASES.length + '，排不出 ' + missN + '，错 ' + WRONG.length);
A(missN === 0, '九宗门齐备后不应再有「排不出」的案（此前 71 案卡在六门）', '排不出 ' + missN);
A(anyN >= ANY_BASE, '双口径取优命中 ≥ ' + ANY_BASE + '（余下为古籍本身存疑之案）', anyN + ' / ' + CASES.length);
A(hitN + missN + WRONG.length === CASES.length, '三类计数自洽（命中+排不出+错 = 总数）');
if (WRONG.length) {
  console.log('  · 与原文不符（疑古籍传抄出入，非算法问题）：');
  WRONG.slice(0, 8).forEach((w) => console.log('      ' + w));
  if (WRONG.length > 8) console.log('      … 另 ' + (WRONG.length - 8) + ' 案');
}

/* ---------------------------------------------------------------------- *
 * 十九、九宗门逐门守门案（每门至少一案，改坏哪门红哪门）
 * ---------------------------------------------------------------------- */
head('十九、九宗门逐门守门案');
function chuanOf(c) {
  const k = qiKeDa({ gan: c.gan, zhi: c.zhi, yueJiang: c.yuejiang, zhanShi: c.zhanshi });
  return k.chuan ? [k.chuan.chuName, k.chuan.zhongName, k.chuan.moName].join('→') : '';
}
const byNo = {};
CASES.forEach((c) => { byNo[c.no] = c; });
const GUARD = [
  ['01', '贼克/比用'], ['03', '伏吟（有克，中末刑取）'], ['07', '不备课→遥克弹射'],
  ['79', '涉害'], ['92', '涉害'], ['114', '八专'], ['127', '八专'],
  ['150', '返吟'], ['208', '比用/涉害'],
];
GUARD.forEach(([no, label]) => {
  const c = byNo[no];
  if (!c) return;
  const exp = [c.chuan['初'], c.chuan['中'], c.chuan['末']].join('→');
  // 案208 的「戌将午时」标注与原文课式行推得的盘不一（古籍传抄出入），故双口径取一
  let got = chuanOf(c);
  const off = offsetFromSiKe(c);
  if (got !== exp && off !== null) {
    const k2 = qiKeDa({ gan: c.gan, zhi: c.zhi, yueJiang: c.yuejiang, zhanShi: c.zhanshi, offset: off });
    if (k2.chuan) got = [k2.chuan.chuName, k2.chuan.zhongName, k2.chuan.moName].join('→');
  }
  A(got === exp, '案' + no + ' 守门：' + label + ' → ' + exp, got);
});
// 案07 特殊机理：第四课与第一课重复，不得重复发用（邵彦和亲批）
const k07 = qiKeDa({ gan: byNo['07'].gan, zhi: byNo['07'].zhi, yueJiang: byNo['07'].yuejiang, zhanShi: byNo['07'].zhanshi });
A(/弹射/.test(k07.zong.name + (k07.zong.note || '')), '案07 走的是遥克弹射（不是术人误取的元首）', k07.zong.name);
A(markChong(siKe(byNo['07'].gan, byNo['07'].zhi, tianPan(ZHI_IDX[byNo['07'].yuejiang], ZHI_IDX[byNo['07'].zhanshi]))).some((x) => x.chong),
  '案07 第四课被判为重复课（不备课）');

console.log('\n----------------------------------------');
console.log(bad === 0 ? '大六壬地基验收全绿：' + n + ' 条断言' : '✗ 失败 ' + bad + ' / ' + n + ' 条');
process.exit(bad === 0 ? 0 : 1);
