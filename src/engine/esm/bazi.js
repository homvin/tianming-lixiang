// ⚠️ 自动生成：由 tools/build-engine.mjs 从 ../bazi.js 转为 ESM
// ⚠️ 自动生成，请勿手改。源文件：../chart.js（由 build-mp.mjs 转译）
// 纯计算内核：零 DOM 依赖，可在 微信小程序 / Node / uni-app / Taro 中直接 require
// 八字小白版 v1.1 —— 严谨立盘逻辑（无 DOM），浏览器与 Node 均可运行
import { Solar, Lunar } from './lunar.js';
const GAN = '甲乙丙丁戊己庚辛壬癸';
const ZHI = '子丑寅卯辰巳午未申酉戌亥';
const GAN5 = {甲:'木',乙:'木',丙:'火',丁:'火',戊:'土',己:'土',庚:'金',辛:'金',壬:'水',癸:'水'};
const ZHI5 = {寅:'木',卯:'木',巳:'火',午:'火',申:'金',酉:'金',亥:'水',子:'水',辰:'土',戌:'土',丑:'土',未:'土'};

const TEN_JIE = ['立春','惊蛰','清明','立夏','芒种','小暑','立秋','白露','寒露','立冬','大雪','小寒'];

const SHICHEN_NAME = (h) => {
  if (h === 23 || h === 0) return '子时';
  if (h >= 1 && h < 3) return '丑时';
  if (h >= 3 && h < 5) return '寅时';
  if (h >= 5 && h < 7) return '卯时';
  if (h >= 7 && h < 9) return '辰时';
  if (h >= 9 && h < 11) return '巳时';
  if (h >= 11 && h < 13) return '午时';
  if (h >= 13 && h < 15) return '未时';
  if (h >= 15 && h < 17) return '申时';
  if (h >= 17 && h < 19) return '酉时';
  if (h >= 19 && h < 21) return '戌时';
  return '亥时';
};

const NAYIN = ['海中金','炉中火','大林木','路旁土','剑锋金','山头火','涧下水','城头土','白蜡金','杨柳木',
'泉中水','屋上土','霹雳火','松柏木','长流水','沙中金','山下火','平地木','壁上土','金箔金',
'覆灯火','天河水','大驿土','钗钏金','桑柘木','大溪水','沙中土','天上火','石榴木','大海水'];

function nayinOf(gz) {
  const g = GAN.indexOf(gz[0]), z = ZHI.indexOf(gz[1]);
  for (let i = 0; i < 60; i++) if (i % 10 === g && i % 12 === z) return NAYIN[Math.floor(i / 2)];
  return '';
}

// ===== v2.1 专业排盘：十二长生 / 十神 / 神煞 / 人元司令 / 命卦 =====
const STAGE12 = ['长生', '沐浴', '冠带', '临官', '帝旺', '衰', '病', '死', '墓', '绝', '胎', '养'];
const CS_ORDER = {
  甲: '亥子丑寅卯辰巳午未申酉戌', 乙: '午巳辰卯寅丑子亥戌酉申未',
  丙: '寅卯辰巳午未申酉戌亥子丑', 戊: '寅卯辰巳午未申酉戌亥子丑',
  丁: '酉申未午巳辰卯寅丑子亥戌', 己: '酉申未午巳辰卯寅丑子亥戌',
  庚: '巳午未申酉戌亥子丑寅卯辰', 辛: '子亥戌酉申未午巳辰卯寅丑',
  壬: '申酉戌亥子丑寅卯辰巳午未', 癸: '卯寅丑子亥戌酉申未午巳辰',
};
function diShi(gan, zhi) {
  const ord = CS_ORDER[gan];
  if (!ord) return '';
  const i = ord.indexOf(zhi);
  return i < 0 ? '' : STAGE12[i];
}

function ganShiShen(dm, g) {
  if (g === dm) return '比肩';
  const sameYY = (GAN.indexOf(dm) % 2) === (GAN.indexOf(g) % 2);
  const m5 = GAN5[dm], g5 = GAN5[g];
  if (g5 === m5) return sameYY ? '比肩' : '劫财';
  if (g5 === woSheng(m5)) return sameYY ? '食神' : '伤官';
  if (g5 === woKe(m5)) return sameYY ? '偏财' : '正财';
  if (g5 === keWo(m5)) return sameYY ? '七杀' : '正官';
  return sameYY ? '偏印' : '正印';
}
function zhiShiShen(dm, z) { return ganShiShen(dm, ZHI_HIDE[z][0]); }

const SANHE = { 申: '申子辰', 子: '申子辰', 辰: '申子辰', 寅: '寅午戌', 午: '寅午戌', 戌: '寅午戌', 巳: '巳酉丑', 酉: '巳酉丑', 丑: '巳酉丑', 亥: '亥卯未', 卯: '亥卯未', 未: '亥卯未' };
const HE_ITEM = {
  '申子辰': { 驿马: '寅', 桃花: '酉', 华盖: '辰', 劫煞: '巳' },
  '寅午戌': { 驿马: '申', 桃花: '卯', 华盖: '戌', 劫煞: '亥' },
  '巳酉丑': { 驿马: '亥', 桃花: '午', 华盖: '丑', 劫煞: '寅' },
  '亥卯未': { 驿马: '巳', 桃花: '子', 华盖: '未', 劫煞: '申' },
};
const TIAN_YI = { 甲: ['丑', '未'], 戊: ['丑', '未'], 庚: ['丑', '未'], 乙: ['子', '申'], 己: ['子', '申'], 丙: ['亥', '酉'], 丁: ['亥', '酉'], 壬: ['巳', '卯'], 癸: ['巳', '卯'], 辛: ['午', '寅'] };
const TAI_JI = { 甲: ['子', '午'], 乙: ['子', '午'], 丙: ['卯', '酉'], 丁: ['卯', '酉'], 戊: ['辰', '戌', '丑', '未'], 己: ['辰', '戌', '丑', '未'], 庚: ['寅', '亥'], 辛: ['寅', '亥'], 壬: ['巳', '申'], 癸: ['巳', '申'] };
const WEN_CHANG = { 甲: '巳', 乙: '午', 丙: '申', 戊: '申', 丁: '酉', 己: '酉', 庚: '亥', 辛: '子', 壬: '寅', 癸: '卯' };
const LU_SHEN = { 甲: '寅', 乙: '卯', 丙: '巳', 戊: '巳', 丁: '午', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' };
const YANG_REN = { 甲: '卯', 乙: '辰', 丙: '午', 丁: '未', 戊: '午', 己: '未', 庚: '酉', 辛: '戌', 壬: '子', 癸: '丑' };
const JIN_YU = { 甲: '辰', 乙: '巳', 丙: '未', 丁: '申', 戊: '未', 己: '申', 庚: '戌', 辛: '亥', 壬: '丑', 癸: '寅' };
const GUO_YIN = { 甲: '戌', 乙: '亥', 丙: '丑', 丁: '寅', 戊: '丑', 己: '寅', 庚: '辰', 辛: '巳', 壬: '未', 癸: '申' };
const LIU_XIA = { 甲: '酉', 乙: '戌', 丙: '未', 丁: '申', 戊: '巳', 己: '午', 庚: '辰', 辛: '卯', 壬: '亥', 癸: '申' };
const HONG_LUAN = ['卯', '寅', '丑', '子', '亥', '戌', '酉', '申', '未', '午', '巳', '辰']; // 按年支索引：子卯 丑寅…
const GU_GUA = ['寅戌', '寅戌', '巳丑', '巳丑', '巳丑', '申辰', '申辰', '申辰', '亥未', '亥未', '亥未', '寅戌']; // 孤辰/寡宿 按年支
const TIAN_DE = { 寅: '丁', 卯: '申', 辰: '壬', 巳: '辛', 午: '亥', 未: '甲', 申: '癸', 酉: '寅', 戌: '丙', 亥: '乙', 子: '巳', 丑: '庚' };
const YUE_DE = { '寅午戌': '丙', '申子辰': '壬', '巳酉丑': '庚', '亥卯未': '甲' };
const DE_HE = { 甲: '己', 乙: '庚', 丙: '辛', 丁: '壬', 戊: '癸', 己: '甲', 庚: '乙', 辛: '丙', 壬: '丁', 癸: '戊' };

// —— v2.3 神煞扩充 ——
const DUI_CHONG = { 子: '午', 午: '子', 丑: '未', 未: '丑', 寅: '申', 申: '寅', 卯: '酉', 酉: '卯', 辰: '戌', 戌: '辰', 巳: '亥', 亥: '巳' };
const JIANG_XING = { 申: '子', 子: '子', 辰: '子', 寅: '午', 午: '午', 戌: '午', 巳: '酉', 酉: '酉', 丑: '酉', 亥: '卯', 卯: '卯', 未: '卯' };
const ZAI_SHA = { 申: '午', 子: '午', 辰: '午', 寅: '子', 午: '子', 戌: '子', 巳: '卯', 酉: '卯', 丑: '卯', 亥: '酉', 卯: '酉', 未: '酉' };
const WANG_SHEN = { 申: '亥', 子: '亥', 辰: '亥', 寅: '巳', 午: '巳', 戌: '巳', 巳: '申', 酉: '申', 丑: '申', 亥: '寅', 卯: '寅', 未: '寅' };
const TIAN_SHA = { 申: '未', 子: '未', 辰: '未', 寅: '丑', 午: '丑', 戌: '丑', 巳: '辰', 酉: '辰', 丑: '辰', 亥: '戌', 卯: '戌', 未: '戌' };
const HONG_YAN = { 甲: '午', 乙: '申', 丙: '寅', 丁: '未', 戊: '辰', 己: '辰', 庚: '戌', 辛: '酉', 壬: '子', 癸: '申' };
const FU_XING = { 甲: ['寅', '子'], 乙: ['丑'], 丙: ['寅', '子'], 丁: ['亥'], 戊: ['申'], 己: ['未'], 庚: ['午'], 辛: ['巳'], 壬: ['辰'], 癸: ['卯'] };
const DE_XIU = { '寅午戌': ['丙', '丁', '戊', '癸'], '巳酉丑': ['庚', '辛', '甲', '己'], '申子辰': ['壬', '癸', '戊', '己'], '亥卯未': ['甲', '乙', '丁', '己'] };
const TIAN_SHE = { 春: '戊寅', 夏: '甲午', 秋: '戊申', 冬: '甲子' };
const KUI_GANG = ['庚辰', '庚戌', '壬辰', '戊戌'];
const SHI_E = ['甲辰', '乙巳', '壬申', '丙申', '丁亥', '庚辰', '戊戌', '癸亥', '辛巳', '己丑'];
const YIN_CHA = ['丙子', '丁丑', '戊寅', '辛卯', '壬辰', '癸巳', '丙午', '丁未', '戊申', '辛酉', '壬戌', '癸亥'];
const GU_LUAN = ['乙巳', '丁巳', '辛亥', '戊申', '甲寅', '丙午', '戊午', '壬子'];
const LIU_XIU_DAY = ['丙午', '丁未', '戊子', '戊午', '己丑', '己未'];
const SHI_LING_DAY = ['甲辰', '乙亥', '丙辰', '丁酉', '戊午', '庚戌', '庚寅', '辛亥', '壬寅', '癸未'];
const JIN_SHEN = ['乙丑', '己巳', '癸酉'];
function seasonOf(monthZhi) {
  if (['寅', '卯', '辰'].includes(monthZhi)) return '春';
  if (['巳', '午', '未'].includes(monthZhi)) return '夏';
  if (['申', '酉', '戌'].includes(monthZhi)) return '秋';
  return '冬';
}

// 各柱神煞（返回与 pillars 等长的名字数组）
function shaOfPillars(pillars, ctx) {
  const { dayGan, yearGan, yearZhi, monthZhi, dayZhi } = ctx;
  const mark = pillars.map(() => new Set());
  const byZhi = (name, zhi) => pillars.forEach((p, i) => { if (p.gz[1] === zhi) mark[i].add(name); });
  for (const g of [...new Set([dayGan, yearGan])]) for (const z of TIAN_YI[g]) byZhi('天乙贵人', z);
  for (const z of TAI_JI[dayGan]) byZhi('太极贵人', z);
  byZhi('文昌', WEN_CHANG[dayGan]);
  byZhi('禄神', LU_SHEN[dayGan]);
  byZhi('羊刃', YANG_REN[dayGan]);
  byZhi('金舆', JIN_YU[dayGan]);
  byZhi('国印贵人', GUO_YIN[dayGan]);
  byZhi('流霞', LIU_XIA[dayGan]);
  for (const z of [...new Set([yearZhi, dayZhi])]) {
    const it = HE_ITEM[SANHE[z]];
    for (const k of ['驿马', '桃花', '华盖', '劫煞']) byZhi(k, it[k]);
  }
  const yIdx = ZHI.indexOf(yearZhi);
  byZhi('红鸾', HONG_LUAN[yIdx]);
  const gg = GU_GUA[yIdx];
  byZhi('孤辰', gg[0]); byZhi('寡宿', gg[1]);
  byZhi('天医', ZHI[(ZHI.indexOf(monthZhi) + 11) % 12]);
  const yd = YUE_DE[SANHE[monthZhi]], ydHe = DE_HE[yd];
  const td = TIAN_DE[monthZhi], tdHe = GAN.includes(td) ? DE_HE[td] : null;
  pillars.forEach((p, i) => {
    if (p.gz[0] === yd) mark[i].add('月德');
    if (p.gz[0] === ydHe) mark[i].add('月德合');
    if (p.gz[0] === td || p.gz[1] === td) mark[i].add('天德');
    if (tdHe && p.gz[0] === tdHe) mark[i].add('天德合');
  });
  // —— v2.3 扩充神煞 ——
  for (const z of [...new Set([yearZhi, dayZhi])]) {
    byZhi('将星', JIANG_XING[z]);
    byZhi('灾煞', ZAI_SHA[z]);
    byZhi('亡神', WANG_SHEN[z]);
    byZhi('天煞', TIAN_SHA[z]);
  }
  byZhi('天喜', DUI_CHONG[HONG_LUAN[yIdx]]);
  byZhi('红艳', HONG_YAN[dayGan]);
  for (const g of [...new Set([dayGan, yearGan])]) for (const z of FU_XING[g]) byZhi('福星贵人', z);
  const dx = DE_XIU[SANHE[monthZhi]];
  pillars.forEach((p, i) => { if (dx.includes(p.gz[0])) mark[i].add('德秀贵人'); });
  // 日柱特型神煞
  const dgzStr = pillars[2].gz[0] + pillars[2].gz[1];
  if (TIAN_SHE[seasonOf(monthZhi)] === dgzStr) mark[2].add('天赦');
  if (KUI_GANG.includes(dgzStr)) mark[2].add('魁罡');
  if (SHI_E.includes(dgzStr)) mark[2].add('十恶大败');
  if (YIN_CHA.includes(dgzStr)) mark[2].add('阴差阳错');
  if (GU_LUAN.includes(dgzStr)) mark[2].add('孤鸾煞');
  if (LIU_XIU_DAY.includes(dgzStr)) mark[2].add('六秀日');
  if (SHI_LING_DAY.includes(dgzStr)) mark[2].add('十灵日');
  // 金神（时柱）
  if (pillars.length > 3 && JIN_SHEN.includes(pillars[3].gz[0] + pillars[3].gz[1])) mark[3].add('金神');
  return mark.map((s) => [...s]);
}

// —— 五行旺相休囚死（以月令为旺，问真"金旺水相土休火囚木死"同口径）——
function wxStateOf(monthZhi) {
  const s5 = ZHI5[monthZhi];
  const rank = { 旺: 0, 相: 1, 休: 2, 囚: 3, 死: 4 };
  const list = ['木', '火', '土', '金', '水'].map((w) => {
    let st;
    if (w === s5) st = '旺';            // 当令者旺
    else if (woSheng(s5) === w) st = '相'; // 令所生者相
    else if (shengWo(s5) === w) st = '休'; // 生令者休
    else if (woKe(w) === s5) st = '囚';    // 克令者囚
    else st = '死';                        // 令所克者死
    return { wx: w, state: st, rank: rank[st] };
  });
  list.sort((a, b) => a.rank - b.rank);
  return list;
}

// —— 单柱神煞（大运/流年用）：与原局交互的通行口径子集（日柱特型不查）——
function shaOfSingle(gz, ctx) {
  const { dayGan, yearGan, yearZhi, monthZhi, dayZhi } = ctx;
  const g = gz[0], z = gz[1];
  const out = new Set();
  for (const dg of [...new Set([dayGan, yearGan])]) {
    if (TIAN_YI[dg].includes(z)) out.add('天乙贵人');
    if (FU_XING[dg].includes(z)) out.add('福星贵人');
  }
  if (TAI_JI[dayGan].includes(z)) out.add('太极贵人');
  if (WEN_CHANG[dayGan] === z) out.add('文昌');
  if (LU_SHEN[dayGan] === z) out.add('禄神');
  if (YANG_REN[dayGan] === z) out.add('羊刃');
  if (JIN_YU[dayGan] === z) out.add('金舆');
  if (GUO_YIN[dayGan] === z) out.add('国印贵人');
  if (LIU_XIA[dayGan] === z) out.add('流霞');
  if (HONG_YAN[dayGan] === z) out.add('红艳');
  for (const yz of [...new Set([yearZhi, dayZhi])]) {
    const it = HE_ITEM[SANHE[yz]];
    for (const k of ['驿马', '桃花', '华盖', '劫煞']) if (it[k] === z) out.add(k);
    if (JIANG_XING[yz] === z) out.add('将星');
    if (ZAI_SHA[yz] === z) out.add('灾煞');
    if (WANG_SHEN[yz] === z) out.add('亡神');
  }
  const yIdx = ZHI.indexOf(yearZhi);
  if (HONG_LUAN[yIdx] === z) out.add('红鸾');
  if (DUI_CHONG[HONG_LUAN[yIdx]] === z) out.add('天喜');
  const gg = GU_GUA[yIdx];
  if (gg[0] === z) out.add('孤辰');
  if (gg[1] === z) out.add('寡宿');
  if (ZHI[(ZHI.indexOf(monthZhi) + 11) % 12] === z) out.add('天医');
  const yd = YUE_DE[SANHE[monthZhi]];
  if (g === yd) out.add('月德');
  if (g === DE_HE[yd]) out.add('月德合');
  const td = TIAN_DE[monthZhi];
  if (g === td || z === td) out.add('天德');
  const tdHe = GAN.includes(td) ? DE_HE[td] : null;
  if (tdHe && g === tdHe) out.add('天德合');
  if (DE_XIU[SANHE[monthZhi]].includes(g)) out.add('德秀贵人');
  return [...out];
}

// —— 岁运 × 原局 关系汇总（问真式一行流：合/冲/刑/害/破/克，通行口径）——
function suiYunRel(gzList, pillars) {
  const gans = pillars.map((p) => p.gz[0]);
  const zhis = pillars.map((p) => p.gz[1]);
  const gan = [], zhi = [];
  for (const gz of gzList) {
    if (!gz) continue;
    for (let i = 0; i < gans.length; i++) {
      const a = gz[0], b = gans[i];
      if (a === b) continue;
      if (GAN_HE_PAIR[a + b]) gan.push(a + b + GAN_HE_PAIR[a + b]);
      else if (GAN_HE_PAIR[b + a]) gan.push(b + a + GAN_HE_PAIR[b + a]);
      else if (GAN_CHONG_PAIR[a + b] || GAN_CHONG_PAIR[b + a]) gan.push(a + b + '相冲');
      else if (woKe(GAN5[a]) === GAN5[b]) gan.push(a + b + '相克');
      else if (woKe(GAN5[b]) === GAN5[a]) gan.push(b + a + '相克');
    }
    for (let i = 0; i < zhis.length; i++) {
      const a = gz[1], b = zhis[i];
      if (a === b) continue;
      if (LIU_HE_HUA[a + b]) zhi.push(a + b + LIU_HE_HUA[a + b]);
      else if (LIU_HE_HUA[b + a]) zhi.push(b + a + LIU_HE_HUA[b + a]);
      else if (DUI_CHONG[a] === b) zhi.push(a + b + '相冲');
      else if (ZHI_XING[a] === b || ZHI_XING[b] === a) zhi.push(a + b + '相刑');
      else if (ZHI_HAI_PAIR[a] === b) zhi.push(a + b + '相害');
      else if (ZHI_PO_PAIR[a] === b) zhi.push(a + b + '相破');
    }
  }
  return { gan: [...new Set(gan)], zhi: [...new Set(zhi)] };
}

// —— v2.3 干支关系（合冲刑害破 + 生克）——
const GAN_HE_PAIR = { '甲己': '合土', '乙庚': '合金', '丙辛': '合水', '丁壬': '合木', '戊癸': '合火' };
const GAN_CHONG_PAIR = { '甲庚': 1, '乙辛': 1, '丙壬': 1, '丁癸': 1 };
const LIU_HE_HUA = { '子丑': '合土', '寅亥': '合木', '卯戌': '合火', '辰酉': '合金', '巳申': '合水', '午未': '六合' };
const SANHE_GROUPS = [['申', '子', '辰', '水'], ['亥', '卯', '未', '木'], ['寅', '午', '戌', '火'], ['巳', '酉', '丑', '金']];
const ZHI_XING = { 子: '卯', 卯: '子', 寅: '巳', 巳: '申', 申: '寅', 丑: '戌', 戌: '未', 未: '丑', 辰: '辰', 午: '午', 酉: '酉', 亥: '亥' };
const ZHI_HAI_PAIR = { 子: '未', 未: '子', 丑: '午', 午: '丑', 寅: '巳', 巳: '寅', 卯: '辰', 辰: '卯', 申: '亥', 亥: '申', 酉: '戌', 戌: '酉' };
const ZHI_PO_PAIR = { 子: '酉', 酉: '子', 丑: '辰', 辰: '丑', 寅: '亥', 亥: '寅', 卯: '午', 午: '卯', 巳: '申', 申: '巳', 戌: '未', 未: '戌' };
const REL_ORDER = { 合: 0, 冲: 1, 刑: 2, 害: 3, 破: 4, 生: 5, 克: 6 };

function relationsOf(pillars) {
  const rel = [];
  const seen = new Set();
  const push = (type, name, parts, note) => {
    const key = type + '|' + name + '|' + parts;
    if (seen.has(key)) return;
    seen.add(key);
    rel.push({ type, name, parts, note });
  };
  const gans = pillars.map((p) => p.gz[0]);
  const zhis = pillars.map((p) => p.gz[1]);
  const shengTxt = (x, y) => x + '(' + GAN5[x] + ')生' + y + '(' + GAN5[y] + ')';
  // 天干两两：合 / 冲 / 生 / 克
  for (let i = 0; i < gans.length; i++) for (let j = i + 1; j < gans.length; j++) {
    const a = gans[i], b = gans[j];
    const k1 = a + b, k2 = b + a;
    const loc = pillars[i].label + '干 ↔ ' + pillars[j].label + '干';
    if (GAN_HE_PAIR[k1] || GAN_HE_PAIR[k2]) {
      const nm = GAN_HE_PAIR[k1] ? a + b : b + a;
      push('合', nm + GAN_HE_PAIR[nm], loc, '天干相合：默契好、互相牵引，合出的五行会增强这股气场。');
    } else if (GAN_CHONG_PAIR[k1] || GAN_CHONG_PAIR[k2]) {
      push('冲', a + b + '相冲', loc, '天干相冲：两个方向来回拉扯，相关领域容易摇摆、要做取舍。');
    } else {
      const a5 = GAN5[a], b5 = GAN5[b];
      if (a5 === b5) continue;
      if (woSheng(a5) === b5) push('生', shengTxt(a, b), loc, '相生：前者滋养后者，能量顺势输送。');
      else if (woSheng(b5) === a5) push('生', shengTxt(b, a), loc, '相生：前者滋养后者，能量顺势输送。');
      else if (woKe(a5) === b5) push('克', a + '(' + a5 + ')克' + b + '(' + b5 + ')', loc, '相克：前者压制后者，相关主题会有压力与管束。');
      else if (woKe(b5) === a5) push('克', b + '(' + b5 + ')克' + a + '(' + a5 + ')', loc, '相克：前者压制后者，相关主题会有压力与管束。');
    }
  }
  // 地支三合局（三字全）
  for (const [z1, z2, z3, wx] of SANHE_GROUPS) {
    if ([z1, z2, z3].every((z) => zhis.includes(z))) {
      const locs = [z1, z2, z3].map((z) => pillars[zhis.indexOf(z)].label + '支·' + z).join('、');
      push('合', z1 + z2 + z3 + '三合' + wx + '局', locs, '三字成局：' + wx + '的气场在这几个位置连成一气，力量集中。');
    }
  }
  // 地支两两：六合 / 冲 / 刑 / 害 / 破 / 生 / 克
  for (let i = 0; i < zhis.length; i++) for (let j = i + 1; j < zhis.length; j++) {
    const a = zhis[i], b = zhis[j];
    const k1 = a + b, k2 = b + a;
    const loc = pillars[i].label + '支 ↔ ' + pillars[j].label + '支';
    if (a === b && ZHI_XING[a] === a) {
      push('刑', a + a + '自刑', loc, '自刑：同类相伴、容易自我较劲——别太跟自己过不去。');
      continue;
    }
    if (LIU_HE_HUA[k1] || LIU_HE_HUA[k2]) {
      const nm = LIU_HE_HUA[k1] ? k1 : k2;
      push('合', nm + LIU_HE_HUA[nm], loc, '六合：关系融洽、互相牵引，合化出的五行也会被加强。');
    } else if (DUI_CHONG[a] === b) {
      push('冲', a + b + '相冲', loc, '六冲：方向相反、张力明显——对应领域容易有变动与起伏，也藏着转机。');
    } else if (ZHI_XING[a] === b || ZHI_XING[b] === a) {
      push('刑', a + b + '相刑', loc, '相刑：反复磨合、容易内耗，相关事情急不来，多给点耐心。');
    } else if (ZHI_HAI_PAIR[a] === b) {
      push('害', a + b + '相害', loc, '相害：暗中的小别扭——合作与亲近关系里多留意沟通。');
    } else if (ZHI_PO_PAIR[a] === b) {
      push('破', a + b + '相破', loc, '相破：小磕碰、好事多磨——流程细节多确认。');
    } else {
      const a5 = ZHI5[a], b5 = ZHI5[b];
      if (a5 === b5) continue;
      if (woSheng(a5) === b5) push('生', a + '(' + a5 + ')生' + b + '(' + b5 + ')', loc, '相生：前者滋养后者。');
      else if (woSheng(b5) === a5) push('生', b + '(' + b5 + ')生' + a + '(' + a5 + ')', loc, '相生：前者滋养后者。');
      else if (woKe(a5) === b5) push('克', a + '(' + a5 + ')克' + b + '(' + b5 + ')', loc, '相克：前者压制后者，相关主题有张力。');
      else if (woKe(b5) === a5) push('克', b + '(' + b5 + ')克' + a + '(' + a5 + ')', loc, '相克：前者压制后者，相关主题有张力。');
    }
  }
  rel.sort((x, y) => REL_ORDER[x.type] - REL_ORDER[y.type]);
  return rel;
}

// 人元司令分野（月令用事）
const SILING = {
  寅: [['戊', 7], ['丙', 7], ['甲', 16]], 卯: [['甲', 10], ['乙', 20]], 辰: [['乙', 9], ['癸', 3], ['戊', 18]],
  巳: [['戊', 7], ['庚', 7], ['丙', 16]], 午: [['丙', 10], ['己', 9], ['丁', 11]], 未: [['丁', 9], ['乙', 3], ['己', 18]],
  申: [['戊', 7], ['壬', 7], ['庚', 16]], 酉: [['庚', 10], ['辛', 20]], 戌: [['辛', 9], ['丁', 3], ['戊', 18]],
  亥: [['戊', 7], ['甲', 7], ['壬', 16]], 子: [['壬', 10], ['癸', 20]], 丑: [['癸', 9], ['辛', 3], ['己', 18]],
};
function siLingOf(monthZhi, lunar, birthMs) {
  const js = lunar.getPrevJie().getSolar();
  const jieMs = new Date(js.getYear(), js.getMonth() - 1, js.getDay(), js.getHour(), js.getMinute()).getTime();
  let days = Math.floor((birthMs - jieMs) / 86400000) + 1;
  if (days < 1) days = 1;
  let acc = 0, gan = '', left = 0;
  for (const [g, n] of SILING[monthZhi]) {
    acc += n;
    if (days <= acc) { gan = g; left = acc - days + 1; break; }
  }
  if (!gan) { const arr = SILING[monthZhi]; gan = arr[arr.length - 1][0]; left = 0; }
  return { name: gan + GAN5[gan] + '用事', days };
}

// 命卦（八宅，按出生公历年份）
function digitRoot(n) { while (n > 9) n = String(n).split('').reduce((a, c) => a + Number(c), 0); return n; }
function mingGua(gender, year) {
  const s = digitRoot(String(year).split('').reduce((a, c) => a + Number(c), 0));
  let g = gender === 1 ? 11 - s : s + 4;
  g = ((g - 1) % 9) + 1;
  if (g === 5) g = gender === 1 ? 2 : 8;
  const NAME = { 1: '坎', 2: '坤', 3: '震', 4: '巽', 6: '乾', 7: '兑', 8: '艮', 9: '离' };
  const nm = NAME[g];
  return nm + '卦（' + (['坎', '震', '巽', '离'].includes(nm) ? '东四命' : '西四命') + '）';
}

const XIU_GROUP = {};
['角', '亢', '氐', '房', '心', '尾'].forEach((x) => XIU_GROUP[x] = '东方苍龙');
['斗', '牛', '女', '虚', '危', '室', '壁'].forEach((x) => XIU_GROUP[x] = '北方玄武');
['奎', '娄', '胃', '昴', '毕', '觜', '参'].forEach((x) => XIU_GROUP[x] = '西方白虎');
['井', '鬼', '柳', '星', '张', '翼', '轸'].forEach((x) => XIU_GROUP[x] = '南方朱雀');

// 星座（按公历生日）
const XZ_CUT = [20, 19, 21, 20, 21, 22, 23, 23, 23, 24, 23, 22];
const XZ_NAME = ['水瓶', '双鱼', '白羊', '金牛', '双子', '巨蟹', '狮子', '处女', '天秤', '天蝎', '射手', '摩羯'];
const XZ_EN = { 水瓶: 'Aquarius', 双鱼: 'Pisces', 白羊: 'Aries', 金牛: 'Taurus', 双子: 'Gemini', 巨蟹: 'Cancer', 狮子: 'Leo', 处女: 'Virgo', 天秤: 'Libra', 天蝎: 'Scorpio', 射手: 'Sagittarius', 摩羯: 'Capricorn' };
function xingZuoOf(m, d) {
  const nm = d >= XZ_CUT[m - 1] ? XZ_NAME[m - 1] : XZ_NAME[(m + 10) % 12];
  return nm + '座 (' + XZ_EN[nm] + ')';
}

function diffDH(ms) {
  const neg = ms < 0; ms = Math.abs(ms);
  const d = Math.floor(ms / 86400000), h = Math.floor((ms % 86400000) / 3600000);
  return (neg ? '-' : '') + d + '天' + h + '小时';
}

const DAY_MASTER_TEXT = {
  甲: '直立的大树。有主见、能扛事，认准的方向不容易回头；心里有责任感，愿意照顾别人，但有时太要强，累了也不说。',
  乙: '柔韧的花草藤蔓。外表温和、适应力强，擅长在复杂环境里找到自己的位置；看起来随和，其实心里有自己的坚持。',
  丙: '太阳之火。热情大方、能量外放，走到哪里都容易成为焦点；性子直、来去都快，偶尔急了一点。',
  丁: '灯烛之火。安静温暖，能照见别人忽略的细节；感情细腻、想得多，适合做需要用心和耐心的事。',
  戊: '高山厚土。稳重可靠、说到做到，是朋友眼里"靠得住"的人；不过一旦有了主见，就不太容易被说服。',
  己: '田园之土。包容、会照顾人，擅长默默把事情做好；心软，容易把别人的事放在自己前面。',
  庚: '刀剑之金。果断、讲义气、执行力强，讨厌拖泥带水；对人对己要求都高，学会放松会更自在。',
  辛: '珠玉之金。精致、敏感、审美好，在意的往往是品质和细节；自尊心强，被认可的时候会特别发光。',
  壬: '江河之水。聪明、灵活、点子多，喜欢自由不喜欢被管；目标感强，是"流动起来才有生命力"的人。',
  癸: '雨露之水。温柔、细腻、直觉准，能敏锐感知别人的情绪；容易想太多，也常常比看起来更坚强。',
};

const SPOUSE_PALACE_TEXT = {
  比肩: '婚姻宫坐比肩——亲密关系里像朋友也像战友，看重平等与并肩同行；多留一点空间给"两个人之外"的生活，会更轻松。',
  劫财: '婚姻宫坐劫财——感情浓烈、很在意"我们"，但容易在金钱与主见上起小摩擦；把账算明白、把话说开，反而更亲。',
  食神: '婚姻宫坐食神——另一半多半温和、有生活情趣，相处起来舒服；你也容易在亲密关系里找到放松和快乐。',
  伤官: '婚姻宫坐伤官——欣赏有才华、有个性的人，关系里需要表达自由；多夸少怼，日子会更甜。',
  偏财: '婚姻宫坐偏财——相处轻快、不黏腻，容易遇到"来得很自然"的缘分；注意别让忙碌变成疏远。',
  正财: '婚姻宫坐正财——踏实持家型的缘分，感情稳定、细水长流；偶尔的仪式感很重要，另一半很吃这套。',
  七杀: '婚姻宫坐七杀——容易被有力量、有魄力的人吸引，关系里火花十足；把"较劲"换成"商量"会更稳。',
  偏官: '婚姻宫坐七杀——容易被有力量、有魄力的人吸引，关系里火花十足；把"较劲"换成"商量"会更稳。',
  正官: '婚姻宫坐正官——大概率遇到守规矩、有责任感的另一半，关系偏稳定；太"端着"的时候，记得撒个娇。',
  偏印: '婚姻宫坐偏印——精神共鸣很重要，你需要"聊得来"的伴侣；独处是你的充电方式，也要给对方走进内心的入口。',
  正印: '婚姻宫坐正印——另一半多半像长辈一样照顾你、包容你；被爱着的同时，也记得主动回应对方。',
};

const FIVE_MISSING = (x) => '盘里「' + x + '」偏少——可以把它理解成你的"补充包"：遇到对应主题时多留意、慢慢练，就是成长点。';
const FIVE_STRONG = (x) => '盘里「' + x + '」偏旺——这是你的主色调，用得好是天赋；偶尔用力过猛会变成小惯性，知道就好。';

// —— 真太阳时 ——
function dayOfYear(y, m, d) { let n = 0; for (let i = 1; i < m; i++) n += new Date(y, i, 0).getDate(); return n + d; }
function equationOfTime(y, m, d) {
  const B = (360 / 365) * (dayOfYear(y, m, d) - 81) * Math.PI / 180;
  return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
}
function trueSolarTime(y, m, d, h, minute, longitude) {
  const eot = equationOfTime(y, m, d);
  const lmtMin = h * 60 + minute + (longitude - 120) * 4; // 地方平太阳时（北京时间基准=东经120）
  const total = lmtMin + eot; // 加均时差→真太阳时
  const totalMin = Math.round(total); // 先取整，避免 59.6 分被舍成「60 分」这种非法时刻
  const dayOffset = Math.floor(totalMin / 1440);
  const rem = ((totalMin % 1440) + 1440) % 1440;
  const dt = new Date(y, m - 1, d); dt.setDate(dt.getDate() + dayOffset);
  const cy = dt.getFullYear(), cm = dt.getMonth() + 1, cd = dt.getDate();
  const ch = Math.floor(rem / 60), cmin = rem % 60;
  const pad = (x) => String(x).padStart(2, '0');
  const fmtLmt = (t) => { const tt = Math.round(t); const H = Math.floor(tt / 60), M = ((tt % 60) + 60) % 60; return pad(((H % 24) + 24) % 24) + ':' + pad(M); };
  return {
    y: cy, m: cm, d: cd, hour: ch, minute: cmin,
    dayOffset, eot,
    lmtStr: fmtLmt(lmtMin),
    tstStr: pad(ch) + ':' + pad(cmin),
    lmtLabel: (longitude - 120 >= 0 ? '+' : '') + ((longitude - 120) * 4).toFixed(0) + ' 分',
  };
}

// —— 节气边界（月柱以十二节为界） ——
function jieBracket(y, m, d) {
  const all = [];
  for (const yy of [y - 1, y, y + 1]) {
    const tbl = Solar.fromYmd(yy, 6, 1).getLunar().getJieQiTable();
    for (const name of TEN_JIE) { const s = tbl[name]; if (s) all.push({ name, s }); }
  }
  const arr = all.sort((a, b) => a.s.toYmd() < b.s.toYmd() ? -1 : 1);
  const bd = Solar.fromYmd(y, m, d).toYmd();
  let prev = null, next = null;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i].s.toYmd() <= bd) prev = arr[i];
    if (arr[i].s.toYmd() > bd && !next) { next = arr[i]; break; }
  }
  if (!next && arr.length) next = arr[0];
  const fmtS = (x) => x.s.toYmd() + ' ' + String(x.s.getHour()).padStart(2, '0') + ':' + String(x.s.getMinute()).padStart(2, '0');
  const msOf = (x) => new Date(x.s.getYear(), x.s.getMonth() - 1, x.s.getDay(), x.s.getHour(), x.s.getMinute()).getTime();
  return {
    prev: prev ? { name: prev.name, str: fmtS(prev), ms: msOf(prev) } : null,
    next: next ? { name: next.name, str: fmtS(next), ms: msOf(next) } : null,
  };
}

function buildPillars(ec, hourUnknown) {
  const gz = { year: ec.getYear(), month: ec.getMonth(), day: ec.getDay(), time: ec.getTime() };
  const dayGan = gz.day[0];
  const mk = (label, key, gzn, ss, ssz, hide, xk) => ({
    label, key, gz: gzn, ss, ssz, hide, nayin: nayinOf(gzn), xk,
    xingYun: diShi(dayGan, gzn[1]),   // 星运：日主在此支的状态
    ziZuo: diShi(gzn[0], gzn[1]),     // 自坐：本柱天干坐本柱地支
  });
  const pillars = [
    mk('年柱', 'year', gz.year, ec.getYearShiShenGan(), ec.getYearShiShenZhi(), ec.getYearHideGan(), ec.getYearXunKong()),
    mk('月柱', 'month', gz.month, ec.getMonthShiShenGan(), ec.getMonthShiShenZhi(), ec.getMonthHideGan(), ec.getMonthXunKong()),
    mk('日柱', 'day', gz.day, '日主', ec.getDayShiShenZhi(), ec.getDayHideGan(), ec.getDayXunKong()),
  ];
  if (!hourUnknown) {
    pillars.push(mk('时柱', 'time', gz.time, ec.getTimeShiShenGan(), ec.getTimeShiShenZhi(), ec.getTimeHideGan(), ec.getTimeXunKong()));
  }
  return { gz, pillars };
}

function fiveCount(gzs) {
  const five = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  for (const p of gzs) { five[GAN5[p[0]]]++; five[ZHI5[p[1]]]++; }
  const entries = Object.entries(five);
  const missing = entries.filter(([, n]) => n === 0).map(([k]) => k);
  const sorted = [...entries].sort((a, b) => b[1] - a[1]);
  return { five, missing, sorted, top: sorted[0][0] };
}

function dayunOf(ec, gender, sect, birthYear, today) {
  const yun = ec.getYun(gender, sect);
  const all = yun.getDaYun(10);
  const virtualAge = today.getFullYear() - birthYear + 1;
  const dayun = []; let currentIdx = -1;
  for (let i = 0; i < all.length; i++) {
    const d = all[i];
    const pre = i === 0; // 第 0 步是「起运前」，无干支
    const gz = pre ? '' : d.getGanZhi();
    const entry = { gz, pre, startAge: d.getStartAge(), endAge: d.getEndAge(), startYear: birthYear + d.getStartAge() - 1, endYear: birthYear + d.getEndAge() - 1 };
    dayun.push(entry);
    if (virtualAge >= entry.startAge && virtualAge <= entry.endAge) currentIdx = dayun.length - 1;
  }
  // 超出首尾范围时收拢到边缘，避免空引用
  if (currentIdx === -1) currentIdx = virtualAge < dayun[0].startAge ? 0 : dayun.length - 1;
  for (const d of dayun) {
    d.ssGan = d.pre ? '' : ganShiShen(ec.getDay()[0], d.gz[0]);
    d.ssZhi = d.pre ? '' : zhiShiShen(ec.getDay()[0], d.gz[1]);
  }
  return { dayun, currentIdx };
}

function coreChart(input) {
  const sect = input.sect || 2;
  const hour = input.hour === null || input.hour === undefined ? 12 : input.hour;
  const minute = input.minute || 0;
  const solar = Solar.fromYmdHms(input.y, input.m, input.d, hour, minute, 0);
  const lunar = solar.getLunar();
  const ec = lunar.getEightChar();
  ec.setSect(sect);
  const { gz, pillars } = buildPillars(ec, input.hour === null);
  const gzs = [gz.year, gz.month, gz.day];
  if (input.hour !== null) gzs.push(gz.time);
  const { five, missing, sorted, top } = fiveCount(gzs);
  const today = new Date();
  const { dayun, currentIdx } = dayunOf(ec, input.gender, sect, input.y, today);
  // —— v2 规则引擎：旺衰 / 用神 / 十神统计 ——
  const gans = pillars.map((p) => p.gz[0]);
  const zhis = pillars.map((p) => p.gz[1]);
  const dm5 = GAN5[gz.day[0]];
  const ling = lingOf(gz.day[0], zhis[1]);
  const di = diOf(zhis, dm5, gz.day[1]);
  const shi = shiOf(gans, dm5);
  // 综合旺衰：得令(权重最高) + 得地 + 得势 三者融合，消除"描述文字"与"结论"两套标准自相矛盾
  const strengthScore = ling.score + di.score + shi.score;
  // 旺衰三问定盘：得令（权重 2）+ 得地 + 得势；三问占全才判身旺，占两问中和，占不满两问身弱——与「旺衰三问」教学内容同一口径
  const deLing = ling.score >= 0.4;
  const deDi = di.roots.some(r => r.strong) || di.score >= 0.8;
  const deShi = shi.help.length >= 2 || shi.score >= 1.0;
  const wangVotes = (deLing ? 2 : 0) + (deDi ? 1 : 0) + (deShi ? 1 : 0);
  const level = wangVotes >= 3 ? '身旺' : wangVotes === 2 ? '中和' : '身弱';
  const yong = analyzeYong(dm5, five, level, zhis);
  const shishen = countShiShen(pillars, input.gender);
  const tiaohou = tiaoHou(zhis[1], dm5);

  // —— v2.1 专业排盘 ——
  const sha = shaOfPillars(pillars, { dayGan: gz.day[0], yearGan: gz.year[0], yearZhi: gz.year[1], monthZhi: gz.month[1], dayZhi: gz.day[1] });
  pillars.forEach((p, i) => { p.sha = sha[i]; });
  const relations = relationsOf(pillars);
  const specials = specialsOf(pillars, shishen, input.gender, zhis, dm5);
  const birthMs = new Date(input.y, input.m - 1, input.d, hour, minute).getTime();
  const xiuName = lunar.getXiu();
  const info = {
    taiYuan: ec.getTaiYuan() + '（' + ec.getTaiYuanNaYin() + '）',
    mingGong: ec.getMingGong() + '（' + ec.getMingGongNaYin() + '）',
    shenGong: ec.getShenGong() + '（' + ec.getShenGongNaYin() + '）',
    xingZuo: xingZuoOf(input.m, input.d),
    xiu: xiuName + '宿·' + (XIU_GROUP[xiuName] || ''),
    mingGua: mingGua(input.gender, input.y),
    siling: siLingOf(gz.month[1], lunar, birthMs),
  };
  // 流年：当前大运（或起运前）覆盖年份的干支与十神
  const curDy = dayun[currentIdx] || dayun[dayun.length - 1];
  const liunian = [];
  for (let yy = curDy.startYear; yy <= curDy.endYear; yy++) {
    const i = ((yy - 4) % 60 + 60) % 60;
    const gzY = GAN[i % 10] + ZHI[i % 12];
    liunian.push({ year: yy, gz: gzY, ssGan: ganShiShen(gz.day[0], gzY[0]), ssZhi: zhiShiShen(gz.day[0], gzY[1]) });
  }
  // —— v2.5 大运气象 / 流年断应期（指令第四步）——
  const liunianNotes = liunianJudge(liunian, pillars, yong, dm5);
  const dayunQixiang = dayunQixiangOf(dayun, yong, level);
  // —— v2.7 问真式归类：旺相休囚死 / 大运流年神煞 / 岁运×原局关系汇总 ——
  const wxState = wxStateOf(zhis[1]);
  const shaCtx = { dayGan: gz.day[0], yearGan: gz.year[0], yearZhi: gz.year[1], monthZhi: gz.month[1], dayZhi: gz.day[1] };
  const dayunSha = dayun.filter((d) => !d.pre).map((d) => ({ gz: d.gz, ssGan: d.ssGan, sha: shaOfSingle(d.gz, shaCtx) }));
  const liunianSha = liunian.map((x) => ({ year: x.year, gz: x.gz, sha: shaOfSingle(x.gz, shaCtx) }));
  const curLnGz = (liunian.find((x) => x.year === today.getFullYear()) || {}).gz || null;
  const suiYun = suiYunRel([curLnGz, curDy && curDy.gz], pillars);

  return {
    lunarStr: lunar.toString().replace(/^ /, ''),
    shengxiao: lunar.getYearShengXiao(), yearGZ: gz.year,
    dayGan: gz.day[0], dayZhi: gz.day[1],
    dayMasterText: DAY_MASTER_TEXT[gz.day[0]],
    spouseText: SPOUSE_PALACE_TEXT[ec.getDayShiShenZhi()[0]] || '',
    pillars, five, missing, top, sorted, relations,
    dayun, currentIdx, liunian, info,
    currentYear: today.getFullYear(),
    currentYearGZ: Solar.fromDate(today).getLunar().getYearInGanZhi(),
    strength: { ling, di, shi, score: strengthScore, level },
    yong, shishen,
    tiaohou, specials,
    dayunQixiang, liunianNotes,
    wxState, dayunSha, liunianSha, suiYun,
  };
}

function computeChart(input) {
  // input: {name, gender(0女1男), y,m,d, time('HH:MM'|null), longitude(number|null), sect(2=不换日,1=换日)}
  // 时辰容错：null / undefined / 空串 / 非 HH:MM / 越界值，一律按「时辰未知」处理，绝不因脏数据整页崩溃
  const tRaw = (input.time === null || input.time === undefined) ? '' : String(input.time).trim();
  const tOk = /^(\d{1,2}):(\d{2})$/.test(tRaw) && Number(tRaw.split(':')[0]) < 24 && Number(tRaw.split(':')[1]) < 60;
  const unknownTime = !tOk;
  let cy = input.y, cm = input.m, cd = input.d, ch = 12, cmin = 0;
  let tst = null, appliedTST = false;
  const rawHour = unknownTime ? 12 : Number(tRaw.split(':')[0]);
  const rawMin = unknownTime ? 0 : Number(tRaw.split(':')[1]);
  // 晚子时：钟表 23:00–23:59。按「晚子时不换日」规则（与 A 案一致）：
  //   · 日柱取当天（sect=2，不换日）；
  //   · 时柱取子时；
  //   · 不做经度修正使其跌回亥时——即便真太阳时算下来不到 23 点，仍按子时排。
  const lateZi = !unknownTime && rawHour === 23;
  if (!unknownTime) {
    if (input.longitude !== null && input.longitude !== undefined && !lateZi) {
      // 非晚子时：按真太阳时修正（修正可能换日、换时辰）
      tst = trueSolarTime(input.y, input.m, input.d, rawHour, rawMin, input.longitude);
      cy = tst.y; cm = tst.m; cd = tst.d; ch = tst.hour; cmin = tst.minute;
      appliedTST = true;
    } else {
      ch = rawHour; cmin = rawMin;
      if (input.longitude !== null && input.longitude !== undefined && lateZi) {
        // 晚子时：记录真太阳时仅供提示，不参与定即时辰（保子时）
        tst = trueSolarTime(input.y, input.m, input.d, rawHour, rawMin, input.longitude);
        appliedTST = true;
      }
    }
  }

  // 晚子时：无论用户选「换日/不换日」，一律按 sect=2（不换日）排——保住当日子时、当日日柱（与 A 案一致）
  const calcSect = lateZi ? 2 : (input.sect || 2);
  const base = coreChart({ ...input, sect: calcSect, y: cy, m: cm, d: cd, hour: unknownTime ? null : ch, minute: cmin });
  base.name = input.name || '这位朋友';
  base.gender = input.gender;
  base.unknownTime = unknownTime;
  base.appliedTST = appliedTST;
  base.tst = tst;
  base.lateZi = lateZi;
  base.sect = input.sect || 2;
  base.grade = unknownTime ? 'B' : (appliedTST ? 'A' : 'A-');
  base.jie = jieBracket(input.y, input.m, input.d);
  // —— v2.1 基本信息 ——
  const [rawH, rawM] = unknownTime ? [12, 0] : tRaw.split(':').map(Number);
  const birthMs = new Date(input.y, input.m - 1, input.d, rawH, rawM).getTime();
  if (base.jie.prev && base.jie.next) {
    base.jieText = '出生于 ' + base.jie.prev.name + ' 后 ' + diffDH(birthMs - base.jie.prev.ms) +
      '，' + base.jie.next.name + ' 前 ' + diffDH(base.jie.next.ms - birthMs);
  }
  base.sunStr = input.y + '-' + String(input.m).padStart(2, '0') + '-' + String(input.d).padStart(2, '0') +
    ' ' + (unknownTime ? '--:--' : String(rawH).padStart(2, '0') + ':' + String(rawM).padStart(2, '0'));
  base.shichen = unknownTime ? '时辰未知' : SHICHEN_NAME(rawH);
  base.gongLabel = input.gender === 1 ? '乾造（男）' : '坤造（女）';

  // 晚子时：已按「不换日子时」排盘（与 A 案一致），不再计算换日对照盘，仅附说明
  if (lateZi) {
    base.lateZiNote = '生于 23 点（晚子时）。按「晚子时不换日」规则，以当日子时排盘——日柱不换、时柱为子，且不做经度修正（即便真太阳时算下来不到 23 点，仍作子时）。';
  }
  return base;
}

// ===== v2 规则引擎：旺衰三问 / 用神喜忌 / 十神统计 =====
// 五行相生序列：木生火→火生土→土生金→金生水→水生木
const WX_SHENG = ['木', '火', '土', '金', '水'];
// 五行相克：木克土、土克水、水克火、火克金、金克木
// 地支藏干（本·中·余气），用于「得地」判断根
const ZHI_HIDE = {
  子: '癸', 丑: '己癸辛', 寅: '甲丙戊', 卯: '乙', 辰: '戊乙癸', 巳: '丙庚戊',
  午: '丁己', 未: '己丁乙', 申: '庚壬戊', 酉: '辛', 戌: '戊辛丁', 亥: '壬甲',
};

function wxIdx(x) { return WX_SHENG.indexOf(x); }
function shengWo(x) { return WX_SHENG[(wxIdx(x) + 4) % 5]; } // 印（生我）
function woSheng(x) { return WX_SHENG[(wxIdx(x) + 1) % 5]; } // 食伤（我生）
function keWo(x) { return WX_SHENG[(wxIdx(x) + 3) % 5]; }   // 官杀（克我）
function woKe(x) { return WX_SHENG[(wxIdx(x) + 2) % 5]; }   // 财（我克）

// 得令：日主在月支的十二长生状态（长生/临官/帝旺/墓/死绝…），按指令第二步要求
function lingOf(dayGan, monthZhi) {
  const stage = diShi(dayGan, monthZhi); // 十二长生状态
  const SCORE12 = { 帝旺: 2.0, 临官: 1.6, 冠带: 1.2, 长生: 1.0, 沐浴: 0.4, 衰: 0, 病: -0.6, 死: -1.0, 墓: -1.2, 绝: -1.4, 胎: -0.8, 养: -0.3 };
  const score = SCORE12[stage];
  const word = score >= 1.4 ? '当令（旺）' : score >= 0.4 ? '得令（相）' : score > -0.6 ? '平（休/衰）' : '失令（囚/死）';
  const txt = '日主「' + dayGan + '」落在月支「' + monthZhi + '」的十二长生位，是「' + stage + '」——' +
    (score >= 1.4 ? '这是日主最强的位置，相当于出生在「自己主场」的季节，得天独厚。'
      : score >= 0.4 ? '处于相地，有生扶之气托着，不算弱。'
        : score > -0.6 ? '处于平稳过渡位，旺衰信号不明显。'
          : '这是日主较弱的位置，月令在消耗、压制你，先天底气偏薄，要靠地支有根、天干有帮来补。');
  return { key: stage + '（' + word + '）', score, txt, stage };
}

// 得地：四支藏干含日主五行即为根（本气=强根，中余气=弱根，日支额外加分）
function diOf(zhis, dm5, dayZhi) {
  const roots = [];
  zhis.forEach((z, i) => {
    const hide = ZHI_HIDE[z] || '';
    const isDay = (i === 2);
    const hasRoot = hide.split('').some((g) => GAN5[g] === dm5);
    if (hasRoot) {
      const strong = ZHI5[z] === dm5;
      let score = strong ? 1 : 0.4;
      if (isDay) score += 0.3;
      roots.push({ z, strong, isDay, score });
    }
  });
  const score = roots.reduce((a, r) => a + r.score, 0);
  const desc = roots.length === 0
    ? '四柱地支里都没有你的同五行之根——像一棵种在别人地盘上的树，需要多借环境之力。'
    : '在地支 ' + roots.map((r) => '「' + r.z + '」' + (r.strong ? '强根' : '弱根') + (r.isDay ? '(婚姻宫)' : '')).join('、') + ' 有根——根基' + (score >= 2 ? '厚实' : '尚在') + '。';
  return { roots, score, desc };
}

// 得势：天干（除日干）比劫 / 印星帮扶
function shiOf(gans, dm5) {
  const help = [];
  gans.forEach((g, i) => {
    if (i === 2) return;
    if (GAN5[g] === dm5) help.push({ g, type: '比劫' });
    else if (GAN5[g] === shengWo(dm5)) help.push({ g, type: '印星' });
  });
  const score = help.length * 0.5;
  const desc = help.length === 0
    ? '天干上没有同五行的比劫、也没有生你的印星来帮——你习惯自己扛。'
    : '天干有 ' + help.map((h) => h.g + '(' + h.type + ')').join('、') + ' 来帮衬——外面有人/资源能借力。';
  return { help, score, desc };
}

// 用神喜忌：身旺喜克泄耗，身弱喜生扶；取最弱一方为用神（补偏救弊）
function analyzeYong(dm5, five, level, zhis) {
  let yongWx, xi, ji;
  if (level === '身旺' || level === '中和') {
    const cands = [woKe(dm5), woSheng(dm5), keWo(dm5)]; // 财、食伤、官杀
    cands.sort((a, b) => five[a] - five[b]);
    yongWx = cands[0];
    xi = cands.filter((w) => w !== yongWx);
    ji = [shengWo(dm5), dm5];
  } else {
    const cands = [shengWo(dm5), dm5]; // 印、比劫
    cands.sort((a, b) => five[a] - five[b]);
    yongWx = cands[0];
    xi = cands.filter((w) => w !== yongWx);
    ji = [woKe(dm5), woSheng(dm5), keWo(dm5)];
  }
  // 用神验根：检查用神五行在地支有无强根/弱根（指令：方向对而用神无力，要指出病在哪）
  const root = yongRoot(zhis, yongWx);
  return { yongWx, xi, ji, root };
}

// 用神在地支有无根
function yongRoot(zhis, yongWx) {
  let strong = 0, weak = 0; const where = [];
  zhis.forEach((z) => {
    const hide = ZHI_HIDE[z] || '';
    const idx = [...hide].findIndex((g) => GAN5[g] === yongWx);
    if (idx === 0) { strong++; where.push(z + '（本气强根）'); }
    else if (idx > 0) { weak++; where.push(z + '（中余气弱根）'); }
  });
  const hasRoot = strong + weak > 0;
  return {
    hasRoot, strong, weak, where,
    note: hasRoot
      ? '用神「' + yongWx + '」在地支 ' + where.join('、') + ' 有根，能量落地、使得上劲，这是好结构。'
      : '用神「' + yongWx + '」在地支没有任何根——属于「虚浮」，方向对但力量弱。这盘的病就在这：补的方向有了，却没抓地。日常可多注意 ' + yongWx + ' 对应的方位、颜色、行业去借力。',
  };
}

// 调候：依月支定寒暖燥湿（指令第二步"是否急需调候"）
function tiaoHou(monthZhi, dm5) {
  const cold = ['亥', '子', '丑'].includes(monthZhi);
  const hot = ['巳', '午', '未'].includes(monthZhi);
  if (cold) return { need: '火', key: '寒（冬月水旺）', txt: '生于冬月（亥·子·丑），水寒木凋、金冷土冻——盘里偏「寒」。调候用神喜「火」：多暖色、南向、向阳的事，气场会更舒展。' };
  if (hot) return { need: '水', key: '燥热（夏月火土旺）', txt: '生于夏月（巳·午·未），火土燥烈——盘里偏「燥热」。调候用神喜「水」：多补水系、北向、清凉的节奏，能压住浮躁。' };
  return { need: null, key: '平和', txt: '' };
}

// 特殊结构逐条检查（指令第二步：官星无根 / 伤官见官 / 枭神夺食 / 空亡 / 羊刃…）
function specialsOf(pillars, shishen, gender, zhis, dm5) {
  const out = [];
  const c = shishen.count;
  const palaceName = { year: '祖上/早年', month: '父母/事业', day: '自身/婚姻', time: '子女/晚年' };
  // 空亡：以日柱旬空为准，地支落于空亡二字者方为该宫空亡（年/月/时柱各自的旬空不用来判"落空"）
  const dayXk = pillars[2].xk || '';
  const xkSet = new Set([...dayXk].filter((c) => '子丑寅卯辰巳午未申酉戌亥'.includes(c)));
  pillars.forEach((p) => {
    if (xkSet.has(p.gz[1])) {
      out.push({ name: '空亡', where: p.label + '（' + p.gz + '）', note: '「' + p.label + '」地支属日空（' + dayXk + '），这一宫气场偏弱、信号不实，对应 ' + (palaceName[p.key] || '') + ' 宜放平预期，不必强求。' });
    }
  });
  if ((c['伤官'] || 0) > 0 && (c['正官'] || 0) > 0) {
    out.push({ name: '伤官见官', where: '伤官 × 正官', note: '盘里同时透出伤官与正官，传统叫「伤官见官」：你的才华表达欲（伤官）容易和规则权威（正官）起摩擦。' + (gender === 0 ? '女命尤其留意——正官也是夫星，感情里少怼多夸更顺。' : '') + '不是凶，只是提醒"表达要有分寸"。' });
  }
  if ((c['偏印'] || 0) > 0 && (c['食神'] || 0) > 0) {
    out.push({ name: '枭神夺食', where: '偏印 × 食神', note: '偏印（思虑、冷门）遇到食神（输出、享受），叫「枭神夺食」：想法很多却难落地，或对自己喜欢的事容易自我否定。把"想"变成"做"一小步，能破这个局。' });
  }
  const spouseWx = gender === 1 ? woKe(dm5) : keWo(dm5);
  const spouseWxHasRoot = zhis.some((z) => ZHI5[z] === spouseWx);
  if (shishen.spouseN > 0 && !spouseWxHasRoot) {
    const label2 = gender === 0 ? '夫星（正官/七杀）' : '妻星（正财/偏财）';
    out.push({ name: '配偶星无根', where: label2 + '浮于天干', note: label2 + '在盘里出现了、却在地支没根——缘分有，但容易"看得见摸不着"或不够稳。感情里多给实际相处、少停留在感觉，会更踏实。' });
  }
  pillars.forEach((p) => {
    if ((p.sha || []).includes('羊刃')) {
      out.push({ name: '羊刃', where: p.label + '（' + p.gz + '）', note: '「' + p.label + '」带羊刃——能量强、有冲劲，但也容易"用力过猛"。好处是关键时刻扛得住，留意别在情绪上头时做决定。' });
    }
  });
  return out;
}

// ===== v2.5 大运气象 + 流年断应期（指令第四步）=====
// 十神白话气象模板（大运天干十神主导）
const SS_QIXIANG = {
  正官: '讲规则、担责任的十年，容易被推到"要负责"的位置，稳着走反而最快。',
  七杀: '压力与机会并存的十年，节奏快、事杂，也最能练出真本事。',
  正财: '踏实积累、看得见成果的十年，适合把事做实、把账理清。',
  偏财: '机会多、来钱路子活的十年，敢闯有回报，但要稳住别贪快。',
  食神: '舒服自在的十年，才华有处使、生活有滋味，别浪费这份松弛。',
  伤官: '表达欲很强的十年，想法多、创意旺，也容易跟规则顶牛——分寸感是关键。',
  正印: '学习充电的十年，容易遇到贵人、适合沉淀积累，慢就是快。',
  偏印: '偏冷门、爱钻研的十年，适合学点"不主流"的本事，独处是你的充电方式。',
  比肩: '靠自己也靠朋友的十年，合作与竞争都在身边，平等最重要。',
  劫财: '忙、花钱也快的十年，人际热闹，留神别被分走太多精力。',
};
const HELP_SS = new Set(['正印', '偏印', '比肩', '劫财']); // 帮身十神

function dayunQixiangOf(dayun, yong, level) {
  return dayun.map((d) => {
    if (d.pre) return { gz: '', age: d.startAge + '–' + d.endAge + ' 岁', ss: '', tone: '平', text: '还没起运，这步先按命局底色看，不单独论断。' };
    const g5 = GAN5[d.gz[0]], z5 = ZHI5[d.gz[1]];
    const yongSet = new Set([yong.yongWx, ...yong.xi]);
    const jiSet = new Set(yong.ji);
    // 收紧判定：以天干为主导，干支同气才算强信号（避免"土"这类常见五行年年/步步触发，稀释判别力）
    const ganYong = yongSet.has(g5), zhiYong = yongSet.has(z5);
    const ganJi = jiSet.has(g5), zhiJi = jiSet.has(z5);
    const bothYong = ganYong && zhiYong, bothJi = ganJi && zhiJi;
    const help = HELP_SS.has(d.ssGan) || HELP_SS.has(d.ssZhi);
    let tone;
    if (bothYong || ganYong) tone = '顺';
    else if (bothJi) tone = '压';
    else if (level === '身弱') tone = help ? '顺' : '平';
    else tone = help ? '平' : '顺';
    let text = SS_QIXIANG[d.ssGan] || '这步运以「' + d.ssGan + '」为主导，节奏自有它的味道。';
    if (bothYong) text += '更巧的是：这步运干支都带你的用神「' + yong.yongWx + '」，方向对、使得上劲。';
    else if (ganYong) text += '大运天干带用神/喜神，这十年方向是对的，力气花得值。';
    else if (bothJi) text += '不过这步运干支都落在忌神上，别硬扛节奏——稳住就是赢，这也是练定力的时候。';
    else if (ganJi) text += '大运天干带忌神，节奏容易紧，稳着走更划算。';
    return { gz: d.gz, age: d.startAge + '–' + d.endAge + ' 岁', ss: d.ssGan, tone, text };
  });
}

function liunianJudge(liunian, pillars, yong, dm5) {
  return liunian.map((ln) => {
    const lg = ln.gz[0], lz = ln.gz[1];
    const g5 = GAN5[lg], z5 = ZHI5[lz];
    const yongSet = new Set([yong.yongWx, ...yong.xi]);
    const jiSet = new Set(yong.ji);
    const rel = [];
    pillars.forEach((p) => {
      const pg = p.gz[0];
      if (GAN_HE_PAIR[lg + pg] || GAN_HE_PAIR[pg + lg]) rel.push({ t: '合', s: '与' + p.label + '干合' });
      if (GAN_CHONG_PAIR[lg + pg] || GAN_CHONG_PAIR[pg + lg]) rel.push({ t: '冲', s: '冲' + p.label + '干' + pg });
    });
    pillars.forEach((p) => {
      const pz = p.gz[1];
      if (DUI_CHONG[lz] === pz) rel.push({ t: '冲', s: '冲' + p.label + '支' + pz });
      else if (ZHI_XING[lz] === pz || ZHI_XING[pz] === lz) rel.push({ t: '刑', s: '刑' + p.label + '支' + pz });
      else if (ZHI_HAI_PAIR[lz] === pz) rel.push({ t: '害', s: '害' + p.label + '支' + pz });
      else if (ZHI_PO_PAIR[lz] === pz) rel.push({ t: '破', s: '破' + p.label + '支' + pz });
      else if (LIU_HE_HUA[lz + pz] || LIU_HE_HUA[pz + lz]) rel.push({ t: '合', s: '合' + p.label + '支' + pz });
    });
    const good = [], bad = [];
    // 区分"用神"与"喜神"，避免把喜神误称成用神（例：主人盘用神土、喜神火，丙午年带的是火不是土）
    if (g5 === yong.yongWx && z5 === yong.yongWx) good.push('流年干支都带用神「' + yong.yongWx + '」，气顺、推动力足');
    else if (g5 === yong.yongWx) good.push('流年天干带用神「' + yong.yongWx + '」，方向对、事情更容易推动');
    else if (yong.xi.includes(g5)) good.push('流年天干带喜神「' + g5 + '」，顺势加分、有人帮衬');
    if (jiSet.has(g5) && jiSet.has(z5)) bad.push('流年干支落在忌神「' + g5 + '/' + z5 + '」上，节奏容易卡，稳住别硬扛');
    else if (jiSet.has(g5)) bad.push('流年天干带忌神「' + g5 + '」，别硬扛节奏，稳着走');
    const chong = rel.filter((x) => x.t === '冲').map((x) => x.s);
    const xingHai = rel.filter((x) => x.t === '刑' || x.t === '害').map((x) => x.s);
    const he = rel.filter((x) => x.t === '合').map((x) => x.s);
    if (chong.length) bad.push('流年与命局有' + chong.join('、') + '，变动信号明显，宜主动调整而非被动等');
    if (xingHai.length) bad.push('有' + xingHai.join('、') + '，人际与流程上多给点耐心');
    if (he.length) good.push('流年与命局有' + he.join('、') + '，人缘与外力牵引都在');
    const tone = good.length > bad.length ? '顺' : bad.length > good.length ? '压' : (good.length ? '平' : '平');
    return { year: ln.year, gz: ln.gz, good, bad, rel: rel.map((x) => x.s), tone };
  });
}

// ===== v2.6 深度内容：完整流年报告 / 双人合盘 / 分领域解读 =====

// 流年十神 -> 这一年生活重心的白话（领域倾向）
const SS_FIELD = {
  正官: { f: '责任·规则', t: '容易落到「要负责」的位置：考核、承诺、被委以任务。别躲，扛住就是加分项。' },
  七杀: { f: '压力·突破', t: '节奏快、事情杂，也最能逼出真本事。关键是把压力拆成小步，别硬扛到底。' },
  正财: { f: '收入·积累', t: '适合把事做实、把账理清。看得见成果的一年，稳扎稳打最划算。' },
  偏财: { f: '机会·变动', t: '来钱的路子变多、机会冒头，敢闯有回报；但别贪快，见好就收是这句的重点。' },
  食神: { f: '才华·舒服', t: '才华有处使、生活有滋味的一年。适合输出作品、也适合好好生活，别浪费这份松弛。' },
  伤官: { f: '表达·想法', t: '想法多、表达欲强，创意旺；也容易跟规则顶牛——分寸感是这一年的关键词。' },
  正印: { f: '学习·贵人', t: '适合充电、考试、找前辈指路。慢就是快，这一年攒的东西后面会用到。' },
  偏印: { f: '钻研·独处', t: '适合钻点冷门本事，独处是你的充电方式。别怕不合群，这一年本来就不是热闹年。' },
  比肩: { f: '合作·同辈', t: '靠自己也靠朋友，合作与竞争都在身边。平等相处最重要，别单方面付出。' },
  劫财: { f: '人际·花销', t: '人际热闹、钱也花得快。留意别被分走太多精力和预算，该拒绝就拒绝。' },
};

// 五行行业库（深度事业解读用，比单层五行更具体）
const WX_JOBS = {
  木: ['教育·培训', '文创·内容', '出版·图书', '园林·环保', '成长型行业'],
  火: ['文化娱乐·直播', '餐饮·烘焙', '电商·美业', '品牌·营销', '传媒·公关'],
  土: ['地产·建筑', '管理·行政', '农业·食品', '仓储·物流', '稳健型行业'],
  金: ['金融·财务', '法律·合规', '精密制造', '医疗·器械', '规则密集型行业'],
  水: ['贸易·跨境', '咨询·策划', '物流·交通', 'IT·互联网', '流动型行业'],
};

// 五行 -> 传统养生关注方向（仅作文化参考，不构成医疗建议）
const ZANG_FOCUS = {
  木: { zang: '肝·胆', t: '传统上对应肝胆与筋骨，情绪上和「闷着不说」有关——多舒展、多户外活动。' },
  火: { zang: '心·小肠', t: '传统上对应心与血脉，和「节奏太快、睡不够」有关——给自己留白。' },
  土: { zang: '脾·胃', t: '传统上对应脾胃与消化，和「饮食不规律、想太多」有关——三餐定时最实在。' },
  金: { zang: '肺·大肠', t: '传统上对应肺与呼吸道，和「空气、换季」有关——注意通风与保暖。' },
  水: { zang: '肾·膀胱', t: '传统上对应肾与泌尿，和「熬夜、透支」有关——睡眠是第一位的。' },
};

// 公历年 -> 干支年（1901-2099 可靠）
function ganzhiOfYear(y) {
  return GAN[((y - 4) % 10 + 10) % 10] + ZHI[((y - 4) % 12 + 12) % 12];
}

// ① 完整流年报告：从指定年份起 N 年，逐年气场 + 领域重心 + 用神到位/受伤
function liunianReport(r, startYear, years) {
  const from = startYear || r.currentYear || new Date().getFullYear();
  const n = years || 30;
  const pillars = r.pillars, yong = r.yong, dm = r.dayGan;
  const yongSet = new Set([yong.yongWx, ...yong.xi]);
  const jiSet = new Set(yong.ji);

  const list = [];
  for (let i = 0; i < n; i++) {
    const yy = from + i;
    const gz = ganzhiOfYear(yy);
    const lg = gz[0], lz = gz[1];
    const g5 = GAN5[lg], z5 = ZHI5[lz];
    const ssG = ganShiShen(dm, lg), ssZ = zhiShiShen(dm, lz);

    // 与命局的合冲刑害破
    const rel = [];
    pillars.forEach((p) => {
      const pg = p.gz[0];
      if (GAN_HE_PAIR[lg + pg] || GAN_HE_PAIR[pg + lg]) rel.push({ t: '合', s: '与' + p.label + '干合' });
      if (GAN_CHONG_PAIR[lg + pg] || GAN_CHONG_PAIR[pg + lg]) rel.push({ t: '冲', s: '冲' + p.label + '干' + pg });
    });
    pillars.forEach((p) => {
      const pz = p.gz[1];
      if (DUI_CHONG[lz] === pz) rel.push({ t: '冲', s: '冲' + p.label + '支' + pz });
      else if (ZHI_XING[lz] === pz || ZHI_XING[pz] === lz) rel.push({ t: '刑', s: '刑' + p.label + '支' + pz });
      else if (ZHI_HAI_PAIR[lz] === pz) rel.push({ t: '害', s: '害' + p.label + '支' + pz });
      else if (ZHI_PO_PAIR[lz] === pz) rel.push({ t: '破', s: '破' + p.label + '支' + pz });
      else if (LIU_HE_HUA[lz + pz] || LIU_HE_HUA[pz + lz]) rel.push({ t: '合', s: '合' + p.label + '支' + pz });
    });

    const good = [], bad = [];
    const isYong = g5 === yong.yongWx, isXi = yong.xi.includes(g5);
    if (isYong && z5 === yong.yongWx) good.push('干支都带用神「' + yong.yongWx + '」，这年气最顺、推动力足');
    else if (isYong) good.push('天干带用神「' + yong.yongWx + '」，方向对、事容易推');
    else if (isXi) good.push('天干带喜神「' + g5 + '」，顺势加分、有人帮衬');
    if (jiSet.has(g5) && jiSet.has(z5)) bad.push('干支落在忌神「' + g5 + '/' + z5 + '」上，节奏容易卡，稳住别硬扛');
    else if (jiSet.has(g5)) bad.push('天干带忌神「' + g5 + '」，别硬扛节奏，稳着走');

    const chong = rel.filter((x) => x.t === '冲').map((x) => x.s);
    const xingHai = rel.filter((x) => x.t === '刑' || x.t === '害').map((x) => x.s);
    const he = rel.filter((x) => x.t === '合').map((x) => x.s);
    if (chong.length) bad.push('流年与命局' + chong.join('、') + '，变动信号明显，宜主动调整而非被动等');
    if (xingHai.length) bad.push('有' + xingHai.join('、') + '，人际与流程上多给点耐心');
    if (he.length) good.push('流年与命局' + he.join('、') + '，人缘与外力牵引都在');

    const fld = SS_FIELD[ssG] || { f: '平', t: '这一年按部就班，没有特别偏重的主题。' };
    const tone = good.length > bad.length ? '顺' : bad.length > good.length ? '压' : (good.length ? '平' : '平');
    list.push({
      year: yy, gz, ssGan: ssG, ssZhi: ssZ,
      field: fld.f, fieldText: fld.t,
      good, bad, rel: rel.map((x) => x.s), tone,
      age: (r.birthYear ? yy - r.birthYear : null),
    });
  }

  const best = list.filter((x) => x.tone === '顺').slice(0, 6);
  const watch = list.filter((x) => x.tone === '压').slice(0, 6);
  const yongYears = list.filter((x) => x.good.some((g) => g.indexOf('用神') >= 0)).slice(0, 8);
  const counts = { 顺: 0, 平: 0, 压: 0 };
  list.forEach((x) => { counts[x.tone]++; });

  return {
    from, to: from + n - 1, years: n, list,
    summary: { best, watch, yongYears, counts },
  };
}

// 宫位含义（合婚里对应柱关系落到哪个生活层面）
const PALACE_MEAN = ['家庭背景与长辈这一层', '事业与家人这一层', '婚姻与相处这一层', '子女与晚年这一层'];

// ② 双人合盘：两张盘的合冲 + 五行互补 + 用神互补 + 十神互看
function hePan(a, b) {
  const gzA = a.pillars.map((p) => p.gz), gzB = b.pillars.map((p) => p.gz);
  const out = { ganHe: [], zhiRel: [], good: [], bad: [], wuxing: [], yongFit: [], score: 60 };

  // 天干五合（跨盘）
  for (let i = 0; i < gzA.length; i++) {
    for (let j = 0; j < gzB.length; j++) {
      const ga = gzA[i][0], gb = gzB[j][0];
      const h = GAN_HE_PAIR[ga + gb] || GAN_HE_PAIR[gb + ga];
      if (h) {
        out.ganHe.push({ a: a.pillars[i].label + ga, b: b.pillars[j].label + gb, hua: h });
        out.good.push('天干有合：' + a.pillars[i].label + '「' + ga + '」与' + b.pillars[j].label + '「' + gb + '」' + h + '——天然投缘、互相牵引');
      }
    }
  }

  // 地支关系：六合 > 冲 > 刑 > 害
  // 口径说明：合婚看「对应柱」（年对年、月对月、日对日、时对时），日柱（婚姻宫）分量最重。
  // 非对应柱的交叉关系只作补充展示，不进评分——否则会把各自盘内部的刑害误算成两人关系。
  for (let i = 0; i < gzA.length; i++) {
    for (let j = 0; j < gzB.length; j++) {
      const za = gzA[i][1], zb = gzB[j][1];
      const pa = a.pillars[i].label, pb = b.pillars[j].label;
      const pair = i === j;          // 是否对应柱
      const isDay = i === 2 && j === 2;
      let rel = null;
      if (LIU_HE_HUA[za + zb] || LIU_HE_HUA[zb + za]) {
        rel = { type: '合', text: pa + '「' + za + '」与' + pb + '「' + zb + '」六合——相处融洽、默契加分' };
        if (pair) out.good.push(isDay
          ? '日支六合（婚姻宫相合）：你们最核心的相处层面是合得来的，这是合婚里分量最重的一条'
          : pa.replace('柱', '') + '柱六合：' + pa + '与' + pb + '相合，' + PALACE_MEAN[i] + '这一层合拍');
      } else if (DUI_CHONG[za] === zb) {
        rel = { type: '冲', text: pa + '「' + za + '」与' + pb + '「' + zb + '」相冲——方向相反、容易各执一词' };
        if (pair) out.bad.push(isDay
          ? '日支相冲（婚姻宫相冲）：最亲密的关系里藏着张力，吵架可能来得快。好处是彼此推得动对方，坏处是要学会「暂停」'
          : pa.replace('柱', '') + '柱相冲：' + pa + '与' + pb + '相冲，' + PALACE_MEAN[i] + '上容易意见相反');
      } else if (ZHI_XING[za] === zb || ZHI_XING[zb] === za) {
        rel = { type: '刑', text: pa + '「' + za + '」与' + pb + '「' + zb + '」相刑——容易反复磨合、钻牛角尖' };
        if (pair) out.bad.push(isDay
          ? '日支相刑：亲密关系里容易「说不清楚的不舒服」，多半是小事积出来的，要主动沟通而不是猜'
          : pa.replace('柱', '') + '柱相刑：' + pa + '与' + pb + '相刑，' + PALACE_MEAN[i] + '上容易较劲');
      } else if (ZHI_HAI_PAIR[za] === zb) {
        rel = { type: '害', text: pa + '「' + za + '」与' + pb + '「' + zb + '」相害——暗中的小别扭' };
        if (pair) out.bad.push(isDay
          ? '日支相害：留意无心的一句话被对方放大，亲密关系里「怎么说」比「说什么」更重要'
          : pa.replace('柱', '') + '柱相害：' + pa + '与' + pb + '相害，' + PALACE_MEAN[i] + '上有暗别扭');
      }
      if (!rel) continue;
      out.zhiRel.push({ type: rel.type, a: pa + za, b: pb + zb, pair, isDay, text: rel.text });
    }
  }

  // 五行互补：一方缺的，另一方是否有
  const fa = a.five, fb = b.five;
  const ORD = ['木', '火', '土', '金', '水'];
  ORD.forEach((w) => {
    const na = fa[w] || 0, nb = fb[w] || 0;
    if (na === 0 && nb > 0) { out.wuxing.push({ wx: w, who: 'B补A', text: '「' + w + '」：' + (a.name || 'A') + '盘里没有，' + (b.name || 'B') + '有 ' + nb + ' 处——这一项是互补的' }); out.good.push('五行互补：「' + w + '」' + (b.name || 'B') + '补' + (a.name || 'A') + '的缺口，相处能互相补位'); }
    if (nb === 0 && na > 0) { out.wuxing.push({ wx: w, who: 'A补B', text: '「' + w + '」：' + (b.name || 'B') + '盘里没有，' + (a.name || 'A') + '有 ' + na + ' 处——这一项是互补的' }); out.good.push('五行互补：「' + w + '」' + (a.name || 'A') + '补' + (b.name || 'B') + '的缺口，相处能互相补位'); }
    if (na === 0 && nb === 0) out.wuxing.push({ wx: w, who: '两人都缺', text: '「' + w + '」：两人都没有——这个主题上谁也补不了谁，得靠后天一起学' });
  });

  // 用神互补：我的用神，是不是你最旺的？（传统合婚很看重）
  const fitOne = (me, other) => {
    const hit = (other.five[me.yong.yongWx] || 0) > 0;
    const strong = other.top === me.yong.yongWx;
    out.yongFit.push({
      who: me.name || '本人', yongWx: me.yong.yongWx, otherTop: other.top, hit, strong,
      text: (me.name || '本人') + '的用神是「' + me.yong.yongWx + '」，而' + (other.name || '对方') + '盘里' +
        (strong ? '最旺的正好就是「' + me.yong.yongWx + '」——对方正是你需要的那股气，这是很实在的互补'
          : hit ? '有「' + me.yong.yongWx + '」（' + (other.five[me.yong.yongWx]) + ' 处）——能补得上，但力量不算最强'
            : '没有「' + me.yong.yongWx + '」——这一项上对方补不了你，得靠自己或环境来调'),
    });
    if (strong) out.good.push('用神互补：' + (other.name || '对方') + '最旺的五行正好是' + (me.name || '本人') + '的用神，这种组合相处起来「被滋养」的感觉很明显');
    else if (hit) out.good.push('用神有补：' + (other.name || '对方') + '盘里有' + (me.name || '本人') + '需要的「' + me.yong.yongWx + '」');
  };
  fitOne(a, b); fitOne(b, a);

  // 十神互看：你的日主在他眼里是什么（妻星/夫星/比劫…）
  const see = (me, other) => ganShiShen(me.dayGan, other.dayGan);
  out.mutual = {
    aSeesB: see(a, b), bSeesA: see(b, a),
    text: (a.name || 'A') + '看' + (b.name || 'B') + '是「' + see(a, b) + '」；' + (b.name || 'B') + '看' + (a.name || 'A') + '是「' + see(b, a) + '」。',
  };

  // 评分：合多 + 互补多则高，冲刑害多则低；日柱（婚姻宫）关系权重加倍
  // 注意：只作趣味参考，不做吉凶定论——文案里也绝不出现"合/不合"的断言
  let s = 60;
  s += Math.min(out.ganHe.length, 3) * 5;
  s += Math.min(out.zhiRel.filter((x) => x.pair && x.type === '合').length, 4) * 4;
  s += Math.min(out.wuxing.filter((x) => x.who !== '两人都缺').length, 4) * 3;
  s += out.yongFit.filter((x) => x.strong).length * 6 + out.yongFit.filter((x) => x.hit && !x.strong).length * 2;
  // 扣分只看对应柱：冲最重，刑害次之；日柱（婚姻宫）额外加权
  out.zhiRel.forEach((x) => {
    if (!x.pair) return;
    if (x.type === '冲') s -= x.isDay ? 12 : 7;
    else if (x.type === '刑' || x.type === '害') s -= x.isDay ? 6 : 4;
  });
  out.score = Math.max(30, Math.min(96, s));
  out.scoreText = out.score >= 80 ? '默契度很高' : out.score >= 65 ? '合得来，有得聊' : out.score >= 50 ? '有合也有磨，正常' : '磨合点偏多，要靠经营';

  // 去重，避免同类刷屏
  const uniq = (arr) => [...new Set(arr)];
  out.good = uniq(out.good); out.bad = uniq(out.bad);
  return out;
}

// ③ 分领域深度解读：事业 / 感情 / 健康（各自成段，讲人话）
function deepFields(r) {
  const sh = r.shishen, c = sh.count, n = (k) => c[k] || 0;
  const guan = n('正官') + n('七杀'), shi = n('食神') + n('伤官'),
    cai = n('正财') + n('偏财'), yin = n('正印') + n('偏印'),
    jie = n('比肩') + n('劫财');
  const yong = r.yong, level = r.strength.level;
  const cur = (r.dayunQixiang || []).find((x) => x.tone !== undefined && x.gz) || null;

  // —— 事业 ——
  const struct = [
    { k: '官杀', v: guan, t: '组织管理型', d: '你习惯在规则里做事、也容易被推到负责的位置。适合有明确晋升路径的环境，别去太混乱的地方消耗自己。' },
    { k: '食伤', v: shi, t: '创意输出型', d: '你的价值在「产出」上：想法、作品、表达。适合能自己做主的岗位，被流程捆死会难受。' },
    { k: '财', v: cai, t: '经营变现型', d: '你把东西变成结果的能力强。适合销售、生意、产品变现这类看产出的路子，别只做不拿钱的活。' },
    { k: '印', v: yin, t: '研究沉淀型', d: '你适合先学透再出手，做专业岗、研究岗、教育岗都顺。别被推去做纯应酬的事。' },
    { k: '比劫', v: jie, t: '合作共创型', d: '你适合有人一起干，合伙、团队、社群都行。单打独斗容易累，也别一个人扛所有成本。' },
  ].sort((x, y) => y.v - x.v);
  const top1 = struct[0], top2 = struct[1];
  const careerPoints = [];
  careerPoints.push({
    label: '你的主结构：' + top1.t,
    text: top1.d + '（盘里' + top1.k + '星 ' + top1.v + ' 处' + (top2 && top2.v > 0 ? '，其次是' + top2.k + ' ' + top2.v + ' 处' : '') + '）',
  });
  careerPoints.push({
    label: level === '身旺' ? '你是能扛的类型' : level === '身弱' ? '你更适合借力' : '你属于稳扎稳打型',
    text: level === '身旺' ? '身旺能扛事、也能扛压力，适合主动挑担子、争取话语权；但别什么都自己揽，学会分出去。'
      : level === '身弱' ? '身弱不等于弱，而是「借力更好使」：找对平台、跟对人、组好团队，比单打独斗效率高得多。'
        : '强弱均衡，适应面广；选方向看兴趣和资源，不用太纠结「适不适合」。',
  });
  careerPoints.push({
    label: '可优先考虑的行业',
    text: '用神是「' + yong.yongWx + '」，往这个方向靠会更顺：' + (WX_JOBS[yong.yongWx] || []).join('、') + '。' +
      (yong.root && !yong.root.hasRoot ? '不过用神在地支没根（虚浮），说明「方向对但抓地不够」——落地这一步要多花力气，别停在想法层。' : ''),
  });
  if (cur) careerPoints.push({ label: '当前这步大运', text: cur.text });
  const career = {
    title: '事业', oneLine: '主结构「' + top1.t + '」· ' + (level === '身旺' ? '能扛事，适合挑担子' : level === '身弱' ? '借力更好使' : '稳扎稳打'),
    points: careerPoints, tip: '行业只是概率倾向，不是限制。你做过的事、积累的技能，永远比盘上的字更有分量。',
  };

  // —— 感情 ——
  const spouseWord = r.gender === 1 ? '财星（妻星）' : '官杀（夫星）';
  const lovePoints = [];
  lovePoints.push({
    label: '配偶星：' + spouseWord + (sh.spouseN > 0 ? ' 出现 ' + sh.spouseN + ' 次' : ' 不明显'),
    text: sh.spouseN > 0
      ? '信号清晰，缘分不缺；但星太多也意味着选择多、心思容易浮动，认准后要主动收心。'
      : '盘里配偶星不显，不代表没有——更像是「感情来得慢、要靠自己经营」。主动一点、别只等缘分上门。',
  });
  const dayZhi = r.pillars[2].gz[1];
  const daySS = r.pillars[2].ssz;
  lovePoints.push({
    label: '婚姻宫（日支「' + dayZhi + '」）' + (daySS ? ' 坐' + daySS.join('、') : ''),
    text: (r.spouseText || '婚姻宫是你最亲密关系的位置。') + '日支被冲则关系多变动，被合则黏性强、牵绊深。',
  });
  const loveSha = (r.pillars[2].sha || []).filter((s) => ['红鸾', '天喜', '孤鸾煞', '阴差阳错', '红艳', '金舆'].indexOf(s) >= 0);
  if (loveSha.length) lovePoints.push({ label: '感情相关神煞', text: '日柱带「' + loveSha.join('、') + '」——红鸾天喜主缘分明朗，孤鸾/阴差阳错则提醒别在情绪上头时做决定。' });
  const chongDay = (r.relations || []).filter((x) => x.type === '冲' && x.parts && x.parts.indexOf('日') >= 0);
  if (chongDay.length) lovePoints.push({ label: '婚姻宫有冲', text: '盘里有' + chongDay[0].name + '——亲密关系里张力偏大，吵架可能来得快。解法不是忍，是约定「吵到什么程度先暂停」。' });
  const love = {
    title: '感情', oneLine: '配偶星' + (sh.spouseN > 0 ? '在盘里很明确' : '不显，靠主动经营') + ' · 婚姻宫' + (chongDay.length ? '带冲，学会暂停' : '平稳'),
    points: lovePoints, tip: '盘只给倾向，不给结局。关系里真正起作用的，还是你们愿不愿意一起解决问题。',
  };

  // —— 健康（合规：只讲传统养生关注方向，明确不构成医疗建议）——
  const sorted = r.sorted || [], top5 = sorted.length ? sorted[0][0] : '木', bot5 = sorted.length ? sorted[sorted.length - 1][0] : '水';
  const healthPoints = [];
  healthPoints.push({ label: '最旺：' + top5 + '（对应' + (ZANG_FOCUS[top5] || {}).zang + '）', text: (ZANG_FOCUS[top5] || {}).t + '五行偏旺不等于有病，只是这块负荷相对大。' });
  healthPoints.push({ label: '最弱：' + bot5 + (r.missing.indexOf(bot5) >= 0 ? '（盘里缺失）' : ''), text: (ZANG_FOCUS[bot5] || {}).t + '这是日常可以多关照的方向，不是诊断。' });
  if (r.tiaohou && r.tiaohou.need) healthPoints.push({ label: '调候：' + r.tiaohou.key, text: r.tiaohou.txt + '起居上往「' + r.tiaohou.need + '」靠一点会更舒服。' });
  healthPoints.push({ label: '一句话提醒', text: '作息、饮食、运动这三项，比任何五行调理都管用。' });
  const health = {
    title: '健康', oneLine: '最旺「' + top5 + '」· 最弱「' + bot5 + '」· ' + (r.tiaohou && r.tiaohou.need ? '调候喜' + r.tiaohou.need : '寒暖平和'),
    points: healthPoints, tip: '以上仅为传统五行养生文化参考，不构成任何医疗建议，身体不舒服请一定去看医生。',
  };

  return { career, love, health };
}

// 十神统计（用于分领域解读与配偶星显隐）
function countShiShen(pillars, gender) {
  const all = [];
  for (const p of pillars) {
    if (p.ss) all.push(p.ss);
    if (p.ssz) p.ssz.forEach((x) => all.push(x));
  }
  const count = {};
  for (const s of all) count[s] = (count[s] || 0) + 1;
  const spouseStar = gender === 1 ? ['正财', '偏财'] : ['正官', '七杀']; // 男看财、女看官杀
  const spouseN = spouseStar.reduce((a, s) => a + (count[s] || 0), 0);
  return { count, spouseStar, spouseN, hasSpouse: spouseN > 0 };
}


export { GAN, ZHI, GAN5, ZHI5, SHICHEN_NAME, NAYIN, nayinOf, STAGE12, diShi, ganShiShen, zhiShiShen, wxStateOf, suiYunRel, relationsOf, mingGua, xingZuoOf, diffDH, DAY_MASTER_TEXT, SPOUSE_PALACE_TEXT, FIVE_MISSING, FIVE_STRONG, trueSolarTime, jieBracket, computeChart, liunianReport, hePan, deepFields };