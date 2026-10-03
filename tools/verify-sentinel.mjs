// 府邸「当前命籍」哨兵卡断言：排了盘未存盘 → 必须亮卡；存盘/同人 → 必须熄卡
// 背景：2026-09-28 教训 —— 入监后存档阁全空，命籍无处可看，第二次复发后立此存照。
import { getProfile, setProfile, clearChart } from '../src/store/session.js';
import { loadSlots, saveTo, removeAt, profileKey, slotCount, autoArchive, usedCount, autoArchiveOnFirst, promoteToMain, findSameSlot } from '../src/store/archives.js';
import { readFileSync } from 'fs';

let n = 0, bad = 0;
function ok(cond, name, extra) {
  n++;
  if (!cond) { bad++; console.log('  ✗ ' + name + (extra ? '：' + extra : '')); }
}

// ---- 桩 uni storage（progress.js 走 uni.*，Node 下手搓一个）----
const store = new Map();
globalThis.uni = {
  getStorageSync: (k) => (store.has(k) ? store.get(k) : ''),
  setStorageSync: (k, v) => { store.set(k, v); },
  removeStorageSync: (k) => { store.delete(k); },
};

// 造一份最小档案（结构对齐 chartFromLunar 产物中被用到的字段）
// 注意：profileKey = 农历+时辰+城市+性别（不含名字）——同一生辰换名字算同一人
function mkProfile(name, birth) {
  const b = birth || {};
  return {
    name: name || '',
    gender: b.gender === undefined ? 0 : b.gender,
    lunar: { y: b.y || 1987, mAbs: b.mAbs || 10, leap: false, d: b.d || 20 },
    time: b.time || '23:00',
    cityIdx: 0,
    chart: { v: 99, name: name || '监生', pillars: [], strength: { level: '身旺' }, yong: { yongWx: '土' } },
  };
}

/** 复刻 home.vue refresh 的哨兵判定（保持同步；改 home.vue 时同改这里） */
function sentinel() {
  const p = getProfile();
  const c = p && p.chart ? p.chart : null;
  if (!c) return null;
  const pk = profileKey(p);
  const slots = loadSlots();
  const inSlot = slots.some((s) => s && s.profile && profileKey(s.profile) === pk);
  if (inSlot) return null;
  const nm = String((p.name || c.name || '')).trim() || '监生';
  return { name: nm };
}

console.log('[壹] 排盘未存盘 → 哨兵亮卡');
clearChart();
ok(sentinel() === null, '无档案时不亮卡');
setProfile(mkProfile('阿辰'));
const s1 = sentinel();
ok(!!s1 && s1.name === '阿辰', '刚排盘（未存盘）亮卡，名字跟档案', JSON.stringify(s1));

console.log('[贰] 存盘后 → 哨兵熄卡（格子里已有，不重复亮）');
saveTo(0, getProfile());
ok(sentinel() === null, '存盘后哨兵熄卡');
ok(loadSlots().filter(Boolean).length === 1, '存档阁已立 1');

console.log('[叁] 同名同人改资料/改名 → 不重复亮卡');
setProfile(Object.assign({}, getProfile(), { name: '辰二' }));
ok(sentinel() === null, '同人（profileKey 相同）不亮卡');

console.log('[肆] 另一个人录入 → 亮卡；存满拒存时哨兵仍兜底');
setProfile(mkProfile('李白', { y: 1990, mAbs: 5, d: 3, time: '08:00' }));
const s2 = sentinel();
ok(!!s2 && s2.name === '李白', '新人未存盘亮卡', JSON.stringify(s2));
for (let i = 1; i < slotCount(); i++) saveTo(i, mkProfile('格' + i, { y: 1960 + i, mAbs: 3, d: 8, time: '10:00' }));
ok(loadSlots().filter(Boolean).length === slotCount(), '存档阁满格');
setProfile(mkProfile('杜甫', { y: 1975, mAbs: 8, d: 15, time: '14:00', gender: 1 }));
ok(!!sentinel(), '满格拒存的新人，哨兵照样亮卡（命籍永远有入口）');

console.log('[伍] 首次入监默认存档：autoArchive 新人立新格、同人落原格、满档拒存（2026-09-28 主人拍板）');
// 重新开一局：清存档，走「录入 → autoArchive → 哨兵应熄卡」全链
store.clear();
clearChart();
setProfile(mkProfile('初入者'));
const got1 = autoArchive(getProfile());
ok(got1 === 0, '新人首次入监自动落到第 1 格', '实际 ' + got1);
ok(sentinel() === null, '自动落档后哨兵不亮卡（格子已有此人）');
const slots1 = loadSlots();
ok(slots1[0] && slots1[0].name === '初入者', '格子里是真名');
setProfile(Object.assign({}, mkProfile('初入者'), { name: '改名者' }));
const got2 = autoArchive(getProfile());
ok(got2 === 0, '同生辰再入监 → 更新原格不另立', '实际 ' + got2);
ok(loadSlots()[0].name === '改名者', '原格名字已跟新');
const other = mkProfile('第二人', { y: 1992, mAbs: 6, d: 12, time: '06:00', gender: 1 });
setProfile(other);
ok(autoArchive(other) === 1, '第二人落到下一个空格');
for (let i = 2; i < slotCount(); i++) saveTo(i, mkProfile('填' + i, { y: 1960 + i, mAbs: 3, d: 8, time: '10:00' }));
const fullGuy = mkProfile('满档客', { y: 1971, mAbs: 9, d: 2, time: '16:00', gender: 1 });
setProfile(fullGuy);
ok(autoArchive(fullGuy) === -1, '满档时 autoArchive 拒存返回 -1（哨兵卡兜底亮卡）');
ok(!!sentinel(), '满档拒存者哨兵亮卡：命籍仍有入口');

console.log('[捌] 入监落档规则：首次自动存、二次起手动存（2026-09-28 主人拍板）');
store.clear();
setProfile(mkProfile('甲'));
ok(usedCount() === 0, '开局存档阁为空');
const f1 = autoArchiveOnFirst(getProfile());
ok(f1 === 0, '首次录入自动落到第 1 格', '实际 ' + f1);
ok(usedCount() === 1, '首次落档后已立 1');
setProfile(mkProfile('乙', { y: 1995, mAbs: 2, d: 9, time: '05:00' }));
const f2 = autoArchiveOnFirst(getProfile());
ok(f2 === -1, '第二次录入不自动落档（返回 -1，去命籍页手动存盘）', '实际 ' + f2);
ok(usedCount() === 1, '第二次录入后存档阁仍是 1 格（没被偷偷加进去）');
ok(!!sentinel(), '第二次录入者未存盘 → 哨兵亮卡（命籍仍可看）');
saveTo(1, getProfile());
ok(usedCount() === 2, '手动存盘后已立 2');

console.log('[玖] 主位：可挪位、对调不塌、本命神随主位');
const n0 = loadSlots()[0].name, n1 = loadSlots()[1].name;
ok(promoteToMain(1) === true, '第 2 格可挪上主位');
ok(loadSlots()[0].name === n1 && loadSlots()[1].name === n0, '挪位是与主位对调（不是覆盖）', loadSlots().slice(0, 2).map((s) => s && s.name).join('/'));
ok(usedCount() === 2, '挪位后总数不变（不塌不并）');
ok(promoteToMain(0) === false, '主位自己挪自己无效');
ok(promoteToMain(3) === false, '空格不能挪上主位');
const homeSrc2 = readFileSync(new URL('../src/pages/home/home.vue', import.meta.url), 'utf8');
ok(/setMain\(/.test(homeSrc2) && /promoteToMain/.test(homeSrc2), '府邸有「设为主位」入口');
ok(/销 档/.test(homeSrc2) && /delSlot\(i\)/.test(homeSrc2), '存档格有可见的「销档」按钮（不只是长按）');
ok(/slots\[0\]/.test(homeSrc2) && /chart = main.profile.chart/.test(homeSrc2), '本命神取主位（第 1 格）的盘');
const titleSrc2 = readFileSync(new URL('../src/pages/title/title.vue', import.meta.url), 'utf8');
ok(/autoArchiveOnFirst/.test(titleSrc2), '入监走「首次才自动落档」的规则');
// 2026-09-28 三次复发教训（铁律）：入监落点只有一个 —— 府邸存档页。
// 无论首次自动落档还是二次未落档，都不允许 navigateTo 命籍页。
ok(!/url:\s*'\/pages\/chart\/chart'/.test(titleSrc2), 'goShifu 绝不直接跳命籍页（三次复发铁律）');
ok(/未存盘/.test(titleSrc2), '未落档时 toast 指向府邸红卡（哨兵指路）');

console.log('[拾] 清档 → 熄卡');
clearChart();
ok(sentinel() === null, '清档后不亮卡');

console.log('[柒] 导航回归：入监 → 自动落档 → 府邸存档页（2026-09-28 主人拍板：先存档、进存档页）');
const titleSrc = readFileSync(new URL('../src/pages/title/title.vue', import.meta.url), 'utf8');
ok(/goShifu[\s\S]*?url:\s*'\/pages\/home\/home'/.test(titleSrc), 'goShifu 落到府邸（存档页，四个导航）');
ok(titleSrc.indexOf('autoArchive') > titleSrc.indexOf('goShifu'), 'goShifu 里先调自动落档（首次入监默认存档）');
ok(titleSrc.indexOf('autoArchive') < titleSrc.indexOf("/pages/home/home"), '落档在跳转之前完成（进府邸时格子里已有人）');
const homeSrc = readFileSync(new URL('../src/pages/home/home.vue', import.meta.url), 'utf8');
ok(homeSrc.indexOf('curChart') >= 0 && homeSrc.indexOf('openCur') >= 0, '府邸有当前命籍哨兵卡');

console.log('[捌] 重复录入不撒谎（2026-10-03 主人实测：同生辰再录，toast 喊「未存盘」而府邸条不亮，指路扑空）');
ok(titleSrc.indexOf('findSameSlot') >= 0, '入监页先查「这位是否已在阁中」（findSameSlot 接线）');
const dupBranch = titleSrc.slice(titleSrc.indexOf('let same = -1'), titleSrc.indexOf("url: '/pages/home/home'"));
ok(dupBranch.length > 0, '重复录入分支存在');
ok(dupBranch.indexOf('已在存档阁') >= 0 && dupBranch.indexOf('点格位即可看盘') >= 0, '重复录入说实话：指出已在第几格、点格位看盘');
ok(dupBranch.indexOf('未存盘') > dupBranch.indexOf('else'), '「未存盘」只留给真新盘分支（重复录入不再误报）');
// 行为面：findSameSlot 对同人命中、异人放过
{
  const a = mkProfile('张三', { y: 2000, mAbs: 5, d: 3, time: '12:00', gender: 0 });
  a.chart = { v: 9, name: '张三' };
  const b2 = mkProfile('李四', { y: 2000, mAbs: 5, d: 3, time: '12:00', gender: 1 }); // 仅性别不同 = 另一个人
  b2.chart = { v: 9, name: '李四' };
  store.clear();
  ok(findSameSlot(a) === -1, '空阁时 findSameSlot 返回 -1');
  saveTo(2, a);
  ok(findSameSlot(a) === 2, '同生辰同人 → 命中第 3 格（下标 2）');
  ok(findSameSlot(b2) === -1, '性别不同 = 另一个人 → 不命中');
  ok(findSameSlot(null) === -1 && findSameSlot({ chart: 1 }) === -1, '空档案不命中');
}

console.log('\n' + (bad ? '❌' : '✅') + ' 命籍哨兵断言 ' + n + ' 条' + (bad ? '，失败 ' + bad + ' 处' : '，全部通过'));
process.exit(bad ? 1 : 0);
