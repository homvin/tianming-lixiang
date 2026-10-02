// 双人合盘核心实现已并入 logic/chart-view.js（真机验证过可靠的模块，
// 避免 mp 端独立逻辑模块引用偶发丢失之鉴，与 tenGod / careerReport 同案）。
// 本文件只留薄转发，供命令行验证脚本引用。
import { yuanFenLayer, hepanReport, relationName } from './chart-view.js';
export { yuanFenLayer, hepanReport, relationName };
export default { yuanFenLayer, hepanReport, relationName };
