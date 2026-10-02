# 天命长安 · App 工程（uni-app）

一套 Vue3 代码 → **H5 + 微信小程序 + iOS/Android App**。

## Step 0 已完成 ✅

### 验收一：数据层断言全绿（`npm run verify`）

```
===== Step 0 · 内核 =====
  四柱：丁卯 辛亥 甲子 丙子      ← 主人的盘，与既定 A 案完全一致
  旺衰：身旺　用神：土
  ✓ 主人盘四柱与 A 案一致（晚子时不换日）

===== Step 0 · 数据结构 =====
  ✓ 三十六课齐全            ✓ 三堂结构齐全
  ✓ 蒙学堂知识点 ≥ 10 课     ✓ 识盘堂知识点 ≥ 14 课
  ✓ 司天监六段位            ✓ 古籍语料已可作为模块载入

===== Step 0 · 完整命盘输出 =====（样例盘 1981-10-16 06:52）
  四柱：辛酉 戊戌 丁卯 甲辰
  日主：丁（火）　旺衰：身弱　用神：火
  十神：偏财 / 伤官 / 日主 / 正印
  大运：己亥 → 庚子 → 辛丑 → 壬寅
  流年：2019 己亥 · 2020 庚子 · 2021 辛丑
  神煞：辛酉(天乙贵人、太极贵人、文昌、天医、月德合、天德合、将星、灾煞) 戊戌(天煞、德秀贵人) …
```

### 验收二：双端编译通过

```
npm run build:mp   →  DONE Build complete.   dist/build/mp-weixin   412K
npm run build:h5   →  DONE Build complete.   dist/build/h5          466K
```

**微信小程序包仅 412K**，离主包 2MB 限额还余一大截，后面九页加上去也够用。

### 主人现在就能做的两件事

1. **导入微信开发者工具**：工具里「导入项目」，目录选 `E:\本命长安\天命长安-app\dist\build\mp-weixin`，填入主人的小程序 AppID。
2. **看 H5 长什么样**：在分支还不够的情况下，跑 `npm run dev:h5` 用浏览器打开。

## 目录

```
天命长安-app/
├─ index.html                H5 入口壳
├─ vite.config.js
├─ src/
│  ├─ main.js                应用入口
│  ├─ App.vue                全局样式（宣纸底色）
│  ├─ pages.json             页面路由（Step 1 起逐页加）
│  ├─ manifest.json          端配置：小程序 AppID / App 包名在此填
│  ├─ pages/index/index.vue  Step 0 占位页：调内核渲染一张命盘
│  ├─ engine/lunar.js        农历·节气·真太阳时 ← 零改动复制（源文件）
│  ├─ engine/bazi.js         四柱·十神·藏干·神煞·旺衰·大运流年 ← 零改动复制
│  ├─ engine/esm/*.js        上述两份的 ESM 副本，由构建前脚本生成
│  ├─ data/curriculum.js     三堂 36 课结构
│  ├─ data/knowledge.js      蒙学 125 条 + 识盘 116 条知识点（带古籍溯源）
│  ├─ data/ranks.js          司天监六段位
│  ├─ data/corpus.js         古籍语料（corpus.json 构建期转模块）
│  └─ store/progress.js      存储适配层：H5 / 小程序 / App 一套 API
└─ tools/
   ├─ verify-step0.mjs       Step 0 验收脚本（11 项断言）
   └─ build-engine.mjs       内核 CJS → ESM 转换（构建前自动跑）
```

数据与原型保持同源：`src/data/*.js` 由脚本从 `../prototype-src.html` 抽取，带「自动生成，请勿手改」标记，日后重跑即可同步。

## 这一趟踩到并修好的坑（都是真问题，不是记账）

1. **内核是 CommonJS，Vite 打包认不出来** —— 页面里写 `require()` 不会被打进包，产物里只剩一行悬空引用；命名 `import` 又报 `is not exported`。最终方案：写 `tools/build-engine.mjs` 把两份内核的 `module.exports` 转成 `export`、`require` 转成 `import`，生成 `engine/esm/` 副本，并在 `prebuild:*` 钩子里自动跑，源文件一份不用动。
2. **内核返回的干支是字符串**（如 `"辛酉"`），不是数组 —— 页面里写 `p.gz.join('')` 会在运行时炸。已在页面和验证脚本里统一按字符串处理。
3. **依赖版本必须精确对齐** —— `@dcloudio/*` 用 `latest` 会拉到旧的 v2（要 vue2），必须锁同一批次版本 `3.0.0-alpha-5020620260914001`；且插件要 vite **精确 5.2.8**，用 `^5.4.0` 直接报 peer 冲突。
4. **esbuild 的 Windows 二进制** —— 沙箱里 `npm install` 会卡在 esbuild 的安装后脚本；本机安装时若遇到同样问题，补一句 `npm i @esbuild/win32-x64@<版本号>` 即可。
5. **uni-app 要求配置在 `src/` 下** —— `App.vue` / `pages.json` / `manifest.json` / `pages/` 都要放 `src/`，放根目录会报找不到 manifest。

## 尚未完成

- **页面 UI**：只有 Step 0 占位首页，下一步按 ① 领命籍 → ② 学本事 → ③ 问师父 → ④ 小道下山 → ⑤ 藏书阁 顺序重建。
- **manifest.json**：小程序 AppID 待主人提供后填入。
- **出题引擎**（`QF` / `buildPool` / `pickQuestions`）尚未抽出——它依赖若干工具函数，留到 Step 2 重建答题页时一并迁移。
