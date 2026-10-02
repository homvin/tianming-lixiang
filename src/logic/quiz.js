// ⚠️ 自动生成的核心段 + 手写外壳，请勿手改「依赖区」以外的内容。源：../prototype-src.html
// 出题引擎：参数化题工厂 QF / 动态命题 genStep / 题库构建 buildPool / 抽题 pickQuestions
// 设计：整层零 UI 依赖。Node 可直接 import 跑断言（tools/verify-step2.mjs）
import CORPUS from '../data/corpus.js';
import { CURRICULUM } from '../data/curriculum.js';
import { C_LIUREN, C_BAZI } from '../data/course-ids.js';
import { buildPoolLiuren } from './quiz-liuren.js';
import { buildPoolLiurenDa } from './quiz-liuren-da.js';
import { computeChart } from '../engine/esm/bazi.js';
import { GAN5, ZHI5, GAN, ZHI, NAYIN } from '../engine/esm/bazi.js';

/* ---------- 进度注入：由业务层调用 attachProgress 挂上来 ---------- */
let PROG = { seen: {}, pan: {} };
let SAVE = () => {};
export function attachProgress(p, saveFn) {
  if (p) PROG = p;
  if (typeof saveFn === 'function') SAVE = saveFn;
}

/* ---------- 依赖区（自动补齐） ---------- */

/* 题池兜底：某课考点空间不足时用基础题补足到 need 题，保证每课都够刷不重样 */
function fillPool(pool, need) {
  const fb = ['wxRel', 'ganWx', 'zhiWx', 'shiCalc', 'wxSheng', 'wxKe', 'zhiSx', 'jiaziNext', 'shiName',
    'wxXing', 'wxChainSheng', 'wxChainKe', 'ganIdx', 'zhiMonth', 'wxShengMe', 'wxKeMe', 'concept'];
  const out = pool.slice();
  const have = {};
  out.forEach((t) => { have[t.q + '||' + t.ans] = 1; });
  for (let i = 0; i < fb.length && out.length < need; i++) {
    let add = [];
    try { add = paramQ(fb[i], 12) || []; } catch (e) { add = []; }
    add.forEach((t) => {
      if (out.length >= need) return;
      if (!t || !t.q || !t.opts || t.opts.indexOf(t.ans) < 0) return;
      const k = t.q + '||' + t.ans;
      if (have[k]) return;
      have[k] = 1;
      out.push(t);
    });
  }
  return out;
}

// 天干地支：内核导出的是字符串，展开成数组备用
const GAN_A = [...GAN], ZHI_A = [...ZHI];
// 十二生肖（出题「这位客人的生肖」用）
const BEAST = { 子:'鼠', 丑:'牛', 寅:'虎', 卯:'兔', 辰:'龙', 巳:'蛇', 午:'马', 未:'羊', 申:'猴', 酉:'鸡', 戌:'狗', 亥:'猪' };
// 随机客人的素材：姓氏、排行、身份、开场白、经度
const SURN = ['崔','卢','郑','王','李','杜','白','裴','柳','韩','韦','高'];
const RANK = ['一','三','五','七','八','九','十一','十六','十八'];
const IDS = ['进京赶考的书生','西市卖香料的胡商','教坊的琵琶乐师','绣坊的绣娘','军府的年轻旅帅','洛中来的粮商','太学里的学生','曲江游园的仕女'];
const SAYS = ['先生，家里长辈非说我命里缺点什么，我想知道到底缺什么。','我把生辰誊在命籍上了，请您细细讲给我听。','我不识字的，先生教我认一认可好？','听闻司天监的博士能从盘里看出人的底色，特来请教。'];
const CITIES = [116.41, 119.23, 121.47, 113.26, 108.94, 114.31];

const rnd = a => a[Math.floor(Math.random() * a.length)];

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

function mkGuest() {
  const gender = ri(0, 1);
  const name = rnd(SURN) + rnd(RANK) + (gender === 0 ? '娘' : '郎');
  const y = ri(1940, 2010), m = ri(1, 12), d = ri(1, 28);
  const time = Math.random() < 0.08 ? null : String(ri(0,23)).padStart(2,'0') + ':' + rnd(['00','10','20','30','40','50']);
  const r = computeChart({ name, gender, y, m, d, time, longitude: rnd(CITIES), sect: 2 });
  return { r, gender, name, id: rnd(IDS), say: rnd(SAYS),
    meta: (gender === 0 ? '女' : '男') + ' · ' + y + ' 年生' + (time ? ' ' + time : ' · 时辰未知') };
}

/* ---------- 核心段（自原型搬运） ---------- */
const WXS = ['木','火','土','金','水'];
const SHENG = { 木:'火', 火:'土', 土:'金', 金:'水', 水:'木' };  // 生我循环：X 生 SHENG[X]
const SHENG_ME = { 木:'水', 火:'木', 土:'火', 金:'土', 水:'金' }; // 谁生 X
const KE_ME = { 木:'金', 火:'水', 土:'木', 金:'火', 水:'土' };    // 谁克 X
const SHISHEN = ['比肩','劫财','食神','伤官','偏财','正财','七杀','正官','偏印','正印'];
function mkOpts(pool, ans, n) {
  const o = [ans];
  const p = [];   // 干扰项去重，避免随机抽到重复项时死循环
  (pool || []).forEach(x => { if (x !== ans && x != null && x !== '' && p.indexOf(x) < 0) p.push(x); });
  let guard = 0;
  while (o.length < n && p.length && guard++ < 200) { const x = rnd(p); if (o.indexOf(x) < 0) o.push(x); }
  return o.sort(() => Math.random() - .5);
}
const ZHI_MONTH = { 寅:'正月', 卯:'二月', 辰:'三月', 巳:'四月', 午:'五月', 未:'六月',
  申:'七月', 酉:'八月', 戌:'九月', 亥:'十月', 子:'十一月', 丑:'腊月' };

/* ---------- 考点分级（2026-09-29 题库加厚：数量已达标，短板在题型质量） ----------
 * 主人红线：测验题必须经过真正推理判断，禁止照搬图表型（「哪个字是年支」这类读盘即得）。
 * 据此给 35 个考点分级，供配方编排与 verify-pool 审计共用：
 *   L1 查表／记忆 —— 读盘或背记即得，不需推理（压占比）
 *   L2 一步推理   —— 一次关系换算（生克／十神／藏干／纳音）
 *   L3 两步推理   —— 先判旺衰病药、再定用神喜忌（本课核心，提高占比）
 */
export const KEY_LV = {
  // L1
  柱: 1, zishi: 1, year: 1, sx: 1, gan5: 1, dmYy: 1, ling5: 1, lingZhi: 1,
  yearZhi: 1, hourZhi: 1, zhi5Year: 1, ganCount: 1, missing: 1, nayinYear: 1, ling: 1, hour: 1,
  // L2
  gan: 2, day: 2, month: 2, wx: 2, shi: 2, ssYear: 2, ssHour: 2, cang: 2, cangLing: 2, wux: 2, nayin: 2,
  // L3
  wang: 3, yong: 3, tiao: 3, bing: 3, xiang: 3, xi: 3, ji: 3, fan: 3,
  // L3（2026-09-29 新增变体：同一核心考点的多种问法，避免提高占比变成重复题）
  wangWhy: 3, yongWhy: 3, bingYao: 3, xiangWhy: 3, xiJiWhy: 3, tiaoFirst: 3, fanCase: 3, wangNotGood: 3,
  // L3（2026-09-29b 题面变体二期：每个核心考点凑够 3 种以上问法，压重修撞题率）
  wangGen: 3, wangLing: 3, wangYun: 3,
  yongPick: 3, yongMove: 3, yongNotMore: 3,
  tiaoWhich: 3, tiaoWhy: 3,
  bingExcess: 3, bingYaoTwo: 3,
  xiJiChain: 3, xiNotMagic: 3,
  fanUse: 3, fanSame: 3,
};
/* 变体分组：同一核心考点下的各种问法，供 verify-pool 查「每考点变体数 ≥3」 */
export const VARIANT_OF = {
  wang: 'wang', wangWhy: 'wang', wangGen: 'wang', wangLing: 'wang', wangYun: 'wang', wangNotGood: 'wang',
  yong: 'yong', yongWhy: 'yong', yongPick: 'yong', yongMove: 'yong', yongNotMore: 'yong',
  tiao: 'tiao', tiaoFirst: 'tiao', tiaoWhich: 'tiao', tiaoWhy: 'tiao',
  bing: 'bing', bingYao: 'bing', bingExcess: 'bing', bingYaoTwo: 'bing',
  xiang: 'xi', xiangWhy: 'xi', xi: 'xi', ji: 'xi', xiJiWhy: 'xi', xiJiChain: 'xi', xiNotMagic: 'xi',
  fan: 'fan', fanCase: 'fan', fanUse: 'fan', fanSame: 'fan',
};
/* 兜底降级链：某考点在这张盘出不了题时，先退到同族依盘考点（仍是推理题），
 * 全退完才用与盘无关的基础题，并打 _fb 标记供审计（旧逻辑随机抽全库，导致断局堂掉出蒙学堂题）。 */
const FB_BY_LV = { 3: ['wux', 'wx', 'wang', 'shi'], 2: ['wx', 'wux', 'shi'], 1: ['wx', 'gan5'] };

/* ---------- 动态命题：给一张真实盘，按考点出两步题 ---------- */
function genStepRaw(k, r) {
  const P = r.pillars, dm = r.dayGan, dm5 = GAN5[dm], yongWx = r.yong && r.yong.yongWx, yyong = r.yong;
  switch (k) {
    case '柱': return { q:'哪一根柱子，代表这位客人他自己？', opts:['年柱','月柱','日柱','时柱'], ans:'日柱',
      hint:'中间那根——年看祖上、月看时节、日看自己、时看晚景。',
      exp:'日柱代表本人。左边年月日时四个位置，从右往左数过来第三根就是它。' };
    case 'gan': { const yg = P[0].gz[0], a = dm5, b = GAN5[yg];
      let rel;
      if (a === b) rel = '同一行（比和）';
      else if (SHENG[b] === a) rel = '它生我';
      else if (SHENG[a] === b) rel = '我生它';
      else if (KE[a] === b) rel = '我克它';
      else rel = '它克我';
      return { q:'年干「' + yg + '」与日主「' + dm + '」，五行是什么关系？', opts:['同一行（比和）','它生我','我生它','我克它','它克我'], ans:rel,
        hint:'先想日主属什么行，再看年干属什么行——两行谁生谁、谁克谁。',
        exp:'日主「' + dm + '」属' + a + '，年干「' + yg + '」属' + b + '，故为「' + rel + '」。这一步就是十神的雏形——加上阴阳，便能叫出它的名字。' }; }
    case 'ling': {
      const zhi = P[1].gz[1], ling = r.strength.ling;
      return { q:'月支是「' + zhi + '」——按月建，这是农历几个月？', opts:mkOpts(['正月','二月','五月','八月','十一月','腊月'], ZHI_MONTH[zhi] || '正月', 4), ans:ZHI_MONTH[zhi] || '正月',
        hint:'寅起正月，顺着数。',
        exp:'月支「' + zhi + '」即' + (ZHI_MONTH[zhi] || '当月') + '（注意：命理的月按节气分，不看初一）。月令是全局份量最重的一柱——此盘这里判为「' + (ling && ling.txt ? ling.txt : '看不出来') + '」。' };
    }
    case 'wx': {
      const five = r.five || {};
      let top = WXS[0]; WXS.forEach(w => { if ((five[w] || 0) > (five[top] || 0)) top = w; });
      return { q:'此盘日主「' + dm + '」生于「' + P[1].gz[1] + '」月——盘里哪一行最多？', opts:mkOpts(WXS, top, 4), ans:top,
        hint:'八个字各算一行，数一数哪行凑得最齐。',
        exp:'此盘以「' + top + '」最盛（' + (five[top] || 0) + ' 见）。注意：最多不等于最好，只是说这一味偏重。' };
    }
    case 'missing': {
      const ms = (r.missing || []).join('、') || '此盘五行齐全，无缺行';
      return { q:'此盘' + (r.missing && r.missing.length ? '缺「' + r.missing.join('、') + '」' : '五行齐全，一行不缺') + '——盘里缺一行，就一定得补那一行吗？', opts:['不一定，缺和弱是两回事','一定得补，缺什么补什么','缺了比不缺好','缺了说明命不好'], ans:'不一定，缺和弱是两回事',
        hint:'先问一句：缺的这一行，是这个人的用神吗？',
        exp:'此盘缺失：' + ms + '。缺行只是没出现，不代表压不住。《神峰通考》专门批这类说法——补错方向，反而添乱。' };
    }
    case 'shi': {
      const cand = P.filter(p => p.ss && p.ss !== '日主' && p.gz[0] !== dm), p = rnd(cand) || P[1];
      return { q:'「' + p.label + '」上的天干，是日主的什么十神？', opts:mkOpts(SHISHEN, p.ss, 4), ans:p.ss,
        hint:'日主是「' + dm + '」（' + dm5 + '）。同我者为比劫，我生者为食伤，我克者为财，克我者为官杀，生我者为印绶。',
        exp:'此干是日主「' + dm + '」的' + p.ss + '。十神是把七字和日主的关系起了名字——它是关系词，不是吉凶标签。' };
    }
    case 'cang': {
      const cand = P.filter(p => p.hide && p.hide.length), p = rnd(cand) || P[1];
      return { q:'地支「' + p.gz[1] + '」里藏着的本气天干，是哪一个？', opts:mkOpts([...GAN], p.hide[0], 4), ans:p.hide[0],
        hint:'每个地支都藏着一到三个天干，排第一的叫本气。',
        exp:'「' + p.gz[1] + '」藏' + p.hide.join('、') + '，其中本气为「' + p.hide[0] + '」。看地支的真实力量，得看里面藏的干，不能只看表面那个字。' };
    }
    case 'nayin': {
      const nayin = (P[2] && P[2].nayin) || '海中金';
      return { q:'日柱的纳音，是哪一句意象？', opts:mkOpts(NAYIN, nayin, 4), ans:nayin,
        hint:'六十甲子配三十种意象，日柱两字对一对口诀。',
        exp:'日柱纳音「' + nayin + '」。纳音是古人给这一柱配的诗意注脚' + nayinLine(r) + '。' };
    }
    case 'wang': return { q:'日主「' + dm + '」生于「' + P[1].gz[1] + '」月，这一盘偏旺还是偏弱？', opts:['身旺','中和','身弱'], ans:r.strength.level,
      hint:'问自己三件事：出生时节帮不帮他（得令）？地支有没有同类（得地）？旁边字多不多（得势）？',
      exp:'此盘判为「' + r.strength.level + '」。它说的是偏向，不是命好不好——旺有旺的难处，弱有弱的活法' + wangLine(r) + '。' };
    case 'yong': return { q:'日主「' + dm + '」判为' + r.strength.level + '，要让这盘趋于平衡，最该留意哪一行？（用神）', opts:mkOpts(WXS, yongWx, 4), ans:yongWx,
      hint:'旺的要泄要克，弱的要生要扶；再看全局哪一行最少。',
      exp:'用神取「' + yongWx + '」。记住：它是"平衡点"的代称，不是让你去买什么东西——这是古人看盘的一个概念，不是开运商品' + yongLine(r) + '。' };
    case 'tiao': {
      const th = r.tiaohou;
      const need = (th && th.need) || '不必调候';
      return { q:'此盘日主「' + dm + '」，月支「' + P[1].gz[1] + '」——它生在偏寒还是偏燥的时节？', opts:mkOpts(['偏寒，宜暖','偏燥，宜润','寒暖平和','看不出'], need === '不必调候' ? '寒暖平和' : (need === '火' ? '偏寒，宜暖' : '偏燥，宜润'), 3), ans:need === '不必调候' ? '寒暖平和' : (need === '火' ? '偏寒，宜暖' : '偏燥，宜润'),
        hint:'冬月生人往往偏寒，夏月生人往往偏燥——调候先看季节。',
        exp:(th && th.txt ? th.txt + '。' : '') + '调候是《滴天髓》极重的一路：先看冷暖再论扶抑。此盘' + (th && th.need ? '宜向「' + th.need + '」靠一点' : '寒暖平和，不必特意调候') + '。' };
    }
    case 'bing': {
      const sp = (r.specials || [])[0];
      const five0 = r.five || {};
      let m0 = WXS[0]; WXS.forEach((w) => { if ((five0[w] || 0) > (five0[m0] || 0)) m0 = w; });
      return { q:'此盘日主「' + dm + '」、「' + m0 + '」最盛——《神峰通考》讲「有病方为贵」，说的是什么意思？', opts:['盘里有碍事处，先治病再谈补','有病的人命更好','命里有病是吉兆','这一句是说身体'], ans:'盘里有碍事处，先治病再谈补',
        hint:'把「病」想成盘里那个挡事的地方，不是医院的病。',
        exp:'《神峰通考》的意思：盘里若有一处碍事（即"病"），去掉它（即"药"），格局反而清爽。此盘' + (sp ? '留意「' + (sp.name || sp) + '」这一处' : '没有明显的碍事之处') + '。这是比喻，与身体健康无关。' };
    }
    case 'xiang': {
      const x = SHENG_ME[yongWx];
      return { q:'此盘用神取「' + yongWx + '」——它的助手「相神」，原型示范取哪一行？', opts:mkOpts(WXS, x, 4), ans:x,
        hint:'帮用神的那一味——想一想：哪一行是生用神的？',
        exp:'《子平真诠》讲"用神为主，相神为辅"。本原型取「生用神者」为相神示范：用神' + yongWx + '，故取' + x + '。真实古籍取法更繁，这里只作入门示范。' };
    }
    case 'xi': {
      const x = SHENG[yongWx];
      return { q:'此盘用神取「' + yongWx + '」——之外次一等可亲近的是哪一行？（喜神·示范）', opts:mkOpts(WXS, x, 4), ans:x,
        hint:'用神所生的那一行，通常顺着它走。',
        exp:'本原型以「用神所生者」作喜神示范：用神' + yongWx + '，故喜' + x + '。喜神只是"次一等可亲近"，份量远不及用神。' };
    }
    case 'ji': {
      const x = KE_ME[yongWx];
      return { q:'此盘用神取「' + yongWx + '」——最会坏事的是哪一行？（忌神·示范）', opts:mkOpts(WXS, x, 4), ans:x,
        hint:'想清楚：谁会克住用神？',
        exp:'本原型以「克用神者」作忌神示范：用神' + yongWx + '，故忌' + x + '。忌神不是"凶神"，只是说这一味最容易把盘搅乱。' };
    }
    case 'zishi': return { q:'夜里 23 点 10 分出生，这天该算哪一天的？', opts:['仍算当天（晚子时不换日）','算第二天（换了日子）','两天都算','看经度再说'], ans:'仍算当天（晚子时不换日）',
      hint:'本原型采用唐代以来的一种主流口径：23 点以后日柱不换。',
      exp:'本原型采**晚子时不换日**口径：23–24 点仍算当日。另有"子时换日"一派——两派各有依据，这里是取其中一种并全程统一，不是唯一标准。' };
    case 'year': return { q:'此盘年柱排作「' + P[0].gz + '」——若这位客人恰生在立春前一天，年柱该算哪一年？', opts:['算上一年（以立春为界）','算当年','看农历过年了没有','两年各算一半'], ans:'算上一年（以立春为界）',
      hint:'命理换年不看大年初一，看一个节气。',
      exp:'年柱以立春为界——立春前生人，年柱算上一年。此盘年柱「' + P[0].gz + '」就是这么排出来的。' };
    case 'sx': {
      const yz = P[0].gz[1], beast = (typeof BEAST !== 'undefined' && BEAST[yz]) || '鼠';
      return { q:'这位客人的生肖，应当是哪一个？', opts:mkOpts(Object.values((typeof BEAST !== 'undefined') ? BEAST : { 子:'鼠' }), beast, 4), ans:beast,
        hint:'生肖按年支算——先认年支，再对生肖。',
        exp:'年支是「' + yz + '」，配生肖' + beast + '。生肖跟着年支走，不跟着日子走。' };
    }
    case 'wux': {
      const five = r.five || {};
      let low = WXS[0]; WXS.forEach(w => { if ((five[w] || 0) < (five[low] || 0)) low = w; });
      return { q:'此盘日主「' + dm + '」生于「' + P[1].gz[1] + '」月——盘里哪一行最少？', opts:mkOpts(WXS, low, 4), ans:low,
        hint:'把八个字逐个归行，数一数哪行最稀。',
        exp:'最少的是「' + low + '」（' + (five[low] || 0) + ' 见）。少不等于缺，缺也不等于弱——三个说法要分清，这是下一课的正题。' };
    }
    case 'hour': { const z = P[3].gz[1];
      const ZHI_HOUR = { 子:'23 点–1 点（夜半）', 丑:'1 点–3 点（鸡鸣）', 寅:'3 点–5 点（平旦）', 卯:'5 点–7 点（日出）', 辰:'7 点–9 点（食时）', 巳:'9 点–11 点（隅中）', 午:'11 点–13 点（日中）', 未:'13 点–15 点（日昳）', 申:'15 点–17 点（晡时）', 酉:'17 点–19 点（日落）', 戌:'19 点–21 点（黄昏）', 亥:'21 点–23 点（人定）' };
      return { q:'时支是「' + z + '」——它对应一天里的哪个时段？', opts:mkOpts(Object.keys(ZHI_HOUR).map(k => ZHI_HOUR[k]), ZHI_HOUR[z], 4), ans:ZHI_HOUR[z],
        hint:'十二支各管一个时辰，每个时辰两小时。',
        exp:'时支「' + z + '」即' + ZHI_HOUR[z] + '。整张盘的时柱都由它推出——时辰认不准，时柱就错。' }; }
    case 'day': { const p = P[2], a = GAN5[p.gz[0]], b = ZHI5[p.gz[1]] || '土';
      let rel;
      if (KE[a] === b) rel = '干克支（盖头）';
      else if (KE[b] === a) rel = '支克干（截脚）';
      else if (a === b) rel = '比和（同一行）';
      else rel = '相生';
      return { q:'日柱「' + p.gz + '」：天干「' + p.gz[0] + '」属' + a + '，地支「' + p.gz[1] + '」属' + b + '——这两字是什么关系？', opts:['干克支（盖头）','支克干（截脚）','相生','比和（同一行）'], ans:rel,
        hint:'分别认出两字的五行，再看谁生谁、谁克谁。',
        exp:'日柱「' + p.gz + '」两字五行' + rel + '。干克支古人叫「盖头」，支克干叫「截脚」——《神峰通考》专门有一说：上干管着头，下支管着肚腹，两头的关系直接影响这一柱的力道。' }; }
    case 'month': { const p = P[1], ss = (p.ss && p.ss !== '日主') ? p.ss : '比肩';
      return { q:'月柱的天干「' + p.gz[0] + '」，是日主的什么十神？', opts:mkOpts(SHISHEN, ss, 4), ans:ss,
        hint:'日主是「' + dm + '」（' + dm5 + '）。同我者比劫、我生者食伤、我克者财、克我者官杀、生我者印绶。',
        exp:'月干「' + p.gz[0] + '」是日主「' + dm + '」的' + ss + '。月干紧贴日主，这一位十神往往最贴身——环境、父母、出身都从这里看。' }; }
    case 'gan5': return { q:'此盘日主是「' + dm + '」——它属哪一行？', opts:mkOpts(WXS, dm5, 4), ans:dm5,
      hint:'日主是「' + dm + '」，按十干配五行一查便知。',
      exp:'日主「' + dm + '」属' + dm5 + '。日主属哪一行，是后面论生克、定十神的起点。' };
    case 'dmYy': { const i = GAN_A.indexOf(dm), a = i % 2 === 0 ? '阳干' : '阴干';
      return { q:'日主「' + dm + '」是阳干还是阴干？', opts:['阳干','阴干'], ans:a,
        hint:'天干排单数位为阳，双数位为阴。',
        exp:'「' + dm + '」是' + a + '。阴阳这一层决定了十神要分「正」还是「偏」——同性为偏，异性为正。' }; }
    case 'ling5': { const z = P[1].gz[1], w = ZHI5[z] || '土';
      return { q:'月令（月柱地支）属哪一行？', opts:mkOpts(WXS, w, 4), ans:w,
        hint:'月支是「' + z + '」，地支也有自己的五行。',
        exp:'月支「' + z + '」属' + w + '。月令的五行，往往就是全局最重的一味——看盘的冷暖、强弱，先看它。' }; }
    case 'lingZhi': { const z = P[1].gz[1];
      const SEASON = { 寅:'春', 卯:'春', 辰:'春', 巳:'夏', 午:'夏', 未:'夏', 申:'秋', 酉:'秋', 戌:'秋', 亥:'冬', 子:'冬', 丑:'冬' };
      const s = SEASON[z] || '春';
      return { q:'月令是「' + z + '」——这位客人生在哪个季节？', opts:['春','夏','秋','冬'], ans:s,
        hint:'寅卯辰三个月属春，往后每三支一季。',
        exp:'月支「' + z + '」属' + s + '。季节由月令定——这也是为什么调候先看月支：冬月生人先想暖，夏月生人先想润。' }; }
    case 'yearZhi': { const z = P[0].gz[1], i = ZHI_A.indexOf(z), yy = i % 2 === 0 ? '阳支' : '阴支';
      return { q:'年支「' + z + '」是阳支还是阴支？', opts:['阳支','阴支'], ans:yy,
        hint:'地支也分阴阳：排单数位为阳，双数位为阴——与天干同理。',
        exp:'「' + z + '」是' + yy + '。支的阴阳在合冲刑害里都用得上：六冲、六合都是阳对阳、阴对阴地配。' }; }
    case 'hourZhi': { const z = P[3].gz[1], w = ZHI5[z] || '土';
      return { q:'时支「' + z + '」属哪一行？', opts:mkOpts(WXS, w, 4), ans:w,
        hint:'地支配五行：亥子水、寅卯木、巳午火、申酉金、辰戌丑未土。',
        exp:'「' + z + '」属' + w + '。时支的五行参与全局计数——数五行时别忘了四个支各算一个。' }; }
    case 'ganCount': { const w = rnd(WXS), n = P.filter(p => GAN5[p.gz[0]] === w).length;
      return { q:'四个天干里，属「' + w + '」的有几个？', opts:mkOpts(['0 个','1 个','2 个','3 个','4 个'], n + ' 个', 4), ans:n + ' 个',
        hint:'只看四柱上面那一排字。',
        exp:'天干四个字（' + P.map(p => p.gz[0]).join('') + '）里，属' + w + '的有 ' + n + ' 个。数天干是最基本的功夫——数完再与地支合看。' }; }
    case 'ssYear': { const p = P.filter(x => x.ss && x.ss !== '日主' && x.gz[0] !== dm)[0] || P[0];
      return { q:'「' + p.label + '」的天干「' + p.gz[0] + '」，是日主的什么十神？', opts:mkOpts(SHISHEN, p.ss, 4), ans:p.ss,
        hint:'日主是「' + dm + '」（' + dm5 + '）。同我者比劫、我生者食伤、我克者财、克我者官杀、生我者印绶。',
        exp:'「' + p.label + '」的「' + p.gz[0] + '」是日主的' + p.ss + '——' + (SHISHEN_DEF[p.ss] || '') + '十神是关系词，看的是位置与关系，不是吉凶。' }; }
    case 'ssHour': { const p = P.filter(x => x.ss && x.ss !== '日主' && x.gz[0] !== dm).slice(-1)[0] || P[3];
      return { q:'「' + p.label + '」的天干「' + p.gz[0] + '」，是日主的什么十神？', opts:mkOpts(SHISHEN, p.ss, 4), ans:p.ss,
        hint:'日主是「' + dm + '」（' + dm5 + '），按生克关系定名。',
        exp:'「' + p.label + '」的「' + p.gz[0] + '」是日主的' + p.ss + '——' + (SHISHEN_DEF[p.ss] || '') + '同一个十神落在不同柱上，说的是不同阶段的事。' }; }
    case 'cangLing': { const p = P[1];
      return { q:'月支「' + p.gz[1] + '」里藏的本气天干，是哪一个？', opts:mkOpts([...GAN_A], p.hide[0], 4), ans:p.hide[0],
        hint:'藏干排在第一位的那个叫本气。',
        exp:'「' + p.gz[1] + '」藏' + p.hide.join('、') + '，本气为「' + p.hide[0] + '」。月令藏什么，往往比月柱天干更值得看。' }; }
    case 'nayinYear': { const ny = P[0].nayin || '海中金';
      return { q:'年柱的纳音，是哪一句意象？', opts:mkOpts(NAYIN, ny, 4), ans:ny,
        hint:'六十甲子配三十种意象，年柱两字对一对口诀。',
        exp:'年柱纳音「' + ny + '」。纳音是古人给这一柱配的诗意注脚' + nayinLine(r) + '。' }; }
    case 'zhi5Year': { const z = P[0].gz[1], w = ZHI5[z] || '土';
      return { q:'年支「' + z + '」属哪一行？', opts:mkOpts(WXS, w, 4), ans:w,
        hint:'地支配五行：亥子水、寅卯木、巳午火、申酉金、辰戌丑未土。',
        exp:'「' + z + '」属' + w + '。年支的五行是底色的底色——它不主事，但一直在。' }; }
    case 'fan': return { q:'有人只看了此盘「日主' + dm + '、生于' + P[1].gz[1] + '月」这一点，便照口诀把话说死了——《神峰通考》「一犬吠形，百犬吠声」，讽的是这种做法的哪一点？', opts:['人云亦云地套公式断命','狗喜欢乱叫','声音传得远','邻里关系紧张'], ans:'人云亦云地套公式断命',
      hint:'前人说一句，后人跟着喊一百句——喊的不是事实，是回声。',
      exp:'讽的是不加辨别、照搬口诀给人下断语。所以本 App 只教你看盘的方法，不替你断定吉凶——学到手的本事，是用来理解处境，不是给别人贴标签。' };

    /* ===== 2026-09-29 题库加厚：L3 两步推理考点（旧版每个核心考点只有一种问法，
       提高占比就变重复题；这里为每个核心考点扩出「先判一步、再推一步」的变体） ===== */
    case 'wangWhy': {
      /* ⚠️ 2026-09-29b 修矛盾题面：旧版自己按「月支五行是否同气/生我」判断得令，
       * 与引擎的十二长生口径（ling.score）对不上——出现过「判为身弱、依据却是得令」的自相矛盾。
       * 现改读引擎的三项得分，与 level 同一口径。 */
      const st = r.strength || {};
      const mz = P[1].gz[1], mw = ZHI5[mz] || '土';
      const deLing = (st.ling && st.ling.score >= 0.4) || false;
      const deDi = ((st.di && st.di.roots) || []).some((x) => x.strong) || ((st.di && st.di.score) || 0) >= 0.8;
      const deShi = (((st.shi && st.shi.help) || []).length >= 2) || ((st.shi && st.shi.score) || 0) >= 1.0;
      let why = '三项都不占，日主孤立无援';
      if (deLing) why = '得令（月支帮身）';
      else if (deDi) why = '得地（地支有根）';
      else if (deShi) why = '得势（同类多）';
      return { q:'日主「' + dm + '」生于「' + mz + '」月，判为「' + r.strength.level + '」——最主要的依据是哪一项？', opts:['得令（月支帮身）','得地（地支有根）','得势（同类多）','三项都不占，日主孤立无援'], ans:why,
        hint:'古法有次第：先看月令帮不帮身（得令），再看地支有没有根（得地），最后数同类几个（得势）。',
        exp:'看旺衰讲次第——得令为先、得地次之、得势又次。此盘月支「' + mz + '」属' + mw + '，日主「' + dm + '」属' + dm5 + '：得令' + (deLing ? '占' : '不占') + '、得地' + (deDi ? '占' : '不占') + '、得势' + (deShi ? '占' : '不占') + '，故主要依据为' + why + '。' };
    }
    case 'yongWhy': {
      const th = r.tiaohou; const need = th && th.need;
      let way = '维持平衡，随运微调';
      if (need) way = '调候为先（先救寒暖）';
      else if (r.strength.level === '身旺') way = '抑（泄之或克之）';
      else if (r.strength.level === '身弱') way = '扶（生之或帮之）';
      return { q:'日主「' + dm + '」生于「' + P[1].gz[1] + '」月、判为' + r.strength.level + '——此局取用神，主要该走哪一条路？', opts:['调候为先（先救寒暖）','抑（泄之或克之）','扶（生之或帮之）','维持平衡，随运微调'], ans:way,
        hint:'两步走：先看这盘生在偏寒还是偏燥的时节；寒暖若平和，再看身旺身弱定扶抑。',
        exp:'《滴天髓》一路重调候：寒暖燥湿为先，扶抑次之。此盘' + (need ? '时节偏' + (need === '火' ? '寒' : '燥') + '，宜先向「' + need + '」靠' : '寒暖平和，故依「' + r.strength.level + '」定扶抑') + '。取用神从来是两步：先判寒暖、再论旺衰。' };
    }
    case 'bingYao': {
      const five = r.five || {};
      let most = WXS[0], least = WXS[0];
      WXS.forEach((w) => { if ((five[w] || 0) > (five[most] || 0)) most = w; if ((five[w] || 0) < (five[least] || 0)) least = w; });
      const yao = yongWx || five[least] !== undefined ? (yongWx || least) : least;
      const hasBing = (five[most] || 0) >= 3;
      const ans = hasBing ? ('病在「' + most + '」（过旺为病），药取「' + yao + '」') : ('此盘无明显偏枯，药取「' + yao + '」以守平衡');
      return { q:'此盘日主「' + dm + '」生于「' + P[1].gz[1] + '」月——《神峰通考》讲「有病方为贵」：这一盘的「病」与「药」，该怎么看？', opts:[
          ans,
          hasBing ? ('病在「' + least + '」（过弱为病），药取「' + yao + '」') : ('病在年柱，药在时柱'),
          '此盘无病可寻，不必论药',
          '病药之说只论身体，与盘无关'],
        ans: ans,
        hint:'先数哪一行最挤——过旺即是「病」；再想用什么泄它、克它，那就是「药」。',
        exp:'「病」是盘里碍事的那一处，「药」是化解它的一味。此盘「' + most + '」最盛（' + (five[most] || 0) + ' 见）' + (hasBing ? '，过旺即病' : '，尚未成病') + '，故药向「' + yao + '」一路。这是比喻性的说理，与身体健康无关。' };
    }
    case 'xiangWhy': {
      const x = SHENG_ME[yongWx];
      return { q:'此盘用神取「' + yongWx + '」（日主「' + dm + '」），相神取「' + x + '」——若相神被克住，用神会怎样？', opts:['用神失援，格局减力','用神转旺，反为大吉','与用神无涉，无碍','用神自行化掉克星'], ans:'用神失援，格局减力',
        hint:'相神是帮用神的那一味——帮手被按住，主心骨自然吃力。',
        exp:'《子平真诠》"用神为主，相神为辅"。相神「' + x + '」被克，生助用神「' + yongWx + '」的力道便断了一截，格局随之减力。这是比喻说理，不是断吉凶。' };
    }
    case 'xiJiWhy': {
      const j = KE_ME[yongWx], xiW = SHENG[yongWx];
      return { q:'此盘用神「' + yongWx + '」（日主「' + dm + '」）——喜神与忌神都在盘里，先料理哪一个更要紧？', opts:['先防忌神——它克住用神，最坏事','先亲近喜神——加分要紧','两个一样要紧','要等流年走到才知道'], ans:'先防忌神——它克住用神，最坏事',
        hint:'想清楚谁会直接伤到用神：喜神只是加分，忌神却是减分。',
        exp:'此盘用神「' + yongWx + '」，忌「' + j + '」（克用神者），喜「' + xiW + '」（用神所生者）。先避忌神、再论喜神——先别让盘更乱，再谈添彩。' };
    }
    case 'tiaoFirst': {
      const th = r.tiaohou; const need = th && th.need;
      const ans = need ? '调候优先——先救寒暖，再论扶抑' : '扶抑优先——此盘寒暖平和，直论旺衰';
      return { q:'此盘日主「' + dm + '」生于「' + P[1].gz[1] + '」月——调候与扶抑撞车时，古人主张哪个优先？', opts:['调候优先——先救寒暖，再论扶抑','扶抑优先——先论旺衰，寒暖其次','哪一行少就先补哪一行','两不相干，各论各的'], ans:ans,
        hint:'先问这盘生在偏寒还是偏燥的时节——若寒暖平和，就轮不到调候说话。',
        exp:'《滴天髓》一脉主张调候为先：寒暖燥湿是根本，扶抑是其次。此盘' + (need ? '时节偏' + (need === '火' ? '寒' : '燥') + '，宜先向「' + need + '」靠' : '寒暖平和，故直论扶抑') + '。' };
    }
    case 'fanCase': {
      return { q:'此盘日主「' + dm + '」、月令「' + P[1].gz[1] + '」——两位先生却断出两种结论，最可能的原因是什么？', opts:['流派口径不同（如晚子时换不换日）','有一方把盘排错了','客人给了两个生日','两家取的时辰不是同一个'], ans:'流派口径不同（如晚子时换不换日）',
        hint:'盘还是那张盘，差别在「按哪一套规矩解」。',
        exp:'命理史上本有多派口径（晚子时换不换日、要不要真太阳时、调候与扶抑孰先）。同一张盘得出不同说法，多半是口径之别，不是谁排错了。所以本 App 只教方法、不下断语。' };
    }
    case 'wangNotGood': {
      return { q:'此盘日主「' + dm + '」生于「' + P[1].gz[1] + '」月、判为「' + r.strength.level + '」——这就等于命好吗？', opts:['不等于：旺极无依，反成偏枯','等于：身旺总能扛得住事','要看日主属哪一行才知道','旺衰与命好不好完全无关'], ans:'不等于：旺极无依，反成偏枯',
        hint:'旺衰说的是「偏不偏」，不是「好不好」。',
        exp:'《滴天髓》讲"旺则宜泄宜克"——过旺若无泄处，反成偏枯之局。旺衰是描述偏向的中性判断，与命好不好无关，这也是本 App 不作吉凶断语的原因。' };
    }
    /* ===== 2026-09-29b 题面变体二期 =====
       由来：一期（上一批 8 个变体）把 L3 占比提上去了，但每个核心考点仍只有 1–2 种问法，
       同一张盘只能产出一道题，重修时仍撞。故这里再把每个核心考点补到 3 种以上问法，
       同一张盘从此能出多道不同题面的推理题——撞题率才降得下来。 */
    case 'wangGen': {
      const di = (r.strength && r.strength.di) || { roots: [] };
      const roots = di.roots || [];
      const strong = roots.filter((x) => x.strong).map((x) => x.z);
      const zhiList = P.map((p) => p.gz[1]).join('、');
      const txt = !roots.length
        ? '无根：四支藏干里找不着与日主同行的气'
        : strong.length
          ? '有强根：地支「' + strong.join('、') + '」本气即与日主同类'
          : '有弱根：只在「' + roots.map((x) => x.z).join('、') + '」的藏干里透出一点';
      const wrong = !roots.length
        ? ['有强根：地支本气与日主同类', '有弱根：藏干里透出一点同类', '不论根：根只看天干透出']
        : ['无根：四支藏干里找不着同类之气', '不论根：根只看天干透出，与地支无关', '根在纳音里，地支不论根'];
      return { q:'日主「' + dm + '」属' + dm5 + '——此盘四柱地支（' + zhiList + '）里，它有没有自己的根？', opts:mkOpts(wrong, txt, 4), ans:txt,
        hint:'把四个地支的藏干逐个摊开，看有没有与日主同行的天干——有即为有根；本气同类是强根，余气只是弱根。',
        exp:'此盘日主「' + dm + '」' + (roots.length ? '在' + roots.map((x) => '「' + x.z + '」' + (x.strong ? '强' : '弱') + '根').join('、') + '有根' : '四支皆无同类之气，是为无根') + '。《滴天髓·衰旺》讲「得时俱为旺论，失令便作衰看，虽是至理，亦死法也」——白话：光看月令断旺衰是死办法，地支有没有根、天干有没有帮，都得算进去。' };
    }
    case 'wangLing': {
      const mz = P[1].gz[1], mw = ZHI5[mz] || '土';
      let rel;
      if (mw === dm5) rel = '扶（月令与日主同气）';
      else if (SHENG_ME[dm5] === mw) rel = '扶（月令生我）';
      else if (KE_ME[dm5] === mw) rel = '抑（月令克我）';
      else if (SHENG[dm5] === mw) rel = '抑（我生月令，泄气）';
      else rel = '耗（我克月令，费力得财）';
      return { q:'日主「' + dm + '」属' + dm5 + '，生于「' + mz + '」月（月令属' + mw + '）——月令对日主，是扶、是抑、还是耗？',
        opts:mkOpts(['扶（月令与日主同气）','扶（月令生我）','抑（月令克我）','抑（我生月令，泄气）','耗（我克月令，费力得财）'], rel, 4), ans:rel,
        hint:'月令与日主之间无非五种关系：同气、生我、我生、克我、我克——前两种是扶，中间两种是抑，最后一种是耗。',
        exp:'月支「' + mz + '」属' + mw + '，日主「' + dm + '」属' + dm5 + '，故月令对日主为' + rel + '。《滴天髓·衰旺》：「得时俱为旺论，失令便作衰看」——得令失令看的就是月令这一层生克。' };
    }
    case 'wangYun': {
      return { q:'此盘日主「' + dm + '」判为「' + r.strength.level + '」——若下一步大运走到生扶它的一行，旺衰会怎么变？',
        opts:['会变：原局定底色，行运能把它推向中和','不会变：旺衰只看原局八个字，与大运无关','只会更旺，不会转弱','大运只管应期，与旺衰无涉'],
        ans:'会变：原局定底色，行运能把它推向中和',
        hint:'旺衰说的是「当下这股力量的对比」——运来了，力量对比自然跟着改。',
        exp:'原局八个字定的是底色，大运流年是后加的变量：身弱行帮身之运，力量往中和靠；身旺行克泄之运，偏盛也会缓下来。《滴天髓·衰旺》那句「虽是至理，亦死法也」，说的正是别把旺衰看死。' };
    }
    case 'yongPick': {
      const five = r.five || {};
      let most = WXS[0], least = WXS[0];
      WXS.forEach((w) => { if ((five[w] || 0) > (five[most] || 0)) most = w; if ((five[w] || 0) < (five[least] || 0)) least = w; });
      const lv = r.strength.level;
      let ans, wrong;
      if (lv === '身旺') { ans = '取「' + SHENG[dm5] + '」——我生者，泄其有余'; wrong = ['取「' + SHENG_ME[dm5] + '」——生我者，越补越偏', '取「' + dm5 + '」——日主同气，火上添薪']; }
      else if (lv === '身弱') { ans = '取「' + SHENG_ME[dm5] + '」——生我者，补其不足'; wrong = ['取「' + SHENG[dm5] + '」——我生者，再泄一层', '取「' + KE_ME[dm5] + '」——克我者，再压一层']; }
      else { ans = '取「' + least + '」——全盘最少的一味，补偏救弊'; wrong = ['取「' + most + '」——顺着最盛的一味再添', '取「' + dm5 + '」——日主同气，两头不讨好']; }
      return { q:'日主「' + dm + '」判为「' + lv + '」。要让此盘趋于中和，下面两味里该取哪一味作用神？',
        opts:mkOpts(wrong.concat(['不必取用：任其自然也能归于中和']), ans, 4), ans:ans,
        hint:'先判身旺身弱：旺的要泄要克，弱的要生要扶——再看给出的两味各落在哪一头。',
        exp:'《滴天髓》：「旺则宜泄宜伤，衰则宜帮宜助。」此盘判为' + lv + '，故' + ans + '。取用神从来不是「缺什么补什么」，而是先判偏在哪一头，再往回拉。' };
    }
    case 'yongMove': {
      return { q:'此盘日主「' + dm + '」，原局用神取「' + yongWx + '」——行到下一步大运之后，用神还要不要重新看？',
        opts:['要重新看：原局定方向，这一步运决定它是助力还是阻力','不必：用神一次定死，终身不变','不必：大运只是把原局重复一遍','只在换流年时才需要重看'],
        ans:'要重新看：原局定方向，这一步运决定它是助力还是阻力',
        hint:'用神的「方向」由原局（尤其月令）定下；但走到哪一步运，决定这股力是加上还是减掉。',
        exp:'《子平真诠·论用神》：「八字用神，专求月令。」月令定的是方向；而这一步运走到哪一行，决定它是顺着用神还是逆着用神——所以看盘要原局与岁运合看：方向不变，加减随运。' };
    }
    case 'yongNotMore': {
      return { q:'此盘用神取「' + yongWx + '」（日主「' + dm + '」）——是不是这一味越多越好？',
        opts:['不是：取用求的是中和，一味的过犹不及','是：用神多多益善','是：越多越能压住忌神','要看用神属哪一行才知道'],
        ans:'不是：取用求的是中和，一味的过犹不及',
        hint:'把用神想成一味药：药对症不在多，过量反成负担。',
        exp:'《神峰通考·损益生长四药说》讲「损其有余，益其不及」——取用的目的是把偏的那头拉回中和，不是把某一味堆到顶。补过了头，旧偏去了，新偏又来了。' };
    }
    case 'tiaoWhich': {
      const th = r.tiaohou, need = th && th.need, mz = P[1].gz[1];
      const ans = need ? '取「' + need + '」：' + (need === '火' ? '寒者暖之' : '燥者润之') : '此盘寒暖平和，不必特意取调候之味';
      const wrong = need
        ? ['取「' + (need === '火' ? '水' : '火') + '」：顺着偏的那一头再推一把', '取日主同气「' + dm5 + '」帮身即可，不必论寒暖', '调候不论寒暖，只看盘里缺哪一行']
        : ['取「水」以润之', '取「火」以暖之', '取盘里最少的一行'];
      return { q:'此盘日主「' + dm + '」生于「' + mz + '」月，月令判为「' + ((th && th.key) || '平和') + '」——若要调候，该取哪一行？',
        opts:mkOpts(wrong, ans, 4), ans:ans,
        hint:'先把月令归入寒（亥·子·丑）或燥（巳·午·未）；不落在这六支里，就是寒暖平和。',
        exp:'《滴天髓·寒暖》：「天道有寒暖，发育万物，人道得之，不可过也；地道有燥湿，生成品汇，人道得之，不可偏也。」白话：偏寒就往暖处靠一点，偏燥就往润处靠一点，都不是越多越好。此盘' + (need ? '宜向「' + need + '」略靠' : '寒暖不偏，不必调候') + '。' };
    }
    case 'tiaoWhy': {
      return { q:'此盘日主「' + dm + '」生于「' + P[1].gz[1] + '」月——论命时，为什么调候往往排在扶抑前面？',
        opts:['寒暖燥湿是根本：盘若过寒过燥，扶抑先没处着力','因为调候比旺衰好算','因为古书都这么排，没有别的道理','因为调候一说就准，扶抑常有争议'],
        ans:'寒暖燥湿是根本：盘若过寒过燥，扶抑先没处着力',
        hint:'打个比方：先让人待在能活的温度里，再谈补什么、泄什么。',
        exp:'《滴天髓·寒暖》：「天道有寒暖，发育万物，人道得之，不可过也；地道有燥湿，生成品汇，人道得之，不可偏也。」白话：寒暖是盘的底子，底子冻着或烤着，补泄都使不上劲——所以先看冷暖，再论扶抑。' };
    }
    case 'bingExcess': {
      const five = r.five || {};
      let most = WXS[0], least = WXS[0];
      WXS.forEach((w) => { if ((five[w] || 0) > (five[most] || 0)) most = w; if ((five[w] || 0) < (five[least] || 0)) least = w; });
      const ans = '「' + most + '」（' + (five[most] || 0) + ' 见，此盘最盛）';
      return { q:'此盘日主「' + dm + '」生于「' + P[1].gz[1] + '」月——《神峰通考》讲「损其有余，益其不及」，最该「损」的是哪一行？',
        opts:mkOpts(['「' + least + '」（最少的一行，先损它）','「' + dm5 + '」（日主本行，先损日主）','不必损：此盘已归于中和'], ans, 4), ans:ans,
        hint:'「有余」就是挤得最满的那一味——先数哪一行最多。',
        exp:'此盘「' + most + '」最盛（' + (five[most] || 0) + ' 见），即为当损之有余。《神峰通考·损益生长四药说》：「损其有余，益其不及。」注意「损」是读盘时判断哪一头偏重，不是教人去做什么。' };
    }
    case 'bingYaoTwo': {
      const five = r.five || {};
      let most = WXS[0];
      WXS.forEach((w) => { if ((five[w] || 0) > (five[most] || 0)) most = w; });
      const ans = '取「' + SHENG[most] + '」：' + most + '生' + SHENG[most] + '，把旺气泄出去';
      return { q:'此盘日主「' + dm + '」、「' + most + '」最盛已偏旺成病——药该取哪一味，才对得上这个病？',
        opts:mkOpts(['取「' + SHENG_ME[most] + '」：再生它一层，以毒攻毒','取「' + most + '」：顺势从旺，不必用药','取「' + KE[most] + '」：让它去克的一味，两头相战'], ans, 4), ans:ans,
        hint:'病在过旺，药就该把旺气导出去——想是哪一味能让它「生」出去。',
        exp:'《滴天髓》：「旺则宜泄宜伤。」此盘「' + most + '」过旺，故取「' + SHENG[most] + '」泄其气（以克制其势的那一味亦是一路，本原型取泄作入门示范）。病与药都是比喻：说的是盘上哪一处偏、用什么思路去读它。' };
    }
    case 'xiJiChain': {
      const jw = KE_ME[yongWx] || '土';
      const bridge = SHENG[jw];
      const ans = '取「' + bridge + '」通关：' + jw + '生' + bridge + '、' + bridge + '再生' + yongWx + '，两头接上';
      return { q:'此盘日主「' + dm + '」，用神「' + yongWx + '」、忌神「' + jw + '」（克用神者）——若行运走到忌神当令，古法通常取什么来解？',
        opts:mkOpts(['硬补用神「' + yongWx + '」，一味顶住','弃用神不用，另取一行作用神','改用神煞来化解'], ans, 4), ans:ans,
        hint:'两股气相持不下时，找一味能站在中间的：忌神生它、它再生用神。',
        exp:'《滴天髓·通关》以牛郎织女作比：中间那一味就是「关」，关一通，两头便接得上。此盘忌「' + jw + '」、用「' + yongWx + '」，故取「' + bridge + '」为桥——' + jw + '生' + bridge + '、' + bridge + '生' + yongWx + '。通关是读盘的一条思路，不是什么化解手段。' };
    }
    case 'xiNotMagic': {
      return { q:'此盘日主「' + dm + '」，用神「' + yongWx + '」、忌「' + (KE_ME[yongWx] || '土') + '」——喜神忌神这一层分析，是用来改变命运的吗？',
        opts:['不是：喜忌只是读盘时判断哪一味顺、哪一味逆，不是改变什么的工具','是：多亲近喜神就能改','是：避开忌神就万事顺遂','要看喜神属哪一行才知道'],
        ans:'不是：喜忌只是读盘时判断哪一味顺、哪一味逆，不是改变什么的工具',
        hint:'想清楚这一层分析的对象是谁——它分析的是盘，不是你手里的开关。',
        exp:'《荀子·天论》：「天行有常，不为尧存，不为桀亡。」天地运行有它自己的常法，不因人的好恶而改。喜神忌神是读盘时判断「哪一味顺、哪一味逆」的方法，学到手的是理解，不是开关。' };
    }
    case 'fanUse': {
      return { q:'此盘日主「' + dm + '」判为「' + r.strength.level + '」——看出这个结论之后，这套本事该怎么用？',
        opts:['用来理解自己与他人的处境与倾向，不是给人下断语','用来替人断祸福','用来挑吉日吉时','用来证明命是定死的'],
        ans:'用来理解自己与他人的处境与倾向，不是给人下断语',
        hint:'把学到的当成一种「读处境」的眼光，而不是给别人贴标签的权力。',
        exp:'《神峰通考·叙》讲论命的目的是「抑有余，补不足，中正之道」——看盘看到的是偏在哪一头，用来理解处境、调整分寸；它不是判决，也轮不到我们给别人下断语。' };
    }
    case 'fanSame': {
      return { q:'两个人日主相同（比如都是「' + dm + '」日主、都生于「' + P[1].gz[1] + '」月），他们的命就一样吗？',
        opts:['不一样：四柱八个字、大运流年、所处环境与自己的选择都在里头，日主只是其中之一','一样：日主相同就是同一种命','大半一样，差别只在流年','要看生肖才知道'],
        ans:'不一样：四柱八个字、大运流年、所处环境与自己的选择都在里头，日主只是其中之一',
        hint:'日主是一个字，盘里有八个字——此外还有一个人的环境与选择。',
        exp:'《神峰通考·五星谬说类》：「且以人之生年、十二支生肖所属，论人吉凶，夫何谬也……如剜人肉而贴己肉，血气实不相通。」古人早就批过「拿一个字给人断命」的做法。这张盘上除日主「' + dm + '」外，还有其余七字、大运流年，以及这个人自己的处境与选择。' };
    }
    default: return { q:'这一课暂无题目。', opts:['继续'], ans:'继续', hint:'', exp:'' };
  }
}

/* ==========================================================
   题库池化：每课题库 ≥50 道 · 抽题记忆去重（重修换盘换题）
   ========================================================== */
const KE = { 木:'土', 火:'金', 土:'水', 金:'木', 水:'火' };
const ZHI_HOUR = { 子:'23–1 点', 丑:'1–3 点', 寅:'3–5 点', 卯:'5–7 点', 辰:'7–9 点', 巳:'9–11 点',
  午:'11–13 点', 未:'13–15 点', 申:'15–17 点', 酉:'17–19 点', 戌:'19–21 点', 亥:'21–23 点' };
const WX_FANG = { 木:'东方', 火:'南方', 土:'中央', 金:'西方', 水:'北方' };
const WX_SEASON = { 木:'春', 火:'夏', 土:'长夏（四季之交）', 金:'秋', 水:'冬' };
const WX_COLOR = { 木:'青', 火:'赤', 土:'黄', 金:'白', 水:'黑' };
const WX_XING = { 木:'曲直', 火:'炎上', 土:'稼穑', 金:'从革', 水:'润下' };
const WX_XING_TXT = { 木:'能屈能伸、生发条达', 火:'炎热向上、明亮外放', 土:'承载化育、厚重安稳', 金:'肃杀收敛、可锻可改', 水:'寒凉下行、润泽藏纳' };
const GAN_PAIR = ['甲乙','丙丁','戊己','庚辛','壬癸'];            // 与 WXS（木火土金水）同序
const ZHI_WX_GROUP = ['亥子','寅卯','巳午','申酉','辰戌丑未'];
const NUMCN = ['一','二','三','四','五','六','七','八','九','十','十一','十二'];
const SHI_REL = [['生我者','印绶'],['我生者','食伤'],['克我者','官杀'],['我克者','财'],['同我者','比劫']];
const SHI_FULL = [['比肩','同我者·同性'],['劫财','同我者·异性'],['食神','我生者·同性'],['伤官','我生者·异性'],
  ['偏财','我克者·同性'],['正财','我克者·异性'],['七杀','克我者·同性'],['正官','克我者·异性'],
  ['偏印','生我者·同性'],['正印','生我者·异性']];
const SHENG_XIANG = { 木火:'钻木取火，木柴燃尽成火', 火土:'火烧成灰，灰归于土', 土金:'金石出自土石之中',
  金水:'金属凝露，销熔则为液', 水木:'草木得水浇灌才长得起来' };
const KE_XIANG = { 木土:'树根破土而出', 土水:'水来土掩，堤坝拦水', 水火:'水能灭火', 火金:'烈火熔金', 金木:'刀斧砍木' };
const PILLAR_MEAN = { 年柱:'祖上与底色', 月柱:'出生时节、父母与环境', 日柱:'本人（日主）与配偶', 时柱:'晚景与子女' };
const RELS = ['生','被生','克','被克'];
const shuffleA = a => a.slice().sort(() => Math.random() - .5);

/* 出题兜底：保证「正解一定在选项里」，且选项不重复、不少于两项。
   个别考点在特殊盘面上（如某一行计数为零、藏干取空）可能生成不含正解的选项集，
   这里统一兜住，避免随机偶发的坏题。 */
function genStep(k, r) {
  let t = null;
  try { t = genStepRaw(k, r); } catch (e) { t = null; }
  if (!t || !t.q || t.ans == null || t.ans === '') {
    // 这张盘上此考点出不了题 → 先退到同族「依盘」考点（仍是推理题），避免掉出蒙学堂级填空
    const lv = KEY_LV[k] || 2;
    const chain = FB_BY_LV[lv] || FB_BY_LV[2];
    for (let i = 0; i < chain.length && (!t || !t.q); i++) {
      try { const x = genStepRaw(chain[i], r); if (x && x.q && x.ans != null && x.ans !== '') t = x; } catch (e) { /* 换下一个 */ }
    }
    if (!t || !t.q) {
      // 最后才用与盘无关的基础题，并打标记（审计要盯这个比例）
      try { t = paramQ('concept', 1)[0] || null; } catch (e) { t = null; }
      if (t) t._fb = true;
    }
    if (!t) return null;
  }
  if (!Array.isArray(t.opts)) t.opts = [];
  const o = [];
  t.opts.forEach(x => { if (x != null && x !== '' && o.indexOf(x) < 0) o.push(x); });
  if (o.indexOf(t.ans) < 0) o.unshift(t.ans);
  if (o.length < 4) o.push('以上皆非');
  if (o.length < 2) o.push('暂无');
  t.opts = shuffleA(o);
  return t;
}

/* 十神判定：日主 dm 见某干 g */
function shiShenOf(dm, g) {
  const a = GAN5[dm], b = GAN5[g];
  const same = (GAN_A.indexOf(dm) % 2) === (GAN_A.indexOf(g) % 2);
  if (b === a) return same ? '比肩' : '劫财';
  if (SHENG[a] === b) return same ? '食神' : '伤官';
  if (SHENG[b] === a) return same ? '偏印' : '正印';
  if (KE[a] === b) return same ? '偏财' : '正财';
  if (KE[b] === a) return same ? '七杀' : '正官';
  return '比肩';
}
/* 纳音映射：抽样若干张盘，收集干支→纳音（懒加载，只建一次） */
let NAYIN_MAP = null;
function nayinMap() {
  if (NAYIN_MAP) return NAYIN_MAP;
  NAYIN_MAP = {};
  for (let i = 0; i < 30; i++) {
    try {
      const g = mkGuest();
      (g.r.pillars || []).forEach(p => { if (p.nayin) NAYIN_MAP[p.gz] = p.nayin; });
    } catch (e) {}
  }
  return NAYIN_MAP;
}

/* ---------- 参数化题工厂：每次调用随机取一组参数 ---------- */
const QF = {
  /* 天干 */
  ganIdx() { const g = rnd(GAN_A), i = GAN_A.indexOf(g);
    return { q:'「' + g + '」在十天干里排第几位？', opts:mkOpts(NUMCN.slice(0, 10).map(n => '第' + n + '位'), '第' + NUMCN[i] + '位', 4), ans:'第' + NUMCN[i] + '位',
      hint:'顺着甲一、乙二数过去。', exp:'十天干次第：' + GAN_A.join('') + '。「' + g + '」排第' + NUMCN[i] + '。位次定阴阳——单数位为阳干。' }; },
  ganNext() { const i = Math.floor(Math.random() * 10), g = GAN_A[i], nx = GAN_A[(i + 1) % 10];
    return { q:'排在「' + g + '」后一位的天干，是哪一个？', opts:mkOpts(GAN_A, nx, 4), ans:nx,
      hint:'数到癸，再往后就从头回甲。', exp:'「' + g + '」之后是「' + nx + '」。天干十位轮转，癸之后回到甲。' }; },
  ganPrev() { const i = Math.floor(Math.random() * 10), g = GAN_A[i], pv = GAN_A[(i + 9) % 10];
    return { q:'排在「' + g + '」前一位的天干，是哪一个？', opts:mkOpts(GAN_A, pv, 4), ans:pv,
      hint:'甲前面一位是癸。', exp:'「' + g + '」之前是「' + pv + '」。倒着数也要熟——配六十甲子时常用。' }; },
  ganWx() { const g = rnd(GAN_A), w = GAN5[g];
    return { q:'「' + g + '」属哪一行？', opts:mkOpts(WXS, w, 4), ans:w,
      hint:'十干配五行：甲乙木、丙丁火、戊己土、庚辛金、壬癸水。', exp:'「' + g + '」属' + w + '（' + (GAN_A.indexOf(g) % 2 === 0 ? '阳' : '阴') + w + '）。这是后面定十神的第一步。' }; },
  ganYy() { const g = rnd(GAN_A), a = GAN_A.indexOf(g) % 2 === 0 ? '阳干' : '阴干';
    return { q:'「' + g + '」是阳干还是阴干？', opts:['阳干','阴干'], ans:a,
      hint:'排单数位为阳，双数位为阴。', exp:'「' + g + '」是' + a + '。阴阳决定十神分「正」还是「偏」——同性为偏，异性为正。' }; },
  ganFang() { const g = rnd(GAN_A), f = WX_FANG[GAN5[g]];
    return { q:'「' + g + '」配的方位是？', opts:mkOpts(['东方','南方','中央','西方','北方'], f, 4), ans:f,
      hint:'先看它属哪一行，再配方位。', exp:'「' + g + '」属' + GAN5[g] + '，配' + f + '。东木、南火、中土、西金、北水。' }; },
  ganPair() { const i = Math.floor(Math.random() * 5), w = WXS[i], p = GAN_PAIR[i];
    return { q:'十天干里同属「' + w + '」的，是哪两位？', opts:mkOpts(GAN_PAIR, p, 4), ans:p,
      hint:'两干一行，一阳一阴。', exp:GAN_PAIR[i].split('').join('、') + '同属' + w + '：前者为阳，后者为阴。' }; },
  ganWxYy() { const i = Math.floor(Math.random() * 5), yy = Math.random() < .5 ? '阳' : '阴', w = WXS[i];
    const g = GAN_PAIR[i][yy === '阳' ? 0 : 1];
    return { q:'下面哪个天干，是「' + yy + w + '」？', opts:mkOpts(GAN_A, g, 4), ans:g,
      hint:'先定行，再定阴阳。', exp:'「' + yy + w + '」就是「' + g + '」。行定其性，阴阳定其刚柔——这一层分不清，十神就定不准。' }; },
  ganWxSame() { const i = Math.floor(Math.random() * 5), p = GAN_PAIR[i], wrong = [];
    while (wrong.length < 3) { const a = rnd(GAN_A), b = rnd(GAN_A); if (a !== b && GAN5[a] === GAN5[b] && GAN_PAIR.indexOf(a + b) < 0 && wrong.indexOf(a + b) < 0) wrong.push(a + b); }
    return { q:'下面哪两位天干同属一行？', opts:shuffleA([p].concat(wrong)), ans:p,
      hint:'两干要落在同一行上。', exp:'「' + p + '」同属' + WXS[i] + '。其余几对隔着行，凑不到一块。' }; },

  /* 地支 */
  zhiIdx() { const z = rnd(ZHI_A), i = ZHI_A.indexOf(z);
    return { q:'「' + z + '」在十二地支里排第几位？', opts:mkOpts(NUMCN.map(n => '第' + n + '位'), '第' + NUMCN[i] + '位', 4), ans:'第' + NUMCN[i] + '位',
      hint:'子一、丑二……顺着数。', exp:'十二地支次第：' + ZHI_A.join('') + '。「' + z + '」排第' + NUMCN[i] + '。' }; },
  zhiNext() { const i = Math.floor(Math.random() * 12), z = ZHI_A[i], nx = ZHI_A[(i + 1) % 12];
    return { q:'排在「' + z + '」后一位的地支，是哪一个？', opts:mkOpts(ZHI_A, nx, 4), ans:nx,
      hint:'到亥之后回到子。', exp:'「' + z + '」之后是「' + nx + '」。地支十二位轮转，亥之后回到子。' }; },
  zhiPrev() { const i = Math.floor(Math.random() * 12), z = ZHI_A[i], pv = ZHI_A[(i + 11) % 12];
    return { q:'排在「' + z + '」前一位的地支，是哪一个？', opts:mkOpts(ZHI_A, pv, 4), ans:pv,
      hint:'子前面一位是亥。', exp:'「' + z + '」之前是「' + pv + '」。' }; },
  zhiSx() { const z = rnd(ZHI_A), b = BEAST[z];
    return { q:'地支「' + z + '」配的生肖是什么？', opts:mkOpts(['鼠','牛','虎','兔','龙','蛇','马','羊','猴','鸡','狗','猪'], b, 4), ans:b,
      hint:'生肖顺着地支排，鼠打头。', exp:'「' + z + '」配' + b + '。生肖跟着年支走，不跟着日子走。' }; },
  zhiHour() { const z = rnd(ZHI_A), h = ZHI_HOUR[z];
    return { q:'「' + z + '时」是现在的几点到几点？', opts:mkOpts(Object.keys(ZHI_HOUR).map(k => ZHI_HOUR[k]), h, 4), ans:h,
      hint:'子时夜半起头，往后每两时辰一位。', exp:'「' + z + '时」即' + h + '。十二时辰从子时（23–1 点）起算。' }; },
  zhiHourRev() { const z = rnd(ZHI_A), h = ZHI_HOUR[z];
    return { q:'「' + h + '」是哪个时辰？', opts:mkOpts(ZHI_A, z, 4), ans:z,
      hint:'倒着对一遍时辰表。', exp:h + '是「' + z + '」时。' }; },
  zhiMonth() { const z = rnd(ZHI_A), m = ZHI_MONTH[z];
    return { q:'地支「' + z + '」，建的是农历几月？', opts:mkOpts(['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','冬月','腊月'], m, 4), ans:m,
      hint:'寅起正月，顺着数。', exp:'「' + z + '」为' + m + '。命理的月看节气不看出一——立春一过才算寅月。' }; },
  zhiMonthRev() { const z = rnd(ZHI_A), m = ZHI_MONTH[z];
    return { q:'农历' + m + '，地支是什么？', opts:mkOpts(ZHI_A, z, 4), ans:z,
      hint:'正月建寅。', exp:m + '建「' + z + '」。' }; },
  zhiWx() { const z = rnd(ZHI_A), w = ZHI5[z];
    return { q:'地支「' + z + '」属哪一行？', opts:mkOpts(WXS, w, 4), ans:w,
      hint:'亥子水、寅卯木、巳午火、申酉金、辰戌丑未土。', exp:'「' + z + '」属' + w + '。地支也有自己的五行——只看天干会漏掉一半力量。' }; },
  zhiYy() { const z = rnd(ZHI_A), a = ZHI_A.indexOf(z) % 2 === 0 ? '阳支' : '阴支';
    return { q:'地支「' + z + '」是阳支还是阴支？', opts:['阳支','阴支'], ans:a,
      hint:'与天干同一规矩：单数位为阳。', exp:'「' + z + '」是' + a + '。子寅辰午申戌为阳，丑卯巳未酉亥为阴。' }; },
  zhiWxGroup() { const i = Math.floor(Math.random() * 5), w = WXS[i], g = ZHI_WX_GROUP[i];
    return { q:'十二地支里同属「' + w + '」的，是哪几个？', opts:mkOpts(ZHI_WX_GROUP, g, 4), ans:g,
      hint:'地支五行是三比一：四土两木两火两金两水。', exp:g.split('').join('、') + '同属' + w + '。' }; },

  /* 五行关系 */
  wxSheng() { const w = rnd(WXS), a = SHENG[w];
    return { q:'「' + w + '」生哪一行？', opts:mkOpts(WXS, a, 4), ans:a,
      hint:'顺圈往前一步。', exp:w + '生' + a + '——' + (SHENG_XIANG[w + a] || '这是古人对万物相生的归纳') + '。' }; },
  wxShengMe() { const w = rnd(WXS), a = SHENG_ME[w];
    return { q:'哪一生「' + w + '」？', opts:mkOpts(WXS, a, 4), ans:a,
      hint:'倒着走一圈。', exp:a + '生' + w + '。这一位在命理里叫「印绶」——庇护你的那一股。' }; },
  wxKe() { const w = rnd(WXS), a = KE[w];
    return { q:'「' + w + '」克哪一行？', opts:mkOpts(WXS, a, 4), ans:a,
      hint:'隔一位跳着来。', exp:w + '克' + a + '——' + (KE_XIANG[w + a] || '取象于生活观察') + '。' }; },
  wxKeMe() { const w = rnd(WXS), a = KE_ME[w];
    return { q:'哪一行克「' + w + '」？', opts:mkOpts(WXS, a, 4), ans:a,
      hint:'想想谁能制住它。', exp:a + '克' + w + '。克我的那一位，命理里叫「官杀」。' }; },
  wxRel() { const a = rnd(WXS); let b = rnd(WXS); let guard = 0; while (b === a && guard++ < 20) b = rnd(WXS);
    let ans = '';
    if (SHENG[a] === b) ans = a + '生' + b; else if (SHENG[b] === a) ans = b + '生' + a;
    else if (KE[a] === b) ans = a + '克' + b; else ans = b + '克' + a;
    const opts = [ans]; const fakes = [a + '生' + b, b + '生' + a, a + '克' + b, b + '克' + a].filter(x => x !== ans);
    shuffleA(fakes).forEach(x => { if (opts.length < 4) opts.push(x); });
    return { q:'「' + a + '」与「' + b + '」，是生克里的哪一种关系？', opts:shuffleA(opts), ans:ans,
      hint:'先问：它俩是相生还是相克？再看谁在前头。', exp:ans.slice(0, 1) + '与' + ans.slice(2, 3) + '：' + ans + '。相生顺着走，相克隔一位——两条链条要分清。' }; },
  wxXing() { const w = rnd(WXS), x = WX_XING[w];
    return { q:'「' + x + '」说的是哪一行的特性？', opts:mkOpts(WXS, w, 4), ans:w,
      hint:'《尚书·洪范》里那五句。', exp:'「' + w + '曰' + x + '」——' + WX_XING_TXT[w] + '。说的是状态与趋向，不是材料。' }; },
  wxFang() { const w = rnd(WXS), f = WX_FANG[w];
    return { q:'「' + w + '」配的方位是？', opts:mkOpts(['东方','南方','中央','西方','北方'], f, 4), ans:f,
      hint:'东南中西北，各归一行。', exp:w + '配' + f + '。方位是五行最直观的一层取象。' }; },
  wxSeason() { const w = rnd(WXS), s = WX_SEASON[w];
    return { q:'「' + w + '」主哪个季节？', opts:mkOpts(['春','夏','长夏（四季之交）','秋','冬'], s, 4), ans:s,
      hint:'木主生发，火主炎上，各对应一段时令。', exp:w + '主' + s + '。时令是五行最要紧的一层——命理看月令，看的就是它。' }; },
  wxColor() { const w = rnd(WXS), c = WX_COLOR[w];
    return { q:'「' + w + '」配的颜色是？', opts:mkOpts(['青','赤','黄','白','黑'], c, 4), ans:c,
      hint:'青赤黄白黑，五色配五行。', exp:w + '配' + c + '色。' }; },
  wxChainSheng() { const i = Math.floor(Math.random() * 5), step = Math.random() < .5 ? 2 : 3;
    let cur = WXS[i], seq = [cur];
    for (let s = 0; s < step; s++) { cur = SHENG[cur]; seq.push(cur); }
    const q = seq.slice(0, -1).join(' → ') + ' → ？';
    return { q:'顺着相生往下接：' + q, opts:mkOpts(WXS, seq[seq.length - 1], 4), ans:seq[seq.length - 1],
      hint:'一圈是木火土金水，顺着走。', exp:seq.join(' → ') + '。相生是个闭环，没有起点也没有终点。' }; },
  wxChainKe() { const i = Math.floor(Math.random() * 5), step = Math.random() < .5 ? 2 : 3;
    let cur = WXS[i], seq = [cur];
    for (let s = 0; s < step; s++) { cur = KE[cur]; seq.push(cur); }
    return { q:'顺着相克往下接：' + seq.slice(0, -1).join(' → ') + ' → ？', opts:mkOpts(WXS, seq[seq.length - 1], 4), ans:seq[seq.length - 1],
      hint:'相克隔一位跳：木土水火金。', exp:seq.join(' → ') + '。相克是隔位相克，与相生那条链别混。' }; },
  wxShenName() { const p = rnd(SHI_REL), rev = Math.random() < .5;
    return rev
      ? { q:'十神里「' + p[1] + '」，说的是哪一种关系？', opts:mkOpts(SHI_REL.map(x => x[0]), p[0], 4), ans:p[0],
          hint:'十神就是给五种关系起的名。', exp:'「' + p[1] + '」即' + p[0] + '——' + p[1] + '在命理里主' + (p[1] === '印绶' ? '庇护与教养' : p[1] === '食伤' ? '表达与流露' : p[1] === '官杀' ? '管束与磨砺' : p[1] === '财' ? '经营与资源' : '同辈与助力') + '。' }
      : { q:'命理里「' + p[0] + '」，叫什么？', opts:mkOpts(SHI_REL.map(x => x[1]), p[1], 4), ans:p[1],
          hint:'十神的名字就那五个大类。', exp:p[0] + '为' + p[1] + '。先把这五大类记牢，再分正偏。' }; },
  wxShengXiang() { const ks = Object.keys(SHENG_XIANG), k = rnd(ks), rev = Math.random() < .5;
    return rev
      ? { q:'「' + SHENG_XIANG[k] + '」——这一幕说的是哪一对相生？', opts:mkOpts(ks.map(x => x[0] + '生' + x[1]), k[0] + '生' + k[1], 4), ans:k[0] + '生' + k[1],
          hint:'先找出画面里谁养活了谁。', exp:'取象于' + SHENG_XIANG[k] + '，故记作' + k[0] + '生' + k[1] + '。五行取象都来自这种朴素观察。' }
      : { q:'「' + k[0] + '生' + k[1] + '」的取象是？', opts:mkOpts(ks.map(x => SHENG_XIANG[x]), SHENG_XIANG[k], 4), ans:SHENG_XIANG[k],
          hint:'回到生活里找那一幕。', exp:SHENG_XIANG[k] + '——所以记作' + k[0] + '生' + k[1] + '。' }; },
  wxKeXiang() { const ks = Object.keys(KE_XIANG), k = rnd(ks), rev = Math.random() < .5;
    return rev
      ? { q:'「' + KE_XIANG[k] + '」——这一幕说的是哪一对相克？', opts:mkOpts(ks.map(x => x[0] + '克' + x[1]), k[0] + '克' + k[1], 4), ans:k[0] + '克' + k[1],
          hint:'看谁制住了谁。', exp:KE_XIANG[k] + '，故记作' + k[0] + '克' + k[1] + '。' }
      : { q:'「' + k[0] + '克' + k[1] + '」的取象是？', opts:mkOpts(ks.map(x => KE_XIANG[x]), KE_XIANG[k], 4), ans:KE_XIANG[k],
          hint:'相克说的往往是「制住」。', exp:KE_XIANG[k] + '——所以记作' + k[0] + '克' + k[1] + '。克不是「坏」，是制约。' }; },

  /* 十神 */
  shiCalc() { const dm = rnd(GAN_A); let g = rnd(GAN_A); let guard = 0; while (g === dm && guard++ < 20) g = rnd(GAN_A);
    const ss = shiShenOf(dm, g);
    return { q:'日主是「' + dm + '」，见天干「' + g + '」——这一字是它的什么十神？', opts:mkOpts(SHISHEN, ss, 4), ans:ss,
      hint:'先定日主五行（' + GAN5[dm] + '），再看这一字与它是生是克、同性还是异性。',
      exp:'「' + dm + '」见「' + g + '」为' + ss + '。' + (SHISHEN_DEF[ss] || '') + '十神是关系词，不是吉凶标签。' }; },
  shiName() { const p = rnd(SHI_FULL), rev = Math.random() < .5;
    return rev
      ? { q:'十神「' + p[0] + '」，是哪种关系、哪一性？', opts:mkOpts(SHI_FULL.map(x => x[1]), p[1], 4), ans:p[1],
          hint:'同性为偏（比肩/食神/偏财/七杀/偏印），异性为正。', exp:'「' + p[0] + '」＝' + p[1] + '。（' + (SHISHEN_DEF[p[0]] || '') + '）' }
      : { q:'「' + p[1] + '」这个十神，叫什么名字？', opts:mkOpts(SHISHEN, p[0], 4), ans:p[0],
          hint:'五种关系 × 同性异性 ＝ 十个名字。', exp:'「' + p[1] + '」即' + p[0] + '。（' + (SHISHEN_DEF[p[0]] || '') + '）' }; },

  /* 阴阳配对 */
  yyPairGan() { const yang = Math.random() < .5;
    const ans = yang ? '甲丙戊庚壬' : '乙丁己辛癸';
    const fakes = [];
    while (fakes.length < 3) { const s = shuffleA(GAN_A).slice(0, 5).join(''); if (s !== ans && fakes.indexOf(s) < 0) fakes.push(s); }
    return { q:'下面哪一排，全是「' + (yang ? '阳' : '阴') + '干」？', opts:shuffleA([ans].concat(fakes)), ans:ans,
      hint:'单数位为阳，双数位为阴。', exp:'甲丙戊庚壬为阳干，乙丁己辛癸为阴干。' }; },
  yyPairZhi() { const g = rnd(GAN_A), yang = GAN_A.indexOf(g) % 2 === 0;
    const ok = ZHI_A.filter(z => (ZHI_A.indexOf(z) % 2 === 0) === yang), no = ZHI_A.filter(z => (ZHI_A.indexOf(z) % 2 === 0) !== yang);
    const ans = rnd(ok);
    return { q:'「' + g + '」是' + (yang ? '阳' : '阴') + '干，它能配下面哪个地支？', opts:mkOpts([ans].concat(shuffleA(no).slice(0, 3)), ans, 4), ans:ans,
      hint:'阳干只配阳支，阴干只配阴支。', exp:'「' + g + '」可配「' + ans + '」。阳配阳、阴配阴——这条规矩决定了六十甲子只有六十组。' }; },
  yyJudge() { const g = rnd(GAN_A), z = rnd(ZHI_A);
    const ok = (GAN_A.indexOf(g) % 2) === (ZHI_A.indexOf(z) % 2);
    return { q:'「' + g + z + '」这一组干支，配得成吗？', opts:['配得成','配不成'], ans:ok ? '配得成' : '配不成',
      hint:'看两个字的阴阳是不是一头。', exp:ok ? '配得成——同为' + (GAN_A.indexOf(g) % 2 === 0 ? '阳' : '阴') + '，可以成组。' : '配不成——' + g + '为' + (GAN_A.indexOf(g) % 2 === 0 ? '阳' : '阴') + '、' + z + '为' + (ZHI_A.indexOf(z) % 2 === 0 ? '阳' : '阴') + '，阴阳不配。' }; },

  /* 四柱结构（用随机干支串当示例盘，不用真实排盘） */
  panCol() { const jz = jiaziList(), p = [0, 1, 2, 3].map(() => rnd(jz));
    const labels = ['年柱','月柱','日柱','时柱'], i = Math.floor(Math.random() * 4);
    const kind = Math.floor(Math.random() * 4);
    const shown = p.join('　');
    if (kind === 0) { const w = rnd(WXS), n = p.filter(x => GAN5[x[0]] === w).length;
      return { q:'示例盘「' + shown + '」中，天干属「' + w + '」的有几柱？', opts:mkOpts(['0 柱','1 柱','2 柱','3 柱','4 柱'], n + ' 柱', 4), ans:n + ' 柱',
        hint:'先认四个天干各属什么行，再数。',
        exp:'四个天干（' + p.map(x => x[0]).join('') + '）里，属' + w + '的有 ' + n + ' 柱。认四柱先拆成干支两排看。' }; }
    if (kind === 1) { const g = p[i][0];
      return { q:'示例盘「' + shown + '」中，天干「' + g + '」落在哪一柱？', opts:mkOpts(labels, labels[i], 4), ans:labels[i],
        hint:'四柱自左而右：年、月、日、时——逐柱找。',
        exp:'「' + g + '」在' + labels[i] + '上。认四柱的位置是看盘的第一步：年左起第一，时在最右。' }; }
    if (kind === 2) { const x = p[i], w = ZHI5[x[1]] || '土';
      return { q:'示例盘「' + shown + '」的' + labels[i] + '地支，属哪一行？', opts:mkOpts(WXS, w, 4), ans:w,
        hint:'先找到' + labels[i] + '的地支，再按地支配五行归行。',
        exp:labels[i] + '地支「' + x[1] + '」属' + w + '。看柱要上下都看：干一五行、支一五行。' }; }
    return { q:'示例盘「' + shown + '」的日主（代表本人的那个字），是哪个？', opts:mkOpts(GAN_A, p[2][0], 4), ans:p[2][0],
      hint:'日主在日柱上头。', exp:'日主是「' + p[2][0] + '」。日柱天干代表本人，这是全盘的中心。' }; },
  siZhu() { const ks = Object.keys(PILLAR_MEAN), k = rnd(ks), rev = Math.random() < .5;
    return rev
      ? { q:'要看「' + PILLAR_MEAN[k] + '」，主要看哪一柱？', opts:mkOpts(ks, k, 4), ans:k,
          hint:'年看祖上、月看时节、日看自己、时看晚景。', exp:'「' + PILLAR_MEAN[k] + '」主要看' + k + '。' }
      : { q:'「' + k + '」主要看的是什么？', opts:mkOpts(ks.map(x => PILLAR_MEAN[x]), PILLAR_MEAN[k], 4), ans:PILLAR_MEAN[k],
          hint:'年、月、日、时各管一段。', exp:k + '主' + PILLAR_MEAN[k] + '。' }; },

  /* 六十甲子 */
  jiaziNext() { const jz = jiaziList(), i = Math.floor(Math.random() * 60), nx = jz[(i + 1) % 60];
    return { q:'「' + jz[i] + '」往后一组干支是什么？', opts:mkOpts(jz, nx, 4), ans:nx,
      hint:'天干地支各进一位。', exp:'「' + jz[i] + '」之后是「' + nx + '」。六十甲子顺推：干支各进一位，到癸亥再回甲子。' }; },
  jiaziPrev() { const jz = jiaziList(), i = Math.floor(Math.random() * 60), pv = jz[(i + 59) % 60];
    return { q:'「' + jz[i] + '」往前一组干支是什么？', opts:mkOpts(jz, pv, 4), ans:pv,
      hint:'天干地支各退一位。', exp:'「' + jz[i] + '」之前是「' + pv + '」。' }; },
  jiaziIdx() { const jz = jiaziList(), i = Math.floor(Math.random() * 60), a = '第 ' + (i + 1) + ' 位';
    const fakes = []; while (fakes.length < 3) { const n = '第 ' + (Math.floor(Math.random() * 60) + 1) + ' 位'; if (n !== a && fakes.indexOf(n) < 0) fakes.push(n); }
    return { q:'「' + jz[i] + '」在六十甲子里排第几位？', opts:shuffleA([a].concat(fakes)), ans:a,
      hint:'甲子为第一位，往后顺数。', exp:'「' + jz[i] + '」排第 ' + (i + 1) + ' 位。六十为一周，故称「六十花甲」。' }; },
  jiaziRule() { const jz = jiaziList(), bad = [];
    while (bad.length < 1) { const g = rnd(GAN_A), z = rnd(ZHI_A); if ((GAN_A.indexOf(g) % 2) !== (ZHI_A.indexOf(z) % 2)) bad.push(g + z); }
    const good = [], gseen = {};
    while (good.length < 3) { const x = rnd(jz); if (!gseen[x] && x !== bad[0]) { gseen[x] = 1; good.push(x); } }
    return { q:'下面哪一组干支是不可能出现的？', opts:shuffleA([bad[0]].concat(good)), ans:bad[0],
      hint:'阳干配阳支，阴干配阴支——掺不到一块。', exp:'「' + bad[0] + '」阴阳不配，六十甲子里没有这一组。正因为这条规矩，十干十二支只轮出六十组。' }; },
  /* 纳音 */
  nayinOf() { const m = nayinMap(), ks = Object.keys(m); if (!ks.length) return null;
    const gz = rnd(ks), ny = m[gz];
    return { q:'「' + gz + '」的纳音，是哪一句意象？', opts:mkOpts(NAYIN, ny, 4), ans:ny,
      hint:'六十甲子配三十种纳音意象。', exp:'「' + gz + '」纳音为「' + ny + '」。纳音是古人给干支配的诗意注脚，作意象看，不作论断。' }; },
};

/* 蒙学堂十课的组卷配方：[工厂名, 取几道]，合计 ≥50 */
const MENG_TAGS = [
  [['ganIdx',5],['ganNext',4],['ganPrev',4],['ganWx',8],['ganYy',8],['ganFang',8],['ganPair',5],['ganWxYy',8],['concept',8]],
  [['zhiIdx',5],['zhiNext',4],['zhiPrev',4],['zhiSx',16],['zhiHour',12],['zhiWx',12],['zhiYy',12],['concept',6]],
  [['ganYy',10],['zhiYy',12],['yyPairGan',10],['yyPairZhi',12],['yyJudge',8],['concept',6]],
  [['wxXing',5],['wxFang',5],['wxSeason',5],['wxColor',5],['wxSheng',5],['wxShengMe',5],['wxKe',5],['wxKeMe',5],['wxRel',15],['concept',8]],
  [['wxSheng',5],['wxShengMe',5],['wxRel',15],['wxChainSheng',10],['wxShenName',8],['wxShengXiang',10],['concept',6]],
  [['wxKe',5],['wxKeMe',5],['wxRel',15],['wxChainKe',10],['wxShenName',8],['wxKeXiang',10],['concept',6]],
  [['ganWx',10],['ganPair',5],['ganWxYy',10],['ganFang',10],['ganYy',8],['ganWxSame',10],['concept',6]],
  [['zhiMonth',12],['zhiMonthRev',12],['zhiHour',12],['zhiHourRev',12],['zhiSx',10],['zhiWx',10],['concept',6]],
  [['panCol',40],['siZhu',12],['concept',8]],
  [['jiaziNext',15],['jiaziPrev',12],['jiaziIdx',12],['jiaziRule',10],['concept',6]],
];
/* 概念题总库：蒙学堂现有五题 × 十课，另加通用防呆题 */
const CONCEPT_Q = (function () {
  const all = [];
  CURRICULUM.filter(c => c.hall === 0).forEach(c => (c.ask || []).forEach(t => all.push(t)));
  return all;
})();

function paramQ(key, n) {
  const out = [], seen = {};
  if (key === 'concept') {
    const arr = shuffleA(CONCEPT_Q);
    for (let i = 0; i < arr.length && out.length < n; i++) {
      const s = arr[i].q + '||' + arr[i].ans;
      if (seen[s]) continue; seen[s] = 1; out.push(arr[i]);
    }
    return out;
  }
  const f = QF[key]; if (!f) return out;
  let guard = 0;
  while (out.length < n && guard++ < n * 40) {
    let t = null; try { t = f(); } catch (e) { t = null; }
    if (!t || !t.q || !t.opts || t.opts.indexOf(t.ans) < 0) continue;
    const s = t.q + '||' + t.ans;
    if (seen[s]) continue;
    seen[s] = 1; out.push(t);
  }
  return out;
}
function dedupeQ(arr) {
  const seen = {}, out = [];
  arr.forEach(t => { if (!t || !t.q) return; const s = t.q + '||' + t.ans; if (seen[s]) return; seen[s] = 1; out.push(t); });
  return out;
}
/* 组卷：蒙学堂＝概念+参数化；识盘/断局＝12 张随机盘 × 每课 10 个考点 */
function buildPool(c) {
  // 六壬课走独立出题引擎：六壬课 id 也是 1–12，若沿用 hall===0 分支会取
  // 八字蒙学堂的 MENG_TAGS[id-1]，等于给用户出八字题。故按 course 分流。
  if (c.course === C_LIUREN) {
    // 小六壬 12 课（id 1–12）走六宫顺数那套；大六壬 24 课（id 13–36）走天地盘四课三传那套。
    // ⚠️ 分派放在本文件而非 quiz-liuren.js：quiz-liuren-da.js 要 import 它的 dedupe，
    //    反向再 import 会成环。
    const poolLR = c.id >= 13 ? buildPoolLiurenDa(c) : buildPoolLiuren(c);
    // 打上课程标记：卷面据此可验「这一题是本门的题」，verify 也靠它（题面随机，没法靠文本比对）
    poolLR.forEach((t) => { if (t) t._course = C_LIUREN; });
    return poolLR;
  }
  if (c.hall === 0) {
    const out = (c.ask || []).slice();
    (MENG_TAGS[c.id - 1] || [['concept', 50]]).forEach(t => { out.push.apply(out, paramQ(t[0], t[1])); });
    // 本课考点空间不足时（如「六十甲子」只有顺逆数序几类），用基础题补足
    const pool0 = dedupeQ(out);
    return pool0.length >= 50 ? pool0 : fillPool(pool0, 50);
  }
  // 2026-09-29：并入本课手编题（旧逻辑只让蒙学堂吃 ask，识盘/断局堂 26 课的手编题写了也抽不到）
  /* 2026-09-29c：手编题自带盘面（题干写「一造：甲木日主生于寅月…」），不随客人盘变化，
   * 因此没有 _h，会被 pickQuestions 的分组逻辑整组跳过——等于写了也白写。
   * 这里给它们打 _case 标记并挂一个稳定的组号（CASE+课号），由抽题环节单独掺进卷子；
   * 用 Object.assign 复制一份，避免污染模块级的 ask 常量。 */
  const out = (c.ask || []).map(a => Object.assign({}, a, { _case: 1, _h: 'CASE' + c.id }));
  /* 2026-09-29b：去重口径改为「盘内去重」。
   * 旧逻辑是跨盘全局去重（q+ans 相同只留一份），而月支、年支这类取值只有 12 种，
   * 24 张盘里大量题干撞车被删掉——结果一张盘平均只剩 6~7 题，抽 10 题时 fresh 不够，
   * 只能靠 tryFill 补填空题（断局堂卷子掉出蒙学堂级题目的根因）。
   * 按盘分组去重后，一张盘能出满槽位数，卷面才撑得住。 */
  const byPan = {};
  // 2026-09-29：16 → 24 位客人，题池宽出余量（旧池常贴 50 边缘，抖动即不足）
  for (let i = 0; i < 24; i++) {
    const g = mkGuest();
    const h = g.r.pillars.map(p => p.gz).join('');
    (c.keys || []).forEach(k => {
      let t = null; try { t = genStep(k, g.r); } catch (e) { t = null; }
      if (!t || !t.q || !t.opts || t.opts.indexOf(t.ans) < 0) return;
      t._h = h; t._g = g;
      (byPan[h] = byPan[h] || []).push(t);
    });
  }
  let pool = dedupeQ(out);           // 手编题与盘无关，按题干全局去重
  Object.keys(byPan).forEach(h => { dedupeQ(byPan[h]).forEach(t => pool.push(t)); });
  /* 兜底：去重后不足 50，先换客人多跑几轮依盘题（仍是推理题），万不得已才补基础题（打 _fb 供审计） */
  if (pool.length < 50) {
    for (let i = 0; i < 12 && pool.length < 50; i++) {
      const g = mkGuest();
      (c.keys || []).forEach(k => {
        if (pool.length >= 50) return;
        let t = null; try { t = genStep(k, g.r); } catch (e) { t = null; }
        if (!t || !t.q || !t.opts || t.opts.indexOf(t.ans) < 0) return;
        t._h = g.r.pillars.map(p => p.gz).join(''); t._g = g;
        const have = {}; pool.forEach(x => { have[x.q + '||' + x.ans] = 1; });
        if (!have[t.q + '||' + t.ans]) pool.push(t);
      });
    }
  }
  if (pool.length < 50) {
    const fb = ['wxRel','ganWx','zhiWx','shiCalc','wxSheng','wxKe','zhiSx','jiaziNext','shiName','wxXing','wxChainSheng','wxChainKe','ganIdx','zhiMonth','wxShengMe','wxKeMe'];
    for (let i = 0; i < fb.length && pool.length < 50; i++) {
      const have = {}; pool.forEach(t => have[t.q + '||' + t.ans] = 1);
      const add = paramQ(fb[i], 8).filter(t => !have[t.q + '||' + t.ans]);
      add.forEach(t => { t._fb = true; });
      pool = pool.concat(add);
    }
  }
  return pool;
}
/* 抽题：避开已考过的题（蒙学）/已考过的盘（识盘、断局） */
const LESSON_N = [5, 10, 10];     // 蒙学 5 题，识盘 10 题，断局 10 题
function pickQuestions(c, n) {
  if (!PROG.seen) PROG.seen = {};
  if (!PROG.pan) PROG.pan = {};
  const pool = buildPool(c);
  const sg = t => t.q + '||' + t.ans;
  /* ⚠️ 2026-10-02：六壬课（hall 1/2/3 的大六壬 24 课）此前也走上面那条「按盘分组」的路，
   * 可六壬题根本不带 _h（客人盘哈希，八字识盘/断局堂才生成），整组被 `if (!t._h) return` 跳过
   * —— 分组为空 → 取盘下标报错 → 上层 catch 成 null → 整卷 0 题。断课堂考选就是这么空掉的。
   * 非八字课一律走「按题干去重」这条路（与蒙学堂同款，不依赖盘）。 */
  if (c.hall === 0 || (c.course && c.course !== C_BAZI)) {
    let seen = PROG.seen[c.id] || [];
    let fresh = pool.filter(t => seen.indexOf(sg(t)) < 0);
    if (fresh.length < n) { seen = []; fresh = pool.slice(); }
    const out = shuffleA(fresh).slice(0, n);
    const askQ = (c.ask || []).map(a => a.q);
    if (askQ.length && !out.some(t => askQ.indexOf(t.q) >= 0)) out[Math.floor(Math.random() * out.length)] = rnd(c.ask);
    PROG.seen[c.id] = seen.concat(out.map(sg)).slice(-400);
    SAVE();
    return { qs: out, guest: mkGuest() };
  }
  const groups = {};
  const caseQs = [];
  pool.forEach(t => {
    if (t._case) { caseQs.push(t); return; }   // 手编案例题不占盘组，单独掺卷
    if (!t._h) return;
    (groups[t._h] = groups[t._h] || []).push(t);
  });
  const ks = Object.keys(groups).filter(k => groups[k].length >= n);
  const keys = ks.length ? ks : Object.keys(groups);
  let used = PROG.pan[c.id] || [];
  let cand = keys.filter(k => used.indexOf(k) < 0);
  if (!cand.length) { used = []; cand = keys; }
  // 在候选盘里，挑「与已考过题目重叠最少」的那一张，重修撞题率更低
  const seen0 = PROG.seen[c.id] || [];
  const score = k => groups[k].filter(t => seen0.indexOf(sg(t)) >= 0).length;
  let best = 1e9; cand.forEach(k => { const s = score(k); if (s < best) best = s; });
  const top = cand.filter(k => score(k) === best);
  const gk = rnd(top);
  /* 选题优先级：① 本盘没考过的题 → ② 全局没考过的基础题 → ③ 本盘考过的题（垫底）。
     低盘依赖的题（立春规则、定论题等）每张盘都带，换盘躲不开——所以全局补题必须排在旧题前面。 */
  const arr = groups[gk].slice();
  const fresh = shuffleA(arr.filter(t => seen0.indexOf(sg(t)) < 0));
  const olds = shuffleA(arr.filter(t => seen0.indexOf(sg(t)) >= 0));
  /* 手编案例题掺卷：每卷最多 2 道，随机插进卷子中段，避免总在同一位置出现。
   * 它们自带盘面、与卷首客人无关，故 UI 会另起一行标注（见 quiz.vue 的 casetip）。
   * 2026-09-29d：一课手编题只有 6 道，若并入 PROG.seen 长期记忆，考完一轮就再也不出现
   * （实测 30 卷只命中 6 次）。故单列 caseSeen 轮转记忆：一轮考完自动清零重排，
   * 保证每卷都能见到手编题，72 道题循环出场。 */
  if (!PROG.caseSeen) PROG.caseSeen = {};
  let cseen = PROG.caseSeen[c.id] || [];
  let kase = shuffleA(caseQs.filter(t => cseen.indexOf(sg(t)) < 0));
  if (kase.length < Math.min(2, caseQs.length)) { cseen = []; kase = shuffleA(caseQs.slice()); }
  const nCase = Math.min(2, kase.length, Math.max(0, n - 4));   // 至少留 4 道给客人盘
  let qs = fresh.slice(0, Math.max(0, n - nCase));
  kase.slice(0, nCase).forEach(t => {
    const pos = qs.length ? Math.floor(Math.random() * (qs.length + 1)) : 0;
    qs.splice(pos, 0, t);
  });
  const have = {}; qs.forEach(t => { have[sg(t)] = 1; });
  const fill = ['ganWx', 'zhiWx', 'wxSheng', 'wxKe', 'shiCalc', 'zhiSx', 'jiaziNext', 'wxXing', 'wxChainSheng', 'wxChainKe', 'ganIdx', 'zhiMonth', 'wxShengMe', 'wxKeMe'];
  const tryFill = blockSeen => {
    for (let i = 0; i < fill.length && qs.length < n; i++) {
      paramQ(fill[i], 8).forEach(t => {
        if (qs.length >= n) return;
        if (!t || !t.q || !t.opts || t.opts.indexOf(t.ans) < 0) return;
        if (have[sg(t)]) return;
        if (blockSeen && seen0.indexOf(sg(t)) >= 0) return;
        have[sg(t)] = 1; qs.push(t);
      });
    }
  };
  if (qs.length < n) tryFill(true);          // ② 全局新题
  if (qs.length < n) olds.forEach(t => { if (qs.length < n && !have[sg(t)]) { have[sg(t)] = 1; qs.push(t); } });   // ③ 本盘旧题
  if (qs.length < n) tryFill(false);         // ④ 最后放开，保证题数
  PROG.pan[c.id] = used.concat([gk]).slice(-40);
  PROG.seen[c.id] = seen0.concat(qs.map(sg)).slice(-400);
  if (nCase > 0) PROG.caseSeen[c.id] = cseen.concat(kase.slice(0, nCase).map(sg)).slice(-60);
  SAVE();
  return { qs: qs, guest: qs[0]._g || mkGuest() };
}

/* ---------- 对外 ---------- */
export { buildPool, pickQuestions, genStep, genStepRaw, QF, LESSON_N, mkOpts, shiShenOf, nayinMap, CURRICULUM, GAN_A, ZHI_A, BEAST, SHISHEN, WXS, SHENG, KE, SHENG_ME, KE_ME };
export { dedupeQ, mkGuest, paramQ, rnd, shuffleA, MENG_TAGS, NUMCN, ZHI_MONTH };
export default { buildPool, pickQuestions, genStep, LESSON_N };
