// 一场考试的行进状态（跨页面传参用，不落盘，退出即弃）
let cur = null;
let last = null;

/** 开考：{ c, guest, steps, picks[], si } */
export function startExam(e) {
  cur = e;
  last = null;
  return cur;
}

export function getExam() {
  return cur;
}

/** 交卷：{ c, guest, steps, res, verdict } */
export function finishExam(r) {
  last = r;
  cur = null;
  return last;
}

export function lastExam() {
  return last;
}

export function clearExam() {
  cur = null;
  last = null;
}

export default { startExam, getExam, finishExam, lastExam, clearExam };
