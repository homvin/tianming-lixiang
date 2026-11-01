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
  plugins: [uni(), godsAssets(), pwaAssets(), sanitizeChunkSpecifier()],
  build: {
    rollupOptions: {
      output: {
        // 给 SDK 一个稳定的 chunk 名，便于识别（真正的修复在下面的 sanitizeChunkSpecifier 插件）
        manualChunks(id) {
          if (id.includes('@tencent-ai/workbuddy-cloud-sdk')) {
            return 'cloud-sdk';
          }
        },
      },
    },
  },
});

/**
 * 修复「连接服务器超时」整页白屏的根因。
 *
 * 现场：@tencent-ai/workbuddy-cloud-sdk 被 npm 提升（hoist）后，项目本地 node_modules 里的是
 * 指向「上级 node_modules」的软链。Rollup 按真实路径取 facadeModuleId，其 dirname 相对项目根
 * 成为「../node_modules/@tencent-ai/...」。uni-app 的 chunkFileNames 把这个相对路径里的「/」全
 * 换成「-」，于是共享 chunk 文件名形如「..-node_modules-@tencent-ai-...」。
 * 该文件名本身能落盘，但跨 chunk 引用时 Rollup 不会给它补「./」前缀（因为它以「..」开头，
 * 被当成已经相对的路径），最终产物里出现裸标识符「import "..-node_modules-..."」，浏览器直接报
 * “Failed to resolve module specifier”。首页/登录页（经由 store/cloud 静态引入 SDK）整段模块图
 * 解析失败 → uni 的异步加载超时遮罩「连接服务器超时，点击屏幕重试」。轻趣页只在发消息时才
 * 动态 import SDK，所以当时没立刻炸，但一样带病。
 *
 * 修法：在 configResolved 里把 uni 的 chunkFileNames 函数包一层，对返回的产出路径做一次安全化
 * —— 把毒前缀「..-」替换成「ext-」（以字母开头）。这样既保住 uni 原本的命名/workers/hash 逻辑，
 * 产出文件名又以字母开头，跨 chunk 引用会被 Rollup 正常补成「./ext-node_modules-...js」，彻底消除
 * 裸标识符。轻量、对其它 chunk 零影响。
 */
function sanitizeChunkSpecifier() {
  return {
    name: 'sanitize-chunk-specifier',
    configResolved(config) {
      const out = config.build?.rollupOptions?.output;
      if (!out) return;
      const orig = out.chunkFileNames;
      if (typeof orig !== 'function') return;
      out.chunkFileNames = (chunkInfo) => {
        const name = orig(chunkInfo);
        if (typeof name !== 'string') return name;
        // 只动毒前缀「..-」（不会出现在正常 chunk 名里），其余原样
        return name.replace(/\.\.\-/g, 'ext-');
      };
    },
  };
}
