# 个人主页 / 博客

Hugo 生成的静态站：首页、文章列表、一个弹幕小游戏。构建产物是纯 HTML / CSS / JS，运行时没有框架、没有外部依赖。

- **线上**：<https://ayayaneru.github.io/>
- **本地预览**：双击 `preview.cmd` 启动服务，再打开 <http://localhost:8080/>
- **发布**：push 到 `main`，GitHub Actions 自动构建并部署

---

## 一、技术栈

- **Hugo 0.169.0（extended）**：只做构建，不用主题，布局全部自己写
- 原生 CSS，无预处理器、无 Tailwind
- 无前端框架、无 `node_modules`、无 npm 依赖
- 弹幕游戏是独立的 Canvas / ES module 项目，原样放在 `static/game/danmaku/`，由 `/game/` 页面用 iframe 嵌入

---

## 二、目录结构

```
personal-site/
├── hugo.toml                 站点配置：名字、简介、链接、RSS
├── frontmatter.json          VS Code 写作面板的配置（内容类型、图片目录）
├── content/
│   ├── _index.md             首页「关于」里的正文
│   ├── koyomi.md             项目页 /koyomi/
│   ├── game.md               游戏页 /game/
│   └── posts/
│       ├── _index.md         文章列表页 /posts/
│       └── *.md              文章正文
│
├── layouts/
│   ├── baseof.html           全站骨架
│   ├── home.html             首页
│   ├── page.html             文章页
│   ├── section.html          列表页
│   ├── koyomi.html           项目页布局（手机框 iframe）
│   ├── game.html             游戏页布局（3:5 iframe）
│   ├── 404.html              404
│   ├── robots.txt            /robots.txt
│   └── _partials/
│       ├── head.html         title / description / OG / canonical
│       └── header.html       页头导航
│
├── static/                   原样复制到站点根目录
│   ├── assets/
│   │   ├── style.css         全站样式，配色在 :root
│   │   ├── hero-pixel.js     首页像素猫
│   │   └── koyomi-*.png      Koyomi 截图
│   ├── game/
│   │   └── danmaku/          弹幕游戏（独立子项目，/game/ 用 iframe 嵌它）
│   ├── koyomi/app/           Koyomi 构建产物（复制进来，勿手改）
│   └── favicon.svg
│
├── archetypes/posts.md       新文章模板
├── .github/workflows/deploy.yml
├── .tools/hugo.exe           本地 Hugo，不进仓库
├── preview.cmd               双击本地预览
└── .gitignore
```

---

## 三、发一篇文章

两种写法，效果一样，选顺手的。

### 方式 A：Front Matter 面板（推荐）

1. 用 VS Code 打开 **`personal-site` 这个文件夹本身**（不是上一级 `开发/`），否则扩展找不到 `frontmatter.json`。
   扩展 ID：`eliostruyf.vscode-front-matter`（市场里搜 Front Matter，作者 Elio Struyf）。
2. 左侧活动栏点 Front Matter 图标 → **Open Dashboard**。
3. 点 **Create content** → 选「文章」，填标题、日期（默认当前时间）、摘要、草稿。
4. 在下方 Markdown 区域写正文，保存。
5. 图片直接粘贴进正文：会自动存到 `static/assets/`，并插入 `/assets/...` 路径。

配置在根目录 `frontmatter.json`；`.frontmatter/` 是扩展的本地数据库，已 gitignore。

> 装完扩展如果侧边栏没有图标，按 `Ctrl+Shift+P` → `Developer: Reload Window` 重载一次。

### 方式 B：手写 md

**一个文件就够了**，不用改清单。

1. 新建 `content/posts/2026-11-10-hello.md`（也可以用命令生成）：

   ```bash
   .tools\hugo.exe new content posts/2026-11-10-hello.md
   ```

2. 顶部写：

   ```yaml
   ---
   title: 文章标题
   date: 2026-11-10T20:00:00+08:00
   description: 一句话摘要，显示在列表和搜索结果里
   draft: false
   ---
   ```

3. 正文用普通 Markdown 写，保存后本地预览会自动刷新。
4. `git push` 到 `main`，Actions 自动发布。

**不再需要在第二个文件里登记标题和日期**，列表按 `date` 自动排序。

- 文件名不再强制带日期，但建议保留 `日期-短名`，方便排序。
- 想暂时不发布：`draft: true`。本地能看到，线上不生成。
- 文章 URL 由文件名决定：`/posts/2026-11-10-hello/`。

---

## 四、改站点信息

| 想改什么 | 改哪里 |
| --- | --- |
| 名字、简介、GitHub/邮箱链接 | `hugo.toml` 的 `[params]` |
| 首页「关于」的正文 | `content/_index.md` |
| 页头导航、页脚 | `layouts/_partials/header.html`、`layouts/baseof.html` |
| 配色、字体、宽度 | `static/assets/style.css` 顶部 `:root` |
| 文章页结构 | `layouts/page.html` |

深色模式在 `style.css` 的 `@media (prefers-color-scheme: dark)` 里，跟随系统，没有手动开关。

---

## 五、本地预览

双击 **`preview.cmd`** 启动本地服务，然后在浏览器打开 <http://localhost:8080/>，按 `Ctrl+C` 停止。

脚本不会自己弹浏览器标签页——服务还没起来就打开只会看到空白页。`preview.cmd` 必须是 **纯 ASCII + CRLF** 的 bat 文件：写中文注释并保存成 UTF-8/LF 会被 `cmd.exe` 拆成一堆不存在的命令。

手工启动：

```bash
.tools\hugo.exe server --port 8080 --buildDrafts
```

- `--buildDrafts` 让 `draft: true` 的文章也能在本地看到。
- **换电脑要重新下载 Hugo**：去 <https://github.com/gohugoio/hugo/releases> 选
  `hugo_extended_*_windows-amd64.zip`，解压后把 `hugo.exe` 放进 `.tools/`。
- 改了模板没生效，先 Ctrl+C 重启；Hugo 偶尔会缓存。

> 旧的 `node serve.js` 已经删掉，现在所有页面都由 Hugo 生成，不再有运行时 `fetch .md`。

---

## 六、部署

- 仓库：`Ayayaneru.github.io`（public）
- 仓库 Settings → Pages → Source 选 **GitHub Actions**
- 推送到 `main` 后，`.github/workflows/deploy.yml` 会：装 Hugo → `hugo --minify --gc` → 上传 `public/` → 部署
- 构建失败不会影响线上旧版本，去 Actions 页面看日志
- 工作流里的 `HUGO_VERSION` 要和本地 `.tools` 的版本一致；升级时两边一起改

**自定义域名**：Pages 设置里添加域名 → 域名商加 CNAME。代码不用改。国内访问要快必须备案。

---

## 七、搜索与订阅

旧版是浏览器里渲染正文，爬虫看到的是空壳；现在每篇文章在构建时就生成了完整 HTML。

- 每页 `<head>` 里有 `title`、`description`、`canonical`、Open Graph、Twitter Card、Schema 结构化数据
- 自动生成 `/sitemap.xml`、`/feed.xml`、`/robots.txt`
- 文章页 URL 是稳定的 `/posts/<文件名>/`，不再依赖 `?p=` 参数

验证方法（部署后）：

```bash
curl -s https://ayayaneru.github.io/posts/2026-11-09-static-first/ | grep -o "<title>.*</title>"
curl -s https://ayayaneru.github.io/sitemap.xml | head
```

---

## 八、游戏与项目

| 地址 | 内容 |
| --- | --- |
| `/game/` | 游戏页（`content/game.md` + `layouts/game.html`），正文里用 3:5 的 iframe 嵌 `/game/danmaku/` |
| `/game/danmaku/` | 弹幕 STG 本体（`static/game/danmaku/`），原样复制的静态文件 |

`/game/` 是 Hugo 页面，标题、导航、OG 都走模板；游戏本身是独立静态文件，**改游戏不用碰 Hugo**。iframe 里 `window.innerWidth/Height` 就是框的尺寸，所以游戏的自适应缩放不用改一行代码。

原来的贪吃蛇（`static/game/index.html` + `static/assets/game.js`）已删除，备份在 `开发/personal-site-backup-20261109.zip`。

弹幕子项目自带开发服务器：

```bash
cd static/game/danmaku
npm start        # http://127.0.0.1:5173
npm test         # Node 里空跑一整局
```

### Koyomi 在线演示

- 页面：`/koyomi/`，导航里的「项目」
- demo：`/koyomi/app/`，是 `Koyomi/koyomi-web` 构建出来的 `dist/` **原样复制**
- **不要手改 `static/koyomi/app/`**，下次同步会整个覆盖

同步最新构建：

```bash
cd ../Koyomi/koyomi-web
npm run build

cd ../../personal-site
rm -rf static/koyomi/app
cp -r ../Koyomi/koyomi-web/dist static/koyomi/app
```

Koyomi 网页版本身的限制：

- 数据只在浏览器本地（IndexedDB），换设备或清缓存就没了
- AI 对话需要填一个允许浏览器跨域的接口地址；静态托管没有 Vite 代理
- 本地提醒只在 Android 包里生效

---

## 九、改代码时的约定

- **配色一律走 CSS 变量**，不要在模板里写死颜色，否则深色模式会崩
- 文章里的图片按站点根写：`![说明](/assets/x.png)`，文件放 `static/assets/`（开头必须有 `/`，否则文章页在 `/posts/xxx/` 下会解析错）
- 不要提交 `public/`、`resources/_gen/`、`.tools/`（`.gitignore` 已处理）
- 改完跑一遍：首页 → 点进文章 → 返回 → `/game/` → `/game/danmaku/`
- `.md` 里可以直接写 HTML（`hugo.toml` 开了 `unsafe = true`）

---

## 十、和旧版的差异

| | 旧版 | 现在 |
| --- | --- | --- |
| 构建 | 无 | Hugo，构建期生成 HTML |
| 正文 | 浏览器 `fetch` markdown + marked | 构建时写进 HTML |
| 发文 | md + `posts.js` 两处登记 | 只写一个 md |
| 文章 URL | `post.html?p=xxx.md` | `/posts/xxx/` |
| 搜索 | 基本为零 | 每篇独立 HTML + sitemap + feed + OG |
| 路由 | 静态文件 | Hugo 生成 |

旧的 `post.html?p=` 链接会 404。如果以后有人反馈旧链接，可以加一个跳转页。

`config.js`、`posts/posts.js`、`assets/app.js`、`assets/post.js`、`assets/vendor/marked.min.js`、`serve.js` 都已删除。

---

## 十一、还可以做什么

- 文章标签/分类（Hugo 的 taxonomy，加几行配置）
- 站内搜索（Pagefind，构建后生成索引）
- 图片压缩（Hugo 的 `image` 处理，`static/` 里的图片不参与，需要移到 `assets/`）
- 国内访问备用线路（同一仓库接 Cloudflare Pages）
