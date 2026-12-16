<div align="center">

# human-lang-pls

**Human language, please.**  
让 AI 帮你写的中文学术论文和综述，读起来更像真人学者写的文章。

[![Agent Skill](https://img.shields.io/badge/Agent_Skill-SKILL.md-111827?style=flat-square)](./SKILL.md)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518-339933?style=flat-square&logo=node.js&logoColor=white)](./scripts/check_ai_tone.mjs)
[![Dependencies](https://img.shields.io/badge/Dependencies-0-0284c7?style=flat-square)](./scripts/check_ai_tone.mjs)
[![Tests](https://img.shields.io/badge/Tests-node%3Atest-4f46e5?style=flat-square)](./tests/check_ai_tone.test.mjs)

[效果对比](#效果对比) · [特点说明](#特点说明) · [快速安装](#快速安装) · [体检脚本](#单独使用体检脚本) · [适用边界](#适用边界) · [English](#english-overview)

</div>

---

`human-lang-pls` 是一个面向导师、审稿人和同行这类**真人学术读者**的中文学术写作 Agent Skill，同时附带一个零依赖的本地 Node.js 检查脚本。

里面的规则由两个方面总结而来。第一，我们收集了 **2020 年前（ChatGPT 出现前）中文核心期刊的真人综述**，让 AI 不带任何去 AI 味提示重写相同主题，再把整篇文章的结构、段落的节奏、句子的写法和具体的选词逐条拿来做对比。第二，把规则拿去试写长综述，再由真人逐句审阅，把第一版漏掉的政策工程黑话和改过头的口语省字问题，都补进了现在的规则和脚本里。

---

## 效果对比

下面以**大语言模型检索增强生成（RAG）**综述里的常见段落为例：

### 默认 AI 常见写法
> 近年来，随着大语言模型与检索增强生成技术的持续演进，面向开放域问答的知识检索正由传统关键词匹配迈向多模态语义推理新阶段，然而高度异质的文档切分粒度与跨段落上下文依赖之间的矛盾，构成了制约回答忠实度提升的关键瓶颈，亟待构建涵盖动态重排与幻觉溯源的“多维确证”评估体系，为大模型落地应用提供坚实可靠的理论支撑。

### 使用 `human-lang-pls` 撰写
> 近年来，检索增强生成（RAG）在开放域问答中应用得越来越多。和只靠模型自身参数作答相比，先检索外部文档再生成回答，可以明显减少事实性错误。不过，文档切得太碎容易丢失上下文，切得太长又会带入大量无关段落，干扰模型判断。怎样兼顾检索精度和上下文完整，是目前问答系统准确率很难继续提高的一个主要原因。

---

## 特点说明

- **对照真人顶刊，不误杀正常学术表达**  
  很多去 AI 味的提示词喜欢把 `随着……`、`近年来……`、`不仅……还……` 一律禁掉，但 2020 年前的中文核心期刊其实都在正常使用这些表达。本 Skill 保留了这些正常的中文学术句式，也对 `稳定性、选择性、磷酸化、表面张力、共聚焦显微镜、闭环控制、氨基末端、前端开发、存储单元、地震断层、染色体结构变异` 等常见专业词做了防误报保护。
- **既不写成公文黑话，也不写散成聊天口语**  
  实际测试时很容易出现另一种跑偏：为了躲开公文词，AI 会顺手把论文写成口语大白话，或者把双音节词缩成单字。本 Skill 的目标，是中文核心期刊里最常见的**标准双音节学术书面语**：

  | 过度紧绷（公文 / 政策 / 工程黑话）❌ | 标准双音节学术书面语 ✅ | 改过头（聊天口语 / 单字省词）❌ |
  | --- | --- | --- |
  | 审视、剖析、聚焦 | 关注、分析、考察 | 盯着、看 |
  | 存在明显张力、亟待补齐 | 存在矛盾、关注不足 | 关心不够、卡死 |
  | 尚未配置、未予配齐 | 没有配备、未配备、配备了 | 没配、也没准备、配了 |
  | 理顺体制机制、全生命周期 | 理清管理漏洞、全过程 | 看清缺在哪一环、挑出来改掉 |

- **写初稿必须有真实文献，不编造引用**  
  起草前会严格区分三种情况。如果用户已经提供了文献或阅读笔记，就直接按这些素材起草。如果只给了题目，且当前的运行环境有联网或学术检索工具，就先查实一批真实论文和具体数据再动笔。如果既没有文献又不能联网检索，就**立刻停下来向用户说明原因**，绝不凭记忆硬凑空心教材，也不用占位符敷衍正文。
- **写完自动做脚本检查，没有终端也能人工核对**  
  有终端权限时，Agent 在交稿前会调用零依赖的本地脚本 [check_ai_tone.mjs](./scripts/check_ai_tone.mjs)，把报告里标出的 `FAIL` 和关键 `WARN` 逐句改完再交付。如果运行环境没有终端权限，就按 [SKILL.md](./SKILL.md) 末尾的 6 项人工清单逐条核对。

---

## 快速安装

本仓库遵循 `SKILL.md` 规范，直接 `git clone` 到对应客户端的 Skills 目录即可生效。

### Antigravity

- **全局安装（所有工作区生效）**

  macOS / Linux：
  ```bash
  git clone https://github.com/ivvan3016/human-lang-pls.git ~/.gemini/config/skills/human-lang-pls
  ```

  Windows (PowerShell)：
  ```powershell
  git clone https://github.com/ivvan3016/human-lang-pls.git "$HOME\.gemini\config\skills\human-lang-pls"
  ```

- **仅当前项目生效**
  ```bash
  git clone https://github.com/ivvan3016/human-lang-pls.git .agents/skills/human-lang-pls
  ```

### Claude Code

- **全局安装（所有项目生效）**

  macOS / Linux：
  ```bash
  git clone https://github.com/ivvan3016/human-lang-pls.git ~/.claude/skills/human-lang-pls
  ```

  Windows (PowerShell)：
  ```powershell
  git clone https://github.com/ivvan3016/human-lang-pls.git "$HOME\.claude\skills\human-lang-pls"
  ```

- **仅当前项目生效**
  ```bash
  git clone https://github.com/ivvan3016/human-lang-pls.git .claude/skills/human-lang-pls
  ```

> 安装后既可以根据需求自动触发，也可以在对话里直接输入 `/human-lang-pls` 手动调用。

### OpenAI Codex

- **全局安装（所有项目生效）**

  macOS / Linux：
  ```bash
  git clone https://github.com/ivvan3016/human-lang-pls.git ~/.agents/skills/human-lang-pls
  ```

  Windows (PowerShell)：
  ```powershell
  git clone https://github.com/ivvan3016/human-lang-pls.git "$HOME\.agents\skills\human-lang-pls"
  ```

- **仅当前项目生效**
  ```bash
  git clone https://github.com/ivvan3016/human-lang-pls.git .agents/skills/human-lang-pls
  ```

> 说明：Codex 按开放标准读取用户目录里的 `~/.agents/skills/` 和项目里的 `.agents/skills/`（如果你的旧版 Codex 配置仍指向 `~/.codex/skills/`，克隆到 `~/.codex/skills/human-lang-pls` 即可）。安装完成以后，除了按提问自动触发，也可以用 `$human-lang-pls` 或 `/skills` 手动选用。

### 使用示例

安装完成后，只要向 Agent 提出写中文综述、论文初稿、引言、章节正文或续写等“帮我写”的需求就会触发，比如：

```text
请按《计算机学报》的综述格式，结合我给的这几篇文献笔记，帮我写一篇 4000 字左右的中文综述，主题是“大语言模型推理加速方法”。
```

---

## 单独使用体检脚本

脚本只依赖 **Node.js ≥ 18**，不需要安装任何第三方包，可以直接在本地命令行使用：

```bash
# 检查指定文本或 Markdown 文件
node scripts/check_ai_tone.mjs path/to/draft.md

# 输出 JSON 结果，方便接入脚本或自动化流程
node scripts/check_ai_tone.mjs path/to/draft.md --json

# 从标准输入读取
cat path/to/draft.md | node scripts/check_ai_tone.mjs -

# 查看用法与退出码说明
node scripts/check_ai_tone.mjs --help
```

### 退出码说明

| 退出码 | 含义 |
| --- | --- |
| `0` | `PASS` 或仅含 `WARN` |
| `2` | 存在 `FAIL` 项，需要定向修改后重测 |
| `1` | 命令行参数错误或文件读取失败 |

### 实际输出示例

对一段同时带有旧版高调词、政策工程黑话和口语省字的 AI 样例文本运行脚本，会得到类似下面的报告：

```text
=== 中文学术文本 AI 味体检报告 [FAIL] ===
正文规模：245 字 | 2 段 | 2 句
单句指标：平均 122.5 字 | 平均 7 分句 | >=100字 50% | <=35字 0% | 分号 50% | 三连并列 0%
词级指标：和=1 / 与=3 (与占 75%) | 可以=0 / 单字可=0/万字 | 自然虚词=81.6/万字 | “的”=32.7/千字
文风与落点：高调词=122.4/万字 | 口癖词=81.6/万字 | 双引号=40.8/万字 | 段落CV=N/A | 具体研究=0/万字
深层细检：政策/工程黑话=163.3/万字 | 翻译腔/错搭=0/万字 | 过度口语/省词=122.4/万字 | 名词串打包=0处

告警汇总：
  [FAIL] AVG_SENTENCE_LEN: 平均句长 122.5 字，超过 90 字上限（建议 45-75 字）
  [FAIL] HIGH_REG_VERBS: 高调公文动词与汇报黑话密度过高（122.4/万字，共 3 次，目标 <=6）
  [WARN] TAIL_ELEVATION: 检出 1 处疑似段尾空泛拔高句，请人工核对删改
  [FAIL] POLICY_BUZZWORDS: 政策/工程/评述黑话过多（163.3/万字，共 4 次）
  [WARN] COLLOQUIAL_SLIPS: 检出 3 处偏口语或单字省词（122.4/万字），建议补全为规范书面词

高调公文词与黑话命中（共 1 句，最多显示前 10 条）：
  L1 [演进、制约、亟待]: 近年来，随着大语言模型与检索增强生成技术的持续演进，面向开放域问答的知识检索...

政策/工程/评述黑话命中（共 1 句，最多显示前 10 条）：
  L3 [全生命周期、关键节点、红线、之间存在明显张力]: 在工程实践中，这类系统不仅面临全生命周期关键节点的算力红线...

过度口语与单字省词命中（共 1 句，最多显示前 10 条）：
  L3 [盯着、关心不够、没配]: 在工程实践中，这类系统不仅面临全生命周期关键节点的算力红线...
```

### 检查项目汇总

| 方面 | 主要指标与检查内容 |
| --- | --- |
| **选词与单字** | `和/与` 比例、`可以` 和单字 `可` 的分布、日常虚词密度、“的”字密度、公文高调词、政策和工程黑话、翻译腔与错位借词、过度口语和单字省词 |
| **单句结构** | 平均句长、百字长句比例、35 字内短句比例、平均分句数、含分号句比例、`A、B与C` 三连并列、连续三连 `性/化` 抽象并列、套路句架、摘要抽象名词串打包 |
| **段落组织** | 段落字数变异系数（CV）、中文双引号密度、段尾空泛拔高句 |
| **研究落点** | 2000 字以上长综述是否包含具体作者引述（支持中文姓名、APA、`et al.`）或实测研究对比 |

---

## 适用边界

- **用于写作与起草，不做旧稿润色**：实际测试下来，对已经充满 AI 特征的成稿做局部的去 AI 味润色效果并不好。原有的文章骨架改不掉，模型还容易换上另一批套词或滑成口语。因此本 Skill 面向学术写作与起草场景（整篇起草或单节撰写均可触发），不用于对已有 AI 成稿做表面润色。
- **不做 AIGC 查重率对抗**：全部规则都面向导师、审稿人和同行的真实阅读体验，不针对知网、维普、万方等 AIGC 检测工具做查重对抗。
- **不适用于公众号营销文、文学散文或参考文献的格式排版**。

---

## 目录结构

```text
human-lang-pls/
├── SKILL.md                       # Skill 主入口：文献核实分支、四层正向写法要求与 6 项无终端自查清单
├── references/
│   └── style-contrast.md          # 四层实证对照表、三档语域对照表与 6 组跨学科正反示例
├── scripts/
│   └── check_ai_tone.mjs          # 零依赖 Node.js 文本检查脚本（支持文件 / stdin / --json）
├── tests/
│   └── check_ai_tone.test.mjs     # 15 项单元测试、术语防误报测试与 CLI 集成测试
└── README.md
```

## 运行测试

在仓库根目录直接运行：

```bash
node --test
```

默认会跑完 14 项核心单元和 CLI 测试。如果你本地维护了自建对照语料目录，可以通过环境变量开启额外的语料校准测试：

```bash
AI_TONE_CORPUS_DIR=/path/to/corpus node --test
```

## 反馈与补充

如果你在实际起草中文论文时，遇到新的漏网 AI 套词或翻译腔，或者发现脚本误报了某个学科的正规专业术语，欢迎提 Issue 并附上原句和学科背景，方便我们继续补充规则和测试用例。

---

## English Overview

<details>
<summary>Click to expand English summary</summary>

**human-lang-pls** is an Agent Skill (`SKILL.md` standard) paired with a zero-dependency Node.js CLI checker (`scripts/check_ai_tone.mjs`) that helps AI write and draft Chinese academic papers, literature reviews, and thesis sections in natural human scholarly prose.

- **Empirical baseline**: Built by comparing pre-ChatGPT (2020) Chinese core journal reviews against default AI drafts across document, paragraph, sentence, and word levels, followed by line-by-line human editing feedback.
- **Writing and drafting, not polishing AI drafts**: Polishing already AI-heavy drafts rarely removes structural stiffness and often causes over-correction into casual spoken Chinese. This skill triggers on academic writing and drafting requests (full drafts or individual sections), rather than polishing existing AI-generated prose.
- **No fabricated citations**: Uses user-provided literature directly, searches and verifies real papers when search tools are available, or stops and asks the user when offline with no references (no placeholder padding).
- **Balanced academic register**: Catches both stiff bureaucratic/policy/engineering buzzwords and over-corrected colloquial/clipped phrases, while whitelisting standard STEM terms (`表面张力`, `氨基末端`, `共聚焦显微镜`, `闭环控制`, `染色体结构变异`).

</details>
