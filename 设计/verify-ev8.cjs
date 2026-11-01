// 临时校验：第七日之后新增的第八日（EV8）结构正确性
const fs = require('fs');
const f = 'E:/本命长安/天命长安-app/设计/时辰课-对话原型.html';
const s = fs.readFileSync(f, 'utf8');

function sliceArr(startMarker) {
  const st = s.indexOf(startMarker);
  if (st < 0) throw new Error('not found: ' + startMarker);
  const i = s.indexOf('[', st);
  let depth = 0, end = -1;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (c === '[') depth++;
    else if (c === ']') { depth--; if (depth === 0) { end = j; break; } }
  }
  return s.slice(i, end + 1);
}
function sliceObj(startMarker) {
  const st = s.indexOf(startMarker);
  if (st < 0) throw new Error('not found: ' + startMarker);
  const i = s.indexOf('{', st);
  let depth = 0, end = -1;
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) { end = j; break; } }
  }
  return s.slice(i, end + 1);
}

const introText = 'var INTRO8 = ' + sliceArr('var INTRO8 = [');
const evText = 'var EV8 = ' + sliceArr('var EV8 = [');
const daysText = 'var DAYS = ' + sliceObj('var DAYS = {');
const code = `
var INTRO1,INTRO2,INTRO3,INTRO4,INTRO5,INTRO6,INTRO7,EV1,EV2,EV3,EV4,EV5,EV6,EV7;
return (function(){
  ${introText};
  ${evText};
  ${daysText};
  return {INTRO8, EV8, DAYS};
})();`;
const { INTRO8, EV8, DAYS } = new Function(code)();

// ---- 禁用词（与工作记忆口径一致）----
const BANNED_WORDS = ['算命','占卜','测算','起卦','改运','转运','化煞','趋吉避凶','测一测','算一算','开光','做法事'];
const BANNED_CHARS = ['凶','灾','死','克','冲','散','离','注定','必定','一定','百分百'];

let nodeTotal = 0, optTotal = 0, branchTotal = 0, qCount = 0, banHits = [];
let allBad = [], allUnreached = [];

EV8.forEach((ev, ei) => {
  const nodes = ev.nodes;
  nodeTotal += nodes.length;
  // 断链 / 越界
  nodes.forEach((n, idx) => {
    if (n.opts) {
      optTotal += n.opts.length;
      n.opts.forEach(o => {
        branchTotal++;
        if (o.to < 0 || o.to >= nodes.length) allBad.push(`EV8[${ei}] ${ev.z} node${idx} -> to ${o.to} OOB`);
        // act 校验
        if (o.act) {
          if (o.act.type === 'time' && typeof o.act.min !== 'number') allBad.push(`EV8[${ei}] ${ev.z} node${idx} act.time 缺 min`);
          if (o.act.type === 'count' && (typeof o.act.n !== 'number' || !o.act.unit)) allBad.push(`EV8[${ei}] ${ev.z} node${idx} act.count 缺 n/unit`);
        }
      });
    }
    // 师傅问句
    if (n.say && n.say.includes('？')) qCount++;
    // 禁用词扫描（say/narr/reply）
    const blob = [n.say, n.narr].filter(Boolean).join(' ');
    (n.opts || []).forEach(o => { if (o.reply) blobStr(o.reply); });
    if (n.miss) { if (n.miss.say && n.miss.say.includes('？')) qCount++; }
    function blobStr(t){ BANNED_WORDS.forEach(w=>{ if(t.includes(w)) banHits.push(`EV8[${ei}] ${ev.z}: 词「${w}」`); }); BANNED_CHARS.forEach(w=>{ if(t.includes(w)) banHits.push(`EV8[${ei}] ${ev.z}: 字「${w}」`); }); }
    BANNED_WORDS.forEach(w=>{ if(blob.includes(w)) banHits.push(`EV8[${ei}] ${ev.z} say/narr: 词「${w}」`); });
    BANNED_CHARS.forEach(w=>{ if(blob.includes(w)) banHits.push(`EV8[${ei}] ${ev.z} say/narr: 字「${w}」`); });
  });
  // 可达性（BFS from 0）
  const seen = new Set([0]), q = [0];
  while (q.length) {
    const c = q.shift();
    const n = nodes[c];
    if (n.opts) n.opts.forEach(o => { if (!seen.has(o.to)) { seen.add(o.to); q.push(o.to); } });
  }
  nodes.forEach((n, idx) => { if (!seen.has(idx)) allUnreached.push(`EV8[${ei}] ${ev.z} node${idx}`); });
});

// DAYS 注册核对
const regOk = DAYS[8] && DAYS[8].ev === EV8 && DAYS[8].theme === '定' && DAYS[8].quit === '断三餐不定';
const anchors = EV8.filter(e => e.anchor).map(e => e.z);
const keys = DAYS[8] ? DAYS[8].keys : [];

console.log('=== 第八日（EV8）结构校验 ===');
console.log('事件数(EVENT):', EV8.length);
console.log('节点总数:', nodeTotal);
console.log('选项总数:', optTotal, ' 分支总数:', branchTotal);
console.log('锚点(EVENT.anchor):', anchors.join(' '), '(' + anchors.length + ')');
console.log('DAYS[8].keys:', keys.join(' '));
console.log('断链/越界:', allBad.length ? allBad : '0');
console.log('孤儿节点(不可达):', allUnreached.length ? allUnreached : '0');
console.log('师傅问句(？):', qCount);
console.log('禁用词命中:', banHits.length ? [...new Set(banHits)] : '0');
console.log('DAYS 注册正确:', regOk ? '是' : '否 (需检查)');
console.log('=== 结论 ===');
const ok = allBad.length === 0 && allUnreached.length === 0 && qCount === 0 && banHits.length === 0 && regOk && anchors.length === 3 && keys.length === 9;
console.log(ok ? 'PASS ✅ 第8日结构合格' : 'FAIL ❌ 见上');
