# Step 1 · 开场 → 拜师 → 府邸

> uni-app（Vue3 + Vite）工程的首条页面链路已打通。**同一套代码 → 微信小程序 / H5 / 后续 App**。

---

## 一、这次做了什么

把 H5 原型里最前面三屏（开场录生辰、拜师、府邸主线）翻译成 uni-app 页面，
并把它们的**逻辑抽成不依赖 UI 的纯函数**，这样命令行就能跑断言，不必开模拟器。

### 新增页面（`src/pages/`）

| 页面 | 路径 | 内容 |
|---|---|---|
| **开场** | `pages/title/title.vue` | 「你穿越回了长安」故事卡 + 农历生辰录入：年份输入、月/日 picker、闰月勾选、出生时间 picker、38 座城市 picker（真太阳时）、性别二选；两行防呆提示实时刷新；「入 监 学 习」排盘并跳转府邸 |
| **府邸** | `pages/home/home.vue` | 天命信号站（当前先生头像 + 段位 + 声望）→ 身份卡（slogan、师承、八字一行、声望/课业双进度条）→ 师父点拨卡（名字可点，跳拜师页，带「点名字看简历」小字）→ 五项门路（①领命籍 ②学本事 ③问师父 ④小道下山 ⑤藏书阁）→ 「重录生辰」回开场页 |
| **拜师** | `pages/shifu/shifu.vue` | 三张先生简历卡：画像 + 名号 + 一句话 + 生平 + 标签；底部「回 府 邸」 |

### 新增逻辑与数据

| 文件 | 作用 |
|---|---|
| `src/logic/chart-from-lunar.js` | **纯逻辑层**：农历→公历校验与折算（`lunarCheck`）、真太阳时提示（`cityInfo`）、入监排盘（`chartFromLunar`）、干支串工具。**零 UI 依赖，Node 可直接跑** |
| `src/store/session.js` | 当前修习者档案（生辰输入 + 已排命盘）跨端存取 |
| `src/store/progress.js` | 扩充：声望 `repTotal/addRep`、段位 `rankOf/rankIdx/nextRank`、通关数 `lessonDoneN`、进度结构与老档补齐 |
| `src/data/constants.js` | 城市经度表（38 城，含中国港澳台）、农历月日名、十神缩写 |
| `src/data/masters.js` | 三先生简历 + 每日点拨语录（监里原话 + 师承库 28 条原句，各带出处与白话） |
| `src/data/shifu-img.js` | 三位先生画像（base64 内嵌，240px JPEG） |
| `src/data/*.js`（已有） | 统一从 CommonJS 转为 ESM，供 Vite 与 Node 共用 |

---

## 二、怎么跑

```bash
npm run verify      # Step 1 断言（47 项）
npm run verify:step0  # Step 0 断言（数据层）
npm run build:mp    # 编译微信小程序 → dist/build/mp-weixin
npm run build:h5    # 编译 H5         → dist/build/h5
```

**微信开发者工具**：导入项目 → 目录选 `dist\build\mp-weixin` → 填主人的 AppID。

**H5 本地看**：产物里的资源是**绝对路径** `/assets/...`，直接双击 `index.html` 打不开（file:// 找不到资源），要起个静态服务：

```bash
cd dist\build\h5 && python -m http.server 8765
# 浏览器打开 http://127.0.0.1:8765/
```

---

## 三、验收结果

```
===== 汇总：47/47 项通过，0 项失败 =====
```

覆盖七组：数据层（段位/城市/藏干/三十六课/画像）、农历录入防呆（闰月、不足三十天、年份越界都给人话提示）、真太阳时、**主人盘回归**、存储往返、声望晋秩、每日先生点拨（同日同句、跨日换句）。

其中主人盘回归是最要紧的一条：

| 项 | 结果 |
|---|---|
| 输入 | 农历 1987 九月二十 23:00 · 福州 |
| 折合公历 | 1987-11-11 |
| 四柱 | **丁卯 辛亥 甲子 丙子**（晚子时不换日） |
| 日主 / 旺衰 / 用神 | 甲木 · 身旺 · 土 |

与 H5 原型、「八字初见」两端完全一致。

**双端编译**

```
mp-weixin  DONE  510K（三页齐全：title/home/shifu 各有 js/json/wxml/wxss）
h5         DONE  650K
```

小程序主包限额 2MB，还剩约 1.5MB 余量留给后面十来页。

---

## 四、踩到的坑（都已修）

1. **`package.json` 加了 `"type": "module"`，vite 配置立刻报 `uni is not a function`**
   目的：让 Node 直接 `import` src 下的逻辑跑断言。代价是 CJS 插件在 ESM 互操作下默认导出包进了 `.default`。
   修法：`vite.config.js` 里 `const uni = uniPlugin.default || uniPlugin;`。

2. **H5 产物不能用 `file://` 直接打开**：资源路径是绝对路径，必须走 HTTP 服务。

3. **jsdom 探测不了 H5 产物**：uni H5 的入口是 `<script type="module">`，而 jsdom 不支持 ESM script（静默不执行，无任何报错）。
   → UI 层的验收改用「编译通过 + 逻辑层断言 + 浏览器实测」三件套，不再指望 jsdom 探针。

4. 旧 `pages/index/index.vue`（Step 0 的占位页）已删除，首页换成 `pages/title/title.vue`；`pages.json` 同步更新。

---

## 五、还没做的

- **出题引擎**（`QF` / `buildPool` / `pickQuestions`）留到 Step 2，随答题页一并迁；
- 领命籍细盘、藏书阁、学本事/问师父/小道下山的页面本体 → 后续 Step；
- 府邸页那五项卡目前点击提示「正在施工」，属预期内的占位。

**下一步建议**：Step 2 · 三十六课 → 卷轴知识点 → 答题 → 结算（迁移方案里最重的一段，2–3 天）。
