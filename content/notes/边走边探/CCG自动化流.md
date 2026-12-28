---
tags:
  - AI
date: 2026/1/14
---
## 30 秒了解

CCG = **Claude Code** (主导编排) + **Codex CLI** (后端原型) + **Gemini CLI** (前端原型)

**核心理念**：让 Claude 专注于编排决策，把具体代码生成交给专业模型

- 前端任务 → Gemini（擅长 UI/CSS/组件）
- 后端任务 → Codex（擅长逻辑/算法/调试）
- 全栈整合 → Claude（编排决策、质量把控）

==**一句话介绍**：Claude Code 编排 Codex + Gemini 三 CLI 协作，固定路由前端→Gemini、后端→Codex，支持多模型并行工作流，一键安装极简配置。==
## 前提需要：
### 1、安装 **Claude CLI、Codex CLI、Gemini CLI**
```
npm i -g @anthropic-ai/claude-code@latest
npm i -g @openai/codex@latest
npm i -g @google/gemini-cli@latest
```
**验证安装：**
```
# 在命令台输入以下指令，每条指令代表单独的 cli， 输入/exit 退出 claude codex gemini
```
### 2、安装 **cc-switch** (统一管理 Claude Code、Codex 与 Gemini CLI 的供应商配置、MCP 服务器、Skills 扩展和系统提示词。)
[传送门](https://github.com/farion1231/cc-switch/releases/latest)

### 3、安装 **ccg-overflow** [项目地址](https://github.com/fengshao1227/ccg-workflow)

 一键安装
```
npx ccg-workflow
```
安装流程：
1. 选择 “初始化工作流”
2. 配置 ace-tool MCP（可选，可跳过）
3. 自动安装 16 个命令
4. 重启终端生效
