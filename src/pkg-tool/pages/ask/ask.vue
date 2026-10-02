<template>
  <view class="wrap">
    <view class="head">
      <text class="htitle">问 师 父</text>
      <text class="hsub">挑一位先生，把犯难的事写下来，他按你的盘答</text>
    </view>

    <!-- ① 挑一位先生 -->
    <view class="card">
      <view class="sec">① 挑一位先生</view>
      <view class="mlist">
        <view
          v-for="m in masters" :key="m.name"
          class="mcard" :class="{ on: curMaster === m.name }"
          @tap="pickMaster(m.name)"
        >
          <image class="mav" :src="avatarOf(m.name)" mode="aspectFill" />
          <text class="mname">{{ m.name }}</text>
          <text class="mtitle">{{ m.title }}</text>
        </view>
      </view>
    </view>

    <!-- ② 你想问什么 -->
    <view class="card">
      <view class="sec">② 你想问的是</view>
      <view class="iptbox">
        <textarea
          class="ipt"
          v-model="q"
          :maxlength="50"
          placeholder="把犯难的事写下来，先生按你的盘答（50 字以内）"
          placeholder-class="ph"
          :auto-height="true"
        />
        <text class="count">{{ q.length }}/50</text>
      </view>

      <view class="quickrow">
        <text
          v-for="(t, i) in quick" :key="'qk' + i"
          class="qtag" @tap="useQuick(t)"
        >{{ t }}</text>
      </view>

      <view class="sendline">
        <text class="quota" :class="{ out: !quotaLeft }">{{ quotaWord }}</text>
        <view class="sendbtn" :class="{ off: !canSend }" @tap="send">问 先 生</view>
      </view>
      <text class="note">{{ aiNote }}</text>
    </view>

    <!-- 师父作答 -->
    <view v-if="ans" class="card answer">
      <view class="ahead">
        <image class="aav" :src="avatarOf(ans.master)" mode="aspectFill" />
        <view class="awho">
          <text class="aname">{{ ans.master }}</text>
          <text class="aq">「{{ ans.q }}」</text>
        </view>
        <text v-if="ans.ai" class="aitag">AI 生成</text>
      </view>

      <view v-if="ans.noChart" class="nochart">
        <text class="nctxt">{{ ans.say }}</text>
        <text class="lk" @tap="goChart">去领命籍 →</text>
      </view>

      <block v-else>
        <text class="asay">{{ ans.say }}</text>

        <view v-if="ans.points.length" class="points">
          <text v-for="(p, i) in ans.points" :key="i" class="pt">· {{ p }}</text>
        </view>

        <view v-if="ans.quote" class="quote">
          <text class="qtext">「{{ ans.quote }}」</text>
          <text class="qsrc">—— {{ ans.src }}</text>
          <text v-if="ans.bai" class="qbai">白话：{{ ans.bai }}</text>
        </view>

        <text v-if="ans.tail" class="tail">{{ ans.tail }}</text>
      </block>
    </view>

    <!-- 额度用完时的中性提示（付费会员体系已移除，不再出现任何开通/解锁入口） -->
    <view v-if="showWall" class="card wall">
      <view class="lockt">今日问得够多了</view>
      <text class="lockd">每人每日 {{ quota.limit }} 问，明日零点自动恢复。想接着琢磨，可以先去读两页《滴天髓》。</text>
    </view>

    <text class="mini">{{ (ans && !ans.noChart && ans.disclaimer) || '命理为传统文化研习，所有结果仅供参考，不能替代现实判断。' }}</text>
  </view>
</template>

<script>
import { getChart } from '../../../store/session.js';
import { askFree, askQuota, askConsume, textRisk } from '../../../logic/chart-view.js';
import { MASTERS, avatarOf, todayKey } from '../../../data/masters.js';
import { ASK_QUOTA_COPY, ASK_AI_NOTE } from '../../../data/ask-ai.js';
import { load, save } from '../../../store/progress.js';

/** 每日提问计数键（付费会员体系已移除，全员同一额度） */
const ASK_KEY = 'tdca_ask';

/* 测试期不限次。转正（或提审）时把 true 改成 false 即恢复每日限额（ASK_QUOTA.daily）。
 * 只动页面这一处开关，底下的 askQuota / askConsume 纯函数与 verify 断言都不受影响。
 * 注意：提审前建议关回 false——「不限次」会让审核看到无额度限制的自动答复。 */
// 2026-10-02 20:45 阿达：主人准备提审小程序，按正式口径关闭此开关（恢复每日限额）。
const ASK_TEST_ALL = false;

export default {
  data() {
    return {
      // 问师父页接的是八字按盘作答——没挂八字语料的先生（如邵彦和）先进不了名单
      masters: (MASTERS || []).filter((m) => m.askable !== false),
      curMaster: (MASTERS && MASTERS[0] && MASTERS[0].name) || '李淳风',
      // 小白不会组织语言，给几句能直接点的现成问法
      // 快捷问法：只留「自我认知 / 义理」两类，不含问未来、问运程的说法
      quick: ['我这性子该怎么处', '我适合做哪一行', '我和对象合得来吗', '用神是什么意思', '我容易在哪吃亏'],
      q: '',
      chart: null,
      ans: null,
      askSt: { date: '', n: 0 },
      quota: { date: '', n: 0, limit: 10, left: 10, can: true, word: '' },
      showWall: false,
      aiNote: ASK_AI_NOTE || '',
      // AI 作答开关：H5/App 端可接云端大模型；小程序端因资质限制走本地按盘作答。
      // 主人确认接云后把这里打开即可，页面其余部分不用动。
      aiOn: false,
      asking: false,
    };
  },
  computed: {
    quotaLeft() { return Number(this.quota && this.quota.left) || 0; },
    quotaWord() {
      if (ASK_TEST_ALL) return '测试期 · 不限次';
      return (this.quota && this.quota.word) || '';
    },
    canSend() {
      const t = (this.q || '').trim();
      return !!t && t.length <= 50 && !this.asking && !!this.quota.can;
    },
  },
  onLoad() {
    this.chart = getChart();
    this.refreshState();
  },
  onShow() {
    // 从命籍页回来可能刚立了盘，重取一次
    this.chart = getChart();
    this.refreshState();
  },
  methods: {
    avatarOf,
    pickMaster(n) {
      if (n !== this.curMaster) {
        this.curMaster = n;
        this.rerender(); // 换先生就同一句话重答一次，不额外花额度
      }
    },
    useQuick(t) {
      this.q = t;
      this.send(); // 快捷问句直接替玩家问出去，少一步操作
    },
    refreshState() {
      let st = null;
      try { st = uni.getStorageSync(ASK_KEY) || null; } catch (e) { st = null; }
      this.askSt = st && typeof st === 'object' ? st : { date: '', n: 0 };
      this.quota = ASK_TEST_ALL
        ? { date: todayKey(), n: 0, limit: 9999, left: 9999, can: true, word: '测试期 · 不限次' }
        : askQuota(this.askSt, todayKey());
      this.showWall = !this.quota.can;
    },
    send() {
      const text = (this.q || '').trim();
      if (!text) { uni.showToast({ title: ASK_QUOTA_COPY.empty, icon: 'none' }); return; }
      if (text.length > 50) { uni.showToast({ title: ASK_QUOTA_COPY.tooLong, icon: 'none' }); return; }

      // ⓪ 内容安全：违规输入先生不接，且不扣额度（先生没作答，不该算玩家一问）
      let risk = null;
      try { risk = textRisk(text); } catch (e) { risk = null; }
      if (risk && !risk.ok) {
        this.ans = {
          q: text,
          say: risk.say || '这话先生不接。',
          points: risk.points || [],
          quote: '',
          src: '',
          bai: '',
          guard: 'risk',
          disclaimer: '',
        };
        this.q = '';
        return;
      }

      // ① 先花额度：花不掉就提示今日已满（测试期不扣、不限次）
      if (!ASK_TEST_ALL) {
        const r = askConsume(this.askSt, todayKey());
        if (!r.ok) {
          this.quota = r.q;
          this.showWall = true;
          uni.showToast({ title: r.q.word || ASK_QUOTA_COPY.used, icon: 'none', duration: 2200 });
          return;
        }
        this.askSt = r.st;
        this.quota = r.q;
        try { uni.setStorageSync(ASK_KEY, r.st); } catch (e) { /* 存不上只影响计数，不拦作答 */ }
        this.showWall = !r.q.can;
      } else {
        this.showWall = false;
      }

      // ② 本地按盘作答（永远先有一份，AI 失败也有得看）
      this.answerLocal(text);
      this.q = '';

      // 先生没作答的（气话 / 命理不该答 / 命理之外）不算一问，把额度还给玩家；
      // 「没听明白」那一条先生摆了盘、指了路，算一问。
      if (this.ans && this.ans.guard && this.ans.guard !== 'unknown') this.refundQuota();

      // ③ AI 层：H5/App 端可接云端大模型，失败自动退回本地这份
      this.tryAi(text);
    },
    answerLocal(text) {
      // 渲染期安全壳：作答万一抛错（mp 模块绑定丢失之鉴），降级成一句提示，
      // 绝不让整页渲染数据被带走而变成「死页」。
      try {
        // 掺进日期：同一天同一句不变脸，隔天再问换一句说法（语料池够大，撞脸少）
        this.ans = askFree(this.chart, this.curMaster, text, todayKey());
      } catch (err) {
        console.error('[ask] 作答出错:', err);
        const msg = String(err && err.message ? err.message : err).slice(0, 40);
        this.ans = {
          noChart: false, master: this.curMaster, q: text, ai: false,
          say: '先生这次没能答上来（' + msg + '），换个先生或换个问法再试试。',
          points: [], quote: '', src: '', bai: '', tail: '', disclaimer: '',
        };
      }
    },
    /**
     * AI 作答（预留接入点）
     * 小程序端受资质限制（调第三方大模型须企业主体 + 算法备案），故默认关闭，走本地按盘作答；
     * H5 / App 端主人确认接云后把 aiOn 打开即可 —— 接上时只在这里换成云端请求，
     * 成功后 this.ans = { ...结果, ai: true }，失败自动保留 answerLocal 那份（页面零改动）。
     */
    tryAi(text) {
      if (!this.aiOn) return;
      // #ifdef H5 || APP-PLUS
      this.asking = true;
      // TODO(接云后启用)：请求托管后端的 AI 代理，把盘（四柱/用神/大运）与玩家原话一起送去，
      //                  返回后过一遍禁用词过滤再落 this.ans。
      this.asking = false;
      // #endif
    },
    /** 退回一次额度（先生没作答时用） */
    refundQuota() {
      if (ASK_TEST_ALL) return;
      const st = { date: todayKey(), n: Math.max(0, (Number(this.askSt && this.askSt.n) || 0) - 1) };
      this.askSt = st;
      try { uni.setStorageSync(ASK_KEY, st); } catch (e) { /* 存不上只影响计数 */ }
      this.quota = askQuota(st, todayKey());
    },
    rerender() {
      if (!this.ans || !this.ans.q) return;
      this.answerLocal(this.ans.q);
    },
    goChart() { uni.navigateTo({ url: '/pages/chart/chart' }); },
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

.mlist { display: flex; justify-content: space-between; }
.mcard { width: 31%; text-align: center; background: #f7efdd; border: 2rpx solid transparent; border-radius: 14rpx; padding: 16rpx 8rpx; }
.mcard.on { border-color: #b4552d; background: #fff; }
.mav { width: 96rpx; height: 96rpx; border-radius: 50%; background: #f2e4cf; }
.mname { display: block; font-size: 25rpx; font-weight: 600; color: #4a3c28; margin-top: 8rpx; }
.mtitle { display: block; font-size: 19rpx; color: #a5947a; margin-top: 2rpx; }

/* 输入区 */
.iptbox { background: #fff; border: 1rpx solid #e2d3b4; border-radius: 12rpx; padding: 16rpx 18rpx 30rpx; position: relative; }
.ipt { width: 100%; font-size: 25rpx; color: #4a3c28; line-height: 1.7; min-height: 110rpx; }
.ph { color: #bdae94; font-size: 23rpx; }
.count { position: absolute; right: 16rpx; bottom: 8rpx; font-size: 19rpx; color: #c3b49a; }

.quickrow { display: flex; flex-wrap: wrap; margin-top: 16rpx; }
.qtag { font-size: 21rpx; color: #8a4a26; background: #f7efdd; border-radius: 20rpx; padding: 10rpx 20rpx; margin: 0 12rpx 12rpx 0; }

.sendline { display: flex; align-items: center; justify-content: space-between; margin-top: 8rpx; }
.quota { font-size: 21rpx; color: #8a7a5e; }
.quota.out { color: #b4552d; }
.sendbtn { font-size: 26rpx; font-weight: 600; color: #fff; background: #8a4a26; border-radius: 24rpx; padding: 14rpx 40rpx; }
.sendbtn.off { background: #cfc0a4; }
.note { display: block; font-size: 20rpx; color: #a5947a; margin-top: 14rpx; line-height: 1.6; }

/* 作答 */
.answer { border-color: #d9c39a; }
.ahead { display: flex; align-items: center; margin-bottom: 14rpx; }
.aav { width: 80rpx; height: 80rpx; border-radius: 50%; background: #f2e4cf; flex-shrink: 0; }
.awho { flex: 1; margin-left: 16rpx; }
.aname { display: block; font-size: 27rpx; font-weight: 600; color: #4a3c28; }
.aq { display: block; font-size: 22rpx; color: #8a7a5e; margin-top: 4rpx; line-height: 1.6; }
.aitag { font-size: 18rpx; color: #8a7a5e; background: #f0e6d2; border-radius: 8rpx; padding: 4rpx 12rpx; flex-shrink: 0; }
.asay { display: block; font-size: 25rpx; color: #4a3c28; line-height: 1.9; }
.points { margin-top: 14rpx; background: #f7efdd; border-radius: 12rpx; padding: 16rpx 18rpx; }
.pt { display: block; font-size: 22rpx; color: #6b5f4a; line-height: 1.8; }
.quote { margin-top: 16rpx; border-left: 4rpx solid #c9b48a; padding-left: 16rpx; }
.qtext { display: block; font-size: 24rpx; color: #8a4a26; line-height: 1.8; }
.qsrc { display: block; font-size: 20rpx; color: #a5947a; margin-top: 6rpx; }
.qbai { display: block; font-size: 21rpx; color: #6b5f4a; margin-top: 6rpx; line-height: 1.7; }
.tail { display: block; font-size: 22rpx; color: #8a7a5e; margin-top: 16rpx; font-style: italic; line-height: 1.8; }
.nochart { font-size: 24rpx; color: #8a7a5e; }
.lk { color: #b4552d; border-bottom: 1rpx dashed #b4552d; margin-left: 10rpx; }

/* 额度用完提示卡 */
.wall { border-color: #d9b98a; background: #fff8ec; text-align: center; }
.lockt { font-size: 28rpx; font-weight: 600; color: #8a4a26; margin-bottom: 10rpx; }
.lockd { display: block; font-size: 22rpx; color: #7c7059; line-height: 1.8; margin-bottom: 18rpx; }
.btn { display: inline-block; font-size: 25rpx; border-radius: 24rpx; padding: 14rpx 44rpx; }
.btn.unlock { background: #8a4a26; color: #fff; }
.mini { display: block; text-align: center; font-size: 20rpx; color: #b0a184; margin-top: 16rpx; line-height: 1.6; }
</style>
