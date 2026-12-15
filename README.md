<div align="center">

# human-lang-pls

**Human language, please.**  
让 AI **从零起草**的中文学术初稿，读起来像真人学者写的。

[![Agent Skill](https://img.shields.io/badge/Agent_Skill-SKILL.md-111827?style=flat-square)](./SKILL.md)
[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518-339933?style=flat-square&logo=node.js&logoColor=white)](./scripts/check_ai_tone.mjs)
[![Dependencies](https://img.shields.io/badge/Dependencies-0-0284c7?style=flat-square)](./scripts/check_ai_tone.mjs)
[![Tests](https://img.shields.io/badge/Tests-node%3Atest-4f46e5?style=flat-square)](./tests/check_ai_tone.test.mjs)

[效果对比](#效果对比) · [核心特点](#核心特点) · [快速安装](#快速安装) · [体检脚本](#单独使用体检脚本) · [适用边界](#适用边界non-goals) · [English](#english-overview)

</div>

---

`human-lang-pls` 是一个面向导师、审稿人和同行这类**真人学术读者**的中文学术初稿写作 Agent Skill，附带一个零依赖的本地 Node.js 文本体检脚本。

它来源于两轮实证分析：
1. 将 **2020 年前（ChatGPT 出现前）中文核心期刊真人综述** 与默认 AI 生成的同主题初稿，按**篇、段、句、词/字**四个粒度逐项拆解对照；
2. 针对实际生成的长文做人工逐句审阅，进一步补齐了“政策/工程黑话”以及“去 AI 味矫枉过正变成口语省字”等隐蔽问题。

---

## 效果对比

### 默认 AI 常见写法
> 近年来，随着高分辨质谱技术的持续演进，针对复杂生物基质中痕量外源物的非靶向筛查正由传统假设驱动模式迈向全息数据挖掘新阶段，然而样本前处理环节高度异质的基质干扰与提取选择性矛盾，构成了制约检测灵敏度提升的关键瓶颈，亟待构建涵盖去污验证与代谢物比值判定的“多维确证”规范体系。

### 使用 `human-lang-pls` 从零起草
> 近年来，高分辨质谱在复杂生物样本的未知物筛查中用得越来越多。和依赖对照品的靶向分析不同，非靶向筛查可以一次采集更多化合物的精确质量信息。不过，全血和腐败组织里的脂质、盐类杂质很多，前处理做得太粗会压低信号，做得太细又容易丢掉部分极性化合物，这是目前检测灵敏度上不去的一个主要原因。

---

## 核心特点

- **基于真人顶刊实证，不误杀正常学术表达**  
  不搞一刀切禁用词表。2020 年前的核心期刊同样正常使用 `随着……`、`近年来……`、`不仅……还……`、`一方面……另一方面……`，以及 `稳定性、选择性、磷酸化、依托咪酯、蛋白沉淀、表面张力、共聚焦显微镜、闭环控制、氨基末端、染色体结构变异` 等专业词，脚本与规范均内置了防误报保护。
- **双端语域校准：既去黑话，也防滑向口语和单字省词**  
  很多去 AI 味提示词容易把论文写散、写白。本 Skill 把目标锁在**标准双音节学术书面语**：

  | 过度紧绷（公文 / 政策 / 工程黑话）❌ | 标准双音节学术书面语 ✅ | 矫枉过正（聊天口语 / 单字省词）❌ |
  | --- | --- | --- |
  | 审视、剖析、聚焦 | 关注、分析、考察 | 盯着、看 |
  | 存在明显张力、亟待补齐 | 存在矛盾、关注不足 | 关心不够、卡死 |
  | 尚未配置、未予配齐 | 没有配备、未配备、配备了 | 没配、也没准备、配了 |
  | 理顺体制机制、全生命周期 | 理清管理漏洞、全过程 | 看清缺在哪一环、挑出来改掉 |

- **三分支文献硬约束，绝不编造引用**  
  - 用户提供了文献或笔记：直接基于真实材料起草；
  - 只给了题目，且运行环境有联网或学术检索工具：先查实一批真实论文与具体数据，再动笔；
  - 无文献且离线无检索工具：**立刻停下向用户说明原因**，不凭记忆硬写空心教材，也不塞占位符。
- **写完即体检，无终端也能优雅降级**  
  有终端时自动调用零依赖脚本 [check_ai_tone.mjs](./scripts/check_ai_tone.mjs) 逐句定位 `FAIL` / `WARN` 项并定向修正；没有终端权限时，自动切换为 [SKILL.md](./SKILL.md) 末尾的 6 项人工自查清单。

---

## 快速安装

### Antigravity 全局安装（推荐，所有工作区生效）

**macOS / Linux**
```bash
git clone https://github.com/ivvan3016/human-lang-pls.git ~/.gemini/config/skills/human-lang-pls
```

**Windows (PowerShell)**
```powershell
git clone https://github.com/ivvan3016/human-lang-pls.git "$HOME\.gemini\config\skills\human-lang-pls"
```

### 单个项目工作区安装

```bash
git clone https://github.com/ivvan3016/human-lang-pls.git .agents/skills/human-lang-pls
```

> 其他支持 `SKILL.md` 规范的 Agent 客户端（如 Claude Code、Codex 等），直接将本仓库放入对应的 `skills/human-lang-pls/` 目录即可使用。

### 触发方式

安装后，直接向 Agent 提出**从零起草**中文综述、期刊论文、学位论文章节或课程论文初稿的需求即可自动命中，例如：

```text
请帮我按《法医学杂志》综述格式，结合我给的这几篇文献笔记，从零起草一篇 4000 字左右的中文综述初稿。
```

---

## 单独使用体检脚本

体检脚本仅依赖 **Node.js ≥ 18**，零第三方依赖，可脱离 Agent 直接在本地运行：

```bash
# 检查指定文本或 Markdown 文件
node scripts/check_ai_tone.mjs path/to/draft.md

# 输出 JSON 结果（方便接入自定义工作流或 CI）
node scripts/check_ai_tone.mjs path/to/draft.md --json

# 从标准输入读取
cat path/to/draft.md | node scripts/check_ai_tone.mjs -

# 查看帮助与退出码说明
node scripts/check_ai_tone.mjs --help
```

### 退出码约定

| 退出码 | 含义 |
| --- | --- |
| `0` | `PASS` 或仅含 `WARN` |
| `2` | 存在 `FAIL` 项，需要定向修改后复测 |
| `1` | 命令行参数错误或文件读取失败 |

### 输出示例

```text
=== 中文学术文本 AI 味体检报告 [FAIL] ===
正文规模：2285 字 | 11 段 | 51 句
单句指标：平均 44.8 字 | 平均 2.33 分句 | >=100字 0% | <=35字 31% | 分号 0% | 三连并列 20%
词级指标：和=36 / 与=4 (与占 10%) | 可以=0 / 单字可=0/万字 | 自然虚词=43.8/万字 | “的”=23.6/千字
文风与落点：高调词=0/万字 | 口癖词=0/万字 | 双引号=8.8/万字 | 段落CV=0.42 | 具体研究=17.5/万字
深层细检：政策/工程黑话=65.6/万字 | 翻译腔/错搭=26.3/万字 | 过度口语/省词=17.5/万字 | 名词串打包=2处

告警汇总：
  [FAIL] POLICY_BUZZWORDS: 政策/工程/评述黑话过多（65.6/万字，共 15 次）
  [FAIL] AWKWARD_COLLOCATIONS: 生造动宾搭配、翻译腔或错位借词过多（共 6 处，26.3/万字）
  [FAIL] COLLOQUIAL_SLIPS: 过度口语化或单字省词过多（17.5/万字，共 4 次）
  [WARN] PACKED_ABSTRACT_LIST: 检出 2 处长抽象名词串打包
```

### 检查维度一览

| 维度 | 核心指标与检查项 |
| --- | --- |
| **选词与单字** | `和/与` 比例、`可以` 与单字 `可`、现代汉语日常虚词密度、“的”字密度、公文高调词与汇报黑话、政策/工程/社科评述黑话、翻译腔与错位借词、过度口语与单字省词 |
| **单句结构** | 平均句长、百字长句比例、35 字内短句比例、平均分句数、含分号句比例、`A、B与C` 三连并列、连续三连 `性/化` 抽象并列、套路句架、摘要抽象名词串打包 |
| **段落组织** | 段落字数变异系数（CV）、中文双引号密度、段尾空泛拔高句 |
| **内容落点** | 2000 字以上长综述是否具备具体作者引述（含中文姓名、APA、`et al.`）或实测研究对比 |

---

## 适用边界（Non-Goals）

- **仅用于从零起草，不做旧稿润色**：实测发现，把已经充满 AI 腔的成稿喂给模型做局部“去 AI 味”润色，往往改不掉原有骨架，还容易滑向口语或换来新一批套词。因此本 Skill 明确限定只在**从零起草初稿**时触发。
- **不做 AIGC 查重率对抗**：所有规则都围绕人类导师与审稿人的真实阅读感受设计，不针对知网、维普、万方等 AIGC 统计检测器做对抗调参。
- **不适用于营销文、自媒体散文或参考文献排版**。

---

## 目录结构

```text
human-lang-pls/
├── SKILL.md                       # Skill 主入口：文献分支、四层正向写作规范与 6 项无终端自查清单
├── references/
│   └── style-contrast.md          # 四层实证对照表、三档语域校准表与 6 组跨学科正反示例
├── scripts/
│   └── check_ai_tone.mjs          # 零依赖 Node.js 文本体检脚本（支持文件 / stdin / --json）
├── tests/
│   └── check_ai_tone.test.mjs     # 15 项单元测试、术语防误报测试与 CLI 集成测试
└── README.md
```

## 运行测试

在仓库根目录直接执行：

```bash
node --test
```

默认会运行全部 14 项核心单元与 CLI 测试；如果你本地维护了自建对照语料目录，可以通过环境变量启用额外的语料校准测试：

```bash
AI_TONE_CORPUS_DIR=/path/to/corpus node --test
```

## 反馈与迭代

如果你在实际起草中文论文时遇到新的漏网 AI 套词、翻译腔，或者发现体检脚本误报了某个学科的正规专业术语，欢迎提交 Issue，附上对应原句和学科背景，方便继续补充规则和防误报测试用例。

---

## English Overview

<details>
<summary>Click to expand English summary</summary>

**human-lang-pls** is an Agent Skill (following the `SKILL.md` standard) paired with a zero-dependency Node.js CLI checker (`scripts/check_ai_tone.mjs`) designed to make AI-drafted Chinese academic manuscripts and literature reviews read like authentic human scholarship.

**Key design choices:**
- **Empirically grounded**: Built from multi-level (document, paragraph, sentence, word/character) comparisons between pre-ChatGPT (2020) Chinese core journal reviews and default AI drafts, plus real human line-by-line review.
- **Drafting from scratch only**: Real-world testing showed that polishing an already AI-heavy draft preserves its structural stiffness and triggers over-correction into casual spoken Chinese. The skill intentionally triggers only when drafting from scratch.
- **Zero citation fabrication**: Enforces a strict 3-branch literature rule (use user-supplied notes; search and verify real literature if web/academic search tools exist; otherwise stop and ask the user — no hollow textbook drafts and no placeholder padding).
- **Balanced academic register**: Flags both stiff bureaucratic/policy/engineering buzzwords (`刻画`, `全生命周期`, `存在明显张力`, `前端/末端`, `归口`) and over-corrected colloquial/clipped phrases (`盯着`, `没配`, `卡死`, `抓起来`), while whitelisting domain STEM terms (`表面张力`, `氨基末端`, `共聚焦显微镜`, `闭环控制`, `依托咪酯`, `染色体结构变异`).

</details>
