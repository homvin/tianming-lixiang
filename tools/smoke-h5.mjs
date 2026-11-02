// H5 浏览器冒烟测试（真跑浏览器，不是静态断言）
//
// 为什么需要它：2026-11-01 线上白屏事故里，构建「成功」、部署「verified=true」、
// 产物文件 HTTP 也全是 200，但页面一打开就整屏「连接服务器超时」——原因是产物里有
// 浏览器无法解析的裸模块标识符。这类问题**静态检查查不出**（我们查过 404 和部署完整性），
// 只有真跑浏览器看控制台才看得见。所以留一个冒烟测试，每次发版前跑一遍。
//
// 用法：
//   node tools/smoke-h5.mjs            # 测本地发布目录（默认 E:/本命长安/天命长安-h5）
//   node tools/smoke-h5.mjs --live     # 直接测线上域名
//
// 依赖：playwright（devDependency），复用本机 Edge/Chrome，不下载浏览器内核。
import { chromium } from 'playwright';
import http from 'http';
import fs from 'fs';
import path from 'path';

const ROOT = 'E:/本命长安/天命长安-h5';
const LIVE = 'https://tianming-changan.app.workbuddy.host';
const useLive = process.argv.includes('--live');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function findBrowser() {
  const c = [
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  ];
  return c.find((p) => fs.existsSync(p));
}

let server = null;
let BASE = LIVE;

if (!useLive) {
  if (!fs.existsSync(ROOT)) {
    console.error('找不到发布目录：' + ROOT + '（先跑 build:h5 + h5-sync，或用 --live）');
    process.exit(1);
  }
  const PORT = 8123;
  server = http.createServer((req, res) => {
    let p = decodeURIComponent(String(req.url).split('?')[0]);
    if (p === '/' || p === '') p = '/index.html';
    const file = path.join(ROOT, p);
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(200, { 'Content-Type': MIME['.html'] });
      res.end(fs.readFileSync(path.join(ROOT, 'index.html')));
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  BASE = 'http://127.0.0.1:' + PORT;
  console.log('本地静态服务：' + BASE + '（' + ROOT + '）');
} else {
  console.log('直测线上：' + LIVE);
}

// 每个页面：路由、应出现的标题、不应出现的文案
const ROUTES = [
  { hash: '/#/pages/home/home', name: '府邸', expect: '府 邸', forbid: '轻趣' },
  { hash: '/#/pages/login/login', name: '云同步', expect: '云 同 步' },
  { hash: '/#/pages/chart/chart', name: '命籍', expect: '命 籍' },
];

const browser = await chromium.launch({ executablePath: findBrowser(), args: ['--no-sandbox'] });
let bad = 0;

for (const r of ROUTES) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('pageerror', (e) => errs.push('PAGEERROR: ' + e.message));

  await page.goto(BASE + r.hash, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch((e) => errs.push('GOTO: ' + e.message));
  await page.waitForTimeout(4500);
  const body = await page.evaluate(() => document.body.innerText || '');

  const timeout = body.includes('连接服务器超时');
  const spec = errs.some((e) => e.includes('Failed to resolve module specifier'));
  const hasExpect = body.includes(r.expect);
  const hasForbid = r.forbid ? body.includes(r.forbid) : false;

  const ok = !timeout && !spec && hasExpect && !hasForbid;
  if (!ok) bad++;
  console.log(
    (ok ? '✅ ' : '❌ ') + r.name.padEnd(5) +
    ' 超时遮罩:' + (timeout ? '有' : '无') +
    ' 裸标识符:' + (spec ? '有' : '无') +
    ' 关键文案(' + r.expect + '):' + (hasExpect ? '在' : '缺') +
    (r.forbid ? ' 不应出现(' + r.forbid + '):' + (hasForbid ? '却有' : '无') : '')
  );
  if (!ok) {
    console.log('    正文片段：' + JSON.stringify((body || '').slice(0, 90)));
    if (errs.length) console.log('    报错：' + errs.slice(0, 4).join(' | '));
  }
  await ctx.close();
}

await browser.close();
if (server) server.close();

console.log('\n===== 冒烟结果：' + (bad === 0 ? '✅ 全部通过' : '❌ ' + bad + ' 个页面异常') + ' =====');
process.exit(bad === 0 ? 0 : 1);
