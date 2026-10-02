// 分享图相关断言：五行分布纯函数 + 页面注册
import { wxDist } from '../src/logic/chart-view.js';
import { readFileSync } from 'fs';

let n = 0, bad = 0;
const A = (cond, name) => { n++; if (!cond) { bad++; console.log('❌ ' + name); } else console.log('✅ ' + name); };

// 一个测试盘：甲子年 丙寅月 戊辰日 庚午时
const chart = {
  gender: 1,
  pillars: [
    { key: 'year', gz: ['甲', '子'] },
    { key: 'month', gz: ['丙', '寅'] },
    { key: 'day', gz: ['戊', '辰'] },
    { key: 'time', gz: ['庚', '午'] },
  ],
};

const d = wxDist(chart);
A(Array.isArray(d) && d.length === 5, '五行分布返回固定 5 项');
const order = d.map((x) => x.wx).join('');
A(order === '木火土金水', '五行顺序为 木火土金水');
const total = d.reduce((a, x) => a + x.n, 0);
A(total > 0, '五行计数合计 > 0（天干+藏干）');
const pctSum = d.reduce((a, x) => a + x.pct, 0);
A(pctSum >= 99 && pctSum <= 101, '五行占比合计约 100%（' + pctSum + '%）');
// 甲(木)+子(水)+丙(火)+寅(甲木丙火戊土)+戊(土)+辰(戊乙癸)+庚(金)+午(丁己)
// 木: 甲,寅中甲,辰中乙 =3; 火: 丙,寅中丙,午中丁 =3; 土: 戊,寅中戊,辰中戊,午中己 =4; 金: 庚 =1; 水: 子,辰中癸 =2 → 合计 13
A(d.find((x) => x.wx === '木').n === 3, '木计数=3');
A(d.find((x) => x.wx === '水').n === 2, '水计数=2');

// 页面注册
const pk = readFileSync(new URL('../src/pages.json', import.meta.url), 'utf8');
A(/"pages\/share\/share"/.test(pk), 'pages.json 已注册 share 页');

console.log('\n===== 分享图校验 ' + n + ' 条断言 · ' + (bad === 0 ? '✅ 全绿' : '❌ 红 ' + bad + ' 条') + ' =====');
process.exit(bad === 0 ? 0 : 1);
