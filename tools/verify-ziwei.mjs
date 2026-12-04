/**
 * 紫微斗数接入 · 专项防回归（2026-12-02 新增）
 *
 * 对应：把紫微接进历象，占底栏中间格（原「二十一日」位置），
 *       完整排盘页 · 免费开放 · 优先复用命籍主位。
 *
 * 七组防线：
 *   [一] 引擎口径：主人盘 / 截图盘 / 时辰映射 / 四化十干表 / 真太阳时 / 晚子时两派
 *   [二] 引擎零外部依赖：单文件 UMD、globalThis 兼容、无 require('iztro')
 *   [三] 页面五段：命身宫卡 / 十二宫盘面 / 四化落宫 / 白话解读 / 大限免责
 *   [四] 底栏格：shownTabs 用紫微顶替 course、翻 false 恢复、switchTab 跳页
 *   [五] 路由 + 端侧：pages.json 路由、H5 放开 / MP 兜底、免费不进付费墙
 *   [六] 白话解读：语料覆盖 / 条目结构 / 空盘兜底 / 页面接线（只翻结构不出断语）
 *   [七] 合规：零禁用词、姚v4 动过的文件未被本轮带红
 *
 * 断言按整串／整值匹配；哈希基线只做「可读」记，别调松算法。
 */
import { computeZiwei, hourToBranch, SI_HUA_TABLE, GAN, ZHI } from '../src/engine/ziwei.js';
import { buildZiweiReading, ZIWEI_READ_NOTICE, STARS, AUX, SCENES, HUA } from '../src/data/ziwei-read.js';
import { ZIWEI_DEEP_LABELS, ZIWEI_DEEP_NOTICE, ZIWEI_DEEP_SOURCE, ZIWEI_DEEP_OWNER } from '../src/data/ziwei-deep-owner.js';
import { makeScan } from './_ban.mjs';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __d = dirname(fileURLToPath(import.meta.url));
const R = (p) => readFileSync(join(__d, '..', p), 'utf8');
const EX = (p) => existsSync(join(__d, '..', p));

let n = 0, bad = 0;
const A = (cond, msg, extra = '') => {
  n++;
  if (!cond) { bad++; console.log('  ✗ ' + msg + (extra ? '  [' + extra + ']' : '')); }
};

const core = R('src/engine/ziwei.js');
const coreUmd = R('src/engine/ziwei-core.js');
const page = R('src/pkg-tool/pages/ziwei/ziwei.vue');
const home = R('src/pages/home/home.vue');
const copy = R('src/data/copy-mode.js');
const routes = R('src/pages.json');

/* ── [一] 引擎口径 ── */
const master = computeZiwei({ year: 1987, month: 11, day: 11, time: '23:00', gender: '女', longitude: 119.38 });
A(master.chart.mingGong === '戌' && master.chart.shenGong === '戌', '主人盘命身宫戌（对齐技能脚本）',
  master.chart.mingGong + '/' + master.chart.shenGong);
A(master.chart.wuxingJu === '金四局', '主人盘五行局金四局', master.chart.wuxingJu);
A(master.chart.mingZhu === '禄存' && master.chart.shenZhu === '天同', '主人盘命主禄存身主天同');
A(master.chart.ziweiAt === '辰', '主人盘紫微在辰', master.chart.ziweiAt);
A(master.yearStem === '丁' && master.siHua.table.join('') === '太阴天同天机巨门', '主人盘丁年四化表正确',
  master.siHua.table.join(''));
A(master.siHua.landing['禄'].palace === '田宅', '主人盘禄入田宅（技能脚本基线）');
A(master.currentDaXian && master.currentDaXian.palace === '田宅', '主人盘当前田宅大限');
A(master.palaces.length === 12 && master.daXian.length === 12, '主人盘十二宫十二大限');
A(master.solarCorrection && master.solarCorrection.corrected && master.solarCorrection.dayOffset === 1, '主人盘真太阳时生效且跨日 +1');
A(master.hourIdx === 0, '主人盘晚子时辰支索引 0');

const shot = computeZiwei({ year: 1981, month: 10, day: 16, time: '06:30', gender: '女', longitude: 113.26 });
A(shot.chart.mingGong === '未', '截图盘命宫未（对齐技能脚本）', shot.chart.mingGong);

// 时辰映射：23/0→子(0)、1-3→丑(1)、11-13→午(6)、21-23→亥(11)
A(hourToBranch('23:00') === 0 && hourToBranch('00:30') === 0, '子时 23 点与 0 点都归支 0');
A(hourToBranch('02:00') === 1 && hourToBranch('12:00') === 6 && hourToBranch('22:00') === 11,
  '丑午亥时辰支映射正确');

// 四化表：十干各四星、甲廉贞破军武曲太阳、癸破军巨门太阴贪狼
A(SI_HUA_TABLE.length === 10 && SI_HUA_TABLE.every((r) => r.length === 4), '四化表 10 干 × 4 星');
A(SI_HUA_TABLE[0].join('') === '廉贞破军武曲太阳', '甲干四化表正确');
A(SI_HUA_TABLE[9].join('') === '破军巨门太阴贪狼', '癸干四化表正确');
A(GAN.length === 10 && ZHI.length === 12, '干支常数完整');

// 晚子时两派：next-day 与 current-day 农历日不同
const nextD = computeZiwei({ year: 1987, month: 11, day: 11, time: '23:00', gender: '女', longitude: 119.38, late: 'next-day' });
const curD = computeZiwei({ year: 1987, month: 11, day: 11, time: '23:00', gender: '女', longitude: 119.38, late: 'current-day' });
A(nextD.chart.lunarDate !== curD.chart.lunarDate, '晚子时两派农历日不同（next-day ≠ current-day）');
A(nextD.chart.mingGong === curD.chart.mingGong, '晚子时两派命宫不变（换日不换宫，技能脚本基线）');

// 不给经度走北京时间：不报错、校正标记 false
const noLng = computeZiwei({ year: 2000, month: 1, day: 1, time: '12:00', gender: '男' });
A(noLng.palaces.length === 12 && !noLng.solarCorrection, '无经度降级为北京时间，盘仍成立');

/* ── [二] 引擎零外部依赖 ── */
A(EX('src/engine/ziwei-core.js'), 'iztro 单文件核心已在 src/engine/');
A(coreUmd.indexOf('MIT License') >= 0 && coreUmd.indexOf('iztro v2.6.5') >= 0, '核心保留 MIT 授权与版本标记');
A(coreUmd.indexOf('}(globalThis,') >= 0 && coreUmd.indexOf('}(self,') < 0, 'UMD 全局对象已换 globalThis（小程序端兼容）');
A(coreUmd.indexOf('sourceMappingURL') < 0, '核心去掉 sourceMappingURL（产物无 map，零 404）');
A(coreUmd.indexOf("require('iztro')") < 0 && coreUmd.indexOf("require(\"iztro\")") < 0, '核心零外部 require');
A(core.indexOf("import './ziwei-core.js'") >= 0 && core.indexOf('globalThis.iztro.astro') >= 0, '适配器副作用导入核心并取 astro');
A(!/^\s*import\s+.*from\s+['"]iztro['"]/m.test(core), '适配器不从 npm import iztro（未动 package.json）');
const pkg = R('package.json');
A(pkg.indexOf('"iztro"') < 0 && pkg.indexOf('"lunar-javascript"') < 0, 'package.json 零新增紫微依赖（高危文件未动）');

/* ── [三] 页面四段 ── */
A(page.indexOf('命 盘 提 要') >= 0, '结果段①命身宫卡');
A(page.indexOf('十 二 宫 盘 面') >= 0 && page.indexOf('palgrid') >= 0, '结果段②十二宫盘面');
A(page.indexOf('出 生 年 四 化') >= 0 && page.indexOf('siHua.landing') >= 0, '结果段③四化落宫');
A(page.indexOf('大 限 次 第') >= 0 && page.indexOf('disclaimer') >= 0, '结果段④大限 + 免责');
A(page.indexOf('computeZiwei') >= 0 && page.indexOf('prefillFromMain') >= 0, '页面调用引擎并从主位预填');
A(page.indexOf('loadSlots()') >= 0 && page.indexOf('getProfile()') >= 0, '生辰优先主位档 > 当前 chart');
A(page.indexOf('gender') >= 0 && page.indexOf("gender === 1 ? '男' : '女'") >= 0, '性别跟着档案走并可手改（大限顺逆）');
A(page.indexOf('hourToBranch(p.time') >= 0, '时辰从主位 time 字段换算');
A(page.indexOf('CITY_LIST') >= 0 && page.indexOf('longitude') >= 0, '城市经度接入真太阳时');
A(page.indexOf('solarCorrection.corrected') >= 0 && page.indexOf('真太阳时 {{') >= 0,
  '真太阳时详情按 corrected 渲染（防再次漏显）');

/* ── [四] 底栏格 ── */
A(home.indexOf('ZIWEI_TAB') >= 0 && copy.indexOf("export const ZIWEI_TAB = '紫微'") >= 0, '底栏名走 copy-mode 常量');
A(home.indexOf("t.key === 'course' ? { key: 'ziwei'") >= 0, 'shownTabs 用紫微顶替 course 中间格');
A(home.indexOf('if (!this.plan21Hidden) return this.tabs;') >= 0, '翻 false 即恢复二十一日');
A(home.indexOf("if (key === 'ziwei')") >= 0 && home.indexOf("go('/pkg-tool/pages/ziwei/ziwei')") >= 0,
  'switchTab 紫微跳独立页');
A(home.indexOf("t.key === 'course' && !plan21Hidden && courseBadge > 0") >= 0, '角标仍只绑 course，紫微不带');

/* ── [五] 路由 + 端侧 + 免费 ── */
A(routes.indexOf('"path": "pages/ziwei/ziwei"') >= 0, 'pages.json 紫微路由在 pkg-tool');
A(routes.indexOf('"navigationBarTitleText": "紫 微 斗 数"') >= 0, '紫微页标题');
A(page.indexOf('#ifdef H5') >= 0 && page.indexOf('#ifndef H5') >= 0, '页面 H5 放开 / MP 兜底条件编译');
A(page.indexOf('mp-hold') >= 0, 'MP 端兜底卡存在');
A(copy.indexOf('export const ZIWEI_HOLD') >= 0, '紫微兜底文案走 copy-mode');
A(home.indexOf("needMember(url)") >= 0 && page.indexOf('paywall') < 0, '紫微免费开放（页面无付费墙）');
A(page.indexOf('/pkg-school/pages/member') < 0, '紫微页无会员引导');

/* ── [六] 白话解读：语料覆盖 / 条目结构 / 空盘兜底 / 页面接线 ── */
const readSrc = R('src/data/ziwei-read.js');
A(Object.keys(STARS).length === 14, '十四主星白话齐（14 条）');
A(Object.keys(AUX).length >= 10, '常见辅星白话齐');
A(Object.keys(SCENES).length === 12, '十二宫场景白话齐（12 条）');
A(Object.keys(HUA).length === 4, '四化倾向白话齐（禄权科忌）');

const masterRead = buildZiweiReading(master);
A(masterRead.length >= 7, '主人盘解读条目 >= 7 条', String(masterRead.length));
A(masterRead.every((x) => x.k && x.tag && x.loc && x.text), '每条含 k/tag/loc/text 四字段');
A(masterRead.some((x) => x.k === 'ming' && x.loc.indexOf('破军') >= 0), '命宫条目报出破军坐标');
A(masterRead.some((x) => x.k === 'shen' && x.tag === '身宫同宫'), '身宫同宫条目存在');
A(masterRead.some((x) => x.k === 'qian' && x.loc.indexOf('迁移宫') >= 0), '迁移宫条目存在');
A(masterRead.filter((x) => x.k.indexOf('hua') === 0).length === 4, '四化落宫四条齐');
A(masterRead.some((x) => x.k === 'hua禄' && x.loc.indexOf('田宅') >= 0 && x.text.indexOf('住处') >= 0),
  '太阴化禄落田宅翻成住处家人白话');
A(masterRead.some((x) => x.k === 'daxian' && x.loc.indexOf('田宅大限') >= 0), '当前大限条目存在');
A(masterRead.some((x) => x.k === 'daxian' && x.text.indexOf('化禄') >= 0), '大限与化禄呼应句存在');
A(buildZiweiReading(null).length === 0 && buildZiweiReading({}).length === 0, '空盘兜底返回空数组');
A(ZIWEI_READ_NOTICE.indexOf('不作绝对化推断') >= 0, '解读免责含绝对化否定表述');
A(page.indexOf('白 话 解 读') >= 0 && page.indexOf('readings') >= 0 && page.indexOf('class="read"') >= 0,
  '页面第五段白话解读接线');
A(page.indexOf('buildZiweiReading') >= 0 && page.indexOf('readNotice') >= 0, '解读模块 import 与免责字段接线');
A(readSrc.indexOf('http') < 0 && readSrc.indexOf('require(') < 0, '解读模块零网络零外部依赖');

/* ── [七] 合规 + 存量不动 ── */
const scan = makeScan(A);
scan('紫微适配器', core);
scan('紫微页面', page);
scan('紫微文案', copy);
scan('紫微解读模块', readSrc);
scan('紫微解读语料', Object.values(STARS).join('') + Object.values(AUX).join('') + Object.values(SCENES).join('') + Object.values(HUA).join('') + ZIWEI_READ_NOTICE);
scan('紫微解读文本', masterRead.map((x) => x.tag + x.loc + x.text).join(''));
// 引擎注释里「不作绝对化推断」「吉凶」须在否定语境
A(page.indexOf('绝') >= 0 || core.indexOf('绝对化') >= 0, '免责含绝对化否定表述');
// 本轮未动江氏/马前课/八字引擎与测试开关
A(R('src/logic/test-open.js').indexOf('TEST_OPEN_MANUAL = true') >= 0, 'TEST_OPEN_MANUAL 仍 true 待主人统一恢复');
A(R('src/data/maqian-read.js').indexOf('生意') >= 0 && R('src/data/maqian-read.js').indexOf('交关') < 0,
  '马前课「生意」改名未被本轮带红');
A(R('src/data/copy-mode.js').indexOf("export const PLAN21_HIDDEN = true") >= 0, '二十一日隐藏开关未被本轮改动');

/* ── [八] 分维度深度解读（主人盘预置 · CC BY 4.0 数据集） ── */
A(ZIWEI_DEEP_LABELS.length === 13, '深度解读 13 维（数据集 topics 数派生）');
A(ZIWEI_DEEP_LABELS.some((x) => x[0] === 'overview') && ZIWEI_DEEP_LABELS.some((x) => x[0] === 'wealth'), '维度含命格/财运');
A(ZIWEI_DEEP_OWNER.key === '1987-11-11-0-female' && ZIWEI_DEEP_OWNER.hour === 0, '主人盘 key 对齐（1987-11-11 子时 女）');
A(Object.keys(ZIWEI_DEEP_OWNER.c).length === 13, '主人盘 13 维解读齐全');
A(ZIWEI_DEEP_OWNER.c.overview.indexOf('命格总览') >= 0 && ZIWEI_DEEP_OWNER.c.wealth.indexOf('财运总览') >= 0,
  '解读正文四段式（总览/定调/论断/依据）');
// 红线四维：个体化健康、婚姻、子女、家庭结论已替换为通用倾向
A(ZIWEI_DEEP_OWNER.c.health.indexOf('不构成健康检查或诊断结论') >= 0 && ZIWEI_DEEP_OWNER.c.health.indexOf('月经') < 0,
  '健康维：无个体化生理结论、带就医免责');
A(ZIWEI_DEEP_OWNER.c.love.indexOf('不预测婚姻结果') >= 0 && ZIWEI_DEEP_OWNER.c.love.indexOf('建议你晚一点结婚') < 0,
  '感情维：不替人决定婚姻、无「建议结婚」指令');
A(ZIWEI_DEEP_OWNER.c.children.indexOf('不预测家庭事件') >= 0
  && ZIWEI_DEEP_OWNER.c.children.indexOf('古书说天同入庙「五子有贵」，这是旧时文学化说法，不作子女数量') >= 0,
  '子女维：古籍句在否定语境、不作数量预测');
A(ZIWEI_DEEP_OWNER.c.parents.indexOf('不预测长辈健康') >= 0, '父母维：不预测长辈健康');
A(ZIWEI_DEEP_NOTICE.indexOf('不作绝对化推断') >= 0, '深度解读免责口径');
A(ZIWEI_DEEP_SOURCE.indexOf('CC BY 4.0') >= 0 && ZIWEI_DEEP_SOURCE.indexOf('Renhuai123/ziwei-doushu') >= 0 && ZIWEI_DEEP_SOURCE.indexOf('王多鱼AI') >= 0,
  '来源署名齐全（CC BY 4.0 · 仓库 · 作者）');
A(page.indexOf('分 维 度 深 度 解 读') >= 0 && page.indexOf('isOwnerChart') >= 0 && page.indexOf('deepBlocks') >= 0,
  '紫微页接深度解读卡（仅主人盘）');
A(page.indexOf('deepTopic') >= 0 && page.indexOf('deeptabs') >= 0, '13 维 tab 切换接线');
A(EX('src/data/ziwei-deep-owner.js'), '深度解读数据文件存在');
// 合规：整包扫禁用词与「吉凶」语境
const deepText = Object.values(ZIWEI_DEEP_OWNER.c).join('\n') + ZIWEI_DEEP_NOTICE + ZIWEI_DEEP_SOURCE;
scan('紫微深度解读', deepText);

const sha = (s) => createHash('sha256').update(s).digest('hex').slice(0, 12);
console.log('\n===== 紫微专项校验：共 ' + n + ' 项 · 通过 ' + (n - bad) + ' · 红 ' + bad + ' 条 =====');
console.log('引擎指纹 ziwei-core.js sha256[:12] = ' + sha(coreUmd));
console.log('主人盘：命宫 ' + master.chart.mingGong + ' · ' + master.chart.wuxingJu + ' · ' + master.yearStem + '年四化 → 禄入' + master.siHua.landing['禄'].palace);
process.exit(bad ? 1 : 0);
