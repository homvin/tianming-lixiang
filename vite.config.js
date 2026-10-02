// 主人注意：项目 package.json 设了 "type": "module"（为了 Node 能直接 import src 下的逻辑做断言）
// CJS 插件在 ESM 互操作下默认导出可能包在 .default 里，这里做一层兜底
import { defineConfig } from 'vite';
import uniPlugin from '@dcloudio/vite-plugin-uni';
import { existsSync, mkdirSync, copyFileSync, readdirSync, statSync } from 'fs';
import { createReadStream } from 'fs';
import { join } from 'path';

const uni = uniPlugin.default || uniPlugin;

/**
 * 神像图的打包策略：**按平台投放，而不是打包后删除**。
 *
 * uni 会把 src/static/ 下的东西**全量拷进每一个平台的产物**，没法配「某端不拷」。
 * 所以把神像图放在 src/assets/gods/（不在 static 里 → 默认不上任何端的包），
 * 再由这个插件在 H5 / App 打包收尾时拷进对应产物；小程序端压根不拷。
 *
 * 为什么不「先拷后删」：删文件会触发批量删除保护（>50 次要走人工确认），
 * 每次编译都卡一道，不可靠。源头不放进去最干净。
 *
 * 省下来的量：12 张约 917KB。小程序主包上限 2MB，这些图原本占了一半。
 */
const SRC_GODS = join(process.cwd(), 'src/assets/gods');

function godsAssets() {
  return {
    name: 'gods-assets',

    /** dev 期：把 /static/gods/xx.png 指到 src/assets/gods，保证本地预览也能看到神像 */
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const m = String(req.url || '').match(/^\/static\/gods\/(.+)$/);
        if (!m) return next();
        const f = join(SRC_GODS, m[1]);
        if (!existsSync(f)) return next();
        res.setHeader('Content-Type', 'image/png');
        createReadStream(f).pipe(res);
      });
    },

    closeBundle() {
      const platform = process.env.UNI_PLATFORM || '';
      if (platform === 'mp-weixin') {
        console.log('[gods-assets] 小程序端不带神像图（观象卡文字香火居中排布，省约 895KB 主包空间）');
        return;
      }
      if (!platform || !existsSync(SRC_GODS)) return;
      const out = process.env.UNI_OUTPUT_DIR || join(process.cwd(), 'dist/build', platform);
      if (!existsSync(out)) return;
      const dst = join(out, 'static', 'gods');
      let n = 0;
      let kb = 0;
      try {
        mkdirSync(dst, { recursive: true });
        readdirSync(SRC_GODS).forEach((f) => {
          if (!/\.png$/.test(f)) return;
          const src = join(SRC_GODS, f);
          if (!statSync(src).isFile()) return;
          copyFileSync(src, join(dst, f));
          kb += statSync(src).size;
          n += 1;
        });
        console.log('[gods-assets] 神像图已投入 ' + platform + ' 产物：' + n + ' 张（' + Math.round(kb / 1024) + 'KB）');
      } catch (e) {
        console.warn('[gods-assets] 投放失败：' + e.message + '（该端神像会走占位，不影响其余功能）');
      }
    },
  };
}

/**
 * PWA 文件的打包策略：同样**按平台投放**，只有 H5 需要。
 *
 * 文件放在项目根 web-pwa/（不在 src/static 下 → 不会进小程序包），
 * 打包收尾时整目录拷到 H5 产物根，产物结构：
 *   /sw.js、/manifest.webmanifest、/pwa/*.png
 *
 * 两个不能挪位置的点：
 *   1. **sw.js 必须在根目录** —— SW 的 scope 默认是它所在目录，放在子目录里
 *      scope 就覆盖不到 /，Android Chrome 不会弹「安装应用」；
 *   2. manifest 的 start_url/scope 写的是绝对路径 /，所以整站必须部署在根路径
 *      （现部署在 https://tianming-changan.app.workbuddy.host/ 根，符合）。
 */
const SRC_PWA = join(process.cwd(), 'web-pwa');

function copyRecursive(src, dst) {
  mkdirSync(dst, { recursive: true });
  let n = 0;
  let kb = 0;
  readdirSync(src).forEach((f) => {
    const s = join(src, f);
    if (statSync(s).isDirectory()) {
      const r = copyRecursive(s, join(dst, f));
      n += r.n;
      kb += r.kb;
    } else {
      copyFileSync(s, join(dst, f));
      kb += statSync(s).size;
      n += 1;
    }
  });
  return { n, kb };
}

function pwaAssets() {
  return {
    name: 'pwa-assets',

    /** dev 期：把 /sw.js、/manifest.webmanifest、/pwa/* 指到 web-pwa/，本地预览也能验证 PWA */
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const p = String(req.url || '').split('?')[0];
        const mRoot = p.match(/^\/(sw\.js|manifest\.webmanifest)$/);
        const mIcon = p.match(/^\/pwa\/(.+)$/);
        if (!mRoot && !mIcon) return next();
        const f = join(SRC_PWA, mRoot ? mRoot[1] : join('pwa', mIcon[1]));
        if (!existsSync(f)) return next();
        res.setHeader(
          'Content-Type',
          /\.js$/.test(p)
            ? 'application/javascript'
            : /\.webmanifest$/.test(p)
              ? 'application/manifest+json'
              : 'image/png'
        );
        createReadStream(f).pipe(res);
      });
    },

    closeBundle() {
      const platform = process.env.UNI_PLATFORM || '';
      if (platform && platform !== 'h5') return; // 只有 H5 需要 PWA
      if (!existsSync(SRC_PWA)) return;
      const out = process.env.UNI_OUTPUT_DIR || join(process.cwd(), 'dist/build', platform || 'h5');
      if (!existsSync(out)) return;
      try {
        const { n, kb } = copyRecursive(SRC_PWA, out);
        console.log(
          '[pwa-assets] PWA 文件已投入 ' + (platform || 'h5') + ' 产物：' + n + ' 个（' + Math.round(kb / 1024) + 'KB）'
        );
      } catch (e) {
        console.warn('[pwa-assets] 投放失败：' + e.message + '（不影响网页功能，仅失去「添加到桌面」能力）');
      }
    },
  };
}

export default defineConfig({
  plugins: [uni(), godsAssets(), pwaAssets()],
});
