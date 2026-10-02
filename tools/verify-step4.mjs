// Step 4 · 问师父 + 小道下山 —— 纯逻辑断言（Node 直跑，不开模拟器）
// 主人注意：命理只作文化参照，凡是生成给用户的文案，一律不许出现断言吉凶的字。

import { chartFromLunar } from '../src/logic/chart-from-lunar.js';
import { masterAnswer, hillState, careerReport } from '../src/logic/chart-view.js';
import { ASK_TOPICS, MASTER_TONE, ASK_TAIL, ASK_DISCLAIM, ASK_NO_CHART, HILL_COPY } from '../src/data/ask-copy.js';
import { CURRICULUM } from '../src/data/curriculum.js';
import { TEST_OPEN } from '../src/logic/test-open.js';

let asserts = 0;
let bad = 0;
function A(c, msg) {
  asserts++;
  if (!c) { bad++; console.log('  ✗ ' + msg); }
}

/* 禁用词：命理只作参照，不许断言吉凶、不许把话说死 */
const BAN = ['克', '冲', '凶', '散', '离', '注定', '必定', '一定', '百分百'];
function scan(tag, txt) {
  const s = String(txt === undefined || txt === null ? '' : txt);
  const hit = BAN.filter((w) => s.indexOf(w) >= 0);
  A(hit.length === 0, tag + ' 不应出现禁用词「' + hit.join('、') + '」（片段：' + s.slice(0, 30) + '）');
}

/* ---------- 盘：主人本命（丁卯 辛亥 甲子 丙子） ---------- */
const res = chartFromLunar({ y: 1987, mAbs: 9, leap: false, d: 20, time: '23:00', cityIdx: 0, gender: 0 });
A(res && res.ok, '测试盘排得出来');
const CH = res.chart;

/* ---------- 一、问师父 · 数据层 ---------- */
{
  A(ASK_TOPICS.length === 4, '问师父共四类话题（实为 ' + ASK_TOPICS.length + '）');
  const dims = ['trade', 'rhythm', 'family', 'level', 'mind', 'avoid', 'dayun', 'money'];
  ASK_TOPICS.forEach((t) => {
    A(!!t.key && !!t.name && !!t.lead, '话题 ' + t.key + ' 有名字与开场');
    A((t.qs || []).length >= 3, '话题 ' + t.key + ' 至少三问');
    (t.qs || []).forEach((q) => {
      A(!!q.q, '话题 ' + t.key + ' 的问题不为空');
      A(dims.indexOf(q.dim) >= 0, '话题 ' + t.key + ' 的问题维度合法（' + q.dim + '）');
    });
    scan('topic.' + t.key + '.lead', t.lead);
  });
  ['李淳风', '一行禅师', '李虚中'].forEach((n) => {
    const t = MASTER_TONE[n];
    A(!!t && (t.open || []).length >= 3, '师父 ' + n + ' 有三句以上开场');
    A(!!t && !!t.close, '师父 ' + n + ' 有收尾');
    (t.open || []).forEach((s) => scan('tone.' + n, s));
    scan('tone.' + n + '.close', t.close);
  });
  scan('ASK_TAIL', ASK_TAIL);
  A(ASK_DISCLAIM.indexOf('不构成') >= 0, '免责声明明确「不构成建议」');
  A(ASK_NO_CHART.indexOf('命籍') >= 0, '无盘提示指向「先领命籍」');
}

/* ---------- 二、问师父 · 作答 ---------- */
{
  // 全组合遍历：每位师父 × 每类话题 × 每一问
  const masters = ['李淳风', '一行禅师', '李虚中'];
  masters.forEach((m) => {
    ASK_TOPICS.forEach((t) => {
      (t.qs || []).forEach((q, qi) => {
        let a = null;
        try { a = masterAnswer(CH, m, t.key, qi); } catch (e) { a = null; }
        A(!!a, m + ' / ' + t.key + ' / 第' + (qi + 1) + '问：作答不抛错');
        if (!a) return;
        A(a.noChart === false, m + ' / ' + t.key + '：有盘时不报无盘');
        A(!!a.q && a.q === q.q, m + ' / ' + t.key + '：问句与选题一致');
        A((a.say || '').length > 10, m + ' / ' + t.key + '：作答有内容');
        A(!!a.quote && !!a.src, m + ' / ' + t.key + '：挂了古籍原句与出处');
        A(!!a.bai, m + ' / ' + t.key + '：原句配了白话');
        A((a.points || []).length > 0, m + ' / ' + t.key + '：给出了盘上的事实依据');
        A(a.tail === ASK_TAIL, m + ' / ' + t.key + '：结尾固定留白');
        A(a.disclaimer === ASK_DISCLAIM, m + ' / ' + t.key + '：带免责声明');
        scan('say.' + m + '.' + t.key, a.say);
        (a.points || []).forEach((p, i) => scan('point.' + t.key + i, p));
      });
    });
  });

  // 稳定：同一问连问两次，答案一致（不做随机变脸）
  const x1 = masterAnswer(CH, '李淳风', 'career', 0);
  const x2 = masterAnswer(CH, '李淳风', 'career', 0);
  A(x1.say === x2.say && x1.quote === x2.quote, '同一问两次作答一致（不随机变脸）');

  // 不同师父，口吻不同
  const y1 = masterAnswer(CH, '李淳风', 'career', 0).say;
  const y2 = masterAnswer(CH, '一行禅师', 'career', 0).say;
  A(y1 !== y2, '不同师父口吻不同');

  // 无盘
  const n0 = masterAnswer(null, '李虚中', 'career', 0);
  A(n0.noChart === true && n0.say === ASK_NO_CHART, '未立命籍时提示先去领命籍');

  // 旧盘 / 脏数据：绝不抛错
  [undefined, null, {}, { pillars: [] }].forEach((c, i) => {
    let ok = true;
    try { masterAnswer(c, '李虚中', 'mind', 0); } catch (e) { ok = false; }
    A(ok, '脏数据盘 #' + i + ' 作答不抛错');
  });
  // 越界问号回落第一问
  const oob = masterAnswer(CH, '李淳风', 'career', 99);
  A(!!oob && !!oob.q, '问号越界时回落到第一问，不崩');
}

/* ---------- 三、小道下山 · 出师条件 ---------- */
{
  // 课程体系：第三十六课就是「出师试」——出师考内建在课程里，不另起炉灶
  const c36 = CURRICULUM.filter((c) => c.id === 36)[0];
  A(!!c36 && c36.name === '出师试', '第三十六课即「出师试」（实为 ' + (c36 ? c36.name : '缺') + '）');
  A(CURRICULUM.length === 36, '课程总数三十六课');

  const FULL = { hasChart: true, lessonDone: 36, total: 36, rep: 160, examPassed: true };
  let s = hillState(FULL);
  A(s.ready === true && s.lacks.length === 0 && s.pct === 100, '四项齐备：可下山');

  s = hillState({ hasChart: true, lessonDone: 36, total: 36, rep: 160, examPassed: false });
  A(s.ready === false && s.lacks.join() === 'exam' && s.canExam === true, '只差出师试：不许下山，但可去考');

  s = hillState({ hasChart: true, lessonDone: 20, total: 36, rep: 160, examPassed: true });
  A(s.ready === false && s.lacks.join() === 'lesson' && s.canExam === false, '课没学满：不许考也不许下山');

  /* 测试期（logic/test-open.js）官声这一项不看，下面三条按分支断言。
   * ⚠️ 严格口径一条没删——关掉开关自动回到「四项全缺 / 声望不足不许下山」。 */
  s = hillState({ hasChart: true, lessonDone: 36, total: 36, rep: 100, examPassed: true });
  A(TEST_OPEN ? s.ready === true : (s.ready === false && s.lacks.join() === 'rep'),
    '声望未到太史：不许下山' + (TEST_OPEN ? '（测试期放开官声这一项）' : ''));

  s = hillState({ hasChart: false, lessonDone: 36, total: 36, rep: 200, examPassed: true });
  A(s.ready === false && s.lacks.join() === 'chart', '未立命籍：不许下山');

  s = hillState({ hasChart: false, lessonDone: 0, total: 36, rep: 0, examPassed: false });
  A(TEST_OPEN
    ? (s.lacks.length === 3 && s.canExam === false && s.pct === 0)
    : (s.lacks.length === 4 && s.canExam === false && s.pct === 0),
    '新入门：' + (TEST_OPEN ? '三项缺（测试期官声不算缺）' : '四项全缺'));

  // 脏数据
  [undefined, null, {}, { hasChart: true }].forEach((o, i) => {
    let ok = true;
    try { const r = hillState(o); if (!r || typeof r.ready !== 'boolean') ok = false; } catch (e) { ok = false; }
    A(ok, 'hillState 脏数据 #' + i + ' 不抛错且返回布尔 ready');
  });
  A(hillState({}).total === 36, 'hillState 缺省按三十六课计');
}

/* ---------- 四、下山文牒话术 ---------- */
{
  A(!!HILL_COPY.title && !!HILL_COPY.sub, '下山页有标题与副题');
  ['chart', 'lesson', 'exam', 'rep'].forEach((k) => A(!!HILL_COPY.checks[k], '下山条件含 ' + k));
  A(!!HILL_COPY.examIntro && HILL_COPY.examIntro.indexOf('三十六课') >= 0, '出师试引导指向第三十六课');
  A((HILL_COPY.wenDie || '').length > 30, '下山文牒有正文');
  A((HILL_COPY.wenDieTail || '').length > 5, '下山文牒有收尾');
  scan('wenDie', HILL_COPY.wenDie);
  scan('wenDieTail', HILL_COPY.wenDieTail);
}

/* ---------- 汇总 ---------- */
console.log((bad ? '❌' : '✅') + ' Step4 问师父/小道下山 断言 ' + asserts + ' 条' + (bad ? '，失败 ' + bad + ' 处' : '，全部通过'));
process.exit(bad > 0 ? 1 : 0);
