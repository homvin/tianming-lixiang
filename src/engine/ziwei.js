/**
 * ziwei.js —— 紫微斗数排盘适配器（项目内的纯计算层）
 *
 * 口径来源：Renhuai123/ziwei-doushu（MIT）+ iztro 2.6.5（MIT）。
 * 学自 ~/.workbuddy/skills/ziwei-reading/scripts/paipan.js，逻辑逐行对齐。
 *
 * 只产出排盘结构（命身宫、五行局、十四主星、四化落宫、十二宫、大限），
 * 不产出任何吉凶断语——断语须结合格局/大限/流年综合解读，且不作绝对化表述。
 *
 * 环境：副作用引入 ziwei-core.js（UMD，挂 globalThis.iztro），
 *       H5 / 小程序 / Node 通用（core 内已把 self 换 globalThis）。
 */
import './ziwei-core.js';

const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

// 四化：十天干固定表，顺序 [禄, 权, 科, 忌]
const SI_HUA_TABLE = [
  ['廉贞', '破军', '武曲', '太阳'], // 甲
  ['天机', '天梁', '紫微', '太阴'], // 乙
  ['天同', '天机', '文昌', '廉贞'], // 丙
  ['太阴', '天同', '天机', '巨门'], // 丁
  ['贪狼', '太阴', '右弼', '天机'], // 戊
  ['武曲', '贪狼', '天梁', '文曲'], // 己
  ['太阳', '武曲', '太阴', '天同'], // 庚
  ['巨门', '太阳', '文曲', '文昌'], // 辛
  ['天梁', '紫微', '左辅', '武曲'], // 壬
  ['破军', '巨门', '太阴', '贪狼'], // 癸
];

const mod = (v, b) => ((v % b) + b) % b;
function isLeap(y) { return y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0); }
function dayOfYear(y, m, d) { return Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(y, 0, 0)) / 86400000); }
function equationOfTime(y, m, d, h = 12, mi = 0) {
  const days = isLeap(y) ? 366 : 365;
  const g = (2 * Math.PI / days) * (dayOfYear(y, m, d) - 1 + ((h + mi / 60) - 12) / 24);
  return 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
    - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
}

/** 真太阳时 → 时辰支索引（0=子…11=亥）与换日偏移 */
function trueSolar(y, m, d, h, mi, lng, lateRule) {
  const hasLng = typeof lng === 'number' && isFinite(lng);
  const lonCorr = hasLng ? (lng - 120) * 4 : 0;
  const eot = hasLng ? equationOfTime(y, m, d, h, mi) : 0;
  const total = lonCorr + eot;
  const rawSeconds = Math.round((h * 60 + mi + total) * 60);
  const dayOffset = Math.floor(rawSeconds / 86400);
  const secOfDay = mod(rawSeconds, 86400);
  const sh = Math.floor(secOfDay / 3600), sm = Math.floor((secOfDay % 3600) / 60);
  let branch = (sh >= 23 || sh < 1) ? 0 : Math.floor((sh - 1) / 2) + 1;
  let offset = dayOffset;
  if (branch === 0 && sh >= 23 && lateRule === 'next-day') offset += 1;
  return {
    corrected: hasLng, lonCorr, eot, total,
    solarClock: `${String(sh).padStart(2, '0')}:${String(sm).padStart(2, '0')}`,
    branch, dayOffset: offset,
  };
}
function shiftDate(y, m, d, off) {
  const t = new Date(Date.UTC(y, m - 1, d + off));
  return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()];
}

/** 从 "HH:MM" 取时辰支索引（未做真太阳时） */
export function hourToBranch(time) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(time || '12:00'));
  const h = m ? +m[1] : 12;
  return (h >= 23 || h < 1) ? 0 : Math.floor((h - 1) / 2) + 1;
}

/**
 * 主排盘入口。
 * @param {object} input
 *   @param {number} input.year  公历年
 *   @param {number} input.month 公历月
 *   @param {number} input.day   公历日
 *   @param {string} input.time  "HH:MM"
 *   @param {string} input.gender '男' | '女'
 *   @param {number} [input.longitude] 出生地经度（给则做真太阳时）
 *   @param {string} [input.late='next-day'] 晚子时口径
 * @returns {object} 排盘结构（见 result）
 */
export function computeZiwei(input) {
  const astro = (globalThis.iztro && globalThis.iztro.astro) || null;
  if (!astro) throw new Error('紫微引擎未载入：ziwei-core.js 未正确执行');

  let Y = Math.floor(Number(input.year));
  let M = Math.floor(Number(input.month));
  let D = Math.floor(Number(input.day));
  const tm = /^(\d{1,2}):(\d{2})$/.exec(String(input.time || '12:00'));
  const H = tm ? +tm[1] : 12, MI = tm ? +tm[2] : 0;
  const gender = input.gender === '男' || input.gender === 'male' ? '男'
    : input.gender === '女' || input.gender === 'female' ? '女' : '女';
  const lng = typeof input.longitude === 'number' ? input.longitude : undefined;
  const lateRule = input.late === 'current-day' ? 'current-day' : 'next-day';

  if (!(Y >= 1901 && Y <= 2099 && M >= 1 && M <= 12 && D >= 1 && D <= 31)) {
    throw new Error('公历生辰不合法（年须 1901–2099）');
  }

  astro.config({ yearDivide: 'normal' }); // 正月初一换年（主流派口径）

  let solarInfo = null;
  if (lng !== undefined) {
    solarInfo = trueSolar(Y, M, D, H, MI, lng, lateRule);
    if (solarInfo.dayOffset !== 0) [Y, M, D] = shiftDate(Y, M, D, solarInfo.dayOffset);
  }
  const hourIdx = solarInfo ? solarInfo.branch : hourToBranch(`${H}:${String(MI).padStart(2, '0')}`);

  const a = astro.bySolar(`${Y}-${M}-${D}`, hourIdx, gender, false, 'zh-CN');

  const yearGanCn = a.rawDates.chineseDate.yearly[0];
  const yearStemIdx = GAN.indexOf(yearGanCn);
  const sihua4 = SI_HUA_TABLE[yearStemIdx >= 0 ? yearStemIdx : 0];

  const palaces = a.palaces.map((p) => {
    const stars = {};
    for (const [kind, list] of [['major', p.majorStars], ['minor', p.minorStars], ['adjective', p.adjectiveStars]]) {
      for (const s of (list || [])) {
        stars[s.name] = { type: kind, brightness: s.brightness || '', siHua: s.mutagen || '' };
      }
    }
    return {
      name: p.name,
      stem: p.heavenlyStem, branch: p.earthlyBranch,
      isBody: p.isBodyPalace,
      major: (p.majorStars || []).map((s) => s.name),
      minor: (p.minorStars || []).map((s) => s.name),
      adjective: (p.adjectiveStars || []).map((s) => s.name),
      stars,
      daXianAge: p.decadal ? p.decadal.range : null,
      changsheng: p.changsheng12 || '',
    };
  });

  const sihuaLanding = {};
  for (let i = 0; i < 4; i++) {
    const star = sihua4[i], label = ['禄', '权', '科', '忌'][i];
    const host = palaces.find((p) => p.stars[star]);
    sihuaLanding[label] = { star, palace: host ? host.name : '（盘中未见）', branch: host ? host.branch : '' };
  }

  const daXian = palaces.filter((p) => p.daXianAge).map((p) => ({
    palace: p.name, branch: p.branch, from: p.daXianAge[0], to: p.daXianAge[1],
  })).sort((x, y) => x.from - y.from);

  const now = new Date();
  const nominalAge = now.getFullYear() - Math.floor(Number(input.year)) + 1;
  const curDaXian = daXian.find((d) => nominalAge >= d.from && nominalAge <= d.to) || null;

  return {
    input: {
      solarDate: `${input.year}-${input.month}-${input.day}`,
      clock: `${String(H).padStart(2, '0')}:${String(MI).padStart(2, '0')}`,
      gender, longitude: lng ?? null, lateZishi: lateRule,
      trueSolarTime: lng !== undefined,
    },
    chart: {
      lunarDate: a.lunarDate,
      time: a.time, timeRange: a.timeRange,
      mingGong: a.earthlyBranchOfSoulPalace, shenGong: a.earthlyBranchOfBodyPalace,
      wuxingJu: a.fiveElementsClass, mingZhu: a.soul, shenZhu: a.body,
      ziweiAt: (palaces.find((p) => p.major.includes('紫微')) || {}).branch || '',
    },
    solarCorrection: solarInfo && {
      corrected: solarInfo.corrected,
      longitudeMinutes: +solarInfo.lonCorr.toFixed(2),
      equationOfTimeMinutes: +solarInfo.eot.toFixed(2),
      correctedClock: solarInfo.solarClock, dayOffset: solarInfo.dayOffset,
      branchIndex: solarInfo.branch, branchName: ZHI[solarInfo.branch],
    },
    yearStem: yearGanCn,
    siHua: { table: sihua4, landing: sihuaLanding },
    palaces, daXian, currentAge: nominalAge, currentDaXian: curDaXian,
    hourIdx,
    notice: '本盘只呈现排盘结构与四化落宫，不作绝对化推断；解读须结合格局、大限、流年综合看待。',
  };
}

export { GAN, ZHI, SI_HUA_TABLE };
