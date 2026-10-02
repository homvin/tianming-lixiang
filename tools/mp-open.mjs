// 在微信开发者工具里打开本工程（并顺便把服务端口的开启步骤说清楚）
// 用法：node tools/mp-open.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CLI = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\cli.bat';
const PROJECT = path.resolve('dist/build/mp-weixin');

if (!fs.existsSync(CLI)) {
  console.error('没找到微信开发者工具 CLI：' + CLI);
  process.exit(1);
}
if (!fs.existsSync(path.join(PROJECT, 'project.config.json'))) {
  console.error('小程序产物不存在，先跑：npm run build:mp');
  process.exit(1);
}

const r = spawnSync(`"${CLI}" open --project "${PROJECT}"`, {
  encoding: 'utf8', shell: true, timeout: 120000,
});
const txt = ((r.stdout || '') + (r.stderr || '')).toString();

// CLI 即使失败也常返回 0，且「open」在端口关闭时可能什么都不输出——不能只看退出码
if (/service port disabled|服务端口已关闭/i.test(txt) || !txt.trim()) {
  console.error('\n✗ 没能通过命令行打开工程（最常见原因：工具的「服务端口」没开）。');
  console.error('  手动开一次：微信开发者工具 → 右上角「设置」→「安全设置」→「服务端口」开启。');
  console.error('  开了端口还报错的话，直接在工具里「导入项目」选 dist/build/mp-weixin 也可以。');
  if (txt.trim()) console.error('  CLI 原始输出：\n' + txt.trim().slice(0, 800));
  process.exit(1);
}
console.log(txt.trim());
console.log('\n若未见窗口弹出，检查任务栏里是否已有工具实例（它会复用已有窗口）。');
