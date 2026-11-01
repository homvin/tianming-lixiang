// 轻趣专区验收：命理知识卡 + 命盘底色卡
// 跑法：node tools/verify-lite.mjs
import { liteChartBase } from '../src/logic/lite.js';
import { LITE_KNOWLEDGE, LITE_TAGS } from '../src/data/lite-knowledge.js';
import { makeScan } from './_ban.mjs';
import { readFileSync, existsSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJ = join(__dirname, '..'); // tools/.. = 项目根

let n = 0, bad = 0;
function ok(cond, msg, extra) {
  n++;
  if (cond) console.log('  ✓ ' + msg);
  else { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }

// 与全站一致的禁用单字（见 tools/_ban.mjs 口径 + verify-liuren-ask 零禁用词）
const BAN_CHARS = ['克', '冲', '凶', '散', '离', '注定', '必定', '一定', '百分百'];

function scanBan(tag, text) {
  const s = String(text || '');
  BAN_CHARS.forEach((c) => {
    ok(s.indexOf(c) < 0, tag + ' · 无禁用字「' + c + '」', s.indexOf(c) >= 0 ? '命中：' + c : '');
  });
  const banScan = makeScan(ok);
  banScan(tag, s);
}

head('命理知识卡 · 结构与合规');
ok(Array.isArray(LITE_KNOWLEDGE) && LITE_KNOWLEDGE.length >= 20, '知识卡数量 >= 20', LITE_KNOWLEDGE.length);
ok(Array.isArray(LITE_TAGS) && LITE_TAGS.length === 4, '分类标签 4 个', LITE_TAGS.join('/'));

const needKeys = ['key', 'tag', 'title', 'plain', 'analogy', 'relate'];
const seenKeys = new Set();
LITE_KNOWLEDGE.forEach((k, i) => {
  const t = '卡[' + i + ':' + (k.key || '?') + ']';
  needKeys.forEach((f) => ok(k[f] != null && String(k[f]).length > 0, t + ' · 字段 ' + f + ' 非空', k[f]));
  ok(LITE_TAGS.indexOf(k.tag) >= 0, t + ' · tag 合法', k.tag);
  ok(!seenKeys.has(k.key), t + ' · key 唯一', k.key);
  seenKeys.add(k.key);
  scanBan(t, [k.title, k.plain, k.analogy, k.relate].join(' '));
});

head('命盘底色卡 · liteChartBase');
// 构造最小可用 chart（覆盖 liteChartBase 所需字段）
const fakeChart = {
  gender: 0,
  dayGan: '甲',
  pillars: [{ key: 'day', gz: ['甲', '子'], nayin: '海中金' }],
  strength: { level: '身弱' },
  yong: { yongWx: '水', xi: ['金'], ji: ['土'] },
  dayun: [{ gz: ['庚', '午'], pre: false }],
  currentIdx: 0,
  dayunQixiang: [{ gz: '庚午', age: '0-9', ss: '平', tone: '平', text: '这步运求稳' }],
  liunian: [{ year: 2026, gz: ['丙', '午'] }],
  liunianNotes: [{ year: 2026, tone: '压', text: '今年收敛' }],
};
const base = liteChartBase(fakeChart);
ok(base && base.dayMaster === '甲', '日主取对', base && base.dayMaster);
ok(base && base.level === '身弱', '身强身弱取对', base && base.level);
ok(base && base.yongWx === '水', '用神取对', base && base.yongWx);
ok(base && base.dayun && base.dayun.gz === '庚午', '当前大运干支取对', base && base.dayun && base.dayun.gz);
ok(base && base.liunian && base.liunian.year === 2026, '今年流年取对', base && base.liunian && base.liunian.year);

head('安全降级');
ok(liteChartBase(null) === null, 'liteChartBase(null) 返回 null');
ok(liteChartBase({}) === null, 'liteChartBase({}) 返回 null');
ok(liteChartBase(undefined) === null, 'liteChartBase(undefined) 返回 null');

head('轻趣对话台 · 真 LLM 接线与合规');
const liteVue = existsSync(join(PROJ, 'src/pkg-lite/pages/lite/lite.vue')) ? readFileSync(join(PROJ, 'src/pkg-lite/pages/lite/lite.vue'), 'utf8') : '';
const cloudPub = existsSync(join(PROJ, 'src/data/cloud-public.js')) ? readFileSync(join(PROJ, 'src/data/cloud-public.js'), 'utf8') : '';
const cloudLlm = existsSync(join(PROJ, 'src/logic/cloud-llm.js')) ? readFileSync(join(PROJ, 'src/logic/cloud-llm.js'), 'utf8') : '';

ok(liteVue.length > 0, 'lite.vue 文件可读', liteVue.length);
ok(liteVue.indexOf('askFree') < 0, 'lite.vue 已不再走规则引擎 askFree');
ok(liteVue.indexOf('streamChat') >= 0 && liteVue.indexOf('ensureCloud') >= 0, 'lite.vue 已接入真 LLM 流式对话');
ok(cloudPub.indexOf('endpoint') >= 0 && cloudPub.indexOf('publishableKey') >= 0 && cloudPub.indexOf('wbpk_') >= 0, 'cloud-public.js 含 endpoint/publishableKey');
ok(cloudLlm.indexOf('ensureCloud') >= 0 && cloudLlm.indexOf('pickModel') >= 0 && cloudLlm.indexOf('streamChat') >= 0, 'cloud-llm.js 封装 ensureCloud/pickModel/streamChat');
ok(cloudLlm.indexOf("import('@tencent-ai/workbuddy-cloud-sdk')") >= 0 || cloudLlm.indexOf("import(\"@tencent-ai/workbuddy-cloud-sdk\")") >= 0, 'cloud-llm.js 动态加载云服务 SDK');
// lite.vue 全文（含小观 system 人设）不得出现禁用单字
scanBan('lite.vue', liteVue);

console.log('\n===== 结果 =====');
console.log((bad === 0 ? '全部通过 ✓' : '有 ' + bad + ' 项未过 ✗') + '（共 ' + n + ' 项）');
process.exit(bad === 0 ? 0 : 1);
