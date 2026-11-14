---
title: 简单总结一下 opencode go 订阅的 4.1 flash 情况
date: 2026-11-14T21:15:00+08:00
description: 模型本身是完整的，接口能力却被削减了：按 token 计费的部分都能用，server-side tool 全被静默移除。
draft: false
---

$10 一个月的订阅，能拿到的东西比预想的多，少掉的那部分却不会主动告诉你。

## 能用的部分

`deepseek-v4.1-flash` 就是 V4.1-Flash-1017，1M 上下文、384K 输出。文本输入、图片输入、function calling、思考三档（可以关掉）、结构化输出、前缀缓存，全部实测通过。

计费按 token：输入 $0.15、输出 $0.60，峰时翻倍。$10 月费对应 Flash 大约 $100 额度；5 小时窗口内最多用掉 20%，一周 50%，一个月 100%。

## 不能用的部分

所有 server-side tool 都会被静默移除，连报错都没有：联网搜索、深度搜索、读链接、文件解析、`safety_check`、`title`、日期地点注入。

三个协议（chat/completions、responses、anthropic messages）表现一致；把模型换成 gpt、claude、minimax 也一样。

判断标准只有一条：按 token 计价的给，按次、按页、按秒的都不给。

## 使用限制

浏览器网页直连不可行。网关的 OPTIONS 预检返回 404，响应里没有 CORS 头，带 `Authorization` 的 POST 根本发不出去。

能跑通的是 OpenCode CLI、服务端脚本，以及 APK 里走 `CapacitorHttp` 的请求。

## 适合什么

把模型塞进自己已经实现工具循环的 agent 。它只负责生成响应，工具由客户端执行，正好对得上。

需要联网、读文件或语音时，用自己的 DeepSeek key 另外调用独立端点，两套 key 不互通。

## 一句话

这 $10 买的是一大把 token，模型能力本身被裁掉的部分很少；但要指望它替你联网，就不用考虑了。
