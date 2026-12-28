---
title: "Anthropic与OpenAI正面交锋，AI编程战争升级"
date: 2026-04-17
tags:
  - AI
  - Anthropic
  - OpenAI
  - 编程
  - 生命科学
---

## 核心要点

1. **Anthropic 发布 Claude Opus 4.7** - 在编程能力上超越 GPT-5.4，SWE-Bench 得分 64.3%
2. **OpenAI 推出 GPT-Rosalind** - 专门用于生命科学研究，进军药物研发领域
3. **OpenAI 大幅更新 Codex** - 可控制 macOS 应用、生成图像、记忆偏好，直接对标 Claude Code
4. **OpenAI 与 Cerebras 签订 200 亿美元芯片协议** - 减少对 Nvidia 的依赖
5. **Stanford AI Index 报告** - 中美 AI 模型性能差距已基本消失

---

## 1. Anthropic 发布 Claude Opus 4.7：编程能力的新标杆

**来源**: [VentureBeat](https://venturebeat.com/technology/anthropic-releases-claude-opus-4-7-narrowly-retaking-lead-for-most-powerful-generally-available-llm)  
**发布时间**: 2026-04-16

Anthropic 发布了 Claude Opus 4.7，这是其最强大的大语言模型，在编程任务上表现出色。

**关键数据**：
- **SWE-Bench 得分 64.3%** - 这是一个测试 AI 解决真实 GitHub 问题能力的基准测试
- **图像分辨率提升 3 倍** - 现在可以处理最长边 2,576 像素的图像
- **更好的指令遵循** - Anthropic 称 Opus 4.7 会"字面理解"指令，而不是像之前的模型那样跳过或宽松解释提示

**深度思考**：

Opus 4.7 的发布时机很有意思——就在 Anthropic 宣布 Mythos Preview（一个更强大但限制访问的模型）一周后。这说明 Anthropic 正在采取"双轨策略"：
- **Mythos Preview**：最前沿的能力，但只给少数经过审查的组织
- **Opus 4.7**：公开可用，但能力稍弱

这种策略的背后是一个矛盾：**如何在推动 AI 能力边界的同时，避免被滥用？**

Opus 4.7 在编程任务上的表现（64.3%）已经非常接近 Mythos 的水平，但 Anthropic 强调它有更强的安全机制，可以阻止更多"风险请求"。这意味着，**安全性和能力之间的权衡正在成为 AI 模型设计的核心考量**。

---

## 2. OpenAI 推出 GPT-Rosalind：AI 进军生命科学

**来源**: [Reuters](https://www.reuters.com/business/healthcare-pharmaceuticals/openai-launches-ai-model-gpt-rosalind-life-sciences-research-2026-04-16/)  
**发布时间**: 2026-04-16

OpenAI 推出了 GPT-Rosalind，这是一个专门为生命科学研究设计的 AI 模型，旨在加速药物发现和转化医学。

**关键特性**：
- **增强的生物学知识** - 针对生命科学领域进行了优化
- **企业级安全控制** - 适用于高度监管的行业
- **初期限制访问** - 只向部分商业客户开放，包括 Amgen 等制药公司

**深度思考**：

GPT-Rosalind 的命名很有意思——Rosalind Franklin 是发现 DNA 双螺旋结构的关键科学家之一，但她的贡献长期被忽视。OpenAI 选择这个名字，可能是在暗示 AI 将成为科学研究中"被忽视的英雄"。

但这也引发了一个问题：**AI 在科学研究中的角色是什么？**

OpenAI 强调 GPT-Rosalind "不会取代科学家"，而是帮助他们"更快地完成工作"。但这种说法有点像说"汽车不会取代马车夫"——技术上是对的，但实际上改变了整个行业的结构。

更值得关注的是，OpenAI 特别强调这个模型有"企业级安全控制"和"访问管理"。这说明，**生命科学领域的 AI 应用比其他领域更敏感**——因为它涉及到人类健康、药物专利和监管合规。

---

## 3. OpenAI 大幅更新 Codex：直接对标 Claude Code

**来源**: [TechCrunch](https://techcrunch.com/2026/04/16/openai-takes-aim-at-anthropic-with-beefed-up-codex-that-gives-it-more-power-over-your-desktop/)  
**发布时间**: 2026-04-16

OpenAI 对其 AI 编程助手 Codex 进行了大规模更新，新增了多项功能，直接对标 Anthropic 的 Claude Code。

**新功能**：
- **后台计算机使用** - Codex 可以在后台操作 macOS 应用，不会干扰用户的工作
- **图像生成** - 使用 gpt-image-1.5 生成图像，用于产品概念和原型
- **记忆功能** - 可以记住用户的偏好和过去的对话
- **内置浏览器** - 用户可以直接在网页上评论，给 AI 提供更精确的指令
- **90+ 新插件** - 包括 GitLab、Atlassian Rovo、Microsoft Suite 等

**深度思考**：

Codex 的更新是 OpenAI 对 Anthropic 的直接回应。Anthropic 的 Claude Code 在今年早些时候推出了"计算机使用"功能，让 AI 可以控制用户的桌面应用。OpenAI 现在不仅跟进了这个功能，还增加了图像生成、记忆和浏览器集成。

这场"AI 编程助手战争"的核心是：**谁能让 AI 更深入地融入开发者的工作流？**

但这也带来了一个问题：**当 AI 可以控制你的电脑时，安全边界在哪里？**

OpenAI 说 Codex 可以"在后台运行多个代理，不会干扰用户的工作"。但这意味着，你的电脑上可能同时运行着多个 AI 代理，它们可以看到你的屏幕、点击按钮、输入文本。这种能力既强大又危险。

---

## 4. OpenAI 与 Cerebras 签订 200 亿美元芯片协议

**来源**: [The Information](https://www.theinformation.com/)  
**发布时间**: 2026-04-16

OpenAI 与 Cerebras 签订了一份价值超过 200 亿美元的芯片采购协议，为期三年，旨在减少对 Nvidia 的依赖。

**战略意义**：
- **多元化供应链** - 减少对单一供应商的依赖
- **定制化芯片** - Cerebras 的芯片专门针对 AI 训练和推理优化
- **长期成本控制** - 通过长期合同锁定价格

**深度思考**：

这笔交易的规模令人震惊——200 亿美元，相当于 OpenAI 去年全年收入的 10 倍以上。这说明，**算力已经成为 AI 公司最大的成本和战略瓶颈**。

Nvidia 目前主导着 AI 芯片市场，但它的 GPU 供应紧张、价格高昂。OpenAI 选择 Cerebras，是在押注一个不同的技术路线：
- **Nvidia GPU**：通用性强，生态系统成熟
- **Cerebras WSE**：专门为 AI 设计，单芯片面积巨大（比 Nvidia 的 GPU 大 56 倍）

但问题是：**Cerebras 能否真正挑战 Nvidia 的地位？**

Cerebras 的芯片在某些任务上确实比 Nvidia 更快、更高效，但它的生态系统远不如 Nvidia 成熟。OpenAI 的这笔交易，可能是在赌 Cerebras 能够快速成长——或者至少，给 Nvidia 施加压力，迫使它降价或提供更好的条款。

---

## 5. Stanford AI Index 报告：中美 AI 模型性能差距已基本消失

**来源**: [China Daily](https://www.chinadaily.com.cn/a/202604/17/WS69e18b89a310d6866eb43f39.html)  
**发布时间**: 2026-04-17

Stanford 大学最新的 AI Index 报告指出，美国和中国 AI 模型的性能差距已经基本消失，两国的领先系统自 2025 年初以来一直在交替占据榜首位置。

**关键发现**：
- **性能差距消失** - 中美顶尖 AI 模型的性能已经不相上下
- **投资优势仍在美国** - 美国在 AI 投资上仍然领先
- **技术路线分化** - 中国更注重效率和成本，美国更注重规模和能力

**深度思考**：

这个报告的时机很微妙——就在美国政府加强对中国 AI 技术出口管制的背景下。报告的结论是：**限制芯片出口并没有阻止中国 AI 的发展**。

这引发了一个更深层的问题：**AI 竞赛的本质是什么？**

如果只看模型性能，中美确实已经不相上下。但如果看整个生态系统——芯片、云计算、开发者社区、商业应用——美国仍然领先。

但中国的优势在于：
1. **数据规模** - 中国有更多的用户和数据
2. **应用场景** - 中国的互联网公司更愿意快速部署 AI
3. **成本效率** - 中国的 AI 公司更注重用更少的资源做更多的事

这意味着，**AI 竞赛可能不是一场"谁先到达终点"的比赛，而是一场"谁能更好地将 AI 融入社会"的马拉松**。

---

## 总结：AI 编程战争的三个战场

今天的新闻揭示了 AI 行业的三个关键战场：

1. **能力战场**：Anthropic 和 OpenAI 在编程能力上的竞争已经白热化，Opus 4.7 和 Codex 的更新都是为了争夺开发者市场。

2. **应用战场**：OpenAI 推出 GPT-Rosalind，进军生命科学领域，说明 AI 公司正在从"通用模型"转向"垂直领域"。

3. **供应链战场**：OpenAI 与 Cerebras 的 200 亿美元协议，说明算力已经成为 AI 公司的战略瓶颈，多元化供应链成为必然选择。

**核心问题**：当 AI 可以控制你的电脑、设计药物、挑战芯片巨头时，谁来确保它不会失控？
