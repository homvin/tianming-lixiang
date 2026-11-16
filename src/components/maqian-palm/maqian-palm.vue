<template>
  <!-- 马前课 · 掌诀图（2026-11-16 独立开课，另起一份，不动江氏的 liuren-palm.vue）
       六宫安在三根指节上、顺时针走成方环，布局与江氏共用点位与次序 —— 仅此而已。
       马前课三转是 4 点路线（起点 + 月宫 + 日宫 + 时宫），本组件 nodes/lit/caption
       按 route.length 自适应，不写死点数。末宫就是答案：题注如实说「答案落在末宫」。 -->
  <view class="palmwrap">
    <view class="board">
      <view v-for="(s, i) in segs" :key="'s' + i"
        class="seg" :class="{ lit: lit[i] }"
        :style="{ left: s.l + 'rpx', top: s.t + 'rpx', width: s.w + 'rpx', height: s.h + 'rpx' }"></view>
      <view v-for="n in nodes" :key="n.idx"
        class="node" :class="{ on: n.mark, last: n.last }"
        :style="{ left: n.x + 'rpx', top: n.y + 'rpx' }">
        <text class="nn">{{ n.n }}</text>
        <text v-if="n.mark" class="nm">{{ n.mark }}</text>
      </view>
    </view>
    <view class="cap">
      <text class="cap-t">{{ caption }}</text>
      <text class="cap-s">{{ sub }}</text>
    </view>
  </view>
</template>

<script>
// 宫名与点位取马前课自己的配表；不引江氏配表，这是防串门红线。
import { MQ_GODS as LIU_GODS } from '../../data/maqian-gods.js';

const POS = [
  { x: 60, y: 250 },  // 0 大安 · 食指下节
  { x: 60, y: 30 },   // 1 留连 · 食指上节
  { x: 268, y: 30 },  // 2 速喜 · 中指上节
  { x: 476, y: 30 },  // 3 赤口 · 无名指上节
  { x: 476, y: 250 }, // 4 小吉 · 无名指下节
  { x: 268, y: 250 }, // 5 空亡 · 中指下节
];

const SEGS = [
  { l: 110, t: 82, w: 4, h: 220 },
  { l: 112, t: 80, w: 208, h: 4 },
  { l: 320, t: 80, w: 208, h: 4 },
  { l: 526, t: 82, w: 4, h: 220 },
  { l: 320, t: 300, w: 208, h: 4 },
  { l: 112, t: 300, w: 208, h: 4 },
];

const MARK = ['', '①', '②', '③', '④', '⑤', '⑥'];

export default {
  name: 'maqian-palm',
  props: {
    route: { type: Array, default: () => [] },
    name: { type: String, default: '' },
  },
  computed: {
    segs() { return SEGS; },
    lit() {
      const out = {};
      const r = this.route || [];
      for (let i = 0; i < r.length - 1; i++) {
        let cur = ((r[i] % 6) + 6) % 6;
        const to = ((r[i + 1] % 6) + 6) % 6;
        let guard = 0;
        while (cur !== to && guard < 6) {
          out[cur] = true;
          cur = (cur + 1) % 6;
          guard++;
        }
      }
      return out;
    },
    nodes() {
      const r = this.route || [];
      const hit = {};
      r.forEach((gi, i) => {
        if (i === 0) return;
        const k = ((gi % 6) + 6) % 6;
        (hit[k] = hit[k] || []).push(i);
      });
      const lastIdx = r.length ? ((r[r.length - 1] % 6) + 6) % 6 : -1;
      return LIU_GODS.map((g, i) => ({
        idx: i,
        n: g.n,
        x: POS[i].x,
        y: POS[i].y,
        mark: (hit[i] || []).map((s) => MARK[s] || '').join(''),
        last: i === lastIdx,
      }));
    },
    caption() {
      const r = this.route || [];
      if (!r.length) return '';
      const names = r.map((gi) => (LIU_GODS[((gi % 6) + 6) % 6] || {}).n || '');
      return '大安起 · ' + names.slice(1).join(' → ') + ' · 末宫「' + (this.name || names[names.length - 1]) + '」即这一课';
    },
    sub() {
      return '六宫安在三指六节上，顺时钟数三遍；亮起的边是走过的路，深色那一格就是答案。';
    },
  },
};
</script>

<style scoped>
.palmwrap { padding: 6rpx 0 2rpx; }
.board { position: relative; width: 640rpx; height: 384rpx; margin: 0 auto;
  background: radial-gradient(circle at 50% 50%, #fdf7e8 0%, #f7efdd 78%);
  border: 1rpx solid #ead9b8; border-radius: 16rpx; }
.seg { position: absolute; background: #eadfc8; border-radius: 4rpx; }
.seg.lit { background: #c8863a; box-shadow: 0 0 8rpx rgba(200, 134, 58, 0.45); }
.node { position: absolute; width: 104rpx; height: 104rpx; box-sizing: border-box;
  border: 1rpx solid #c9b48a; border-radius: 50%; background: #fffdf6;
  display: flex; align-items: center; justify-content: center; }
.node.on { background: #f6e6c8; border-color: #c8863a; }
.node.last { background: #a4561c; border-color: #a4561c; animation: pulse 1.6s ease-in-out infinite; }
.nn { font-size: 24rpx; font-weight: 600; color: #8a4a26; letter-spacing: 1rpx; }
.node.on .nn { color: #a4561c; }
.node.last .nn { color: #fff8ea; }
.nm { position: absolute; top: -12rpx; right: -6rpx; min-width: 32rpx; height: 32rpx;
  padding: 0 4rpx; box-sizing: border-box; border-radius: 16rpx;
  background: #c8863a; color: #fff8ea; font-size: 18rpx; line-height: 32rpx; text-align: center; }
.node.last .nm { background: #7a3a16; }
@keyframes pulse {
  0%, 100% { box-shadow: 0 0 0 0 rgba(164, 86, 28, 0.35); }
  50% { box-shadow: 0 0 0 12rpx rgba(164, 86, 28, 0); }
}
.cap { margin-top: 12rpx; text-align: center; }
.cap-t { display: block; font-size: 22rpx; font-weight: 600; color: #8a4a26; line-height: 1.7; }
.cap-s { display: block; font-size: 19rpx; color: #a5947a; line-height: 1.7; margin-top: 4rpx; }
</style>
