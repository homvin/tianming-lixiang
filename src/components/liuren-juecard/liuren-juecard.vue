<template>
  <view class="jk">
    <view class="jk-bar" />
    <view class="jk-head">
      <text class="jk-title">六 宫 口 诀{{ mode === 'read' ? '' : ' · 考 一 考' }}</text>
      <text class="jk-swap" @tap="swapMode">{{ mode === 'read' ? '考一考' : '背一背' }}</text>
    </view>

    <!-- 背一背：顺序看口诀 + 释义 -->
    <block v-if="mode === 'read'">
      <view class="jk-body">
        <text class="jk-gong">{{ curJue.name }}</text>
        <text class="jk-jue">{{ curJue.jue }}</text>
        <text class="jk-tip">{{ curJue.tip }}</text>
      </view>
      <view class="jk-foot">
        <text class="jk-page">{{ gi + 1 }} / 6 宫</text>
        <text class="jk-next" @tap="nextGong">换一宫 →</text>
      </view>
    </block>

    <!-- 考一考：给宫名，四选一口诀 -->
    <block v-else>
      <view class="jk-q">「{{ qName }}」对应的口诀是哪一句？</view>
      <view
        v-for="(o, i) in opts"
        :key="i"
        class="jk-opt"
        :class="{ ok: answered && i === ansIdx, bad: answered && i === picked && i !== ansIdx }"
        @tap="pick(i)"
      >
        <text class="jk-opt-t">{{ o.jue }}</text>
      </view>
      <view v-if="answered" class="jk-res">
        <text class="jk-r" :class="{ ok: picked === ansIdx }">{{ picked === ansIdx ? '○ 对上了' : '○ 再记记' }}</text>
        <text class="jk-tip">{{ pickJue.tip }}</text>
        <text class="jk-next" @tap="nextQuiz">下一题 →</text>
      </view>
    </block>

    <view class="jk-bar" />
  </view>
</template>

<script>
import { LIU_JUE } from '../../data/liuren-jue.js';

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default {
  data() {
    return {
      gi: 0,
      mode: 'read', // read | quiz
      // 考题态
      picked: -1,
      ansIdx: -1,
      answered: false,
      opts: [],
      qName: '',
    };
  },
  computed: {
    curJue() {
      return LIU_JUE[this.gi] || LIU_JUE[0];
    },
    pickJue() {
      return this.opts[this.picked] || null;
    },
  },
  methods: {
    nextGong() {
      this.gi = (this.gi + 1) % LIU_JUE.length;
    },
    swapMode() {
      this.mode = this.mode === 'read' ? 'quiz' : 'read';
      if (this.mode === 'quiz') this.nextQuiz();
    },
    buildQuiz() {
      const ans = Math.floor(Math.random() * LIU_JUE.length);
      const distractors = shuffle(
        LIU_JUE.filter((_, i) => i !== ans)
      ).slice(0, 3);
      const opts = shuffle([LIU_JUE[ans], ...distractors]);
      this.ansIdx = opts.findIndex((o) => o.name === LIU_JUE[ans].name);
      this.opts = opts;
      this.qName = LIU_JUE[ans].name;
      this.picked = -1;
      this.answered = false;
    },
    nextQuiz() {
      this.buildQuiz();
    },
    pick(i) {
      if (this.answered) return;
      this.picked = i;
      this.answered = true;
    },
  },
};
</script>

<style scoped>
.jk { background: #fffdf6; border-radius: 16rpx; overflow: hidden; margin: 4rpx 0 16rpx;
  border: 0.5px solid rgba(120, 100, 60, 0.18); }
.jk-bar { height: 8rpx; background: #8a4a26; }
.jk-head { display: flex; align-items: center; justify-content: space-between; padding: 18rpx 20rpx 10rpx; }
.jk-title { font-size: 30rpx; font-weight: 700; color: #5a3a1c; letter-spacing: 4rpx; }
.jk-swap { font-size: 22rpx; color: #b4552d; border-bottom: 1rpx dashed #c8863a; padding-bottom: 2rpx; }
.jk-body { padding: 14rpx 20rpx 8rpx; display: flex; flex-direction: column; align-items: center; }
.jk-gong { font-size: 30rpx; font-weight: 700; color: #a4561c; margin-bottom: 10rpx; letter-spacing: 4rpx; }
.jk-jue { font-size: 32rpx; font-weight: 700; color: #2d2414; line-height: 1.7; text-align: center; }
.jk-tip { font-size: 21rpx; color: #8a7a5e; line-height: 1.8; margin-top: 12rpx; text-align: center; }
.jk-foot { display: flex; align-items: center; justify-content: space-between; padding: 10rpx 20rpx 18rpx; }
.jk-page { font-size: 20rpx; color: #a5947a; }
.jk-next { font-size: 22rpx; color: #b4552d; }
.jk-q { padding: 14rpx 20rpx 6rpx; font-size: 23rpx; color: #5a3a1c; }
.jk-opt { margin: 10rpx 20rpx 0; padding: 16rpx 18rpx; border: 1rpx solid rgba(120, 100, 60, 0.24);
  border-radius: 10rpx; background: #fff; }
.jk-opt.ok { background: #eef6e6; border-color: #8bbf5a; }
.jk-opt.bad { background: #fbe9e3; border-color: #d08a6a; }
.jk-opt-t { font-size: 25rpx; color: #2d2414; line-height: 1.6; }
.jk-res { padding: 12rpx 20rpx 18rpx; display: flex; flex-direction: column; align-items: flex-start; }
.jk-r { font-size: 22rpx; color: #a4561c; font-weight: 700; margin-bottom: 6rpx; }
.jk-r.ok { color: #5a8a3a; }
</style>
