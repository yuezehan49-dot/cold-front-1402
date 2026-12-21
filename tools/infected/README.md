# 北岸感染者的模型处理

游戏直接加载已生成的八个 `public/models/cast-*.glb` 和共享的 `public/models/dermis.glb`。下表面数只统计原角色本体。素材作者、许可和改动见[发行署名](../../public/models/CREDITS.txt)。

| 角色 | 原始网格 | vinish.dev 动作来源 | 输出 | 本体三角面 |
| --- | --- | --- | --- | ---: |
| 巡线员 | [Mint · Realistic Zombie Man](https://mint.gg/free-3d-models/realistic-zombie-man) | Zombie Walker | cast-line | 19,762 |
| 寻声者 | [Mint · Zombie Woman Character](https://mint.gg/free-3d-models/zombie-woman-character) | Zombie Woman | cast-voice | 19,638 |
| 调度员 | [Mint · Zombie Office Worker](https://mint.gg/free-3d-models/zombie-office-worker) | Zombie Office Worker | cast-office | 16,296 |
| 霜裂者 | vinish.dev | Zombie Runner | cast-frost | 45,152 |
| 破门工 | vinish.dev | Zombie Brute | cast-heavy | 29,344 |
| 鸣哨人 | vinish.dev | Zombie Worker | cast-signal | 44,856 |
| 追迹者 | vinish.dev | Zombie Soldier | cast-hunter | 38,247 |
| 伏地者 | vinish.dev | Zombie Crawler | cast-low | 38,792 |

前三个原始静态网格按 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 发布。[vinish.dev 的 Zombies](https://vinish.dev/free-3d-models/zombies) 页面和原始 GLB 的 asset.copyright 均注明 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。八套成品都包含 vinish.dev 的骨架和动画。再分发时保留署名、链接、许可和改动说明。图鉴、实机图和剧情不使用商业游戏拆包资源。

## 2.0 头部与动作

从 [Three.js r171 的 LeePerrySmith 目录](https://github.com/mrdoob/three.js/tree/r171/examples/models/gltf/LeePerrySmith) 取得 [scan.sha256](scan.sha256) 所列的网格、颜色贴图、切线空间法线贴图与[原许可](LeePerrySmith_License.txt)。Infinite, 3D Head Scan 为 Lee Perry-Smith 作品，基于 www.triplegangers.com，按 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) 发布。保留发行署名和改动说明。

在素材目录运行 `shasum -a 256 -c /项目路径/tools/infected/scan.sha256` 复核输入。回到项目根目录执行 `node tools/infected/sculpt.mjs /素材目录/LeePerrySmith` 会重写 `public/models/dermis.glb`。脚本调整 UV 并嵌入两张 1K 贴图。

运行时 ScannedHead.js 按角色裁切和修形，为巡线员、调度员、破门工、鸣哨人、追迹者、霜裂者、伏地者绑定头部并增加眼、牙和下颌变形。InfectedSkin.js 处理皮肤，InfectedMotion.js 依据移动距离和挥击进度调整四肢、头部与下颌。在图鉴按空格循环动作，追逐中的移动和命中逻辑另由 Watcher.js 和 SceneDepot.js 处理。

InfectedCostume.js 生成头罩、镜框、护具与布带等附件，按关节与材质合并几何体。Melee.js 负责命中与倒地。原始场景道具放在 art/props-source，使用同目录依赖运行 node tools/infected/props.mjs 可重建简化网格。

## 复现八套身体和基础动作

从上述发布页取得原始 GLB，依照 [sources.sha256](sources.sha256) 放进自选源目录的 cast 和 mint 子目录。工具会在写出之前逐个比对文件摘要。换版本后，需重新核算关节索引、姿态与落脚点。以下命令在项目根目录执行，假设输入位于 source-models。

```sh
npm install --prefix tools/infected
node tools/infected/prepare.mjs source-models rebuilt-models
```

前三套依照肩、肘、腕和下肢标记对齐绑定姿态，按拓扑邻域平滑权重并保留权重最大的四根骨骼。调度员去除展示底台。其余五套调整面部轮廓，再做有误差上限的减面。最终保留需要的片段，重采样，压缩为 Meshopt GLB。运行时由 HallActors.js 处理骨骼，InfectedArt.js 处理头灯、面具、污迹和结霜，Watcher.js 将动作时序与攻击状态同步。伏地者使用 Crawl。

将确认过的结果复制进 public/models 后，运行 `npm test` 检查蒙皮、动画包围盒和每站本体面数。运行 `npm run desktop` 和 `npm run check:desktop` 重新打包并验证。网页与桌面共享同一份离线 HTML。
