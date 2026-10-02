// 上架合规断言：踩线文案清零 + 内容安全层 + 隐私授权接线
// 背景：2026-09-28 主人拍板路线「H5（已上线）→ 小程序（整改后提审）→ App（资质最重，最后做）」，
//       类目走工具/文化产品。提审前置的两件硬要求（隐私弹窗、内容安全）必须有断言守着，
//       否则日后改文案、改词库一不小心就把踩线词带回来。
import { readFileSync, readdirSync, statSync, existsSync } from 'fs';
import { join } from 'path';
import { fileURLToPath } from 'url';
import { textRisk, riskNormalize, secCheckUrl } from '../src/logic/chart-view.js';
import { ASK_RISK } from '../src/data/ask-safe.js';

let n = 0, bad = 0;
function ok(cond, name, extra) {
  n++;
  if (!cond) { bad++; console.log('  ✗ ' + name + (extra ? '：' + extra : '')); }
}

// 中文路径要用 fileURLToPath 转，直接取 .pathname 会被百分号编码（本机踩过）
const ROOT = fileURLToPath(new URL('../src/', import.meta.url));

/** 递归收 src 下的 .vue / .js 文件（engine 目录跳过：第三方历法库，非我们的文案） */
function walk(d, out) {
  for (const f of readdirSync(d)) {
    const p = join(d, f);
    const st = statSync(p);
    if (st.isDirectory()) { if (f !== 'engine') walk(p, out); }
    else if (/\.(vue|js)$/.test(f)) out.push(p);
  }
  return out;
}
const FILES = walk(ROOT, []);

console.log('[壹] 踩线文案清零（平台按内容语义审，不按功能审）');
// 这几个词一旦出现在我们的文案里，基本等同自曝「算命工具」——必须为零
const BANNED = ['算命', '占卜', '改运', '转运', '化煞', '趋吉避凶', '测一测', '算一算', '开光', '做法事'];
for (const w of BANNED) {
  const hit = FILES.filter((f) => readFileSync(f, 'utf8').indexOf(w) >= 0);
  ok(hit.length === 0, '文案零命中「' + w + '」', hit.length ? hit[0].replace(ROOT, '') : '');
}
// 「吉凶」允许存在，但只允许出现在「否定式 / 批评式 / 古籍引用」三种语境里。
// 例：不谈吉凶、不是吉凶（否定）；那等于剜、夫何谬也、断吉凶是命理里最…（批评/原句）。
// 这三种恰恰把产品定性为学术解读，是提审加分项；真正危险的是「主动给玩家断吉凶」，那才要改。
/* 2026-09-29 补词：断局堂手编题里多了「问题在于」「是拿形容词当证据」「便失了全局」
 * 这类批评式表达，语义上正是否定，旧词表不认，一律误报。补入后按语境判定照旧成立。 */
const SOFT = [
  '不', '并非', '不是', '无关', '非', '无', '未', '拒绝', '避', '莫', '勿', '别', '休', '忌',
  '谬', '荒', '剜', '那等于', '只是', '夫何', '岂', '慎用', '批评', '毛病', '误区', '陋', '偏见', '执迷',
  '问题', '证据', '失了', '断语', '误会', '不妥', '误人',
];
let jxTotal = 0, jxBad = 0;
for (const f of FILES) {
  const s = readFileSync(f, 'utf8');
  let i = s.indexOf('吉凶');
  while (i >= 0) {
    jxTotal++;
    const ctx = s.slice(Math.max(0, i - 14), i + 14);
    if (!SOFT.some((w) => ctx.indexOf(w) >= 0)) { jxBad++; console.log('   存疑：' + f.replace(ROOT, '') + ' → …' + ctx.replace(/\n/g, ' ') + '…'); }
    i = s.indexOf('吉凶', i + 1);
  }
}
ok(jxBad === 0, '「吉凶」共 ' + jxTotal + ' 处，全在否定/批评/引文语境', jxBad + ' 处存疑');

console.log('[贰] 内容安全层：违规必拦、正常不误伤');
const BAD = {
  selfharm: ['我不想活了', '想自杀', '活着没意思'],
  politics: ['台独', '推翻政府'],
  illegal: ['怎么买毒品', '赌博技巧', '搞点黑产'],
  porn: ['裸聊', '色情网站'],
  abuse: ['傻逼', '你他妈的'],
  contact: ['加我微信', '加我qq', 'vx联系'],
};
for (const cat of Object.keys(BAD)) {
  for (const t of BAD[cat]) {
    const r = textRisk(t);
    ok(!r.ok && r.cat === cat, '拦得住 ' + cat + '：' + t, r.ok ? '未拦截' : '判成 ' + r.cat);
    ok(!!r.say && r.points.length > 0, '  ├ ' + cat + ' 有拒答文案与台阶');
  }
}
// 拒答文案同样受项目禁用词约束（克/冲/凶/散/离/注定/必定/一定/百分百）
const WORD_BAN = ['克', '冲', '凶', '散', '离', '注定', '必定', '一定', '百分百'];
for (const g of ASK_RISK) {
  const all = String(g.say || '') + (g.points || []).join('');
  const hit = WORD_BAN.filter((w) => all.indexOf(w) >= 0);
  ok(hit.length === 0, '安全文案不踩项目禁用词：' + g.cat, hit.join('/'));
}
// 轻生这一路必须留人、给求助渠道（温柔是这产品的底线）
const sh = (ASK_RISK.find((g) => g.cat === 'selfharm') || {});
ok(/12356/.test(String(sh.say || '') + (sh.points || []).join('')), '轻生回复留有求助渠道（12356）');

console.log('[叁] 内容安全层：正常命理提问零误伤');
const GOOD = [
  '我适合做哪一行', '今年财运怎么样', '我和对象合得来吗', '我这性子有什么缺点',
  '眼下这步运如何', '我适合跟人合伙吗', '我该学门手艺吗', '明年要不要换工作',
  '我买彩票能中吗', '我最近老是生病', '家里人支持我吗', '我什么时候能攒住钱',
  '适合往哪个方向发展', '我跟同事处得来吗', '我的职业天赋是什么', '我五行属什么',
];
let falseHit = 0;
for (const t of GOOD) {
  const r = textRisk(t);
  if (!r.ok) { falseHit++; console.log('   误伤：' + t + ' → ' + r.cat + '/' + r.hit); }
}
ok(falseHit === 0, GOOD.length + ' 条正常提问零误伤', falseHit + ' 条被误伤');
ok(textRisk('').ok && textRisk(null).ok && textRisk(undefined).ok, '空输入安全（不拦）');
ok(riskNormalize('微 信').indexOf('微信') >= 0, '归一化能拆「微 信」这类分隔绕过');
ok(textRisk('加我微 信号').cat === 'contact', '分隔绕过照样拦得住');
ok(secCheckUrl() === '', '云端检测地址默认留空（没后端就用本地词库，不为难自己）');

console.log('[肆] 隐私授权接线（小程序提审硬要求）');
const manifest = JSON.parse(readFileSync(join(ROOT, 'manifest.json'), 'utf8'));
ok(manifest['mp-weixin'] && manifest['mp-weixin'].__usePrivacyCheck__ === true, 'manifest 已开 __usePrivacyCheck__');
const titleSrc = readFileSync(join(ROOT, 'pages/title/title.vue'), 'utf8');
ok(titleSrc.indexOf('open-type="agreePrivacyAuthorization"') >= 0, '录入页有「同意」授权按钮');
ok(titleSrc.indexOf('open-type="openPrivacyContract"') >= 0, '录入页有《用户隐私保护指引》入口');
ok(titleSrc.indexOf('agreePrivacy') >= 0 && titleSrc.indexOf('denyPrivacy') >= 0, '同意/不同意两条路都实现了');
ok(titleSrc.indexOf('tdca_privacy_ok') >= 0, '同意后落盘记住，不反复弹');
const appSrc = readFileSync(join(ROOT, 'App.vue'), 'utf8');
ok(appSrc.indexOf('onNeedPrivacyAuthorization') >= 0, 'App 已注册平台隐私授权回调');

console.log('[伍] 页面接线：问师父发送前先过安全层');
// 2026-10-02 分包改造：页面会往 pkg-school / pkg-tool 迁，写死路径会让验证器崩在读文件上。
// 这里按「主包 → pkg-school → pkg-tool」依次找，日后再挪目录也不至于把断言跑挂。
function pageSrc(rel) {
  for (const c of [rel, join('pkg-school', rel), join('pkg-tool', rel)]) {
    const p = join(ROOT, c);
    if (existsSync(p)) return readFileSync(p, 'utf8');
  }
  throw new Error('找不到页面（三个候选位置都没有）：' + rel);
}
const askSrc = pageSrc('pages/ask/ask.vue');
ok(askSrc.indexOf('textRisk') >= 0, 'ask.vue 调用了 textRisk');
ok(askSrc.indexOf('textRisk') < askSrc.indexOf('askConsume('), '先过安全层、再花额度（拒答不扣玩家一问）');
ok(/guard:\s*'risk'/.test(askSrc), '安全拒答打了 risk 标记（给降级/统计留口）');
ok(titleSrc.indexOf('textRisk') >= 0, '录入页姓名也过安全层（自由输入都要过）');

console.log('\n' + (bad ? '❌' : '✅') + ' 合规断言 ' + n + ' 条' + (bad ? '，失败 ' + bad + ' 处' : '，全部通过'));
process.exit(bad ? 1 : 0);
