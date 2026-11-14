/**
 * 小六壬「问事分科」校验
 *
 * 这一层守的是五件事：
 *   ① 72 格读法齐全（十二科 × 六宫），每格四字段都在；
 *   ② 分科文案过合规——硬禁（克/冲/凶/散/离/注定/必定/一定/百分百）
 *      与狠词（灾/祸/死/亡/官非/破财/血光/牢狱）零命中；
 *      且只讲行事节奏与宜/不宜，不承诺结果、不判成败；
 *   ③ 逻辑层对得上：按 key 取与按宫索引取必须同一格；未知科、空课都返回 null（页面据此降级）；
 *   ④ 掌诀路线：正统/一数/三数三法起出来的 route 末位必须等于落宫（掌诀图与落宫卡不许打架）；
 *   ⑤ 页面接线：三起法、十二科选择器、掌诀图、全局对照、会员分级都在。
 *
 * 【2026-10-29 口径变更】六科 → 十二科；掌诀图按主人本日指示**重新加回**
 * （原 2026-10-02「掌诀图没用」的反向断言已翻面，改为正向断言，别再把这条当历史债务删掉）。
 *
 * ⚠️ 断言口径提醒（别照搬题池比对那套）：
 *    这里比的是**常量表与页面文案**，不是随机生成的题面，可以直接逐字对。
 *    禁用词用单字扫，误伤面大（「克服」「冲动」「散落」「离开」「掐死」都会中），
 *    写文案时逐字避让，不是靠放宽阈值蒙过去。
 */

import { ASK_KINDS, ASK_TABLE, ASK_SRC, ASK_DISCLAIMER } from '../src/data/liuren-ask.js';
import { TRI_SAME, TRI_COMBO } from '../src/data/liuren-tri.js';
import { askKinds, askKindOf, askRead, keAnswer, keOverview, godLean, qiKeBySolar, qiKeByNums, qiKeByOne, qiKeTodayByShichen, keTriAnswer } from '../src/logic/liuren.js';
import { LIU_GODS } from '../src/data/liuren-xiao.js';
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

/* 硬禁 + 狠词：与小六壬 A 档同一把尺子（单字，误伤面大，逐字避让） */
const HARD = [
  '克', '冲', '凶', '散', '离', '注定', '必定', '一定', '百分百',
  '灾', '祸', '死', '亡', '鬼', '瘟', '官非', '破财', '血光', '牢狱',
];

const GODS = LIU_GODS.map((g) => g.k);

/* ---------------- 一、数据层：72 格齐全 ---------------- */
console.log('\n[一] 数据层：十二科 × 六宫');

A((ASK_KINDS || []).length === 12, '十二科', (ASK_KINDS || []).map((k) => k.n).join('/'));
A((ASK_KINDS || []).every((k) => k.k && k.n && k.sub && k.guide), '每科四字段齐全（key/名/副标/起课提示）');

const KEYS = (ASK_KINDS || []).map((k) => k.k);
A(new Set(KEYS).size === KEYS.length, '科 key 无重复');
// 疾病与婚姻两科不设：主人红线是不做个体化健康结论，婚姻另有两人盘面对照
A(KEYS.indexOf('bing') < 0 && KEYS.indexOf('jibing') < 0, '不设疾病科（不做个体化健康结论）');
const kindText = (ASK_KINDS || []).map((k) => k.n + k.sub + k.guide).join('');
A(HARD.filter((w) => kindText.indexOf(w) >= 0).length === 0, '六科文案零硬禁零狠词',
  HARD.filter((w) => kindText.indexOf(w) >= 0).join('、'));

let cells = 0;
let missing = 0;
let thin = 0;
KEYS.forEach((k) => {
  const t = (ASK_TABLE || {})[k];
  if (!t) { missing += 6; return; }
  GODS.forEach((g) => {
    cells++;
    const c = t[g];
    if (!c) { missing++; return; }
    if (!c.duan || !c.bai || !c.yi || !c.fang) thin++;
  });
});
A(cells === 72, '读法表共 72 格（十二科 × 六宫）', String(cells));
A(missing === 0, '无缺格', '缺 ' + missing);
A(thin === 0, '每格四字段都在（断语/白话/宜忌/方位）', '残缺 ' + thin);

/* 分级：前六科基础免费、后六科标 vip（2026-10-29 定）。
 * 断的是「哪些科标了 vip」，不是「标了几条」——两个方向的数字都会漂。 */
const VIP_KEYS = (ASK_KINDS || []).filter((k) => k.vip).map((k) => k.k);
A(VIP_KEYS.length === 6, '标 vip 的科恰为六科', VIP_KEYS.join('/'));
A(['yinyuan', 'qiumou', 'wenshu', 'yitu', 'cisong', 'fangren'].every((k) => VIP_KEYS.indexOf(k) >= 0),
  'vip 科即是后加的六科（姻缘/求谋/文书/移徙/词讼/访人）');
A(['xunwu', 'chuxing', 'dengren', 'banshi', 'koushe', 'qiucai'].every((k) => VIP_KEYS.indexOf(k) < 0),
  '基础六科不标 vip（新用户进得来）');

/* ---------------- 二、合规：72 条逐条扫 ---------------- */
console.log('\n[二] 合规（A 档全软化）');

let dirty = 0;
const dirtyLog = [];
KEYS.forEach((k) => {
  GODS.forEach((g) => {
    const c = (ASK_TABLE[k] || {})[g];
    if (!c) return;
    const s = c.duan + c.bai + c.yi + c.fang;
    const hit = HARD.filter((w) => s.indexOf(w) >= 0);
    if (hit.length) { dirty++; dirtyLog.push(k + '/' + g + ':' + hit.join('、')); }
  });
});
A(dirty === 0, '72 条读法零硬禁零狠词', dirtyLog.slice(0, 3).join(' | '));

// 只讲节奏与建议，不承诺结果。
// ⚠️ 口径：「找得到 / 找不到」只有在**寻物科**里才是结果承诺，放到别科是条件句
//    （「托得着中间人的…」），故分开扫，不拿一张表套所有科。
const ASSERT_ALL = ['一定能', '肯定能', '必定成', '成不了', '会发财', '会破', '命中注定'];
const ASSERT_XUNWU = ['找得到', '找不到'];
let asserting = 0;
const assertingLog = [];
KEYS.forEach((k) => {
  GODS.forEach((g) => {
    const c = (ASK_TABLE[k] || {})[g];
    if (!c) return;
    const s = c.duan + c.bai + c.yi;
    const words = k === 'xunwu' ? ASSERT_ALL.concat(ASSERT_XUNWU) : ASSERT_ALL;
    const hit = words.filter((w) => s.indexOf(w) >= 0);
    if (hit.length) { asserting++; assertingLog.push(k + '/' + g + ':' + hit.join('、')); }
  });
});
A(asserting === 0, '读法不承诺结果、不判成败', assertingLog.slice(0, 3).join(' | '));

// 中英相邻噪声（长文生成易串入，此前踩过）
const allText = JSON.stringify(ASK_TABLE) + JSON.stringify(ASK_KINDS);
const noise = allText.match(/[一-龥][A-Za-z]{3,}|[A-Za-z]{3,}[一-龥]/g);
A(!noise, '无中英相邻噪声串入', noise ? noise.slice(0, 3).join(' ') : '');

scan('分科读法总表', allText);
scan('分科溯源与免责', ASK_SRC + ASK_DISCLAIMER);

/* ---------------- 三、逻辑层 ---------------- */
console.log('\n[三] 逻辑层');

A(askKinds().length === 12, 'askKinds 返回十二科');
A(askKindOf('xunwu') && askKindOf('xunwu').n === '寻物', 'askKindOf 按 key 取科');
A(askKindOf('') === null && askKindOf('buzhidao') === null, '未知科返回 null（页面据此降级）');

let mismatch = 0;
KEYS.forEach((k) => {
  GODS.forEach((g, i) => {
    const a = askRead(k, g);
    const b = askRead(k, i);
    if (!a || !b || a.duan !== b.duan) mismatch++;
  });
});
A(mismatch === 0, '按 key 取与按宫索引取是同一格', '不符 ' + mismatch);
A(askRead('xunwu', 99) && askRead('xunwu', 0).duan === askRead('xunwu', 96).duan, '宫索引越界按取模回落（六宫循环）');
A(askRead('buzhidao', 'daan') === null, '未知科取读法返回 null');

const ke = qiKeBySolar(2026, 10, 2, '13:20', 120);
A(!!ke && !!ke.god, '起得出课', ke && ke.name);
A(keAnswer(ke, 'xunwu') && keAnswer(ke, 'xunwu').god === ke.name, 'keAnswer 的宫与课一致',
  keAnswer(ke, 'xunwu') && keAnswer(ke, 'xunwu').kindName + '/' + keAnswer(ke, 'xunwu').god);
A(keAnswer(ke, '') === null, '未挑科时 keAnswer 返回 null（只看本课断辞）');
A(keAnswer(null, 'xunwu') === null, '空课返回 null');

// 十二科对同一课各出一条，且各不相同（同一宫各科读法必须真的不同，否则等于没分科）
const twelve = KEYS.map((k) => (keAnswer(ke, k) || {}).duan).filter(Boolean);
A(twelve.length === 12, '同一课十二科各出一条读法', String(twelve.length));
A(new Set(twelve).size === 12, '十二科读法互不相同（分科真的分开了）', String(new Set(twelve).size));

// 六宫 × 寻物科各不同
const sixGods = [];
for (let i = 0; i < 6; i++) sixGods.push((askRead('xunwu', i) || {}).duan);
A(new Set(sixGods).size === 6, '寻物科六宫读法互不相同');

/* ---------------- 四、掌诀路线 ---------------- */
console.log('\n[四] 掌诀路线');

A(Array.isArray(ke.route) && ke.route.length === 4, '正统课带 route 且四节（起点 + 三步）',
  JSON.stringify(ke.route));
A(ke.route[0] === 0, 'route 起点固定大安（0）');
A(ke.route[3] === ke.idx, 'route 末位即落宫', ke.route[3] + ' vs ' + ke.idx);
A(ke.route.every((i) => i >= 0 && i < 6), 'route 各节都在六宫内');

const kn = qiKeByNums(3, 8, 2);
A(Array.isArray(kn.route) && kn.route.length === 4 && kn.route[3] === kn.idx, '变通取数课同样带 route',
  JSON.stringify(kn.route));

/* 2026-10-29 新增两法：一数反复 / 按时辰（正统月日时三盘） */
const k1 = qiKeByOne(7);
A(Array.isArray(k1.route) && k1.route.length === 3 && k1.route[2] === k1.idx,
  '一数法 route 三节（起点 + 两遍）且末位即落宫', JSON.stringify(k1.route));
A(k1.biantong === true && k1.oneNum === true, '一数法标为变通（页面须如实标注，不当正统课式）');

const ks = qiKeTodayByShichen(6);
A(Array.isArray(ks.route) && ks.route.length === 4 && ks.route[3] === ks.idx,
  '按时辰起课走月日时三盘（route 四节，末位即落宫）', JSON.stringify(ks.route));
A(ks.picked === true && typeof ks.lunarNote === 'string' && ks.lunarNote.length > 0,
  '按时辰起课带农历月日说明（不让用户以为是自己填的生日）', ks.lunarNote);
A(ks.biantong === undefined, '按时辰是正统起法，不标变通');

/* 十二科全局：任何一课都能给满十二句 */
const ov = keOverview(ke);
A(ov.length === 12, '全局对照给满十二科', String(ov.length));
A(ov.every((o) => o.k && o.n && o.duan), '全局对照每行都有科名与一句断');
A(keOverview(null).length === 0, '空课全局对照返回空（页面不渲染）');

/* 自断训练：六宫各有倾向，两向都得有人（全判「守」等于没训练） */
const leans = LIU_GODS.map((g) => godLean(g));
A(leans.every((x) => x && (x.lean === 'jin' || x.lean === 'shou') && x.why),
  '六宫各有进/守倾向，且都带一句理由');
A(leans.filter((x) => x.lean === 'jin').length === 2 && leans.filter((x) => x.lean === 'shou').length === 4,
  '六宫里两进四守（不是一边倒）');
A(godLean(null) === null && godLean({ k: 'buzhidao' }) === null, '未知宫返回 null（页面据 v-if 降级）');

/* 一数法全数域走一遍：末位必须等于落宫 */
let oneBad = 0;
for (let i = 1; i <= 36; i++) {
  const r = qiKeByOne(i);
  if (!r || r.route[r.route.length - 1] !== r.idx) oneBad++;
}
A(oneBad === 0, '一数法 1–36 全数域末位均等于落宫', '不符 ' + oneBad);

// 走一遍：任意月日时组合，route 末位必须等于落宫（掌诀图与落宫卡不能打架）
let routeBad = 0;
for (let m = 1; m <= 12; m++) {
  for (let d = 1; d <= 30; d += 7) {
    for (let h = 0; h < 12; h++) {
      const r = qiKeBySolar(2026, m, d, (h * 2) + ':10', 120);
      if (!r || !r.route || r.route[r.route.length - 1] !== r.idx) routeBad++;
    }
  }
}
A(routeBad === 0, '全组合 route 末位均等于落宫', '不符 ' + routeBad);

/* ---------------- 五、页面接线 ---------------- */
console.log('\n[五] 页面接线');

const KEX = R('src/pkg-tool/pages/kex/kex.vue');
const EXAM = R('src/pkg-school/pages/exam/exam.vue');
const KPU = R('src/data/liuren-gong-kepu.js');
const KU = R('src/data/liuren-jue.js');
A(KEX.indexOf("from '../../../logic/liuren.js'") >= 0 && KEX.indexOf('askKinds') >= 0 && KEX.indexOf('keAnswer') >= 0,
  '起课页引入 askKinds / keAnswer');
A(KEX.indexOf('import { LIU_GODS') >= 0, '引入 LIU_GODS（模板够不着 import，须在 computed 里用）');
A(KEX.indexOf('kinds: askKinds()') >= 0, '十二科清单放进 data（模板只能读 data）');
A(KEX.indexOf('v-for="k in kinds"') >= 0 && KEX.indexOf('pickKind(k.k)') >= 0, '十二科选择器渲染并可点选');
A(KEX.indexOf('v-if="kind"') >= 0 && KEX.indexOf("pickKind('')") >= 0, '有「不挑了，只看这一课」的退回口');
A(KEX.indexOf('v-if="ans"') >= 0 && KEX.indexOf('ans.kindName') >= 0, '分科读法卡按需出现（未挑科不出现）');
A(KEX.indexOf('ans.fang') >= 0, '分科读法带方位指引');
/* 2026-10-29 主人点名「重点深化小六壬」，掌诀可视化列进方向——掌诀图**重新加回**。
 * （原 2026-10-02「掌诀图没用」的反向断言就此翻面；三步演算仍不回来，那三行与三卦速览重复。） */
A(KEX.indexOf('掌 诀 · 这 一 课 走 的 路') >= 0, '掌诀图已加回（2026-10-29 主人指示）');
A(KEX.indexOf('<liuren-palm') >= 0 && KEX.indexOf('components: { LiurenPalm }') >= 0,
  '掌诀图走 liuren-palm 组件（六节方位与顺数方向单独维护）');
A(KEX.indexOf('三 步 演 算') < 0, '三步演算仍不回来（与三卦速览重复）');

/* 2026-10-29 新增：三起法 + 十二科全局 + 分科分级 */
A(KEX.indexOf('报三数') >= 0 && KEX.indexOf('报一数') >= 0 && KEX.indexOf('按时辰') >= 0,
  '三起法都在（报三数 / 报一数 / 按时辰）');
A(KEX.indexOf('qiKeByOne') >= 0 && KEX.indexOf('qiKeTodayByShichen') >= 0,
  '三起法接到引擎（一数法 / 按时辰）');
/* 2026-11-14 主人点名「深读一点都不准」——拆开看·三传、先自断再对课、十二科全局、深读折叠区
 * 整块摘掉（保留三宫同参独立卡，因它有独立 verify 守护且非吐槽对象）。以下四条翻面为反向断言。 */
A(KEX.indexOf('v-for="o in overview"') < 0, '十二科全局对照已随深读区移除（2026-11-14）');
A(KEX.indexOf('先 自 断') < 0 && KEX.indexOf('qzAnswer') < 0, '先自断再对课已随深读区移除');
A(KEX.indexOf("from '../../../store/membership.js'") >= 0 && KEX.indexOf('isMember()') >= 0,
  '起课页读会员态（vip 科分级）');
A(KEX.indexOf('k.vip && !member') >= 0, 'vip 科带「会」角标（未开通才显示）');
/* 双端红线复核：小六壬起课页已从页面级会员清单移出，改页内分科分级 */
const MEMJ = R('src/store/membership.js');
A(MEMJ.indexOf("'/pkg-tool/pages/kex/kex'") < 0, '小六壬不再整页拦（基础六科免费，改为页内分级）');
A(MEMJ.indexOf("'/pkg-tool/pages/ke/ke'") >= 0, '大六壬仍在会员清单（整体属进阶）');
A(KEX.indexOf('@tap="again"') >= 0, '「再测一桩」入口还在（挪到结果区末尾）');
/* 落宫与分科两卡各讲一遍断语/白话/宜忌，主人嫌重复——融成一张：
 * 挑了科只讲分科（ansbody），没挑科才落回本课断辞；标题随分支切换。 */
A(KEX.indexOf("ans.kindName + ' · 这 一 课'") >= 0 && KEX.indexOf('这 一 课 · 落 在 ') >= 0,
  '落宫与分科融合成一张卡（标题随挑科切换）');
/* 2026-10-31 主人：对照外部那份答案后重排——答案要抬头见，读法要分段，依据要收着。
 * 三条铁律在此钉死，防改回「一堆卡平铺、答案埋在第四张」。 */
A(KEX.indexOf('怎么落的') >= 0 && KEX.indexOf('v-for="(s, i) in derive"') >= 0,
  '答案卡带「怎么落的」推算来路（steps 转月/日/时 或 一数/二数/三数）');
A(KEX.indexOf('这一句') >= 0 && KEX.indexOf('展开说') >= 0 && KEX.indexOf('怎么做') >= 0
  && KEX.indexOf('留意方位') >= 0 && KEX.indexOf('class="arl"') >= 0,
  '读法按「这一句/展开说/怎么做/留意方位」分段带标签');
{
  const pAns = KEX.indexOf('class="card godcard"');
  const pTri = KEX.indexOf('三 宫 同 参');
  A(pAns >= 0 && pTri >= 0 && pAns < pTri,
    '答案卡排在三宫同参之前（先看答案、再看依据）');
}
A(KEX.indexOf('deep: false') < 0 && KEX.indexOf('v-if="deep"') < 0, '深读折叠区已移除（2026-11-14）');
A(KEX.indexOf('class="ansbody"') >= 0, '融合卡里分科读法左对齐成块');
/* 2026-10-02 主人：「免责说明也太多了，留一个就好」——原先卡内两段（ans.src/ans.disclaimer）
 * 加末尾两段（cur.src/cur.disclaimer）共四段，说的都是同一件事。
 * 现只留末尾一段（出处 + 免责合并渲染），卡内不再出现。 */
A(KEX.indexOf('ans.src') < 0 && KEX.indexOf('ans.disclaimer') < 0, '分科读法卡内不再渲染免责小字');
A(KEX.indexOf('{{ cur.src }}{{ cur.disclaimer }}') >= 0 && KEX.split('class="disc"').length - 1 === 1
  && KEX.indexOf('class="src"') < 0, '免责全页只剩末尾一段（出处与免责合并渲染）');
/* 2026-10-02 主人定的计费口径：一课只答一个方向。起完课再点方向（含「不挑了」）
 * = 要问下一桩：清掉当前课，重新点「起一课」时再计次，绝不是当场免费换读法。
 * 用方法体抽取比正则稳（verify-ke-quota 对 onLoad 的同款手法）。 */
const pi = KEX.indexOf('pickKind(k) {');
const pj = KEX.indexOf('\n    },', pi);
const pkBody = pi >= 0 && pj > pi ? KEX.slice(pi, pj) : '';
A(pkBody.length > 0 && pkBody.indexOf('this.cur = null') >= 0,
  '起课后点方向清课重问（一课只答一个方向，换方向重新起课才计次）');
A(pkBody.length > 0 && pkBody.indexOf("=== this.kind") >= 0,
  '点当前已选方向不算切换（不误清结果）');
A(KEX.indexOf('cur.god.alt') >= 0, '版本分歧如实标注（本门取哪一系、他家怎么说）');
/* 2026-10-02 二改：起课页四段式重排（时辰 → 科普 → 测算 → 结果）。
 * 2026-10-29 再改：科普挪去考选-六壬门口，起课页收成三段（时辰 → 测算 → 结果）。
 * 「按此刻重新起一课」没了——进页不再自动起课，起课入口只剩测算卡里的
 * 「起 一 课」（报三数 + 挑方向），断言跟到新入口上，别因为改名就把这条删了。 */
A(KEX.indexOf('@tap="qiByNum"') >= 0 && KEX.indexOf('起 一 课') >= 0, '测算卡有「起 一 课」入口（报数 + 挑方向之后）');
A(KEX.indexOf('v-model="n1"') >= 0 && KEX.indexOf('v-model="n3"') >= 0, '报三数的输入框都在');
/* 科普卷轴（2026-10-29 主人定）：从起课页挪去 书院—考选—六壬 门口
 * （components/liuren-gongcard，挂 pkg-school/pages/exam 的六壬 tab）。
 * 起课页从四段收成三段，这里翻面成反向断言：科普残留必须为 0。 */
A(KEX.indexOf('liuren-xiao-pedia') < 0 && KEX.indexOf('pediaOf') < 0,
  '起课页不再引用科普数据（已挪考选-六壬）');
A(KEX.indexOf('pediaPages') < 0 && KEX.indexOf('pediaSwap') < 0 && KEX.indexOf('pediaNext') < 0,
  '起课页不再有科普的换宫/翻屏交互');
A(KEX.indexOf('六 宫 科 普') < 0, '起课页不再渲染「六宫科普」卡');
/* 科普卡本体在考选页：数据与组件各断一条（挪家不是删家，断言跟到新址上） */
A(EXAM && EXAM.indexOf('liuren-gongcard') >= 0, '六宫科普卡挂在考选页（exam.vue 引用 gongcard 组件）');
A(EXAM && EXAM.indexOf('liuren-juecard') >= 0, '六宫口诀记忆卡挂在考选-六壬门口（背一背 + 考一考）');
A(EXAM.indexOf('cid === C_LIUREN') < 0, '考选模板不得直接用 import 裸常量 C_LIUREN（Options API 模板访问不到，须经 data 暴露为 liurenId）');
A(EXAM.indexOf('cid === liurenId') >= 0, '考选模板改用 data 暴露的 liurenId 做六壬判断（修复科普卡/口诀卡静默不渲染）');
A(KU && KU.indexOf('大安') >= 0 && KU.indexOf('空亡') >= 0, '六宫口诀数据在（六宫齐全）');
A(KU && KU.indexOf('凶') < 0 && KU.indexOf('灾殃') < 0 && KU.indexOf('官非') < 0 && KU.indexOf('散') < 0 && KU.indexOf('离') < 0,
  '六宫口诀中性改写（无禁用字：凶/灾殃/官非/散/离）');
A(KPU && KPU.indexOf('六宫') >= 0, '六宫科普数据文件在（liuren-gong-kepu.js）');
A(KPU.indexOf('留连') >= 0 && KPU.indexOf('空亡') >= 0, '六宫科普覆盖六宫（不再有「正在整理」占位）');
A(KPU.indexOf("from './liuren-xiao-pedia.js'") >= 0 && KPU.indexOf('pediaOf') >= 0,
  '科普数据复用 pediaOf（不新造断语）');
/* 三宫同参：三个数各落一宫，逐宫解释（2026-10-31 合并原三卦速览，统一走 triRead.list） */
A(KEX.indexOf('v-for="(t, i) in triRead.list"') >= 0 && KEX.indexOf('t.duan') >= 0, '结果区有三宫逐宫解释（合并自原三卦速览）');
/* 课历与复盘（2026-10-30 主人选）：起过的课留痕、可回看、可删 */
A(KEX.indexOf('ke-log') >= 0 && KEX.indexOf('saveThis') >= 0, '起课后自动留痕（ke-log.saveKe，计次之后写入）');
A(KEX.indexOf('openKe') >= 0 && KEX.indexOf('displayKe') >= 0, '课历可回看（点开回灌 cur，不重计次、不重起）');
A(KEX.indexOf('delThisKe') >= 0, '课历可删除单条');
/* 2026-10-31 严谨化：三宫同参——初/中/末三宫通读，不单看末宫 */
const ke3 = qiKeByNums(3, 7, 2);
const triX = keTriAnswer(ke3, 'xunwu');
const triN = keTriAnswer(ke3, '');
A(triX.list && triX.list.length === 3, '三宫同参返回三宫（初/中/末）');
A(triX.list.every((t) => t.n && t.duan && t.role), '三宫各有宫名与本义');
A(triX.list.every((t) => t.ans && t.ans.duan), '选科时三宫各有该科读法（描述性 duan）');
A(triX.list.every((t) => !(t.ans && 'yi' in t.ans)), '三宫只在宜忌描述、不在此下硬指令（避免与落宫定论打架）');
const sSum = triX.summary;
/* 2026-11-13 翻面：三宫综合句改走「组合串读表」（data/liuren-tri.js）——
 * 旧断言检查公式串的「三宫一路落来/宜/不宜」字样，串读升级后形态变了：
 * 现在断「summary 与组合表逐字一致 + 配套纠偏行」，逐字避让由 verify-liuren-tri.mjs 全表扫。 */
const triKeys = triX.list.map((t) => t.key);
const triExpect = (triKeys[0] === triKeys[1] && triKeys[1] === triKeys[2])
  ? TRI_SAME[triKeys[2]] : TRI_COMBO[triKeys[0] + '|' + triKeys[2]];
A(triExpect && sSum === triExpect.serial, '三宫综合句来自组合串读表（初/中/末连成一条因果叙事）', sSum.slice(0, 36));
A(triExpect && !!triExpect.watch && triX.watch === triExpect.watch, '三宫综合句配套纠偏行（watch），口径是不给任何人下结论', (triX.watch || '').slice(0, 30));
A(triN.list.every((t) => !t.ans) && triN.list.every((t) => t.n && t.duan), '不选科时只给三宫本义、无科读法');
A(triX.list.every((t) => t.role === '初宫' || t.role === '中宫' || t.role === '末宫'), '三宫角色为初/中/末（落点推移，非起因/过程/结果因果时序）');
A(KEX.indexOf('三 宫 同 参') >= 0 && KEX.indexOf('triRead.list') >= 0, '起课页有三宫同参板块');
A(KEX.indexOf('三 卦') < 0, '重复的三卦速览卡已与三宫同参合并（不再单独列三宫）');
A(KEX.indexOf('t.role') >= 0 && KEX.indexOf('t.ans.duan') >= 0 && KEX.indexOf('triRead.summary') >= 0, '三宫同参板块逐宫渲染（角色/读法/综合）');
A(KEX.indexOf('t.ans.yi') < 0, '三宫同参板块不再渲染宜忌硬指令（t.ans.yi 已移除）');
scan('小六壬起课页（三段式）', KEX);

console.log('\n----------------------------------------');
if (bad === 0) console.log('小六壬问事分科验收全绿：' + n + ' 条断言');
else console.log('小六壬问事分科验收有 ' + bad + ' 条未过（共 ' + n + ' 条）');
process.exit(bad === 0 ? 0 : 1);
