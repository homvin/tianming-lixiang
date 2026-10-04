<template>
  <view class="jwrap">
    <!-- 相续 -->
    <view class="jcard sk">
      <view class="sk-top">
        <view class="sk-l">
          <text class="sk-n">{{ streak.n }}</text>
          <text class="sk-u">日</text>
        </view>
        <view class="sk-r">
          <text class="sk-t">相续</text>
          <text class="sk-best">最长 {{ streak.best }} 日</text>
        </view>
      </view>
      <view class="sk-mend">
        <text class="sk-mn">续脉符 {{ streak.mends }} 张</text>
        <view class="sk-btn" :class="{ off: streak.mends <= 0 }" @tap="doMend">
          {{ streak.mends > 0 ? '用一张，续上 3 日' : '续脉符用完了' }}
        </view>
      </view>
      <text class="sk-tip">断签不归零，只降三日 —— 一天没打，不必从头再来。</text>
    </view>

    <!-- 累计：2026-10-04 起按「二十一日」记账（原四课口径作废，老数据在下面单行保留） -->
    <view class="jcard">
      <view class="jt">累 计</view>
      <view class="sums">
        <view class="sum">
          <text class="sum-n">{{ sum.days }}</text>
          <text class="sum-l">已达成天数</text>
        </view>
        <view class="sum">
          <text class="sum-n">{{ sum.items }}</text>
          <text class="sum-l">做过的事</text>
        </view>
        <view class="sum">
          <text class="sum-n">{{ sum.full }}</text>
          <text class="sum-l">三件全做</text>
        </view>
        <view class="sum">
          <text class="sum-n">{{ readN }}</text>
          <text class="sum-l">读过的帖</text>
        </view>
      </view>
      <text v-if="old.days > 0" class="old-note">此前日课：{{ old.days }} 天 · {{ old.lessons }} 课</text>
    </view>

    <!-- 二十一日 · 册 -->
    <view class="jcard">
      <view class="jt">二 十 一 日 · 册</view>
      <view class="p21">
        <view v-for="(g, i) in grid21" :key="'g' + i" class="g21" :class="{ on: g.on, cur: g.cur }">
          <text class="g21-d">{{ g.d }}</text>
        </view>
      </view>
      <view class="st21">
        <view v-for="s in stage" :key="'s' + s.i" class="st21-i">
          <text class="st21-n">{{ s.name }}</text>
          <text class="st21-c">{{ s.done }}/{{ s.total }}</text>
        </view>
      </view>
      <view v-if="gangs.length" class="gang">
        <view v-for="(g, i) in gangs" :key="'k' + i" class="gg">
          <text class="gg-n">{{ g.key }}</text>
          <view class="gg-bar"><view class="gg-in" :style="{ width: gangPct(g) + '%' }"></view></view>
          <text class="gg-c">{{ g.n }}</text>
        </view>
      </view>
      <text class="gp-tip">三纲记的是这二十一日做成过多少件，是行为统计，不是别的什么。</text>
    </view>

    <!-- 日历 -->
    <view class="jcard">
      <view class="jt">起居注 · 近 {{ weeks }} 周</view>
      <view class="cal">
        <view class="wk">
          <text class="wk-c">日</text><text class="wk-c">一</text><text class="wk-c">二</text>
          <text class="wk-c">三</text><text class="wk-c">四</text><text class="wk-c">五</text>
          <text class="wk-c">六</text>
        </view>
        <view class="cal-row" v-for="(row, ri) in rows" :key="ri">
          <view v-for="(c, ci) in row" :key="ci" class="cell" :class="cellCls(c)">
            <text v-if="c" class="cell-d">{{ c.d }}</text>
          </view>
        </view>
      </view>
      <view class="lgd">
        <text class="lgd-i">少</text>
        <view class="cell lv0"></view>
        <view class="cell lv1"></view>
        <view class="cell lv2"></view>
        <view class="cell lv3"></view>
        <text class="lgd-i">多</text>
        <text class="lgd-t">三件全做的那一天最深</text>
      </view>
    </view>

    <!-- 里程碑 -->
    <view class="jcard">
      <view class="jt">里程碑 · 得 {{ ms.hit }}/{{ ms.total }}</view>
      <view v-if="msNext" class="nx">
        <text class="nx-t">下一个：{{ msNext.name }}</text>
        <text class="nx-p">{{ msNext.cur }} / {{ msNext.v }}</text>
        <view class="nx-bar"><view class="nx-in" :style="{ width: msNext.pct + '%' }"></view></view>
      </view>
      <view v-for="(m, i) in mlist" :key="i" class="ms" :class="{ on: m.hit }">
        <view class="ms-l">
          <text class="ms-n">{{ m.name }}</text>
          <text class="ms-k">{{ m.kind }} · {{ m.cur }}/{{ m.v }}</text>
        </view>
        <view class="ms-r">
          <text class="ms-w">{{ m.word }}</text>
          <text v-if="m.src" class="ms-s">—— {{ m.src }}</text>
        </view>
      </view>
    </view>

    <!-- 帖柜 -->
    <view class="jcard">
      <view class="jt">帖柜 · 已读 {{ readN }}/96</view>
      <view v-for="(g, i) in groups" :key="i" class="gp">
        <view class="gp-h">
          <text class="gp-n">{{ g.name }}</text>
          <text class="gp-c">{{ g.read }}/{{ g.total }}</text>
        </view>
        <view class="gp-bar"><view class="gp-in" :style="{ width: g.pct + '%' }"></view></view>
        <text class="gp-d">{{ g.desc }}</text>
      </view>
      <text class="gp-tip">读满五种不重复的帖，得续脉符一张。</text>
    </view>

    <text class="disc">{{ disclaimer }}</text>
  </view>
</template>

<script>
import { COURSE_DISCLAIMER } from '../../../data/daycourse.js';
import { PLAN_TOTAL, PLAN_DISCLAIMER } from '../../../data/plan21.js';
import { NOTE_GROUPS } from '../../../data/timenotes.js';
import { logSummary, streakState, useMend, noteState } from '../../../store/course.js';
import { planProgress, planTotal, planRecentDays } from '../../../store/plan21.js';
import { doneSetOf, gangStatOf } from '../../../logic/plan21.js';
import { groupStat } from '../../../logic/course-notes.js';
import { milestoneList, milestoneStat, calendarGrid, cellLevel } from '../../../logic/course-journal.js';

const GNAME = {
  shichen: { name: '时辰', desc: '十二时辰，什么时候做什么事' },
  wuxing: { name: '五行', desc: '木火土金水，古人的归类表' },
  siqi: { name: '四气', desc: '四季怎么过，《素问》说的' },
  jieqi: { name: '节气', desc: '二十四节气与七十二候' },
  gudian: { name: '典故', desc: '古人过日子的老话' },
};

export default {
  data() {
    return {
      disclaimer: PLAN_DISCLAIMER,
      totalN: PLAN_TOTAL,
      streak: { n: 0, best: 0, mends: 0 },
      sum: { days: 0, items: 0, full: 0, stage: 0 },
      /** 老日课（四课）的账：不抹，只在累计区下留一行小字 */
      old: { days: 0, lessons: 0 },
      grid21: [],
      stage: [],
      gangs: [],
      readN: 0,
      rows: [],
      weeks: 0,
      mlist: [],
      ms: { hit: 0, total: 0, next: null },
      msNext: null,
      groups: [],
    };
  },
  onLoad() { this.refresh(); },
  onShow() { this.refresh(); },
  methods: {
    refresh() {
      // 日历：按二十一日记的「当天做了几件」着色（原来是四课的 0–4 课）
      const days = planRecentDays(63);
      const g = calendarGrid(days);
      const rows = [];
      for (let i = 0; i < g.grid.length; i += 7) rows.push(g.grid.slice(i, i + 7));
      this.rows = rows;
      this.weeks = g.weeks;

      // 累计：二十一日为主账；老日课（四课）不抹，只在下面留一行
      const p = planProgress();
      const s = planTotal();
      s.stage = p.prog.stageDone.filter((x) => x.done >= x.total).length;
      this.sum = s;
      this.old = logSummary();
      this.stage = p.prog.stageDone;

      // 册：21 格 + 三纲（养生 / 养心 / 养行，按做成多少件）
      const done = doneSetOf(p.state);
      const grid = [];
      for (let i = 1; i <= PLAN_TOTAL; i++) {
        grid.push({ d: i, on: !!done[i], cur: i === p.cur && !done[i] });
      }
      this.grid21 = grid;
      this.gangs = gangStatOf(p.state);

      this.streak = streakState();
      const ns = noteState();
      this.readN = Object.keys(ns.read || {}).length;

      this.mlist = milestoneList(this.sum, this.streak.n, this.readN);
      this.ms = milestoneStat(this.mlist);
      this.msNext = this.ms.next;

      // 帖柜：五个分组的进度（含十二时辰帖）
      const st = groupStat(ns.read || {});
      const order = ['shichen'].concat(NOTE_GROUPS.map((x) => x.key));
      this.groups = order.map((k) => {
        const s = st[k] || { total: 0, read: 0 };
        const meta = GNAME[k] || { name: k, desc: '' };
        return {
          key: k, name: meta.name, desc: meta.desc,
          total: s.total, read: s.read,
          pct: s.total ? Math.round((s.read / s.total) * 100) : 0,
        };
      });
    },
    cellCls(c) {
      if (!c) return 'lv-1';
      return 'lv' + cellLevel(c.n);
    },
    gangPct(g) {
      let max = 1;
      this.gangs.forEach((x) => { if (x.n > max) max = x.n; });
      return Math.round((g.n / max) * 100);
    },
    doMend() {
      if (this.streak.mends <= 0) {
        uni.showToast({ title: '续脉符用完了', icon: 'none' });
        return;
      }
      const r = useMend();
      if (r && r.ok) {
        uni.showToast({ title: r.hint, icon: 'none' });
        this.refresh();
      }
    },
  },
};
</script>

<style>
.jwrap { padding: 12px 14px 24px; background: #f3ead6; min-height: 100vh; }
.jcard { background: #fffdf6; border: 0.5px solid rgba(120, 100, 60, 0.18); border-radius: 12px; padding: 14px 16px; margin-bottom: 12px; }
.jt { font-size: 13px; color: #8a6f3c; letter-spacing: 1px; margin-bottom: 12px; }

.sk { background: #fff8e8; }
.sk-top { display: flex; align-items: baseline; }
.sk-n { font-size: 40px; font-weight: 600; color: #a4561c; }
.sk-u { font-size: 14px; color: #a4561c; margin-left: 4px; }
.sk-r { margin-left: 14px; }
.sk-t { display: block; font-size: 15px; color: #4a3a1c; }
.sk-best { display: block; font-size: 12px; color: #8a6f3c; margin-top: 2px; }
.sk-mend { display: flex; align-items: center; justify-content: space-between; margin-top: 14px; }
.sk-mn { font-size: 13px; color: #6b5730; }
.sk-btn { font-size: 13px; color: #fff; background: #a4561c; border-radius: 14px; padding: 5px 14px; }
.sk-btn.off { background: #cfc0a0; }
.sk-tip { display: block; font-size: 12px; color: #a08a5c; margin-top: 10px; }

.sums { display: flex; }
.sum { flex: 1; text-align: center; }
.sum-n { display: block; font-size: 22px; font-weight: 500; color: #4a3a1c; }
.sum-l { display: block; font-size: 11px; color: #a08a5c; margin-top: 3px; }
.old-note { display: block; font-size: 10px; color: #b09a68; text-align: center; margin-top: 10px; }

/* 二十一日 · 册 */
.p21 { display: flex; flex-wrap: wrap; }
.g21 { width: 14.28%; box-sizing: border-box; padding: 3px; }
.g21-d { display: block; height: 26px; line-height: 26px; text-align: center; font-size: 11px;
  color: #8a7550; background: #efe6d2; border-radius: 4px; }
.g21.on .g21-d { background: #a4561c; color: #fff5e2; }
.g21.cur .g21-d { background: #f6ddb8; color: #a4561c; font-weight: 600; }
.st21 { display: flex; margin-top: 12px; }
.st21-i { flex: 1; text-align: center; }
.st21-n { display: block; font-size: 12px; color: #4a3a1c; }
.st21-c { display: block; font-size: 11px; color: #a08a5c; margin-top: 2px; }
.gang { margin-top: 12px; padding-top: 10px; border-top: 0.5px solid rgba(120, 100, 60, 0.14); }
.gg { display: flex; align-items: center; padding: 4px 0; }
.gg-n { font-size: 12px; color: #4a3a1c; width: 40px; }
.gg-bar { flex: 1; height: 6px; background: #efe6d2; border-radius: 3px; overflow: hidden; margin: 0 8px; }
.gg-in { height: 100%; background: #c8863a; }
.gg-c { font-size: 11px; color: #a08a5c; width: 24px; text-align: right; }

.wk { display: flex; margin-bottom: 4px; }
.wk-c { flex: 1; text-align: center; font-size: 10px; color: #b09a68; }
.cal-row { display: flex; margin-bottom: 4px; }
.cell { flex: 1; height: 30px; margin: 0 2px; border-radius: 4px; background: #efe6d2;
  display: flex; align-items: center; justify-content: center; }
.cell-d { font-size: 10px; color: #8a7550; }
.lv-1 { background: transparent; }
.lv0 { background: #efe6d2; }
.lv1 { background: #e6d3a4; }
.lv2 { background: #d4ab63; }
.lv3 { background: #a4561c; }
.lv3 .cell-d, .lv2 .cell-d { color: #fff5e2; }
.lgd { display: flex; align-items: center; margin-top: 10px; }
.lgd .cell { flex: none; width: 18px; height: 14px; margin: 0 3px; }
.lgd-i { font-size: 10px; color: #a08a5c; }
.lgd-t { font-size: 10px; color: #a08a5c; margin-left: 8px; }

.nx { background: #fdf6e6; border-radius: 8px; padding: 10px 12px; margin-bottom: 12px; }
.nx-t { font-size: 13px; color: #4a3a1c; }
.nx-p { font-size: 13px; color: #a4561c; margin-left: 8px; }
.nx-bar { height: 4px; background: #ece0c4; border-radius: 2px; margin-top: 8px; overflow: hidden; }
.nx-in { height: 4px; background: #a4561c; }

.ms { display: flex; padding: 8px 0; border-top: 0.5px solid rgba(120, 100, 60, 0.12); opacity: 0.45; }
.ms.on { opacity: 1; }
.ms-l { width: 96px; }
.ms-n { display: block; font-size: 14px; color: #4a3a1c; }
.ms-k { display: block; font-size: 11px; color: #a08a5c; margin-top: 2px; }
.ms-r { flex: 1; }
.ms-w { display: block; font-size: 12px; color: #6b5730; line-height: 1.6; }
.ms-s { display: block; font-size: 11px; color: #a08a5c; margin-top: 2px; }

.gp { margin-bottom: 12px; }
.gp-h { display: flex; justify-content: space-between; align-items: baseline; }
.gp-n { font-size: 13px; color: #4a3a1c; }
.gp-c { font-size: 12px; color: #a4561c; }
.gp-bar { height: 4px; background: #ece0c4; border-radius: 2px; margin-top: 6px; overflow: hidden; }
.gp-in { height: 4px; background: #c2913f; }
.gp-d { display: block; font-size: 11px; color: #a08a5c; margin-top: 4px; }
.gp-tip { display: block; font-size: 11px; color: #8a6f3c; margin-top: 4px; }

.disc { display: block; font-size: 11px; color: #a08a5c; line-height: 1.7; padding: 4px 6px 10px; }
</style>
