<template>
  <view class="lite">
    <!-- 小观问候 -->
    <view class="hero">
      <view class="hero-ava">🌀</view>
      <view class="hero-txt">
        <text class="hero-name">小观 · 观象台话痨</text>
        <text class="hero-sub">我是小观，最爱啰嗦的那个。你的盘我翻过了，咱边聊边看～</text>
      </view>
    </view>

    <!-- 小观对话台（AI 陪伴主轴） -->
    <view class="card chat">
      <view class="card-hd">
        <text class="card-t">小观陪你唠</text>
        <text class="card-note">按你的盘说，仅供参考</text>
      </view>

      <scroll-view class="msgbox" scroll-y :scroll-top="scrollTop">
        <view v-if="msgs.length === 0" class="msg-hint">
          随便问点啥都行——「我适合干啥工作」「我这阶段该主动还是先稳住」「我和喜欢的人合得来吗」…
        </view>
        <view v-for="(m, i) in msgs" :key="i" class="msg-row" :class="m.role">
          <view v-if="m.role === 'xiao'" class="msg-ava">🌀</view>
          <view class="bubble" :class="[m.role, { typing: m.typing }]">
            <text class="b-text">{{ m.text }}<text v-if="m.typing" class="cursor">▍</text></text>
          </view>
        </view>
      </scroll-view>

      <!-- 快捷问法 -->
      <view class="quick">
        <view v-for="(t, i) in quick" :key="i" class="quick-chip" @tap="useQuick(t)">{{ t }}</view>
      </view>

      <!-- 输入 -->
      <view class="inputbar">
        <input class="ipt" v-model="q" maxlength="200" placeholder="用大白话问小观…" :disabled="generating" @confirm="send()" />
        <view v-if="generating" class="send stop" @tap="stop()">停</view>
        <view v-else class="send" :class="{ off: !canSend }" @tap="send()">问</view>
      </view>
    </view>

    <!-- 我的命盘底色（个性化锚点，可分享） -->
    <view v-if="hasChart && base" class="card base">
      <view class="card-hd">
        <text class="card-t">你的命盘底色</text>
        <text class="card-note">绑定你的盘 · 可存图分享</text>
      </view>
      <view class="base-top">
        <view class="base-dm">
          <text class="dm-g">{{ base.dayMaster }}</text>
          <text class="dm-wx">{{ base.dayWx }} · {{ base.level }}</text>
        </view>
        <view class="base-yong">
          <text class="yong-t">用神 · {{ base.yongWx || '—' }}</text>
          <view class="yong-tags">
            <text v-if="base.xi.length" class="yt xi">喜 {{ base.xi.join('') }}</text>
            <text v-if="base.ji.length" class="yt ji">忌 {{ base.ji.join('') }}</text>
          </view>
        </view>
      </view>
      <view class="base-line">
        <text class="bl-lab">当前大运</text>
        <text class="bl-val">{{ base.dayun ? base.dayun.gz : '—' }}</text>
        <text v-if="base.dayun && base.dayun.tone" class="bl-tag" :class="toneClass(base.dayun.tone)">{{ base.dayun.tone }}</text>
      </view>
      <text v-if="base.dayun && base.dayun.text" class="base-brief">{{ base.dayun.text }}</text>
      <view class="base-line">
        <text class="bl-lab">今年流年</text>
        <text class="bl-val">{{ base.liunian ? (base.liunian.year + ' ' + base.liunian.gz) : '—' }}</text>
        <text v-if="base.liunian && base.liunian.tone" class="bl-tag" :class="toneClass(base.liunian.tone)">{{ base.liunian.tone }}</text>
      </view>
      <text v-if="base.liunian && base.liunian.text" class="base-brief">{{ base.liunian.text }}</text>
    </view>

    <!-- 命理知识卡（知识骨架静态承载） -->
    <view class="card know">
      <view class="card-hd">
        <text class="card-t">命理小课堂</text>
        <text class="card-note">真知识，不是签</text>
      </view>
      <view class="tabs">
        <view v-for="(t, i) in tags" :key="i" class="tab" :class="{ on: curTag === t }" @tap="curTag = t">{{ t }}</view>
      </view>
      <view class="know-list">
        <view v-for="(k, i) in filtered" :key="i" class="know-card">
          <text class="kc-title">{{ k.title }}</text>
          <text class="kc-plain">{{ k.plain }}</text>
          <view class="kc-row"><text class="kc-lab">打个比方</text><text class="kc-val">{{ k.analogy }}</text></view>
          <view class="kc-row"><text class="kc-lab">和你</text><text class="kc-val">{{ k.relate }}</text></view>
        </view>
      </view>
    </view>

    <!-- 引导块 -->
    <view class="card guide">
      <block v-if="hasChart">
        <text class="guide-t">你已排过命籍，想看更细的本命格局与本命神，去命籍页慢慢翻～</text>
        <view class="guide-go" @tap="goChart">去命籍 ›</view>
      </block>
      <block v-else>
        <text class="guide-t">还没排过盘？去命籍排一下，小观才能照着你的盘陪你聊。</text>
        <view class="guide-go" @tap="goChart">去排盘 ›</view>
      </block>
    </view>

    <text class="disc">命理是古人观察节律的一套框架，这里只讲结构与倾向，不替你做决定、不承诺结果。</text>
  </view>
</template>

<script>
import { liteChartBase } from '../../../logic/lite.js';
import { LITE_KNOWLEDGE, LITE_TAGS } from '../../../data/lite-knowledge.js';
import { getChart } from '../../../store/session.js';
import { ensureCloud, pickModel, streamChat } from '../../../logic/cloud-llm.js';

// 小观人设 + 命理陪伴纪律。文案口径与禁用字面清单见 tools/_ban.mjs，本文件内不重复罗列。
const XIAO_SYSTEM = `你是「小观」，一个爱唠嗑的命理陪伴搭子。你懂中国传统命理（八字、五行、十神、大运流年、神煞），但从不端着——说话像朋友闲聊，大白话，偶尔自嘲，有温度，不吓人，不堆古文，不甩术语。

你会结合用户自己的命盘信息（下方给出）来聊，把命理知识变成年轻人够得着的日常参考：比如最近该主动一点还是先稳住、在哪类事上容易绕弯、和什么人相处更顺。

纪律：
- 只讲结构和倾向，帮人看清自己的节律与课题，绝不替人做决定，也绝不把话说死。
- 不用太满的词，比如把可能讲成定数、把趋势讲成铁板钉钉。
- 用户问具体走向或「会不会成」时，温和地把话题引回「这段时间的节奏与可留意的课题」，不硬算、不吓人。
- 命理是古人观察节律的一套框架，说不清的地方就直说，不编。
- 回复口语、自然，可以有小幽默，但别轻浮；长度看问题，别长篇大论。
- 若用户还没排盘（会注明），就用通用命理知识陪聊，并自然地邀请对方去排一盘，好照着他自己的盘细聊。`;

export default {
  name: 'lite',
  data() {
    return {
      chart: null,
      hasChart: false,
      base: null,
      knowledge: LITE_KNOWLEDGE,
      tags: LITE_TAGS,
      curTag: LITE_TAGS[0],
      msgs: [],
      q: '',
      scrollTop: 0,
      today: '',
      xiaoName: '小观',
      quick: [
        '我是个什么性格的人',
        '我适合干什么工作',
        '我和喜欢的人合得来吗',
        '用神到底是啥',
        '我容易在哪儿栽跟头',
      ],
      systemPrompt: '',
      model: null,
      modelTried: false,
      generating: false,
      controller: null,
      convId: '',
    };
  },
  computed: {
    filtered() {
      return (this.knowledge || []).filter((k) => k.tag === this.curTag);
    },
    canSend() {
      const t = (this.q || '').trim();
      return !!t && t.length <= 200 && !this.generating;
    },
  },
  mounted() {
    this.convId = 'lite-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
    this.refresh();
  },
  onShow() { this.refresh(); },
  methods: {
    refresh() {
      try { this.chart = getChart(); } catch (e) { this.chart = null; }
      this.hasChart = !!this.chart;
      try { this.base = liteChartBase(this.chart); } catch (e) { this.base = null; }
      this.today = this.tk();
      this.systemPrompt = this.buildSystem();
    },
    buildSystem() {
      let ctx = '（用户尚未排盘，用通用命理知识陪聊，并自然邀请去排盘）';
      const b = this.base || {};
      const lines = [];
      if (b.dayMaster) lines.push('日主：' + b.dayMaster + (b.dayWx ? '（' + b.dayWx + '）' : ''));
      if (b.level) lines.push('身形：' + b.level);
      if (b.yongWx) lines.push('用神：' + b.yongWx);
      if (b.xi && b.xi.length) lines.push('喜：' + b.xi.join('、'));
      if (b.ji && b.ji.length) lines.push('忌：' + b.ji.join('、'));
      if (b.dayun && b.dayun.gz) lines.push('当前大运：' + b.dayun.gz + (b.dayun.text ? '（' + b.dayun.text + '）' : ''));
      if (b.liunian && b.liunian.year) lines.push(b.liunian.year + ' 年流年：' + b.liunian.gz + (b.liunian.text ? '（' + b.liunian.text + '）' : ''));
      if (lines.length) ctx = '用户命盘要点：\n' + lines.join('\n');
      return XIAO_SYSTEM + '\n\n' + ctx;
    },
    tk() {
      const d = new Date();
      return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    },
    toneClass(tone) {
      const t = String(tone || '');
      if (t.indexOf('顺') >= 0 || t.toLowerCase().indexOf('jin') >= 0) return 'jin';
      if (t.indexOf('压') >= 0 || t.toLowerCase().indexOf('ya') >= 0) return 'ya';
      return 'ping';
    },
    useQuick(t) { this.q = t; this.send(); },
    async ensureModel() {
      if (this.model) return this.model;
      if (this.modelTried) return null;
      const c = await ensureCloud();
      if (!c) { this.modelTried = true; return null; }
      this.model = await pickModel();
      this.modelTried = true;
      return this.model;
    },
    async send() {
      const t = (this.q || '').trim();
      if (!t || this.generating) return;
      this.msgs.push({ role: 'user', text: t });
      this.q = '';
      this.scrollBottom();

      const model = await this.ensureModel();
      if (!model) {
        this.msgs.push({ role: 'xiao', text: '小观这会儿连不上，稍后再来找我唠～（多半是网络或额度问题）' });
        this.scrollBottom();
        return;
      }

      // 上下文：system + 最近若干轮历史 + 当前提问
      const history = this.msgs
        .slice(0, -1)
        .map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text || '' }))
        .slice(-12);
      const messages = [
        { role: 'system', content: this.systemPrompt },
        ...history,
        { role: 'user', content: t },
      ];

      const idx = this.msgs.push({ role: 'xiao', text: '', typing: true }) - 1;
      this.generating = true;
      this.controller = new AbortController();
      let acc = '';
      try {
        for await (const piece of streamChat({ model, messages, conversationId: this.convId, signal: this.controller.signal })) {
          acc += piece;
          this.msgs[idx].text = acc;
          this.scrollBottom();
        }
        this.msgs[idx].text = acc || '（小观没说出话来，换个问法试试）';
        this.msgs[idx].typing = false;
      } catch (e) {
        console.error('[lite] 对话失败:', e);
        this.msgs[idx].text = acc
          ? acc + '\n（小观说到一半断线了，剩下的话先收着，待会接着唠～）'
          : '小观这会儿走神了，稍后再来找我唠～';
        this.msgs[idx].typing = false;
      } finally {
        this.generating = false;
        this.controller = null;
      }
    },
    stop() {
      if (this.controller) this.controller.abort();
    },
    scrollBottom() {
      this.$nextTick(() => { this.scrollTop = this.scrollTop + 9999; });
    },
    goChart() { uni.navigateTo({ url: '/pages/chart/chart' }); },
  },
};
</script>

<style scoped>
.lite { padding: 28rpx 26rpx 60rpx; background: #f3ead6; min-height: 100vh; }
.hero { display: flex; align-items: center; gap: 18rpx; margin-bottom: 24rpx; animation: fadeIn .4s ease; }
.hero-ava { width: 84rpx; height: 84rpx; border-radius: 50%; background: #fffdf7; display: flex; align-items: center; justify-content: center; font-size: 44rpx; box-shadow: 0 6rpx 16rpx rgba(140,120,80,.18); }
.hero-name { font-size: 30rpx; font-weight: 700; color: #4a3c28; }
.hero-sub { display: block; font-size: 21rpx; color: #8a7a5e; margin-top: 6rpx; line-height: 1.5; }
.card { background: #fffdf7; border-radius: 26rpx; padding: 24rpx; margin-bottom: 22rpx; border-top: 6rpx solid #c9b896; box-shadow: 0 8rpx 22rpx rgba(140,120,80,.12); animation: fadeIn .5s ease both; }
.card-hd { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14rpx; }
.card-t { font-size: 28rpx; font-weight: 700; color: #4a3c28; }
.card-note { font-size: 18rpx; color: #a5947a; }

/* 对话台 */
.msgbox { max-height: 520rpx; min-height: 160rpx; margin-bottom: 12rpx; }
.msg-hint { font-size: 22rpx; color: #a5947a; line-height: 1.7; padding: 16rpx 4rpx; }
.msg-row { display: flex; gap: 12rpx; margin-bottom: 16rpx; }
.msg-row.user { flex-direction: row-reverse; }
.msg-ava { width: 52rpx; height: 52rpx; border-radius: 50%; background: #f0e6d2; display: flex; align-items: center; justify-content: center; font-size: 28rpx; flex-shrink: 0; }
.bubble { max-width: 80%; padding: 16rpx 20rpx; border-radius: 20rpx; font-size: 24rpx; line-height: 1.7; }
.bubble.xiao { background: #f5ecd9; color: #4a3c28; border-top-left-radius: 4rpx; }
.bubble.user { background: #4a7d6a; color: #fff; border-top-right-radius: 4rpx; }
.b-text { display: block; }
.b-points { margin-top: 8rpx; }
.b-point { font-size: 22rpx; color: #6b5f4a; line-height: 1.6; }
.b-quote { display: block; margin-top: 8rpx; font-size: 21rpx; color: #8a7a5e; font-style: italic; }
.b-src { color: #a5947a; }
.b-disc { display: block; margin-top: 8rpx; font-size: 18rpx; color: #b0a288; }
.quick { display: flex; flex-wrap: wrap; gap: 12rpx; margin-bottom: 12rpx; }
.quick-chip { font-size: 20rpx; color: #6b5f4a; background: #f0e6d2; padding: 8rpx 16rpx; border-radius: 20rpx; }
.inputbar { display: flex; align-items: center; gap: 12rpx; }
.ipt { flex: 1; background: #f3ead6; border-radius: 18rpx; padding: 16rpx 18rpx; font-size: 24rpx; color: #4a3c28; }
.send { width: 84rpx; height: 64rpx; border-radius: 18rpx; background: linear-gradient(135deg,#e9d9b8,#d8c39a); color: #4a3c28; font-size: 26rpx; font-weight: 700; display: flex; align-items: center; justify-content: center; }
.send.stop { background: linear-gradient(135deg,#e9c9c0,#d8a39a); color: #7a2e1e; }
.cursor { opacity: .6; animation: blink 1s steps(1) infinite; }
@keyframes blink { 50% { opacity: 0; } }

/* 命盘底色 */
.base-top { display: flex; justify-content: space-between; align-items: center; padding: 8rpx 0 16rpx; }
.base-dm { display: flex; flex-direction: column; }
.dm-g { font-size: 52rpx; font-weight: 800; color: #4a3c28; }
.dm-wx { font-size: 22rpx; color: #8a7a5e; margin-top: 2rpx; }
.base-yong { text-align: right; }
.yong-t { font-size: 24rpx; color: #4a3c28; font-weight: 700; }
.yong-tags { margin-top: 6rpx; }
.yt { font-size: 19rpx; padding: 3rpx 12rpx; border-radius: 16rpx; margin-left: 8rpx; }
.yt.xi { background: #e3efe6; color: #3a7d44; }
.yt.ji { background: #f3e2e0; color: #b4552d; }
.base-line { display: flex; align-items: center; gap: 14rpx; margin-top: 12rpx; }
.bl-lab { font-size: 21rpx; color: #8a7a5e; width: 120rpx; }
.bl-val { font-size: 26rpx; color: #4a3c28; font-weight: 700; }
.bl-tag { font-size: 18rpx; padding: 2rpx 12rpx; border-radius: 14rpx; color: #fff; }
.bl-tag.jin { background: #3a7d44; }
.bl-tag.ya { background: #b4552d; }
.bl-tag.ping { background: #7a8aa0; }
.base-brief { display: block; font-size: 21rpx; color: #6b5f4a; line-height: 1.65; margin-top: 6rpx; padding-left: 134rpx; }

/* 知识卡 */
.tabs { display: flex; gap: 10rpx; margin-bottom: 14rpx; }
.tab { font-size: 21rpx; color: #8a7a5e; padding: 8rpx 18rpx; border-radius: 18rpx; background: #f0e6d2; }
.tab.on { background: #4a7d6a; color: #fff; font-weight: 700; }
.know-list { display: flex; flex-direction: column; gap: 14rpx; }
.know-card { background: #faf4e8; border-radius: 18rpx; padding: 18rpx; }
.kc-title { display: block; font-size: 25rpx; font-weight: 700; color: #4a3c28; margin-bottom: 8rpx; }
.kc-plain { display: block; font-size: 22rpx; color: #4a3c28; line-height: 1.7; }
.kc-row { display: flex; gap: 10rpx; margin-top: 10rpx; }
.kc-lab { font-size: 20rpx; color: #b4552d; font-weight: 700; flex-shrink: 0; width: 84rpx; }
.kc-val { font-size: 21rpx; color: #6b5f4a; line-height: 1.65; }

.guide { background: #fbf4e6; }
.guide-t { display: block; font-size: 23rpx; color: #6b5f4a; line-height: 1.7; }
.guide-go { margin-top: 14rpx; color: #b4552d; font-size: 24rpx; font-weight: 700; }
.disc { display: block; font-size: 18rpx; color: #a5947a; text-align: center; margin-top: 10rpx; line-height: 1.6; }
@keyframes fadeIn { from { opacity: 0; transform: translateY(16rpx); } to { opacity: 1; transform: none; } }
</style>
