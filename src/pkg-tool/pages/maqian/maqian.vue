<template>
  <!-- 马前课 · 独立起课（2026-11-16 独立开课，与江氏并列，两条线各说各的话）
       【口径】走《增补玉匣记·李淳风六壬时课》正统：大安起正月 → 月上起日 → 日上起时，
               末宫即答案，停在哪格读哪格。不排地支六亲 / 五星，不取用神，不转太极。
       【结果四段】① 一句结论（前置）→ ② 三转过程可复现 → ③ 这件事怎么读（分科或本义）
                    → ④ 出处与免责（合并一块）。不套江氏八段。
       【次数】独立额度，每日 2 次（不挤占江氏）；课历用 maqian 独立 tag。
       【端侧】小程序端整块条件编译切掉起课（v-if 只挡渲染，字面量照样进包）。 -->
  <!-- #ifdef H5 -->
  <view v-if="show" class="wrap">
    <view class="khead">
      <view class="kh-l">
        <text class="kh-z">{{ zhiStr }}时</text>
        <text class="kh-s">{{ lunarStr }}</text>
      </view>
      <view class="kh-r"><text class="kh-y">{{ dateStr }}</text></view>
    </view>

    <view class="qbar"><text class="qb-t">{{ quotaWord }}</text><text class="qb-s">官声 {{ credit }}</text></view>

    <view v-if="!blocked" class="card">
      <text class="ct">起 一 课</text>
      <text class="csub">正统走农历月、日、时三转，末宫落在哪格，就读哪格。想先看怎么读，先点「问的方向」；不点也能起，按那一宫的本义看。</text>

      <text class="ct ct2">起 法</text>
      <view class="modes">
        <view v-for="m in modes" :key="m.k" class="md" :class="{ on: mode === m.k }" @tap="pickMode(m.k)">
          <text class="mdn">{{ m.n }}</text>
        </view>
      </view>
      <text class="mnote">{{ modeNote }}</text>

      <!-- 正统：农历月 + 农历日 + 时辰 -->
      <block v-if="mode === 'zheng'">
        <text class="ct ct2">农 历 月 日</text>
        <view class="inputs">
          <input class="in" type="number" v-model="lunarM" placeholder="农历月（1–12）" />
          <input class="in" type="number" v-model="lunarD" placeholder="农历日（1–30）" />
        </view>
        <text class="ct ct2">占 事 时 辰</text>
        <view class="zhis">
          <view v-for="(z, i) in zhiList" :key="z" class="zh" :class="{ on: hourIdx === i }" @tap="pickZhi(i)">
            <text class="zhn">{{ z }}</text>
          </view>
        </view>
      </block>

      <!-- 变通：随手报三个数（二级入口，强制标注非正统） -->
      <block v-else>
        <text class="ct ct2">随 手 报 三 数</text>
        <view class="inputs">
          <input class="in" type="number" v-model="n1" placeholder="第一个数" />
          <input class="in" type="number" v-model="n2" placeholder="第二个数" />
          <input class="in" type="number" v-model="n3" placeholder="第三个数" />
        </view>
        <text class="btnote">{{ biantongNote }}</text>
      </block>

      <text class="ct ct2">问 的 方 向</text>
      <view class="kinds">
        <view v-for="k in choices" :key="k.k" class="kd" :class="{ on: kind === k.k, fb: k.fallback }" @tap="pickKind(k.k)">
          <text class="kdn">{{ k.n }}</text>
        </view>
      </view>
      <text v-if="!kind" class="kpre">没选也没关系，直接起一课，按那一宫的本义看。</text>
      <text v-else class="kback" @tap="pickKind('')">不挑了，只看这一宫</text>
      <view class="go" @tap="qi">起 一 课</view>
    </view>
    <view v-else class="card stop">
      <text class="st-t">今日起够了</text>
      <text class="st-s">{{ stopWord }}</text>
      <view v-if="canPay" class="btn pay" @tap="payOnce">{{ payBtn }}</view>
    </view>

    <!-- 结果区 -->
    <block v-if="cur">
      <view class="card">
        <text class="ct">掌 诀 · 这 一 课 走 的 路</text>
        <maqian-palm :route="cur.route" :name="cur.answer" />
        <text class="palm-sub">六宫在三指六节上，顺时针数；深色那一格就是答案。</text>
      </view>

      <!-- ① 一句结论（前置） -->
      <view class="card godcard">
        <text class="ct">{{ read ? (read.kindName + ' · 这 一 问') : '这 一 课' }}</text>
        <view class="hlcard">
          <text class="hl-l">这 一 句</text>
          <text class="hl-v">{{ leadLine }}</text>
        </view>

        <!-- ② 三转过程可复现 -->
        <view class="dv">
          <text class="dv-l">怎么落的</text>
          <view class="dv-r">
            <text class="dv-from">自大安起</text>
            <text v-for="(s, i) in cur.steps" :key="i" class="dv-s">{{ s.note }} → {{ s.to }}</text>
          </view>
        </view>
        <text class="dv-duty">{{ echoNote }}</text>

        <!-- ③ 这件事怎么读（兜底时标题改「这一宫怎么读」） -->
        <view v-if="read" class="ansbody">
          <text class="sec-t">{{ read.general ? '这 一 宫 怎 么 读' : '这 件 事 怎 么 读' }}</text>
          <text v-if="read.general" class="gen-lead">没归到具体事类，就按这一宫的本义看。</text>
          <text class="ans-g">末宫落在「{{ read.god }}」</text>
          <view class="step"><text class="sn">1</text><view class="sb"><text class="st">这一宫怎么读</text><text class="sv">{{ read.duan }} {{ read.bai }}</text></view></view>
          <view class="step"><text class="sn">2</text><view class="sb"><text class="st">怎么做</text><text class="sv">{{ read.yi }}</text></view></view>
          <view class="step"><text class="sn">3</text><view class="sb"><text class="st">方位与数（参照）</text><text class="sv">{{ god.pos }} · 谋事数{{ god.nums }} —— 各家用法不一，只作参照，不作定论。</text></view></view>
        </view>

        <!-- ④ 出处与免责（合并成一个区块，不重复、不加小字副标） -->
        <text class="disc">{{ srcText }}{{ disclaimer }}</text>
        <view class="about" @tap="aboutOpen = !aboutOpen">
          <text class="ab-t">{{ aboutOpen ? '收起「关于这一课」' : '关于这一课（它的分寸）' }}</text>
        </view>
        <text v-if="aboutOpen" class="ab-body">{{ limitText }}</text>
        <text class="reg" @tap="again">再 起 一 课</text>
      </view>
    </block>

    <!-- 课历：maqian 独立 tag，不与江氏混在一处 -->
    <view class="card kelog">
      <text class="ct">近 期 起 过 的 课</text>
      <view v-if="displayKe.length === 0" class="klempty">还没有起过课，先去上面起一课</view>
      <view v-for="r in displayKe" :key="r.id" class="krow" @tap="openKe(r)">
        <view class="kr-main">
          <text class="kr-t">{{ r.ts }}</text>
          <text class="kr-m">{{ r.answer }}{{ r.kindName ? ' · ' + r.kindName : '' }}</text>
        </view>
        <text class="kr-del" @tap.stop="delThisKe(r.id)">删</text>
      </view>
    </view>
  </view>
  <!-- #endif -->

  <!-- 小程序端：整块切掉起课后，只留温和说明，不白屏 -->
  <view v-if="!show" class="wrap">
    <view class="card"><text class="ct">{{ keLabel }}</text><text class="bai">{{ keHold }}</text></view>
    <view class="btn ghost" @tap="back">回 府 邸</view>
  </view>
</template>

<script>
// 江氏相关符号一律不 import（防串门红线）。
import { maqianKe, maqianByNums } from '../../../logic/maqian.js';
import { MQ_GODS, MQ_SHICHEN, MQ_SRC, MQ_DISCLAIMER, MQ_LIMIT, MQ_BIANTONG_NOTE } from '../../../data/maqian-gods.js';
import { MQ_CHOICES, mqRead } from '../../../data/maqian-read.js';
import MaqianPalm from '../../../components/maqian-palm/maqian-palm.vue';
import { solarTst, shichenAt, lunarToday } from '../../../logic/course-clock.js';
import { Lunar } from '../../../engine/esm/lunar.js';
import { load, save, creditTotal, addCredit } from '../../../store/progress.js';
import { KE_COPY, KE_COST } from '../../../logic/ke-quota.js';
import { TEST_OPEN, TEST_DAILY } from '../../../logic/test-open.js';
import { KE_LABEL_MAQIAN, KE_HOLD_MAQIAN, KE_TOAST } from '../../../data/copy-mode.js';

let show = false;
// #ifdef H5
show = true;
// #endif

const QUOTA_KEY = 'tdca_maqian_quota';  // 独立额度，与江氏 xiao/da 不共用
const KELOG_KEY = 'tdca_maqian_kelog';  // 独立课历，tag=maqian
const DAILY = 2;

function todayKey() {
  const n = new Date();
  return n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
}
function stamp() {
  const n = new Date();
  const p = (x) => (x < 10 ? '0' + x : '' + x);
  return n.getFullYear() + '-' + p(n.getMonth() + 1) + '-' + p(n.getDate()) + ' ' + p(n.getHours()) + ':' + p(n.getMinutes());
}

export default {
  components: { MaqianPalm },
  data() {
    return {
      show,
      cur: null,
      read: null,
      mode: 'zheng',
      modes: [{ k: 'zheng', n: '正统月日时' }, { k: 'bian', n: '换种取数' }],
      zhiList: MQ_SHICHEN,
      hourIdx: 0,
      lunarM: '',
      lunarD: '',
      n1: '', n2: '', n3: '',
      choices: MQ_CHOICES,
      kind: '',
      aboutOpen: false,
      keList: [],
      credit: 0,
      blocked: false,
      canPay: false,
      quotaWord: '',
      stopWord: '',
      payBtn: KE_COPY.payBtn(KE_COST),
      lunarStr: '', zhiStr: '子', dateStr: '',
      biantongNote: MQ_BIANTONG_NOTE,
      srcText: MQ_SRC,
      disclaimer: MQ_DISCLAIMER,
      limitText: MQ_LIMIT,
      keLabel: KE_LABEL_MAQIAN,
      keHold: KE_HOLD_MAQIAN,
    };
  },
  computed: {
    god() { return MQ_GODS[(this.cur && this.cur.answerPalace) || 0]; },
    modeNote() {
      return this.mode === 'zheng'
        ? '大安起正月，月上起日，日上起时；数到哪格停在哪格，末宫就是这一课。'
        : '随手报三个数，照样顺数三遍。这是民间变通取数，非正统月日时。';
    },
    leadLine() {
      if (!this.cur) return '';
      if (!this.read) return '这一课落在「' + this.cur.answer + '」，按这一宫的本义看。';
      return '落在「' + this.read.god + '」——' + this.god.xiang + '。' + this.read.duan;
    },
    echoNote() {
      const c = this.cur;
      if (!c) return '';
      if (c.biantong) return '民间变通取数（报 ' + c.nums.join(' / ') + '），非正统月日时；起点那格算第 1 下。';
      return '农历 ' + c.month + ' 月 ' + c.day + ' 日 · ' + c.zhi + '时 · 三转，起点那格算第 1 下；末宫即答案。';
    },
    displayKe() { return this.keList.slice(0, 6); },
  },
  onLoad() {
    if (!this.show) {
      uni.showToast({ title: KE_TOAST, icon: 'none', duration: 2000 });
      setTimeout(() => { uni.reLaunch({ url: '/pages/home/home' }); }, 900);
      return;
    }
    this.clock();
    this.initQuota();
    this.keList = load(KELOG_KEY, []);
  },
  onShow() {
    if (this.show) this.keList = load(KELOG_KEY, []);
  },
  methods: {
    clock() {
      if (!this.show) return;
      const now = new Date();
      const tst = solarTst(now, 120);
      const sc = shichenAt(tst.hour);
      const lt = lunarToday(now);
      this.lunarStr = lt ? lt.mCn + '月' + lt.dCn : '';
      this.zhiStr = sc.zhi;
      this.hourIdx = Math.max(0, MQ_SHICHEN.indexOf(sc.zhi));
      this.dateStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
      // 正统起法默认填今日农历月日（数字），用户可改
      try {
        const lu = Lunar.fromDate(now);
        this.lunarM = String(Math.abs(lu.getMonth()));
        this.lunarD = String(lu.getDay());
      } catch (e) { /* 拿不到就留空，用户自填 */ }
    },
    initQuota() {
      this.credit = creditTotal();
      const st = this.quotaStat();
      this.quotaWord = TEST_OPEN ? KE_COPY.left(TEST_DAILY) : (st.left > 0 ? KE_COPY.left(st.left) : '今日免费次数已用完');
      this.blocked = !TEST_OPEN && st.left <= 0;
      const lack = Math.max(0, KE_COST - this.credit);
      this.canPay = this.blocked && lack === 0;
      this.stopWord = lack > 0 ? KE_COPY.lack(lack) : KE_COPY.used;
    },
    quotaStat() {
      if (TEST_OPEN) return { used: 0, left: TEST_DAILY };
      const q = load(QUOTA_KEY, {});
      const used = q.date === todayKey() ? (Number(q.used) || 0) : 0;
      return { used, left: Math.max(0, DAILY - used) };
    },
    quotaTake(pay) {
      if (TEST_OPEN) return { ok: true, paid: 0 };
      const q = load(QUOTA_KEY, {});
      const used = q.date === todayKey() ? (Number(q.used) || 0) : 0;
      if (used < DAILY) {
        save(QUOTA_KEY, { date: todayKey(), used: used + 1 });
        return { ok: true, paid: 0 };
      }
      if (!pay) return { ok: false, paid: 0 };
      if (creditTotal() < KE_COST) return { ok: false, paid: 0 };
      addCredit(-KE_COST);
      save(QUOTA_KEY, { date: todayKey(), used: used + 1 });
      return { ok: true, paid: KE_COST };
    },
    take(pay) {
      const r = this.quotaTake(pay);
      this.credit = creditTotal();
      const st = this.quotaStat();
      this.quotaWord = st.left > 0 ? KE_COPY.left(st.left) : '今日免费次数已用完';
      this.blocked = !r.ok;
      const lack = Math.max(0, KE_COST - this.credit);
      this.canPay = !r.ok && lack === 0;
      this.stopWord = lack > 0 ? KE_COPY.lack(lack) : KE_COPY.used;
      if (!r.ok) { uni.showToast({ title: this.stopWord, icon: 'none', duration: 2400 }); return false; }
      if (r.paid > 0) uni.showToast({ title: KE_COPY.paid(r.paid), icon: 'none', duration: 2000 });
      return true;
    },
    payOnce() { if (this.take(true)) this.doQi(); },
    qi() { if (!this.take(false)) return; this.doQi(); this.saveThis(); },
    doQi() {
      if (this.mode === 'bian') {
        this.cur = maqianByNums(Number(this.n1) || 1, Number(this.n2) || 1, Number(this.n3) || 1);
      } else {
        this.cur = maqianKe(Math.abs(Number(this.lunarM)) || 1, Math.abs(Number(this.lunarD)) || 1, this.hourIdx);
      }
      this.refreshRead();
    },
    refreshRead() { this.read = mqRead(this.cur, this.kind); },
    saveThis() {
      if (!this.cur) return;
      const c = this.cur;
      const r = {
        id: Date.now() + '_' + Math.floor(Math.random() * 1000),
        ts: stamp(), tag: 'maqian', answer: c.answer, answerPalace: c.answerPalace,
        mode: c.mode, biantong: !!c.biantong, route: c.route,
        kind: this.kind || '', kindName: (MQ_CHOICES.find((x) => x.k === this.kind) || {}).n || '',
      };
      const l = load(KELOG_KEY, []);
      l.unshift(r);
      if (l.length > 200) l.length = 200;
      save(KELOG_KEY, l);
      this.keList = l;
    },
    openKe(rec) {
      if (!rec || typeof rec.answerPalace !== 'number') return;
      this.cur = {
        answer: rec.answer, answerPalace: rec.answerPalace, route: rec.route || [],
        steps: this.stepsOf(rec), mode: rec.mode, biantong: !!rec.biantong,
        nums: rec.nums, month: rec.month, day: rec.day, zhi: rec.zhi,
      };
      this.kind = rec.kind || '';
      this.refreshRead();
      try { uni.pageScrollTo({ scrollTop: 0, duration: 200 }); } catch (e) { /* 降级 */ }
    },
    stepsOf(rec) {
      if (rec.biantong) {
        const nums = rec.nums || [1, 1, 1];
        return [{ note: '报 ' + nums[0] }, { note: '报 ' + nums[1] }, { note: '报 ' + nums[2] }];
      }
      return [{ note: '农历 ' + (rec.month || 1) + ' 月' }, { note: (rec.day || 1) + ' 日' }, { note: (rec.zhi || '子') + ' 时' }];
    },
    delThisKe(id) {
      save(KELOG_KEY, load(KELOG_KEY, []).filter((r) => r.id !== id));
      this.keList = load(KELOG_KEY, []);
    },
    pickMode(k) { if (this.mode !== k) this.mode = k; },
    pickZhi(i) { this.hourIdx = i; },
    pickKind(k) {
      if (this.kind === k) return;
      this.kind = k;
      if (this.cur) this.refreshRead();
    },
    again() { this.kind = ''; this.read = null; this.cur = null; this.aboutOpen = false; },
    back() {
      const pages = getCurrentPages();
      const prev = pages.length > 1 ? pages[pages.length - 2] : null;
      if (prev && prev.route && prev.route.indexOf('pages/home/home') >= 0) uni.navigateBack();
      else uni.reLaunch({ url: '/pages/home/home' });
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 60rpx; }
.card { background: #fffdf6; border: 1rpx solid rgba(120,100,60,.18); border-radius: 14rpx; padding: 20rpx 22rpx; margin-bottom: 16rpx; }
.ct { display: block; font-size: 26rpx; font-weight: 600; color: #8a4a26; letter-spacing: 4rpx; margin-bottom: 12rpx; }
.ct2 { margin-top: 18rpx; }
.csub { display: block; font-size: 20rpx; color: #a08a5c; line-height: 1.7; }
.bai { display: block; font-size: 24rpx; color: #4a3a1c; line-height: 1.9; }
.khead { display: flex; align-items: center; justify-content: space-between; background: #fff8e8;
  border: 1rpx solid rgba(120,100,60,.18); border-radius: 14rpx; padding: 18rpx 22rpx; }
.kh-z { display: block; font-size: 40rpx; font-weight: 600; color: #a4561c; }
.kh-y { display: block; font-size: 26rpx; font-weight: 600; color: #8a4a26; }
.kh-s { display: block; font-size: 20rpx; color: #a08a5c; margin-top: 4rpx; }
.qbar { display: flex; justify-content: space-between; padding: 14rpx 6rpx 6rpx; font-size: 21rpx; color: #8a7a5e; }
.modes { display: flex; margin-top: 12rpx; }
.md { flex: 1; margin-right: 10rpx; padding: 14rpx 4rpx; text-align: center; box-sizing: border-box;
  border: 1rpx solid rgba(120,100,60,.24); border-radius: 10rpx; background: #fff; }
.md:last-child { margin-right: 0; }
.md.on { background: #f6e6c8; border-color: #c8863a; }
.mdn { font-size: 23rpx; font-weight: 600; color: #8a4a26; }
.mnote { display: block; font-size: 20rpx; color: #a08a5c; line-height: 1.7; margin-top: 12rpx; }
.inputs { display: flex; gap: 12rpx; margin-top: 12rpx; }
.in { flex: 1; min-width: 0; background: #fff; border: 1rpx solid rgba(120,100,60,.24); border-radius: 10rpx;
  padding: 16rpx 14rpx; font-size: 24rpx; color: #4a3a1c; }
.btnote { display: block; font-size: 19rpx; color: #a5947a; margin-top: 8rpx; line-height: 1.6; }
.zhis { display: flex; flex-wrap: wrap; margin-top: 12rpx; }
.zh { width: 15%; box-sizing: border-box; margin: 6rpx 0; text-align: center; padding: 12rpx 0;
  border: 1rpx solid rgba(120,100,60,.24); border-radius: 10rpx; background: #fff; }
.zh.on { background: #f6e6c8; border-color: #c8863a; }
.zhn { font-size: 23rpx; color: #8a4a26; }
.kinds { display: flex; flex-wrap: wrap; margin-top: 12rpx; }
.kd { width: 31%; box-sizing: border-box; margin: 6rpx 1%; padding: 14rpx 4rpx; text-align: center;
  border: 1rpx solid rgba(120,100,60,.24); border-radius: 10rpx; background: #fff; }
.kd.on { background: #f6e6c8; border-color: #c8863a; }
.kd.fb { border-style: dashed; }
.kdn { font-size: 23rpx; color: #8a4a26; }
.kpre { display: block; font-size: 20rpx; color: #a5947a; margin-top: 12rpx; line-height: 1.7; }
.kback { display: inline-block; font-size: 20rpx; color: #a4561c; margin-top: 12rpx; }
.go { margin-top: 24rpx; background: #a4561c; color: #fff8ea; border-radius: 12rpx; padding: 20rpx;
  text-align: center; font-size: 28rpx; letter-spacing: 6rpx; }
.stop { text-align: center; }
.st-t { display: block; font-size: 28rpx; color: #8a4a26; }
.st-s { display: block; font-size: 21rpx; color: #a08a5c; margin-top: 12rpx; line-height: 1.7; }
.btn { border-radius: 12rpx; padding: 18rpx; text-align: center; font-size: 25rpx; }
.btn.pay { background: #f6e6c8; color: #8a4a26; margin-top: 16rpx; }
.btn.ghost { background: #fffdf6; border: 1rpx solid rgba(120,100,60,.24); color: #8a4a26; }
.palm-sub { display: block; font-size: 19rpx; color: #a5947a; text-align: center; margin-top: 10rpx; line-height: 1.6; }
.hlcard { display: flex; align-items: flex-start; background: #fbf0d8; border-radius: 12rpx; padding: 18rpx; margin: 8rpx 0 16rpx; }
.hl-l { font-size: 20rpx; color: #a4561c; flex: 0 0 auto; margin-right: 14rpx; letter-spacing: 2rpx; }
.hl-v { font-size: 26rpx; font-weight: 600; color: #5a3a14; line-height: 1.6; flex: 1; }
.dv { display: flex; margin-top: 8rpx; }
.dv-l { font-size: 20rpx; color: #a4561c; flex: 0 0 130rpx; }
.dv-r { flex: 1; }
.dv-from { display: block; font-size: 20rpx; color: #a08a5c; margin-bottom: 6rpx; }
.dv-s { display: block; font-size: 21rpx; color: #6a5228; line-height: 1.9; }
.dv-duty { display: block; font-size: 19rpx; color: #a5947a; margin-top: 12rpx; line-height: 1.7; }
.sec-t { display: block; font-size: 24rpx; font-weight: 600; color: #8a4a26; letter-spacing: 3rpx;
  margin: 18rpx 0 10rpx; border-top: 1rpx solid rgba(120,100,60,.16); padding-top: 16rpx; }
.gen-lead { display: block; font-size: 20rpx; color: #a08a5c; margin-bottom: 10rpx; }
.ans-g { display: block; font-size: 22rpx; color: #6a5228; margin-bottom: 12rpx; }
.step { display: flex; margin: 12rpx 0; }
.sn { flex: 0 0 40rpx; width: 40rpx; height: 40rpx; line-height: 40rpx; text-align: center; border-radius: 50%;
  background: #f6e6c8; color: #a4561c; font-size: 22rpx; margin-right: 14rpx; }
.sb { flex: 1; }
.st { display: block; font-size: 21rpx; font-weight: 600; color: #8a4a26; }
.sv { display: block; font-size: 22rpx; color: #4a3a1c; line-height: 1.8; margin-top: 4rpx; }
.disc { display: block; font-size: 19rpx; color: #a5947a; line-height: 1.7; margin-top: 20rpx; }
.about { margin-top: 16rpx; }
.ab-t { font-size: 20rpx; color: #a4561c; }
.ab-body { display: block; font-size: 19rpx; color: #a08a5c; line-height: 1.8; margin-top: 10rpx; }
.reg { display: block; text-align: center; font-size: 24rpx; color: #a4561c; margin-top: 22rpx; }
.kelog .ct { margin-bottom: 8rpx; }
.klempty { font-size: 20rpx; color: #a5947a; padding: 12rpx 0; }
.krow { display: flex; align-items: center; justify-content: space-between; padding: 14rpx 0;
  border-bottom: 1rpx solid rgba(120,100,60,.12); }
.kr-t { display: block; font-size: 19rpx; color: #a5947a; }
.kr-m { display: block; font-size: 22rpx; color: #6a5228; margin-top: 4rpx; }
.kr-del { font-size: 20rpx; color: #a4561c; padding: 8rpx 16rpx; }
</style>
