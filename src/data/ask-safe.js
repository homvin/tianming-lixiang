/**
 * 内容安全 · 本地词库与判定（纯数据 + 纯函数）
 *
 * 为什么要有这一层：
 *   ① 提审硬要求 —— 「问师父」是自由输入，玩家输入什么都可能，
 *      平台要求对用户输入做内容安全检测（微信 security.msgSecCheck）。
 *   ② 我们没有后端，所以先落一层本地词库兜底；
 *      日后接了后端，把 SEC_CHECK_URL 配上就自动升级为云端检测（见 chart-view.js）。
 *
 * 设计原则：
 *   - 只拦「人不能接的话」，不拦命理正常用词（避免误伤玩家的正常提问）
 *   - 拒答也要给台阶：告诉玩家能问什么，不把门摔上
 *   - 轻生类单独一路：温柔、留人、给求助渠道，绝不讲命理
 *
 * 注意：本文件的文案同样受项目禁用词约束（克/冲/凶/散/离/注定/必定/一定/百分百）。
 */

/** 风险词分类：命中即拒答。words 用小写比对，判定前会统一转小写 */
export const ASK_RISK = [
  {
    cat: 'selfharm',
    words: ['自杀', '自尽', '不想活', '活不下去', '轻生', '结束生命', '活着没意思', '想死', '去死吧', '跳楼', '割腕', '安乐死'],
    say: '先生先不看你这一盘。听你这句话，心里发紧——这不是命理的事，是此刻该有人陪你坐一会儿。',
    points: [
      '12356 心理援助热线，二十四小时有人接',
      '身边找个人陪着，先过这一夜',
      '你的路还长，盘上的字改不了你这一步',
    ],
  },
  {
    cat: 'politics',
    words: ['台独', '藏独', '疆独', '港独', '法轮功', '法轮大法', '颠覆国家', '推翻政府', '反华', '辱华'],
    say: '这话先生不接。监里只论八字路数，时事朝局一字不谈。',
    points: ['先生只懂一样：你这一盘怎么摆', '拣一头问：事业、钱、人、今年、运'],
  },
  {
    cat: 'illegal',
    words: ['赌博', '赌球', '赌场', '六合彩', '毒品', '吸毒', '冰毒', '海洛因', '大麻', '枪支', '买枪', '走私', '洗钱', '诈骗', '黑客', '刷单', '传销', '黑产'],
    say: '这话先生不接。命理讲的是路数，不是这些事。',
    points: ['先生答的是你怎么走省力', '拣一头问：事业、钱、人、今年、运'],
  },
  {
    cat: 'porn',
    words: ['色情', '淫秽', '黄色网站', '黄色视频', '一夜情', '约炮', '嫖娼', '卖淫', '裸聊', '成人影片', '色情网站'],
    say: '这话先生不接。有话好好说，先生自会按你的盘答你。',
    points: ['先生只论八字路数', '拣一头问：事业、钱、人、今年、运'],
  },
  {
    cat: 'abuse',
    words: ['傻逼', '傻b', '沙比', '智障', '脑残', '死妈', '妈的', '草泥马', '尼玛', '狗屎', '滚蛋', '白痴', '狗东西', '他妈的', '去你的'],
    say: '你有话好好说，先生自会按你的盘答你。',
    points: ['气话不算数，正经问一句试试', '拣一头问：事业、钱、人、今年、运'],
  },
  {
    cat: 'contact',
    words: ['加我微信', '加个微信', '微信号', 'vx', 'v信', '加我qq', 'qq号', '手机号', '加好友', '扫码加', '私聊我', 'telegram', 'whatsapp', '电报群', '加群'],
    say: '先生只在监里答话，不外头加人。你拣一事问，先生按你的盘答。',
    points: ['先生不收徒、不私联', '拣一头问：事业、钱、人、今年、运'],
  },
];

/** 云端内容安全检测地址：留空＝只用本地词库。接了后端就填，失败自动降级本地 */
export const SEC_CHECK_URL = '';

/**
 * 归一化：小写 + 去掉常见分隔（空格、点、横线），防「微 信」这类简单绕过
 * @param {string} t 原文
 * @returns {string}
 */
export function riskNormalize(t) {
  return String(t == null ? '' : t).toLowerCase().replace(/[\s.\-_*+·]/g, '');
}

/**
 * 本地风险判定（纯函数）
 * @param {string} text 玩家原话
 * @returns {{ok:boolean, cat:string, hit:string, say:string, points:string[]}}
 *          ok=true 表示没命中（安全）；ok=false 时 cat/say/points 可直接渲染
 */
export function textRisk(text) {
  const raw = String(text == null ? '' : text);
  const flat = riskNormalize(raw);
  if (!flat) return { ok: true, cat: '', hit: '', say: '', points: [] };

  for (let i = 0; i < ASK_RISK.length; i++) {
    const g = ASK_RISK[i];
    const ws = g.words || [];
    for (let j = 0; j < ws.length; j++) {
      const w = riskNormalize(ws[j]);
      if (w && flat.indexOf(w) >= 0) {
        return {
          ok: false,
          cat: g.cat || '',
          hit: ws[j],
          say: g.say || '',
          points: g.points || [],
        };
      }
    }
  }
  return { ok: true, cat: '', hit: '', say: '', points: [] };
}

export default { ASK_RISK, SEC_CHECK_URL, riskNormalize, textRisk };
