<template>
  <view class="wrap">
    <view class="head">
      <text class="htitle">{{ H.title }}</text>
      <text class="hsub">{{ H.sub }}</text>
    </view>

    <!-- 出师条件 -->
    <view class="card">
      <view class="sec">出 师 条 件</view>
      <view v-for="c in checklist" :key="c.k" class="crow">
        <text class="cmark" :class="{ ok: c.ok }">{{ c.ok ? '✓' : '○' }}</text>
        <view class="cbody">
          <text class="ctxt">{{ c.txt }}</text>
          <text v-if="!c.ok" class="chow">{{ c.how }}</text>
        </view>
        <text v-if="!c.ok && c.act" class="cgo" @tap="doAct(c.act)">{{ c.go }}</text>
      </view>
      <view class="pbar">
        <text class="pbt">已通课程 {{ st.lessonDone }} / {{ st.total }} · 声望 {{ st.rep }} · 段位「{{ rank.n }}」</text>
        <view class="bar"><view class="fill" :style="{ width: st.pct + '%' }"></view></view>
      </view>
    </view>

    <!-- 未达标：先生的话 -->
    <view v-if="!st.ready" class="card plain">
      <text class="ptext">{{ st.canExam ? H.examIntro : '先生说：根基还没扎稳，先把课补齐，再看下山的事。' }}</text>
      <view v-if="st.canExam" class="btn ghost" @tap="doAct('exam')">{{ H.examGo }}</view>
      <view v-else class="btn ghost" @tap="doAct('school')">去补课 ›</view>
    </view>

    <!-- 达标：下山文牒 -->
    <view v-else class="card writ">
      <view class="wtop">
        <text class="wtitle">下 山 文 牒</text>
        <text class="wdate">{{ today }}</text>
      </view>
      <view class="wgrid">
        <view class="wcell"><text class="wlab">段位</text><text class="wval">{{ rank.n }}</text></view>
        <view class="wcell"><text class="wlab">已通课程</text><text class="wval">{{ st.lessonDone }} / {{ st.total }}</text></view>
        <view class="wcell"><text class="wlab">用神</text><text class="wval">{{ yong || '—' }}</text></view>
        <view class="wcell"><text class="wlab">日主</text><text class="wval">{{ level || '—' }}</text></view>
      </view>
      <text class="wbody">{{ H.wenDie }}</text>
      <text class="wtail">{{ H.wenDieTail }}</text>
      <view class="btn ghost" @tap="copyWrit">复制文牒</view>
    </view>

    <text class="mini">命理为传统文化研习，文牒记的是你走过的路，不能替代现实判断。</text>
  </view>
</template>

<script>
import { getChart } from '../../../store/session.js';
import { prog, repTotal, rankOf } from '../../../store/progress.js';
import { hillState } from '../../../logic/chart-view.js';
import { HILL_COPY, ASK_TAIL } from '../../../data/ask-copy.js';
import { todayKey } from '../../../data/masters.js';

export default {
  data() {
    return {
      H: HILL_COPY || {},
      st: { ready: false, lacks: [], canExam: false, lessonDone: 0, total: 36, rep: 0, pct: 0 },
      rank: { n: '蒙士' },
      yong: '',
      level: '',
      today: '',
    };
  },
  computed: {
    checklist() {
      const s = this.st;
      const C = (HILL_COPY && HILL_COPY.checks) || {};
      const has = (k) => (s.lacks || []).indexOf(k) < 0;
      return [
        { k: 'chart', ok: has('chart'), txt: C.chart || '', how: '录一次生辰，立一卷命籍', go: '去立命籍 ›', act: 'title' },
        {
          k: 'lesson', ok: has('lesson'), txt: C.lesson || '',
          how: '还差 ' + Math.max(0, s.total - s.lessonDone) + ' 课', go: '去补课 ›', act: 'school',
        },
        { k: 'exam', ok: has('exam'), txt: C.exam || '', how: '断局堂最后一课，考过才算学满', go: '去考 ›', act: 'exam' },
        {
          k: 'rep', ok: has('rep'), txt: C.rep || '',
          how: '还差 ' + Math.max(0, 150 - s.rep) + ' 声望（多刷几课就有了）', go: '去攒声望 ›', act: 'school',
        },
      ];
    },
  },
  onLoad() {
    this.refresh();
  },
  onShow() {
    this.refresh(); // 考完出师试回来要刷新
  },
  methods: {
    refresh() {
      try {
        const p = prog() || {};
        const chart = getChart();
        const lessonDone = Object.keys(p.lesson || {}).length;
        const rep = repTotal();
        this.st = hillState({
          hasChart: !!chart,
          lessonDone,
          total: 36,
          rep,
          examPassed: !!(p.lesson && p.lesson[36]),
        });
        this.rank = rankOf(rep) || { n: '蒙士' };
        this.yong = chart && chart.yong ? chart.yong.yongWx : '';
        this.level = chart && chart.strength ? chart.strength.level : '';
      } catch (e) {
        console.error('[hill] 状态出错:', e);
        this.st = hillState({});
      }
      try { this.today = todayKey(); } catch (e) { this.today = ''; }
    },
    doAct(a) {
      if (a === 'title') { uni.reLaunch({ url: '/pages/title/title' }); return; }
      if (a === 'school') { uni.navigateTo({ url: '/pkg-school/pages/school/school' }); return; }
      if (a === 'exam') { uni.navigateTo({ url: '/pkg-school/pages/lesson/lesson?id=36' }); return; }
    },
    copyWrit() {
      const s = this.st;
      const txt = '【历象 · 下山文牒】\n' +
        '段位：' + (this.rank.n || '') + '\n' +
        '已通课程：' + s.lessonDone + ' / ' + s.total + '\n' +
        (this.yong ? '用神：' + this.yong + '\n' : '') +
        (this.today ? '日期：' + this.today + '\n' : '') +
        '\n' + ((HILL_COPY && HILL_COPY.wenDie) || '') + '\n\n' +
        ((HILL_COPY && HILL_COPY.wenDieTail) || '') + '\n' + (ASK_TAIL || '');
      uni.setClipboardData({ data: txt, success: () => uni.showToast({ title: '文牒已复制', icon: 'none' }) });
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 60rpx; }
.head { margin: 10rpx 0 22rpx; }
.htitle { display: block; font-size: 40rpx; font-weight: 600; color: #4a3c28; letter-spacing: 6rpx; text-align: center; }
.hsub { display: block; font-size: 22rpx; color: #8a7a5e; text-align: center; margin-top: 8rpx; }
.card { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 16rpx; padding: 24rpx; margin-bottom: 22rpx; }
.sec { font-size: 26rpx; font-weight: 600; color: #8a4a26; letter-spacing: 4rpx; margin-bottom: 16rpx; }

.crow { display: flex; align-items: flex-start; padding: 14rpx 0; border-bottom: 1rpx solid #f0e6d2; }
.crow:last-of-type { border-bottom: none; }
.cmark { width: 36rpx; font-size: 26rpx; color: #c0b49a; flex-shrink: 0; }
.cmark.ok { color: #6a9955; }
.cbody { flex: 1; }
.ctxt { display: block; font-size: 24rpx; color: #5c503e; line-height: 1.6; }
.chow { display: block; font-size: 20rpx; color: #a5947a; margin-top: 4rpx; }
.cgo { font-size: 21rpx; color: #b4552d; border-bottom: 1rpx dashed #b4552d; flex-shrink: 0; margin-left: 10rpx; }

.pbar { margin-top: 18rpx; }
.pbt { display: block; font-size: 21rpx; color: #8a7a5e; margin-bottom: 8rpx; }
.bar { height: 8rpx; background: #eee3cb; border-radius: 5rpx; overflow: hidden; }
.fill { height: 100%; background: #b4552d; }

.plain { text-align: center; }
.ptext { display: block; font-size: 24rpx; color: #6b5f4a; line-height: 1.8; }
.btn { text-align: center; padding: 20rpx 0; border-radius: 14rpx; font-size: 28rpx; letter-spacing: 4rpx; margin-top: 18rpx; }
.btn.ghost { background: #fff; border: 1rpx solid #c9b48a; color: #8a4a26; }

.writ { border-color: #c9b48a; background: #fffdf7; }
.wtop { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 16rpx; }
.wtitle { font-size: 32rpx; font-weight: 600; color: #8a4a26; letter-spacing: 6rpx; }
.wdate { font-size: 20rpx; color: #a5947a; }
.wgrid { display: flex; flex-wrap: wrap; justify-content: space-between; background: #f7efdd; border-radius: 12rpx; padding: 16rpx 18rpx; margin-bottom: 16rpx; }
.wcell { width: 48%; display: flex; align-items: baseline; margin-bottom: 8rpx; }
.wlab { font-size: 20rpx; color: #a5947a; margin-right: 10rpx; }
.wval { font-size: 25rpx; color: #4a3c28; font-weight: 600; }
.wbody { display: block; font-size: 25rpx; color: #4a3c28; line-height: 2; text-indent: 2em; }
.wtail { display: block; font-size: 22rpx; color: #8a7a5e; margin-top: 14rpx; font-style: italic; line-height: 1.8; }
.mini { display: block; text-align: center; font-size: 20rpx; color: #b0a184; margin-top: 16rpx; line-height: 1.6; }
</style>
