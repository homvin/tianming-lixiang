// 课程 id 常量（独立文件，避免 courses.js 与各课程数据文件循环依赖）
// courses.js 会 import 各课程数据，而课程数据又要给自己的课打 course 标记——
// 若把常量放在 courses.js 里就成环了，故单独抽一层，两边都 import 它。
export const C_BAZI = 'bazi';
export const C_LIUREN = 'liuren';
export const DEFAULT_COURSE = C_BAZI;
export default { C_BAZI, C_LIUREN, DEFAULT_COURSE };
