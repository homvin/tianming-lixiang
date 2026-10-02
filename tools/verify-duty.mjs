/* 值房当班 · 当差专项校验：数值口径 + 出卷 + 判卷 + 发官声 + 每日次数 + 接入，行级防回归 */
import { readFileSync } from 'fs';
import {
  DUTY_RUN_N, DUTY_DAILY_BASE, DUTY_DAILY_CAP, DUTY_HINT_FLOOR,
  mkRun, gradeRun, creditForFloor, dailyCap, unlocked,
} from '../src/logic/duty.js';
import { attachProgress } from '../src/logic/quiz.js';
import { ALL_OPEN } from '../src/logic/lesson.js';
import { prog, saveProg, addCredit, dutyStat, dutyDailyCap, dutyDailyLeft, dutyDailyUsed, addDuty, todayStr } from '../src/store/progress.js';

let n = 0; let bad = 0;
function A(ok, name) {
  n++;
  if (!ok) { bad++; console.log('❌ ' + name); } else console.log('✅ ' + name);
}
const R = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
// 出题需要 PROG/SAVE（quiz.js 全局），先接一个干净内存存储
attachProgress(prog(), saveProg);

console.log('===== 值房当班·当差校验 =====');

/* ---------- 一、数值口径 ---------- */
A(DUTY_RUN_N === 10, '每局 10 题');
A(DUTY_DAILY_BASE === 3 && DUTY_DAILY_CAP === 6, '每日次数基础 3、封顶 6');
A(DUTY_HINT_FLOOR === 3, '第 3 层起不给提示');
A(creditForFloor(0) === 10 && creditForFloor(3) === 40, '官声随层涨：第0层10、第3层40');
A(creditForFloor(0) < creditForFloor(1) && creditForFloor(1) < creditForFloor(5), '官声奖励逐层严格递增');

/* ---------- 二、门禁：出师之前不许当班（测试期 ALL_OPEN 全放行） ---------- */
// 2026-10-02 20:50 阿达：按 ALL_OPEN 分支写——两侧的门禁语义相反，各自验证，不删严格那一侧。
if (ALL_OPEN) {
  A(unlocked({}) === true, '测试期全开：值房免出师直开（ALL_OPEN）');
  A(unlocked({}) === true, 'ALL_OPEN 状态下无课也开');
} else {
  A(unlocked({}) === false, '正式口径：未出师则值房锁着');
  A(unlocked({ 36: true }) === true, '正式口径：出师（第 36 课通过）后开锁');
}
A(unlocked({ 36: true }) === true, '出师（第 36 课通过）后也能开');

/* ---------- 三、出卷：10 题、不重、正解在选项、难度随层 ---------- */
// 隔离：全链前置脚本会污染 PROG.seen/pan（抽题去重池），先清空保证出卷满员
prog().seen = {}; prog().pan = {}; saveProg();
function runOK(run, floor) {
  if (!run || !run.qs || run.qs.length !== DUTY_RUN_N) return false;
  const seen = {};
  for (const q of run.qs) {
    if (!q || !q.q || !q.ans) return false;
    if (!q.opts || q.opts.indexOf(q.ans) < 0) return false;       // 正解恒在选项
    if (new Set(q.opts).size !== q.opts.length) return false;       // 选项不重
    if (!q.exp) return false;                                        // 有解析
    const k = q.q + '||' + q.ans;
    if (seen[k]) return false; seen[k] = 1;                         // 局内不重题
  }
  return run.floor === floor && typeof run.hints === 'boolean';
}
const r0 = mkRun(0, {});
A(runOK(r0, 0), '第 0 层出一局 10 题，全部自洽（正解在选项、无重题、有解析）');
A(r0.hints === true, '第 0 层：给提示');
const r5 = mkRun(5, {});
A(runOK(r5, 5), '第 5 层出一局 10 题，同样自洽');
A(r5.hints === false, '第 5 层：关提示（≥3 层不给点拨）');
// 难度随层：高层跨课更广（题来自更多不同课）
const lvName = (run) => new Set(run.qs.map((q) => q._lname)).size;
A(lvName(r5) >= lvName(r0), '高层题跨课更广（不同课数量 ≥ 低层）');

/* ---------- 四、判卷：全对才发官声 ---------- */
A(gradeRun(r0.qs, r0.qs.map(() => true)).allCorrect === true, '十题全对 → allCorrect');
A(gradeRun(r0.qs, r0.qs.map((_, i) => i !== 3)).allCorrect === false, '错一题 → 非全对');
A(gradeRun(r0.qs, r0.qs.map(() => true)).right === 10, '判卷计数正确（10/10）');

/* ---------- 五、每日次数随官声（段位）放宽 ---------- */
A(dailyCap(0) === 3, '官声 0：每日 3 次');
A(dailyCap(400) === 5, '官声 400：每日 5 次');
A(dailyCap(99999) === 6, '官声极大：封顶 6 次');

/* ---------- 六、发官声 + 升层 + 每日重置（progress.addDuty） ---------- */
prog().rep = 0; prog().duty = { floor: 0, best: 0, lastDate: '', used: 0, clears: 0, runs: 0, gained: 0 }; saveProg();
A(dutyDailyCap() === 3 && dutyDailyLeft() === 3, '初始：每日上限 3、余 3');

// 第 0 层全对 → 得 10 官声、升到第 1 层
let rr = addDuty({ allCorrect: true, right: 10, total: 10 });
A(rr.gain === 10, '第 0 层全对发官声 10');
A(rr.floorUp === true && rr.newFloor === 1, '全对 → 塔层升到 1');
A(rr.best === 1, 'best 字段照常记录');
A(rr.left === 2, '用掉一次，今日余 2');
A(prog().rep === 10, '官声总额已 +10（= rep）');

// 第 1 层全对 → 得 20 官声、升到第 2 层
rr = addDuty({ allCorrect: true, right: 10, total: 10 });
A(rr.gain === 20 && rr.newFloor === 2 && prog().rep === 30, '第 1 层全对发 20、升到 2、官声累计 30');

// 未全对 → 不计官声、层不变、不扣次数（2026-09-29 主人定：成功才减一）
rr = addDuty({ allCorrect: false, right: 7, total: 10 });
A(rr.gain === 0 && rr.floorUp === false && rr.newFloor === 2, '未全对：无官声、层停在第 2');
A(rr.left === 1 && dutyDailyLeft() === 1, '失败不扣次数，今日仍余 1');
rr = addDuty({ allCorrect: false, right: 0, total: 10 });
A(rr.left === 1 && dutyDailyLeft() === 1, '再败仍余 1（可无限再战直到成功）');

// 第 2 层全对 → 用掉最后一次，余 0
rr = addDuty({ allCorrect: true, right: 10, total: 10 });
A(rr.gain === 30 && rr.newFloor === 3, '第 2 层全对发 30、升到 3');
A(rr.left === 0 && dutyDailyLeft() === 0, '三次成功用尽，今日余 0');

// 每日重置：把 lastDate 改成昨天，再读应清零
prog().duty.lastDate = '2000-01-01'; saveProg();
A(dutyDailyUsed() === 0 && prog().duty.lastDate === todayStr(), '跨日：已用次数自动归零');
A(dutyDailyLeft() === 3, '重置后今日又余 3 次');

/* ---------- 七、接入：入口在书院、顺序、返回 ---------- */
const pj = R('../src/pages.json');
A(/"pages\/duty\/duty"/.test(pj), 'pages.json 注册了值房当班页');
const hv = R('../src/pages/home/home.vue');
const pos = (k) => hv.indexOf(k);
// 2026-10-02 分包改造：书院三页迁往 pkg-school，跳转串多了 '/pkg-school' 前缀。
// 断言只关心入口齐不齐，不关心页面落在哪个包，故主包/分包两种写法都认。
const goto = (pg) => new RegExp("'(?:/pkg-school)?/pages/" + pg + "/" + pg + "'").test(hv);
A(goto('school') && goto('exam') && goto('duty'), '书院目录三入口齐全：学本事 / 考选 / 值房当班');
A(pos('学本事') < pos('考选') && pos('考选') < pos('值房当班') && pos('值房当班') < pos('问师父') && pos('问师父') < pos('师父简历'), '书院目录顺序：学本事 → 考选 → 值房当班 → 问师父 → 师父简历');
A(/dutyUnlocked/.test(hv) && /出师/.test(hv), '值房入口仍守着：出师之后才开门');
const dv = R('../src/pkg-school/pages/duty/duty.vue');
A(dv.indexOf('回 书 院') >= 0, '结算返回书院');
A(/李淳风/.test(dv), '页面有师父点拨（李淳风）');
A(/官声/.test(dv) && /今日余次/.test(dv), '页面呈现官声与今日剩余次数');
A(/开始当值|开 始 当 值/.test(dv), '有「开始当值」入口');
A(!/爬塔|开爬|当前层|最高层/.test(dv), '无爬塔比喻残留（当差语境：当值/记功/官声）');
A(/不作吉凶推断/.test(dv), '页脚声明：不作吉凶推断（合规）');
/* 值房入口的归属改过两次，按时间顺序记清楚，勿回退：
 * ① 单课程时期：值房归府邸的书院目录，学本事页不重复挂。
 * ② 2026-10-01 多课程化：两门课各有当值账本，而课程上下文只在学本事页里，
 *    从府邸进去默认落八字 → 课下挂一个带 course 的快捷入口，断言改成「挂了必须带 course」。
 * ③ 2026-10-02 主人拍板：课下不再重复挂（一级目录已有）。但一级目录没有课程上下文，
 *    拿掉按钮等于把六壬学生送进八字值房 → 改用「最近学的课」记忆（p.lastCourse）：
 *    学本事页切课时写下，值房页不带 course 时回落到它。本条守的是这套回落。 */
const sv = R('../src/pkg-school/pages/school/school.vue');
A(sv.indexOf('/pages/duty/duty') < 0,
  '学本事页不重复挂值房入口（府邸书院一级目录已有，2026-10-02 主人拍板）');
A(sv.indexOf('setLastCourse') >= 0 && dv.indexOf('lastCourse') >= 0,
  '值房认「最近学的课」，不带 course 也不误派八字的差事');

/* ---------- 八、合规：不含绝对化／封建迷信用语 ---------- */
const src = R('../src/logic/duty.js') + dv;
const ban = ['血光之灾', '必定', '必破', '改运', '化解方法', '趋吉避凶', '预测你的未来', '化解灾难'];
const hit = ban.filter((w) => src.indexOf(w) >= 0);
A(hit.length === 0, '值房全部文本无绝对化／封建迷信用语' + (hit.length ? '（命中：' + hit.join('、') + '）' : ''));

const appv = R('../src/App.vue');
A(appv.indexOf('2026.09.30-19') >= 0, '版本戳在 2026.09.30-19 线上（appv=' + appv + '）');

console.log('\n===== 合计 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
process.exit(bad ? 1 : 0);
