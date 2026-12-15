# human-lang-pls

> **Human language, please.**  
> 一个面向真人学术读者的中文学术初稿写作 Agent Skill（附零依赖本地体检脚本），让 AI **从零起草**的中文综述和论文初稿读起来更像真实学者写的文章。
>
> *An Agent Skill (plus a zero-dependency Node.js style checker) for drafting Chinese academic manuscripts and literature reviews from scratch in natural scholarly prose.*

## 为什么做这个 Skill

让 AI 直接写中文学术论文或文献综述时，导师和同行往往一眼就能看出“AI 味”。通过对 2020 年前（ChatGPT 出现前）中文核心期刊真人综述与默认 AI 初稿的多轮实证对照，以及真实润色稿的人工逐句审阅，我们整理出从篇章结构、段落节奏、单句句架到选词单字的规律，并把它做成了三段式 Skill：

1. **[SKILL.md](./SKILL.md)**：核心写作规范、三分支文献核实机制（绝不编造引用，离线无文献时直接停下说明，不设占位符模式）、四层正向写法要求，以及无终端环境下的 6 项人工自查清单。
2. **[references/style-contrast.md](./references/style-contrast.md)**：四层实证对照表、公文/政策/工程黑话替换参考、“公文黑话 / 标准双音节学术书面语 / 过度口语”三档语域校准表，以及 6 组跨学科正反写法示例。
3. **[scripts/check_ai_tone.mjs](./scripts/check_ai_tone.mjs)**：零依赖本地 Node.js 体检脚本，在初稿写完后量化检查长句比例、分号密度、`和/与` 及 `可以/可` 失衡、两代高调/政策工程黑话、翻译腔与错位搭配、过度口语与单字省词、摘要名词串打包、段落字数起伏和具体研究落点，并内置理工医社科专业术语防误报规则。

### 适用与不适用边界

- **只用于从零起草初稿**：实际测试表明，从零按真实文献和正向规范起草的效果最好；把已经充满 AI 特征的成稿拿来做局部“去 AI 味”润色，往往改不掉原有骨架，还容易滑向口语或换来新一批套词。因此本 Skill 在 frontmatter 中明确限定为**仅从零起草时触发**。
- **只面向真人学术读者**：目标是导师、审稿人和同行的真实阅读体验，**不针对 AIGC 检测工具做查重率对抗**。
- **严禁编造文献**：用户给了文献笔记就直接用；只给了题目且环境可联网检索时，必须先查实真实论文与数据再写；离线且无文献时直接停下说明，绝不凭记忆硬写空心教材。

## 快速安装

### 方式一：安装到 Antigravity 全局 Skill 目录（所有工作区生效）

**macOS / Linux：**
```bash
git clone https://github.com/ivvan3016/human-lang-pls.git ~/.gemini/config/skills/human-lang-pls
```

**Windows (PowerShell)：**
```powershell
git clone https://github.com/ivvan3016/human-lang-pls.git "$HOME\.gemini\config\skills\human-lang-pls"
```

### 方式二：安装到单个项目的工作区目录

```bash
git clone https://github.com/ivvan3016/human-lang-pls.git .agents/skills/human-lang-pls
```

其他支持 `SKILL.md` 规范的 Agent 客户端，也可以直接把本仓库放进对应的 `skills/human-lang-pls/` 目录使用。

## 单独使用体检脚本

脚本仅依赖 Node.js（建议 v18+），无需安装任何第三方包：

```bash
# 检查指定文本或 Markdown 文件
node scripts/check_ai_tone.mjs path/to/draft.md

# 输出结构化 JSON 报告
node scripts/check_ai_tone.mjs path/to/draft.md --json

# 从标准输入读取
cat path/to/draft.md | node scripts/check_ai_tone.mjs -

# 查看帮助
node scripts/check_ai_tone.mjs --help
```

退出码约定：
- `0`：`PASS` 或仅含 `WARN`
- `2`：存在 `FAIL` 项（需定向修改后复测）
- `1`：命令行参数或文件读取错误

## 运行测试

在仓库根目录执行：

```bash
node --test
```

（可选）如果本地存有自建对照语料目录，可以通过环境变量 `AI_TONE_CORPUS_DIR` 启用外部语料校准测试。

## 目录结构

```text
human-lang-pls/
├── SKILL.md                       # Skill 主入口与四层正向写作规范
├── references/
│   └── style-contrast.md          # 实证对照表、三档语域校准与 6 组正反示例
├── scripts/
│   └── check_ai_tone.mjs          # 零依赖 Node.js 文本体检脚本
├── tests/
│   └── check_ai_tone.test.mjs     # 15 项单元测试与 CLI 集成测试
└── README.md
```
