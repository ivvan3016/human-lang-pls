#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const HIGH_REG_VERBS = [
  '刻画', '审视', '维系', '契合', '重塑', '弥合', '演进', '立足', '超越',
  '发掘', '制约', '依托(?!咪酯|泊苷|考昔)', '凸显', '彰显', '赋能', '构筑', '统筹', '剖析',
  '破解', '掣肘', '交汇', '摒弃', '亟待', '(?<!共|电)聚焦(?!离子|超声|显微|透镜|镜)',
  '闭环(?:管控|管理|治理|体系|生态)|形成闭环', '纵深',
  '沉淀为(?:经验|知识|资产|能力|体系|规范|标准)|(?:经验|知识|方法|能力)沉淀', '定锚', '兜底', '联动',
];

const POLICY_BUZZWORDS = [
  '全生命周期', '关键节点', '(?<!红外)红线', '(?<!基|最)底线',
  '前端(?:获取|准入|管控|审批|环节|排查|治理|防控|的)',
  '末端(?:销毁|处置|治理|环节|管控|清运|监管)',
  '归口', '以[\\u4e00-\\u9fa5]{1,6}为单元',
  '(?:明显|存在|之间)[^，。；]{0,4}张力',
  '理顺[^，。；]{0,6}(?:机制|关系|体制|流程|渠道)',
  '流弊', '流于(?:形式|表面|过场|事后|口号)',
  '账面', '照账', '台账', '两张皮', '制度盲区', '打下扎实基础',
  '痛点', '(?:出现|存在)断层', '倒逼', '抓手',
  '找到[^，。；]{0,4}平衡点',
];

const AWKWARD_COLLOCATIONS = [
  { label: '落入+规范/范围(翻译腔)', regex: /落入[^，。；]{0,12}(?:通式|范围|清单|目录|范畴|框架|类别)/g },
  { label: '真实的+风险/隐患(翻译腔)', regex: /真实(?:的)?(?:职业健康|安全|暴露|风险|隐患|威胁|问题|挑战)/g },
  { label: '触发+抽象后果', regex: /触发[^，。；]{0,12}(?:追责|问责|责任|处罚|风险|隐患|矛盾|争议)/g },
  { label: '翻新/市场变异(错位借词)', regex: /(?:持续|不断)翻新|市场变异/g },
  { label: '成为…普遍面对的问题(万金油句尾)', regex: /成为[^，。；]{0,12}(?:普遍面对|共同面临|亟待解决)的问题/g },
];

const COLLOQUIAL_SLIPS = [
  '盯着', '(?:关心|重视|研究|保护|覆盖)不够',
  '没(?:配(?!合)|准备|装|设|备|建|写明|写|按|把|法|搞)',
  '(?<!装|分|调|搭|匹|适)配了', '(?<!稀|空|短|残|欠)缺(?=专业|规范|细则|依据|标准|统一)',
  '看清', '卡死', '挑出来', '改掉', '抓起来', '用得勤',
  '省去了[^，。；]{0,20}麻烦', '缺在哪一环', '提了硬要求', '硬要求',
  '摸清楚', '搞清楚', '稳下来', '慢半拍', '拆碎', '比不了', '以前吃过',
  '管好', '还得把', '这么做',
];

const PACKED_LIST_REGEX =
  /从[^。！？]{15,65}[三四五两]方面|[在从][^。！？]{0,14}[\u4e00-\u9fa5]{3,8}、[\u4e00-\u9fa5]{3,8}、[\u4e00-\u9fa5]{3,8}[和与及][\u4e00-\u9fa5]{3,8}(?:上|四方面|三方面|方面)/g;

const AI_TICK_PATTERNS = [
  { label: '高度+修饰', regex: /高度(?=[\u4e00-\u9fa5]{2})/g },
  { label: '层面', regex: /层面/g },
  { label: '促使', regex: /促使/g },
  { label: '难以', regex: /难以/g },
  { label: '极易', regex: /极易/g },
  { label: '亟需', regex: /亟需/g },
  { label: '不容忽视', regex: /不容忽视/g },
  { label: '构建', regex: /构建/g },
];

const AI_FRAME_PATTERNS = [
  { label: '凭借/依托/借助+长定语', regex: /(?:凭借|依托(?!咪酯|泊苷|考昔)|借助)[^，。；！？]{3,28}/g },
  {
    label: '构成/形成/成为+抽象宾语',
    regex: /(?:构成|形成|成为)[^，。；！？]{0,20}(?:瓶颈|挑战|制约|盲区|冲突|基础|前提|防线|途径)/g,
  },
  {
    label: '由/从…迈向/转向/演进',
    regex: /[由从][^，。；！？]{2,25}(?:迈向|转向|向[^，。；！？]{2,15}(?:演进|拓展|转型))/g,
  },
  { label: '并非…而是…', regex: /并非[^。！？]{2,35}而是/g },
];

const TAIL_ELEVATION_PATTERNS = [
  /具有高度复杂性/,
  /重新审视[^。！？]{2,25}基础/,
  /(?:提供|奠定)[^。！？]{0,14}(?:坚实|有力|可靠|重要)?[^。！？]{0,8}(?:理论支撑|科学支撑|科学技术支撑|理论依据|实践借鉴|支撑|借鉴)/,
  /向[^，。；！？]{2,18}方向(?:持续|深度)?演进/,
  /构筑[^。！？]{2,20}防线/,
  /由[^，。；！？]{2,12}转向[^，。；！？]{2,12}/,
  /迈向[^。！？]{2,25}新阶段/,
  /把[^，。；]{2,12}(?:压力|挑战|风险)转化为[^。！？]{2,16}/,
];

const SOFT_WORDS_REGEX =
  /一个|一种|一些|这些|各种|许多|很多|但是|不过|比如|也|还(?!原)/g;

const SINGLE_KE_REGEX =
  /可(?!以|能|靠|控|观|见|行|逆|移|比|解|信|视|复|测|选|用|达|供|变|溶|燃|疑)/g;

const THREE_PARALLEL_REGEX =
  /[\u4e00-\u9fa5]{2,8}、[\u4e00-\u9fa5]{2,8}[与及和][\u4e00-\u9fa5]{2,8}/;

const THREE_ABSTRACT_PARALLEL_REGEX =
  /[^\s，。；：、的和与及在为对将把使]{3,7}[性化]、[^\s，。；：、的和与及在为对将把使]{3,7}[性化][与及和][^\s，。；：、的和与及在为对将把使]{3,7}[性化]/g;

const STUDY_ANCHOR_REGEX =
  /[A-Z][a-zA-Z-]+\s+et\s+al\.|[A-Z][a-zA-Z-]+\s*等(?:\s*人|\s*[（(](?:19|20)\d{2}|\s*\[\d+(?:[-,，]\d+)*\])|[\u4e00-\u9fa5]{2,3}\s*等人|[\u4e00-\u9fa5]{2,3}\s*等?\s*[（(](?:19|20)\d{2}|[\u4e00-\u9fa5]{2,3}\s*等?\s*[,，]\s*(?:19|20)\d{2}|[\u4e00-\u9fa5]{2,3}\s*等\s*\[\d+(?:[-,，]\d+)*\]\s*(?:研究|报道|发现|指出|提出|建立|表明|证实|采用|比较|测定|分析|验证|对比|认为|调查|显示|对|在|将|用|通过)|一项[^，。]{0,12}研究|实验[表证]明|实验结果|结果发现|对比实验|元分析发现|研究证实|检出限为|回收率为/g;

function countChinese(str) {
  const m = str.match(/[\u4e00-\u9fa5]/g);
  return m ? m.length : 0;
}

function stripInlineNoise(text) {
  let s = text;
  // Remove markdown bold/italic markers
  s = s.replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\*([^*]+)\*/g, '$1');
  // Remove inline numeric citations like [1], [1-3], [1, 2]
  s = s.replace(/\[\s*\d+(?:\s*[-–—,，]\s*\d+)*\s*\]/g, '');
  // Remove parentheticals containing English/Latin terms with fewer than 2 Chinese chars
  s = s.replace(/[（(]([^）)]*)[）)]/g, (full, inner) => {
    const hasAscii = /[A-Za-z]{2,}/.test(inner);
    const zhCount = countChinese(inner);
    if (hasAscii && zhCount < 2) {
      return '';
    }
    return full;
  });
  return s.replace(/\s+/g, ' ').trim();
}

export function extractBody(rawText) {
  const normalized = String(rawText ?? '')
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n');

  const lines = normalized.split('\n');
  let startIdx = 0;

  // Strip YAML frontmatter at top
  if (lines[0]?.trim() === '---') {
    for (let i = 1; i < lines.length; i++) {
      if (lines[i].trim() === '---') {
        startIdx = i + 1;
        break;
      }
    }
  }

  let inCodeBlock = false;
  const paragraphs = [];

  for (let i = startIdx; i < lines.length; i++) {
    const lineNo = i + 1;
    const trimmed = lines[i].trim();

    if (/^```/.test(trimmed)) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock || !trimmed) continue;

    // Stop at References section (supports markdown/numbered/bold/brackets/parenthetical notes/colon)
    if (
      /^(?:#+\s*)?(?:\d+(?:\.\d+)*\s+)?(?:\*\*)?(?:【\s*|\[)?(?:参考文献|References?)(?:\s*】|\])?(?:\*\*)?(?:\s*[（(][^）)]{1,24}[）)])?[:：\s]*(?:\*\*)?$/i.test(
        trimmed,
      )
    ) {
      break;
    }

    // Skip markdown headings, tables, hr, scratch markers, metadata lines, captions
    if (/^#{1,6}\s+/.test(trimmed)) continue;
    if (/^\|/.test(trimmed)) continue;
    if (/^[-*_]{3,}$/.test(trimmed)) continue;
    if (/^(?:===|出处[:：]|【(?:AI|真人|关键词|中图分类号|文献标志码|基金项目|作者))/.test(trimmed)) {
      continue;
    }
    if (/^(?:\*\*)?(?:关键词|中图分类号|文献标志码|基金项目|通讯作者|收稿日期|Abstract|Key\s*words)(?:\*\*)?[:：\s]/i.test(trimmed)) {
      continue;
    }
    if (
      /^(?:图|表|Fig\.|Tab\.|Table)\s*\d+/i.test(trimmed) &&
      trimmed.length < 60 &&
      !/[。！？]/.test(trimmed)
    ) {
      continue;
    }
    if (/^\*\*[^*]{2,45}\*\*$/.test(trimmed)) continue;

    // Skip standalone numbered / Chinese-numbered section titles and plain article titles
    if (
      /^(?:\d+(?:\.\d+)*\s+|[一二三四五六七八九十]+[、.．]\s*)\S+/.test(trimmed) &&
      trimmed.length < 48 &&
      !/[。！？]/.test(trimmed)
    ) {
      continue;
    }
    if (
      trimmed.length < 50 &&
      !/[。！？，；,;]/.test(trimmed) &&
      !/^(?:\*\*)?【?\s*摘\s*要\s*】?/.test(trimmed)
    ) {
      continue;
    }

    // Strip leading abstract prefix if present, keeping abstract text
    const withoutLabel = trimmed.replace(
      /^(?:\*\*)?【?\s*摘\s*要\s*】?(?:\*\*)?[:：\s]*/,
      '',
    );

    const clean = stripInlineNoise(withoutLabel);
    const zh = countChinese(clean);
    if (zh < 15) continue;
    if (zh / Math.max(1, clean.replace(/\s/g, '').length) < 0.25) continue;

    paragraphs.push({
      index: paragraphs.length + 1,
      line: lineNo,
      raw: withoutLabel,
      clean,
    });
  }

  const sentences = [];
  for (const para of paragraphs) {
    // Split on Chinese terminal punctuation [。！？] keeping closing quotes/parens attached,
    // plus GB/T sci-tech full-stop '.' ONLY directly after a Chinese char / closing bracket
    const parts = para.clean.split(
      /(?<=[。！？][”’」』）)]?)(?![”’」』）)])|(?<=[\u4e00-\u9fa5）)])\.(?=\s*[\u4e00-\u9fa5A-Z]|$)/,
    );
    for (const part of parts) {
      const s = part.trim();
      if (countChinese(s) < 5) continue;
      const cleanLen = s.replace(/\s+/g, '').length;
      const clauses = s
        .replace(/[。！？.]+$/, '')
        .split(/[，；：]+|(?<=[\u4e00-\u9fa5])[,;:](?=\s*[\u4e00-\u9fa5A-Za-z])/)
        .map((c) => c.trim())
        .filter((c) => c.length > 0);
      sentences.push({
        index: sentences.length + 1,
        paraIndex: para.index,
        line: para.line,
        text: s,
        cleanLen,
        clauseCount: Math.max(1, clauses.length),
        hasSemicolon: /[；;]/.test(s),
        hasThreeParallel: THREE_PARALLEL_REGEX.test(s),
      });
    }
  }

  return { paragraphs, sentences };
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function preview(text, max = 38) {
  return text.length <= max ? text : `${text.slice(0, max)}...`;
}

export function analyzeText(rawText) {
  const { paragraphs, sentences } = extractBody(rawText);
  const fullClean = paragraphs.map((p) => p.clean).join('\n');
  const fullRaw = paragraphs.map((p) => p.raw).join('\n');
  const charCount = fullClean.replace(/\s+/g, '').length;

  const paragraphCount = paragraphs.length;
  const sentenceCount = sentences.length;

  const safeChars = Math.max(1, charCount);
  const safeSents = Math.max(1, sentenceCount);

  const avgSentenceLen = round1(
    sentences.reduce((acc, s) => acc + s.cleanLen, 0) / safeSents,
  );
  const avgClausesPerSentence = round2(
    sentences.reduce((acc, s) => acc + s.clauseCount, 0) / safeSents,
  );

  const longSents = sentences.filter((s) => s.cleanLen >= 100);
  const flaggedLongSents = sentences.filter(
    (s) => s.cleanLen >= 100 || (s.clauseCount >= 4 && s.cleanLen >= 75),
  );
  const shortSents = sentences.filter((s) => s.cleanLen <= 35);
  const semiSents = sentences.filter((s) => s.hasSemicolon);
  const threeParSents = sentences.filter((s) => s.hasThreeParallel);

  const longSentenceRatio = round2(longSents.length / safeSents);
  const shortSentenceRatio = round2(shortSents.length / safeSents);
  const semicolonRatio = round2(semiSents.length / safeSents);
  const threeParallelRatio = round2(threeParSents.length / safeSents);

  // Word-level ratios (exclude compound terms like 饱和/亲和/中和 and 参与/给予/赋予)
  const heCount = (fullClean.match(/(?<![饱亲中温缓总协])和/g) || []).length;
  const yuCount = (fullClean.match(/(?<![参给赋])与/g) || []).length;
  const yuShare =
    heCount + yuCount > 0 ? round2(yuCount / (heCount + yuCount)) : 0;

  const keyiCount = (fullClean.match(/可以/g) || []).length;
  const keCount = (fullClean.match(SINGLE_KE_REGEX) || []).length;
  const kePer10k = round1((keCount * 10000) / safeChars);

  const softCount = (fullClean.match(SOFT_WORDS_REGEX) || []).length;
  const softWordsPer10k = round1((softCount * 10000) / safeChars);

  const deCount = (fullClean.match(/的/g) || []).length;
  const dePer1k = round1((deCount * 1000) / safeChars);

  // High-register verbs & reporting buzzwords
  const highRegRegex = new RegExp(HIGH_REG_VERBS.join('|'), 'g');
  const highRegVerbs = [];
  for (const s of sentences) {
    const matches = s.text.match(highRegRegex);
    if (matches) {
      highRegVerbs.push({
        line: s.line,
        sentenceIndex: s.index,
        words: [...new Set(matches)],
        count: matches.length,
        preview: preview(s.text),
      });
    }
  }
  const highRegTotal = highRegVerbs.reduce((a, b) => a + b.count, 0);
  const highRegVerbsPer10k = round1((highRegTotal * 10000) / safeChars);

  // Policy / engineering / commentary buzzwords
  const policyBuzzRegex = new RegExp(POLICY_BUZZWORDS.join('|'), 'g');
  const policyBuzzwords = [];
  for (const s of sentences) {
    const matches = s.text.match(policyBuzzRegex);
    if (matches) {
      policyBuzzwords.push({
        line: s.line,
        sentenceIndex: s.index,
        words: [...new Set(matches)],
        count: matches.length,
        preview: preview(s.text),
      });
    }
  }
  const policyBuzzTotal = policyBuzzwords.reduce((a, b) => a + b.count, 0);
  const policyBuzzPer10k = round1((policyBuzzTotal * 10000) / safeChars);

  // Awkward collocations & translationese
  const awkwardCollocations = [];
  for (const s of sentences) {
    for (const p of AWKWARD_COLLOCATIONS) {
      const m = s.text.match(p.regex);
      if (m) {
        for (const hit of m) {
          awkwardCollocations.push({
            line: s.line,
            sentenceIndex: s.index,
            label: p.label,
            match: hit,
          });
        }
      }
    }
  }
  const awkwardTotal = awkwardCollocations.length;
  const awkwardCollocPer10k = round1((awkwardTotal * 10000) / safeChars);

  // Colloquial over-corrections & clipped spoken words
  const colloquialRegex = new RegExp(COLLOQUIAL_SLIPS.join('|'), 'g');
  const colloquialSlips = [];
  for (const s of sentences) {
    const matches = s.text.match(colloquialRegex);
    if (matches) {
      colloquialSlips.push({
        line: s.line,
        sentenceIndex: s.index,
        words: [...new Set(matches)],
        count: matches.length,
        preview: preview(s.text),
      });
    }
  }
  const colloquialTotal = colloquialSlips.reduce((a, b) => a + b.count, 0);
  const colloquialPer10k = round1((colloquialTotal * 10000) / safeChars);

  // Packed abstract noun-phrase lists (e.g. "从……四方面")
  const packedLists = [];
  for (const s of sentences) {
    const m = s.text.match(PACKED_LIST_REGEX);
    if (m) {
      for (const hit of m) {
        packedLists.push({
          line: s.line,
          sentenceIndex: s.index,
          match: hit,
        });
      }
    }
  }
  const packedListCount = packedLists.length;

  // AI tick words
  const aiTickWords = [];
  let aiTickTotal = 0;
  for (const s of sentences) {
    const found = [];
    for (const p of AI_TICK_PATTERNS) {
      const m = s.text.match(p.regex);
      if (m) {
        aiTickTotal += m.length;
        found.push(`${p.label}(${m.length})`);
      }
    }
    if (found.length > 0) {
      aiTickWords.push({
        line: s.line,
        sentenceIndex: s.index,
        ticks: found,
        preview: preview(s.text),
      });
    }
  }
  const aiTickPer10k = round1((aiTickTotal * 10000) / safeChars);

  // AI syntactic frames
  const aiFrames = [];
  for (const s of sentences) {
    for (const p of AI_FRAME_PATTERNS) {
      const m = s.text.match(p.regex);
      if (m) {
        for (const hit of m) {
          aiFrames.push({
            line: s.line,
            sentenceIndex: s.index,
            frame: p.label,
            match: hit,
          });
        }
      }
    }
  }

  // Three-item abstract 性/化 parallels
  const threeAbstractParallels = [];
  for (const s of sentences) {
    const m = s.text.match(THREE_ABSTRACT_PARALLEL_REGEX);
    if (m) {
      for (const hit of m) {
        threeAbstractParallels.push({
          line: s.line,
          sentenceIndex: s.index,
          match: hit,
        });
      }
    }
  }

  // Scare quotes (Chinese double quotes)
  const scareQuotes = [];
  for (const s of sentences) {
    const m = s.text.match(/“[^”]{1,22}”/g);
    if (m) {
      for (const q of m) {
        scareQuotes.push({
          line: s.line,
          sentenceIndex: s.index,
          quote: q,
        });
      }
    }
  }
  const quotesPer10k = round1((scareQuotes.length * 10000) / safeChars);

  // Paragraph length CV (only when >= 6 paragraphs)
  let paraCV = null;
  if (paragraphCount >= 6) {
    const lens = paragraphs.map((p) => p.clean.replace(/\s+/g, '').length);
    const mean = lens.reduce((a, b) => a + b, 0) / lens.length;
    const variance =
      lens.reduce((acc, l) => acc + (l - mean) ** 2, 0) / lens.length;
    paraCV = mean > 0 ? round2(Math.sqrt(variance) / mean) : 0;
  }

  // Paragraph closing elevation tails
  const tailElevations = [];
  for (const para of paragraphs) {
    const paraSents = sentences.filter((s) => s.paraIndex === para.index);
    const last = paraSents[paraSents.length - 1];
    if (!last) continue;
    for (const rx of TAIL_ELEVATION_PATTERNS) {
      if (rx.test(last.text)) {
        tailElevations.push({
          line: last.line,
          sentenceIndex: last.index,
          preview: preview(last.text, 55),
        });
        break;
      }
    }
  }

  // Study anchors (measured on raw body so author/citation cues stay visible)
  const anchorMatches = fullRaw.match(STUDY_ANCHOR_REGEX) || [];
  const studyAnchorsPer10k = round1((anchorMatches.length * 10000) / safeChars);

  // Build flags
  const flags = [];
  const addFlag = (level, code, message) => flags.push({ level, code, message });

  if (sentenceCount === 0 || charCount < 15) {
    addFlag(
      'FAIL',
      'NO_BODY_TEXT',
      '未提取到有效中文正文（可能输入为空、纯英文或全为标题/表格），无法完成体检',
    );
  } else {
  if (avgSentenceLen > 90) {
    addFlag('FAIL', 'AVG_SENTENCE_LEN', `平均句长 ${avgSentenceLen} 字，超过 90 字上限（建议 45-75 字）`);
  } else if (avgSentenceLen > 80) {
    addFlag('WARN', 'AVG_SENTENCE_LEN', `平均句长 ${avgSentenceLen} 字，偏长（建议 45-75 字）`);
  }

  if (sentenceCount >= 5) {
    if (longSentenceRatio > 0.35) {
      addFlag(
        'FAIL',
        'LONG_SENTENCES',
        `百字以上长句占比 ${round1(longSentenceRatio * 100)}%（${longSents.length}/${sentenceCount} 句），显著高于真人区间（<=25%）`,
      );
    } else if (longSentenceRatio > 0.25) {
      addFlag(
        'WARN',
        'LONG_SENTENCES',
        `百字以上长句占比 ${round1(longSentenceRatio * 100)}%（${longSents.length}/${sentenceCount} 句），偏高（建议 <=25%）`,
      );
    }
  }

  if (sentenceCount >= 10 && shortSentenceRatio < 0.12) {
    addFlag(
      'WARN',
      'LOW_SHORT_SENTENCES',
      `35 字以内短句仅占 ${round1(shortSentenceRatio * 100)}%，节奏发闷（建议 >=12%）`,
    );
  }

  if (sentenceCount >= 10 && semicolonRatio > 0.1) {
    addFlag(
      'WARN',
      'SEMICOLON_OVERUSE',
      `含分号句子占 ${round1(semicolonRatio * 100)}%（${semiSents.length}/${sentenceCount} 句），偏高（建议 <=8%）`,
    );
  }

  if (heCount + yuCount >= 8) {
    if (yuShare > 0.75) {
      addFlag(
        'FAIL',
        'YU_OVERUSE',
        `“与”占“和+与”的 ${round1(yuShare * 100)}%（和=${heCount}, 与=${yuCount}），建议把多数并列“与”改回“和”`,
      );
    } else if (yuShare > 0.65) {
      addFlag(
        'WARN',
        'YU_OVERUSE',
        `“与”占“和+与”的 ${round1(yuShare * 100)}%（和=${heCount}, 与=${yuCount}），偏紧绷`,
      );
    }
  }

  if (charCount >= 2000 && keyiCount === 0 && kePer10k >= 15) {
    addFlag(
      'FAIL',
      'NO_KEYI',
      `全文 ${charCount} 字中“可以”为 0 次，单字“可”高达 ${kePer10k}/万字，明显过度压缩`,
    );
  }

  if (charCount >= 800) {
    if (softWordsPer10k < 15) {
      addFlag(
        'FAIL',
        'LOW_SOFT_WORDS',
        `自然虚词和量词（一个/这些/一些/各种/许多/但是/不过/比如/也/还）仅 ${softWordsPer10k}/万字（建议 >=25）`,
      );
    } else if (softWordsPer10k < 25) {
      addFlag(
        'WARN',
        'LOW_SOFT_WORDS',
        `自然虚词和量词偏少（${softWordsPer10k}/万字，建议 >=25）`,
      );
    }
  }

  if (charCount >= 800 && dePer1k < 20) {
    addFlag(
      'WARN',
      'LOW_DE_DENSITY',
      `“的”字密度偏低（${dePer1k}/千字，真人常在 25-41），注意是否存在无“的”硬压缩名词串`,
    );
  }

  if (highRegVerbsPer10k > 12) {
    addFlag(
      'FAIL',
      'HIGH_REG_VERBS',
      `高调公文动词与汇报黑话密度过高（${highRegVerbsPer10k}/万字，共 ${highRegTotal} 次，目标 <=6）`,
    );
  } else if (highRegVerbsPer10k > 6) {
    addFlag(
      'WARN',
      'HIGH_REG_VERBS',
      `高调公文动词与汇报黑话偏多（${highRegVerbsPer10k}/万字，共 ${highRegTotal} 次，目标 <=6）`,
    );
  }

  if (charCount >= 800 && aiTickPer10k > 15) {
    addFlag(
      'WARN',
      'AI_TICK_WORDS',
      `AI 高频口癖词（高度/层面/促使/难以/极易/亟需/不容忽视/构建）密度偏高（${aiTickPer10k}/万字）`,
    );
  }

  if (sentenceCount >= 10 && threeParallelRatio > 0.2) {
    addFlag(
      'WARN',
      'THREE_PARALLEL_OVERUSE',
      `句内“A、B与C”三连并列占 ${round1(threeParallelRatio * 100)}%（建议 <=20%）`,
    );
  }

  if (threeAbstractParallels.length > 0) {
    addFlag(
      'WARN',
      'THREE_ABSTRACT_PARALLEL',
      `发现 ${threeAbstractParallels.length} 处连续三连“……性/……化”抽象并列`,
    );
  }

  if (charCount >= 800 && quotesPer10k > 10) {
    addFlag(
      'WARN',
      'SCARE_QUOTES',
      `中文双引号频次偏高（${quotesPer10k}/万字，共 ${scareQuotes.length} 处），请核对是否给普通词或自造词乱加引号`,
    );
  }

  if (paraCV !== null && paraCV < 0.4) {
    addFlag(
      'WARN',
      'UNIFORM_PARAGRAPHS',
      `段落字数过于均匀（CV=${paraCV}，真人常见 0.47-0.57），建议拉大核心段与过渡段的详略反差`,
    );
  }

  if (charCount >= 2000 && anchorMatches.length === 0) {
    addFlag(
      'FAIL',
      'NO_STUDY_ANCHORS',
      `长综述（${charCount} 字）未检出具体作者引述或实测研究对比，疑似写成了空心教材概论（切勿编造文献消除此项，应回到真实文献补充具体研究；若缺乏真实文献请停下向用户说明）`,
    );
  }

  if (tailElevations.length > 0) {
    addFlag(
      'WARN',
      'TAIL_ELEVATION',
      `检出 ${tailElevations.length} 处疑似段尾空泛拔高句，请人工核对删改`,
    );
  }

  if (aiFrames.length >= 3 && (aiFrames.length * 10000) / safeChars > 6) {
    addFlag(
      'WARN',
      'AI_FRAMES',
      `套路句架命中偏多（共 ${aiFrames.length} 处），建议改回直白主谓宾`,
    );
  }

  if (
    (policyBuzzTotal >= 4 && policyBuzzPer10k > 10) ||
    policyBuzzPer10k > 15
  ) {
    addFlag(
      'FAIL',
      'POLICY_BUZZWORDS',
      `政策/工程/评述黑话过多（${policyBuzzPer10k}/万字，共 ${policyBuzzTotal} 次），如“全生命周期/红线/前端/末端/归口/张力/流弊/账面/台账”等`,
    );
  } else if (policyBuzzTotal >= 2 || policyBuzzPer10k > 5) {
    addFlag(
      'WARN',
      'POLICY_BUZZWORDS',
      `检出政策/工程/评述黑话（${policyBuzzPer10k}/万字，共 ${policyBuzzTotal} 次），建议换成具体学术表述`,
    );
  }

  if (awkwardTotal >= 3) {
    addFlag(
      'FAIL',
      'AWKWARD_COLLOCATIONS',
      `生造动宾搭配、翻译腔或错位借词过多（共 ${awkwardTotal} 处，${awkwardCollocPer10k}/万字），请逐处改为地道中文学术表达`,
    );
  } else if (awkwardTotal >= 1) {
    addFlag(
      'WARN',
      'AWKWARD_COLLOCATIONS',
      `检出 ${awkwardTotal} 处疑似生造搭配或翻译腔，请人工核对修改`,
    );
  }

  if ((colloquialTotal >= 4 && colloquialPer10k > 8) || colloquialTotal >= 6) {
    addFlag(
      'FAIL',
      'COLLOQUIAL_SLIPS',
      `过度口语化或单字省词过多（${colloquialPer10k}/万字，共 ${colloquialTotal} 次），如“盯着/不够/没配/看清/卡死/抓起来”，请改回标准双音节书面学术词`,
    );
  } else if (colloquialTotal >= 2) {
    addFlag(
      'WARN',
      'COLLOQUIAL_SLIPS',
      `检出 ${colloquialTotal} 处偏口语或单字省词（${colloquialPer10k}/万字），建议补全为规范书面词`,
    );
  }

  if (packedListCount >= 1) {
    addFlag(
      'WARN',
      'PACKED_ABSTRACT_LIST',
      `检出 ${packedListCount} 处长抽象名词串打包（如“从……四方面”或四连概念串），易显假大空，建议拆开说清具体做法`,
    );
  }
  }

  const hasFail = flags.some((f) => f.level === 'FAIL');
  const hasWarn = flags.some((f) => f.level === 'WARN');
  const status = hasFail ? 'FAIL' : hasWarn ? 'WARN' : 'PASS';

  return {
    status,
    charCount,
    paragraphCount,
    sentenceCount,
    metrics: {
      avgSentenceLen,
      longSentenceRatio,
      shortSentenceRatio,
      avgClausesPerSentence,
      semicolonRatio,
      threeParallelRatio,
      yuShare,
      heCount,
      yuCount,
      keyiCount,
      kePer10k,
      softWordsPer10k,
      dePer1k,
      highRegVerbsPer10k,
      policyBuzzPer10k,
      awkwardCollocPer10k,
      colloquialPer10k,
      packedListCount,
      aiTickPer10k,
      quotesPer10k,
      paraCV,
      studyAnchorsPer10k,
    },
    flags,
    hits: {
      longSentences: flaggedLongSents.map((s) => ({
        line: s.line,
        sentenceIndex: s.index,
        cleanLen: s.cleanLen,
        clauseCount: s.clauseCount,
        preview: preview(s.text),
      })),
      semicolonSentences: semiSents.map((s) => ({
        line: s.line,
        sentenceIndex: s.index,
        preview: preview(s.text),
      })),
      highRegVerbs,
      policyBuzzwords,
      awkwardCollocations,
      colloquialSlips,
      packedLists,
      aiTickWords,
      aiFrames,
      scareQuotes,
      tailElevations,
      threeAbstractParallels,
    },
  };
}

export function formatReport(res) {
  const m = res.metrics;
  const out = [];
  out.push(`=== 中文学术文本 AI 味体检报告 [${res.status}] ===`);
  out.push(
    `正文规模：${res.charCount} 字 | ${res.paragraphCount} 段 | ${res.sentenceCount} 句`,
  );
  out.push(
    `单句指标：平均 ${m.avgSentenceLen} 字 | 平均 ${m.avgClausesPerSentence} 分句 | >=100字 ${round1(m.longSentenceRatio * 100)}% | <=35字 ${round1(m.shortSentenceRatio * 100)}% | 分号 ${round1(m.semicolonRatio * 100)}% | 三连并列 ${round1(m.threeParallelRatio * 100)}%`,
  );
  out.push(
    `词级指标：和=${m.heCount} / 与=${m.yuCount} (与占 ${round1(m.yuShare * 100)}%) | 可以=${m.keyiCount} / 单字可=${m.kePer10k}/万字 | 自然虚词=${m.softWordsPer10k}/万字 | “的”=${m.dePer1k}/千字`,
  );
  out.push(
    `文风与落点：高调词=${m.highRegVerbsPer10k}/万字 | 口癖词=${m.aiTickPer10k}/万字 | 双引号=${m.quotesPer10k}/万字 | 段落CV=${m.paraCV ?? 'N/A'} | 具体研究=${m.studyAnchorsPer10k}/万字`,
  );
  out.push(
    `深层细检：政策/工程黑话=${m.policyBuzzPer10k}/万字 | 翻译腔/错搭=${m.awkwardCollocPer10k}/万字 | 过度口语/省词=${m.colloquialPer10k}/万字 | 名词串打包=${m.packedListCount}处`,
  );

  if (res.flags.length === 0) {
    out.push('\n告警汇总：无 FAIL / WARN，整体指标落在真人学术区间。');
  } else {
    out.push('\n告警汇总：');
    for (const f of res.flags) {
      out.push(`  [${f.level}] ${f.code}: ${f.message}`);
    }
  }

  if (res.hits.longSentences.length > 0) {
    out.push(`\n超长/多分句位置（共 ${res.hits.longSentences.length} 句，最多显示前 10 条）：`);
    for (const h of res.hits.longSentences.slice(0, 10)) {
      out.push(`  L${h.line} (第${h.sentenceIndex}句, ${h.cleanLen}字/${h.clauseCount}分句): ${h.preview}`);
    }
  }

  if (
    res.hits.semicolonSentences.length > 0 &&
    res.flags.some((f) => f.code === 'SEMICOLON_OVERUSE')
  ) {
    out.push(`\n分号句位置（共 ${res.hits.semicolonSentences.length} 句，最多显示前 10 条）：`);
    for (const h of res.hits.semicolonSentences.slice(0, 10)) {
      out.push(`  L${h.line} (第${h.sentenceIndex}句): ${h.preview}`);
    }
  }

  if (res.hits.highRegVerbs.length > 0) {
    out.push(`\n高调公文词与黑话命中（共 ${res.hits.highRegVerbs.length} 句，最多显示前 10 条）：`);
    for (const h of res.hits.highRegVerbs.slice(0, 10)) {
      out.push(`  L${h.line} [${h.words.join('、')}]: ${h.preview}`);
    }
  }

  if (res.hits.policyBuzzwords.length > 0) {
    out.push(`\n政策/工程/评述黑话命中（共 ${res.hits.policyBuzzwords.length} 句，最多显示前 10 条）：`);
    for (const h of res.hits.policyBuzzwords.slice(0, 10)) {
      out.push(`  L${h.line} [${h.words.join('、')}]: ${h.preview}`);
    }
  }

  if (res.hits.awkwardCollocations.length > 0) {
    out.push(`\n生造搭配与翻译腔命中（共 ${res.hits.awkwardCollocations.length} 处，最多显示前 10 条）：`);
    for (const h of res.hits.awkwardCollocations.slice(0, 10)) {
      out.push(`  L${h.line} (${h.label}): ${h.match}`);
    }
  }

  if (res.hits.colloquialSlips.length > 0) {
    out.push(`\n过度口语与单字省词命中（共 ${res.hits.colloquialSlips.length} 句，最多显示前 10 条）：`);
    for (const h of res.hits.colloquialSlips.slice(0, 10)) {
      out.push(`  L${h.line} [${h.words.join('、')}]: ${h.preview}`);
    }
  }

  if (res.hits.packedLists.length > 0) {
    out.push(`\n抽象名词串打包命中（共 ${res.hits.packedLists.length} 处，最多显示前 8 条）：`);
    for (const h of res.hits.packedLists.slice(0, 8)) {
      out.push(`  L${h.line}: ${h.match}`);
    }
  }

  if (
    res.hits.aiTickWords.length > 0 &&
    res.flags.some((f) => f.code === 'AI_TICK_WORDS')
  ) {
    out.push(`\n高频口癖词命中（共 ${res.hits.aiTickWords.length} 句，最多显示前 10 条）：`);
    for (const h of res.hits.aiTickWords.slice(0, 10)) {
      out.push(`  L${h.line} [${h.ticks.join('、')}]: ${h.preview}`);
    }
  }

  if (res.hits.aiFrames.length > 0) {
    out.push(`\n套路句架命中（共 ${res.hits.aiFrames.length} 处，最多显示前 8 条）：`);
    for (const h of res.hits.aiFrames.slice(0, 8)) {
      out.push(`  L${h.line} (${h.frame}): ${h.match}`);
    }
  }

  if (res.hits.threeAbstractParallels.length > 0) {
    out.push('\n连续三连“……性/……化”并列：');
    for (const h of res.hits.threeAbstractParallels.slice(0, 8)) {
      out.push(`  L${h.line}: ${h.match}`);
    }
  }

  if (res.hits.tailElevations.length > 0) {
    out.push(`\n疑似段尾空泛拔高句（共 ${res.hits.tailElevations.length} 处，请人工核对）：`);
    for (const h of res.hits.tailElevations.slice(0, 8)) {
      out.push(`  L${h.line}: ${h.preview}`);
    }
  }

  if (res.hits.scareQuotes.length > 0 && res.flags.some((f) => f.code === 'SCARE_QUOTES')) {
    const uniq = [...new Set(res.hits.scareQuotes.map((q) => q.quote))];
    out.push(`\n双引号词组核对（共 ${res.hits.scareQuotes.length} 处）：${uniq.slice(0, 15).join(' ')}`);
  }

  return out.join('\n');
}

function runCli() {
  const args = process.argv.slice(2);
  const usage =
    '用法：node check_ai_tone.mjs <文件路径 | -> [--json]\n说明：对中文学术文本做四层 AI 味客观体检。PASS/WARN 退出码 0，FAIL 退出码 2，参数或读取错误退出码 1。';

  if (args.includes('-h') || args.includes('--help')) {
    console.log(usage);
    process.exit(0);
  }

  const unknownFlags = args.filter(
    (a) => a.startsWith('-') && a !== '-' && a !== '--json',
  );
  if (unknownFlags.length > 0) {
    console.error(`未知选项：${unknownFlags.join(', ')}\n${usage}`);
    process.exit(1);
  }

  const asJson = args.includes('--json');
  const target = args.find((a) => a === '-' || !a.startsWith('-'));

  if (!target && process.stdin.isTTY) {
    console.error(usage);
    process.exit(1);
  }

  let input = '';
  try {
    if (!target || target === '-') {
      input = fs.readFileSync(0, 'utf8');
    } else {
      input = fs.readFileSync(path.resolve(target), 'utf8');
    }
  } catch (err) {
    console.error(`读取输入失败：${err.message}`);
    process.exit(1);
  }

  const result = analyzeText(input);
  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(formatReport(result));
  }
  process.exit(result.status === 'FAIL' ? 2 : 0);
}

if (
  process.argv[1] &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url
) {
  runCli();
}
