// 灵泉浇灌本命神 · 卦象位 / 神像位动画：跨页通道 + 两端接入的断言
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

let n = 0, bad = 0;
function A(cond, msg) {
  n++;
  if (!cond) { bad++; console.log('  ❌ ' + msg); }
}

const m = await import('../src/store/godfx.js');
A(typeof m.setGodFx === 'function', 'godfx.setGodFx 是函数');
A(typeof m.consumeGodFx === 'function', 'godfx.consumeGodFx 是函数');

// 行为：写入后可消费到；消费一次后第二次为空（保证只播一次，不重复）
m.setGodFx({ add: 3, stageUp: false });
const f = m.consumeGodFx();
A(f && f.add === 3, '写入后可消费到 add=3');
A(m.consumeGodFx() === null, '消费一次后第二次为 null（只播一次）');

const home = readFileSync(join(root, 'src/pages/home/home.vue'), 'utf8');
A(home.includes('godfxwrap'), 'home.vue 模板有 godfxwrap 包裹（神像位/卦印位外层）');
A(home.includes('godfx-badge'), 'home.vue 模板有灵泉浮标 godfx-badge');
A(home.includes('fxClass'), 'home.vue 有 fxClass 计算属性（fx-spring / fx-stage）');
A(home.includes('checkGodFx'), 'home.vue 有 checkGodFx 方法');
A(home.includes("import { consumeGodFx } from '../../store/godfx.js'"), 'home.vue import consumeGodFx');

// 2026-09-29 日课抽成组件（course-pane），setGodFx 断言跟到组件上；薄壳页仍存在兜底直连
const course = readFileSync(join(root, 'src/components/course-pane/course-pane.vue'), 'utf8');
A(course.includes("import { setGodFx } from '../../store/godfx.js'"), 'course-pane import setGodFx');
A(course.includes('setGodFx({'), 'course-pane 打完课调用 setGodFx（写入待播放动画）');

console.log('\n===== 灵泉·本命神动画 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
process.exit(bad === 0 ? 0 : 1);
