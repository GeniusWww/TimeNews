import './TabBar.css';

export default function TabBar({ tabs, activeTab, onTabChange }) {
  if (!tabs || tabs.length === 0) return null;

  return (
    <nav className="tab-bar" role="tablist">
      {tabs.map((tab, i) => (
        <button
          key={tab.tabId}
          role="tab"
          className={`tab-btn${i === activeTab ? ' active' : ''}`}
          onClick={() => onTabChange(i)}
          aria-selected={i === activeTab}
        >
          {tab.tabName}
          <span className="tab-count">({tab.news.length})</span>
        </button>
      ))}
    </nav>
  );
}
