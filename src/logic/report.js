// 职业天赋报告：实现已并入 logic/chart-view.js 的 careerReport。
// 缘由：mp 端这个独立模块的引用偶发丢失（career 卡空壳、build 中断、
// 连带本命神只剩「—」）——与 tenGod 之鉴同案，搬进真机验证过可靠的
// chart-view 模块最稳。本文件只留薄转发，供命令行验证脚本引用。
import { careerReport } from './chart-view.js';
export { careerReport };
export default { careerReport };
