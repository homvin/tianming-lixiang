// 跨页导航通道：子页（日课等）底部五宫格点「命籍/观象/书院/设置」时，
// 先记下要落的分区，再 navigateBack 回府邸；府邸 onShow 里 peek 走。
// 与 godfx.js 同一套思路：模块级变量，同一次运行里各页共享。
let pending = null;

/** 子页点 Tab 时调用：记下回府邸要落的分区（'ming' | 'guan' | 'yuan' | 'she'） */
export function setPendingTab(key) {
  pending = key || null;
}

/** 府邸 onShow 调用：取走待落分区（取完即清，不残留） */
export function peekPendingTab() {
  const k = pending;
  pending = null;
  return k;
}
