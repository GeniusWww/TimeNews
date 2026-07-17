import { useState, useEffect, useRef, useCallback } from 'react';
import { renderAiCard } from '../renderer/aiCardRenderer';
import { renderMockQuestionCard } from '../renderer/mockQuestionCardRenderer';
import { RATIOS, COLOR_SCHEMES, DEFAULT_CARD_CONFIG } from '../renderer/colors';
import { getCardConfig } from '../utils/cache';
import './CardPreviewModal.css';

const FONT_OPTIONS = [
  { value: 'song', label: '宋体' },
  { value: 'hei', label: '黑体' },
  { value: 'kai', label: '楷体' },
];

export default function CardPreviewModal({ isOpen, aiResult, newsItem, sourceName, onClose }) {
  // 卡片类型Tab: 'kp' = 考点卡片, 'mq' = 模拟题
  const [cardTab, setCardTab] = useState('kp');
  const [config, setConfig] = useState(() => {
    const saved = getCardConfig();
    return {
      ratio: saved?.ratio || DEFAULT_CARD_CONFIG.ratio,
      colorScheme: saved?.colorScheme || DEFAULT_CARD_CONFIG.colorScheme,
      fontSizeScale: saved?.fontSizeScale || 100,
      fontStyle: saved?.fontStyle || 'song',
    };
  });
  const [previewUrl, setPreviewUrl] = useState(null);
  const [downloading, setDownloading] = useState(false);
  const canvasRef = useRef(null);

  const hasMq = aiResult?.mockQuestions?.length > 0;

  // 渲染预览
  useEffect(() => {
    if (!isOpen || !aiResult || !newsItem) return;
    const timer = setTimeout(() => {
      try {
        let canvas;
        if (cardTab === 'mq') {
          canvas = renderMockQuestionCard(aiResult, newsItem, {
            ratio: config.ratio, colorScheme: config.colorScheme,
            baseWidth: 1080, fontStyle: config.fontStyle, fontSizeScale: config.fontSizeScale,
          }, sourceName);
        } else {
          canvas = renderAiCard(aiResult, newsItem, {
            ratio: config.ratio, colorScheme: config.colorScheme,
            baseWidth: 1080, fontStyle: config.fontStyle, fontSizeScale: config.fontSizeScale,
          }, sourceName);
        }
        canvasRef.current = canvas;
        setPreviewUrl(canvas.toDataURL('image/png'));
      } catch (err) { console.error('预览失败:', err); }
    }, 150);
    return () => clearTimeout(timer);
  }, [isOpen, aiResult, newsItem, config, sourceName, cardTab]);

  const handleDownload = useCallback(() => {
    if (!canvasRef.current) return;
    setDownloading(true);
    canvasRef.current.toBlob((blob) => {
      if (!blob) { setDownloading(false); return; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const title = (newsItem?.title || 'AI').slice(0, 20);
      const suffix = cardTab === 'mq' ? '模拟题' : '考点';
      a.download = `AI${suffix}_${title}_${config.ratio.replace(':', '-')}.png`;
      a.href = url;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDownloading(false);
    }, 'image/png', 1.0);
  }, [newsItem, config.ratio, cardTab]);

  if (!isOpen) return null;

  const ratioLabel = RATIOS.find(r => r.value === config.ratio)?.label || config.ratio;

  return (
    <div className="cpm-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cpm-modal">
        <div className="cpm-header">
          {/* 卡片类型Tab */}
          <div className="cpm-card-tabs">
            <button className={`cpm-card-tab${cardTab === 'kp' ? ' active' : ''}`} onClick={() => setCardTab('kp')}>
              📌 考点卡片
            </button>
            {hasMq && (
              <button className={`cpm-card-tab${cardTab === 'mq' ? ' active' : ''}`} onClick={() => setCardTab('mq')}>
                📋 模拟题
              </button>
            )}
          </div>
          <button className="cpm-close" onClick={onClose}>✕</button>
        </div>

        {/* 预览 */}
        <div className="cpm-preview" style={{ aspectRatio: config.ratio.replace(':', '/') }}>
          {previewUrl ? (
            <img src={previewUrl} alt="预览" className="cpm-preview-img" />
          ) : (
            <div className="cpm-preview-empty">渲染中...</div>
          )}
        </div>

        {/* 配置 */}
        <div className="cpm-controls">
          <div className="cpm-control-group">
            <label className="cpm-label">比例</label>
            <div className="cpm-chips">
              {RATIOS.map(r => (
                <button key={r.value} className={`cpm-chip${config.ratio === r.value ? ' active' : ''}`}
                  onClick={() => setConfig(p => ({ ...p, ratio: r.value }))}>{r.label}</button>
              ))}
            </div>
          </div>

          <div className="cpm-control-group">
            <label className="cpm-label">配色</label>
            <div className="cpm-chips">
              {Object.entries(COLOR_SCHEMES).map(([key, val]) => (
                <button key={key} className={`cpm-chip cpm-color-chip${config.colorScheme === key ? ' active' : ''}`}
                  onClick={() => setConfig(p => ({ ...p, colorScheme: key }))}>
                  <span className="cpm-color-dot" style={{ background: val.bg }} />{val.label}
                </button>
              ))}
            </div>
          </div>

          <div className="cpm-control-group">
            <label className="cpm-label">字体</label>
            <div className="cpm-chips">
              {FONT_OPTIONS.map(f => (
                <button key={f.value} className={`cpm-chip${config.fontStyle === f.value ? ' active' : ''}`}
                  onClick={() => setConfig(p => ({ ...p, fontStyle: f.value }))}>{f.label}</button>
              ))}
            </div>
          </div>

          <div className="cpm-control-group">
            <label className="cpm-label">字号: {config.fontSizeScale}%</label>
            <input type="range" className="cpm-slider" min="70" max="130" step="5"
              value={config.fontSizeScale} onChange={(e) => setConfig(p => ({ ...p, fontSizeScale: Number(e.target.value) }))} />
          </div>
        </div>

        <div className="cpm-footer">
          <span className="cpm-info">1080px · PNG · {ratioLabel}</span>
          <button className="cpm-btn-cancel" onClick={onClose}>取消</button>
          <button className="cpm-btn-download" onClick={handleDownload} disabled={downloading}>
            {downloading ? '⏳' : '⬇ 下载 PNG'}
          </button>
        </div>
      </div>
    </div>
  );
}
