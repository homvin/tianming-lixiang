// 大六壬课 · 出题引擎（24 课，课 id 13–36）
// ---------------------------------------------------------------------------
// 【为什么单开一个文件】
// quiz-liuren.js 是小六壬 12 课的题工厂（六宫顺数那一套）。大六壬是天地盘/四课/三传/
// 九宗门/天将，题型完全不同，混在一个文件里会让两边都难维护，故另开。
// logic/quiz.js 的 buildPool 对 liuren 课转发到 buildPoolLiuren，再由它按课 id 分派到本文件。
//
// 【铁律 · 与引擎侧同一条】
//   题目答案一律由**引擎或常量表算出**，绝不靠我手算（我手算必错，已多次验证）。
//   凡涉及盘/课/传/将的题，一律调 qiKeDa / tianPan / siKe / sanChuan / tianJiang 取答案。
//
// 【主人红线 · 沿用】
//   测验题必须经过真正推理判断，禁止照搬图表型（读盘即得）。
//   故「寄宫在何支」「某将是第几位」这类纯记忆题只作点缀（压低份量），
//   主力是「给月将+占时，自己排天地盘再取四课/三传/天将」这类要动笔推的题。
//
// 【题池规格】每课 ≥50 题（与小六壬、八字侧一致），去重后不足由通用补足池补。

import {
  ZHI, GAN, ZHI_IDX, GAN_JI, YUE_JIANG, TIAN_JIANG, GUI_REN, WU,
} from '../data/liuren-da-base.js';
import { qiKeDa, tianPan, siKe, sanChuan, tianJiang } from './liuren-da.js';
import { dedupeQLiuren } from './quiz-liuren.js';
import { ZHI_JIANG } from '../data/liuren-da-copy.js';
import { DUANAN_CASES } from '../data/liuren-duanan-cases.js';

/* ---------- 自带工具 ---------- */
function ri(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function rnd(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function mkOpts(pool, ans, n) {
  const o = [ans];
  const p = [];
  (pool || []).forEach((x) => { if (x !== ans && x != null && x !== '' && p.indexOf(x) < 0) p.push(x); });
  let guard = 0;
  while (o.length < n && p.length && guard++ < 200) { const x = rnd(p); if (o.indexOf(x) < 0) o.push(x); }
  return o.sort(() => Math.random() - 0.5);
}
const GAN_CN_WU = { 甲: '木', 乙: '木', 丙: '火', 丁: '火', 戊: '土', 己: '土', 庚: '金', 辛: '金', 壬: '水', 癸: '水' };

/** 九宗门（答案池与判门依据） */
const ZONG_MEN = ['元首', '重审', '知一', '涉害', '遥克', '昴星', '别责', '八专', '伏吟', '返吟'];
/** 遥克的两格、返吟的井栏，皆归入所属之门（九宗门是「门」，蒿矢弹射是门内的两格） */
const YAO_KE_MEN = { 蒿矢: '遥克', 弹射: '遥克', 井栏: '返吟' };
/** 剥掉引擎加的后缀（如「元首（伏吟有克）」→ 元首） */
function baseName(s) {
  const t = String(s || '');
  const i = t.indexOf('（');
  return i >= 0 ? t.slice(0, i) : t;
}

/* ---------- 题工厂 ---------- */
const DA_QF = {
  /** 天地盘：给月将与占时，问地盘某支上临何天盘支（要先自己算 offset） */
  daPan() {
    const yj = ri(0, 11), zs = ri(0, 11), di = ri(0, 11);
    const pan = tianPan(yj, zs);
    const ans = ZHI[pan[di]];
    return {
      q: '以「' + ZHI[yj] + '」将加「' + ZHI[zs] + '」时起天地盘，地盘「' + ZHI[di] + '」上临的是天盘哪一支？',
      opts: mkOpts(ZHI, ans, 4), ans,
      hint: '先算天地盘差：月将减占时，再把这个差加到地盘支上。',
      exp: '天地盘差 = 月将' + ZHI[yj] + ' − 占时' + ZHI[zs] + '，故地盘' + ZHI[di] + '上临天盘' + ans + '。',
    };
  },
  /** 天地盘反推：天盘某支落在地盘何位（验算用） */
  daPanBack() {
    const yj = ri(0, 11), zs = ri(0, 11);
    const pan = tianPan(yj, zs);
    const ti = ri(0, 11);
    const di = pan.indexOf(ti);
    const ans = ZHI[di];
    return {
      q: '以「' + ZHI[yj] + '」将加「' + ZHI[zs] + '」时起天地盘，天盘「' + ZHI[ti] + '」加临在地盘哪一支上？',
      opts: mkOpts(ZHI, ans, 4), ans,
      hint: '天盘顺布，找哪一位加上盘差等于这一支。',
      exp: '盘差既定，天盘' + ZHI[ti] + '落在地盘' + ans + '上。',
    };
  },
  /** 十干寄宫（纯记忆，压低份量） */
  daJiGong() {
    const g = rnd(GAN);
    const ans = ZHI[GAN_JI[g]];
    return {
      q: '十干寄宫：日干「' + g + '」寄在哪一支上？',
      opts: mkOpts(ZHI, ans, 4), ans,
      hint: '「甲课寅兮乙课辰，丙戊课巳不须论……」',
      exp: '「甲课寅兮乙课辰」——' + g + '寄' + ans + '，起四课时第一课就从这里起。',
    };
  },
  /** 第一课（干上神）：寄宫 + 天盘，两步推理 */
  daSiKe1() {
    const gan = rnd(GAN), zhi = rnd(ZHI), yj = ri(0, 11), zs = ri(0, 11);
    const r = qiKeDa({ gan, zhi, yueJiang: yj, zhanShi: zs });
    const ans = r.siKe[0].shang;
    return {
      q: '日干支「' + gan + ZHI[ZHI_IDX[zhi]] + '」，' + ZHI[yj] + '将加' + ZHI[zs] + '时。第一课（干上神）是哪一支？',
      opts: mkOpts(ZHI, ans, 4), ans,
      hint: '先查日干寄宫，再看寄宫上临何天盘支。',
      exp: gan + '寄' + ZHI[GAN_JI[gan]] + '，' + ZHI[GAN_JI[gan]] + '上临天盘' + ans + '，即第一课干上神。',
    };
  },
  /** 第二课（干阴）：第一课之上神 */
  daSiKe2() {
    const gan = rnd(GAN), zhi = rnd(ZHI), yj = ri(0, 11), zs = ri(0, 11);
    const r = qiKeDa({ gan, zhi, yueJiang: yj, zhanShi: zs });
    const ans = r.siKe[1].shang;
    return {
      q: '日干支「' + gan + ZHI[ZHI_IDX[zhi]] + '」，' + ZHI[yj] + '将加' + ZHI[zs] + '时。第二课（干阴）是哪一支？',
      opts: mkOpts(ZHI, ans, 4), ans,
      hint: '第二课就是第一课那个上神，再看它上面临什么。',
      exp: '第一课干上神' + r.siKe[0].shang + '，其上临' + ans + '，即第二课干阴。',
    };
  },
  /** 第三课（支上神） */
  daSiKe3() {
    const gan = rnd(GAN), zhi = rnd(ZHI), yj = ri(0, 11), zs = ri(0, 11);
    const r = qiKeDa({ gan, zhi, yueJiang: yj, zhanShi: zs });
    const ans = r.siKe[2].shang;
    return {
      q: '日干支「' + gan + ZHI[ZHI_IDX[zhi]] + '」，' + ZHI[yj] + '将加' + ZHI[zs] + '时。第三课（支上神）是哪一支？',
      opts: mkOpts(ZHI, ans, 4), ans,
      hint: '日支本身就是地盘的一支，看它上面临什么。',
      exp: '日支' + zhi + '上临天盘' + ans + '，即第三课支上神。',
    };
  },
  /** 第四课（支阴） */
  daSiKe4() {
    const gan = rnd(GAN), zhi = rnd(ZHI), yj = ri(0, 11), zs = ri(0, 11);
    const r = qiKeDa({ gan, zhi, yueJiang: yj, zhanShi: zs });
    const ans = r.siKe[3].shang;
    return {
      q: '日干支「' + gan + ZHI[ZHI_IDX[zhi]] + '」，' + ZHI[yj] + '将加' + ZHI[zs] + '时。第四课（支阴）是哪一支？',
      opts: mkOpts(ZHI, ans, 4), ans,
      hint: '第四课是第三课上神之上神。',
      exp: '第三课支上神' + r.siKe[2].shang + '，其上临' + ans + '，即第四课支阴。',
    };
  },
  /** 月将：中气 → 将名（卷二「十二神释」） */
  daYueJiang() {
    const y = rnd(YUE_JIANG);
    const ans = y.name;
    const pool = YUE_JIANG.map((x) => x.name);
    return {
      q: '「' + y.zhong + '」之后，用哪一月将？',
      opts: mkOpts(pool, ans, 4), ans,
      hint: '月将按中气过宫，一个中气换一将。',
      exp: '「' + y.zhong + '」后月将在' + ZHI[y.zhi] + '，名' + y.name + '。',
    };
  },
  /** 月将：将名 → 地支 */
  daYueJiangZhi() {
    const y = rnd(YUE_JIANG);
    const ans = ZHI[y.zhi];
    return {
      q: '月将「' + y.name + '」加临在地盘哪一支上（即它是哪一支）？',
      opts: mkOpts(ZHI, ans, 4), ans,
      hint: '十二月将各配一支，登明起亥、逆行。',
      exp: y.name + '即' + ans + '将，' + y.zhong + '后当令。',
    };
  },
  /** 盘式：伏吟 / 返吟（月将与占时同宫或相冲） */
  daPanShi() {
    const same = Math.random() < 0.5;
    const zs = ri(0, 11);
    const yj = same ? zs : (zs + 6) % 12;
    const ans = same ? '伏吟' : '返吟';
    return {
      q: '月将「' + ZHI[yj] + '」加占时「' + ZHI[zs] + '」，此课属哪种盘式？',
      opts: mkOpts(['伏吟', '返吟', '八专', '元首'], ans, 4), ans,
      hint: '看月将与占时是同宫还是相冲。',
      exp: same ? '月将与占时同宫，天地盘差为零，为伏吟。' : '月将与占时相冲（差六位），为返吟。',
    };
  },
  /** 三传：给初传，问中传（天盘顺推） */
  daSanChuan() {
    const yj = ri(0, 11), zs = ri(0, 11);
    const pan = tianPan(yj, zs);
    const chu = ri(0, 11);
    const r = sanChuan(chu, pan, 'pan');
    const ans = r.zhongName;
    return {
      q: ZHI[yj] + '将加' + ZHI[zs] + '时，初传为「' + ZHI[chu] + '」，中传是哪一支？',
      opts: mkOpts(ZHI, ans, 4), ans,
      hint: '通例：中传取初传在天盘上的上神。',
      exp: '初传' + ZHI[chu] + '在天盘上临' + ans + '，为中传；末传再取' + r.moName + '。',
    };
  },
  /** 起贵人口诀：日干 + 昼夜 → 贵人所在支 */
  daGuiRen() {
    const g = rnd(GAN);
    const day = Math.random() < 0.5;
    const ans = ZHI[GUI_REN[g][day ? 0 : 1]];
    return {
      q: '日干「' + g + '」，' + (day ? '昼' : '夜') + '占，贵人在哪一支？',
      opts: mkOpts(ZHI, ans, 4), ans,
      hint: '「甲戊庚牛羊，乙己鼠猴乡，丙丁猪鸡位，壬癸兔蛇藏，六辛逢马虎」。',
      exp: g + '日' + (day ? '昼' : '夜') + '贵在' + ans + '。',
    };
  },
  /** 布天将：地盘某支上乘何将（要排贵人 + 判顺逆） */
  daTianJiangBu() {
    const gan = rnd(GAN), zhi = rnd(ZHI), yj = ri(0, 11), zs = ri(0, 11);
    const r = qiKeDa({ gan, zhi, yueJiang: yj, zhanShi: zs });
    const di = ri(0, 11);
    const ans = r.tianJiang.jiang[di];
    return {
      q: '日干「' + gan + '」，' + ZHI[yj] + '将加' + ZHI[zs] + '时。布十二天将后，地盘「' + ZHI[di] + '」上乘的是哪一位？',
      opts: mkOpts(TIAN_JIANG, ans, 4), ans,
      hint: '先定贵人加临何宫，再看临子至巳顺行、临午至亥逆行。',
      exp: '贵人加' + ZHI[r.tianJiang.guiDi] + '（' + (r.tianJiang.shun ? '顺' : '逆') + '行），故地盘' + ZHI[di] + '上乘' + ans + '。',
    };
  },
  /** 旺相休囚死：给季节与五行，问状态（口诀推理） */
  daWangShuai() {
    const SEA = [{ n: '春', w: 0 }, { n: '夏', w: 1 }, { n: '秋', w: 3 }, { n: '冬', w: 4 }, { n: '四季（辰戌丑未月）', w: 2 }];
    const s = rnd(SEA);
    const x = ri(0, 4); // 被问的五行
    const S = s.w;
    const stat = x === S ? '旺'
      : x === (S + 1) % 5 ? '相'
        : x === (S + 4) % 5 ? '休'
          : x === (S + 3) % 5 ? '囚' : '死';
    return {
      q: '「' + s.n + '」之时，「' + WU[x] + '」处于旺相休囚死中的哪一态？',
      opts: mkOpts(['旺', '相', '休', '囚', '死'], stat, 4), stat,
      hint: '当令者旺，旺所生者相，生旺者休，克旺者囚，旺所克者死。',
      exp: s.n + '当令' + WU[S] + '旺，' + WU[x] + '为' + stat + '。',
    };
  },
  /** 五行生克推理：某行克我 / 我克（为断课打底） */
  daShengKe() {
    const a = ri(0, 4), b = ri(0, 4);
    if (a === b) return null;
    const rel = b === (a + 1) % 5 ? a + '生' + b : b === (a + 4) % 5 ? b + '生' + a
      : b === (a + 2) % 5 ? a + '克' + b : b + '克' + a;
    const ans = rel.indexOf('生') >= 0 ? '相生' : '相克';
    return {
      q: '「' + WU[a] + '」与「' + WU[b] + '」之间是什么关系？',
      opts: mkOpts(['相生', '相克', '相比', '相合'], ans, 4), ans,
      hint: '木生火、火生土、土生金、金生水、水生木；隔一位即相克。',
      exp: rel + '，故为' + ans + '。',
    };
  },
  /** 日干五行（打底，控制份量） */
  daGanWu() {
    const g = rnd(GAN);
    const ans = GAN_CN_WU[g];
    return {
      q: '日干「' + g + '」属五行中的哪一行？',
      opts: mkOpts(WU, ans, 4), ans,
      hint: '甲乙木、丙丁火、戊己土、庚辛金、壬癸水。',
      exp: g + '属' + ans + '，判四课上下之克要用它。',
    };
  },
  /** 月将名与地支互训（卷二）：给「某将」问它的别名/次第（理解型，非死表） */
  daJiangName() {
    const i = ri(0, 11);
    const ans = ZHI_JIANG[i] || ZHI[i] + '将';
    return {
      q: '地支「' + ZHI[i] + '」配月将时，称作什么？',
      opts: mkOpts(ZHI.map((_, k) => ZHI_JIANG[k] || (ZHI[k] + '将')), ans, 4), ans,
      hint: '十二月将各有专名：登明、河魁、从魁……',
      exp: ZHI[i] + '配' + ans + '（卷二「十二神释」）。',
    };
  },
  /** 九宗门判门：给全副条件，问此课由哪一门发用（真推理：先看有无克、再看盘式） */
  daKeTi() {
    const gan = rnd(GAN), zhi = rnd(ZHI), yj = ri(0, 11), zs = ri(0, 11);
    const ke = qiKeDa({ gan, zhi, yueJiang: yj, zhanShi: zs });
    if (!ke || !ke.zong || !ke.zong.name) return null;
    const raw = ke.zong.name;
    const nm = YAO_KE_MEN[raw] || baseName(raw);
    if (ZONG_MEN.indexOf(nm) < 0) return null;
    return {
      q: gan + zhi + '日，「' + ZHI[yj] + '」将加「' + ZHI[zs] + '」时，此课按九宗门当由哪一门发用？',
      opts: mkOpts(ZONG_MEN, nm, 4), ans: nm,
      hint: '四课有克先走贼克—比用—涉害；无克先看是不是伏吟、返吟、八专，再看有无遥克。',
      exp: '本课判为「' + nm + '」门：' + (ke.zong.note || '') + (YAO_KE_MEN[raw] ? '（遥克分蒿矢、弹射，此课的初传出自' + raw + '）' : '') + '。',
    };
  },
  /** 读案：给原案条件，问邵彦和此案的初传（原案为准，故多看一步史料） */
  daDuanAnChu() {
    const c = rnd(DUANAN_CASES);
    return {
      q: '《六壬断案》案' + c.no + '：' + c.gan + c.zhi + '日，「' + c.yj + '」将加「' + c.zs + '」时。' +
         '你先自己排一课，再看原案所载的初传是？',
      opts: mkOpts(ZHI, c.chu, 4), ans: c.chu,
      hint: '三传由初传递取：先定发用，才谈得上中末。',
      exp: '案' + c.no + '的三传是' + c.chu + '→' + c.zhong + '→' + c.mo + '（初传' + c.chu + '），原书如此。',
    };
  },
  /** 读案：问末传（须先把初中两传排出来才够得着末传） */
  daDuanAnMo() {
    const c = rnd(DUANAN_CASES);
    return {
      q: '《六壬断案》案' + c.no + '（' + c.gan + c.zhi + '日，' + c.yj + '将' + c.zs + '时），原案的末传是？',
      opts: mkOpts(ZHI, c.mo, 4), ans: c.mo,
      hint: '末传随课体走：通例顺推天盘，伏吟走三刑，别责八专归干上。',
      exp: '案' + c.no + '三传' + c.chu + '→' + c.zhong + '→' + c.mo + '，末传' + c.mo + '。',
    };
  },
  /** 读案：给原案条件，问此案先由九宗门的哪一门入手 */
  daDuanAnZong() {
    const c = rnd(DUANAN_CASES);
    const nm = YAO_KE_MEN[c.zong] || baseName(c.zong);
    if (!nm || ZONG_MEN.indexOf(nm) < 0) return null;
    return {
      q: '《六壬断案》案' + c.no + '（' + c.gan + c.zhi + '日，' + c.yj + '将' + c.zs + '时），' +
         '此课发用先落在九宗门的哪一门？',
      opts: mkOpts(ZONG_MEN, nm, 4), ans: nm,
      hint: '跟着顺序走：有克先看贼克—比用—涉害；无克先看是不是伏吟、返吟、八专，再看遥克、别责、昴星。',
      exp: '案' + c.no + '判入「' + nm + '」门' + (c.zong && c.zong !== nm ? '（此课细目为' + c.zong + '）' : '') +
           '，三传' + c.chu + '→' + c.zhong + '→' + c.mo + '。',
    };
  },
  /** 读案：案卷标了哪些课体名（一课兼数名，看的是同一件事的不同侧面） */
  daDuanAnKeti() {
    const c = rnd(DUANAN_CASES);
    if (!c.keti || !c.keti.length) return null;
    const pool = [];
    DUANAN_CASES.forEach((x) => (x.keti || []).forEach((k) => { if (pool.indexOf(k) < 0) pool.push(k); }));
    const ans = rnd(c.keti);
    return {
      q: '《六壬断案》案' + c.no + '（' + c.gan + c.zhi + '日，' + c.yj + '将' + c.zs + '时）' +
         '原书所标的课体名，下列哪一个是它标过的？',
      opts: mkOpts(pool, ans, 4), ans,
      hint: '课体名是对课式取象的归纳——同一课常兼带数名。',
      exp: '案' + c.no + '原书标为：' + c.keti.join('、') + '。一课兼数名，说的是同一件事的不同侧面。',
    };
  },
};

/** 通用补足池（仍是六壬题，绝不掺八字/小六壬六宫题） */
const DA_FILL = ['daPan', 'daSiKe1', 'daSiKe3', 'daSanChuan', 'daYueJiang', 'daGuiRen', 'daTianJiangBu', 'daWangShuai', 'daPanBack', 'daJiGong'];

function paramQ(key, n) {
  const out = [], seen = {};
  const f = DA_QF[key];
  if (!f) return out;
  let guard = 0;
  while (out.length < n && guard++ < n * 40) {
    let t = null;
    try { t = f(); } catch (e) { t = null; }
    if (!t || !t.q || !t.opts || t.opts.indexOf(t.ans) < 0) continue;
    // 去重键只认题面，不能带 ans —— 2026-10-02 踩的坑：
    // daDuanAnKeti 随机抽案、再从该案多个课体名里随机取一个当答案，
    // 同一案被抽中两次时会产出「题面相同、答案不同」的两道题（案74 曾同时给出渉害/见机），
    // 带 ans 的键判不出重复，两道都进池 —— 学生抽到哪版决定对错。
    const s = t.q;
    if (seen[s]) continue;
    seen[s] = 1; out.push(t);
  }
  return out;
}

/**
 * 大六壬课的组卷：手编题 + 参数化题，去重后 ≥50
 * @param {Object} c 课（含 id / ask / tags）
 */
export function buildPoolLiurenDa(c) {
  const out = (c.ask || []).slice();
  const tags = (c.tags || DA_TAGS[c.id - 13] || DA_TAGS[0]);
  tags.forEach((t) => { out.push.apply(out, paramQ(t[0], t[1])); });
  let pool = dedupeQLiuren(out);
  for (let round = 0; round < 8 && pool.length < 50; round++) {
    DA_FILL.forEach((k) => {
      if (pool.length >= 50) return;
      const have = {};
      pool.forEach((x) => { have[x.q + '||' + x.ans] = 1; });
      paramQ(k, 10).forEach((t) => {
        if (pool.length >= 50) return;
        if (!have[t.q + '||' + t.ans]) { have[t.q + '||' + t.ans] = 1; pool.push(t); }
      });
    });
  }
  return pool;
}

/** 24 课的题工厂配方（索引 = 课 id − 13） */
export const DA_TAGS = [
  [['daPan', 16], ['daPanBack', 14], ['daYueJiang', 12], ['daJiGong', 8]],                       // 13 骨架
  [['daPan', 20], ['daPanBack', 16], ['daPanShi', 8], ['daJiangName', 6]],                        // 14 天地盘
  [['daPan', 14], ['daPanShi', 10], ['daYueJiang', 10], ['daYueJiangZhi', 8], ['daJiGong', 8]],   // 15 占时
  [['daYueJiang', 18], ['daYueJiangZhi', 14], ['daJiangName', 12], ['daPan', 8]],                 // 16 月将（一）
  [['daYueJiang', 16], ['daYueJiangZhi', 14], ['daPan', 12], ['daPanShi', 8]],                    // 17 月将（二）
  [['daJiGong', 18], ['daSiKe1', 18], ['daGanWu', 8], ['daPan', 8]],                              // 18 十干寄宫
  [['daSiKe1', 16], ['daSiKe2', 12], ['daSiKe3', 12], ['daSiKe4', 12]],                           // 19 四课
  [['daSiKe1', 12], ['daSiKe3', 12], ['daPan', 10], ['daShengKe', 10], ['daGanWu', 8]],           // 20 九宗门（上）
  // 堂二（21–28）占位配方，随课程数据落地逐条替换
  [['daPan', 14], ['daSanChuan', 14], ['daSiKe3', 12], ['daPanShi', 10]],
  [['daSanChuan', 20], ['daPan', 14], ['daSiKe1', 12]],
  [['daGuiRen', 18], ['daTianJiangBu', 16], ['daPan', 10], ['daJiGong', 8]],
  [['daTianJiangBu', 20], ['daGuiRen', 14], ['daPan', 10], ['daSanChuan', 8]],
  [['daGuiRen', 20], ['daTianJiangBu', 16], ['daPan', 8], ['daJiangName', 6]],
  [['daWangShuai', 20], ['daShengKe', 14], ['daGanWu', 10], ['daSiKe1', 8]],
  [['daWangShuai', 16], ['daShengKe', 14], ['daGuiRen', 12], ['daPan', 10]],
  [['daSiKe1', 14], ['daSiKe3', 12], ['daSanChuan', 12], ['daTianJiangBu', 12]],
  // 堂三（29–36）：课体判门 + 读邵彦和真案
  [['daKeTi', 18], ['daDuanAnZong', 14], ['daSiKe1', 10], ['daPan', 10]],                         // 29 课体是什么
  [['daKeTi', 18], ['daDuanAnZong', 16], ['daSiKe1', 10], ['daSanChuan', 8]],                     // 30 常见课体（上）
  [['daKeTi', 18], ['daPanShi', 14], ['daDuanAnZong', 12], ['daPan', 8]],                         // 31 常见课体（下）
  [['daDuanAnChu', 20], ['daDuanAnMo', 14], ['daDuanAnKeti', 10], ['daKeTi', 8]],                 // 32 怎么读邵彦和的案
  [['daDuanAnChu', 18], ['daDuanAnZong', 14], ['daSiKe1', 10], ['daGuiRen', 10]],                 // 33 断案拆解（一）
  [['daDuanAnMo', 16], ['daDuanAnChu', 14], ['daTianJiangBu', 12], ['daGuiRen', 10]],             // 34 断案拆解（二）
  [['daKeTi', 16], ['daSanChuan', 14], ['daWangShuai', 12], ['daGuiRen', 10]],                    // 35 毕法赋精选（上）
  [['daKeTi', 16], ['daDuanAnChu', 14], ['daDuanAnZong', 12], ['daTianJiangBu', 10]],             // 36 综合断一课
];

export { DA_QF, paramQ as paramQDa };
export default { buildPoolLiurenDa, DA_QF, DA_TAGS };
