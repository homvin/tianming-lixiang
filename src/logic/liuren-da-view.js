/**
 * 大六壬 · 起一课（展示层）
 *
 * 分工：src/logic/liuren-da.js 管「算得对不对」，这一层管「说给人听」——
 * 把引擎的索引结果翻成天地盘、四课、三传、课体、天将，再配一段白话与溯源。
 * 页面只管渲染，不掺算法；verify-liuren-ke.mjs 直接在这一层跑断言（Node 可直跑）。
 *
 * ⚠️ 口径：只陈列课式结构，不判事、不承诺结果 —— 与今日一课（小六壬）同一条规矩。
 */

import { Lunar } from '../engine/esm/lunar.js';
import { solarTst, shichenIndex, pad2 } from './course-clock.js';
import { qiKeDa, yueJiangOf, wuKe } from './liuren-da.js';
import { ZHI, ZHI_IDX, GAN_WU, GAN_IDX, ZHI_WU, TIAN_JIANG } from '../data/liuren-da-base.js';
import {
  ZHI_JIANG, KE_TI, KE_TI_NONE, JIANG_BAI, DA_STEPS_NAME, SIKE_NAME, CHUAN_NAME,
  DA_SRC, DA_DISCLAIMER,
} from '../data/liuren-da-copy.js';

const m12 = (n) => ((n % 12) + 12) % 12;

/** 支：名或索引一律转索引 */
function zIdx(v, def) {
  if (v === null || v === undefined || v === '') return def;
  if (typeof v === 'number') return m12(v);
  const i = ZHI_IDX[String(v)];
  return i === undefined ? def : i;
}

/** 当日日柱：『甲子』→ ['甲','子']。拿不到返回 null（绝不抛，页面降级） */
export function dayGanZhi(d) {
  try {
    const gz = Lunar.fromDate(d || new Date()).getDayInGanZhi();
    if (!gz || gz.length < 2) return null;
    return [gz[0], gz[1]];
  } catch (e) {
    return null;
  }
}

/** 课体基础名：剥掉引擎加的「（伏吟有克）」这类后缀 */
export function keTiBase(name) {
  const s = String(name || '');
  const i = s.indexOf('（');
  return i >= 0 ? s.slice(0, i) : s;
}

/**
 * 盘式补注：课名括号里的那半句说的是「天地盘是什么盘式」，
 * 而括号前那半句说的是「初传怎么取的」——两件事，缺一件读课就读偏了。
 * 例：「元首（伏吟有克）」＝初传走上克下，但盘是伏吟，中末要走三刑。
 */
const PAN_SHI = {
  '伏吟有克': '伏吟：天地盘同位，诸神各归本家；中末以三刑递取，不走天盘顺推。',
  '返吟有克': '返吟：天地盘对冲，动之极；取传仍从贼克，盘却是对冲之盘。',
  '八专有克': '八专：干支同课，阴阳不分；中末总归干上。',
};

/**
 * 起一课（展示数据）
 * @param {object} o
 *   date      起课时刻（Date），默认此刻
 *   lng       经度（真太阳时用），默认 120
 *   zhanShi   占时（支名或索引），不给则按真太阳时时辰
 *   yueJiang  月将（支名或索引），不给则按中气过宫自动定
 *   gan/zhi   日干 / 日支，不给则按当日日柱
 * @returns { ok, why, ... }
 */
export function daKeView(o) {
  const opt = o || {};
  const now = opt.date || new Date();
  const lng = opt.lng === undefined || opt.lng === null ? 120 : Number(opt.lng);

  const tst = solarTst(now, lng);
  const zsIdx = zIdx(opt.zhanShi, shichenIndex(tst.hour));
  const day = dayGanZhi(now);
  if (!day) return { ok: false, why: '拿不到当日干支，先换个日子试试。' };
  const gan = opt.gan || day[0];
  const zhi = opt.zhi || day[1];

  let yjIdx;
  let yjRaw;
  if (opt.yueJiang !== undefined && opt.yueJiang !== null && opt.yueJiang !== '') {
    yjIdx = zIdx(opt.yueJiang, 0);
    yjRaw = { name: ZHI_JIANG[yjIdx], zhong: '', at: '' };
  } else {
    yjRaw = yueJiangOf(now);
    if (!yjRaw) return { ok: false, why: '拿不到节气，定不了月将 —— 先换个日子试试。' };
    // ⚠️ yueJiangOf 返回的 zhi 是**索引**（YUE_JIANG 表里的写法），不是支名 ——
    //    直接拿去拼文案会写出「4将天罡」这种鬼话，故一律在此转成支名再用。
    yjIdx = zIdx(yjRaw.zhi, 0);
  }
  const yj = { zhi: ZHI[yjIdx], name: yjRaw.name || ZHI_JIANG[yjIdx], zhong: yjRaw.zhong || '', at: yjRaw.at || '' };

  const ke = qiKeDa({ gan, zhi, yueJiang: yjIdx, zhanShi: zsIdx });
  const tj = ke.tianJiang;

  /** 天盘第 z 支上所乘的天将（贵人加的是天盘宫，故以 gui 起算，顺逆由临宫定） */
  function jiangOn(z) {
    const step = tj.shun ? m12(z - tj.gui) : m12(tj.gui - z);
    return TIAN_JIANG[step];
  }

  // ---- 天地盘：地盘位 i 上临天盘 pan[i]，该天盘支乘将 jiangOn(pan[i]) ----
  const pan = ZHI.map((di, i) => {
    const tianIdx = ke.pan[i];
    return {
      di, tian: ZHI[tianIdx], tianIdx, diIdx: i,
      jiang: jiangOn(tianIdx),
      yueName: ZHI_JIANG[tianIdx],
    };
  });

  // ---- 四课 ----
  const siKeRows = ke.siKe.map((k, i) => {
    const bw = i === 0 ? GAN_WU[GAN_IDX[gan]] : ZHI_WU[k.benIdx];
    const sw = ZHI_WU[k.shangIdx];
    let keTag = '';
    if (wuKe(sw, bw)) keTag = '上克下';
    else if (wuKe(bw, sw)) keTag = '下贼上';
    return {
      i: k.i, name: SIKE_NAME[i] || '',
      ben: k.ben, shang: k.shang,
      jiang: jiangOn(k.shangIdx),
      keTag, chong: !!k.chong,
    };
  });

  // ---- 课体 ----
  const base = keTiBase(ke.zong.name);
  const ti = (base && KE_TI[base]) || KE_TI_NONE;

  // ---- 三传 ----
  const chuan = ke.chuan;
  const chuanItems = chuan ? [chuan.chu, chuan.zhong, chuan.mo].map((z, i) => ({
    pos: CHUAN_NAME[i],
    zhi: ZHI[z],
    yueName: ZHI_JIANG[z],
    jiang: jiangOn(z),
    jiangBai: JIANG_BAI[jiangOn(z)] || '',
  })) : [];

  // ---- 白话 ----
  const siKeStr = siKeRows.map((r) => r.name + r.shang).join('、');
  const chuanStr = chuan ? [chuan.chuName, chuan.zhongName, chuan.moName].join(' → ') : '';
  const jiangStr = chuanItems.map((c) => c.pos + c.zhi + '乘' + c.jiang).join('，');

  const head = {
    dateStr: now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate()),
    clockStr: tst.clockStr,
    tstStr: tst.str,
    lngLabel: '东经 ' + Number(lng).toFixed(1) + '°（较北京时间 ' + tst.deltaLabel + '）',
    shichen: ZHI[zsIdx] + '时',
    ganZhi: gan + zhi,
    gan, zhi,
    yueJiang: yj.zhi + '将' + yj.name,
    yueJiangZhi: yj.zhi,
    yueJiangName: yj.name,
    zhong: yj.zhong,
    zhongAt: yj.at,
    zhanShi: ZHI[zsIdx],
    offset: ke.offset,
    dayNight: tj.day ? '昼' : '夜',
  };

  const steps = [
    DA_STEPS_NAME[0] + '：' + (yj.zhong
      ? '此刻在' + yj.zhong + '之后（' + (yj.at || '') + '），太阳过' + yj.zhi + '宫 —— ' + yj.zhi + '将' + yj.name + '。'
      : '手动指定 —— ' + yj.zhi + '将' + yj.name + '。'),
    DA_STEPS_NAME[1] + '：真太阳时 ' + tst.str + '（钟表 ' + tst.clockStr + '），落在' + ZHI[zsIdx] + '时。',
    DA_STEPS_NAME[2] + '：' + yj.zhi + '将加' + ZHI[zsIdx] + '时，天地盘相差 ' + ke.offset + ' 位 —— 地盘子上见天盘' + ZHI[ke.pan[0]] + '。',
    DA_STEPS_NAME[3] + '：' + gan + '寄' + ZHI[ke.siKe[0].benIdx] + '宫，' + ZHI[ke.siKe[0].benIdx] + '上见' + ke.siKe[0].shang
      + '，为干上神；' + ke.siKe[0].shang + '上见' + ke.siKe[1].shang + '，为干阴；'
      + '日支' + zhi + '上见' + ke.siKe[2].shang + '，为支上；' + ke.siKe[2].shang + '上见' + ke.siKe[3].shang + '，为支阴。',
    DA_STEPS_NAME[4] + '：' + (ke.chuan ? ke.zong.note + ' —— 课名「' + base + '」，取' + chuan.chuName + '为初传。'
      : '九宗门皆不合，历象不妄取。'),
    DA_STEPS_NAME[5] + '：' + (chuan
      ? '初传' + chuan.chuName + '、中传' + chuan.zhongName + '、末传' + chuan.moName
        + '；布十二天将，贵人加' + ZHI[tj.gui] + '，' + (tj.shun ? '顺' : '逆') + '行（' + (tj.day ? '昼贵' : '夜贵') + '）。'
      : '课不成，天将不布。'),
  ];

  const bai = chuan
    ? gan + zhi + '日，' + yj.zhi + '将' + ZHI[zsIdx] + '时，天地盘相差 ' + ke.offset + ' 位。'
      + '四课：' + siKeStr + '。课体「' + base + '」，' + ti.yi
      + '三传：' + chuanStr + '；' + jiangStr + '。'
    : gan + zhi + '日，' + yj.zhi + '将' + ZHI[zsIdx] + '时：九宗门皆不合，这一课历象不妄取 —— 换个时辰或日子再来。';

  return {
    ok: true,
    why: '',
    head,
    pan,
    siKe: siKeRows,
    keTi: {
      name: base, full: ke.zong.name,
      yi: ti.yi, jue: ti.jue, src: ti.src, note: ke.zong.note, zong: ke.zong.zong,
      extra: (/（([^）]+)）/.exec(ke.zong.name) || [])[1] ? (PAN_SHI[(/（([^）]+)）/.exec(ke.zong.name) || [])[1]] || '') : '',
    },
    chuan: chuan ? { chu: chuan.chuName, zhong: chuan.zhongName, mo: chuan.moName, mode: chuan.mode, items: chuanItems } : null,
    tianJiang: {
      gui: ZHI[tj.gui], guiDi: ZHI[tj.guiDi], shun: tj.shun, dayNight: tj.day ? '昼' : '夜',
      list: pan.map((p) => ({ zhi: p.tian, jiang: p.jiang })),
    },
    steps,
    bai,
    src: DA_SRC,
    disclaimer: DA_DISCLAIMER,
    // 引擎原始结果（调试 / 断言用，页面一般不直接读）
    raw: ke,
  };
}

export default { daKeView, dayGanZhi, keTiBase };
