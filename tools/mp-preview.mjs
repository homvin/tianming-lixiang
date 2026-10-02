// 编译小程序 → 调微信开发者工具 CLI 生成「预览二维码」 PNG
// 用法：node tools/mp-preview.mjs [输出 png 路径]
// 主人注意：真机预览需要 ① manifest 里填了真 Appid ② 工具已登录该 Appid 所属微信账号 ③ 工具的「服务端口」处于开启状态
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const CLI = 'C:\\Program Files (x86)\\Tencent\\微信web开发者工具\\cli.bat';
const PROJECT = path.resolve('dist/build/mp-weixin');
const OUT = path.resolve(process.argv[2] || 'dist/build/mp-weixin/_预览二维码.png');

function fail(msg) {
  console.error('\n✗ ' + msg + '\n');
  process.exit(1);
}

/* ---------- 0. 环境自检 ---------- */
if (!fs.existsSync(CLI)) fail('没找到微信开发者工具 CLI：' + CLI + '\n若装在其他盘，改本脚本顶部的 CLI 变量即可。');

/* ---------- 1. Appid 自检 ---------- */
const mj = JSON.parse(fs.readFileSync(path.resolve('src/manifest.json'), 'utf8'));
const appid = (mj['mp-weixin'] || {}).appid || '';
if (!/^wx[0-9a-f]{16}$/.test(appid)) {
  fail('还没配真 Appid（现在是 ' + (appid || '空') + '）。真机预览必须有 Appid。\n' +
    '  先跑：node tools/set-appid.mjs <你的Appid>\n' +
    '  没有就去微信公众平台注册小程序，或用「测试号」临时试用。');
}

/* ---------- 2. 编译 mp-weixin ---------- */
console.log('· 编译小程序…');
const build = spawnSync('npx', ['--no-install', 'uni', 'build', '--platform', 'mp-weixin'], {
  stdio: 'inherit', shell: true,
});
if (build.status !== 0) fail('编译没过，先把上面的报错处理掉再来。');

const pconf = path.join(PROJECT, 'project.config.json');
if (!fs.existsSync(pconf)) fail('产物里没找到 project.config.json：' + pconf);
const pj = JSON.parse(fs.readFileSync(pconf, 'utf8'));
console.log('· 产物 project.config.json appid = ' + pj.appid);
if (pj.appid !== appid) fail('产物里的 Appid（' + pj.appid + '）与 manifest（' + appid + '）不一致，重新编译一次试试。');

/* ---------- 3. 生成预览二维码 ---------- */
console.log('· 调用开发者工具生成预览二维码…');
const prev = spawnSync(`"${CLI}" preview --project "${PROJECT}" --output "${OUT}"`, {
  encoding: 'utf8', shell: true, timeout: 180000,
});
const txt = ((prev.stdout || '') + (prev.stderr || '')).toString();

if (/service port disabled|服务端口已关闭/.test(txt)) {
  fail('开发者工具的「服务端口」没开，命令行调不动它。\n' +
    '  请手动操作一次：打开微信开发者工具 → 右上角「设置」→「安全设置」→ 把「服务端口」打开。\n' +
    '  这是一次性的，开完之后本脚本就能一直用。');
}
if (!fs.existsSync(OUT)) {
  console.error(txt.slice(0, 2000));
  fail('二维码没生成出来。常见原因：① 工具未登录（跑 node tools/mp-open.mjs 先打开并扫码）' +
    ' ② 当前微信账号不是该 Appid 的开发者/管理员 ③ 首次预览需要工具先在后台启动一次。');
}

console.log('\n✓ 二维码已生成：' + OUT);
console.log('  用手机微信扫它即可在开发版里体验（有效期 25 分钟）。');
