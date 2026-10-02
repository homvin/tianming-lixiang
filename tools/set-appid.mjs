// 把小程序 Appid 写进 manifest（一处改，编译时自动带进 dist/build/mp-weixin/project.config.json）
// 用法：node tools/set-appid.mjs wxxxxxxxxxxxxxxxx
import fs from 'node:fs';
import path from 'node:path';

const id = (process.argv[2] || '').trim();
const MANIFEST = path.resolve('src/manifest.json');

if (!/^wx[0-9a-f]{16}$/.test(id)) {
  console.error('用法：node tools/set-appid.mjs <Appid>');
  console.error('  Appid 形如 wx + 16 位小写字母数字，在微信公众平台 → 开发 → 开发管理 → 开发设置 里查。');
  console.error('  拿到的值请带 wx 前缀整串粘过来，不要带空格。');
  process.exit(1);
}

const j = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
j['mp-weixin'] = j['mp-weixin'] || {};
j['mp-weixin'].appid = id;
j.appid = id;
fs.writeFileSync(MANIFEST, JSON.stringify(j, null, 2) + '\n', 'utf8');

console.log('已写入 Appid：' + id);
console.log('下一步：npm run mp:preview（编译小程序 → 生成预览二维码）');
