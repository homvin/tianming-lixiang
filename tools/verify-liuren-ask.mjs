/**
 * 小六壬「问事分科」校验
 *
 * 这一层守的是四件事：
 *   ① 36 格读法齐全（六科 × 六宫），每格四字段都在；
 *   ② 分科文案过合规——硬禁（克/冲/凶/散/离/注定/必定/一定/百分百）
 *      与狠词（灾/祸/死/亡/官非/破财/血光/牢狱）零命中；
 *      且只讲行事节奏与宜/不宜，不承诺结果、不判成败；
 *   ③ 逻辑层对得上：按 key 取与按宫索引取必须同一格；未知科、空课都返回 null（页面据此降级）；
 *   ④ 页面接线：六科选择器、方位指引、版本分歧、重新起课都在（掌诀图与三步演算
 *      已按主人 2026-10-02 指示删除，反向断言防复发）。
 *
 * ⚠️ 断言口径提醒（别照搬题池比对那套）：
 *    这里比的是**常量表与页面文案**，不是随机生成的题面，可以直接逐字对。
 *    禁用词用单字扫，误伤面大（「克服」「冲动」「散落」「离开」「掐死」都会中），
 *    写文案时逐字避让，不是靠放宽阈值蒙过去。
 */

import { ASK_KINDS, ASK_TABLE, ASK_SRC, ASK_DISCLAIMER } from '../src/data/liuren-ask.js';
import { askKinds, askKindOf, askRead, keAnswer, qiKeBySolar, qiKeByNums } from '../src/logic/liuren.js';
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

/* ---------------- 一、数据层：36 格齐全 ---------------- */
console.log('\n[一] 数据层：六科 × 六宫');

A((ASK_KINDS || []).length === 6, '六科', (ASK_KINDS || []).map((k) => k.n).join('/'));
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
A(cells === 36, '读法表共 36 格（六科 × 六宫）', String(cells));
A(missing === 0, '无缺格', '缺 ' + missing);
A(thin === 0, '每格四字段都在（断语/白话/宜忌/方位）', '残缺 ' + thin);

/* ---------------- 二、合规：36 条逐条扫 ---------------- */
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
A(dirty === 0, '36 条读法零硬禁零狠词', dirtyLog.slice(0, 3).join(' | '));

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

A(askKinds().length === 6, 'askKinds 返回六科');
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

// 六科对同一课各出一条，且各不相同（同一宫六科读法必须真的不同，否则等于没分科）
const six = KEYS.map((k) => (keAnswer(ke, k) || {}).duan).filter(Boolean);
A(six.length === 6, '同一课六科各出一条读法', String(six.length));
A(new Set(six).size === 6, '六科读法互不相同（分科真的分开了）');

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
A(KEX.indexOf("from '../../../logic/liuren.js'") >= 0 && KEX.indexOf('askKinds') >= 0 && KEX.indexOf('keAnswer') >= 0,
  '起课页引入 askKinds / keAnswer');
A(KEX.indexOf("import { LIU_GODS }") >= 0, '引入 LIU_GODS（模板够不着 import，须在 computed 里用）');
A(KEX.indexOf('kinds: askKinds()') >= 0, '六科清单放进 data（模板只能读 data）');
A(KEX.indexOf('v-for="k in kinds"') >= 0 && KEX.indexOf('pickKind(k.k)') >= 0, '六科选择器渲染并可点选');
A(KEX.indexOf('v-if="kind"') >= 0 && KEX.indexOf("pickKind('')") >= 0, '有「不挑了，只看这一课」的退回口');
A(KEX.indexOf('v-if="ans"') >= 0 && KEX.indexOf('ans.kindName') >= 0, '分科读法卡按需出现（未挑科不出现）');
A(KEX.indexOf('ans.fang') >= 0, '分科读法带方位指引');
/* 2026-10-02 主人：「红框的是没啥用的」——掌诀图与三步演算整块删掉，
 * 「再测一桩」挪到结果区末尾。反向断言防它悄悄长回来。 */
A(KEX.indexOf('掌 诀') < 0 && KEX.indexOf('三 步 演 算') < 0 && KEX.indexOf('v-for="g in palm"') < 0,
  '掌诀图与三步演算已删（2026-10-02 主人指示），不得长回来');
A(KEX.indexOf('@tap="again"') >= 0, '「再测一桩」入口还在（挪到结果区末尾）');
/* 落宫与分科两卡各讲一遍断语/白话/宜忌，主人嫌重复——融成一张：
 * 挑了科只讲分科（ansbody），没挑科才落回本课断辞；标题随分支切换。 */
A(KEX.indexOf('ans.kindName + \' · 这 一 课 怎 么 读\'') >= 0 && KEX.indexOf('落 宫 · 这 一 课') >= 0,
  '落宫与分科融合成一张卡（标题随挑科切换）');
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
 * 「按此刻重新起一课」没了——进页不再自动起课，起课入口只剩测算卡里的
 * 「起 一 课」（报三数 + 挑方向），断言跟到新入口上，别因为改名就把这条删了。 */
A(KEX.indexOf('@tap="qiByNum"') >= 0 && KEX.indexOf('起 一 课') >= 0, '测算卡有「起 一 课」入口（报数 + 挑方向之后）');
A(KEX.indexOf('v-model="n1"') >= 0 && KEX.indexOf('v-model="n3"') >= 0, '报三数的输入框都在');
/* 科普卷轴（与学本事知识卡同一路数）：随机一宫、分屏、换一宫 */
A(KEX.indexOf("from '../../../data/liuren-xiao-pedia.js'") >= 0 && KEX.indexOf('pediaOf') >= 0,
  '科普卡走 liuren-xiao-pedia（各角度解释不新造断语）');
A(KEX.indexOf('kpPages') >= 0 && KEX.indexOf('pediaPages') >= 0, '科普条目走 kpPages 分屏（一屏放不下就分屏）');
A(KEX.indexOf('@tap="pediaSwap"') >= 0 && KEX.indexOf('@tap="pediaNext"') >= 0, '有「换一宫」与「下一屏」');
A(KEX.indexOf('v-for="(it, i) in pediaItems"') >= 0, '科普条目渲染当前屏');
/* 三卦速览：三个数各落一宫，逐宫解释 */
A(KEX.indexOf('v-for="(t, i) in tri"') >= 0 && KEX.indexOf('t.duan') >= 0, '结果区有三卦逐宫解释');
scan('小六壬起课页（四段式）', KEX);

console.log('\n----------------------------------------');
if (bad === 0) console.log('小六壬问事分科验收全绿：' + n + ' 条断言');
else console.log('小六壬问事分科验收有 ' + bad + ' 条未过（共 ' + n + ' 条）');
process.exit(bad === 0 ? 0 : 1);
