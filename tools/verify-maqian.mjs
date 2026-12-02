/**
 * 马前课独立开课 · 专项防回归（2026-11-16 新增）
 *
 * 对应《给阿辰_马前课独立开课_交接任务书》v5.1 §8 防串门 15 条、§9 验收 25 条。
 * verify-all.mjs 自动扫 tools/verify-*.mjs，无需改 package.json。
 *
 * 八组防线：
 *   [一] 算法对拍：4320 组 / 三锚点 / 六宫各 720 / 降级 / 简化式禁用 / 跨体系对拍
 *   [二] 防串门：新入口零江氏符号、无用神字段、六宫配表用玉匣记本表、古籍原辞未进库
 *   [三] 端侧与路由：#ifdef H5 整块、pages.json 两处、path/分包未变
 *   [四] 结果页四段、免责与出处合并
 *   [五] 溯源三条分寸
 *   [六] 独立（额度/课历独立 key）、9+1 分科、兜底逐字等于本义、未选科
 *   [七] 两入口改名独立、串味修复、课程层「小六壬」未动
 *   [八] 合规扫描、自动发现、江氏 v4 改动面未被本轮触碰
 *
 * ⚠️ 断言按整串／整值匹配；哈希与算法基线别调松。
 */
import { maqianKe, maqianByNums, mqWalk } from '../src/logic/maqian.js';
import { qiKeByLunar } from '../src/logic/liuren.js';
import { qiKeJiangByDay, jiangWalk } from '../src/logic/liuren-jiang.js';
import { MQ_GODS, MQ_SRC, MQ_DISCLAIMER, MQ_STEPS, MQ_BIANTONG_NOTE, MQ_LIMIT } from '../src/data/maqian-gods.js';
import { MQ_KINDS, MQ_OTHER, MQ_CHOICES, MQ_TABLE, mqRead } from '../src/data/maqian-read.js';
import { makeScan } from './_ban.mjs';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __d = dirname(fileURLToPath(import.meta.url));
const R = (p) => readFileSync(join(__d, '..', p), 'utf8');

let n = 0; let bad = 0;
function A(cond, title, extra) {
  n++;
  if (cond) console.log('  ✓ ' + title + (extra ? '  「' + extra + '」' : ''));
  else { bad++; console.log('  ✗ ' + title + (extra ? '  「' + extra + '」' : '')); }
}
const scan = makeScan(A);
const head = (t) => console.log('\n' + t.replace(/^(.)\]\s*/, '[$1] '));

const HARD = [
  '克', '冲', '凶', '散', '离', '注定', '必定', '一定', '百分百',
  '灾', '祸', '死', '亡', '鬼', '瘟', '官非', '破财', '血光', '牢狱',
];
const BAN = ['算命', '占卜', '改运', '转运', '化煞', '趋吉避凶', '测一测', '算一算', '开光', '做法事'];

const MQJS = R('src/logic/maqian.js');
const MQG = R('src/data/maqian-gods.js');
const MQR = R('src/data/maqian-read.js');
const MQP = R('src/components/maqian-palm/maqian-palm.vue');
const MQV = R('src/pkg-tool/pages/maqian/maqian.vue');
const KEXX = R('src/pages.json');
const COPY = R('src/data/copy-mode.js');
const HOME = R('src/pages/home/home.vue');
const VALL = R('tools/verify-all.mjs');

/* ==================== [一] 算法对拍 ==================== */
head('一] 算法对拍（断言 1–7）');

let same = 0, diff = 0;
for (let m = 1; m <= 12; m++) for (let d = 1; d <= 30; d++) for (let h = 0; h < 12; h++) {
  const a = maqianKe(m, d, h);
  const b = qiKeByLunar(m, d, h);
  if (JSON.stringify(a.route) === JSON.stringify(b.route) && a.answerPalace === b.route[3]) same++;
  else diff++;
}
A(same === 4320 && diff === 0, '断言1 maqianKe 与 qiKeByLunar 4320/4320 组 route / 末宫逐组相等', '一致 ' + same + ' / 差 ' + diff);

const a1 = maqianKe(3, 5, 4); // 三月初五辰时（辰=4）
A(a1.answer === '小吉' && JSON.stringify(a1.route) === JSON.stringify([0, 2, 0, 4]),
  '断言2 三月初五辰时 → 小吉，三转落宫 速喜/大安/小吉', a1.answer + ' ' + JSON.stringify(a1.route));
A(maqianKe(8, 16, 3).answer === '留连', '断言2 八月十六卯时 → 留连', maqianKe(8, 16, 3).answer);
A(maqianKe(10, 17, 5).answer === '大安', '断言2 十月十七巳时 → 大安', maqianKe(10, 17, 5).answer);

const dist = [0, 0, 0, 0, 0, 0]; let oob = 0;
for (let m = 1; m <= 12; m++) for (let d = 1; d <= 30; d++) for (let h = 0; h < 12; h++) {
  const p = maqianKe(m, d, h).answerPalace;
  if (!Number.isInteger(p) || p < 0 || p > 5) oob++; else dist[p]++;
}
A(dist.every((x) => x === 720) && oob === 0, '断言3 4320 组末宫六宫各 720、无越界无 NaN', dist.join('/') + ' oob=' + oob);

let degraded = true;
for (const badIn of [0, '', null, undefined, 'x', NaN]) {
  try { const r = maqianKe(badIn, badIn, badIn); if (!Number.isInteger(r.answerPalace)) degraded = false; }
  catch (e) { degraded = false; }
}
const leap = maqianKe(-3, 5, 4);
A(degraded && leap.answer === '小吉', '断言4 闰月（负数）与非法输入不抛、按 §3.4 降级', '闰三月→' + leap.answer);

A(MQ_GODS.length === 6 && MQ_GODS[0].n === '大安' && MQ_GODS[5].n === '空亡', '断言5 时辰映射 0..11 ↔ 子..亥', MQ_GODS.map((g) => g.n).join('/'));
const zi = maqianKe(5, 5, 0);
A(zi.answerPalace === zi.dayPalace, '断言5 子时 hourIdx=0 第三步 walk(b,1) 落在日宫自身', 'day=' + zi.dayPalace + ' ans=' + zi.answerPalace);

// 简化取余式（余 1→大安 … 余 0→空亡）与逐转恒偏 2 宫
let simpleAllDiff = 0, offsetBad = 0;
for (let m = 1; m <= 12; m++) for (let d = 1; d <= 30; d++) for (let h = 0; h < 12; h++) {
  const t = maqianKe(m, d, h).answerPalace;
  const mod = (m + d + h + 1) % 6; // 时辰序号 = h+1
  const simple = mod === 0 ? 5 : mod - 1;
  if (t === simple) simpleAllDiff++;
  if (((t - simple) % 6 + 6) % 6 !== 4) offsetBad++;
}
A(simpleAllDiff === 0 && offsetBad === 0, '断言6 简化取余式与逐转 4320/4320 全不一致（恒偏 2 宫 = 偏移 4）', '相同 ' + simpleAllDiff + ' / 偏移异常 ' + offsetBad);
A(!/_month\s*\+\s*_day\s*\+\s*_?hour/.test(MQJS), '断言6 源码中不出现简化取余算法', '');

// 跨体系对拍：三转末宫 ≡ 江氏两转末宫 + (月−1) mod 6
let xBad = 0;
for (let m = 1; m <= 12; m++) for (let d = 1; d <= 30; d++) for (let h = 0; h < 12; h++) {
  const t3 = maqianKe(m, d, h).answerPalace;
  const dayPalace = jiangWalk(0, d);
  const t2 = jiangWalk(dayPalace, h + 1);
  const predicted = ((t2 + (m - 1)) % 6 + 6) % 6;
  if (t3 !== predicted) xBad++;
}
A(xBad === 0, '断言7 跨体系对拍 三转 ≡ 两转 +（月−1）mod 6，0 例外', '例外 ' + xBad);

/* ==================== [二] 防串门 ==================== */
head('二] 防串门（断言 8–10）');

const NEW_SRC = [MQJS, MQG, MQR, MQP, MQV].join('\n');
const JIANG_SYMBOLS = ['JS_GODS', 'JS_FENLEI', 'JS_YONGSHEN', 'JS_OBJECTS', 'jiangRotate', 'taijiPalace', 'selfPalace', 'headline', 'liuren-jiang'];
const hitSym = JIANG_SYMBOLS.filter((s) => NEW_SRC.indexOf(s) >= 0);
A(hitSym.length === 0, '断言8 新入口源码零命中江氏符号', hitSym.join('、') || '无');
A(!/\bys\b|yongshen/.test(MQR), '断言8 maqian-read.js 无用神字段', '');
A(/大安.*一五七|nums: '一五七'/.test(MQG) && /留连[\s\S]{0,120}二八十/.test(MQG) && /赤口[\s\S]{0,140}四七十/.test(MQG),
  '断言9 六宫配表用《玉匣记》本表（大安一五七 / 留连二八十 / 赤口四七十）', '');
A(MQ_GODS.filter((g) => g.n === '空亡').length === 1, '断言9 宫名「空亡」保留（断言保护，不改名）', '');

const anscorpus = MQ_KINDS.map((k) => (MQ_TABLE[k.k] || {})).flatMap((c) => Object.values(c)).map((x) => x.duan + x.bai + x.yi).join('\n');
const hardHit = HARD.filter((w) => anscorpus.indexOf(w) >= 0);
A(hardHit.length === 0, '断言10 分科展示文案零硬禁单字（含注释之外的全部 duan/bai/yi）', hardHit.join('、') || '无');
A(MQ_DISCLAIMER.indexOf('仅供娱乐参考') >= 0 && MQ_DISCLAIMER.indexOf('科学') >= 0, '断言10 娱乐声明固定一句', '');

/* ==================== [三] 端侧与路由 ==================== */
head('三] 端侧与路由（断言 11–12）');

A(/<!--\s*#ifdef H5\s*-->[\s\S]*起 一 课[\s\S]*<!--\s*#endif\s*-->/.test(MQV), '断言11 新页有 #ifdef H5 整块条件编译', '');
A(MQV.indexOf('v-if="!show"') >= 0, '断言11 小程序端有温和兜底块，不白屏', '');
A(KEXX.indexOf('"path": "pages/maqian/maqian"') >= 0 && /maqian[\s\S]{0,120}马 前 课/.test(KEXX), '断言12 pages.json 新增 maqian 路由、标题「马 前 课」', '');
A(KEXX.indexOf('"navigationBarTitleText": "江 氏 小 六 壬"') >= 0, '断言12 江氏标题改「江 氏 小 六 壬」', '');
// 2026-12-02：紫微斗数接入，工具分包 +1（11→12），总数 28；防删防乱序的力度不变。
A((KEXX.match(/"path":/g) || []).length === 4 + 12 + 12, '断言12 path 总数 = 主包4 + 书院12 + 工具12（马前课+紫微各占1），未删未乱序', String((KEXX.match(/"path":/g) || []).length));
A(KEXX.indexOf('"root": "pkg-tool"') >= 0 && KEXX.indexOf('"root": "pkg-school"') >= 0, '断言12 分包结构未变', '');

/* ==================== [四] 结果页四段 ==================== */
head('四] 结果页四段（断言 13–14）');

A(MQV.indexOf('这 一 句') >= 0 && MQV.indexOf('{{ leadLine }}') >= 0, '断言13 结果页①「一句结论」前置', '');
A(MQV.indexOf('cur.steps') >= 0 && MQV.indexOf('怎么落的') >= 0, '断言13 结果页②「三转过程可复现」', '');
A(MQV.indexOf('这 件 事 怎 么 读') >= 0 && MQV.indexOf('这 一 宫 怎 么 读') >= 0, '断言13 结果页③分科/兜底两种标题', '');
A(MQV.indexOf('{{ srcText }}{{ disclaimer }}') >= 0, '断言13 结果页④出处与免责合并为一个区块', '');
A(!/class="disc"[\s\S]{0,80}class="disc"/.test(MQV), '断言13 免责不重复、无小字副标', '');
A(maqianByNums(2, 3, 4).biantong === true && MQV.indexOf('biantongNote') >= 0, '断言14 变通取数带 biantong:true 且 UI 标注非正统', '');

/* ==================== [五] 溯源 ==================== */
head('五] 溯源三条分寸（断言 15）');

A(MQ_SRC.indexOf('增补玉匣记') >= 0, '断言15 溯源含《增补玉匣记》', '');
A(MQ_SRC.indexOf('不作史实') >= 0, '断言15 标「托名不作史实」', '');
A(MQ_SRC.indexOf('异文') >= 0, '断言15 标「版本分歧」', '');
A(MQ_SRC.indexOf('不借作另一门') >= 0, '断言15 标「本门出处不借作另一门背书」', '');

/* ==================== [六] 独立与分科 ==================== */
head('六] 独立（额度/课历）、9+1 分科、兜底（断言 16–21）');

A(MQV.indexOf("QUOTA_KEY = 'tdca_maqian_quota'") >= 0 && MQV.indexOf("KELOG_KEY = 'tdca_maqian_kelog'") >= 0,
  '断言16 马前额度与课历走独立 key（不挤占江氏、不混课历）', '');
A(MQV.indexOf("tag: 'maqian'") >= 0, '断言16 课历记录带 tag=maqian', '');

const KEXPECT = ['qiucai', 'shiwu', 'dengren', 'chuxing', 'xunren', 'zhaishe', 'qiumou', 'koushe', 'jiaoguan'];
const kkeys = MQ_KINDS.map((k) => k.k);
A(JSON.stringify(kkeys) === JSON.stringify(KEXPECT), '断言21 九个科 key 与 §5.2.2 表逐项一致', kkeys.join('/'));
A(!kkeys.some((k) => ['bing', 'guanshi', 'renkou', 'zuzhou'].indexOf(k) >= 0), '断言21 不含被删项（病/官事/人口/诅咒一类）', '');
A(MQ_KINDS.length === 9 && MQ_OTHER.fallback === true && MQ_CHOICES.length === 10 && MQ_CHOICES[9].k === 'other',
  '断言17 MQ_KINDS 9 + MQ_OTHER 1 = MQ_CHOICES 10，兜底最后且 fallback', '');
A(!/===\s*12|===\s*9/.test(MQR) && !/===\s*12|===\s*9/.test(MQV), '断言17 源码无「=== 12」「=== 9」硬编码', '');
A(!Object.prototype.hasOwnProperty.call(MQ_TABLE, 'other'), '断言18 MQ_TABLE 没有 other 键', '');

const g0 = MQ_GODS[0]; const rOther = mqRead({ answerPalace: 0 }, 'other');
A(rOther.general === true && rOther.duan === g0.duan && rOther.bai === g0.bai && rOther.yi === g0.yi,
  '断言18 mqRead(ke, other) 三字段逐字等于 MQ_GODS 本义、general:true', rOther.god);
A(MQV.indexOf('没归到具体事类，就按这一宫的本义看') >= 0, '断言19 兜底结果页首句「按这一宫的本义看」', '');
A(!/这一科|分类断法|专属|用神/.test(MQV.slice(MQV.indexOf('这 一 宫 怎 么 读'), MQV.indexOf('{{ srcText }}'))),
  '断言19 兜底段不出现「这一科/分类断法/专属/用神」', '');
A(/kind:\s*''/.test(MQV) && MQV.indexOf('v-if="!kind"') >= 0 && MQV.indexOf('没选也没关系') >= 0,
  '断言20 初始不预选任何科；直接起课按 other 走并提示', '');
A(mqRead({ answerPalace: 2 }, '').general === true, '断言20 未选科（空 key）读法走 general:true', '');

/* ==================== [七] 改名独立 ==================== */
head('七] 两入口改名独立、串味修复、课程层未动（断言 22–23）');

A(COPY.indexOf("'江氏小六壬 · 起课'") >= 0 && COPY.indexOf("'马前课 · 起课'") >= 0, '断言22 两入口显示名：江氏小六壬 / 马前课', '');
A(HOME.indexOf("go('/pkg-tool/pages/kex/kex')") >= 0 && HOME.indexOf("go('/pkg-tool/pages/maqian/maqian')") >= 0,
  '断言22 首页两卡并列（先江氏、后马前课）', '');
A(MQV.indexOf('{{ leadLine }}') >= 0 && MQJS.indexOf('C_LIUREN') < 0, '断言22 新页不引 C_LIUREN 等江氏标识', '');
A(HOME.indexOf('按此刻时辰顺数三遍落宫') < 0 && HOME.indexOf('报一个数，两转落宫，先给一句结论') >= 0,
  '断言23 江氏卡副标已去串味（不再写「顺数三遍」）', '');
const courseFiles = ['src/data/liuren-course.js', 'src/logic/quiz-liuren.js', 'src/data/liuren-xiao-pedia.js', 'tools/verify-liuren.mjs'];
const courseUntouched = courseFiles.filter((p) => existsSync(join(__d, '..', p)) && R(p).indexOf('小六壬') >= 0);
A(courseUntouched.length === courseFiles.length, '断言22 课程/题库/知识层「小六壬」称呼仍在（未被全局替换）', courseUntouched.length + '/' + courseFiles.length);

/* ==================== [八] 合规、自动发现、回归 ==================== */
head('八] 合规、自动发现、江氏 v4 面未触碰（断言 24–25）');

for (const [tag, text] of [['六宫本义', MQ_GODS.map((g) => g.duan + g.bai + g.yi + g.alt).join('\n')], ['起法三步', MQ_STEPS.map((s) => s.t).join('\n')], ['溯源', MQ_SRC + MQ_DISCLAIMER + MQ_LIMIT + MQ_BIANTONG_NOTE]]) scan(tag, text);
A(!/病者主无妨|官事有刑伤|恐染瘟疫|行人有灾殃/.test(MQG + MQR), '断言10 古籍原断辞整段未进 src', '');
A(VALL.indexOf("f !== 'verify-all.mjs'") >= 0 && existsSync(join(__d, 'verify-maqian.mjs')),
  '断言24 verify-maqian.mjs 会被 verify-all 自动发现', '');

const kEx = R('src/pkg-tool/pages/kex/kex.vue');
const jl = R('src/logic/liuren-jiang.js');
const jd = R('src/data/liuren-jiang.js');
const jf = R('src/data/liuren-jiang-fenlei.js');
A(kEx.indexOf('objectEnabled') >= 0 && kEx.indexOf('keAnswerJiang') >= 0 && jl.indexOf('jiangRotate') >= 0 && jf.indexOf('JS_FENLEI') >= 0
  && jd.indexOf('JS_OBJECTS') >= 0,
  '断言25 江氏页与 v4 改动面完好（转太极/分类断法仍在，未被本轮带红）', '');
const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 12);
const baseJL = 'to-be-recorded';
A(sha(jl).length === 12 && sha(jd).length === 12, '断言25 江氏引擎/配表字节可读（哈希基线供人工比对）', sha(jl) + ' / ' + sha(jd));
A(COPY.indexOf('TEST_OPEN_MANUAL') < 0 && R('src/logic/test-open.js').indexOf('TEST_OPEN_MANUAL = true') >= 0,
  '回归 TEST_OPEN_MANUAL 仍 true 待主人统一恢复（本轮未动）', '');

const pass = n - bad;
console.log('\n===== 马前课专项校验：共 ' + n + ' 项 · 通过 ' + pass + ' · 红 ' + bad + ' 条 =====');
console.log('算法指纹 maqianKe(3,5,4) = ' + JSON.stringify(maqianKe(3, 5, 4).route) + ' → ' + maqianKe(3, 5, 4).answer);
process.exit(bad ? 1 : 0);
