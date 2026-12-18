import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import {
  extractBody,
  analyzeText,
  formatReport,
} from '../scripts/check_ai_tone.mjs';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT_PATH = path.join(ROOT_DIR, 'scripts', 'check_ai_tone.mjs');
const STYLE_REF_PATH = path.join(ROOT_DIR, 'references', 'style-contrast.md');
const SCRATCH_DIR = process.env.AI_TONE_CORPUS_DIR || '';

test('extractBody strips BOM, CRLF, YAML frontmatter, markdown noise, captions, references, citations, and English parens', () => {
  const sample = [
    '\uFEFF---',
    'title: 测试论文',
    '---',
    '# 1 引言',
    '【关键词】 法医毒物学；质谱',
    '【中图分类号】 DF795.1',
    '摘要：近年来，液相色谱-高分辨质谱（liquid chromatography-high resolution mass spectrometry, LC-HRMS）在毒物分析中应用很广[1-3]。',
    '表 1 主流平台对比',
    '| 列1 | 列2 |',
    '| --- | --- |',
    '| 内容1 | 内容2 |',
    '```js',
    'const ignored = "刻画 审视 演进";',
    '```',
    '图 1 流程示意',
    'Fig. 1 Flowchart of analysis',
    '这些方法可以处理复杂检材，并且操作比较稳定（中文补充保留）[4, 5]。',
    '【参考文献】',
    '[1] 某某. 高度复杂的演进路径刻画与审视[J]. 某刊, 2020.',
  ].join('\r\n');

  const { paragraphs, sentences } = extractBody(sample);
  assert.equal(paragraphs.length, 2);
  assert.equal(sentences.length, 2);
  assert.ok(!paragraphs[0].clean.includes('LC-HRMS'));
  assert.ok(!paragraphs[0].clean.includes('[1-3]'));
  assert.ok(!paragraphs[0].clean.includes('摘要：'));
  assert.ok(paragraphs[1].clean.includes('中文补充保留'));
  assert.ok(!paragraphs.some((p) => p.raw.includes('刻画')));
  assert.ok(!paragraphs.some((p) => p.raw.includes('列1')));
});

test('extractBody does not split sentences on decimals or Latin/English abbreviations, but handles sci-tech full-stop after Chinese', () => {
  const sample =
    '单核细胞增生李斯特菌（L. monocytogenes）在 pH 7.4 和 0.5~2 mL 乙腈体系下的提取结果见 Fig. 1，且 Smith et al. 在实验中得到一致结论。';
  const { sentences } = extractBody(sample);
  assert.equal(sentences.length, 1);

  const sciTech =
    '随着大数据和人工智能的发展, 深度学习技术应用很广.传统方法无法直接移植到神经网络上.';
  const res2 = extractBody(sciTech);
  assert.equal(res2.sentences.length, 2);
});

test('domain scientific terms ending in 性/化/度 do not trigger false positives, while 3-item abstract 性/化 parallel does', () => {
  const cleanBio =
    '这种化合物的毒性、活性、稳定性、选择性和重复性都比较清楚，它的挥发性和脂溶性会影响提取效率。在细胞实验里，蛋白的磷酸化、泛素化和乙酰化可以改变降解速度，检测方法的灵敏度、精密度和准确度也都能满足要求。';
  const resClean = analyzeText(cleanBio);
  assert.equal(resClean.hits.highRegVerbs.length, 0);
  assert.equal(resClean.hits.threeAbstractParallels.length, 0);

  const aiParallel =
    '法医检材带有信息未知性、高危人群聚集性与高度腐败变质性三大特点，前处理正走向标准协同化、装备自动化与监测智能化。';
  const resAi = analyzeText(aiParallel);
  assert.ok(resAi.hits.threeAbstractParallels.length >= 2);
});

test('short excerpts under 2000 chars do not falsely trigger long-review FAIL flags', () => {
  const shortAbstract =
    '本文梳理了近五年高分辨质谱在毒物筛查中的进展。传统靶向方法依赖对照品，对未知结构容易漏检。全扫描采集和二级谱库比对提高了筛查范围，不过腐败检材里的基质干扰仍然比较明显。后面几节分别讨论了前处理、采集方式和鉴定标准，并提出了两三个待解决的问题。';
  const res = analyzeText(shortAbstract);
  const codes = res.flags.map((f) => f.code);
  assert.ok(!codes.includes('NO_KEYI'));
  assert.ok(!codes.includes('NO_STUDY_ANCHORS'));
  assert.equal(res.metrics.paraCV, null);
});

test('long AI-style draft triggers FAIL flags with accurate line numbers and previews', () => {
  const aiPara =
    '凭借高通量分析与多维谱库协同演进之优势，该方法旨在刻画与审视复杂基质中难以察觉的微量变化，通过构建精准化、智能化与高效化体系以维系检测流程稳定运行，不仅可促使前处理步骤大幅简化，还可依托新型算法弥合既有规范与实践需求之间的差距，从而构成破解行业瓶颈的关键路径；然而在高度异质样本中其表现往往受限于基质干扰，极易诱发假阴性风险，亟待立足实际场景持续重构“全息闭环”治理框架，为相关领域高质量发展提供坚实可靠的理论支撑。';
  const bigDraft = Array.from({ length: 12 }, (_, i) => `## ${i + 1} 节\n\n${aiPara}`).join('\n\n');
  const res = analyzeText(bigDraft);

  assert.equal(res.status, 'FAIL');
  const codes = res.flags.map((f) => f.code);
  assert.ok(codes.includes('YU_OVERUSE'), `Expected YU_OVERUSE in ${codes}`);
  assert.ok(codes.includes('NO_KEYI'), `Expected NO_KEYI in ${codes}`);
  assert.ok(codes.includes('LONG_SENTENCES'), `Expected LONG_SENTENCES in ${codes}`);
  assert.ok(codes.includes('HIGH_REG_VERBS'), `Expected HIGH_REG_VERBS in ${codes}`);
  assert.ok(codes.includes('NO_STUDY_ANCHORS'), `Expected NO_STUDY_ANCHORS in ${codes}`);
  assert.ok(res.hits.longSentences.length >= 12);
  assert.ok(res.hits.longSentences[0].line > 0);
  assert.ok(res.hits.highRegVerbs.length > 0);
  assert.ok(res.hits.aiFrames.length > 0);
  assert.ok(res.hits.tailElevations.length > 0);

  const report = formatReport(res);
  assert.ok(report.includes('FAIL'));
  assert.ok(report.includes('L3'));
});

test('RED 8-sample corpus calibration cleanly separates 3 human 2020 core journals from 5 naive AI drafts', (t) => {
  const humanFiles = [
    'human_pair1_bio.txt',
    'human_pair2_cs.txt',
    'human_pair3_psych.txt',
  ];
  const aiPairFiles = [
    'ai_pair1_bio.txt',
    'ai_pair2_cs.txt',
    'ai_pair3_psych.txt',
  ];
  const aiFreeFiles = [
    'ai_sample4_labsafety.txt',
    'ai_sample5_forensic.txt',
  ];

  const allPresent =
    Boolean(SCRATCH_DIR) &&
    [...humanFiles, ...aiPairFiles, ...aiFreeFiles].every((f) =>
      fs.existsSync(path.join(SCRATCH_DIR, f)),
    );
  if (!allPresent) {
    t.skip('Set AI_TONE_CORPUS_DIR to run optional external corpus calibration');
    return;
  }

  for (const f of humanFiles) {
    const raw = fs.readFileSync(path.join(SCRATCH_DIR, f), 'utf8');
    const res = analyzeText(raw);
    const fails = res.flags.filter((x) => x.level === 'FAIL');
    assert.equal(
      fails.length,
      0,
      `Human journal ${f} unexpectedly triggered FAIL: ${JSON.stringify(fails)}`,
    );
  }

  for (const f of aiPairFiles) {
    const raw = fs.readFileSync(path.join(SCRATCH_DIR, f), 'utf8');
    const res = analyzeText(raw);
    assert.ok(
      res.flags.length > 0,
      `Naive AI pair ${f} should trigger at least one WARN/FAIL flag`,
    );
  }

  for (const f of aiFreeFiles) {
    const raw = fs.readFileSync(path.join(SCRATCH_DIR, f), 'utf8');
    const res = analyzeText(raw);
    assert.equal(
      res.status,
      'FAIL',
      `Naive AI free draft ${f} should trigger FAIL, got ${res.status} (${JSON.stringify(res.flags)})`,
    );
  }
});

test('chemical and drug terms like 依托咪酯 and 蛋白沉淀法 do not trigger buzzword false positives', () => {
  const sample =
    '在法医毒物检验中，依托咪酯在腐败血样里容易发生水解，实验室常用冷乙腈蛋白沉淀法提取样本并去除杂质，再用液相色谱检测。';
  const res = analyzeText(sample);
  assert.equal(res.hits.highRegVerbs.length, 0);
  assert.equal(res.hits.aiFrames.length, 0);
});

test('spaced author citations (Pei 等人), normal review verb 梳理, and short 4-comma sentences are handled accurately', () => {
  const sample =
    '本文系统梳理了相关研究。但是，Pei 等人指出，神经元覆盖在测试中很容易达到 100%。此外，Sun 等人在后续实验里也证实了这一点。';
  const res = analyzeText(sample);
  assert.ok(
    res.metrics.studyAnchorsPer10k > 0,
    'Spaced English surname "Pei 等人" should count as a study anchor',
  );
  assert.equal(
    res.hits.highRegVerbs.length,
    0,
    'Normal academic review verb 梳理 should not trigger highRegVerbs',
  );
  assert.equal(
    res.hits.longSentences.length,
    0,
    'A 36-char sentence with introductory commas should not be flagged as a long sentence',
  );
});

test('CLI supports stdin and --json output with proper exit codes', () => {
  const cleanInput =
    '这些实验结果和以前的研究比较一致。我们可以看到，在不同细胞里这种蛋白的变化并不相同，比如在肝细胞里上升，但是在神经细胞里几乎没有变化。';
  const stdout = execFileSync(process.execPath, [SCRIPT_PATH, '-', '--json'], {
    input: cleanInput,
    encoding: 'utf8',
  });
  const parsed = JSON.parse(stdout);
  assert.equal(parsed.status, 'PASS');
  assert.equal(parsed.sentenceCount, 2);
});

test('extractBody stops at annotated or bold References headings, and NO_STUDY_ANCHORS warns against fabricating studies', () => {
  const sample = [
    '这是一段用于测试参考文献截断逻辑的正常中文学术段落，内容比较平实，没有夹杂高调词。',
    '参考文献（文中引用核实来源）',
    '[1] 施妍, 周莉英, 等. 某期刊测试文献标题一[J]. 法医学杂志, 2021.',
    '[2] 吴永富, 王燕军, 等. 某期刊测试文献标题二[J]. 测试期刊, 2024.',
  ].join('\n');
  const { paragraphs } = extractBody(sample);
  assert.equal(paragraphs.length, 1, 'Annotated 参考文献 heading must stop body extraction');

  const sampleBold = [
    '这是另一段用于测试加粗参考文献标题的正常中文学术段落，句长适中且清楚明了。',
    '**参考文献：**',
    '[1] 杨乔, 等. 测试条目[J]. 中国法医学杂志, 2022.',
  ].join('\n');
  assert.equal(extractBody(sampleBold).paragraphs.length, 1);

  const longNoStudy = Array.from(
    { length: 30 },
    () =>
      '这种分析方法在实际检验中比较常见，操作步骤也不算复杂，可以用来做常规初筛，不过在复杂基质里还是会受到一定干扰，需要结合仪器条件和前处理流程来综合判断。',
  ).join('\n\n');
  const res = analyzeText(longNoStudy);
  const anchorFlag = res.flags.find((f) => f.code === 'NO_STUDY_ANCHORS');
  assert.ok(anchorFlag, 'Expected NO_STUDY_ANCHORS on long draft with zero studies');
  assert.ok(
    anchorFlag.message.includes('切勿编造'),
    'NO_STUDY_ANCHORS should warn against fabricating studies',
  );
});

test('STUDY_ANCHOR_REGEX rejects generic noun lists like 毛发等[1-2] and recognizes APA/English citations', () => {
  const hollow = Array.from(
    { length: 40 },
    () =>
      '该技术在常规筛查中可以处理血液、尿液和毛发等[1-2]，还能覆盖常见农药、兽药和毒素等[3-4]，因此适用范围比较广泛，但是目前还需要继续改进方法。',
  ).join('\n\n');
  const resHollow = analyzeText(hollow);
  assert.equal(
    resHollow.metrics.studyAnchorsPer10k,
    0,
    'Generic noun list ending in 等[1-2] must NOT count as a study anchor',
  );
  assert.ok(resHollow.flags.some((f) => f.code === 'NO_STUDY_ANCHORS'));

  const apaCited = Array.from(
    { length: 12 },
    () =>
      '根据 Smith et al. (2020) 的实验，这种化合物的回收率比较稳定。张伟（2021）在同类样本中也得到相近结果，而 Hutter 等[10]提醒要注意环境烟雾污染。施妍等[1]建立了毛发中多种目标物的检测方法。',
  ).join('\n\n');
  const resApa = analyzeText(apaCited);
  assert.ok(
    resApa.metrics.studyAnchorsPer10k > 20,
    'APA, English et al., and Chinese author-year/predicate citations must count as study anchors',
  );
  assert.ok(!resApa.flags.some((f) => f.code === 'NO_STUDY_ANCHORS'));
});

test('empty or non-body input emits FAIL NO_BODY_TEXT instead of false PASS, and CLI handles --help and exit codes 0/1/2', () => {
  const emptyRes = analyzeText('   \n\n# 仅标题\n');
  assert.equal(emptyRes.status, 'FAIL');
  assert.ok(emptyRes.flags.some((f) => f.code === 'NO_BODY_TEXT'));

  const helpRun = spawnSync(process.execPath, [SCRIPT_PATH, '--help'], {
    encoding: 'utf8',
    timeout: 3000,
  });
  assert.equal(helpRun.status, 0, '--help must exit 0 without hanging');
  assert.ok(helpRun.stdout.includes('用法'));

  const badFlag = spawnSync(process.execPath, [SCRIPT_PATH, '--unknown-flag'], {
    encoding: 'utf8',
    timeout: 3000,
  });
  assert.equal(badFlag.status, 1, 'Unknown CLI flag must exit 1');

  const missingFile = spawnSync(process.execPath, [SCRIPT_PATH, 'nonexistent_file_xyz.txt'], {
    encoding: 'utf8',
    timeout: 3000,
  });
  assert.equal(missingFile.status, 1, 'Missing input file must exit 1');

  const failRun = spawnSync(process.execPath, [SCRIPT_PATH, '-'], {
    input: '',
    encoding: 'utf8',
    timeout: 3000,
  });
  assert.equal(failRun.status, 2, 'Empty stdin must trigger FAIL and exit 2');

  const fileRun = spawnSync(process.execPath, [SCRIPT_PATH, STYLE_REF_PATH, '--json'], {
    encoding: 'utf8',
    timeout: 3000,
  });
  assert.ok([0, 2].includes(fileRun.status), 'CLI file invocation should run cleanly');
  const fileParsed = JSON.parse(fileRun.stdout);
  assert.ok(fileParsed.charCount > 1000);
});

test('extractBody preserves prose starting with 表1/图1, skips plain titles and numbered References, and keeps closing quotes attached', () => {
  const sample = [
    '液相色谱在法医毒物分析中的研究进展',
    '一、前处理技术对比',
    '表1列出了不同前处理方法在腐败检材中的回收率差异，结果显示蛋白沉淀法操作更简便，但基质效应也更明显。',
    '作者在文中写道：“该方法在低浓度下仍然稳定。”随后团队又测试了高浓度样本（见下文说明。）结果表明重复性良好。',
    '## 6 参考文献',
    '[1] 某某. 被忽略的参考条目[J]. 测试期刊, 2024.',
  ].join('\n');

  const { paragraphs, sentences } = extractBody(sample);
  assert.equal(paragraphs.length, 2, 'Should keep prose starting with 表1 and skip title/heading/numbered refs');
  assert.ok(paragraphs[0].clean.startsWith('表1列出了'));
  assert.ok(!sentences.some((s) => s.text.startsWith('”') || s.text.startsWith('）')));
});

test('cross-disciplinary terminology (共聚焦/闭环控制/沉淀出/参与者/饱和/还原) does not trigger false positives, and report includes semicolon/tick/tail hits', () => {
  const sciText =
    '在实验里，研究者利用共聚焦显微镜和聚焦超声观察细胞结构，并用闭环反馈控制维持温度稳定，随后用冷乙腈沉淀出白色蛋白固体。三名参与者比较了饱和溶液的亲和力和硝基还原酶活性，结果和此前报道一致。';
  const resSci = analyzeText(sciText);
  assert.equal(resSci.hits.highRegVerbs.length, 0);
  assert.equal(resSci.metrics.yuCount, 0, '参与者 must not inflate 与 count');
  assert.equal(resSci.metrics.heCount, 3, '饱和/亲和 must not inflate 和 count (only 3 real conjunctions)');

  const semiAndTail = Array.from(
    { length: 12 },
    () =>
      '前处理方法在高度复杂样本里层面很多，难以直接套用；后续流程也极易受基质干扰，亟需优化。这一现象表明调控网络具有高度复杂性，为后续研究提供坚实可靠的理论支撑。',
  ).join('\n\n');
  const resRep = analyzeText(semiAndTail);
  const report = formatReport(resRep);
  assert.ok(resRep.flags.some((f) => f.code === 'TAIL_ELEVATION'));
  assert.ok(resRep.hits.semicolonSentences.length >= 12);
  assert.ok(report.includes('分号句位置'));
  assert.ok(report.includes('高频口癖词命中'));
});

test('v2 rules catch policy/engineering buzzwords, awkward collocations, colloquial slips, and packed lists without false positives on STEM terms', () => {
  const stemClean =
    '液滴的表面张力和肌肉张力都会影响测试结果，蛋白的氨基末端和羧基末端修饰也十分关键。该系统采用前端开发框架和独立存储单元，并在红外线光谱和地震断层监测里记录触发凋亡与染色体结构变异。实验人员关注这些细节，因为常规方法关注不足，且没有配备专用设备，配合标准流程后终于理清了原因，不存在缺乏依据的情况。';
  const resClean = analyzeText(stemClean);
  assert.equal(resClean.hits.policyBuzzwords.length, 0, 'STEM terms must not trigger policyBuzzwords');
  assert.equal(resClean.hits.awkwardCollocations.length, 0, 'STEM terms must not trigger awkwardCollocations');
  assert.equal(resClean.hits.colloquialSlips.length, 0, 'Standard written Chinese must not trigger colloquialSlips');

  const frontLike = [
    '这类实验面对严格的防流失安保红线，本文沿全生命周期关键节点，对比在准入豁免、校内溯源、超强效物质防护和末端销毁上的制度差异。在此基础上，从微量标准品的分类豁免、校级归口和离校交接、安保与暴露防护并重以及区域协作销毁四方面探讨改进路径。',
    '近年来新精神活性物质持续翻新，市场变异造成的供给滞后已经成为各国普遍面对的问题。这种特点和严厉管制之间存在明显张力，一旦外流就会触发严厉的治安和刑事追责，称量纯品也有真实的职业健康隐患，亟待为高校理顺相关机制。',
    '法规以房间为单元定级，虽然挡住了合法渠道的流弊，但落入规定化学通式的衍生物全部纳入管制。第一是前端获取周期长，第二是人手一紧容易流于事后补签，余量低于账面记录，照账估算失真。当前高校检查大多盯着防盗门窗，对暴露关心不够，没配专用称量罩，也没准备拮抗药，末端销毁也受阻。',
  ].join('\n\n');
  const resFront = analyzeText(frontLike);
  assert.equal(resFront.status, 'FAIL');
  const codes = resFront.flags.map((f) => f.code);
  assert.ok(codes.includes('POLICY_BUZZWORDS'), `Expected POLICY_BUZZWORDS in ${codes}`);
  assert.ok(codes.includes('AWKWARD_COLLOCATIONS'), `Expected AWKWARD_COLLOCATIONS in ${codes}`);
  assert.ok(codes.includes('COLLOQUIAL_SLIPS'), `Expected COLLOQUIAL_SLIPS in ${codes}`);
  assert.ok(codes.includes('PACKED_ABSTRACT_LIST'), `Expected PACKED_ABSTRACT_LIST in ${codes}`);

  const report = formatReport(resFront);
  assert.ok(report.includes('政策/工程/评述黑话'));
  assert.ok(report.includes('生造搭配与翻译腔'));
  assert.ok(report.includes('过度口语与单字省词'));
  assert.ok(report.includes('抽象名词串打包'));

  const taizhangRes = analyzeText(
    '实验室需要建立动态台账并完善风险台账管理，确保每笔消耗都记入纸质台账。',
  );
  assert.ok(
    taizhangRes.hits.policyBuzzwords.some((h) => h.words.includes('台账')),
    '台账 must be caught as a policy/administrative buzzword',
  );
});
