<template>
  <view class="nwrap">
    <view class="head">
      <view class="big">知 时 帖</view>
      <view class="cnt">九十六帖，已读 <text class="b">{{ readN }}</text> / 96</view>
      <view class="bar"><view class="fill" :style="{ width: pct + '%' }"></view></view>
      <view class="hd-tip">读到哪一帖算哪一帖 —— 读满五种不重复的，得续脉符一张（现存 {{ mends }} 张）。</view>
    </view>

    <view class="tabs">
      <view v-for="t in tabs" :key="t.key" class="tb" :class="{ on: t.key === cur }" @tap="tab(t.key)">
        {{ t.n }} {{ t.read }}/{{ t.all }}
      </view>
    </view>

    <view v-if="curDesc" class="gdesc">{{ curDesc }}</view>

    <view v-for="it in list" :key="it.id" class="note" :class="{ got: it.got, open: openId === it.id }" @tap="flip(it)">
      <view class="nrow">
        <text class="ntag">{{ it.tag }}</text>
        <view class="nmid">
          <text class="nname">{{ it.t }}</text>
          <text class="nsub">{{ it.sub }}</text>
        </view>
        <text class="nstate">{{ it.got ? (it.open ? '收起' : '读过') : '未读' }}</text>
      </view>
      <block v-if="openId === it.id">
        <view class="nq">「{{ it.q }}」</view>
        <view class="nsrc">—— {{ it.s }}</view>
        <view class="nbai">{{ it.b }}</view>
      </block>
    </view>

    <text class="disc">{{ disclaimer }}</text>
  </view>
</template>

<script>
import { COURSE_DISCLAIMER } from '../../../data/daycourse.js';
import { NOTE_GROUPS } from '../../../data/timenotes.js';
import { notesOfGroup, groupStat } from '../../../logic/course-notes.js';
import { noteState, readNote, streakState } from '../../../store/course.js';

const TOTAL = 96;

export default {
  data() {
    return {
      cur: 'all',
      tabs: [],
      list: [],
      openId: '',
      read: {},
      readN: 0,
      mends: 0,
      pct: 0,
      curDesc: '',
      disclaimer: COURSE_DISCLAIMER,
    };
  },
  onShow() {
    this.render();
  },
  methods: {
    render() {
      const st = noteState();
      this.read = st.read || {};
      this.readN = Object.keys(this.read).length;
      this.pct = Math.min(100, Math.round((this.readN / TOTAL) * 100));
      this.mends = streakState().mends;

      const gs = groupStat(this.read);
      // ⚠️ 时辰 12 帖不在 NOTE_GROUPS 里（那张表是 84 帖的四组），漏了就没有独立入口，
      //    只能在「全部」里翻 —— 单独补一条。
      this.tabs = [{ key: 'all', n: '全部', all: TOTAL, read: this.readN }]
        .concat([{
          key: 'shichen', n: '时辰', all: 12,
          read: (gs.shichen || {}).read || 0,
          desc: '十二时辰，各当哪一经',
        }])
        .concat(
          NOTE_GROUPS.map((g) => ({
            key: g.key, n: g.name, all: g.n,
            read: (gs[g.key] || {}).read || 0,
            desc: g.desc,
          }))
        );
      const t = this.tabs.filter((x) => x.key === this.cur)[0] || this.tabs[0];
      this.curDesc = t.desc || '';
      this.list = notesOfGroup(this.cur).map((n) => ({
        id: n.id, tag: n.tag, t: n.t, sub: n.sub, q: n.q, s: n.s, b: n.b,
        got: !!this.read[n.id],
      }));
    },
    tab(k) {
      this.cur = k;
      this.openId = '';
      this.render();
    },
    /** 摊开即读：读了就记一笔，读满五种会自动送续脉符（沿用日课那条线） */
    flip(it) {
      if (this.openId === it.id) {
        this.openId = '';
        return;
      }
      this.openId = it.id;
      const r = readNote(it.id);
      if (r && r.got) {
        uni.showToast({ title: '读满五帖，得续脉符一张', icon: 'none' });
      }
      this.render();
    },
  },
};
</script>

<style scoped>
.nwrap { padding: 20rpx 24rpx 60rpx; background: #f3ead6; min-height: 100vh; }
.head { text-align: center; margin-bottom: 14rpx; }
.big { font-size: 32rpx; font-weight: 600; color: #4a3c28; letter-spacing: 5rpx; }
.cnt { font-size: 21rpx; color: #8a7a5e; margin-top: 6rpx; }
.cnt .b { color: #b4552d; font-weight: 600; }
.bar { height: 8rpx; background: #eee3cb; border-radius: 5rpx; margin: 10rpx 40rpx 0; overflow: hidden; }
.fill { height: 8rpx; background: #b4552d; border-radius: 5rpx; }
.hd-tip { font-size: 19rpx; color: #a5947a; margin-top: 10rpx; }

.tabs { display: flex; flex-wrap: wrap; margin-bottom: 12rpx; }
.tb { font-size: 20rpx; color: #7c7059; background: #f0e6d0; border: 1rpx solid #e2d3b4; padding: 10rpx 14rpx; margin: 0 8rpx 8rpx 0; border-radius: 20rpx; }
.tb.on { background: #8a4a26; color: #fff6e2; border-color: #8a4a26; }
.gdesc { text-align: center; font-size: 19rpx; color: #a5947a; margin-bottom: 10rpx; }

.note { background: #fffcf3; border: 1rpx solid #ead9b8; border-radius: 10rpx; padding: 14rpx 18rpx; margin-bottom: 10rpx; }
.note:not(.got) { opacity: 0.62; }
.note.open { border-color: #c8863a; }
.nrow { display: flex; align-items: center; }
.ntag { width: 56rpx; font-size: 26rpx; color: #a4561c; text-align: center; }
.nmid { flex: 1; margin-left: 12rpx; }
.nname { font-size: 26rpx; color: #3d2f14; display: block; }
.nsub { font-size: 18rpx; color: #a5947a; display: block; margin-top: 2rpx; }
.nstate { font-size: 18rpx; color: #a5947a; }
.note.got .nstate { color: #b4552d; }
.nq { font-size: 25rpx; color: #4a3c28; line-height: 1.8; margin-top: 12rpx; }
.nsrc { font-size: 18rpx; color: #a08a5c; text-align: right; }
.nbai { font-size: 21rpx; color: #7c7059; line-height: 1.8; margin-top: 10rpx; padding-top: 10rpx; border-top: 1rpx dashed #e2d3b4; }

.disc { display: block; font-size: 19rpx; color: #9a8a68; line-height: 1.7; padding: 10rpx 6rpx 0; }
</style>
