// 修复脚本：去掉跳转路径里重复的包名前缀
// 起因：2026-10-02 分包改造时替换脚本不幂等 —— '/pkg-tool/pages/ke/ke' 内含子串 '/pages/ke/ke'，
//       二次执行会再套一层，变成 '/pkg-tool/pkg-tool/pages/ke/ke'。本脚本一次性归位。
// 规则：/pkg-A/pkg-B/pages/X  →  /pkg-B/pages/X（以靠后的包名为准，那才是页面真实归属）
// 幂等：无重复前缀时不做任何改动。
import fs from 'fs';
import path from 'path';

const SRC = path.resolve(import.meta.dirname, '../src');

function walk(dir, out = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (/\.(vue|js)$/.test(f)) out.push(p);
  }
  return out;
}

const RE = /\/pkg-[a-z]+\/(pkg-[a-z]+\/pages\/)/g;
let fileCount = 0;
let hitCount = 0;

for (const f of walk(SRC)) {
  const before = fs.readFileSync(f, 'utf8');
  const m = before.match(RE);
  if (!m) continue;
  const after = before.replace(RE, '/$1');
  fs.writeFileSync(f, after, 'utf8');
  fileCount++;
  hitCount += m.length;
}

console.log(`✅ 修复文件 ${fileCount} 个 / 路径 ${hitCount} 处`);

// 复查
const left = [];
for (const f of walk(SRC)) {
  const s = fs.readFileSync(f, 'utf8');
  const m = s.match(/\/pkg-[a-z]+\/pkg-[a-z]+\/pages\//g) || [];
  if (m.length) left.push(`${f}  ${m.length} 处`);
}
console.log(left.length ? `⚠️ 仍有重复：\n` + left.join('\n') : '✅ 复查通过，无重复前缀');
