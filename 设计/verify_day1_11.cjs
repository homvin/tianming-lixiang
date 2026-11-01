const fs = require('fs');
const p = "E:/本命长安/天命长安-app/设计/时辰课-对话原型.html";
const html = fs.readFileSync(p, 'utf8');

function grab(re, name) {
  const m = html.match(re);
  if (!m) throw new Error('missing ' + name);
  return m[0];
}
// 提取所有 INTRO/EV 与 DAYS 数据块（仅数据，不含 DOM）
const blocks = [];
const reIntro = /var INTRO\d+ = \[[\s\S]*?\];/g;
const reEv = /var EV\d+ = \[[\s\S]*?\];/g;
let mm;
while ((mm = reIntro.exec(html))) blocks.push(mm[0]);
while ((mm = reEv.exec(html))) blocks.push(mm[0]);
const daysBlock = html.match(/var DAYS = \{[\s\S]*?\n\};/)[0];
blocks.push(daysBlock);

const code = blocks.join('\n') + '\nreturn {DAYS};';
const { DAYS } = new Function(code)();

const BANNED = ['算命','占卜','改运','转运','化煞','趋吉避凶','测一测','算一算','开光','做法事','散值','散'];
let fail = 0;
function check(day) {
  const d = DAYS[day];
  if (!d) { console.log('DAY', day, '未注册'); fail++; return; }
  const ev = d.ev;
  let nodes = 0, branches = 0, anchors = 0, asks = 0, bannedHits = [], orphan = 0, broken = 0;
  const seen = new Set();
  ev.forEach((e, ei) => {
    if (e.anchor) anchors++;
    const ns = e.nodes;
    // BFS 可达
    const stack = [0];
    while (stack.length) {
      const i = stack.pop();
      if (i == null || i < 0 || i >= ns.length) { broken++; continue; }
      if (seen.has(ei + ':' + i)) continue;
      seen.add(ei + ':' + i);
      const node = ns[i];
      nodes++;
      if (node.opts) {
        node.opts.forEach(o => {
          branches++;
          if (typeof o.to === 'number') {
            if (o.to < 0 || o.to >= ns.length) broken++;
            else stack.push(o.to);
          }
        });
      }
      const txt = (node.say || '') + ' ' + (node.narr || '');
      (node.opts || []).forEach(o => { txt + ' ' + (o.reply || ''); });
      if ((node.say || '').includes('？')) asks++;
      BANNED.forEach(b => { if (txt.includes(b)) bannedHits.push(day + ':' + e.z + ':' + i + ':' + b); });
    }
    // 孤儿：未被 seen 的节点
    for (let i = 0; i < ns.length; i++) if (!seen.has(ei + ':' + i)) orphan++;
  });
  const ok = (broken === 0 && orphan === 0 && asks === 0 && bannedHits.length === 0);
  if (!ok) fail++;
  console.log(`DAY ${day} [${d.theme}] 事件=${ev.length} 节点=${nodes} 分支=${branches} 锚点=${anchors} 师傅问句=${asks} 断链=${broken} 孤儿=${orphan} 禁用词=${bannedHits.length} ${ok ? 'PASS' : 'FAIL'}`);
  bannedHits.forEach(h => console.log('   禁用词:', h));
}
for (let d = 1; d <= 11; d++) check(d);
console.log(fail === 0 ? '\n全部 PASS ✅' : `\n有 ${fail} 天 FAIL ❌`);
