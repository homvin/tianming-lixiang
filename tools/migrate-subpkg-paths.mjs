// 一次性迁移脚本：主包页面迁往分包后，把硬编码跳转路径同步为分包路径
// 用法：node tools/migrate-subpkg-paths.mjs
// 写于 2026-10-02 分包改造。幂等：重复执行不会二次替换。
import fs from 'fs';
import path from 'path';

const SRC = path.resolve(import.meta.dirname, '../src');

const MAP = {
  '/pages/school/school': '/pkg-school/pages/school/school',
  '/pages/lesson/lesson': '/pkg-school/pages/lesson/lesson',
  '/pages/quiz/quiz': '/pkg-school/pages/quiz/quiz',
  '/pages/result/result': '/pkg-school/pages/result/result',
  '/pages/exam/exam': '/pkg-school/pages/exam/exam',
  '/pages/duty/duty': '/pkg-school/pages/duty/duty',
  '/pages/course/course': '/pkg-school/pages/course/course',
  '/pages/journal/journal': '/pkg-school/pages/journal/journal',
  '/pages/shifu/shifu': '/pkg-school/pages/shifu/shifu',
  '/pages/treasury/treasury': '/pkg-school/pages/treasury/treasury',
  '/pages/hepan/hepan': '/pkg-tool/pages/hepan/hepan',
  '/pages/career/career': '/pkg-tool/pages/career/career',
  '/pages/truesight/truesight': '/pkg-tool/pages/truesight/truesight',
  '/pages/ask/ask': '/pkg-tool/pages/ask/ask',
  '/pages/hill/hill': '/pkg-tool/pages/hill/hill',
  '/pages/share/share': '/pkg-tool/pages/share/share',
  '/pages/yaoshi/yaoshi': '/pkg-tool/pages/yaoshi/yaoshi',
  '/pages/ke/ke': '/pkg-tool/pages/ke/ke',
  '/pages/kex/kex': '/pkg-tool/pages/kex/kex',
  // 案卷阁：2026-10-02 新页，归 pkg-tool（六壬断案，与起课同类）
  '/pages/cases/cases': '/pkg-tool/pages/cases/cases',
};

// 主包保留页，故意不改
const KEEP = ['/pages/title/title', '/pages/home/home', '/pages/login/login', '/pages/chart/chart'];

function walk(dir, out = []) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p, out);
    else if (/\.(vue|js)$/.test(f)) out.push(p);
  }
  return out;
}

const files = walk(SRC);
let fileCount = 0;
let hitCount = 0;
const perPage = {};

for (const f of files) {
  const before = fs.readFileSync(f, 'utf8');
  let s = before;
  for (const [from, to] of Object.entries(MAP)) {
    const re = new RegExp(from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g');
    const m = s.match(re);
    if (m) {
      hitCount += m.length;
      perPage[from] = (perPage[from] || 0) + m.length;
      s = s.replace(re, to);
    }
  }
  if (s !== before) {
    fs.writeFileSync(f, s, 'utf8');
    fileCount++;
  }
}

console.log(`文件 ${fileCount} 个 / 跳转 ${hitCount} 处已迁移`);
for (const [k, v] of Object.entries(perPage).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${k}  ${v} 处  →  ${MAP[k]}`);
}
console.log(`主包保留（未动）：${KEEP.join(', ')}`);

// 残留检查
const left = [];
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  const m = s.match(/['"]\/pages\/[a-zA-Z-]+\/[a-zA-Z-]+['"]/g) || [];
  for (const x of m) {
    const p = x.slice(1, -1);
    if (!KEEP.includes(p)) left.push(`${f}  ${p}`);
  }
}
console.log(left.length ? `\n⚠️ 残留旧路径 ${left.length} 处：\n` + left.join('\n') : '\n✅ 无残留旧路径');
