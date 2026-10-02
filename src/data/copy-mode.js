/* 对外文案口径（2026-09-30 立）
 *
 * 背景：为搏小程序过审，曾把「双人合盘 / 本命真解 / 缘分」改成中性词。
 * 但那次只改了对外三处，页面内部 57 处原词一个没动 —— 半吊子既挡不住审核员
 * （点进去第一屏就是「看 缘 分」），又让文案别扭、前后打架。
 * 主人拍板：H5 不进商店、无审核，用回原名；小程序端保留中性词。
 *
 * 用法：凡是对外的名词，一律从这里取，不要在各页里写死。改口径只改这一处。
 *
 * ⚠️ 校验口径：Node 直跑 verify 时条件编译注释不生效 → 本文件恒为「放开」态。
 *    所以 verify 脚本请按放开写断言，不要假设中性词还在。
 */
let open = false;
// #ifdef H5
open = true;
// #endif
export const OPEN_COPY = open;

/** 首页入口标签 · 合盘 */
export const HEPAN_LABEL = OPEN_COPY ? '双人合盘' : '两人盘面对照';
/** 首页入口标签 · 本命真解 */
export const ZHENJIE_LABEL = OPEN_COPY ? '本命真解' : '盘中真意';
/** 合盘页分享标题 */
export const HEPAN_SHARE_TITLE = OPEN_COPY ? '历象 · 双人合盘' : '历象 · 两人盘面对照';
/** 合盘页复制文案抬头 */
export const HEPAN_COPY_HEAD = OPEN_COPY ? '【历象 · 缘分参考】' : '【历象 · 两人对照参考】';
/** 帮助文案里那一句（含动宾，故整句给两版） */
export const HELP_GUANXIANG_LINE = OPEN_COPY
  ? '⑤ 历象做合盘、看本命真解，看两人的相处与课题。'
  : '⑤ 历象看两人盘面、读盘中真意，看两人的相处与课题。';

export default { OPEN_COPY, HEPAN_LABEL, ZHENJIE_LABEL, HEPAN_SHARE_TITLE, HEPAN_COPY_HEAD, HELP_GUANXIANG_LINE };
