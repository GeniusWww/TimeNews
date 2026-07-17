import './NewsList.css';
import NewsItem from './NewsItem';

export default function NewsList({
  news,
  selectedNewsId,
  onSelect,
  onCard,
  skeleton = false,
  empty = false,
  hasMore = false,
  loadingMore = false,
  onLoadMore,
}) {
  if (skeleton) {
    return (
      <div className="news-list">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="skeleton-item">
            <div className="skeleton-date shimmer" />
            <div className="skeleton-body">
              <div className="skeleton-line shimmer" style={{ width: '85%' }} />
              <div className="skeleton-line shimmer" style={{ width: '60%' }} />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (empty) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📭</div>
        <p className="empty-title">该分类暂无新闻</p>
        <p className="empty-hint">可能是官网尚未更新此栏目</p>
      </div>
    );
  }

  if (!news || news.length === 0) return null;

  return (
    <div className="news-list">
      {news.map((item) => (
        <NewsItem
          key={item.id}
          item={item}
          isSelected={selectedNewsId === item.id}
          onSelect={() => onSelect(item)}
          onCard={() => onCard(item)}
        />
      ))}

      {/* 加载更多按钮 */}
      {hasMore && (
        <div className="load-more-wrap">
          <button
            className="load-more-btn"
            onClick={onLoadMore}
            disabled={loadingMore}
          >
            {loadingMore ? '⏳ 加载中...' : '📥 加载更多新闻'}
          </button>
        </div>
      )}
    </div>
  );
}
