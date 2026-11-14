# 弾幕 · STARFALL

一个东方 Project 风格的竖屏弹幕 STG（射击游戏）。**零依赖、零素材**：机体、敌机、弹幕、法阵、音效和 BGM 全部由代码实时生成，整个游戏就是几个 `.js` 文件，扔到任何静态托管上就能玩。

![标题](docs/01-title.png)
![弹幕](docs/02-wave.png)
![BOSS](docs/03-boss.png)

## 玩法

| 操作 | 键盘 | 手机 |
| --- | --- | --- |
| 移动 | 方向键 / WASD | 拖拽屏幕任意位置 |
| 射击 | Z / J / 空格（按住） | 自动 |
| 低速 + 显示判定点 | Shift / K | — |
| 炸弹 | X / L | 右下角按钮 |
| 暂停 | P / Esc | 右上角按钮 |
| 静音 | M | 右上角按钮 |

- 机体中央那颗**红点才是判定点**，机体本身不挨打。
- 子弹擦过判定点周围会累计 **GRAZE**（擦弹）加分。
- 3 条命、3 颗炸弹；吃完 BOMB 全屏清弹，并对 BOSS 造成固定伤害。
- 四波杂鱼之后是 BOSS，BOSS 血量每掉三分之一换一套弹幕（共三阶段）。

## 跑起来

ES module 必须走 HTTP，**直接双击 `index.html` 打不开**（浏览器会拦 `file://` 的模块加载）。

```bash
cd danmaku
npm start          # 起一个零依赖静态服务器，默认 http://127.0.0.1:5173
# 或者最省事：
python3 -m http.server 5173
```

手机和电脑在同一局域网时，用手机浏览器打开 `http://<电脑IP>:5173` 就能玩。

### 服务器状态

```bash
npm run status   # 发一个真实请求，告诉你 200 还是连不上，附 pid
npm run stop     # 按 .server.pid 停掉，不用 pkill
```

`ps` / `ss` 在某些容器或 proot 环境里是残的（拿不到开机时间、没有 netstat），所以这两个命令刻意不依赖它们：**能查到的唯一标准就是端口有没有人应答**。

### 部署到静态托管

整个目录就是产物，没有构建步骤：

- **GitHub Pages**：推到仓库 → Settings → Pages → 选分支根目录。
- **Cloudflare Pages / Vercel / Netlify**：直接拖文件夹上去，构建命令留空。
- **自己的服务器**：nginx 指到目录即可，注意 `.js` 的 MIME 要是 `text/javascript`。

## 目录

```
index.html          页面外壳 + 全屏/禁滑动的 CSS
src/main.js         入口：自适应尺寸、固定 60Hz 主循环、状态机
src/game.js         世界逻辑：玩家/敌机/子弹/道具/碰撞/关卡导演（不碰 DOM）
src/patterns.js     弹幕图案库：环形、自机狙、扇形、螺旋、BOSS 三阶段
src/render.js       全部绘制：辉光弹幕、法阵、HUD、标题/暂停/结算
src/input.js        键盘 + 触摸拖拽 + 屏幕按钮
src/audio.js        Web Audio 现场合成音效 + 4 小节芯片 BGM
tools/serve.mjs     零依赖静态服务器
tools/smoke.mjs     Node 冒烟测试（空跑一整局）
```

## 想改什么

**加一种弹幕**：在 `src/patterns.js` 写一个函数，注册进 `PATTERNS`：

```js
myPattern: (w, e) => {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + e.t;
    w.spawnBullet(e.x, e.y, Math.cos(a) * 140, Math.sin(a) * 140, {
      color: COLORS.mint, r: 5, shape: 'orb',
    });
  }
},
```

**加一波敌人**：`src/game.js` 顶部的 `WAVES` 数组，加一行就会在 BOSS 前多打一波。

```js
{ name: 'WAVE 5', dur: 12, every: 0.6, hp: 90, pattern: 'myPattern', rate: 1.1, speed: 48 },
```

**调难度**：`PLAYER_SPEED`、`HIT_R`（判定点半径）、`GRAZE_R`、`SHOT_RATE`、`WAVES[].hp`、`BOSS_HP`。

**换配色**：`src/patterns.js` 的 `COLORS`；背景和 UI 的色在 `src/render.js`。

**加立绘 / 音效文件**：现在是刻意零素材。要加的话把文件放 `public/` 之类，用 `new Image()` 预加载再 `drawImage`，注意别把首屏体积撑大。

## 测试

```bash
npm test
```

在 Node 里把整局空跑一遍：无敌模式要能打完 BOSS 进结算、站桩要被弹幕打死、躲弹模式要活得久。改完逻辑先跑它，比在浏览器里手测快得多。

## 已知限制

- 没有存档后端，最高分只存 `localStorage`。
- 只有一关（4 波 + BOSS），通了就循环重开。
- 手机上如果用很老的浏览器（不支持 ES module / Web Audio），会白屏或没声音。
- 帧率掉到 30 以下时弹幕会变慢（固定步长补偿上限 5 步），不会穿模。
