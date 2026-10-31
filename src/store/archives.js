// 命籍存档阁：一卷命籍占一格，全员统一 5 格。
// 说明：付费会员体系已按合规要求整体移除（2026-09-30），不再区分普通/会员格数。
// 日后若要恢复，把 tdca_member 的读写、isVip()、VIP_N 三处从 git 历史取回即可。
import { load, save, prog, saveProg, repTotal, addCredit } from './progress.js';
import { SLOT_PRICE, SLOT_BASE_N, SLOT_MAX_N, REP_COPY } from '../data/rep-price.js';
import { TEST_OPEN } from '../logic/test-open.js';

const KEY = 'tdca_archives';
/** 基础格数：人人都有 5 格；再往上要拿官声买（2026-10-03 新开的消耗点） */
const SLOT_N = SLOT_BASE_N;

/**
 * 已用官声加购的格数（0..SLOT_PRICE.length）。
 * ⚠️ 老档 p.slots 不存在 → Number(undefined)=NaN → 走 !(n>=0) 兜底返回 0，**零破坏**。
 *    （没去改 progress.js 的 ensure 补字段，就是为了让旧档一条不动。）
 */
export function slotExtra() {
  const n = Math.floor(Number(prog().slots));
  if (!(n >= 0)) return 0;
  return Math.min(SLOT_PRICE.length, n);
}

/** 当前总格数 = 基础 5 + 已加购 */
export function slotCount() {
  return SLOT_N + slotExtra();
}

/** 下一个可买格位的价钱；已到上限返回 null */
export function nextSlotPrice() {
  const i = slotExtra();
  return i < SLOT_PRICE.length ? SLOT_PRICE[i] : null;
}

/** 下一个可买的是第几格（1 起）；买满了返回 0 */
export function nextSlotNo() {
  const i = slotExtra();
  return i < SLOT_PRICE.length ? SLOT_BASE_N + i + 1 : 0;
}

/**
 * 以官声开下一格。@param {boolean} [pay] false = 只探路，页面拿去弹确认。
 * @returns {{ok, paid, lack, price, no, need, done, word}}
 *   need=true ← 要付或有得买；lack>0 ← 官声不够，账上一分未动；done=true ← 已到 8 格上限
 */
export function buySlot(pay) {
  const price = nextSlotPrice();
  if (price === null) {
    return { ok: false, paid: 0, lack: 0, price: 0, no: 0, need: false, done: true, word: '八格已全开，再没有地方放新命籍了' };
  }
  const no = nextSlotNo();
  if (!pay) return { ok: false, paid: 0, lack: 0, price, no, need: true, done: false, word: '' };
  const rep = repTotal();
  if (!TEST_OPEN && rep < price) {
    const lack = price - rep;
    return { ok: false, paid: 0, lack, price, no, need: true, done: false, word: REP_COPY.lack(lack) };
  }
  if (!TEST_OPEN) addCredit(-price);
  const p = prog();
  p.slots = slotExtra() + 1;
  saveProg();
  return { ok: true, paid: price, lack: 0, price, no, need: false, done: false, word: '第 ' + no + ' 格已开 · 官声 -' + price };
}

/** 取全部格位：定长数组，空位为 null。多出的旧档保留但不显示 */
export function loadSlots() {
  const n = slotCount();
  const arr = load(KEY, []);
  const out = [];
  for (let i = 0; i < n; i++) out.push(arr[i] || null);
  return out;
}

/** 存入第 i 格（i 从 0 起）。profile 为 session 的完整档案，读出时原样还原 */
export function saveTo(i, profile) {
  const arr = load(KEY, []);
  // 名字：档案顶层优先（title 录入页新存），旧档退回盘内名字，兜底「监生」
  const nm = (profile && (profile.name || (profile.chart && profile.chart.name))) || '';
  arr[i] = {
    name: String(nm).trim() || '监生',
    t: Date.now(),
    profile,
  };
  save(KEY, arr);
}

/** 清空第 i 格（不动后面的格子，位置固定） */
export function removeAt(i) {
  const arr = load(KEY, []);
  arr[i] = null;
  save(KEY, arr);
}

/** 已立命籍格数 */
export function usedCount() {
  return loadSlots().filter(Boolean).length;
}

/**
 * 入监落档：仅「存档阁为空」的首次录入自动立档。
 * 已有档案（第二次及以后录入）一律不自动落，返回 -1 —— 由玩家在命籍页点「存盘」收进阁。
 * （2026-09-28 主人拍板：第一次默认存，之后要手动存。）
 * @returns {number} 落到的格位序号（0 起）；不落返回 -1
 */
export function autoArchiveOnFirst(profile) {
  if (usedCount() > 0) return -1;
  return autoArchive(profile);
}

/**
 * 把第 i 格挪上主位（第 1 格）：与主位对调，位置不塌、不并。
 * 主位即「当前命籍」——本命神、观象各卡都跟着主位走。
 * @returns {boolean} 是否成功（i<=0 或该格为空返回 false）
 */
export function promoteToMain(i) {
  if (!i || i <= 0) return false;
  const arr = load(KEY, []);
  const b = arr[i];
  if (!b) return false;
  const a = arr[0] || null;
  arr[0] = b;
  arr[i] = a;
  save(KEY, arr);
  return true;
}

/** 档案身份键：同农历生辰 + 同时辰 + 同城市 + 同性别，视为同一个人（改名同步用） */
export function profileKey(p) {
  if (!p) return '';
  return JSON.stringify([p.lunar || null, p.time === undefined ? '' : p.time, p.cityIdx === undefined ? '' : p.cityIdx, p.gender === undefined ? '' : p.gender]);
}

/** 档案当前显示名：顶层名 > 盘内名 > 「监生」 */
export function displayName(p) {
  const nm = (p && (p.name || (p.chart && p.chart.name))) || '';
  return String(nm).trim() || '监生';
}

/**
 * 改名同步：把档案的当前名字写进所有同一个人的格位（含快照内名字），
 * 主人改完名回命籍，存档阁立即跟名，不用重新存档。返回同步格数。
 */
export function syncNameToSlots(profile) {
  if (!profile) return 0;
  const name = displayName(profile);
  const key = profileKey(profile);
  if (!key) return 0;
  const arr = load(KEY, []);
  let n = 0;
  for (let i = 0; i < arr.length; i++) {
    const s = arr[i];
    if (s && s.profile && profileKey(s.profile) === key) {
      if (s.name !== name) { s.name = name; n++; }
      if (s.profile) {
        s.profile.name = name;
        if (s.profile.chart) s.profile.chart.name = name;
      }
    }
  }
  if (n) save(KEY, arr);
  return n;
}

/**
 * 入监即立档：同一个人（身份键同）更新原格，新人落第一个空位；全满返回 -1。
 * 主人填完生辰点「入监学习」，命籍存档阁立即可见，不再要求手动存档。
 * @returns {number} 格位下标（i 从 0 起），-1 = 档案无效或格位已满
 */
export function autoArchive(profile) {
  if (!profile || !profile.chart) return -1;
  const key = profileKey(profile);
  if (!key) return -1;
  const arr = load(KEY, []);
  for (let i = 0; i < arr.length; i++) {
    const s = arr[i];
    if (s && s.profile && profileKey(s.profile) === key) {
      saveTo(i, profile);
      return i;
    }
  }
  const n = slotCount();
  for (let i = 0; i < n; i++) {
    if (!arr[i]) {
      saveTo(i, profile);
      return i;
    }
  }
  return -1;
}

/**
 * 查这个人是否已在阁中：同身份键（农历+时辰+城市+性别）的格位下标，没有返回 -1。
 * 2026-10-03 加：入监页用它分辨「真新盘」与「重复录入」——
 * 重复录入不能再喊「未存盘，红卡可去存盘」（府邸哨兵条对已入阁的人不亮，喊了也找不到）。
 */
export function findSameSlot(profile) {
  const key = profileKey(profile);
  if (!key) return -1;
  const arr = load(KEY, []);
  for (let i = 0; i < arr.length; i++) {
    const s = arr[i];
    if (s && s.profile && profileKey(s.profile) === key) return i;
  }
  return -1;
}

export default { slotCount, loadSlots, saveTo, removeAt, profileKey, displayName, syncNameToSlots, autoArchive, usedCount, autoArchiveOnFirst, promoteToMain, findSameSlot, slotExtra, nextSlotPrice, nextSlotNo, buySlot };
