import { useState, useEffect, useRef, useCallback } from 'react';
import { renderCard, exportToBlob } from '../renderer/cardRenderer';
import { renderListCard } from '../renderer/listCardRenderer';
import { RATIOS, DEFAULT_CARD_CONFIG } from '../renderer/colors';
import { getCardConfig, setCardConfig } from '../utils/cache';
import { isTruncated, resolveFullTitle } from '../utils/resolveTitle';
import AiSummary from './AiSummary';
import './CardPanel.css';

const COLOR_OPTIONS = [
  { value: 'gov-red', label: '🔴 政务红' },
  { value: 'gov-blue', label: '🔵 政务蓝' },
  { value: 'classic-black', label: '⚫ 经典黑' },
  { value: 'fresh-green', label: '🟢 清新绿' },
];

export default function CardPanel({
  selectedNews,
  defaultList,
  tabName,
  sourceName,
  onBackToList,
  onOpenSettings,
}) {
  // Tab: 'card' | 'ai'
  const [activeTab, setActiveTab] = useState('card');
  const [config, setConfig] = useState(() => {
    const saved = getCardConfig();
    return saved || { ...DEFAULT_CARD_CONFIG };
  });
  const [previewUrl, setPreviewUrl] = useState(null);
  const [rendering, setRendering] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [toast, setToast] = useState('');
  const [resolvedTitle, setResolvedTitle] = useState(null);
  const canvasRef = useRef(null);
  const renderTimerRef = useRef(null);

  const isSingleMode = !!selectedNews;
  const isListMode = !isSingleMode && defaultList.length > 0;
  const hasContent = isSingleMode || (isListMode && defaultList.length > 0);

  // AI 分析目标：选中单条 → 单条，否则 → 不传（展示空状态）
  const aiNewsItem = selectedNews || null;

  // 标题解析
  useEffect(() => {
    let cancelled = false;
    async function resolve(news) {
      if (!news || !isTruncated(news.title)) { setResolvedTitle(null); return; }
      const full = await resolveFullTitle(news.url, news.title);
      if (!cancelled) setResolvedTitle(full !== news.title ? full : null);
    }
    if (isSingleMode) resolve(selectedNews);
    else setResolvedTitle(null);
    return () => { cancelled = true; };
  }, [selectedNews, isSingleMode]);

  // 卡片渲染
  const doRender = useCallback(() => {
    if (!hasContent || activeTab !== 'card') return;
    setRendering(true);
    clearTimeout(renderTimerRef.current);
    renderTimerRef.current = setTimeout(() => {
      try {
        let canvas;
        if (isListMode) {
          canvas = renderListCard(defaultList, config, sourceName, tabName);
        } else if (selectedNews) {
          const item = resolvedTitle ? { ...selectedNews, title: resolvedTitle } : selectedNews;
          canvas = renderCard(item, config, tabName, sourceName);
        }
        if (canvas) {
          setPreviewUrl(canvas.toDataURL('image/png'));
          canvasRef.current = canvas;
        }
      } catch (err) { console.error('渲染失败:', err); } finally { setRendering(false); }
    }, 200);
  }, [hasContent, isListMode, selectedNews, defaultList, config, tabName, sourceName, resolvedTitle, activeTab]);

  useEffect(() => {
    if (activeTab === 'card') doRender();
    return () => clearTimeout(renderTimerRef.current);
  }, [activeTab, hasContent, config, doRender]);

  useEffect(() => { setCardConfig(config); }, [config]);

  const showToastMsg = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  };

  const updateConfig = (key, value) => setConfig(prev => ({ ...prev, [key]: value }));

  const handleDownload = async () => {
    if (!canvasRef.current || !previewUrl) return;
    setDownloading(true);
    try {
      const blob = await fetch(previewUrl).then(r => r.blob());
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = (isListMode ? `${sourceName}_${tabName}_列表` : (selectedNews?.title || '卡片').slice(0, 30)) + '.png';
      a.href = url;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToastMsg('✅ 已下载');
    } catch {
      try {
        const blob = await exportToBlob(canvasRef.current);
        if (!blob) throw new Error('fail');
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.download = '卡片.png';
        a.href = url;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToastMsg('✅ 已下载');
      } catch { showToastMsg('❌ 下载失败'); }
    } finally { setDownloading(false); }
  };

  // ====== Tab 内容 ======

  const renderCardTab = () => (
    <>
      <div className="card-panel-header">
        <h3 className="card-panel-title">
          {isListMode ? `📋 ${tabName} · ${defaultList.length} 条` : isSingleMode ? '🎨 单条卡片' : '📋 列表卡片'}
        </h3>
        {isSingleMode && (
          <button className="back-to-list-btn" onClick={onBackToList}>← 返回列表</button>
        )}
      </div>

      {resolvedTitle && <div className="resolved-banner">💡 已从原文获取完整标题</div>}

      {!hasContent ? (
        <div className="card-preview card-preview-empty">
          <div className="card-empty-text">暂无数据</div>
        </div>
      ) : (
        <>
          <div className="card-preview" style={{ aspectRatio: config.ratio.replace(':', '/') }}>
            {previewUrl ? (
              <img src={previewUrl} alt="预览" className={`card-preview-img${rendering ? ' rendering' : ''}`} />
            ) : (
              <div className="card-empty-text">渲染中...</div>
            )}
          </div>

          <div className="card-config">
            <div className="config-row">
              <label className="config-label">比例</label>
              <select className="config-select" value={config.ratio} onChange={e => updateConfig('ratio', e.target.value)}>
                {RATIOS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
            <div className="config-row">
              <label className="config-label">配色</label>
              <div className="color-swatches">
                {COLOR_OPTIONS.map(c => (
                  <button key={c.value} className={`color-swatch${config.colorScheme === c.value ? ' active' : ''}`}
                    onClick={() => updateConfig('colorScheme', c.value)} title={c.label}>{c.label}</button>
                ))}
              </div>
            </div>
            {isListMode && <p className="list-card-hint">显示当前分类前 15 条新闻标题及日期</p>}
            <button className="btn-download" onClick={handleDownload} disabled={downloading || rendering || !previewUrl}>
              {downloading ? '⏳ 生成中...' : '⬇ 下载卡片 PNG'}
            </button>
          </div>
        </>
      )}
    </>
  );

  const renderAiTab = () => (
    <AiSummary
      newsItem={aiNewsItem}
      sourceName={sourceName}
      onOpenSettings={onOpenSettings}
    />
  );

  // ====== Render ======
  return (
    <aside className="card-panel">
      {/* Tab 切换 */}
      <div className="panel-tabs">
        <button className={`panel-tab${activeTab === 'card' ? ' active' : ''}`} onClick={() => setActiveTab('card')}>
          📋 卡片
        </button>
        <button className={`panel-tab${activeTab === 'ai' ? ' active' : ''}`} onClick={() => setActiveTab('ai')}>
          🤖 AI总结
        </button>
      </div>

      <div className="panel-tab-content">
        {activeTab === 'card' ? renderCardTab() : renderAiTab()}
      </div>

      {toast && <div className="card-toast">{toast}</div>}
    </aside>
  );
}
