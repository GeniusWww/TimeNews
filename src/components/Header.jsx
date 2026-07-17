import './Header.css';

export default function Header({ isFromCache, loading, onRefresh, totalCount, sourceName, onOpenSettings }) {
  return (
    <header className="header">
      <div className="header-left">
        <h1 className="header-title">🍃 新闻速递</h1>
        {sourceName && <span className="header-source">{sourceName}</span>}
        {totalCount > 0 && <span className="header-count">{totalCount} 条</span>}
      </div>
      <div className="header-right">
        {isFromCache && !loading && (
          <span className="header-cache-badge">📦 缓存</span>
        )}
        <button className="header-icon-btn" onClick={onOpenSettings} title="AI 设置">
          ⚙️
        </button>
        <button
          className={`header-refresh-btn${loading ? ' spinning' : ''}`}
          onClick={onRefresh}
          disabled={loading}
          title="刷新数据"
        >
          {loading ? '⏳' : '🔄'}
        </button>
      </div>
    </header>
  );
}
