---
title: DSH 插件清单：现在在用的 15 个
date: 2026-11-16T12:58:00+08:00
description: 从上下文压缩到桌面自动化，DeepSeek Harness 里我目前装的 15 个插件，以及哪几个真的天天在用。
---

DSH 的插件比一般的「扩展」管得多：它能注册工具、往系统提示里塞技能、改界面、加命令。装什么，基本决定了这个 agent 能干什么。

我的 profile 在 `~/.dsh/profiles/desktop`，依赖写在 `package.json` 的 `dependencies`，启用列表在同一文件的 `dsh.profile.bundles`。目前 15 个第三方插件，另外 7 个是随 DSH 安装的内核 bundle，不算在「我装的」里。

下面按用途分组，每段只写它做什么，以及我实际用不用。

## 上下文与记忆

**billion-context** · 0.1.214

把历史对话压成摘要，需要时再展开。这个站改版那几天大概压掉了十万 token 以上的工具输出，压缩后的摘要里仍然留着文件路径、行号和结论，所以隔一天还能接着改。工具是 compress、decompress、search_context 和 acp_status，长会话里我隔一阵就会用一次。

**dsh-context** · 0.84.1

上下文仪表盘，用来回答「这个窗口里到底装了什么、为什么涨得这么快」。和 billion-context 是两个方向：一个管压缩，一个管看清构成。

**hindsight**（@vectorize-io/hindsight-coding-agents）· 0.8.7

长期记忆。后台自动把会话和提交整理成页面，之后用搜索和 reflect 去查。它在我这台机器上目前还是空的，页面列表里写着还在学这个仓库。先装着。

**archive-manager**（@michengai/dsh-archive-manager）· 1.3.6

会话的归档、恢复、收藏和永久删除，外加诊断损坏的会话日志。会话文件坏掉的时候最麻烦，它至少能告诉你坏在哪。

## 联网

**modsearch**（@liustack/modsearch）· 5.10.12

网页搜索、X 搜索和整页抓取，不用注册也不用 key。三个工具：web_search、read_page、x_search。它给的是摘要式结果，要细节还得用 read_page 再抓一次原文。

## 设计

**guizang-design**（dsh-guizang-design）· 0.1.4

一套设计系统加几个技能：网页 PPT、图文卡片、网页排版、去 AI 味。这个站 11 月的改版就是照它的规则做的——纸色和墨色不用纯白纯黑、单一强调色、标题衬线正文无衬线、全文最多两条粗线、表格用三线表。规则写得很具体，照着做比自由发挥稳。

## 桌面与文件

**windows-mcp**（dsh-windows-mcp）· 0.2.10

Windows 桌面自动化：截图、UI Automation、模拟输入、剪贴板、进程。理论上能让 agent 操作真实窗口，我用得不多。

**ops**（dsh-ops）· 0.5.4

原生的文件和 PTC 工具，Windows 上还带 Bash 载荷和 PowerShell 集成。它提供的是 ops_* 这一套：列目录、搜内容、按行读文件、带修订号的安全编辑。工具一多，文件操作走它比走 shell 稳。

## 界面

**better-sidebar**（dsh-better-sidebar）· 0.32.1

侧栏一栏装下文件树、编辑器、改动、任务和侧聊，每个会话独立。

**sidebar-pins** · 0.1.0（本地插件）

记住左侧栏折叠了哪些项，重启后还原。官方侧栏只存在内存里。

**layout-persist**（@lim324/dsh-layout-persist）· 0.1.0

记住左右两栏的宽度。和上面那个是同一类补丁。

**wallpaper-engine**（dsh-plugin-wallpaper-engine）· 1.4.2

把本地的 Wallpaper Engine 壁纸放到聊天窗口后面，Scene 和 Web 实时渲染，Video 直接播，再配一层毛玻璃。要求 Node 22.12 以上和 0.2 内核。好看是真好看，代价是启动和渲染都要吃资源。

**cost-meter**（dsh-cost-meter）· 1.9.64

会话费用、当日花费、历史记录和价格同步。作者内置了 170 多个模型的价格目录，还能查各家 Coding Plan 的额度。我主要看当日花了多少。

**im**（@xmanrui/dsh-im）· 5.10.0

把微信、飞书、企微、钉钉、QQ、Telegram、WhatsApp、Slack、Discord、Matrix 接进来，在聊天软件里直接用 DSH。

**dshmarket** · 1.73.19

插件市场，浏览和安装插件用的。

## 怎么装

大部分在 dshmarket 里点安装。手动的就改 profile 的 `package.json`，把包名写进 `dependencies` 和 `dsh.profile.bundles`，再跑一次安装。

## 装多了的代价

每个插件都要往系统提示里塞技能说明、注册工具名、占一点启动时间。15 个里我天天用的其实只有五六个：ops、billion-context、better-sidebar、guizang-design、modsearch，加上 cost-meter 偶尔看一眼。其余属于装了不亏、但想不起来用。

真正拖慢启动的是要渲染的，比如壁纸引擎。工具类插件占的是上下文，壁纸引擎占的是显卡。
