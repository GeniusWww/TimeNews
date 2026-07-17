import './NewsItem.css';

export default function NewsItem({ item, isSelected, onSelect, onCard }) {
  const dateParts = item.date ? item.date.split('-') : [];
  const month = dateParts.length >= 2 ? parseInt(dateParts[1], 10) : null;
  const day = dateParts.length >= 2 ? dateParts[2] : null;

  const handleOpen = (e) => {
    e.stopPropagation();
    if (item.url) window.open(item.url, '_blank', 'noopener');
  };

  const handleCard = (e) => {
    e.stopPropagation();
    onCard(item);
  };

  return (
    <article
      className={`news-item${isSelected ? ' selected' : ''}`}
      onClick={onSelect}
    >
      <div className="news-item-date">
        {day && <span className="news-item-day">{day}</span>}
        {month && <span className="news-item-month">{month}月</span>}
        {!day && !month && <span className="news-item-day">--</span>}
      </div>

      <div className="news-item-body">
        <h3 className="news-item-title">{item.title}</h3>
        {item.summary && <p className="news-item-summary">{item.summary}</p>}
      </div>

      <div className="news-item-actions">
        <button className="btn btn-card" onClick={handleCard}>
          🎨 卡片
        </button>
        <button className="btn btn-link" onClick={handleOpen}>
          原文 ↗
        </button>
      </div>
    </article>
  );
}
