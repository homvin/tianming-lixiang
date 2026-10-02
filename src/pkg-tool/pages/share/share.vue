<template>
  <view class="swrap">
    <view v-if="!hasChart" class="empty">
      <text class="etip">尚未立籍，先回府邸重录生辰，监里才能为你出命盘图。</text>
      <view class="ebtn" @tap="goHome">去 府 邸</view>
    </view>

    <block v-else>
      <!-- 离屏画布：固定画 750 设计宽，绘制后导出成图 -->
      <canvas type="2d" id="shareCanvas" class="scanvas"></canvas>

      <view v-if="img" class="preview">
        <image class="pimg" :src="img" mode="widthFix" />
      </view>
      <view v-else class="genstat">{{ drawing ? '正在绘制命盘图…' : (errMsg || '点击下方按钮生成命盘全景图') }}</view>

      <view class="bar">
        <view class="bbtn ghost" @tap="draw">重 绘</view>
        <view class="bbtn" @tap="save">保 存 图 片</view>
      </view>
      <text class="hint">小程序点「保存图片」授权后可存到相册；H5 可直接下载或长按图片保存。</text>
    </block>
  </view>
</template>

<script>
import { getChart } from '../../../store/session.js';
import {
  proTable, proRows, chartMeta, godOf, godImgOf, guaxiangOf, godStageOf, wxDist, W5,
} from '../../../logic/chart-view.js';
import { noteState } from '../../../store/course.js';

const PAD = 40;      // 画布左右留白
const CW = 750;      // 设计宽（导出按 dpr 放大）

export default {
  data() {
    return {
      hasChart: false,
      chart: null,
      cols: [],
      rows: [],
      meta: {},
      god: { name: '', sub: '' },
      gua: { name: '', lines: [] },
      stage: { name: '', i: 0, pct: 0, nextName: '', nextAt: 0, maxed: false },
      spring: 0,
      wxlist: [],
      img: '',
      drawing: false,
      errMsg: '',
    };
  },
  onShow() {
    this.build();
  },
  onReady() {
    // 画布节点就绪后自动绘一次
    if (this.hasChart) this.draw();
  },
  methods: {
    build() {
      let chart = null;
      try { chart = getChart(); } catch (e) { chart = null; }
      if (!chart || !(chart.pillars && chart.pillars.length)) {
        this.hasChart = false;
        return;
      }
      this.hasChart = true;
      this.chart = chart;
      const { cols } = proTable(chart);
      this.cols = cols;
      this.rows = proRows(chart);
      this.meta = chartMeta(chart);
      this.god = godOf(chart);
      this.gua = guaxiangOf(chart);
      this.spring = (noteState().spring) || 0;
      this.stage = godStageOf(this.spring);
      // 五行分布：算不出来也要有 5 项占位，免得图上开天窗
      const wx = wxDist(chart);
      this.wxlist = (wx && wx.length === 5) ? wx : ['木', '火', '土', '金', '水'].map((w) => ({ wx: w, n: 0, pct: 0 }));
    },
    goHome() {
      uni.switchTab({ url: '/pages/home/home' });
    },

    /* ---------- canvas 绘制（uni 2d，MP/H5 通用） ---------- */
    draw() {
      if (!this.hasChart) return;
      this.drawing = true;
      this.img = '';
      this.errMsg = '';
      const sys = uni.getSystemInfoSync();
      // dpr 封顶 2：再高只会让图更大，看不出差别还容易撞各端画布上限
      const dpr = Math.min(2, sys.pixelRatio || 2);
      const q = uni.createSelectorQuery().in(this);
      q.select('#shareCanvas').fields({ node: true, size: true }).exec((res) => {
        const node = res && res[0] && res[0].node;
        if (!node) {
          this.drawing = false;
          this.errMsg = '画布没取到（开发者工具清缓存重编试试）';
          return;
        }
        try {
          const canvas = node;
          const ctx = canvas.getContext('2d');
          // 先按估高画一遍量出真实高度；有些端会夹画布尺寸，这里按实际宽回算缩放，
          // 保证内容永远落在画布内（曾出现右侧时柱被切掉半个字的问题）
          canvas.width = Math.round(CW * dpr);
          canvas.height = Math.round(1900 * dpr);
          const s = canvas.width / CW;
          this.fillBg(ctx, s, CW, 1900);
          const endY = this.paint(ctx, CW);
          const H = Math.ceil(endY + PAD);
          // 按精确高度重画一遍（改画布尺寸会清状态，故重新置变换与底色）
          canvas.height = Math.round(H * s);
          this.fillBg(ctx, s, CW, H);
          this.paint(ctx, CW);
          this.exportImage(canvas, s, H);
        } catch (e) {
          this.drawing = false;
          this.errMsg = '绘制出错：' + (e && e.message ? e.message : e);
        }
      });
    },

    fillBg(ctx, s, W, H) {
      ctx.setTransform(s, 0, 0, s, 0, 0);
      ctx.fillStyle = '#f3ead6';
      ctx.fillRect(0, 0, W, H);
    },

    /* 真落笔；返回内容底部 y（不含下留白） */
    paint(ctx, W) {
      const innerW = W - PAD * 2;
      const cols = this.cols;
      const ncol = cols.length;
      const colW = innerW / (ncol + 1); // 首列是行标签
      const BRAND = '#8a4a26';
      const SUB = '#a5947a';
      const INK = '#3d3428';
      const LIGHT = '#e3d4b3';
      let y = PAD;

      const txt = (s, x, yy, opt = {}) => {
        const { size = 24, color = INK, align = 'left', bold = false } = opt;
        ctx.fillStyle = color;
        ctx.font = (bold ? 'bold ' : '') + size + 'px sans-serif';
        ctx.textAlign = align;
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(s, x, yy);
      };
      /** 按最大宽度把一串词折成多行（神煞一行塞不下时用） */
      const wrap = (arr, maxW, size) => {
        ctx.font = size + 'px sans-serif';
        const out = [];
        let cur = '';
        (arr || []).forEach((it) => {
          const piece = cur ? cur + ' ' + it : it;
          if (!cur || ctx.measureText(piece).width <= maxW) cur = piece;
          else { out.push(cur); cur = it; }
        });
        if (cur) out.push(cur);
        return out;
      };

      // ① 品牌头
      txt('天 命 长 安', W / 2, y + 50, { size: 52, color: BRAND, align: 'center', bold: true });
      y += 74;
      txt('本命八字 · 基本排盘', W / 2, y + 22, { size: 24, color: SUB, align: 'center' });
      y += 36;

      // ② 生辰行
      const m = this.meta;
      const tst = m.tstStr ? '（真太阳时 ' + m.tstStr + '）' : '';
      const born = (m.gong || '') + ' · ' + (m.sunStr || '') + tst;
      txt(born, W / 2, y + 22, { size: 23, color: INK, align: 'center' });
      y += 32;
      ctx.strokeStyle = LIGHT; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(W - PAD, y); ctx.stroke();
      y += 26;

      // ③ 排盘表（问真式）
      const x0 = PAD;
      const tTop = y;
      const tdW = colW - 10;
      ctx.fillStyle = '#efe2c4';
      ctx.fillRect(x0, y, innerW, 42);
      txt('日期', x0 + colW / 2, y + 29, { size: 21, color: SUB, align: 'center' });
      cols.forEach((c, i) => {
        txt(c.label, x0 + (i + 1) * colW + colW / 2, y + 29, { size: 21, color: BRAND, align: 'center', bold: true });
      });
      y += 42;

      this.rows.forEach((r) => {
        // 行高：干支大字 / 藏干竖排 / 神煞折行，都要按实际内容撑开
        let h = 34;
        if (r.key === 'gan' || r.key === 'zhi') h = 66;
        else if (r.key === 'hide') {
          let mx = 1;
          r.cells.forEach((c) => { if (c && c.v) mx = Math.max(mx, c.v.length); });
          h = Math.max(h, mx * 22 + 12);
        } else if (r.key === 'sha') {
          let mx = 1;
          r.cells.forEach((c) => { mx = Math.max(mx, wrap(c && c.v, tdW, 15).length || 1); });
          h = Math.max(h, mx * 20 + 14);
        }
        ctx.fillStyle = '#faf3e2';
        ctx.fillRect(x0, y, innerW, h);
        txt(r.lab, x0 + colW / 2, y + h / 2 + 7, { size: 19, color: SUB, align: 'center' });
        cols.forEach((c, i) => {
          const cx = x0 + (i + 1) * colW;
          const ccx = cx + colW / 2;
          const cell = r.cells[i];
          if (!cell) return;
          if (cell.t === 'gz') {
            txt(cell.v, ccx, y + 36, { size: 36, color: cell.c || INK, align: 'center', bold: true });
            txt(cell.wx, ccx, y + h - 10, { size: 17, color: cell.c || SUB, align: 'center' });
          } else if (cell.t === 'hide') {
            const vv = cell.v || [];
            const sh = h / Math.max(vv.length, 1);
            vv.forEach((hc, hi) => {
              txt(hc.v + hc.wx, ccx, y + sh * (hi + 0.5) + 6, { size: 16, color: hc.c || INK, align: 'center' });
            });
          } else if (cell.t === 'list') {
            // 神煞：一列一条竖排，绝不越界压到隔壁柱
            const ls = (cell.v && cell.v.length) ? wrap(cell.v, tdW, 15) : ['—'];
            ls.forEach((ln, li) => {
              txt(ln, ccx, y + 20 + li * 20, { size: 15, color: INK, align: 'center' });
            });
          } else {
            const s = cell.v || '';
            let size = 18;
            ctx.font = size + 'px sans-serif';
            if (ctx.measureText(s).width > tdW) size = 15;
            txt(s, ccx, y + h / 2 + 7, { size, color: INK, align: 'center' });
          }
        });
        ctx.strokeStyle = LIGHT; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x0, y + h); ctx.lineTo(x0 + innerW, y + h); ctx.stroke();
        y += h;
      });
      // 列线（跨整表）
      for (let i = 0; i <= ncol + 1; i++) {
        const lx = x0 + i * colW;
        ctx.strokeStyle = LIGHT; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(lx, tTop); ctx.lineTo(lx, y); ctx.stroke();
      }
      y += 28;

      // ④ 旺衰小结
      txt('旺 衰 判 定', x0, y + 24, { size: 25, color: BRAND, bold: true });
      y += 38;
      txt('日主 ' + (m.dayGan || '—') + '（' + (m.dayWx || '—') + '） · ' + (m.level || '—') + ' · 用神 ' + (m.yongWx || '—'),
        x0, y + 22, { size: 22, color: INK });
      y += 30;
      if (m.xi || m.ji) {
        txt('喜 ' + (m.xi || '—') + ' · 忌 ' + (m.ji || '—'), x0, y + 20, { size: 20, color: SUB });
        y += 28;
      }
      y += 22;

      // ⑤ 五行分布
      txt('五 行 分 布', x0, y + 24, { size: 25, color: BRAND, bold: true });
      y += 38;
      const barX = x0 + 76;
      const barW = innerW - 76 - 70; // 右侧给「N 个」留位
      this.wxlist.forEach((it) => {
        txt(it.wx, x0 + 30, y + 16, { size: 22, color: W5[it.wx] || SUB, align: 'center', bold: true });
        ctx.fillStyle = '#e7d8b6';
        this.roundRect(ctx, barX, y + 2, barW, 16, 8); ctx.fill();
        ctx.fillStyle = W5[it.wx] || '#8a4a26';
        this.roundRect(ctx, barX, y + 2, Math.max(6, barW * it.pct / 100), 16, 8); ctx.fill();
        txt((it.n || 0) + ' 个', W - PAD, y + 16, { size: 18, color: SUB, align: 'right' });
        y += 32;
      });
      y += 22;

      // ⑥ 本命神区
      txt('本 命 神', x0, y + 24, { size: 25, color: BRAND, bold: true });
      y += 36;
      const gy0 = y;
      const gx = x0 + 10;
      const gw = 118;
      const boxH = 208;
      ctx.fillStyle = '#fbf5e6';
      this.roundRect(ctx, gx - 12, gy0 - 8, gw + 24, boxH, 12); ctx.fill();
      ctx.strokeStyle = '#d8c39a'; ctx.lineWidth = 1;
      this.roundRect(ctx, gx - 12, gy0 - 8, gw + 24, boxH, 12); ctx.stroke();
      const lines = this.gua.lines || [];
      if (lines.length) {
        const lh = 15;
        const gap = 146 / Math.max(lines.length, 1);
        lines.forEach((ln, i) => {
          const ly = gy0 + 14 + i * gap + (gap - lh) / 2;
          ctx.fillStyle = BRAND;
          if (!ln.yin) {
            this.roundRect(ctx, gx, ly, gw, lh, 4); ctx.fill();
          } else {
            this.roundRect(ctx, gx, ly, gw / 2 - 9, lh, 4); ctx.fill();
            this.roundRect(ctx, gx + gw / 2 + 9, ly, gw / 2 - 9, lh, 4); ctx.fill();
          }
        });
        if (this.gua.name) {
          txt(this.gua.name, gx + gw / 2, gy0 + 186, { size: 17, color: BRAND, align: 'center' });
        }
      } else {
        txt('☯', gx + gw / 2, gy0 + 100, { size: 46, color: '#c9b48c', align: 'center' });
      }
      // 右侧文字
      const tx = gx + gw + 46;
      txt(this.god.name || '本命神', tx, gy0 + 44, { size: 33, color: BRAND, bold: true });
      if (this.god.sub) txt(this.god.sub, tx, gy0 + 78, { size: 19, color: SUB });
      txt('成长 · ' + (this.stage.name || '一缕灵光'), tx, gy0 + 114, { size: 21, color: INK });
      const pct = this.stage.maxed ? 100 : this.stage.pct;
      const pw = innerW - (tx - x0) - 10;
      ctx.fillStyle = '#e7d8b6';
      this.roundRect(ctx, tx, gy0 + 126, pw, 14, 7); ctx.fill();
      ctx.fillStyle = '#c79a4e';
      this.roundRect(ctx, tx, gy0 + 126, Math.max(6, pw * pct / 100), 14, 7); ctx.fill();
      txt('灵泉 ' + this.spring + ' 滴', tx, gy0 + 166, { size: 19, color: SUB });
      if (!this.stage.maxed && this.stage.nextName) {
        const need = Math.max(0, (this.stage.nextAt || 0) - this.spring);
        txt('距「' + this.stage.nextName + '」还差 ' + need + ' 滴', tx, gy0 + 192, { size: 18, color: SUB });
      }
      y = gy0 + boxH + 16;

      // ⑦ 底部免责（自动折行，绝不溢出）
      wrap(['本结果基于《三命通会》算法模拟，仅供娱乐与文化学习，不构成任何人生、医疗、投资建议。'],
        innerW, 17).forEach((ln, i) => {
        txt(ln, W / 2, y + 18 + i * 24, { size: 17, color: SUB, align: 'center' });
      });
      y += 18 + 24;
      return y;
    },

    roundRect(ctx, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    },

    exportImage(canvas, s, H) {
      const finish = (p) => { this.img = p; this.drawing = false; };
      // #ifdef MP-WEIXIN
      uni.canvasToTempFilePath({
        canvas,
        x: 0, y: 0, width: CW, height: H,
        destWidth: canvas.width, destHeight: canvas.height,
        success: (r) => finish(r.tempFilePath),
        fail: (e) => { this.drawing = false; this.errMsg = '导出失败：' + (e.errMsg || e); },
      });
      // #endif
      // #ifndef MP-WEIXIN
      try { finish(canvas.toDataURL('image/png')); } catch (e) { this.drawing = false; this.errMsg = '导出失败：' + (e.message || e); }
      // #endif
    },

    save() {
      if (!this.img) { this.draw(); return; }
      // #ifdef MP-WEIXIN
      uni.saveImageToPhotosAlbum({
        filePath: this.img,
        success: () => uni.showToast({ title: '已存到相册', icon: 'success' }),
        fail: (e) => {
          if (/auth|deny/i.test(e.errMsg || '')) {
            uni.showModal({
              title: '需要相册权限', content: '请在设置里允许保存到相册', confirmText: '去设置',
              success: (r) => { if (r.confirm) uni.openSetting(); },
            });
          } else {
            uni.showToast({ title: '保存失败', icon: 'none' });
          }
        },
      });
      // #endif
      // #ifndef MP-WEIXIN
      const a = document.createElement('a');
      a.href = this.img;
      a.download = '历象-盘面.png';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      uni.showToast({ title: '已开始下载', icon: 'none' });
      // #endif
    },
  },
};
</script>

<style>
.swrap { padding: 24rpx 20rpx 40rpx; background: #f3ead6; min-height: 100vh; }
.scanvas { position: fixed; left: -9999px; top: 0; width: 750px; height: 1900px; }
.preview { margin: 0 auto; width: 92%; background: #fff; border-radius: 16rpx; overflow: hidden; box-shadow: 0 6rpx 24rpx rgba(120, 90, 40, .15); }
.pimg { width: 100%; display: block; }
.genstat { margin: 30rpx auto; width: 80%; text-align: center; color: #8a7a5e; font-size: 26rpx; line-height: 1.6; }
.bar { display: flex; gap: 20rpx; margin: 24rpx 4%; }
.bbtn { flex: 1; text-align: center; padding: 22rpx 0; border-radius: 14rpx; background: #8a4a26; color: #f6ecd4; font-size: 28rpx; }
.bbtn.ghost { background: #efe2c4; color: #8a4a26; }
.hint { display: block; text-align: center; color: #a5947a; font-size: 20rpx; margin: 10rpx 6% 0; }
.empty { text-align: center; padding-top: 120rpx; }
.etip { display: block; color: #6b5d49; font-size: 28rpx; line-height: 1.7; margin: 0 12% 30rpx; }
.ebtn { display: inline-block; padding: 18rpx 40rpx; background: #8a4a26; color: #f6ecd4; border-radius: 12rpx; font-size: 26rpx; }
</style>
