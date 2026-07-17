import { useState, useMemo } from 'react';
import Header from './components/Header';
import SourceBar from './components/SourceBar';
import TabBar from './components/TabBar';
import NewsList from './components/NewsList';
import CardPanel from './components/CardPanel';
import SettingsModal from './components/SettingsModal';
import { useNewsData } from './hooks/useNewsData';
import './App.css';

export default function App() {
  const [sourceId, setSourceId] = useState('jiangsu');
  const { newsData, loading, error, isFromCache, sourceName, refresh, loadMore, loadingMore, hasMore } = useNewsData(sourceId);
  const [activeTab, setActiveTab] = useState(0);
  const [selectedNews, setSelectedNews] = useState(null);
  const [showSettings, setShowSettings] = useState(false);

  const currentTab = useMemo(() => {
    if (!newsData?.tabs) return null;
    return newsData.tabs[activeTab] || null;
  }, [newsData, activeTab]);

  const totalCount = useMemo(() => {
    if (!newsData?.tabs) return 0;
    return newsData.tabs.reduce((sum, t) => sum + t.news.length, 0);
  }, [newsData]);

  const handleSourceChange = (id) => {
    setSourceId(id);
    setActiveTab(0);
    setSelectedNews(null);
  };

  const handleTabChange = (index) => {
    setActiveTab(index);
    setSelectedNews(null);
  };

  return (
    <div className="app">
      <Header
        isFromCache={isFromCache}
        loading={loading}
        onRefresh={refresh}
        totalCount={totalCount}
        sourceName={sourceName}
        onOpenSettings={() => setShowSettings(true)}
      />

      {error && (
        <div className="error-banner">
          <span className="error-icon">⚠️</span>
          <span className="error-text">{error}</span>
          <button className="error-retry-btn" onClick={refresh}>重试</button>
        </div>
      )}

      {!newsData && loading && (
        <div className="first-load"><div className="first-load-icon">⏳</div><p>正在获取最新新闻...</p></div>
      )}

      {!newsData && !loading && error && (
        <div className="first-load first-load-error">
          <div className="first-load-icon">📡</div>
          <p>无法获取新闻数据</p>
          <p className="first-load-hint">{error}</p>
          <button className="error-retry-btn" onClick={refresh}>🔄 重试</button>
        </div>
      )}

      {newsData && (
        <>
          <SourceBar activeSource={sourceId} onSourceChange={handleSourceChange} />
          <TabBar tabs={newsData.tabs} activeTab={activeTab} onTabChange={handleTabChange} />

          <main className="main-content">
            <section className="news-section">
              <NewsList
                news={currentTab?.news}
                selectedNewsId={selectedNews?.id}
                onSelect={(item) => setSelectedNews(selectedNews?.id === item.id ? null : item)}
                onCard={(item) => setSelectedNews(item)}
                empty={currentTab && currentTab.news.length === 0}
                // 加载更多
                hasMore={hasMore}
                loadingMore={loadingMore}
                onLoadMore={loadMore}
              />
            </section>

            <CardPanel
              selectedNews={selectedNews}
              defaultList={currentTab?.news || []}
              tabName={currentTab?.tabName || ''}
              sourceName={newsData.sourceName || sourceName}
              onBackToList={() => setSelectedNews(null)}
              onOpenSettings={() => setShowSettings(true)}
            />
          </main>
        </>
      )}

      <SettingsModal isOpen={showSettings} onClose={() => setShowSettings(false)} />
    </div>
  );
}
