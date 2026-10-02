// 姓名链路验收：取名优先级 + 改名同步存档格 + 身份键口径
// 跑法：node tools/verify-name.mjs
let n = 0, bad = 0;
function A(c, msg, extra) {
  n++;
  if (!c) { bad++; console.log('  ✗ ' + msg + (extra !== undefined ? ' —— ' + extra : '')); }
}
function head(t) { console.log('\n===== ' + t + ' ====='); }

/* storage 桩（progress.js 走 uni storage） */
let mem = {};
global.uni = {
  getStorageSync: (k) => (k in mem ? mem[k] : ''),
  setStorageSync: (k, v) => { mem[k] = v; },
};

const { loadSlots, saveTo, removeAt, profileKey, displayName, syncNameToSlots, autoArchive } = await import('../src/store/archives.js');

/* ---------- 1. displayName 取名优先级 ---------- */
head('取名优先级');
A(displayName({ name: '李清照', chart: { name: '监生' } }) === '李清照', '顶层名优先');
A(displayName({ chart: { name: '旧档名' } }) === '旧档名', '无顶层名退回盘内名');
A(displayName({ chart: {} }) === '监生', '无名兜底「监生」');
A(displayName({ name: '   ' }) === '监生', '纯空格视为无名');
A(displayName({ name: ' 阿辰 ' }) === '阿辰', '名字去首尾空白');
A(displayName(null) === '监生', '空档案不抛错');

/* ---------- 2. saveTo 固化名 ---------- */
head('存档固化名');
saveTo(0, { name: '李清照', chart: { name: '监生' } });
saveTo(1, { chart: { name: '旧档名' } });
saveTo(2, { chart: {} });
const slots0 = loadSlots();
A(slots0[0].name === '李清照' && slots0[1].name === '旧档名' && slots0[2].name === '监生', '存档时按同一优先级固化');

/* ---------- 3. profileKey 身份键 ---------- */
head('身份键口径');
const P1 = { lunar: { y: 1987, mAbs: 9, leap: false, d: 20 }, time: '23:00', cityIdx: 0, gender: 0 };
const P1b = { lunar: { y: 1987, mAbs: 9, leap: false, d: 20 }, time: '23:00', cityIdx: 0, gender: 0 };
const P2t = { ...P1, time: '06:03' };
const P2c = { ...P1, cityIdx: 3 };
const P2g = { ...P1, gender: 1 };
A(profileKey(P1) === profileKey(P1b), '同生辰同时辰同城同性别 → 同键');
A(profileKey(P1) !== profileKey(P2t), '时辰不同 → 异键');
A(profileKey(P1) !== profileKey(P2c), '城市不同 → 异键');
A(profileKey(P1) !== profileKey(P2g), '性别不同 → 异键');
A(profileKey(null) === '', '空档案 → 空键（不抛错）');

/* ---------- 4. syncNameToSlots 改名同步 ---------- */
head('改名同步存档格');
// 格 0/1 = P1 本人（不同名快照），格 2 = 异人
saveTo(0, { ...P1, name: '监生', chart: { name: '监生', v: 1 } });
saveTo(1, { ...P1, name: '曾用名', chart: { name: '曾用名', v: 1 } });
saveTo(2, { lunar: { y: 1990, mAbs: 1, leap: false, d: 1 }, time: '12:00', cityIdx: 0, gender: 1, name: '路人', chart: { name: '路人', v: 1 } });
const renamed = syncNameToSlots({ ...P1, name: '李清照' });
A(renamed === 2, '同一个人的两个格都同步（实为 ' + renamed + '）');
const s1 = loadSlots();
A(s1[0].name === '李清照' && s1[1].name === '李清照', '格 0/1 已跟新名');
A(s1[0].profile.name === '李清照' && s1[0].profile.chart.name === '李清照', '快照内名字同步（弹窗/还原口径一致）');
A(s1[2].name === '路人', '异人格不被误改');
A(syncNameToSlots({ ...P1, name: '李清照' }) === 0, '名字没变时同步数为 0（幂等）');
const toDefault = syncNameToSlots({ ...P1 });
A(toDefault === 2, '名字清空 → 同步回「监生」（改名清空可回退）', toDefault);
A(loadSlots()[0].name === '监生', '清空后格名已是「监生」');
const back = syncNameToSlots({ ...P1, name: '李清照' });
A(back === 2, '再改名又同步回来', back);
A(syncNameToSlots(null) === 0, '空档案不抛错');

/* ---------- 5. 渲染层实时取名口径（与 home.vue 内联逻辑同式） ---------- */
head('渲染层实时取名');
const renderName = (s) => {
  const nm = (s.profile && (s.profile.name || (s.profile.chart && s.profile.chart.name))) || s.name || '';
  return String(nm).trim() || '监生';
};
A(renderName({ name: '监生', profile: { name: undefined, chart: { name: '监生' } } }) === '监生', '全无名 → 监生');
A(renderName({ name: '监生', profile: { name: '李清照', chart: { name: '监生' } } }) === '李清照', '渲染层不依赖固化名');

/* ---------- 6. autoArchive 入监即立档 ---------- */
head('入监即立档');
// 清阁重来：直接置空
[0, 1, 2, 3, 4].forEach((i) => removeAt(i));
const PA = { ...P1, name: '11', chart: { name: '11', v: 1 } };
const r1 = autoArchive(PA);
A(r1 === 0, '空阁首档落第 0 格（实为 ' + r1 + '）');
A(loadSlots()[0] && loadSlots()[0].name === '11', '立档后格 0 有名');
A(loadSlots().filter(Boolean).length === 1, '只占一格');
// 同人再入监：更新原格，不重复占格
const r2 = autoArchive({ ...P1, name: '一一', chart: { name: '一一', v: 2 } });
A(r2 === 0, '同人格更新原格（实为 ' + r2 + '）');
A(loadSlots().filter(Boolean).length === 1, '同人不新增格');
A(loadSlots()[0].name === '一一' && loadSlots()[0].profile.chart.v === 2, '格内名字与快照已更新');
// 异人落第一个空位
const PB = { ...P1, gender: 1, name: '路人', chart: { name: '路人' } };
const r3 = autoArchive(PB);
A(r3 === 1, '异人落第一个空位（实为 ' + r3 + '）');
// 无效档案
A(autoArchive(null) === -1 && autoArchive({ name: 'x' }) === -1, '空档案/无盘档案不落格');
// 填满后温和拒绝
saveTo(2, { ...P1, time: '01:00', name: '丙', chart: {} });
saveTo(3, { ...P1, time: '02:00', name: '丁', chart: {} });
saveTo(4, { ...P1, time: '03:00', name: '戊', chart: {} });
const r4 = autoArchive({ ...P1, time: '04:00', name: '己', chart: { name: '己' } });
A(r4 === -1, '五格全满返回 -1（实为 ' + r4 + '）');
A(loadSlots().filter(Boolean).length === 5, '满档拒绝后不落格');
// 销一格后可再立
removeAt(2);
const r5 = autoArchive({ ...P1, time: '04:00', name: '己', chart: { name: '己' } });
A(r5 === 2, '销格后新档补位（实为 ' + r5 + '）');

console.log((bad ? '❌' : '✅') + ' 姓名链路断言 ' + n + ' 条' + (bad ? '，失败 ' + bad + ' 处' : '，全部通过'));
process.exit(bad ? 1 : 0);
