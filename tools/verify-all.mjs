// verify:all 聚合执行器
//
// 为什么要有它：原来 package.json 里 verify:all 是一条 40 段的 `&&` 长链，
// **只要中间任何一个脚本 exit 非 0，后面全部不执行**。
// 现状 verify-plan21.mjs 有 19 条历史红 → 链子在它那里就断了 →
// 排在后面的 verify-chart / verify-lite / verify-chunk-spec **从来没在 verify:all 里跑过**，
// 这些模块的回归在 verify:all 里是看不见的（2026-11-01 发现）。
//
// 改法：一个脚本一个脚本地跑，**全部跑完再汇总**，谁红、红几条一次列清。
// 自动扫描 tools/verify-*.mjs，以后新增校验脚本不用再改 package.json。
import { readdirSync } from 'fs';
import { spawnSync } from 'child_process';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const here = dirname(fileURLToPath(import.meta.url));
const files = readdirSync(here)
  .filter((f) => /^verify-.+\.mjs$/.test(f) && f !== 'verify-all.mjs')
  .sort();

let pass = 0;
const failed = [];
let redTotal = 0;

console.log('===== verify:all · 共 ' + files.length + ' 个校验脚本，全部跑完后汇总 =====\n');

for (const f of files) {
  const r = spawnSync(process.execPath, [join(here, f)], { encoding: 'utf8', cwd: join(here, '..') });
  const out = (r.stdout || '') + (r.stderr || '');
  const ok = r.status === 0;

  // 取脚本自己的结论行（各家格式不一：=====…===== / 全部通过 ✓（共 N 项）/ 全绿 / 红 N 条）
  const lines = out.split('\n').map((s) => s.trim()).filter(Boolean);
  const summary =
    lines.filter((l) => /=====|通过|全绿|红 \d+ 条|未过/.test(l)).pop() ||
    (ok ? '通过' : '失败（无结论行）');

  // 各家红条写法不一：「红 N 条」「N 条未过」，两种都计
  const m = out.match(/红 (\d+) 条/) || out.match(/(\d+) 条未过/);
  if (m) redTotal += Number(m[1]);

  if (ok) pass++;
  else failed.push(f);

  console.log((ok ? '✅ ' : '❌ ') + f.replace('.mjs', '').padEnd(28) + summary.slice(0, 70));
}

console.log('\n===== 汇总：' + files.length + ' 个脚本 · ✅ 通过 ' + pass + ' · ❌ 失败 ' + failed.length + ' · 红条合计 ' + redTotal + ' =====');
if (failed.length) console.log('失败脚本：' + failed.join(', '));
process.exit(failed.length ? 1 : 0);
