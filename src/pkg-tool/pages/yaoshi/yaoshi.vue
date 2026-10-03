<template>
  <view class="wrap">
    <view class="scrollhead">
      <text class="lname">药 石 堂</text>
      <text class="laim">先认五行 · 再收本草 · 单选多选混合 · 脉案小考</text>
    </view>

    <!-- ============ 一、你 的 五 行 ============ -->
    <view v-if="view === 'hall' && rows.length" class="card">
      <text class="sec">你 的 五 行</text>
      <view v-for="r in rows" :key="r.wx" class="barrow">
        <text class="barw" :class="{ on: r.tag }">{{ r.wx }}</text>
        <view class="barbox">
          <view class="barfill" :style="{ width: barW(r), background: colorOf(r.wx) }"></view>
        </view>
        <text class="barn">{{ r.n }}</text>
        <text v-if="r.tag" class="bartag">{{ r.tag }}</text>
      </view>
      <text class="mini left">旺和弱只是多和少，不是好和坏——五行柜会按这个给你指两格。</text>
      <text class="mini left">盘只决定你先看哪一格；格子里的说法，对谁都一样。</text>
    </view>
    <view v-else-if="view === 'hall'" class="card">
      <text class="sec">还 没 有 命 籍</text>
      <text class="mini left">先去排一张盘，这里会按你的五行提醒先看哪两格。现在不妨先去归类，认认五行。</text>
    </view>

    <!-- ============ 二、五 行 柜 ============ -->
    <view v-if="view === 'hall'" class="card">
      <text class="sec">五 行 柜</text>
      <text class="mini left">每柜收满 {{ need }} 支签就点亮。亮齐五行，可得官声。</text>
      <view class="grid">
        <view
          v-for="x in cabs" :key="x.wx"
          class="cell" :class="{ lit: x.lit, on: cur === x.wx }"
          :style="{ borderColor: cur === x.wx ? colorOf(x.wx) : '#ead9b8' }"
          @tap="openCab(x.wx)"
        >
          <text class="cw" :style="{ color: colorOf(x.wx) }">{{ x.wx }}</text>
          <text class="cz">{{ x.zang }}</text>
          <text class="cn">{{ x.n }}/{{ x.need }}</text>
          <text v-if="x.lit" class="clit">亮</text>
        </view>
      </view>
      <view v-if="advice" class="advice">
        <text class="advicek">按 你 的 五 行</text>
        <text class="advicetxt">{{ advice }}</text>
      </view>
    </view>

    <!-- 柜中详情：大白话在前，原文折叠 -->
    <view v-if="view === 'hall' && d" class="card">
      <text class="sec">{{ d.wx }} · {{ d.zang }}</text>
      <view class="kv">
        <text class="k">五味</text><text class="v">{{ d.wei }}</text>
        <text class="k">五色</text><text class="v">{{ d.se }}</text>
        <text class="k">五志</text><text class="v">{{ d.zhi }}</text>
        <text class="k">五季</text><text class="v">{{ d.ji }}</text>
        <text class="k">五音</text><text class="v">{{ d.sheng }}</text>
      </view>

      <text class="sub">这 一 行 装 的 是 什 么</text>
      <text class="say">{{ d.say }}</text>

      <text class="sub">这 一 季 怎 么 过</text>
      <text class="lifeshort">「{{ d.lifeShort }}」</text>
      <text class="say">{{ d.life }}</text>

      <text class="sub">情 绪 那 点 事</text>
      <text class="say">{{ d.mood }}</text>

      <text class="sub">五 味 所 入</text>
      <text class="say">{{ ru.say }}</text>

      <view class="srcbar">
        <text class="srck">出 处</text>
        <text class="srcv">{{ (d.srcs || []).join(' ') }} {{ ru.src }}</text>
      </view>
      <view class="fold" @tap="showRaw = !showRaw">
        <text class="foldtxt">{{ showRaw ? '收 起 原 文 ↑' : '想看古文原文 ↓' }}</text>
      </view>
      <view v-if="showRaw" class="rawbox">
        <text class="quote">「{{ d.quote.text }}」</text>
        <text class="qsrc">—— {{ d.quote.src }}</text>
        <text class="quote">「{{ d.quote2.text }}」</text>
        <text class="qsrc">—— {{ d.quote2.src }}</text>
        <text class="quote">「{{ ru.quote.text }}」</text>
        <text class="qsrc">—— {{ ru.quote.src }}</text>
      </view>
    </view>

    <!-- ============ 三、归 类 入 柜（入口） ============ -->
    <view v-if="view === 'hall'" class="card">
      <text class="sec">归 类 入 柜</text>
      <text class="mini left">练手的地方：抽一味药，从【味·色·归经·功效】四个角度认它的五行归属。多数药明确归一行（单选，点那一行的柜子即可），少数会多重归属（可多选，须选满）——正是中药五行灵活的地方。</text>
      <text class="mini left">归类依据：{{ theorySrc.join(' · ') }}</text>
      <view class="btn grab" @tap="startGrab">开 始 归 类</view>
      <text class="mini left">今天还能记功 {{ grabLeft }} 局（每天 {{ grabCap }} 局封顶，超出仍可练习）</text>
    </view>

    <!-- ============ 三之二、归 类 入 柜（答题 · 多选） ============ -->
    <view v-if="view === 'grab' && q" class="card">
      <view class="gbar">
        <text class="gno">第 {{ gi + 1 }} / {{ grabQs.length }} 味</text>
        <text class="gright">已收对 {{ grabRight }}</text>
      </view>
      <text v-if="grabHint" class="mini">{{ grabHint }}</text>
      <text class="gherb">{{ q.name }}</text>
      <view class="dims">
        <view class="dim"><text class="dk">味</text><text class="dv">{{ q.wei || '—' }}</text></view>
        <view class="dim"><text class="dk">色</text><text class="dv">{{ q.se || '—' }}</text></view>
        <view class="dim"><text class="dk">归经</text><text class="dv">{{ q.gui || '—' }}</text></view>
        <view class="dim"><text class="dk">功效</text><text class="dv">{{ q.gx || '—' }}</text></view>
      </view>
      <text class="gask">{{ q.multi ? '从以上四个角度，这一味该入哪些柜？（可多选）' : '从以上四个角度，这一味药主要归哪个柜？（单选）' }}</text>
      <view class="cabs">
        <view
          v-for="w in wxs" :key="w"
          class="cab" :class="cabClass(w)"
          :style="{ color: colorOf(w) }"
          @tap="q.multi ? toggleCab(w) : selectSingle(w)"
        >{{ w }}</view>
      </view>
      <view v-if="fb" class="fbbox">
        <text class="fbtitle" :class="{ ok: fbOk }">{{ fbOk ? '归 对 了' : (q.multi ? '收 漏 了' : '选 错 了') }}</text>
        <text class="fbtxt">{{ fb }}</text>
      </view>
      <view v-if="!fb && q.multi" class="btn grab" :class="{ off: !sel.length }" @tap="confirmCab">确 认 入 柜</view>
      <view v-else-if="fb" class="btn grab" @tap="nextHerb">{{ gi < grabQs.length - 1 ? '下 一 味' : '看 结 算' }}</view>
      <view class="btn plain" @tap="backHall">回 到 药 石 堂</view>
    </view>

    <!-- ============ 三之三、归 类 结 算 ============ -->
    <view v-if="view === 'result'" class="card">
      <text class="sec">这 一 局</text>
      <text class="resbig">{{ res.right }} / {{ grabQs.length }}</text>
      <text class="mini">{{ res.pass ? '手很准，这一局记了功' : '还差一点，答对 ' + grabPass + ' 签才算记功' }}</text>
      <text v-if="res.newHerb.length" class="restxt">新收本草：{{ res.newHerb.join('、') }}</text>
      <text v-if="res.lit.length" class="restxt hi">柜子点亮：{{ res.lit.join('、') }}</text>
      <text v-if="res.credit > 0" class="restxt hi">官声 +{{ res.credit }}</text>
      <text v-if="res.all" class="restxt hi">五柜签条已收齐</text>
      <text class="mini left">这一局抽到的几味，归属如下：</text>
      <view v-for="(t, i) in review" :key="i" class="rev">
        <text class="revt">{{ t.name }} → 入【{{ t.wxs.join('、') }}】</text>
        <text class="revtip">{{ t.tip }}</text>
      </view>
      <view class="btn" @tap="startGrab">再 抓 一 局</view>
      <view class="btn plain" @tap="backHall">回 到 药 石 堂</view>
    </view>

    <!-- ============ 四、今 日 脉 案（每日小考） ============ -->
    <view v-if="view === 'hall'" class="card">
      <text class="sec">今 日 脉 案</text>
      <view class="mabox">
        <text class="scene">{{ ma.scene }}</text>
        <text class="ask">{{ ma.ask }}</text>
        <view
          v-for="(o, i) in ma.opts" :key="i"
          class="opt" :class="{ right: ma.answered && o === ma.ans, wrong: ma.answered && maPicked === o && o !== ma.ans }"
          @tap="pickMa(o)"
        >
          <text class="opttxt">{{ o }}</text>
        </view>
        <view v-if="ma.answered" class="expbox">
          <text class="expline">{{ ma.exp }}</text>
          <text class="qsrc">—— {{ ma.src }}</text>
        </view>
        <text v-else class="mini left">每天一道小考——选完才出讲解，讲的是古人的想法。</text>
        <text class="mini left">已答 {{ maStat.n }} 道 · 连答 {{ maStat.streak }} 天</text>
      </view>
    </view>

    <!-- ============ 四之二、脉 案 加 练（以官声多看一道） ============ -->
    <view v-if="view === 'hall'" class="card">
      <text class="sec">脉 案 加 练</text>
      <block v-if="maX">
        <view class="mabox">
          <text class="scene">{{ maX.scene }}</text>
          <text class="ask">{{ maX.ask }}</text>
          <view
            v-for="(o, i) in maX.opts" :key="'mx' + i"
            class="opt" :class="{ right: maXPicked && o === maX.ans, wrong: maXPicked === o && o !== maX.ans }"
            @tap="pickMaX(o)"
          >
            <text class="opttxt">{{ o }}</text>
          </view>
          <view v-if="maXPicked" class="expbox">
            <text class="expline">{{ maX.exp }}</text>
            <text class="qsrc">—— {{ maX.src }}</text>
          </view>
          <text class="mini left">{{ maXNote }}</text>
        </view>
      </block>
      <block v-else>
        <text class="mini left">每日脉案只有一道。想再看一道，可用官声加练——加练不计官声，只为多看一道。</text>
        <view v-if="maXStat.canBuy" class="btn grab" @tap="buyMa">以 {{ maXStat.cost }} 官声再加练一道</view>
        <text v-else class="mini left">今日加练已用完（每天 {{ maXStat.max }} 道），明日再来。</text>
      </block>
    </view>

    <text class="disclaimer">{{ disclaimer }}</text>
  </view>
</template>

<script>
import { getChart } from '../../../store/session.js';
import {
  rowsOf, suggestOf,
  grabRound, submitGrab, grabLeft, herbStat, HERB_NEED, GRAB_PASS, GRAB_DAY_CAP,
  maToday, maAnswer, maStat,
  maExtraStat, maExtraCase, maExtraTake, maExtraAnswer,
} from '../../../logic/yaoshi.js';
import { MA_BUY_WORDS } from '../../../data/rep-price.js';
import { WX_HEALTH, WU_RU, YAOSHI_DISCLAIMER, wxHealthOf } from '../../../data/wuxing-health.js';
import { THEORY_SRC } from '../../../data/yaoshi-herbs.js';

const COLOR = { 木: '#4a7c3f', 火: '#b4552d', 土: '#8a6a3a', 金: '#a08a2c', 水: '#5b7db1' };
const WXS = ['木', '火', '土', '金', '水'];

export default {
  data() {
    return {
      list: WX_HEALTH,
      ru: WU_RU,
      disclaimer: YAOSHI_DISCLAIMER,
      wxs: WXS,
      view: 'hall',
      rows: [],
      suggest: [],
      advice: '',
      cur: '',
      d: null,
      showRaw: false,
      ma: { opts: [], scene: '', ask: '', exp: '', src: '' },
      maPicked: '',
      maStat: { n: 0, streak: 0 },
      // 脉案加练（2026-10-03 新开的官声去处）：每日脉案之外，用官声多看一道
      maX: null,
      maXPicked: '',
      maXStat: { n: 0, max: 2, cost: 4, left: 2, canBuy: true },
      maXNote: MA_BUY_WORDS.noCredit,
      cabs: [],
      need: HERB_NEED,
      grabLeft: 0,
      grabCap: GRAB_DAY_CAP,
      grabPass: GRAB_PASS,
      grabQs: [],
      grabRight: 0,
      grabHint: '',
      gi: 0,
      picks: [],
      sel: [],
      fb: '',
      fbOk: false,
      theorySrc: THEORY_SRC,
      res: { right: 0, newHerb: [], lit: [], credit: 0, pass: false },
      review: [],
    };
  },
  computed: {
    q() { return this.grabQs[this.gi] || null; },
  },
  onLoad() {
    this.refresh();
  },
  onShow() {
    this.refresh();
  },
  methods: {
    colorOf(w) { return COLOR[w] || '#5c503e'; },
    barW(r) {
      const p = Math.max(6, Math.min(100, Number(r.pct) || 0));
      return p + '%';
    },
    /* ---------- 主视图 ---------- */
    refresh() {
      const chart = getChart();
      this.rows = rowsOf(chart || {});
      this.suggest = suggestOf(chart || {});
      /* 平衡建议：只说「多的一行学怎么收、少的一行看看怎么养」，不做身体结论 */
      this.advice = '';
      if (this.suggest.length >= 2) {
        const t0 = (this.rows.find((r) => r.wx === this.suggest[0]) || {}).tag || '';
        const t1 = (this.rows.find((r) => r.wx === this.suggest[1]) || {}).tag || '';
        if (t0 && t1) {
          this.advice = '先看「' + this.suggest[0] + '」「' + this.suggest[1] + '」这两格——偏' + t0
            + '的那行学学怎么收，偏' + t1 + '的那行看看它怎么养。';
        }
      }
      const st = herbStat();
      this.cabs = st.rows.map((r) => {
        const h = wxHealthOf(r.wx) || {};
        return { wx: r.wx, zang: h.zang || '', n: r.n, need: r.need, lit: r.lit };
      });
      this.grabLeft = grabLeft();
      const m = maToday();
      this.ma = {
        id: m.id, scene: m.scene, ask: m.ask, opts: m.opts, ans: m.ans, exp: m.exp, src: m.src,
        answered: m.answered, pick: m.pick,
      };
      this.maPicked = m.pick || '';
      this.maStat = maStat();
      this.refreshMaX();
      if (this.view === 'hall') {
        if (!this.d) {
          const first = (this.suggest && this.suggest[0]) || '木';
          this.openCab(first);
        }
      }
    },
    openCab(wx) {
      this.cur = wx;
      this.d = wxHealthOf(wx);
      this.showRaw = false;
    },
    /** 刷新加练区：有买过且没答完的题就摆出来，否则回到「想再加练」的入口 */
    refreshMaX() {
      try { this.maX = maExtraCase(); } catch (e) { this.maX = null; }
      try { this.maXStat = maExtraStat(); } catch (e) { /* 账坏了只影响加练 */ }
    },
    /** 以官声加练一道：先问后换，官声不够一分不动 */
    buyMa() {
      let probe = null;
      try { probe = maExtraTake(false); } catch (e) { probe = null; }
      if (!probe) { uni.showToast({ title: '这次没换成，稍后再试', icon: 'none' }); return; }
      if (probe.done) { uni.showToast({ title: probe.word, icon: 'none', duration: 2200 }); return; }
      uni.showModal({
        title: '加练一道',
        content: probe.word || MA_BUY_WORDS.ask(probe.cost),
        confirmText: '换一道',
        cancelText: '算了',
        success: (res) => {
          if (!res.confirm) return;
          let r = null;
          try { r = maExtraTake(true); } catch (e) { r = null; }
          if (!r || !r.ok) {
            uni.showToast({ title: (r && r.word) || '这次没换成', icon: 'none', duration: 2200 });
            return;
          }
          this.maXPicked = '';
          this.refreshMaX();
          uni.showToast({ title: r.word, icon: 'none', duration: 2000 });
        },
      });
    },
    /** 答加练题：只对答案给讲解，不计官声 */
    pickMaX(o) {
      if (!this.maX || this.maXPicked) return;
      let r = null;
      try { r = maExtraAnswer(this.maX.id, o); } catch (e) { r = null; }
      this.maXPicked = o;
      uni.showToast({ title: r && r.right ? '答对了 · 加练不计官声' : '看看讲解怎么说', icon: 'none' });
    },
    pickMa(o) {
      if (this.ma.answered) return;
      const r = maAnswer(this.ma.id, o);
      this.maPicked = o;
      this.ma.answered = true;
      this.maStat = maStat();
      if (r && r.right && r.credit > 0) {
        uni.showToast({ title: '答对了 · 官声 +' + r.credit, icon: 'none' });
      } else if (r && r.right) {
        uni.showToast({ title: '答对了', icon: 'none' });
      } else {
        uni.showToast({ title: '看看讲解怎么说', icon: 'none' });
      }
    },
    /* ---------- 抓药（主线单选 + 全景多选） ---------- */
    startGrab() {
      const chart = getChart();
      this.grabQs = grabRound(8, chart);
      const wang = this.rows.filter((r) => r.tag === '旺').map((r) => r.wx);
      this.grabHint = wang.length === 1
        // 2026-10-02 阿达：提审合规——主语从「你的盘」退成「这一类盘」。
        // 健康类内容 + 个体化主语是审核敏感组合；口径改了，该说的一句没少。
        ? '「' + wang[0] + '」偏旺的盘，一般从「' + wang[0] + '」柜认起——本局只讲五行归类的思路'
        : '';
      this.gi = 0;
      this.picks = [];
      this.sel = [];
      this.grabRight = 0;
      this.fb = '';
      this.fbOk = false;
      this.view = 'grab';
    },
    cabClass(w) {
      if (!this.fb) return { on: this.sel.indexOf(w) >= 0 };
      const correct = this.q.multi ? this.q.wxs.indexOf(w) >= 0 : w === this.q.wxs[0];
      const picked = this.sel.indexOf(w) >= 0;
      return { isok: correct, isbad: picked && !correct };
    },
    toggleCab(w) {
      if (this.fb) return;
      const i = this.sel.indexOf(w);
      if (i >= 0) this.sel.splice(i, 1);
      else this.sel.push(w);
    },
    judge(q, sel) {
      if (q.multi) {
        if (!sel || sel.length !== q.wxs.length) return false;
        return sel.slice().sort().join('') === q.wxs.slice().sort().join('');
      }
      const ans = q.wxs[0];
      return sel.length === 1 && sel[0] === ans;
    },
    selectSingle(w) {
      if (this.fb) return;
      this.sel = [w];
      this.confirmCab();
    },
    confirmCab() {
      if (this.fb) return;
      const q = this.q;
      const sel = this.sel;
      if (!sel.length) return;
      const ok = this.judge(q, sel);
      this.picks[this.gi] = q.multi ? sel.slice() : sel[0];
      if (ok) this.grabRight++;
      this.fbOk = ok;
      this.fb = this.buildFb(q, sel, ok);
    },
    buildFb(q, sel, ok) {
      const why = (q.why || []).map((x) => x.dim + '·' + x.val + '→' + x.wx).join('；');
      const ans = '【' + q.wxs.join('、') + '】';
      if (ok) {
        if (q.multi) return '「' + q.name + '」归' + ans + '。' + why + '。同一味可多重归属，正是灵活之处。';
        return '「' + q.name + '」归' + ans + '。' + why + '。';
      }
      if (q.multi) {
        const miss = q.wxs.filter((w) => sel.indexOf(w) < 0);
        const extra = sel.filter((w) => q.wxs.indexOf(w) < 0);
        let tail = '';
        if (miss.length) tail += '你漏了 ' + miss.join('、') + ' 柜。';
        if (extra.length) tail += '你多勾了 ' + extra.join('、') + ' 柜。';
        return '「' + q.name + '」该入' + ans + '。' + why + '。' + tail;
      }
      const pickW = sel[0] || '';
      return '「' + q.name + '」归' + ans + '，不是「' + pickW + '」柜。' + why + '。';
    },
    nextHerb() {
      if (this.gi < this.grabQs.length - 1) {
        this.gi++;
        this.fb = '';
        this.sel = [];
        return;
      }
      this.res = submitGrab(this.grabQs, this.picks);
      this.review = this.grabQs.slice();
      this.view = 'result';
    },
    backHall() {
      this.view = 'hall';
      this.refresh();
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 60rpx; }
.scrollhead { text-align: center; margin-bottom: 20rpx; }
.lname { display: block; font-size: 40rpx; font-weight: 600; color: #8a4a26; letter-spacing: 6rpx; }
.laim { display: block; font-size: 22rpx; color: #8a7a5e; margin-top: 8rpx; }
.card { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 16rpx; padding: 22rpx; margin-bottom: 22rpx; }
.sec { display: block; text-align: center; font-size: 27rpx; letter-spacing: 5rpx; color: #8a4a26; margin-bottom: 16rpx; }
.sub { display: block; font-size: 24rpx; color: #8a4a26; letter-spacing: 3rpx; margin: 20rpx 0 8rpx; }
.mini { display: block; font-size: 20rpx; color: #a5947a; text-align: center; margin-top: 10rpx; line-height: 1.6; }
.mini.left { text-align: left; }

/* 脉案 */
.mabox { margin-top: 4rpx; }
.scene { display: block; font-size: 25rpx; color: #4a3c28; line-height: 1.85; }
.ask { display: block; font-size: 25rpx; color: #8a4a26; line-height: 1.85; margin: 10rpx 0 14rpx; }
.opt { border: 1rpx solid #ead9b8; border-radius: 12rpx; padding: 16rpx 18rpx; margin-bottom: 12rpx; background: #fffdf7; }
.opt.right { background: #eef5e8; border-color: #8fb277; }
.opt.wrong { background: #fbeaea; border-color: #cf9090; }
.opttxt { font-size: 25rpx; color: #4a3c28; line-height: 1.7; }
.expbox { background: #f8f1df; border-left: 4rpx solid #c8a35a; padding: 14rpx 16rpx; border-radius: 8rpx; margin-top: 6rpx; }
.expline { display: block; font-size: 24rpx; color: #5c503e; line-height: 1.8; }
.qsrc { display: block; font-size: 20rpx; color: #a5947a; text-align: right; margin-top: 6rpx; }

/* 本草架 */
.grid { display: flex; justify-content: space-between; margin-top: 12rpx; }
.cell { width: 18%; text-align: center; padding: 16rpx 0; border: 1rpx solid #ead9b8; border-radius: 12rpx; background: #fffdf7; }
.cell.on { background: #fdf6e6; }
.cell.lit { background: #f6f0d8; border-color: #c8a35a; }
.cw { display: block; font-size: 40rpx; font-weight: 600; line-height: 1.3; }
.cz { display: block; font-size: 20rpx; color: #8a7a5e; margin-top: 2rpx; }
.cn { display: block; font-size: 17rpx; color: #a5947a; margin-top: 4rpx; }
.clit { display: block; font-size: 17rpx; color: #8a4a26; margin-top: 2rpx; }

/* 本草架 · 平衡建议 */
.advice { margin-top: 16rpx; background: #f8f3e4; border-radius: 10rpx; padding: 14rpx 16rpx; }
.advicek { display: block; font-size: 20rpx; color: #8a4a26; letter-spacing: 3rpx; }
.advicetxt { display: block; font-size: 24rpx; color: #5c503e; line-height: 1.8; margin-top: 6rpx; }

/* 详情 */
.kv { display: flex; flex-wrap: wrap; margin-bottom: 6rpx; }
.k { width: 22%; font-size: 22rpx; color: #a5947a; line-height: 1.9; }
.v { width: 28%; font-size: 24rpx; color: #4a3c28; line-height: 1.9; }
.say { display: block; font-size: 25rpx; color: #5c503e; line-height: 1.9; }
.lifeshort { display: block; font-size: 26rpx; color: #8a4a26; line-height: 1.9; letter-spacing: 2rpx; }
.srcbar { display: flex; margin-top: 20rpx; border-top: 1rpx dashed #e3d3b0; padding-top: 14rpx; }
.srck { width: 90rpx; font-size: 21rpx; color: #a5947a; }
.srcv { flex: 1; font-size: 21rpx; color: #8a7a5e; line-height: 1.7; }
.fold { text-align: center; margin-top: 14rpx; }
.foldtxt { font-size: 21rpx; color: #a5947a; border-bottom: 1rpx dashed #cbb08a; padding-bottom: 2rpx; }
.rawbox { background: #f8f3e4; border-radius: 10rpx; padding: 16rpx; margin-top: 12rpx; }
.quote { display: block; font-size: 24rpx; color: #4a3c28; line-height: 1.9; margin-top: 6rpx; }

/* 抓药 */
.gbar { display: flex; justify-content: space-between; margin-bottom: 16rpx; }
.gno { font-size: 22rpx; color: #8a6f3c; }
.gright { font-size: 22rpx; color: #4a7c3f; }
.gcls { display: block; text-align: center; font-size: 22rpx; color: #a5947a; }
.gherb { display: block; text-align: center; font-size: 70rpx; font-weight: 600; color: #8a4a26; line-height: 1.5; letter-spacing: 8rpx; }
.gask { display: block; text-align: center; font-size: 25rpx; color: #5c503e; margin-bottom: 18rpx; }
.dims { display: flex; flex-wrap: wrap; justify-content: space-between; background: #f8f3e4; border-radius: 10rpx; padding: 16rpx 14rpx; margin-bottom: 16rpx; }
.dim { width: 48%; display: flex; align-items: baseline; margin: 6rpx 0; }
.dk { width: 64rpx; font-size: 22rpx; color: #8a4a26; letter-spacing: 2rpx; }
.dv { flex: 1; font-size: 24rpx; color: #4a3c28; line-height: 1.5; }
.btn.grab.off { opacity: 0.5; }
.cabs { display: flex; justify-content: space-between; }
.cab { width: 18%; text-align: center; font-size: 42rpx; font-weight: 600; padding: 22rpx 0; border: 1rpx solid #ead9b8; border-radius: 14rpx; background: #fffdf7; }
.cab.isok { background: #eef5e8; border-color: #8fb277; }
.cab.isbad { background: #fbeaea; border-color: #cf9090; }
.fbbox { margin-top: 18rpx; padding: 16rpx; border-radius: 10rpx; background: #f8f1df; }
.fbtitle { display: block; font-size: 24rpx; color: #b4552d; letter-spacing: 3rpx; }
.fbtitle.ok { color: #4a7c3f; }
.fbtxt { display: block; font-size: 24rpx; color: #5c503e; line-height: 1.8; margin-top: 6rpx; }

/* 结算 */
.resbig { display: block; text-align: center; font-size: 60rpx; color: #8a4a26; font-weight: 600; line-height: 1.6; }
.restxt { display: block; font-size: 24rpx; color: #5c503e; line-height: 1.9; margin-top: 8rpx; }
.restxt.hi { color: #8a4a26; }
.rev { border-top: 1rpx dashed #e3d3b0; padding: 12rpx 0; }
.revt { display: block; font-size: 24rpx; color: #4a3c28; }
.revtip { display: block; font-size: 21rpx; color: #a5947a; line-height: 1.7; margin-top: 2rpx; }

/* 通用 */
.btn { margin-top: 22rpx; background: #8a4a26; color: #fffcf3; text-align: center; font-size: 28rpx; letter-spacing: 4rpx; padding: 18rpx 0; border-radius: 12rpx; }
.btn.grab { margin-top: 18rpx; }
.btn.plain { background: #fffdf7; color: #8a4a26; border: 1rpx solid #d9c49a; }
.barrow { display: flex; align-items: center; margin-bottom: 10rpx; }
.barw { width: 40rpx; font-size: 26rpx; color: #5c503e; }
.barw.on { color: #8a4a26; font-weight: 600; }
.barbox { flex: 1; height: 16rpx; background: #f3ead6; border-radius: 8rpx; overflow: hidden; margin: 0 12rpx; }
.barfill { height: 16rpx; border-radius: 8rpx; }
.barn { width: 40rpx; font-size: 22rpx; color: #a5947a; text-align: right; }
.bartag { width: 44rpx; font-size: 19rpx; color: #8a4a26; text-align: center; margin-left: 8rpx; background: #f6ecd8; border-radius: 6rpx; }
.disclaimer { display: block; font-size: 18rpx; color: #b0a184; line-height: 1.7; margin-top: 18rpx; }
</style>
