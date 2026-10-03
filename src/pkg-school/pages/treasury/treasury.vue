<template>
  <view class="wrap">
    <view class="head">
      <view class="big">藏 书 阁</view>
      <view class="cnt">本阁共 <text class="b">{{ total }}</text> 件，已收 <text class="b">{{ gotAll }}</text> 件</view>
      <view class="bar"><view class="fill" :style="{ width: allPct + '%' }"></view></view>
    </view>

    <!-- 三阁切换 -->
    <view class="tabs">
      <view v-for="t in tabs" :key="t.key" class="tb" :class="{ on: t.key === cur }" @tap="tab(t.key)">
        {{ t.n }} {{ t.got }}/{{ t.all }}
      </view>
    </view>

    <!-- 进度提示 -->
    <view class="hint">
      <text v-if="curGot === curAll">此阁已收齐，随时可回来重读回味</text>
      <text v-else>走过哪一课收哪一件——上课、答问都会往阁里添</text>
    </view>

    <!-- 条目 -->
    <view v-for="it in list" :key="it.k" class="item" :class="{ got: it.got }" @tap="flip(it)">
      <view class="irow">
        <view class="iname" :style="{ color: curColor }">{{ it.n }}</view>
        <text class="istate">{{ it.got ? '已收' : '未得' }}</text>
      </view>
      <view v-if="it.got" class="idesc" :class="{ full: openKey === it.k }">{{ it.x }}</view>
      <view v-if="it.got && openKey === it.k" class="imore">
        <view class="isrc">{{ it.src }}</view>
      </view>
    </view>

    <!-- 知时帖：与纳音/神煞不同源头，单独给一个入口（日课页也有一处，这里是藏书阁的常驻门） -->
    <view class="jlink" @tap="goNotes">
      <text class="jl-l">知时帖 · 帖柜</text>
      <text class="jl-r">九十六帖 · 翻一翻 →</text>
    </view>

    <text class="mini">纳音谱取自《李虚中命书》，神煞十神取自《三命通会》《子平真诠》</text>
  </view>
</template>

<script>
import { TREASURY, TRE_ITEMS, TRE_TOTAL } from '../../../data/treasury.js';
import { prog } from '../../../store/progress.js';

export default {
  data() {
    return {
      tabs: [],
      cur: 'nayin',
      gotAll: 0,
      total: TRE_TOTAL,
      allPct: 0,
      curGot: 0,
      curAll: 0,
      curColor: '#8a6a3a',
      list: [],
      openKey: '',
    };
  },
  onShow() {
    this.render();
  },
  methods: {
    render() {
      const p = prog();
      const owned = p.tre || [];
      this.gotAll = owned.length;
      this.allPct = Math.min(100, Math.round((owned.length / Math.max(1, TRE_TOTAL)) * 100));
      this.tabs = TREASURY.map((t) => {
        const all = TRE_ITEMS[t.key] || [];
        return {
          key: t.key, n: t.n, c: t.c,
          all: all.length,
          got: all.filter((it) => owned.indexOf(it.k) >= 0).length,
        };
      });
      const tab = this.tabs.filter((t) => t.key === this.cur)[0] || this.tabs[0];
      this.curColor = tab.c;
      this.curGot = tab.got;
      this.curAll = tab.all;
      this.list = (TRE_ITEMS[tab.key] || []).map((it) => ({
        k: it.k, n: it.n, x: it.x, src: it.src,
        got: owned.indexOf(it.k) >= 0,
      }));
      this.openKey = '';
    },
    tab(k) {
      this.cur = k;
      this.render();
    },
    goNotes() {
      uni.navigateTo({ url: '/pkg-school/pages/notes/notes' });
    },
    flip(it) {
      if (!it.got) {
        uni.showToast({ title: '此件尚未入册', icon: 'none', duration: 1400 });
        return;
      }
      this.openKey = this.openKey === it.k ? '' : it.k;
    },
  },
};
</script>

<style scoped>
.wrap { padding: 20rpx 24rpx 60rpx; }
.head { text-align: center; margin-bottom: 14rpx; }
.big { font-size: 32rpx; font-weight: 600; color: #4a3c28; letter-spacing: 5rpx; }
.cnt { font-size: 21rpx; color: #8a7a5e; margin-top: 6rpx; }
.cnt .b { color: #b4552d; font-weight: 600; }
.bar { height: 8rpx; background: #eee3cb; border-radius: 5rpx; margin: 10rpx 40rpx 0; overflow: hidden; }
.fill { height: 8rpx; background: #b4552d; border-radius: 5rpx; }
.tabs { display: flex; margin-bottom: 12rpx; }
.tb { flex: 1; text-align: center; font-size: 21rpx; color: #7c7059; background: #f0e6d0; border: 1rpx solid #e2d3b4; padding: 12rpx 0; }
.tb:first-child { border-radius: 12rpx 0 0 12rpx; }
.tb:last-child { border-radius: 0 12rpx 12rpx 0; }
.tb.on { background: #8a4a26; color: #fff6e2; border-color: #8a4a26; }
.hint { text-align: center; font-size: 20rpx; color: #a5947a; margin-bottom: 12rpx; }
.item { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 10rpx; padding: 10rpx 16rpx; margin-bottom: 8rpx; }
.item:not(.got) { opacity: 0.55; }
.irow { display: flex; align-items: center; justify-content: space-between; }
.iname { font-size: 26rpx; font-weight: 600; letter-spacing: 2rpx; }
.istate { font-size: 18rpx; color: #a5947a; }
.idesc { font-size: 20rpx; color: #7c7059; line-height: 1.6; margin-top: 2rpx; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; }
.idesc.full { display: block; -webkit-line-clamp: unset; margin-top: 6rpx; }
.imore { margin-top: 6rpx; padding-top: 6rpx; border-top: 1rpx dashed #e2d3b4; }
.isrc { font-size: 18rpx; color: #a5947a; }
.jlink { display: flex; align-items: center; justify-content: space-between; background: #fffcf3;
  border: 1rpx solid #ead9b8; border-radius: 10rpx; padding: 16rpx 18rpx; margin-top: 14rpx; }
.jl-l { font-size: 24rpx; color: #4a3c28; }
.jl-r { font-size: 20rpx; color: #a4561c; }
.mini { display: block; text-align: center; font-size: 19rpx; color: #b0a184; margin-top: 14rpx; }
</style>
