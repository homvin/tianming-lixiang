<template>
  <!-- 小六壬 · 掌诀图（2026-10-29 主人点名重加：起课路线可视化）
       【为什么是这个布局】民间掌诀是把六宫安在三根指节上——
         食指下节大安、食指上节留连、中指上节速喜、
         无名指上节赤口、无名指下节小吉、中指下节空亡。
       顺数方向 = 大安 → 留连 → 速喜 → 赤口 → 小吉 → 空亡 → 回大安，
       在掌上走成一个顺时针的方环。此图照这个方位摆，不另编。
       【画法】六节为方环，四边皆横竖，连线不需要旋转计算，稳。
       走过的边点亮，落宫节点标步序，末宫加重。 -->
  <view class="palmwrap">
    <view class="board">
      <!-- 底环：六节之间的顺数通道 -->
      <view v-for="(s, i) in segs" :key="'s' + i"
        class="seg" :class="{ lit: lit[i] }"
        :style="{ left: s.l + 'rpx', top: s.t + 'rpx', width: s.w + 'rpx', height: s.h + 'rpx' }"></view>

      <!-- 六节 -->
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
// 掌诀点位与六宫次序是两套唯一共享的东西；宫名取江氏表，不引旧配表。
// 2026-11-15 江氏改造：路线由四点变三点（起点 + 日宫 + 自身宫），
// 本组件 nodes/lit/caption 一律按 route.length 自适应，不写死点数。
import { JS_GODS as LIU_GODS } from '../../data/liuren-jiang.js';

// 六节在掌上的位置（rpx，board 640 × 384，节点 104 见方）
// 顺序按 LIU_GODS：0 大安 1 留连 2 速喜 3 赤口 4 小吉 5 空亡
const POS = [
  { x: 60, y: 250 },  // 0 大安 · 食指下节
  { x: 60, y: 30 },   // 1 留连 · 食指上节
  { x: 268, y: 30 },  // 2 速喜 · 中指上节
  { x: 476, y: 30 },  // 3 赤口 · 无名指上节
  { x: 476, y: 250 }, // 4 小吉 · 无名指下节
  { x: 268, y: 250 }, // 5 空亡 · 中指下节
];

// 六条通道：seg[i] = 由第 i 宫顺数到第 (i+1)%6 宫
// 四边皆横竖，给定左上角与长短即可，无需旋转
const SEGS = [
  { l: 110, t: 82, w: 4, h: 220 },    // 0 大安 → 留连（上行）
  { l: 112, t: 80, w: 208, h: 4 },    // 1 留连 → 速喜（右行）
  { l: 320, t: 80, w: 208, h: 4 },    // 2 速喜 → 赤口（右行）
  { l: 526, t: 82, w: 4, h: 220 },    // 3 赤口 → 小吉（下行）
  { l: 320, t: 300, w: 208, h: 4 },   // 4 小吉 → 空亡（左行）
  { l: 112, t: 300, w: 208, h: 4 },   // 5 空亡 → 大安（左行）
];

const MARK = ['', '①', '②', '③', '④', '⑤', '⑥'];

export default {
  name: 'liuren-palm',
  props: {
    /** 起课路线：[起点宫, 日宫, 自身宫]（江氏两转为三点；长度自适应，不写死） */
    route: { type: Array, default: () => [] },
    /** 自身原点所在宫名（用于题注；江氏里它不是答案，只是坐标原点） */
    name: { type: String, default: '' },
  },
  computed: {
    segs() { return SEGS; },
    /** 走过哪几条通道：逐段顺时针推进，直到抵达下一落点 */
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
    /** 每节：是否踩到、踩到第几步、是否末宫 */
    nodes() {
      const r = this.route || [];
      const hit = {};   // idx -> [步序...]
      r.forEach((gi, i) => {
        if (i === 0) return;              // 起点不算步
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
      return '大安起 · ' + names.slice(1).join(' → ') + ' · 自身原点在「' + (this.name || names[names.length - 1]) + '」';
    },
    sub() {
      return '六宫安在三指六节上，顺时钟数；亮起的边就是这一课走过的路。';
    },
  },
};
</script>

<style scoped>
.palmwrap { padding: 6rpx 0 2rpx; }
.board { position: relative; width: 640rpx; height: 384rpx; margin: 0 auto;
  background: radial-gradient(circle at 50% 50%, #fdf7e8 0%, #f7efdd 78%);
  border: 1rpx solid #ead9b8; border-radius: 16rpx; }
/* 通道：默认是极淡的顺数方向提示 */
.seg { position: absolute; background: #eadfc8; border-radius: 4rpx; }
.seg.lit { background: #c8863a; box-shadow: 0 0 8rpx rgba(200, 134, 58, 0.45); }
/* 六节 */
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
