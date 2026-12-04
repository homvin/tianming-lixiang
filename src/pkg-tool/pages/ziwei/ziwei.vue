<template>
  <!-- 紫微斗数 · 排盘（2026-12-02 接入，占底栏中间格，原「二十一日」位置）
       【口径】iztro 2.6.5（MIT），学自 ziwei-reading 技能：正月初一换年、真太阳时、
               晚子时按次日、十干四化固定表。只呈现排盘结构与四化落宫，不作绝对化推断。
       【生辰】优先复用命籍主位档案（公历 solarYmd + time + cityIdx），没有则手填。
       【端侧】小程序端整块条件编译切掉（v-if 只挡渲染，字面量照样进包）。 -->
  <!-- #ifdef H5 -->
  <view v-if="show" class="wrap">
    <view class="zw-head">
      <text class="zw-title">紫 微 斗 数</text>
      <text class="zw-sub">十二宫立盘 · 四化落宫 · 大限次第</text>
    </view>

    <!-- 取生辰卡 -->
    <view class="card">
      <view v-if="fromMain" class="srcbar">
        <text class="src-tag">已取主位命籍</text>
        <text class="src-name">{{ fromMain.name }}</text>
        <text class="src-edit" @tap="clearMain">改用其他生辰</text>
      </view>
      <text v-else class="ct">录 入 生 辰</text>

      <text class="ct ct2">公 历 出 生 日</text>
      <view class="inputs">
        <input class="in" type="number" v-model="fYear" placeholder="年" />
        <input class="in" type="number" v-model="fMonth" placeholder="月" />
        <input class="in" type="number" v-model="fDay" placeholder="日" />
      </view>

      <text class="ct ct2">出 生 时 辰</text>
      <view class="zhis">
        <view v-for="(z, i) in zhiList" :key="z" class="zh" :class="{ on: hourIdx === i }" @tap="pickZhi(i)">
          <text class="zhn">{{ z }}</text>
        </view>
      </view>

      <text class="ct ct2">性 别（定大限顺逆）</text>
      <view class="genders">
        <view class="gd" :class="{ on: gender === 1 }" @tap="gender = 1"><text class="gdn">男</text></view>
        <view class="gd" :class="{ on: gender === 0 }" @tap="gender = 0"><text class="gdn">女</text></view>
        <text class="gdnote">{{ gender === 1 ? '阳男阴女顺行' : '阴男阳女逆行' }} · 依生年干阴阳定大限方向</text>
      </view>

      <text class="ct ct2">出 生 地（定真太阳时）</text>
      <picker mode="selector" :range="cityNames" :value="cityIdx" @change="pickCity">
        <view class="picker">{{ cityNames[cityIdx] }} <text class="pk-arrow">▾</text></view>
      </picker>

      <view class="go" @tap="doChart">立 一 盘</view>
      <text v-if="err" class="err">{{ err }}</text>
    </view>

    <!-- 结果区 -->
    <block v-if="res">
      <!-- ① 命身宫卡 -->
      <view class="card hlcard">
        <text class="ct">命 盘 提 要</text>
        <view class="mingrow">
          <view class="mingbox">
            <text class="mb-l">命 宫</text>
            <text class="mb-v">{{ res.chart.mingGong }}</text>
          </view>
          <view class="mingbox">
            <text class="mb-l">身 宫</text>
            <text class="mb-v">{{ res.chart.shenGong }}</text>
          </view>
          <view class="mingbox wide">
            <text class="mb-l">五 行 局</text>
            <text class="mb-v sm">{{ res.chart.wuxingJu }}</text>
          </view>
        </view>
        <text class="mingmeta">农历 {{ res.chart.lunarDate }} ｜ {{ res.chart.timeRange }} ｜ 命主 {{ res.chart.mingZhu }} · 身主 {{ res.chart.shenZhu }} ｜ 紫微在 {{ res.chart.ziweiAt }}</text>
        <text v-if="res.solarCorrection && res.solarCorrection.corrected" class="mingmeta">
          真太阳时 {{ res.solarCorrection.correctedClock }}（经度{{ res.solarCorrection.longitudeMinutes >= 0 ? '+' : '' }}{{ res.solarCorrection.longitudeMinutes }}分 · 均时差{{ res.solarCorrection.equationOfTimeMinutes >= 0 ? '+' : '' }}{{ res.solarCorrection.equationOfTimeMinutes }}分<text v-if="res.solarCorrection.dayOffset"> · 跨日{{ res.solarCorrection.dayOffset > 0 ? '+' : '' }}{{ res.solarCorrection.dayOffset }}</text>）
        </text>
      </view>

      <!-- ② 十二宫盘面（3列×4行，网格按地支固定位排） -->
      <view class="card">
        <text class="ct">十 二 宫 盘 面</text>
        <text class="csub">每格：宫名 · 天干地支 · 主星（空宫则借对宫） · 长生。标「命」「身」的是命宫与身宫所在。</text>
        <view class="palgrid">
          <view
            v-for="p in palaceGrid"
            :key="p.branch"
            class="pal"
            :class="{ ming: p.name === '命宫', body: p.isBody }"
          >
            <view class="pal-top">
              <text class="pal-name">{{ p.name }}</text>
              <text class="pal-mark" v-if="p.name === '命宫'">命</text>
              <text class="pal-mark body" v-else-if="p.isBody">身</text>
            </view>
            <text class="pal-gz">{{ p.stem }}{{ p.branch }}</text>
            <text class="pal-major">{{ p.major.length ? p.major.join(' ') : '（空宫）' }}</text>
            <text class="pal-minor" v-if="p.minor.length">{{ p.minor.join(' · ') }}</text>
            <text class="pal-cs" v-if="p.changsheng">{{ p.changsheng }}</text>
          </view>
        </view>
      </view>

      <!-- ③ 四化落宫 -->
      <view class="card">
        <text class="ct">出 生 年 四 化</text>
        <text class="csub">{{ res.yearStem }}年四化：{{ res.siHua.table.join(' · ') }}。看这四颗星各落在哪一宫。</text>
        <view class="sihua">
          <view v-for="k in huaKeys" :key="k" class="hua" :class="'h' + k">
            <text class="hua-k">{{ k }}</text>
            <text class="hua-s">{{ res.siHua.landing[k].star }}</text>
            <text class="hua-p">{{ res.siHua.landing[k].palace }}</text>
          </view>
        </view>
      </view>

      <!-- ④ 白话解读：先报宫+星，再翻成人话；只讲倾向不出断语 -->
      <view class="card">
        <text class="ct">白 话 解 读</text>
        <text class="csub">先报哪宫哪星，再翻成人话。只讲倾向，不作绝对化推断。</text>
        <view v-for="(r, i) in readings" :key="r.k + i" class="read">
          <view class="read-head">
            <text class="read-tag">{{ r.tag }}</text>
            <text class="read-loc">{{ r.loc }}</text>
          </view>
          <text class="read-text">{{ r.text }}</text>
        </view>
        <text class="read-note">{{ readNotice }}</text>
      </view>

      <!-- ④·深度 分维度解读（主人盘预置）：13 维 tab + 四段式，截图同款 -->
      <view v-if="isOwnerChart" class="card deepcard">
        <text class="ct">分 维 度 深 度 解 读</text>
        <text class="csub">十三类各看一面。先报宫星坐标，再翻人话；只讲倾向，不作绝对化推断。</text>
        <scroll-view class="deeptabs" scroll-x>
          <view class="deeptab-row">
            <view
              v-for="(lab, i) in deepLabels"
              :key="lab[0]"
              class="deeptab"
              :class="{ on: deepTopic === lab[0] }"
              @tap="pickDeepTopic(lab[0])"
            ><text>{{ lab[1] }}</text></view>
          </view>
        </scroll-view>
        <view class="deepbody">
          <view v-for="(b, i) in deepBlocks" :key="i" class="deepblock">
            <text v-if="b.head" class="deephead">{{ b.head }}</text>
            <text class="deeptext">{{ b.body }}</text>
          </view>
        </view>
        <text class="deepnote">{{ deepNotice }}</text>
        <text class="deep-source">{{ deepSource }}</text>
      </view>

      <!-- ⑤ 大限流年 + 免责 -->
      <view class="card">
        <text class="ct">大 限 次 第</text>
        <text class="csub">紫微以十年为一限，从命宫起，阳男阴女顺行、阴男阳女逆行。下表按起运年龄列次第。</text>
        <view class="daxian">
          <view
            v-for="d in res.daXian"
            :key="d.from"
            class="dx"
            :class="{ cur: res.currentDaXian && res.currentDaXian.from === d.from }"
          >
            <text class="dx-age">{{ d.from }}–{{ d.to }}</text>
            <text class="dx-name">{{ d.palace }}</text>
            <text v-if="res.currentDaXian && res.currentDaXian.from === d.from" class="dx-now">当前</text>
          </view>
        </view>
        <view class="disclaimer">
          <text>{{ res.notice }}</text>
          <text>本盘据传统命理排布，供文化学习与自我了解，不构成对具体事件的断言。</text>
        </view>
      </view>
    </block>
  </view>
  <!-- #endif -->

  <!-- #ifndef H5 -->
  <view class="wrap mp-hold">
    <view class="card">
      <text class="ct">紫 微 斗 数</text>
      <text class="bai">这一块请在网页端历象查看。</text>
    </view>
  </view>
  <!-- #endif -->
</template>

<script>
// #ifdef H5
import { computeZiwei, hourToBranch } from '../../../engine/ziwei.js';
import { buildZiweiReading, ZIWEI_READ_NOTICE } from '../../../data/ziwei-read.js';
import { ZIWEI_DEEP_LABELS, ZIWEI_DEEP_NOTICE, ZIWEI_DEEP_SOURCE, ZIWEI_DEEP_OWNER } from '../../../data/ziwei-deep-owner.js';
import { CITY_LIST } from '../../../data/constants.js';
import { getProfile } from '../../../store/session.js';
import { loadSlots } from '../../../store/archives.js';
// #endif

const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
const HUA_KEYS = ['禄', '权', '科', '忌'];
// 十二宫网格：4 行 × 3 列铺满 12 宫，按地支顺时针序（子→亥）顺排，无留白。
// 每行 3 格，命宫/身宫靠高亮标出，不在布局上另起炉灶。
const GRID_BRANCHES = [
  ['子', '丑', '寅'],
  ['卯', '辰', '巳'],
  ['午', '未', '申'],
  ['酉', '戌', '亥'],
];

export default {
  data() {
    return {
      show: true,
      zhiList: ZHI.slice(),
      huaKeys: HUA_KEYS,
      hourIdx: 6, // 默认午时
      gender: 0, // 1=男 0=女（与命籍档案一致）
      cityNames: CITY_LIST.map((c) => c[0]),
      cityIdx: 0,
      fYear: '', fMonth: '', fDay: '',
      fromMain: null,
      err: '',
      res: null,
      readNotice: ZIWEI_READ_NOTICE,
      // 分维度深度解读（主人盘预置）：13 个维度 tab + 当前选中
      deepLabels: ZIWEI_DEEP_LABELS,
      deepNotice: ZIWEI_DEEP_NOTICE,
      deepSource: ZIWEI_DEEP_SOURCE,
      deepTopic: 'overview',
    };
  },
  computed: {
    readings() {
      return buildZiweiReading(this.res);
    },
    /** 只有主人的命盘（1987-11-11 子时 女）才显示预置的深度解读 */
    isOwnerChart() {
      return +this.fYear === 1987 && +this.fMonth === 11 && +this.fDay === 11
        && this.hourIdx === 0 && this.gender === 0;
    },
    /** 把 **【标题】** 切成小标题 + 正文段；不引 markdown 库 */
    deepBlocks() {
      if (!this.isOwnerChart) return [];
      const text = ZIWEI_DEEP_OWNER.c[this.deepTopic] || '';
      const out = [];
      text.split('\n').forEach((line) => {
        const s = line.trim();
        if (!s) return;
        const m = s.match(/^\*\*【(.+?)】\*\*$/);
        if (m) { out.push({ head: m[1], body: [] }); return; }
        if (!out.length) out.push({ head: '', body: [] });
        out[out.length - 1].body.push(s.replace(/\*\*/g, ''));
      });
      return out.map((b) => ({ head: b.head, body: b.body.join(' ') }));
    },
    palaceGrid() {
      if (!this.res) return [];
      const byBranch = {};
      this.res.palaces.forEach((p) => { byBranch[p.branch] = p; });
      const out = [];
      GRID_BRANCHES.forEach((row, ri) => row.forEach((b, ci) => {
        // 中央四格是留白（命宫永远在四角宫位，中间不放盘）。给空数组兜底，
        // 免得模板里 p.major.length / p.minor.length 读 undefined 报错。
        out.push(b
          ? { ...byBranch[b], _row: ri, _col: ci, _key: b }
          : { branch: '', name: '', stem: '', major: [], minor: [], isBody: false, changsheng: '', _row: ri, _col: ci, _key: 'e' + ri + ci });
      }));
      return out;
    },
  },
  onLoad() {
    // #ifdef H5
    this.prefillFromMain();
    // #endif
  },
  methods: {
    /** 优先复用命籍主位档案：main slot > 当前 chart */
    prefillFromMain() {
      let p = null;
      try {
        const slots = loadSlots();
        if (slots && slots[0] && slots[0].profile) p = slots[0].profile;
      } catch (e) { p = null; }
      if (!p) { try { p = getProfile(); } catch (e) { p = null; } }
      if (!p || !p.solarYmd || p.solarYmd.length < 3) return;

      const ymd = p.solarYmd;
      this.fYear = String(ymd[0]);
      this.fMonth = String(ymd[1]);
      this.fDay = String(ymd[2]);
      this.hourIdx = hourToBranch(p.time || '12:00');
      const ci = Number(p.cityIdx);
      this.cityIdx = ci >= 0 && ci < CITY_LIST.length ? ci : 0;
      this.gender = Number(p.gender) === 1 ? 1 : 0;
      const nm = (p.name || (p.chart && p.chart.name) || '').trim() || '监生';
      this.fromMain = { name: nm };
    },
    clearMain() {
      this.fromMain = null;
      this.fYear = ''; this.fMonth = ''; this.fDay = '';
    },
    pickZhi(i) { this.hourIdx = i; },
    pickDeepTopic(k) { this.deepTopic = k; },
    pickCity(e) {
      const i = Number(e.detail.value);
      if (i >= 0 && i < this.cityNames.length) this.cityIdx = i;
    },
    doChart() {
      this.err = '';
      const y = +this.fYear, m = +this.fMonth, d = +this.fDay;
      if (!(y >= 1901 && y <= 2099)) { this.err = '年份请填 1901–2099 之间'; return; }
      if (!(m >= 1 && m <= 12)) { this.err = '月份请填 1–12'; return; }
      if (!(d >= 1 && d <= 31)) { this.err = '日期请填 1–31'; return; }
      const hh = this.hourIdx === 0 ? '23:00' : String((this.hourIdx - 1) * 2 + 1).padStart(2, '0') + ':00';
      const lng = CITY_LIST[this.cityIdx] ? CITY_LIST[this.cityIdx][1] : undefined;
      try {
        this.res = computeZiwei({ year: y, month: m, day: d, time: hh, gender: this.gender === 1 ? '男' : '女', longitude: lng });
      } catch (e) {
        this.err = String((e && e.message) || e) || '排盘失败，请核对生辰';
      }
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 60rpx; background: #f3ead6; min-height: 100vh; }
.card { background: #fffdf6; border: 1rpx solid rgba(120,100,60,.18); border-radius: 14rpx; padding: 20rpx 22rpx; margin-bottom: 16rpx; }
.zw-head { padding: 8rpx 4rpx 20rpx; }
.zw-title { display: block; font-size: 40rpx; font-weight: 700; color: #6b3a1a; letter-spacing: 10rpx; }
.zw-sub { display: block; font-size: 21rpx; color: #a08a5c; margin-top: 8rpx; letter-spacing: 2rpx; }
.ct { display: block; font-size: 26rpx; font-weight: 600; color: #8a4a26; letter-spacing: 4rpx; margin-bottom: 12rpx; }
.ct2 { margin-top: 18rpx; }
.csub { display: block; font-size: 20rpx; color: #a08a5c; line-height: 1.7; margin-bottom: 12rpx; }
.srcbar { display: flex; align-items: center; flex-wrap: wrap; padding-bottom: 6rpx; }
.src-tag { font-size: 20rpx; color: #8a4a26; background: #f6e6c8; border-radius: 8rpx; padding: 6rpx 12rpx; }
.src-name { font-size: 23rpx; color: #6b3a1a; font-weight: 600; margin-left: 14rpx; }
.src-edit { font-size: 20rpx; color: #a4561c; margin-left: auto; }
.inputs { display: flex; gap: 12rpx; margin-top: 12rpx; }
.in { flex: 1; min-width: 0; background: #fff; border: 1rpx solid rgba(120,100,60,.24); border-radius: 10rpx; padding: 16rpx 14rpx; font-size: 24rpx; color: #4a3a1c; }
.zhis { display: flex; flex-wrap: wrap; margin-top: 12rpx; }
.zh { width: 15%; box-sizing: border-box; margin: 6rpx 0; text-align: center; padding: 12rpx 0; border: 1rpx solid rgba(120,100,60,.24); border-radius: 10rpx; background: #fff; }
.zh.on { background: #f6e6c8; border-color: #c8863a; }
.zhn { font-size: 23rpx; color: #8a4a26; }
.genders { display: flex; align-items: center; margin-top: 12rpx; flex-wrap: wrap; }
.gd { width: 15%; text-align: center; padding: 12rpx 0; border: 1rpx solid rgba(120,100,60,.24); border-radius: 10rpx; background: #fff; }
.gd.on { background: #f6e6c8; border-color: #c8863a; }
.gdn { font-size: 23rpx; color: #8a4a26; }
.gdnote { font-size: 18rpx; color: #a5947a; margin-left: 16rpx; }
.picker { background: #fff; border: 1rpx solid rgba(120,100,60,.24); border-radius: 10rpx; padding: 16rpx 14rpx; font-size: 24rpx; color: #4a3a1c; margin-top: 12rpx; }
.pk-arrow { float: right; color: #a08a5c; }
.go { margin-top: 24rpx; background: #a4561c; color: #fff8ea; border-radius: 12rpx; padding: 20rpx; text-align: center; font-size: 28rpx; letter-spacing: 6rpx; }
.err { display: block; font-size: 21rpx; color: #b03a2e; margin-top: 12rpx; }
.hlcard { background: #fff8e8; }
.mingrow { display: flex; margin-top: 8rpx; }
.mingbox { flex: 1; background: #fff; border: 1rpx solid rgba(120,100,60,.18); border-radius: 10rpx; padding: 16rpx 8rpx; text-align: center; margin-right: 10rpx; }
.mingbox:last-child { margin-right: 0; }
.mingbox.wide { flex: 1.2; }
.mb-l { display: block; font-size: 19rpx; color: #a08a5c; letter-spacing: 3rpx; }
.mb-v { display: block; font-size: 40rpx; font-weight: 700; color: #a4561c; margin-top: 6rpx; }
.mb-v.sm { font-size: 28rpx; }
.mingmeta { display: block; font-size: 20rpx; color: #8a7a5e; line-height: 1.7; margin-top: 14rpx; }
.palgrid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8rpx; }
.pal { background: #fff; border: 1rpx solid rgba(120,100,60,.18); border-radius: 10rpx; padding: 12rpx 8rpx; min-height: 150rpx; box-sizing: border-box; }
.pal.ming { background: #fff3dd; border-color: #c8863a; }
.pal.body { border-style: dashed; }
.pal-top { display: flex; align-items: center; }
.pal-name { font-size: 21rpx; font-weight: 600; color: #8a4a26; }
.pal-mark { font-size: 17rpx; color: #fff; background: #a4561c; border-radius: 6rpx; padding: 1rpx 7rpx; margin-left: 6rpx; }
.pal-mark.body { background: #7a8a5c; }
.pal-gz { display: block; font-size: 19rpx; color: #a5947a; margin-top: 4rpx; }
.pal-major { display: block; font-size: 18rpx; color: #4a3a1c; line-height: 1.4; margin-top: 6rpx; font-weight: 600; }
.pal-minor { display: block; font-size: 16rpx; color: #a08a5c; line-height: 1.3; margin-top: 4rpx; }
.pal-cs { display: block; font-size: 16rpx; color: #b09a72; margin-top: 4rpx; }
.sihua { display: flex; gap: 8rpx; }
.hua { flex: 1; background: #fff; border: 1rpx solid rgba(120,100,60,.18); border-radius: 10rpx; padding: 14rpx 6rpx; text-align: center; }
.hua-k { display: block; font-size: 26rpx; font-weight: 700; color: #8a4a26; }
.hua-s { display: block; font-size: 19rpx; color: #4a3a1c; margin-top: 4rpx; }
.hua-p { display: block; font-size: 18rpx; color: #a08a5c; margin-top: 4rpx; }
.read { background: #fff; border: 1rpx solid rgba(120,100,60,.18); border-radius: 10rpx; padding: 14rpx 16rpx; margin-bottom: 10rpx; }
.read-head { display: flex; align-items: center; flex-wrap: wrap; }
.read-tag { font-size: 18rpx; color: #fff8ea; background: #a4561c; border-radius: 6rpx; padding: 2rpx 10rpx; }
.read-loc { font-size: 21rpx; color: #8a4a26; font-weight: 600; margin-left: 10rpx; }
.read-text { display: block; font-size: 22rpx; color: #4a3a1c; line-height: 1.75; margin-top: 8rpx; }
.read-note { display: block; font-size: 18rpx; color: #a5947a; line-height: 1.7; margin-top: 10rpx; }
.daxian { display: flex; flex-wrap: wrap; gap: 8rpx; }
.dx { width: 23%; box-sizing: border-box; background: #fff; border: 1rpx solid rgba(120,100,60,.18); border-radius: 10rpx; padding: 12rpx 4rpx; text-align: center; position: relative; }
.dx.cur { background: #fff3dd; border-color: #c8863a; }
.dx-age { display: block; font-size: 17rpx; color: #a5947a; }
.dx-name { display: block; font-size: 21rpx; color: #8a4a26; font-weight: 600; margin-top: 4rpx; }
.dx-now { display: block; font-size: 16rpx; color: #a4561c; margin-top: 4rpx; }
.disclaimer { margin-top: 20rpx; padding-top: 16rpx; border-top: 1rpx solid rgba(120,100,60,.14); }
.disclaimer text { display: block; font-size: 19rpx; color: #a08a5c; line-height: 1.7; margin-top: 6rpx; }
.mp-hold { text-align: center; }
.bai { display: block; font-size: 24rpx; color: #4a3a1c; line-height: 1.9; }
/* 分维度深度解读（主人盘预置） */
.deepcard { padding-bottom: 18rpx; }
.deeptabs { width: 100%; white-space: nowrap; margin: 6rpx 0 14rpx; }
.deeptab-row { display: inline-flex; gap: 10rpx; padding-right: 12rpx; }
.deeptab { display: inline-block; white-space: nowrap; background: #fff; border: 1rpx solid rgba(120,100,60,.2); border-radius: 30rpx; padding: 8rpx 20rpx; }
.deeptab text { display: inline; white-space: nowrap; font-size: 20rpx; color: #8a7350; }
.deeptab.on { background: #a4561c; border-color: #a4561c; }
.deeptab.on text { color: #fff8ea; font-weight: 600; }
.deepbody { background: #fff; border: 1rpx solid rgba(120,100,60,.18); border-radius: 10rpx; padding: 16rpx 18rpx; }
.deepblock { margin-bottom: 14rpx; }
.deepblock:last-child { margin-bottom: 0; }
.deephead { display: block; font-size: 22rpx; font-weight: 700; color: #8a4a26; border-left: 5rpx solid #c8863a; padding-left: 12rpx; margin: 8rpx 0 6rpx; }
.deeptext { display: block; font-size: 22rpx; color: #4a3a1c; line-height: 1.85; }
.deepnote { display: block; font-size: 18rpx; color: #a5947a; line-height: 1.7; margin-top: 12rpx; }
.deep-source { display: block; font-size: 16rpx; color: #b09a72; line-height: 1.6; margin-top: 8rpx; }
</style>
