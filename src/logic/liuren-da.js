/**
 * 大六壬 · 起课引擎（地基层）
 *
 * 算法全部以《六壬大全》卷一「起例」为准，并以《六壬断案》邵彦和原案逐课对账：
 *   · 案01 己卯日 寅将酉时 → 四课 子/巳/申/丑，三传 巳→戌→卯，贵人加卯顺布
 *   · 案02 戊申日 子将申时 → 四课 酉/丑/子/辰，三传 辰→申→子，贵人加酉逆布
 * 这两条是回归基线，谁改坏了这里都会红。
 *
 * 索引一律 0-based：子=0 … 亥=11。
 * 未实现的九宗门（遥克、昂星、别责、八专、伏吟、返吟）返回 null 并说明，
 * 不猜、不凑一个看起来像的答案 —— 猜出来的课会污染题库。
 */

// ⚠️ 2026-10-01：原本 import 'lunar-typescript'（npm 包），但那会让小程序/H5 包再塞一份
//    完整的 lunar 实现 —— 项目里已有本地精简版 engine/esm/lunar.js（日课、小六壬都用它），
//    且 getJieQiTable / toYmdHms 两个 API 齐备。换成同一份，既省体积也保证两处节气同一把尺子。
//    改这里必须重跑 verify-liuren-da（三基线 + 210 案对账）。
import { Lunar } from '../engine/esm/lunar.js';
import {
  ZHI, GAN, ZHI_IDX, GAN_IDX, GAN_JI, ZHI_YIN, GAN_YIN,
  ZHI_WU, GAN_WU, KE, YUE_JIANG, TIAN_JIANG, GUI_REN, ZEIKE_NAME,
  GAN_HE, SAN_XING, ZI_XING, SAN_HE, LIU_CHONG,
} from '../data/liuren-da-base.js';

const m12 = (n) => ((n % 12) + 12) % 12;

/** 五行相克判定：a 克 b */
export function wuKe(a, b) {
  return KE[a].indexOf(b) >= 0;
}

/** 某干的五行 */
export function wuOfGan(g) {
  return GAN_WU[GAN_IDX[g]];
}
/** 某支的五行 */
export function wuOfZhi(z) {
  return ZHI_WU[ZHI_IDX[z]];
}

/**
 * 月将加占时 → 天盘
 * 天盘支 = 地盘支 + offset，offset = 月将 - 占时（mod 12）
 * 例：寅将(2) 酉时(9) → offset = 2-9 = -7 ≡ 5，故地盘酉上得天盘寅 ✓
 */
export function panOffset(yueJiangIdx, zhanShiIdx) {
  return m12(yueJiangIdx - zhanShiIdx);
}

/** 起天盘：返回 length 12 的数组，i 位 = 地盘第 i 支上所临的天盘支 */
export function tianPan(yueJiangIdx, zhanShiIdx) {
  const off = panOffset(yueJiangIdx, zhanShiIdx);
  return ZHI.map((_, i) => m12(i + off));
}

/**
 * 起四课
 * 第一课 干上神：日干寄宫（地盘）上所临之天盘支
 * 第二课 干阴：第一课之上神
 * 第三课 支上神：日支（地盘）上所临之天盘支
 * 第四课 支阴：第三课之上神
 * @returns [{ ben, shang, benName, shangName }] ben 为本位（地盘/干支），shang 为上神
 */
export function siKe(gan, zhi, pan) {
  const gi = GAN_JI[gan]; // 日干寄宫（地盘支）
  const zi = ZHI_IDX[zhi];
  const k1s = pan[gi];
  const k2s = pan[k1s];
  const k3s = pan[zi];
  const k4s = pan[k3s];
  return [
    { i: 1, ben: gi, shang: k1s, benName: gan, shangName: ZHI[k1s] },
    { i: 2, ben: k1s, shang: k2s, benName: ZHI[k1s], shangName: ZHI[k2s] },
    { i: 3, ben: zi, shang: k3s, benName: zhi, shangName: ZHI[k3s] },
    { i: 4, ben: k3s, shang: k4s, benName: ZHI[k3s], shangName: ZHI[k4s] },
  ];
}

/** 四课里逐课判克：dir='up' 上克下（元首），dir='down' 下贼上（重审） */
function keList(ks, gan) {
  const out = [];
  ks.forEach((k) => {
    const sw = ZHI_WU[k.shang];
    const bw = k.i === 1 ? GAN_WU[GAN_IDX[gan]] : ZHI_WU[k.ben];
    if (wuKe(sw, bw)) out.push({ k, dir: 'up' });      // 上神克本位
    else if (wuKe(bw, sw)) out.push({ k, dir: 'down' }); // 本位克上神＝下贼上
  });
  return out;
}

/**
 * 涉害深浅 ——《六壬大全》卷一「渉害行来本家止，路逢多克为用取」
 * 沿天盘从初传候选（上神）逐位行去，回到本家为止，数途中「上神克本位」的次数。
 * 注意：走满十二位的话各候选计数必然相同（同一圆周），古法说的是「归本家」即回到自己，
 * 故这里沿 pan 迭代（步长＝天地盘差），轨道长度＝12/gcd(12,offset)，不同轨道计数才有别。
 */
function sheHaiDepth(shangIdx, pan) {
  let depth = 0;
  let z = shangIdx;
  for (let n = 0; n <= 12; n++) {
    if (wuKe(ZHI_WU[pan[z]], ZHI_WU[z])) depth++;
    z = pan[z];
    if (z === shangIdx) break;
  }
  return depth;
}

/**
 * 孟仲季：孟（寅申巳亥）深、仲（子午卯酉）浅、季（辰戌丑未）当休
 * 「孟深仲浅季当休」用于涉害深浅相等时再分高下；按该课的**本位**（地盘位）论。
 * 取值 孟=2 仲=1 季=0，越大越优先。
 */
export const MENG_JI = [1, 0, 2, 1, 0, 2, 1, 0, 2, 1, 0, 2];

/** 涉害候选排序：① 涉害深者 ② 孟深仲浅季当休 ③ 复等柔辰刚日宜 */
function sheHaiPick(cand, gan, pan) {
  const gang = GAN_YIN[GAN_IDX[gan]] === 0; // 刚日（阳干）
  const scored = cand.map((x) => ({
    x,
    shang: x.k.shang,
    d: sheHaiDepth(x.k.shang, pan),
    meng: MENG_JI[x.k.ben],
    gangPre: gang ? (x.k.i <= 2 ? 1 : 0) : (x.k.i >= 3 ? 1 : 0), // 刚日取干上课，柔日取支上课
  }));
  scored.sort((a, b) => {
    if (b.d !== a.d) return b.d - a.d;
    if (b.meng !== a.meng) return b.meng - a.meng;
    if (b.gangPre !== a.gangPre) return b.gangPre - a.gangPre;
    return 0;
  });
  return {
    pick: scored[0],
    note: '涉害法：' + scored.map((s) => ZHI[s.shang] + '涉' + s.d).join('，')
      + '；' + (scored.length > 1 && scored[0].d === scored[1].d ? '深浅相等，孟深仲浅季当休，' : '取深者，')
      + (gang ? '刚日' : '柔日') + '取' + (gang ? '干上' : '支上'),
    tie: scored.length > 1 && scored[0].d === scored[1].d
      && scored[0].meng === scored[1].meng && scored[0].gangPre === scored[1].gangPre,
  };
}

/**
 * 标「不备课」——邵彦和案07 亲批：
 * 「凡传用，若干支阴阳已先据其位，只以不备推测，不可重复取用……
 *   第四课卯加辰，乙已为干先据，何得重传？是支课不足用也。」
 * 即：四课中若某课与前面某课本位、上神全同，是为重复，不得再拿来发用。
 */
export function markChong(ks) {
  const seen = {};
  return ks.map((k) => {
    const key = k.ben + ':' + k.shang;
    if (seen[key]) return Object.assign({}, k, { chong: true });
    seen[key] = 1;
    return Object.assign({}, k, { chong: false });
  });
}

/**
 * 四 遥克法（卷一）：「神遥克日曰蒿矢，日遥克神曰弹射。四课无克号为遥，日与神兮逓互招。
 * 先取神遥克其日，如无方取日来遥。或有日克乎两神，复有两神来克日。择与日干比者用，阳日用阳阴用阴。」
 */
export function yaoKe(ks, gan, pan) {
  const gw = GAN_WU[GAN_IDX[gan]];
  const gy = GAN_YIN[GAN_IDX[gan]];
  const sh = ks.filter((k) => !k.chong).map((k) => k.shang);
  const uniq = sh.filter((z, i) => sh.indexOf(z) === i);
  let pool = uniq.filter((z) => wuKe(ZHI_WU[z], gw)); // 神遥克日
  let name = '蒿矢';
  if (!pool.length) {
    pool = uniq.filter((z) => wuKe(gw, ZHI_WU[z])); // 日遥克神
    name = '弹射';
  }
  if (!pool.length) return null;
  const same = pool.filter((z) => ZHI_YIN[z] === gy);
  const pick = same.length ? same : pool;
  return {
    zong: 4, name, chuan: pick[0], mode: 'pan',
    note: '遥克法：' + name + '（' + (name === '蒿矢' ? '神遥克日' : '日遥克神') + '），'
      + pool.map((z) => ZHI[z]).join('／') + '中与日比者取' + ZHI[pick[0]],
  };
}

/**
 * 五 昴星法（卷一）：「无遥无克昴星穷，阳仰阴俯酉位中（论初传）。刚日先辰而后日，柔日先日而后辰（论中末）。」
 * 阳仰＝取地盘酉上所临天盘支；阴俯＝取天盘酉所临的地盘位（酉之下）。
 */
export function maoXing(ks, gan, pan, offset) {
  const gang = GAN_YIN[GAN_IDX[gan]] === 0;
  const youDi = ZHI_IDX['酉'];
  const chu = gang ? pan[youDi] : m12(youDi - offset);
  return {
    zong: 5, name: '昴星', chuan: chu, mode: gang ? 'chenRi' : 'riChen',
    note: '昴星法：' + (gang ? '刚日阳仰' : '柔日阴俯') + '取酉位' + ZHI[chu]
      + '，中末' + (gang ? '先辰后日' : '先日后辰'),
  };
}

/**
 * 六 别责法（卷一）：「四课不全三课备，无遥无克别责例。刚日干合上头神，柔日支前三合取。
 * 皆以天上作初传，阴阳中末干中寄。刚三柔六共九课。」
 * 刚日：初传＝日干之合干寄宫上所临天盘支；柔日：初传＝日支三合局中「支前」一位（局内顺行至支之前一位）。
 * 中末传皆归干上神（「阴阳中末干中寄」）。
 */
export function bieZe(ks, gan, zhi, pan) {
  const gang = GAN_YIN[GAN_IDX[gan]] === 0;
  let chu;
  let why;
  if (gang) {
    const he = GAN_HE[gan];
    chu = pan[GAN_JI[he]];
    why = '刚日干合（' + gan + '合' + he + '）寄宫' + ZHI[GAN_JI[he]] + '上神' + ZHI[chu];
  } else {
    const ju = SAN_HE.find((g) => g.indexOf(zhi) >= 0) || [];
    const i = ju.indexOf(zhi);
    const front = ju[(i + 2) % 3]; // 局内顺行，支之前一位（即支的「前一合」）
    chu = pan[ZHI_IDX[front]];
    why = '柔日支前三合（' + ju.join('') + '）取' + front + '上神' + ZHI[chu];
  }
  return {
    zong: 6, name: '别责', chuan: chu, mode: 'ganShang',
    note: '别责法：' + why + '，中末归干上',
  };
}

/**
 * 七 八专法（卷一）：「两课无克号八专，阳日日阳顺行三（连本位数），阴日辰阴逆三位，中末总向日上眠。」
 * 阳日自日干寄宫顺数三位（连本位）为初传；阴日自日支逆数三位。中末传皆归干上神。
 */
export function baZhuan(ks, gan, zhi, pan) {
  const gang = GAN_YIN[GAN_IDX[gan]] === 0;
  // 「阳日日阳顺行三（连本位数）」：自日阳＝干上神顺数三位；「阴日辰阴逆三位」：自辰阴＝干阴（课二上神）逆数三位
  const chu = gang ? m12(ks[0].shang + 2) : m12(ks[1].shang - 2);
  return {
    zong: 7, name: '八专', chuan: chu, mode: 'ganShang',
    note: '八专法：' + (gang ? '阳日自日阳' + ZHI[ks[0].shang] + '顺行三' : '阴日自辰阴' + ZHI[ks[1].shang] + '逆三位')
      + '取' + ZHI[chu] + '，中末归干上',
  };
}

/**
 * 八 伏吟法（卷一）：「伏吟有克还为用，无克刚干柔取辰。迤逦刑之作中末……
 * 若也自刑为发用，次传颠倒日辰并。次传更复自刑者，冲取末传不论刑。」
 * 中末传按三刑递取（初刑为中，中刑为末），非天盘顺推。
 */
export function fuYin(ks, gan, pan, offset, hasKe) {
  const gang = GAN_YIN[GAN_IDX[gan]] === 0;
  let chu;
  let why;
  if (hasKe) {
    return null; // 有克则仍走贼克/比用/涉害，由调用方处理
  }
  chu = gang ? ks[0].shang : ks[2].shang;
  why = '伏吟无克，' + (gang ? '刚日取干上神' : '柔日取支上神') + ZHI[chu];
  return {
    zong: 8, name: '伏吟', chuan: chu, mode: 'xing',
    note: '伏吟法：' + why + '，中末迤逦相刑',
  };
}

/**
 * 九 返吟法（卷一）：「返吟有克亦为用，无克别有井栏名。若知六日该无克，丑未同干丁己辛。
 * 丑日登明未太乙，辰中日末识原因（阳日用辰，阴日用日，辰上作中，日上作末）。」
 * 无克（井栏）只六日：丁丑、己丑、辛丑、丁未、己未、辛未 —— 丑日初传亥（登明），未日初传巳（太乙）。
 */
export function fanYin(ks, gan, zhi, pan) {
  if (zhi === '丑') return { zong: 9, name: '井栏', chuan: ZHI_IDX['亥'], mode: 'chenRi', note: '返吟无克，井栏：丑日登明（亥）发用，辰上作中，日上作末' };
  if (zhi === '未') return { zong: 9, name: '井栏', chuan: ZHI_IDX['巳'], mode: 'chenRi', note: '返吟无克，井栏：未日太乙（巳）发用，辰上作中，日上作末' };
  return { zong: 9, name: '返吟', chuan: null, mode: 'pan', note: '返吟无克而不在丁己辛丑未六日之内，不妄取' };
}

/**
 * 九宗门取初传（贼克、比用、涉害）
 * @returns { name, zong, chuanIdx|null, note }
 */
export function zongMen(ks, gan, pan) {
  const all = keList(ks.filter((k) => !k.chong), gan);
  const down = all.filter((x) => x.dir === 'down'); // 下贼上优先
  const pool = down.length ? down : all.filter((x) => x.dir === 'up');

  if (!pool.length) {
    return { zong: 0, name: '', chuan: null, note: '四课无克，需走遥克/昂星/别责（未实现）' };
  }
  if (pool.length === 1) {
    const dir = pool[0].dir;
    return {
      zong: 1, name: dir === 'down' ? ZEIKE_NAME.down : ZEIKE_NAME.up,
      chuan: pool[0].k.shang, note: '贼克法：' + (dir === 'down' ? '下贼上' : '上克下') + '，独克取之',
    };
  }
  // 比用（知一）：按日干阴阳取同类阴阳之上神
  const ganYin = GAN_YIN[GAN_IDX[gan]];
  const same = pool.filter((x) => ZHI_YIN[x.k.shang] === ganYin);
  if (same.length === 1) {
    return { zong: 2, name: '知一', chuan: same[0].k.shang, note: '比用法：' + (ganYin ? '阴' : '阳') + '日取' + (ganYin ? '阴' : '阳') + '支' };
  }
  // 涉害（见机/察微）：俱比或俱不比，按深浅、孟仲季、刚柔三层层层筛选
  const cand = same.length ? same : pool;
  const r = sheHaiPick(cand, gan, pan);
  return {
    zong: 3, name: '涉害', chuan: r.pick.shang, note: r.note, tie: r.tie,
    detail: cand.map((x) => ({ shang: ZHI[x.k.shang], d: sheHaiDepth(x.k.shang, pan), meng: MENG_JI[x.k.ben] })),
  };
}

/**
 * 按节气自动定月将：看「最近一个已过的中气」——中气一到，太阳过宫，将随之换
 * 例：2026-10-01 在秋分（9/23）后、霜降（10/23）前 → 辰将天罡
 * 断案案01「十一月初四」在小雪后 → 寅将（原书即写「寅将」）
 * @returns { zhi, name, zhong, at } 拿不到返回 null（不猜）
 */
export function yueJiangOf(date) {
  try {
    const now = date || new Date();
    const ts = now.getTime();
    const table = Lunar.fromDate(now).getJieQiTable();
    let best = null;
    YUE_JIANG.forEach((y) => {
      const s = table[y.zhong];
      if (!s) return;
      const t = solarTs(s);
      if (!isNaN(t) && t <= ts && (!best || t > best.t)) best = { t, y, at: s.toYmdHms() };
    });
    if (!best) return null;
    return { zhi: best.y.zhi, name: best.y.name, zhong: best.y.zhong, at: best.at };
  } catch (e) {
    return null;
  }
}

function solarTs(s) {
  const str = s && s.toYmdHms ? s.toYmdHms() : '';
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})[ T](\d{1,2}):(\d{1,2})/.exec(str);
  if (!m) return NaN;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5])).getTime();
}

/**
 * 九宗门入口：先过伏吟/返吟/八专三道闸，再谈贼克
 * 这三门各有专法，若让它们掉进贼克法里，会算出一个「像模像样但错」的初传 ——
 * 断案案03（癸丑日辰将辰时）原书标伏吟，正是这道闸的守门用例。
 */
export function zongMenGate(ks0, gan, pan, offset) {
  const ks = markChong(ks0);
  const zhi = ks[2].benName;
  const isBaZhuan = ks[0].ben === ks[2].ben; // 干支同课＝八专形态
  const hasKe = keList(ks.filter((k) => !k.chong), gan).length > 0;

  // ① 有克：贼克 / 比用 / 涉害。伏吟、返吟、八专有克者亦从此（「伏吟有克还为用」「返吟有克亦为用」「八专论克不论遥」）
  //    ⚠️ 伏吟即使有克，中末仍「迤逦刑之」，不走天盘顺推（断案案03、案200 皆三传＝刑链）
  if (hasKe) {
    const r = zongMen(ks, gan, pan);
    if (r.chuan !== null) {
      r.mode = offset === 0 ? 'xing' : 'pan';
      if (offset === 0) r.name += '（伏吟有克）';
      else if (offset === 6) r.name += '（返吟有克）';
      else if (isBaZhuan) r.name += '（八专有克）';
      return r;
    }
  }
  // ② 无克先判盘式：伏吟 / 返吟 / 八专各有专法，且「八专论克不论遥」——不落入遥克
  if (offset === 0) return fuYin(ks, gan, pan, offset, false);
  if (offset === 6) return fanYin(ks, gan, zhi, pan);
  if (isBaZhuan) return baZhuan(ks, gan, zhi, pan);
  // ③ 四课无克 → 遥克（蒿矢 / 弹射）
  const y = yaoKe(ks, gan, pan);
  if (y) return y;
  // ④ 无遥无克 → 别责（四课不全）／昴星
  if (ks.some((k) => k.chong)) return bieZe(ks, gan, zhi, pan);
  return maoXing(ks, gan, pan, offset);
}

/**
 * 三传
 * - mode 'pan'：中末皆取本位之上神（天盘逐层）—— 通例
 * - mode 'xing'：伏吟，中末按三刑递取；初传自刑则中末取支上、干上；中传复自刑则冲取末传
 * - mode 'ganShang'：八专 / 别责，中末总归干上神
 * - mode 'chenRi'：昴星刚日、井栏，中取支上（辰上）、末取干上（日上）
 * - mode 'riChen'：昴星柔日，中取干上（日上）、末取支上（辰上）
 */
export function sanChuan(chu, pan, mode, ks) {
  let zhong;
  let mo;
  if (mode === 'xing') {
    const cz = ZHI[chu];
    if (ZI_XING.indexOf(cz) >= 0) {
      // 「若也自刑为发用，次传颠倒日辰并」：初传取自干上则中传倒取支上，初传取自支上则倒取干上
      zhong = chu === ks[0].shang ? ks[2].shang : ks[0].shang;
      // 「次传更复自刑者，冲取末传不论刑」
      const zz = ZHI[zhong];
      mo = ZI_XING.indexOf(zz) >= 0 ? ZHI_IDX[LIU_CHONG[zz]] : ZHI_IDX[SAN_XING[zz]];
    } else {
      zhong = ZHI_IDX[SAN_XING[cz]];
      const zz = ZHI[zhong];
      mo = ZI_XING.indexOf(zz) >= 0 ? ZHI_IDX[LIU_CHONG[zz]] : ZHI_IDX[SAN_XING[zz]];
    }
  } else if (mode === 'ganShang') {
    zhong = ks[0].shang;
    mo = ks[0].shang;
  } else if (mode === 'chenRi') {
    zhong = ks[2].shang;
    mo = ks[0].shang;
  } else if (mode === 'riChen') {
    zhong = ks[0].shang;
    mo = ks[2].shang;
  } else {
    zhong = pan[chu];
    mo = pan[zhong];
  }
  return {
    chu, zhong, mo, mode: mode || 'pan',
    chuName: ZHI[chu], zhongName: ZHI[zhong], moName: ZHI[mo],
  };
}

/** 昼夜：卯辰巳午未申为昼，酉戌亥子丑寅为夜 */
export function isDay(zhanShiIdx) {
  return zhanShiIdx >= 3 && zhanShiIdx <= 8;
}

/**
 * 布十二天将
 * 贵人加临「天盘」的昼贵/夜贵之宫 → 换算到地盘，再顺逆布：
 * 临子丑寅卯辰巳（0–5）顺行，临午未申酉戌亥（6–11）逆行。
 * @returns { guiDi, shun, jiang: [12] } jiang[i] = 地盘第 i 支上所乘天将
 */
export function tianJiang(gan, zhanShiIdx, pan) {
  const gr = GUI_REN[gan];
  const gui = isDay(zhanShiIdx) ? gr[0] : gr[1];
  const off = pan[0]; // offset：地盘子上所临天盘支 = 0 + offset
  const guiDi = m12(gui - off); // 天盘 gui 落在地盘何位
  const shun = guiDi <= 5;
  const jiang = new Array(12);
  for (let i = 0; i < 12; i++) {
    const step = shun ? m12(i - guiDi) : m12(guiDi - i);
    jiang[i] = TIAN_JIANG[step];
  }
  return { gui, guiDi, shun, jiang, day: isDay(zhanShiIdx) };
}

/**
 * 完整起一课
 * @param {object} q { gan, zhi, yueJiang, zhanShi } 月将与占时均用地支名或索引
 */
export function qiKeDa(q) {
  const gan = q.gan;
  const zhi = q.zhi;
  const yj = typeof q.yueJiang === 'number' ? q.yueJiang : ZHI_IDX[q.yueJiang];
  const zs = typeof q.zhanShi === 'number' ? q.zhanShi : ZHI_IDX[q.zhanShi];
  // q.offset 可直接指定天地盘差（测试用：以原文四课反推的盘为准，绕开月将传抄出入）
  const off = typeof q.offset === 'number' ? m12(q.offset) : panOffset(yj, zs);
  const pan = ZHI.map((_, i) => m12(i + off));
  const ks = siKe(gan, zhi, pan);
  const zm = zongMenGate(ks, gan, pan, off);
  const chuan = zm.chuan === null ? null : sanChuan(zm.chuan, pan, zm.mode, ks);
  const tj = tianJiang(gan, zs, pan);
  return {
    gan, zhi, yueJiang: ZHI[yj], zhanShi: ZHI[zs],
    offset: panOffset(yj, zs), pan,
    siKe: ks.map((k) => ({ i: k.i, ben: k.benName, shang: k.shangName, benIdx: k.ben, shangIdx: k.shang })),
    zong: zm, chuan, tianJiang: tj,
  };
}

export default {
  qiKeDa, tianPan, siKe, zongMen, zongMenGate, sanChuan, tianJiang, panOffset, isDay, wuKe, wuOfGan, wuOfZhi, yueJiangOf, sheHaiDepth, MENG_JI,
};
