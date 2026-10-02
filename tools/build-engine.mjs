// 把 src/engine 下 CommonJS 的内核（module.exports / require）转成 ESM，供 Vite/Rollup 打包
// 源文件保持不动（可从「八字初见」项目重新复制），这里只产出 esm/ 副本
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// npm scripts 均从项目根目录执行
const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(projectRoot, 'src', 'engine');
const outDir = join(root, 'esm');
mkdirSync(outDir, { recursive: true });

function toEsm(src, name) {
  let s = src;
  // require -> import
  s = s.replace(/const\s+\{([^}]+)\}\s*=\s*require\('\.\/([^']+)'\);/g,
    (_, names, mod) => `import {${names}} from './${mod}';`);
  // module.exports = { a, b } -> export { a, b }
  s = s.replace(/module\.exports\s*=\s*\{([\s\S]*?)\};?\s*$/, (_, body) => `export {${body}};`);
  if (/module\.exports|require\(/.test(s)) {
    throw new Error(name + '：仍有未转换的 CJS 语法，请检查源文件');
  }
  return '// ⚠️ 自动生成：由 tools/build-engine.mjs 从 ../' + name + '.js 转为 ESM\n' + s;
}

for (const name of ['lunar', 'bazi']) {
  const src = readFileSync(join(root, name + '.js'), 'utf8');
  const out = toEsm(src, name);
  writeFileSync(join(outDir, name + '.js'), out, 'utf8');
  console.log('✓ engine/esm/' + name + '.js（' + out.split('\n').length + ' 行）');
}
