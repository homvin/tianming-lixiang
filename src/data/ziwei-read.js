/* 紫微斗数 · 白话解读（2026-12-02）
 *
 * 口径：只做「结构翻译」，不做断语。原项目断语库未开源，倪师《天纪》原话为
 * CC BY-NC-SA 非商用授权，一律不进产品。这里只用十四主星、十二宫、四化的
 * 通行结构含义，配自己写的大白话——先报坐标（哪宫哪星），再翻人话，
 * 只讲倾向不下断言，不碰健康、婚姻结论与具体事件。
 *
 * 纯函数、零外部依赖：Node 可直接 import 断言，uni-app 两端可用。
 */

// 十四主星：通行结构含义 → 大白话（只讲性情倾向）
const STARS = {
  紫微: '喜欢拿主意、撑大局，不太愿意被人安排；有时端着点。',
  天府: '稳当会守成，喜欢有把握的事，东西也存得住。',
  天相: '厚道讲体面，帮衬稳场的一把好手，不抢风头。',
  天机: '脑子转得快、点子多，想得深也变得快。',
  太阴: '心思细、感受力强，审美和照顾人的本事都在线。',
  天同: '温和随缘、心软，不爱硬碰硬。',
  武曲: '务实认结果，肯下功夫，做实事是一把好手。',
  贪狼: '兴趣广、会来事，学东西杂而快，热闹场里如鱼得水。',
  巨门: '嘴利、爱追问，看问题比别人深一层。',
  廉贞: '性情浓、讲感觉，才气和规矩都看重。',
  七杀: '独立果断，不拖泥带水，敢闯敢拼。',
  破军: '不爱守成，喜欢推倒重来，变动里反而来劲。',
  天梁: '爱操心、讲道理，喜欢当那个拿主张、护着人的人。',
  太阳: '热心外露，爱照拂人，也乐于被看见。',
};

// 常见辅星：只用来补一句味道，不当主角
const AUX = {
  文昌: '学东西快、表达有条理',
  文曲: '感受细、表达有味道',
  左辅: '有人帮衬，也乐于帮人',
  右弼: '配合度高，人缘不差',
  天魁: '容易遇到提携的人',
  天钺: '关键时刻有人搭把手',
  禄存: '会攒、有积蓄意识',
  天马: '闲不住，动起来才有劲',
  火星: '性子急，行动快',
  铃星: '闷着一股劲，做事容易一股脑往前走',
  擎羊: '劲头足、不服输',
  陀罗: '慢工出细活，但容易磨',
  地空: '想法天马行空',
  地劫: '不爱按常理出牌',
};

// 十二宫：宫名 → 这宫说的是生活里哪一块
const SCENES = {
  命宫: '你这人本来的样子',
  身宫: '后天慢慢长成的样子',
  兄弟: '同辈和搭子',
  夫妻: '两个人怎么相处',
  子女: '晚辈和小辈',
  财帛: '钱的事',
  疾厄: '精力和作息',
  迁移: '出门在外',
  仆役: '朋友和搭子',
  官禄: '做事和方向',
  田宅: '住处和家人',
  福德: '心里的松弛感',
};

// 四化：落宫之后的倾向（只讲方向，不讲结果）
const HUA = {
  禄: '比较顺，容易有收获',
  权: '更扛得住，也更有话语权',
  科: '更有条理，名声也好听',
  忌: '多一层牵挂，容易想多',
};

const HUA_KEYS = ['禄', '权', '科', '忌'];

/**
 * 从 computeZiwei 的结果生成白话解读条目。
 * 每条结构：{ k, tag, loc, text } —— 页面先显示 tag/loc（坐标），再显示 text（人话）。
 * 顺序固定：命宫 → 身宫 → 迁移 → 四化落宫 → 当前大限。
 */
export function buildZiweiReading(res) {
  if (!res || !Array.isArray(res.palaces) || !res.palaces.length) return [];
  const byName = {};
  res.palaces.forEach((p) => { if (p && p.name) byName[p.name] = p; });
  const out = [];

  const starLine = (p) => (p ? (p.major || []).filter((s) => STARS[s]) : []);
  const auxLine = (p) => (p ? (p.minor || []).filter((s) => AUX[s]).slice(0, 2) : []);
  const scene = (name) => SCENES[name] || name;

  // ① 命宫底色：主星为主，辅星补一句
  const ming = byName['命宫'];
  if (ming) {
    const majors = starLine(ming);
    const aux = auxLine(ming);
    if (majors.length || aux.length) {
      out.push({
        k: 'ming',
        tag: '命宫底色',
        loc: '命宫 · ' + (majors.length ? majors.join('、') : aux.join('、')),
        text: majors.map((s) => STARS[s]).join('') + (aux.length ? aux.map((s) => AUX[s]).join('；') + '。' : ''),
      });
    }
  }

  // ② 身宫：与命宫同宫时单独说一句「表里一致」，否则落到所在宫的场景
  const shen = res.palaces.find((p) => p && p.isBody);
  if (shen) {
    if (shen.name === '命宫') {
      out.push({ k: 'shen', tag: '身宫同宫', loc: '身宫跟命宫同在' + shen.branch, text: '表里比较一致，不太装，活得挺真。' });
    } else {
      const majors = starLine(shen);
      out.push({
        k: 'shen',
        tag: '身宫',
        loc: '身宫在' + shen.name,
        text: '后天慢慢长成的样子偏向' + scene(shen.name) + '。' + majors.map((s) => STARS[s]).join(''),
      });
    }
  }

  // ③ 迁移宫：有主星才说，讲「出了门」那一面
  const qian = byName['迁移'];
  if (qian) {
    const majors = starLine(qian);
    if (majors.length) {
      out.push({ k: 'qian', tag: '出门在外', loc: '迁移宫 · ' + majors.join('、'), text: '出了门反而更能撑场子。' + majors.map((s) => STARS[s]).join('') });
    }
  }

  // ④ 四化落宫：哪颗星化什么、落在哪一宫
  const landing = (res.siHua && res.siHua.landing) || {};
  HUA_KEYS.forEach((k) => {
    const h = landing[k];
    if (!h || !h.palace || h.palace.indexOf('未见') >= 0) return;
    out.push({
      k: 'hua' + k,
      tag: k === '忌' ? '多留个心' : '出生年四化',
      loc: h.star + '化' + k + '落' + h.palace,
      text: scene(h.palace) + '这块，' + HUA[k] + '。',
    });
  });

  // ⑤ 当前大限：这十年重心；化禄恰落此宫时点一句呼应
  const d = res.currentDaXian;
  if (d) {
    const lu = landing['禄'];
    const echo = lu && lu.palace === d.palace ? '上面那颗化禄正好也落在这儿，两下能对上。' : '';
    out.push({
      k: 'daxian',
      tag: '这十年',
      loc: d.palace + '大限（' + d.from + '–' + d.to + '）',
      text: '重心偏向' + (d.palace === '田宅' ? '安顿下来这件事' : scene(d.palace)) + '。' + echo,
    });
  }

  return out;
}

export const ZIWEI_READ_NOTICE = '以上只讲倾向，不作绝对化推断；同一颗星落在不同宫，说法也会跟着变。';

export { STARS, AUX, SCENES, HUA, HUA_KEYS };
