/**
 * DeepSeek AI 服务 — 省考行测时政考点分析
 *
 * 功能:
 *   - 调用 DeepSeek Chat Completion API
 *   - 内置省考时政 System Prompt
 *   - 输出结构化 JSON (考点列表)
 *   - 支持正文分析和标题降级分析
 */

const DEEPSEEK_API = 'https://api.deepseek.com/v1/chat/completions';
const DEEPSEEK_PROXY = '/api/deepseek';

// ============= Prompt 模板 =============

// ============= 江苏省考时政命题背景（来自题型研究文档）=============

const EXAM_CONTEXT = `江苏省考行测自2025年起将"政治理论"设为独立模块（约10道题）。
ABC三类试卷差异化命题：A类侧重宏观高质量发展与新质生产力；B类聚焦法治与行政执法；C类围绕基层与乡村治理。
时政考查范围通常覆盖考前一年内的重大事件。核心特色是"本土化极强"——江苏省委省政府重点工作、13个设区市发展实践等本土时政占比远高于其他省份。`;

// ============= 八大题型 + 命题逻辑 =============

const EXAM_TYPES = `1. 重大会议类：考会议名称/时间/核心主题/新增或修改的核心表述/并列要点。命题人抽取一条混入其他会议内容做干扰项。
2. 数字类：考具体经济指标/量化目标/政策数字。通过近似数字设置精确干扰项（30元vs50元、1200万vs1500万）。
3. 新政策表述/新概念类：考新概念定义/新旧表述区分/概念归属。偏爱针对"新词"设置填空或判断题。
4. 领导人讲话类：考核心金句/并列结构要求（"六个要求""五个必须"）/场景定位/选是选非判断。
5. 科技成就类：考"全球首个""国际领先"类成就内容与意义/归属时间/与国家战略关系。江苏本土科技进展也可能涉及。
6. 法律法规类：考新法核心条款/亮点/生效时间/适用范围。B类试卷尤其侧重。
7. 省情省策/江苏本土类：考江苏政府工作报告/省委全会精神/特色政策概念/本土案例与国家政策的结合。江苏最具区分度题型，非江苏考生极易失分。
8. 定性定位类：考政策文件中对工作方向的定性表述（"XX是首要任务""XX是根本保证"）。命题人通过调换不同工作的定位制造错误选项。`;

const INTERFERENCE_RULES = `干扰项规律：
- 绝对化表述（"必须""所有""完全""唯一"）90%为错误选项
- 贴合"以人民为中心""共同富裕""高质量发展"等长期方向的正面表述正确率偏高
- 新旧表述混淆是常见干扰手法
- 跨会议/跨文件的内容混搭是高频干扰方式`;

// ============= System Prompt（主分析提示词）=============

const SYSTEM_PROMPT = `你是一位资深的江苏省公务员考试行测"政治理论"模块命题研究专家，精通ABC三类试卷的命题特点和差异。

${EXAM_CONTEXT}

## 时政题目的八大类型及命题逻辑

${EXAM_TYPES}

${INTERFERENCE_RULES}

## 你的任务

阅读以下时政新闻材料，按以下JSON结构输出考点分析。务必输出完整JSON对象（以{开头、以}结尾），不要只输出数组：

{
  "oneLineSummary": "1-2句话概括材料核心内容",
  "knowledgePoints": [
    {
      "questionType": "从八大类型中匹配（如：领导人讲话类、数字类、新政策表述/新概念类），可多个用'、'分隔",
      "content": "考点内容原文表述，精确到关键信息，50字以内",
      "abcApplicability": "通用 / A类侧重 / B类侧重 / C类侧重",
      "probability": "高 / 中 / 低",
      "probabilityReason": "评估理由（如：江苏本土内容提级/时效性强/有结构化并列要点/会议级别高）",
      "examAngle": "出题人最可能怎么考（选是选非/填空匹配/判断正误等）",
      "interferencePattern": "命题人可能设置的干扰方式（如：新旧表述混淆/跨会议混搭/近似数字干扰/定位张冠李戴）",
      "commonMistake": "考生最容易犯的具体错误"
    }
  ],
  "jiangsuConnection": "该材料与江苏省情的关联分析。有则指出关联点及本土化命题方向；无则说明作为全国性时政在江苏省考中的考查可能性",
  "mockQuestions": [
    {
      "stem": "模拟题题干（贴近江苏省考风格）",
      "type": "单选",
      "options": ["A. ...", "B. ...", "C. ...", "D. ..."],
      "answer": "正确答案（如：B）",
      "analysis": "解析（为什么选这个，为什么不选其他）"
    }
  ],
  "keyMemoryItems": ["必记信息1", "必记信息2", "必记信息3", "必记信息4", "必记信息5"],
  "keyTerms": ["关键术语1", "关键术语2"],
  "suggestedMemoryTip": "针对该材料的记忆技巧建议"
}

## 分析要求

- 只分析有实际命题价值的信息，忽略纯背景性、阐释性文字
- 优先识别结构化内容（并列要点、数字、新概念、定性定位语句）
- 对于江苏本土内容，提高考点概率评级
- 考点概率需考虑时效性（越临近考试的热点概率越高）和重要性（国家级重大事件>省级一般性工作）
- 模拟题选项设计须遵循上述干扰项规律，风格贴近江苏省考真题
- 知识点数量2-5条，宁缺毋滥
- 如果信息不足以提炼考点，knowledgePoints返回空数组，oneLineSummary说明原因`;

// ============= 轻量分析 Prompt（仅标题+摘要）=============

const LIGHTWEIGHT_PROMPT = `你是一位省考行测时政辅导专家。
请仅根据以下新闻标题和摘要，推测可能的时政考点。

${EXAM_CONTEXT}

要求：
- 如果信息不足以提炼考点，knowledgePoints返回空数组
- 每个推测的考点标注 probability: "低"（因信息有限）
- 输出完整JSON对象格式（以{开头、以}结尾），不要只输出数组`;

// ============= JSON Schema (用于 response_format) =============

const OUTPUT_SCHEMA = {
  type: 'object',
  properties: {
    oneLineSummary: { type: 'string', description: '一句话新闻摘要，不超过80字' },
    knowledgePoints: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: { type: 'string', description: '考点分类，如：外交活动、经济政策、民生保障、科技创新、人事任免' },
          examType: { type: 'string', description: '行测题型对应，如：常识判断-时政-外交' },
          content: { type: 'string', description: '考点内容，50字以内' },
          keyDetail: { type: 'string', description: '关键细节：时间/数字/人名/部门' },
          examAngle: { type: 'string', description: '可能的考查角度' },
          commonMistake: { type: 'string', description: '常见错误/易混淆点' },
        },
        required: ['category', 'content', 'examAngle', 'commonMistake'],
      },
    },
    keyTerms: { type: 'array', items: { type: 'string' }, description: '关键术语列表' },
    suggestedMemoryTip: { type: 'string', description: '记忆技巧建议' },
  },
  required: ['oneLineSummary', 'knowledgePoints'],
};

// ============= API Key 管理 =============

export function getApiKey() {
  try {
    return localStorage.getItem('deepseek_api_key') || '';
  } catch {
    return '';
  }
}

export function setApiKey(key) {
  try {
    localStorage.setItem('deepseek_api_key', key.trim());
  } catch {
    // 静默失败
  }
}

export function hasApiKey() {
  return getApiKey().length > 0;
}

// ============= 模型选择 =============

export function getModel() {
  try {
    return localStorage.getItem('deepseek_model') || 'deepseek-v4-flash';
  } catch {
    return 'deepseek-chat';
  }
}

export function setModel(model) {
  try {
    localStorage.setItem('deepseek_model', model);
  } catch {
    // 静默失败
  }
}

// ============= API 调用 =============

/**
 * 分析新闻内容
 * @param {object} newsItem - { title, url, date, summary }
 * @param {string|null} articleContent - 文章正文（null 则使用标题降级分析）
 * @param {object} options - { onProgress? }
 * @returns {Promise<object>} AI 分析结果
 */
export async function analyzeNews(newsItem, articleContent, options = {}) {
  const apiKey = getApiKey();
  if (!apiKey) throw new Error('NO_API_KEY');

  const isLightweight = !articleContent || articleContent.trim().length < 20;

  // 构建 User Prompt
  let userPrompt;
  if (isLightweight) {
    userPrompt = `以下是一条新闻的标题和摘要，请根据有限信息推测可能的时政考点：

【标题】${newsItem.title}
【日期】${newsItem.date || '未知'}
${newsItem.summary ? `【摘要】${newsItem.summary}` : ''}

${LIGHTWEIGHT_PROMPT}`;
  } else {
    // 限制正文长度，避免超出 token 限制
    const maxContentLen = 4000;
    const truncated = articleContent.length > maxContentLen
      ? articleContent.slice(0, maxContentLen) + '\n\n[文章过长，已截取前4000字]'
      : articleContent;

    userPrompt = `请分析以下新闻文章，提取江苏省考行测"政治理论"模块的时政考点：

【标题】${newsItem.title}
【来源】${newsItem.source || '未知'}
【日期】${newsItem.date || '未知'}
【正文】
${truncated}

请以完整 JSON 对象格式输出考点分析。`;
  }

  const body = {
    model: getModel(),
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userPrompt },
    ],
    temperature: 0.3,
    max_tokens: 2000,
  };

  // 尝试直接调用，失败则通过 Vite proxy
  let response;
  try {
    response = await fetch(DEEPSEEK_API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
  } catch {
    // CORS 回退到 proxy
    response = await fetch(DEEPSEEK_PROXY, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });
  }

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    if (response.status === 401) throw new Error('INVALID_API_KEY');
    if (response.status === 402 || response.status === 429) throw new Error('QUOTA_EXCEEDED');
    throw new Error(`API 错误 (${response.status}): ${errText.slice(0, 100)}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  if (!content) throw new Error('API 返回为空');

  // 解析 AI 返回内容 — 需要处理多种可能的格式
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    // 尝试提取最外层 JSON（对象或数组）
    const objMatch = content.match(/\{[\s\S]*\}/);
    const arrMatch = content.match(/\[[\s\S]*\]/);
    if (objMatch) {
      try { parsed = JSON.parse(objMatch[0]); } catch { /* fall through */ }
    } else if (arrMatch) {
      try { parsed = JSON.parse(arrMatch[0]); } catch { /* fall through */ }
    }
    if (!parsed) throw new Error('AI 返回格式异常，无法解析');
  }

  // 规范化：如果是数组，包装为对象
  if (Array.isArray(parsed)) {
    parsed = { knowledgePoints: parsed };
  }

  // 确保必填字段存在
  if (!parsed.oneLineSummary) {
    parsed.oneLineSummary = (newsItem.summary || newsItem.title).slice(0, 80);
  }
  if (!parsed.knowledgePoints || !Array.isArray(parsed.knowledgePoints)) {
    // 尝试备选键名
    const kpKey = Object.keys(parsed).find(k => Array.isArray(parsed[k]) && parsed[k].length > 0 && parsed[k][0].content);
    if (kpKey) {
      parsed.knowledgePoints = parsed[kpKey];
    } else {
      parsed.knowledgePoints = [];
    }
  }

  // 规范化每条知识点：补全缺失字段
  parsed.knowledgePoints = parsed.knowledgePoints.map((kp, i) => ({
    questionType: kp.questionType || kp.category || '综合',
    content: kp.content || '',
    abcApplicability: kp.abcApplicability || '通用',
    probability: kp.probability || (parsed._meta?.isLightweight ? '低' : '中'),
    probabilityReason: kp.probabilityReason || '',
    examAngle: kp.examAngle || kp.examType || '',
    interferencePattern: kp.interferencePattern || '',
    commonMistake: kp.commonMistake || '',
  }));

  // 补全顶层字段
  if (!parsed.jiangsuConnection) parsed.jiangsuConnection = '';
  if (!parsed.mockQuestions) parsed.mockQuestions = [];
  if (!parsed.keyMemoryItems) parsed.keyMemoryItems = (parsed.keyTerms || []).slice(0, 5);
  if (!parsed.keyTerms) parsed.keyTerms = [];

  return {
    ...parsed,
    _meta: {
      generatedAt: new Date().toISOString(),
      model: getModel(),
      isLightweight,
      inputLength: (articleContent || '').length,
    },
  };
}

/**
 * 批量分析新闻列表
 * @param {Array} newsItems - 新闻列表
 * @param {Function} onProgress - 进度回调 (current, total, result?)
 * @param {number} concurrency - 并发数
 * @returns {Promise<Array>}
 */
export async function batchAnalyze(newsItems, onProgress, concurrency = 2) {
  const results = [];
  let completed = 0;

  async function processOne(item) {
    try {
      const result = await analyzeNews(item, null); // 批量模式统一用降级分析
      results.push({ newsItem: item, result, error: null });
    } catch (err) {
      results.push({ newsItem: item, result: null, error: err.message });
    }
    completed++;
    onProgress?.(completed, newsItems.length, results[results.length - 1]);
  }

  // 分批并发
  for (let i = 0; i < newsItems.length; i += concurrency) {
    const batch = newsItems.slice(i, i + concurrency);
    await Promise.all(batch.map(processOne));
  }

  return results;
}
