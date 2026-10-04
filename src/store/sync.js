// 跨设备同步：把本机三类数据备份到云端，换设备一键恢复
//   1) chart  命盘档案（生辰与排盘）
//   2) prog   学习进度（通关、声望、收集）
//   3) course 日课记录 / 相续 / 已读帖 / 灵泉
//
// 加固两处（2026-09-29 主人拍板）：
//   ① 版本号 + 冲突检测：payload 带 _v（单调递增版本号）与 _ts/_did；
//      上传/恢复前先轻量探测云端时间戳，若「云端比上次对齐更新」且「本机也有未上传的改动」
//      → 判定为双写冲突，停下来问主人，绝不静默覆盖任何一边。
//   ② 增量同步：以 kind 为粒度，内容 hash 没变就不发请求；探测只取 kind/updated_at
//      不拉 payload，省流量。
// 未登录不丢数据：所有写入仍落本机，登录后一键补传。
import { load, save, resetCache } from './progress.js';
import { getCloud, cloudOK, cloudSession } from './cloud.js';
import { setProfile } from './session.js';
import { CLOUD_TABLE } from './cloud-config.js';

const META = 'tdca_syncmeta';
const DID = 'tdca_did';
const GROUPS = {
  chart: ['tdca_chart'],
  prog: ['tdca_prog'],
  // tdca_anytime = 随时课（2026-10-03 新增），漏了它换设备就丢当天次数
  // tdca_studylog = 学习足迹（2026-10-04 新增），漏了它学习格在换设备后对不上账
  course: ['tdca_course', 'tdca_streak', 'tdca_notes', 'tdca_courselog', 'tdca_anytime', 'tdca_plan21', 'tdca_studylog'],
};
export const GROUP_LABEL = { chart: '命盘档案', prog: '学习进度', course: '日课与灵泉' };

function meta() {
  try { return load(META, null) || {}; } catch (e) { return {}; }
}
function saveMeta(m) {
  try { save(META, m); } catch (e) { /* 存不下也不影响主流程 */ }
}
/** 本机设备标识：冲突时好判断是哪台设备改的 */
function did() {
  let v = null;
  try { v = load(DID, null); } catch (e) { v = null; }
  if (!v) {
    v = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    try { save(DID, v); } catch (e) { /* 存不下就用当次随机值 */ }
  }
  return v;
}
function hash(v) {
  const s = JSON.stringify(v === undefined ? null : v);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h + ':' + s.length;
}
export function readGroup(kind) {
  const keys = GROUPS[kind] || [];
  const o = {};
  keys.forEach((k) => { o[k] = load(k, null); });
  return o;
}
function hasData(o) {
  return Object.keys(o || {}).some((k) => o[k] !== null && o[k] !== undefined);
}
/** 去掉空键再上传 —— 增量的一部分：不带无用字节 */
function slim(o) {
  const r = {};
  Object.keys(o || {}).forEach((k) => { if (o[k] !== null && o[k] !== undefined) r[k] = o[k]; });
  return r;
}
/** 打包：带上版本号与来源设备（旧版裸数据也能解） */
function pack(data, ver) {
  return { _v: ver, _ts: Date.now(), _did: did(), data: slim(data) };
}
/** 解包：兼容上线初期没带版本号的旧备份 */
function unpack(p) {
  if (p && typeof p === 'object' && typeof p._v === 'number' && p.data) {
    return { data: p.data || {}, ver: p._v, ts: p._ts || 0, did: p._did || '' };
  }
  return { data: p || {}, ver: 0, ts: 0, did: '' };
}
function writeGroup(kind, o) {
  (GROUPS[kind] || []).forEach((k) => {
    if (o && o[k] !== undefined && o[k] !== null) save(k, o[k]);
  });
  // 落盘后要刷新内存缓存，否则页面还读旧值
  if (kind === 'chart' && o && o.tdca_chart) {
    try { setProfile(o.tdca_chart); } catch (e) { /* 旧档结构异常就跳过 */ }
  }
  if (kind === 'prog') {
    try { resetCache(); } catch (e) { /* 无此导出时忽略 */ }
  }
}
/** 读取某类的同步基线（兼容旧 meta：直接挂在根上的 {hash,ts}） */
function kindMeta(m, kind) {
  return (m.kinds && m.kinds[kind]) || m[kind] || {};
}
function setKindMeta(m, kind, v) {
  if (!m.kinds) m.kinds = {};
  m.kinds[kind] = v;
  if (m[kind]) delete m[kind];
}
/** 本机这一类是否有「还没传上去」的改动 */
function localDirty(m, kind) {
  const prev = kindMeta(m, kind);
  if (!prev.hash) return false;
  return prev.hash !== hash(readGroup(kind));
}

const UNSUPPORTED = '云同步目前只在已发布的网页端可用（小程序端待开通）';
const CONFLICT_MSG = '云端有更新的备份（另一台设备改过）。继续会覆盖云端，确定吗？';

/** 轻量探测：只取 kind/updated_at，不拉 payload（省流量） */
async function probeRemote(c) {
  let res;
  try {
    res = await c.database.from(CLOUD_TABLE).select('kind, updated_at');
  } catch (e) {
    return { ok: false };
  }
  if (!res || res.error) return { ok: false };
  const map = {};
  ((res && res.data) || []).forEach((r) => {
    map[r.kind] = Date.parse(r.updated_at || '') || 0;
  });
  return { ok: true, map };
}

/** 上传本机数据到云端
 *  @param {boolean} force   忽略「没变化」判断，全部重传
 *  @param {boolean} resolve 主人已确认：冲突时也用本机覆盖云端
 */
export async function pushAll(force, resolve) {
  if (!cloudOK()) return { ok: false, msg: UNSUPPORTED };
  const c = getCloud();
  if (!c) return { ok: false, msg: '云服务未就绪' };
  const s = await cloudSession();
  if (!s) return { ok: false, msg: '请先登录', needLogin: true };

  const m = meta();
  const pr = await probeRemote(c);
  const remote = pr.ok ? pr.map : {};
  const pushed = [];
  const conflicts = [];

  for (const kind of Object.keys(GROUPS)) {
    const local = readGroup(kind);
    if (!hasData(local)) continue;
    const h = hash(local);
    const prev = kindMeta(m, kind);
    const changed = prev.hash !== h;
    if (!force && !changed) continue; // 增量：没变就不浪费一次请求

    const remoteTs = remote[kind] || 0;
    const baseTs = prev.baseTs || 0;
    // 双写冲突：云端在我上次对齐之后被别的设备改过，本机自己也有新改动
    if (!resolve && changed && remoteTs > baseTs + 1000) {
      conflicts.push(kind);
      continue;
    }
    const ver = (prev.baseVer || 0) + 1;
    const now = new Date().toISOString();
    let res;
    try {
      res = await c.database.from(CLOUD_TABLE).upsert(
        { kind, payload: pack(local, ver), updated_at: now },
        { onConflict: 'owner_id,kind' },
      ).select();
    } catch (e) {
      return { ok: false, msg: '网络不通，备份没做成', pushed, conflicts };
    }
    if (res && res.error) return { ok: false, msg: '备份失败：' + (res.error.message || '云端拒绝了这次写入'), pushed, conflicts };
    if (Array.isArray(res && res.data) && res.data.length === 0) {
      return { ok: false, msg: '备份被拒绝（这条数据好像不是你的）', pushed, conflicts };
    }
    setKindMeta(m, kind, { hash: h, ts: Date.parse(now), baseTs: Date.parse(now), baseVer: ver });
    pushed.push(kind);
  }
  m.lastSync = Date.now();
  saveMeta(m);

  if (conflicts.length) {
    return {
      ok: false,
      conflict: conflicts,
      pushed,
      msg: CONFLICT_MSG,
      detail: conflicts.map((k) => GROUP_LABEL[k]).join('、'),
    };
  }
  return {
    ok: true,
    pushed,
    msg: pushed.length ? ('已备份：' + pushed.map((k) => GROUP_LABEL[k]).join('、')) : '本机暂时没有需要备份的数据',
  };
}

/** 从云端恢复
 *  @param {boolean} force   忽略时间判断，全部拉下
 *  @param {boolean} resolve 主人已确认：冲突时也用云端覆盖本机
 */
export async function pullAll(force, resolve) {
  if (!cloudOK()) return { ok: false, msg: UNSUPPORTED };
  const c = getCloud();
  if (!c) return { ok: false, msg: '云服务未就绪' };
  const s = await cloudSession();
  if (!s) return { ok: false, msg: '请先登录', needLogin: true };

  let res;
  try {
    res = await c.database.from(CLOUD_TABLE).select('kind, payload, updated_at');
  } catch (e) {
    return { ok: false, msg: '网络不通，没能读到云端备份' };
  }
  if (res && res.error) return { ok: false, msg: '读取失败：' + (res.error.message || '') };
  const rows = (res && res.data) || [];
  if (!rows.length) return { ok: true, pulled: [], msg: '云端还没有备份 —— 先在这台设备上点「立即备份」' };

  const m = meta();
  const pulled = [];
  const conflicts = [];
  rows.forEach((r) => {
    if (!GROUPS[r.kind]) return;
    const kind = r.kind;
    const remote = unpack(r.payload);
    const remoteTs = Date.parse(r.updated_at || '') || 0;
    const prev = kindMeta(m, kind);
    const baseTs = prev.baseTs || 0;
    const localEmpty = !hasData(readGroup(kind));

    if (!force) {
      if (!localEmpty && remoteTs <= baseTs + 1000) return; // 云端不比基线新，跳过
    }
    // 本机有未上传的改动，云端又更新 → 双写冲突，先问主人
    if (!resolve && !localEmpty && localDirty(m, kind) && remoteTs > baseTs + 1000) {
      conflicts.push(kind);
      return;
    }
    writeGroup(kind, remote.data || {});
    setKindMeta(m, kind, {
      hash: hash(readGroup(kind)), ts: remoteTs, baseTs: remoteTs, baseVer: remote.ver || 0,
    });
    pulled.push(kind);
  });
  m.lastSync = Date.now();
  saveMeta(m);

  if (conflicts.length) {
    return {
      ok: false,
      conflict: conflicts,
      pulled,
      msg: '本机也有没备份的改动，恢复会覆盖它。确定用云端覆盖本机吗？',
      detail: conflicts.map((k) => GROUP_LABEL[k]).join('、'),
    };
  }
  return {
    ok: true,
    pulled,
    msg: pulled.length ? ('已恢复：' + pulled.map((k) => GROUP_LABEL[k]).join('、')) : '本机已是最新，无需恢复',
  };
}

/** 登录后自动走一遍：先恢复（换设备场景），再补传本机新数据 */
export async function autoSync() {
  if (!cloudOK()) return null;
  const s = await cloudSession();
  if (!s) return null;
  const p = await pullAll(false, false);
  const u = await pushAll(false, false);
  return {
    pulled: (p && p.pulled) || [],
    pushed: (u && u.pushed) || [],
    conflict: [].concat((p && p.conflict) || [], (u && u.conflict) || []),
  };
}

/** 同步面板状态 */
export function syncState() {
  const m = meta();
  return { supported: cloudOK(), lastSync: m.lastSync || 0 };
}

/** 本机待备份的类别（不联网，纯本地比对；给面板显示「N 项待备份」） */
export function pendingPush() {
  const m = meta();
  return Object.keys(GROUPS).filter((k) => {
    if (!hasData(readGroup(k))) return false;
    return kindMeta(m, k).hash !== hash(readGroup(k));
  });
}
