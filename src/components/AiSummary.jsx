import { useState } from 'react';
import { analyzeNews, hasApiKey } from '../utils/aiService';
import CardPreviewModal from './CardPreviewModal';
import './AiSummary.css';

export default function AiSummary({ newsItem, sourceName, onOpenSettings }) {
  const [pasteContent, setPasteContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('auto');
  const [showModal, setShowModal] = useState(false);

  if (!newsItem) {
    return (
      <div className="ai-panel">
        <div className="ai-empty">
          <div className="ai-empty-icon">🤖</div>
          <p>点击新闻旁的「🤖 AI总结」进行分析</p>
          <p className="ai-empty-hint">也可以先配置 API Key</p>
        </div>
      </div>
    );
  }

  const handleAnalyze = async () => {
    if (!hasApiKey()) { onOpenSettings(); return; }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const content = mode === 'paste' ? pasteContent.trim() : (newsItem.summary || '');
      const data = await analyzeNews(newsItem, content || null);
      setResult(data);
    } catch (err) {
      if (err.message === 'NO_API_KEY') onOpenSettings();
      else if (err.message === 'INVALID_API_KEY') setError('API Key 无效，请检查后重试');
      else if (err.message === 'QUOTA_EXCEEDED') setError('API 额度不足，请充值或更换 Key');
      else setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) { setPasteContent(text); setMode('paste'); }
    } catch { /* 无权限 */ }
  };

  return (
    <div className="ai-panel">
      {/* 新闻信息 */}
      <div className="ai-news-info">
        <h4 className="ai-news-title">{newsItem.title}</h4>
        <span className="ai-news-meta">{newsItem.date} · {sourceName}</span>
      </div>

      {/* 模式切换 + 输入 */}
      <div className="ai-input-section">
        <div className="ai-mode-tabs">
          <button className={`ai-mode-tab${mode === 'auto' ? ' active' : ''}`} onClick={() => setMode('auto')}>
            自动分析
          </button>
          <button className={`ai-mode-tab${mode === 'paste' ? ' active' : ''}`} onClick={() => setMode('paste')}>
            粘贴正文
          </button>
        </div>

        {mode === 'paste' && (
          <div className="ai-paste-area">
            <textarea className="ai-textarea" placeholder="在此粘贴新闻原文…"
              value={pasteContent} onChange={(e) => setPasteContent(e.target.value)} rows={6} />
            <button className="ai-clipboard-btn" onClick={handlePasteFromClipboard}>
              📋 从剪贴板粘贴
            </button>
          </div>
        )}

        {mode === 'auto' && (
          <div className="ai-auto-hint">
            {newsItem.summary
              ? `📄 将基于标题和摘要进行分析（${newsItem.summary.length} 字）。建议粘贴全文以获得更精准的考点提取。`
              : '⚠️ 无摘要信息，建议切换到"粘贴正文"模式或手动输入文章内容'}
          </div>
        )}
      </div>

      {/* 按钮行 */}
      <div className="ai-btn-row">
        <button className="ai-analyze-btn" onClick={handleAnalyze} disabled={loading}>
          {loading ? '⏳ AI 分析中...' : '🤖 开始分析'}
        </button>
        {result && !loading && (
          <button className="ai-share-btn" onClick={() => setShowModal(true)} title="生成可分享的考点卡片">
            🎨 分享
          </button>
        )}
      </div>

      {/* 错误 */}
      {error && (
        <div className="ai-error">
          <span>⚠️ {error}</span>
          <button onClick={handleAnalyze}>重试</button>
        </div>
      )}

      {/* 加载动画 */}
      {loading && (
        <div className="ai-loading">
          <div className="ai-loading-dots"><span /><span /><span /></div>
          <p>AI 正在提取时政考点...</p>
        </div>
      )}

      {/* 结果 */}
      {result && !loading && (
        <div className="ai-result">
          <div className="ai-summary-line">💡 {result.oneLineSummary}</div>

          {/* 江苏关联 */}
          {result.jiangsuConnection && (
            <div className="ai-jiangsu-box">
              <span className="ai-kp-label">🏛️ 江苏本土关联</span>
              {result.jiangsuConnection}
            </div>
          )}

          {/* 知识点卡片 */}
          <div className="ai-kp-list">
            {result.knowledgePoints?.map((kp, i) => (
              <div key={i} className="ai-kp-card">
                <div className="ai-kp-header">
                  <span className="ai-kp-num">📌 考点{i + 1}</span>
                  <span className="ai-kp-tag tag-type">{kp.questionType || '综合'}</span>
                  <span className={`ai-kp-tag tag-prob tag-prob-${(kp.probability || '中')}`}>
                    {kp.probability === '高' ? '🔴' : kp.probability === '中' ? '🟡' : '🟢'} {kp.probability || '中'}概率
                  </span>
                  <span className="ai-kp-tag tag-abc">{kp.abcApplicability || '通用'}</span>
                </div>
                <div className="ai-kp-content">{kp.content}</div>
                <div className="ai-kp-angle"><span className="ai-kp-label">📝 命题角度</span>{kp.examAngle}</div>
                {kp.interferencePattern && (
                  <div className="ai-kp-interference"><span className="ai-kp-label">🎯 干扰方式</span>{kp.interferencePattern}</div>
                )}
                <div className="ai-kp-mistake"><span className="ai-kp-label">⚠️ 易错提示</span>{kp.commonMistake}</div>
              </div>
            ))}
          </div>

          {/* 模拟题 */}
          {result.mockQuestions && result.mockQuestions.length > 0 && (
            <div className="ai-mock-section">
              <h4 className="ai-section-title">📋 模拟出题</h4>
              {result.mockQuestions.map((mq, i) => (
                <div key={i} className="ai-mock-question">
                  <p className="ai-mock-stem"><strong>第{i + 1}题：</strong>{mq.stem}</p>
                  <ul className="ai-mock-options">
                    {mq.options?.map((opt, j) => (
                      <li key={j} className={opt.startsWith(mq.answer + '.') || opt.startsWith(mq.answer + '、') ? 'ai-mock-correct' : ''}>
                        {opt}
                      </li>
                    ))}
                  </ul>
                  <div className="ai-mock-analysis">
                    <span className="ai-kp-label">✅ 答案：{mq.answer}</span>
                    {mq.analysis}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 必记信息 */}
          {result.keyMemoryItems && result.keyMemoryItems.length > 0 && (
            <div className="ai-keymemory">
              <span className="ai-kp-label">🧠 必记信息</span>
              <ol className="ai-km-list">
                {result.keyMemoryItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ol>
            </div>
          )}

          {result.keyTerms && result.keyTerms.length > 0 && (
            <div className="ai-keyterms">
              <span className="ai-kp-label">🏷️ 关键术语</span>
              {result.keyTerms.map((term, i) => (
                <span key={i} className="ai-term-tag">{term}</span>
              ))}
            </div>
          )}

          <div className="ai-meta">
            {result._meta?.isLightweight && '⚠️ 基于标题摘要分析 · '}
            模型: {result._meta?.model || 'unknown'} ·
            {result._meta?.generatedAt && ` ${new Date(result._meta.generatedAt).toLocaleTimeString()}`}
          </div>
        </div>
      )}

      {/* 卡片预览弹框 */}
      <CardPreviewModal
        isOpen={showModal}
        aiResult={result}
        newsItem={newsItem}
        sourceName={sourceName}
        onClose={() => setShowModal(false)}
      />
    </div>
  );
}
