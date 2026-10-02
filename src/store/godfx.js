// 灵泉浇灌本命神：跨页「待播放动画」队列（极简单例，不依赖 uni）。
//
// 日课页（course）打完课 → setGodFx(...) 写入；
// 府邸页（home）切到观象 tab / 从日课返回 onShow → consumeGodFx() 消费一次，
// 在本命神卡的卦象位（MP）或神像位（H5/App）播放浇灌 / 进阶动画。
//
// 用「带时间戳的待播放」而不是 uni.$emit，是因为 home 是单页多 tab：
// 打课时用户在 course 页，看反馈浮层；关掉回到府邸观象 tab 时才消费，
// 无论隔多久（20s 内）都能在神像位补上那一下动画，不会漏也不会重复。

let pending = null;
const TTL = 20000; // 20s 内有效，过期丢弃（避免隔很久才切回还乱播）

/**
 * 写入一次待播放动画。
 * @param {{add:number, stageUp:boolean, stageName?:string, react?:string}} fx
 */
export function setGodFx(fx) {
  pending = Object.assign({ ts: Date.now() }, fx || {});
}

/** 取出并清空（只生效一次）。无 / 过期返回 null。 */
export function consumeGodFx() {
  if (pending && Date.now() - pending.ts < TTL) {
    const f = pending;
    pending = null;
    return f;
  }
  pending = null;
  return null;
}
