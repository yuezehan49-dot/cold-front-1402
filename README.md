<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo.svg">
    <source media="(prefers-color-scheme: light)" srcset="assets/logo-light.svg">
    <img src="assets/logo.svg" alt="末日囤货 · Cold Front 1402 Logo" width="148">
  </picture>
  <h1>末日囤货 · Cold Front 1402</h1>
  <p>第七夜的回声 / 北岸来信 · 第一人称双幕寒潮生存短篇</p>
  <p>
    <img alt="Three.js r171" src="https://img.shields.io/badge/Three.js-r171-000000?logo=threedotjs&logoColor=white">
    <img alt="WebGL 2" src="https://img.shields.io/badge/WebGL-2-990000">
    <img alt="HTML5" src="https://img.shields.io/badge/HTML5-Canvas-E34F26?logo=html5&logoColor=white">
    <img alt="Web Audio" src="https://img.shields.io/badge/Web%20Audio-API-F7B500">
    <img alt="Vite 7" src="https://img.shields.io/badge/Vite-7-646CFF?logo=vite&logoColor=white">
    <img alt="单文件离线试玩" src="https://img.shields.io/badge/offline-single--file%20HTML-2ea44f">
    <img alt="Node tests" src="https://img.shields.io/badge/tests-34%20passed-brightgreen">
    <img alt="MIT" src="https://img.shields.io/badge/license-MIT-blue">
  </p>
  <p>
    <a href="https://github.com/yuezehan49-dot/cold-front-1402/releases/download/v2.0.0/ColdFront.html">下载单文件游戏</a>
    ·
    <a href="docs/PRD.md">产品需求文档 PRD</a>
    ·
    <a href="CHANGELOG.md">版本日志</a>
    ·
    <a href="public/models/CREDITS.txt">美术与音效署名</a>
  </p>
</div>

上一世，小满在门外喊林遥开门。她追下楼，门却从里面锁死。再睁眼，离暴雪还有 **90 秒**。玩家扮演滨江雅苑 **1402** 的林遥：先在惠万家限时囤货，再回家加固、辨声、下到 B1 分配物资；第八天起进入《北岸来信》，沿五站追查失联名单，并在终站决定发车方案。

这是一款桌面键鼠操作的 WebGL 2 短篇。当前发行版本为 **2.0.0**。原创代码采用 [MIT](LICENSE)；模型、扫描头模、粒子与采样按 [CREDITS.txt](public/models/CREDITS.txt) 各自许可使用。

| 文档 | 内容 |
| --- | --- |
| [docs/PRD.md](docs/PRD.md) | 双幕产品需求、结局条件、操控与验收 |
| [剧情/第七夜的回声.md](剧情/第七夜的回声.md) | 第一幕分场剧本与三结局（含剧透） |
| [剧情/北岸来信.md](剧情/北岸来信.md) | 第二幕分场剧本、解谜备忘（含剧透） |
| [CHANGELOG.md](CHANGELOG.md) | 从早期原型到 2.0 的可复核变更 |
| [tools/infected/README.md](tools/infected/README.md) | 感染者网格、绑定与复现步骤 |

---

## 1. Logo

仓库提供两套矢量标志，均保存在 `assets/`：

- [`assets/logo.svg`](assets/logo.svg)：深海军底、冰蓝雪花、琥珀核心、1402 门牌与囤货提袋。自带深色底板，放在 GitHub 浅色或深色页面上都能辨认。
- [`assets/logo-light.svg`](assets/logo-light.svg)：霜白底、深海军图形，供浅色主题使用。

README 顶部用 `<picture>` 按 `prefers-color-scheme` 切换。标志元素对应本作设定：寒潮雪花、1402 室、暴雪预警色，以及开场囤货。

---

## 2. 项目截图

以下画面均在本地 `npm run dev` 启动后，用无头 Chrome 打开真实游戏页截取，分辨率为 1600×900。它们记录的是当前源码的运行结果。

### 标题与第一幕

![标题页：暴雪红色预警与开始囤货](assets/screenshot-title.jpg)

标题页提供「开始囤货」「直达第七夜」「北岸来信」「感染者图鉴」。有第二幕存档时还会出现「继续北岸来信」。

![第一幕超市：90 秒倒计时与无限空间 HUD](assets/screenshot-act1-store.jpg)

惠万家开局倒计时 90 秒。对准货堆按 F 收取。收满 5 组会提前转场，并获得备用电池（货梯供电 +8 秒）。

![第一幕手记：三项物证与调查进度](assets/screenshot-act1-journal.jpg)

按 J 打开林遥的手记。阅读期间倒计时、移动和追击暂停。三项物证分别是超市留底联、门旁调拨单、演习原带。

![第一幕安全屋：加固、监控与火锅](assets/screenshot-act1-safehouse.jpg)

第三天的 1402。目标依次是加固入户防盗门、打开冰可乐、查看楼道监控。三项完成后进入第七夜来电。

![第一幕地下仓：取电芯、合闸与货梯撤离](assets/screenshot-act1-depot.jpg)

直达第七夜后进入 B1。先取备用电芯，再按铭牌顺序合闸，随后在供电窗口内取药并返回货梯。

### 第二幕与交互界面

![第二幕开场简报：十二楼医务点](assets/screenshot-act2-brief.jpg)

从标题进入「北岸来信」时，默认以结局「接力」和 12 件饮水库存开局。简报交代本站任务。

![第二幕医务点：值班台、体力与近战武器](assets/screenshot-act2-north.jpg)

北岸 HUD 显示站点进度、信件计数、体温、体力和当前武器。独立开局的 12 件饮水对应估值 ¥238.8（单价 19.9）。

![第二幕行动手记](assets/screenshot-act2-journal.jpg)

北岸按 J 查看本站 6 步行动、信件与残卷进度。手记中按 L 可回读已收信件和残卷。

![便携工坊：三种武器头与三种握柄](assets/screenshot-workshop.jpg)

安全屋、B1 和北岸按 K 打开工坊。数字 1–3 选武器头，4–6 选握柄，F 确认。

![感染者图鉴：巡线员](assets/screenshot-bestiary.jpg)

标题页进入图鉴后，可用数字 1–8 切换八种感染者，拖动旋转，滚轮缩放，空格切换动作。

历史对比页仍保留在 [`previews/`](previews/)，需下载完整仓库后打开。

---

## 3. 技术标签

| 标签 | 对应实现 |
| --- | --- |
| Three.js r171 | `package.json` 锁定 `three@0.171.0`，场景、骨骼、后处理均走 Three.js |
| WebGL 2 | `Rendering.js` 创建 `WebGLRenderer`，启用软阴影、ACES、Bloom、FXAA |
| HTML5 单页 | `index.html` + `#viewport` 画布，无前端框架 |
| Web Audio | `AudioManager.js` 混合 `public/audio/foley.wav` 采样与程序化音效；`Growls.js` 合成六类感染者叫声 |
| Vite 7 | 开发服务器、常规站点构建，以及 `vite.config.js` 中的单文件离线打包插件 |
| 单文件离线试玩 | 构建产物 `dist/末日囤货.html`；Release 附件名为 `ColdFront.html` |
| 本地 GLB | 启动载入 32 个模型，进入 B1 / 北岸再载入 12 个，合计 44 个自包含 GLB |
| 34 项 Node 测试 | `tests/*.test.js`，覆盖库存、合闸、结局、北岸存档、近战与模型封装 |

---

## 4. 安装方式

### 环境要求

- 桌面浏览器，支持 **WebGL 2**，并建议开启硬件加速。本作按键鼠设计，没有触屏方案。
- 开发与测试需要 **Node.js 22.12+** 与 npm（`package.json` 使用 ES Module）。
- Mac 桌面版构建需要 Apple 芯片、macOS 14+、Xcode Command Line Tools。网页试玩不需要这些工具。

### 方式 A · 直接打开单文件（离线试玩）

1. 下载 [ColdFront.html](https://github.com/yuezehan49-dot/cold-front-1402/releases/download/v2.0.0/ColdFront.html)（约 55 MB）。
2. 用桌面浏览器直接打开该文件。它已内嵌 Three.js、样式、GLB、脚步采样和粒子贴图，可单独复制，不需要本地服务器。
3. 若浏览器拦截 `file://` 的指针锁定，按住鼠标左键拖动即可转向。

本地构建后的等价文件是 `dist/末日囤货.html`。

### 方式 B · 克隆仓库并用 Vite 开发

```sh
git clone https://github.com/yuezehan49-dot/cold-front-1402.git
cd cold-front-1402
npm ci
npm run dev
```

浏览器打开终端给出的地址，默认是 [http://127.0.0.1:5173/](http://127.0.0.1:5173/)。开发服务器从 `public/` 读取模型、音频和粒子。

### 方式 C · 构建后本地静态预览

```sh
npm ci
npm run build
npm run preview
```

`npm run build` 会写出常规站点，并额外生成单文件 `dist/末日囤货.html`。`npm run preview` 默认监听 `127.0.0.1`。

也可以把 `dist/` 交给任意静态服务器，例如：

```sh
npx --yes serve dist
```

### 方式 D · Mac 桌面版

```sh
npm ci
npm run desktop
```

脚本会先构建网页，再编译 `release/末日囤货.app`。应用内置全部资源，使用本地临时签名，未做 Apple 公证。`Control + Command + F` 全屏，`Esc` 暂停，`Command + Q` 退出。

### 操作速查

| 按键 | 作用 |
| --- | --- |
| W / A / S / D | 移动 |
| 鼠标 | 环顾。未锁定指针时，按住左键拖动 |
| F | 拾取、调查、进出监控、装电芯、合闸、撤离、重试、确认多数面板 |
| T | 仅超市：立刻结束囤货并转场 |
| J | 打开或收起手记 |
| Q | 第一幕：接听来电。B1：若改装了强光电容则震慑一次。北岸：闪光 |
| G | 答复来电后前往 B1；第一幕结局页进入北岸 |
| B | 安全屋打开货架整备 |
| K | 打开或收起便携工坊 |
| 左键 / 右键或 Z | 轻击 / 重击（B1 追逐阶段与北岸） |
| Shift | 地下仓与北岸冲刺 |
| C | 北岸轻走 |
| R | 安全屋：重开本局。北岸：投空罐。终章面板：回标题 |
| 空格 | 监控放大门贴；北岸近身推挡；图鉴切换动作 |
| H / X / V | 北岸：进食回体力 / 热饮回温 / 脉冲扫描 |
| L | 北岸手记中查看信件与残卷 |
| 1–6 | 结局、供电、电台、工坊与部分解谜选项 |
| M | 静音 |
| Esc | 暂停 |

---

## 5. 功能排期

对照当前 `main` 源码与 2.0.0 行为整理。**Done** 表示仓库里已经可玩或可运行；**Todo** 表示代码和现有 README 都明确尚未提供。

| 模块 | 状态 | 说明 |
| --- | --- | --- |
| 90 秒超市囤货、无限空间、价签估值 | Done | `SceneSupermarket.js`、`Supplies`、`items` 五种商品 |
| 安全屋三项互动、监控放大取证 | Done | 防盗门、冰可乐、楼道监控；空格放大才写入调拨单 |
| 短波电台三频段与预警脉冲 | Done | 对准「1402 短波电台」；预警使货梯供电 +3 秒 |
| 货架整备三选一 | Done | 消耗 2 件物资：护板 / 电池 / 强光电容 |
| 第七夜双路来电 | Done | 副闸延迟 5 秒，或接通录音柜取原带 |
| B1 合闸、限时撤离、三种第一幕结局 | Done | 独守 / 接力 / 回声 |
| 第八天安全屋与北岸入口 | Done | 结局页按 G，或看向空处按 F |
| 北岸五站、五封信、五份残卷 | Done | 医务点、南街、供热站、广播塔、总站 |
| 北岸三种终章结局与完整回响 | Done | 最后一班车 / 多一节春天 / 灯塔仍在；信与残卷收齐触发附加文本 |
| 第二幕单槽自动存档 | Done | 网页 `localStorage['cold-front.north.17']`；Mac `UserDefaults` 键 `northLine17` |
| 近战、九种工坊组合、区域掉落去重 | Done | `Melee.js`、`Arsenal.js` |
| 八种感染者、图鉴、空间化叫声 | Done | `InfectedRoles.js`、`FieldGuide.js`、`Growls.js` |
| 单文件离线 HTML 与 Mac 桌面壳 | Done | `vite.config.js`、`macOS/` |
| 34 项自动测试 | Done | `npm test` |
| 第一幕跨会话存档 | Todo | 第一幕进度只留在本局；R 或关闭页面即清空 |
| 存档备份与跨版本恢复工具 | Todo | 现有恢复只校验当前北岸槽位结构 |
| 低配置机型的系统性能测试报告 | Todo | 运行时有自适应分辨率，但仓库未附独立性能基准 |
| 联机合作 | Todo | 无网络对战或同步接口 |
| 云同步 | Todo | 存档只写本机 |
| 手机触屏操作 | Todo | 标题页与 HUD 均按键鼠提示 |

建议下一轮仍以现有代码边界为准：先补存档导出，再考虑平台扩展。

---

## 6. 生成结果示例

下列数据全部来自当前模块的真实导出或本地实机 HUD，可用文中命令复现。

### 6.1 工坊配方

```sh
node --input-type=module -e "import {blueprint} from './Arsenal.js'; console.log(blueprint(7))"
```

`blueprint(7)` 对应道钉重锤 + 配重环：

```json
{
  "id": 7,
  "head": 1,
  "grip": 2,
  "name": "道钉重锤",
  "tip": "破防重击，击退更远",
  "damage": 76,
  "reach": 2.08,
  "duration": 1.0416,
  "dot": 0.68,
  "limit": 1,
  "cost": 5
}
```

九种组合的伤害 / 触及 / 挥击秒数 / 首次制作零件：

| id | 组合 | 伤害 | 距离 | 挥击 | 零件 |
| ---: | --- | ---: | ---: | ---: | ---: |
| 0 | 包铁短棍 + 帆布握把 | 31 | 1.96 m | 0.425 s | 2 |
| 1 | 道钉重锤 + 帆布握把 | 61 | 2.08 m | 0.791 s | 4 |
| 2 | 长柄钩刃 + 帆布握把 | 39 | 2.56 m | 0.663 s | 4 |
| 3 | 包铁短棍 + 延长柄 | 31 | 2.32 m | 0.500 s | 3 |
| 4 | 道钉重锤 + 延长柄 | 61 | 2.44 m | 0.930 s | 5 |
| 5 | 长柄钩刃 + 延长柄 | 39 | 2.92 m | 0.780 s | 5 |
| 6 | 包铁短棍 + 配重环 | 46 | 1.96 m | 0.560 s | 3 |
| 7 | 道钉重锤 + 配重环 | 76 | 2.08 m | 1.042 s | 5 |
| 8 | 长柄钩刃 + 配重环 | 54 | 2.56 m | 0.874 s | 5 |

开局自带配方 0 与 5 个零件。已掌握的配方再次装备不扣零件。同一区域同一敌人槽位首次击倒 +2 零件。

### 6.2 库存与独立开局 HUD

商品单价写在 `DecalTextureFactory.js` 的 `items`：泡面 49.9、大米 52.8、饮水 19.9、花生油 89.9、午餐肉 15.9。

标题页直接进入「北岸来信」时，代码执行 `stock.store('water', 12)`，因此实机 HUD 显示 **12 件 / ¥238.8**，与截图一致。

直达第七夜时库存为 0。B1 入口两侧托盘在追逐阶段可各收 6 件，测试里空手凑齐 12 件后的估值为 418.8。

### 6.3 第一幕结局文本

`Story.js` 的 `endings`：

| 键 | 名称 | 标题 | 必要条件 |
| --- | --- | --- | --- |
| `alone` | 独守 | 门里，只有我 | 活着回到货梯，选 1 |
| `relay` | 接力 | 十二楼的灯亮了 | 急救箱 + 至少 12 件物资，选 2，扣除最早的 12 件 |
| `voice` | 回声 | 这次，让她把话说完 | 接力条件 + 留底联 + 调拨单 + 原带，选 3 |

「回声」结局第一句是全楼广播里的小满：「遥遥姐，开门以前，要先看猫眼！你又忘啦？」

### 6.4 第二幕存档样例

新开北岸、结局继承为「接力」、库存为 12 箱泡面 + 8 箱饮水时，`NorthLine.save()` 得到：

```json
{
  "leg": 0,
  "step": 0,
  "letters": [],
  "archives": [],
  "opening": "接力",
  "heat": false,
  "gave": false,
  "kit": { "parts": 5, "selected": 0, "owned": 1, "salvage": 0 },
  "lots": [
    { "amount": 12, "cents": 4990 },
    { "amount": 8, "cents": 1990 }
  ]
}
```

`NorthLine.restore` 会拒绝损坏 JSON、越界站点、重复信件和非法库存。读档后从当前区域入口恢复任务、选择和库存；体力与追击重置。

### 6.5 北岸终章面板

终章 `NorthPanel.finish` 会写出类似下面的状态行（数字随本局变化）：

```text
第七夜 · 接力　 /　收信 5 / 5　 /　残卷 5 / 5　 /　剩余物资 N 件
```

三种标题来自 `results`：`最后一班车`、`多一节春天`、`灯塔仍在`。若 `letters` 与 `archives` 都收齐 5 份，面板追加「第六点十三分 · 完整回响」。

五站气温与供电密码（医务点用数字顺序，其后四站改由仪器完成）：

| 天 | 地点 | 气温 | 医务点密码 / 仪器 |
| ---: | --- | ---: | --- |
| 8 | 十二楼医务点 | −14°C | `231`（窗 / 暖 / 床） |
| 9 | 封锁的南街 | −32°C | 调频 103.2 → 87.6 → 91.4 |
| 10 | 滨江供热站 | +3°C | 指针锁定 68 / 29 / 54 |
| 12 | 北岸广播塔 | −39°C | 短长短节奏三组 |
| 14 | 北岸总站 | −21°C | 桥面千斤顶 `2 → 1 → 1 → 3` |

---

## 7. 核心流程

```mermaid
flowchart TD
  title[标题页] --> store[惠万家 90 秒囤货]
  title --> skip1[直达第七夜]
  title --> skip2[独立开始北岸来信]
  title --> guide[感染者图鉴]
  store --> home[第三天 1402 安全屋]
  home --> prep[加固 / 可乐 / 监控取证]
  prep --> pack[可选: 货架整备]
  pack --> night[第七夜来电]
  night --> gate[副闸: 感染者晚 5 秒]
  night --> tape[录音柜: B1 还原原带]
  skip1 --> depot[B1 取电芯并合闸]
  gate --> depot
  tape --> depot
  depot --> run[限时返回货梯]
  run --> fail[断电或体力耗尽]
  fail --> retry[F 从合闸点重试]
  retry --> run
  run --> choice{货梯三选一}
  choice --> alone[独守]
  choice --> relay[接力: 药 + 12 件]
  choice --> voice[回声: 再加三份证据]
  alone --> day8[第八天 1402]
  relay --> day8
  voice --> day8
  day8 --> north[北岸来信]
  skip2 --> north
  north --> s1[医务点]
  s1 --> s2[南街]
  s2 --> s3[供热站]
  s3 --> s4[广播塔]
  s4 --> s5[总站守车]
  s5 --> finale{发车方案}
  finale --> e1[最后一班车]
  finale --> e2[多一节春天]
  finale --> e3[灯塔仍在]
```

### 分步说明

1. **囤货与资源分配**  
   开局 90 秒内按 F 收取货堆。件数和估值写入 `Supplies`。可顺路收取值班日志（+4 件饮水）。收满 5 组或按 T / 倒计时结束，进入 1402。安全屋可按 B 用 2 件物资换护板、电池或强光电容。

2. **寒潮夜晚事件决策**  
   三项家中互动完成后进入第七夜。来电阶段必须在「副闸」和「录音柜」中选一路。下到 B1 后按 `2 → 1 → 3` 合闸，供电窗口默认 32 秒，5 组物资 +8 秒，电池整备 +6 秒，预警脉冲 +3 秒。窗口内取药、躲感染者、返回货梯。

3. **第一幕结局判定**  
   货梯内：1 独守（保留全部物资）；2 接力（需急救箱且库存 ≥ 12，扣除 12 件）；3 回声（接力条件加三份证据）。失败可按 F 重试，已收物资和证据保留。

4. **双幕转折**  
   第八天回到安全屋。结局页按 G，或看向空处按 F，进入北岸。库存与第一幕结局名一并交给 `NorthLine`。也可从标题独立开局，此时默认「接力」并配发 12 件饮水。

5. **北岸五站与终章**  
   每站 6 步，含调查、护送、仪器或限时目标。金色点收取信件（+6 件），残卷点收取档案（+3 件并回温）。医务点可选择是否留下 4 件物资；供热站选择给列车解冻或给发射器供电；终站在守住两波追兵后选择发车方案。灯塔结局需要医务点分享物资且收齐 5 封信。

---

## 8. 技术栈

| 层次 | 技术 | 位置 |
| --- | --- | --- |
| 语言与模块 | 浏览器原生 ES Module、无打包运行时依赖以外的框架 | 根目录 `*.js` |
| 3D 渲染 | Three.js 0.171、WebGL 2、ACES、PCF 软阴影、Bloom、接触阴影、FXAA | `Rendering.js`、`ContactGrade.js`、`SurfaceLab.js` |
| 场景 | 程序化几何 + 本地 GLB 摆放 | `SceneSupermarket.js`、`SceneSafehouse.js`、`SceneDepot.js`、`SceneNorth.js`、`World.js` |
| 角色 | Meshopt 压缩骨骼 GLB、扫描头模修形、程序化服装 | `HallActors.js`、`Infected*.js`、`ScannedHead.js`、`Watcher.js` |
| 音频 | Web Audio、本地 Foley 采样、程序化枪声替代与六类叫声 | `AudioManager.js`、`Footsteps.js`、`Growls.js`、`public/audio/foley.wav` |
| 界面 | HTML 覆盖层 + CSS，Canvas 绘制标题与价签贴花 | `index.html`、`style.css`、`Title.js`、`StoryPanel.js`、`DepotHUD.js`、`NorthPanel.js` |
| 资源装载 | 开发期 `fetch`/`GLTFLoader`；离线版 Base64 内嵌 | `AssetRegistry.js`、`Embedded.js`、`ModelFiles.js` |
| 构建 | Vite 7、自定义 `offline-edition` 插件 | `vite.config.js` |
| 桌面 | Swift、AppKit、WKWebView | `macOS/Main.swift`、`macOS/build.sh` |
| 测试 | Node.js 内置 test runner | `tests/*.test.js` |
| 模型工具 | Node 脚本重建感染者与简化道具 | `tools/infected/` |

没有后端服务，也没有游戏用 HTTP API。第二幕进度只写浏览器本地存储或 Mac 应用偏好。

---

## 9. 项目结构

```text
cold-front-1402/
├── index.html                 # 标题、HUD、手记、暂停与画布
├── style.css                  # 覆盖层与结局排版
├── main.js                    # 状态机、输入、转场、存档读写
├── Rendering.js               # WebGL 渲染与后处理
├── World.js                   # 几何、材质、碰撞与批量实例
├── AssetRegistry.js           # GLB 装载、失败回退、按包围盒摆放
├── ModelFiles.js              # 44 个运行时模型与 3 张粒子图登记
├── Embedded.js                # 离线版 Base64 资源解码
├── AudioManager.js            # 混音、脚步、环境与交互音
├── ParticleSystem.js          # 飘雪、蒸汽、收取粒子
├── Title.js                   # 标题四字与「重生」印
├── DecalTextureFactory.js     # 价签、单据与商品目录
├── SceneSupermarket.js        # 第一幕超市
├── SceneSafehouse.js          # 1402 安全屋与监控入口
├── SceneDepot.js              # B1 应急仓
├── SceneNorth.js              # 北岸场景、投罐、闪光、扫描
├── Story.js                   # 第一幕证据、路线、结局
├── StoryPanel.js              # 手记、来电、磁带、整备、尾声
├── Rescue.js                  # 库存账本与 B1 撤离状态机
├── DepotArt.js / DepotEffects.js / DepotHUD.js
├── NorthLine.js               # 五站剧情状态与存档
├── NorthArt.js / NorthPanel.js / Assignments.js
├── FieldOperation.js          # 调频、锁阀、敲击、桥面仪器
├── Instruments.js             # 北岸仪器面板
├── Arsenal.js / Melee.js / WeaponView.js
├── Infected.js / InfectedArt.js / InfectedCostume.js
├── InfectedMotion.js / InfectedRoles.js / InfectedSkin.js
├── HallActors.js / Watcher.js / Pursuit.js / ScannedHead.js
├── Surveillance.js / Tenement.js / Winter*.js / FrozenRoad.js
├── MarketDetails.js / ApartmentDetails.js / Tabletop.js / Food.js
├── SetDressing.js / FloorReflection.js / StormFront.js / PlantRoom.js
├── Fabrication.js / Bulkhead.js / CampPower.js / Growls.js / Footsteps.js
├── FieldGuide.js              # 感染者图鉴
├── vite.config.js             # 常规构建 + 单文件离线版
├── package.json
├── assets/                    # 本 README 使用的 Logo 与实机截图
│   ├── logo.svg
│   ├── logo-light.svg
│   └── screenshot-*.jpg
├── docs/
│   ├── PRD.md                 # 产品需求文档
│   └── logo.svg               # 早期小尺寸标志，页面图标仍用 index.html 内的警告三角
├── public/
│   ├── models/                # 运行时 GLB 与 CREDITS.txt
│   ├── audio/foley.wav
│   └── particles/             # Kenney 烟雾、闪光、火星
├── art/                       # 脚步切片表、道具源模型、旧版感染者
├── tools/infected/            # 头模修形与道具简化脚本
├── macOS/                     # 桌面壳、图标、自检脚本
├── tests/                     # 34 项 Node 测试
├── previews/                  # 历史实机对比页与截图
├── 剧情/                      # 两幕剧本与剧情截图
├── CHANGELOG.md
├── LICENSE
└── README.md
```

`dist/`、`release/`、`node_modules/` 由构建生成，已被 `.gitignore` 排除。

---

## 10. 接口方式

本作没有对外 HTTP API。模块之间用 ES 导出交换状态。下面只记录代码里真实存在的结构。

### 10.1 运行状态

`main.js` 的 `state` 取值包括：`intro`、`store`、`cut`、`room`、`passage`、`depot`、`travel`、`north`、`guide`。`paused` 为真时停止推进。指针锁定丢失、窗口失焦或页面隐藏会进入暂停。

### 10.2 库存 `Supplies`

```js
{
  lots: [{ amount: 12, cents: 4990 }], // cents 为单价的分
  total: 12,
  value: 598.8
}
```

- `store(kind, amount)` 按 `items[kind][3]` 计价。
- `spend(amount)` 按收取顺序扣减。
- `donate()` 固定花费 12 件，供第一幕援助结局使用。
- 电芯、急救箱、证据不进入可交易库存。

### 10.3 第一幕 `Story` 与 `Rescue`

`Story` 关键字段：`groups`、`kit`（0 未选 / 1 护板 / 2 电池 / 3 强光）、`route`（`gate` 或 `archive`）、`tape`、`ending`、`direct`、`radioScanned`、`radioAlert`。

`Rescue.stage`：`search` → `connect` → `switch` → `run` → `choice` / `down` → `done`。合闸顺序常量 `sequence = [1, 0, 2]`，对应手柄 2、1、3。默认撤离窗口 `escapeWindow = 32`。

### 10.4 第二幕存档

网页键名：`cold-front.north.17`。  
Mac 注入：`window.northSave`，回写消息 `saveNorth:<json>`，偏好键 `northLine17`。

保存字段：`leg`、`step`、`letters`、`archives`、`opening`、`heat`、`gave`、`kit`、`lots`。  
`opening` 只能是 `独守`、`接力`、`回声`。完成任务、收信、进食、制作武器后尝试写入。浏览器禁用存储时，手记提示本次可能无法保存。

第一幕没有对应存档槽。安全屋按 R 会 `location.reload()`，清空本局。

### 10.5 键鼠与桌面宿主

网页监听 `keydown` / `keyup` / `mousemove` / 指针锁定。Mac 壳通过 `window.desktopKey`、`desktopMove`、`desktopPause` 把实体键转成同样的 `KeyboardEvent.code`。

图鉴：左右方向或按钮切换，1–8 直选，拖动旋转，滚轮缩放。

### 10.6 外部资源加载

开发与常规构建：

- 模型：`./models/<file>.glb`，实际文件在 `public/models/`
- 音频：`./audio/foley.wav`
- 粒子：`./particles/{smoke_05,flare_01,spark_04}.png`

离线单文件：构建时把上述字节写成 `<script type="application/octet-stream" id="glb-…">` 等节点，运行时由 `decodeEmbedded` 还原。某个装饰模型失败时，有程序化替代的会回退，其余装饰跳过。

替换模型时，把自包含 GLB 放进 `public/models/`，在 `ModelFiles.js` 登记，并更新 `CREDITS.txt`。角色需保留 `Idle`、`Walk`、`Attack`、`Scream` 动画名。

### 10.7 可在 Node 中直接调用的规则函数

这些导出不依赖 DOM，测试也是这样跑的：

```sh
node --input-type=module -e "import {blueprint} from './Arsenal.js'; console.log(blueprint(0))"
node --input-type=module -e "import {NorthLine} from './NorthLine.js'; import {Supplies} from './Rescue.js'; console.log(new NorthLine(new Supplies()).save())"
```

---

## 11. 测试方式

### 11.1 自动测试

```sh
npm ci
npm test
```

当前套件共 **34** 项，覆盖：

- GLB 自包含封装与 Meshopt 角色
- 货堆合批、雪地车辙
- 合闸顺序、撤离失败重试、捐赠 FIFO
- 第一幕三结局条件组合
- 北岸五站逐步存档恢复、损坏存档拒绝
- 九种武器、近战遮挡、终站两波追兵
- 脚步采样切片与六类叫声

语法抽查：

```sh
node --check main.js
node --check NorthLine.js
node --check vite.config.js
```

构建单文件：

```sh
npm run build
test -f dist/末日囤货.html
```

### 11.2 无头浏览器加载校验

先 `npm run dev`，再用支持 WebGL 2 的 Chrome 打开 `http://127.0.0.1:5173/`。页面应出现标题「末日囤货」，加载结束后「开始囤货」可点。控制台不应出现 `场景加载失败`。画布节点 `#viewport` 在模型载入后会带有 `data-models` 列表。

本仓库整理文档时，已用无头 Chrome 实际打开本地开发页，完成标题、超市、手记、安全屋、B1、北岸简报、医务点、工坊和图鉴截图，页面能够进入可玩状态。

### 11.3 手工验收清单

**第一幕**

1. 开始囤货后倒计时从 00:01:30 递减，F 能增加件数与估值。
2. 按 T 或等到 0，进入 1402，气温显示 −48°C。
3. 任意顺序完成钢门、可乐、监控；监控中空格放大后手记出现调拨单。
4. 三项完成后出现来电。选录音柜则 B1 能听到播出带 / 母带。
5. 合闸顺序错误会跳闸，已取电芯保留。
6. 限时内回梯。缺药或不足 12 件时，援助选项锁定，独守仍可用。
7. 结局页能看到对应标题；按 G 进入北岸。

**第二幕**

1. 独立开局库存为 12 件、估值 238.8，站点为十二楼医务点。
2. J 打开手记，L 查看信件。V 能报出残卷 / 信件 / 火桶 / 威胁距离。
3. K 打开工坊，制作后零件减少，再次装备同一配方不重复扣费。
4. 完成一站后刷新页面，标题出现「继续北岸来信」，进度回到该站入口。
5. 终站守住两波后才能选择发车。未分享物资或未收齐五封信时，「留守灯塔」不可用。

**图鉴与桌面（可选）**

1. 标题进入图鉴，1–8 能切换八名角色。
2. Mac 上 `npm run check:desktop` 会启动应用内自检；该命令需要已生成的 `release/末日囤货.app`，Linux 环境无法执行。

### 11.4 本次文档整理时实际跑通的命令

```text
npm test                  → 34 passed, 0 failed
npm run dev               → http://127.0.0.1:5173/ 返回 200
无头 Chrome 打开开发页     → 标题可进入，双幕场景与工坊可截图
```

---

## 许可

原创代码与文档按 [MIT](LICENSE) 发布。第三方模型、扫描、粒子和采样的作者与许可，以 [public/models/CREDITS.txt](public/models/CREDITS.txt) 为准。Lee Perry-Smith 头模许可见 [tools/infected/LeePerrySmith_License.txt](tools/infected/LeePerrySmith_License.txt)。
