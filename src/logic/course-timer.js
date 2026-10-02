// 日课 · 打卡过程化：计时陪伴与起身动作的状态机（纯逻辑，命令行可跑断言）
//
// 主人提的问题：「怎么知道玩家真的做了，而不是点一下就完成？」
//
// 两条路 ——
//   A 验证结果：读步数 / 拍照 / 传感器。步数要服务端用 session_key 解密（微信运动只给密文），
//              属个人健康数据，H5 端没有、App 端要另接 HealthKit，还得写进隐私协议。成本高风险大。
//   B 验证过程：不证明你做了，而是陪你做完。时间的门槛一样能让人真的起身、真的闭眼十分钟。
//
// 本文件走 B。核心一句话：**你在这件事上真的花了这段时间，才算数**。

import { ACT_KINDS } from '../data/daycourse.js';

/** 起一个打卡进程；act 是 daycourse.js 里的动作对象 */
export function taskCreate(act, nowMs) {
  const kind = act && ACT_KINDS[act.kind] ? act.kind : 'action';
  const raw = kind === 'timer' ? Number(act && act.min) * 60 : Number(act && act.hold);
  const target = Math.max(0, Math.round(isFinite(raw) ? raw : 0));
  return {
    kind: kind,
    title: (act && act.t) || '',
    hint: (act && act.hint) || '',
    target: target,     // 需要走满的秒数
    acc: 0,             // 已累计秒（暂停时把这段时间结进来）
    since: nowMs,       // 本次计时的起点；null = 暂停中
    startedAt: nowMs,
    quit: 0,            // 中途离开次数：只用于温柔提醒，不做任何惩罚
  };
}

/** 已走秒数（按真实时间戳差算，不用心跳累加，避免掉帧就少算） */
export function taskElapsed(st, nowMs) {
  if (!st) return 0;
  const add = st.since ? Math.max(0, Math.floor((nowMs - st.since) / 1000)) : 0;
  return st.acc + add;
}

export function taskLeft(st, nowMs) {
  return Math.max(0, (st ? st.target : 0) - taskElapsed(st, nowMs));
}

/** 0–1，两位小数够画进度条 */
export function taskProgress(st, nowMs) {
  const t = st ? st.target : 0;
  if (!t) return 0;
  return Math.min(1, Math.round((taskElapsed(st, nowMs) / t) * 100) / 100);
}

export function taskPause(st, nowMs) {
  if (!st || st.since === null || st.since === undefined) return st;
  return Object.assign({}, st, { acc: st.acc + Math.floor((nowMs - st.since) / 1000), since: null });
}

export function taskResume(st, nowMs) {
  if (!st || st.since !== null && st.since !== undefined) return st;
  return Object.assign({}, st, { since: nowMs });
}

/** 切后台 / 退到别页：暂停并记一次离开。不做废 —— 半途而废这个词我们不写给用户看 */
export function taskQuit(st, nowMs) {
  if (!st) return st;
  const running = st.since !== null && st.since !== undefined; // 已在暂停中就不重复记离开
  const p = taskPause(st, nowMs);
  return Object.assign({}, p, { quit: (p.quit || 0) + (running ? 1 : 0) });
}

/** 够钟了吗：计时课要满 min；起身课要过 hold（防秒点） */
export function taskCanFinish(st, nowMs) {
  return !!st && taskElapsed(st, nowMs) >= st.target;
}

/** 没做完就退出时说的话：只提醒，不评判 */
export function taskLeaveWord(st, nowMs) {
  const left = taskLeft(st, nowMs);
  if (left <= 0) return '已经做完了，去点完成吧';
  if (!st || st.kind !== 'timer') {
    return '还差 ' + left + ' 秒 —— 先去做，回来再点完成';
  }
  const m = Math.ceil(left / 60);
  return '这次先到这儿，剩下 ' + m + ' 分钟，明天接着来';
}

/** 计时页底部轮换的短句：把等待的十分钟变成读几句书的十分钟 */
export function waitingLines(lines, elapsedSec, perSec) {
  if (!Array.isArray(lines) || lines.length === 0) return null;
  const per = Math.max(1, Number(perSec) || 120);
  return lines[Math.floor(Number(elapsedSec) / per) % lines.length];
}

export default {
  taskCreate, taskElapsed, taskLeft, taskProgress,
  taskPause, taskResume, taskQuit, taskCanFinish, taskLeaveWord, waitingLines,
};
