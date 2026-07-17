/**
 * 新华网 · 时政联播 解析器
 * URL: https://www.news.cn/politics/szlb/index.html
 *
 * 结构:
 *   #content-list > .item.item-style2 > .txt > .tit > a
 *
 * 分页:
 *   首屏 15 条 (startNumber: 15, pageSize: 15)
 *   点击"查看更多"加载下一页 (Xhwpage Vue 组件)
 */

const SELECTORS = {
  listContainer: '#content-list',
  newsItem: '.item.item-style2',
  titleLink: '.txt .tit a',
};

const TAB_META = [
  { tabId: 'shizhenglianbo', tabName: '时政联播', tabUrl: 'https://www.news.cn/politics/szlb/index.html' },
];

const SOURCE_NAME = '新华网';
const SOURCE_URL = 'https://www.news.cn/politics/szlb/index.html';

function extractDate(url) {
  const match = url.match(/\/(\d{4})(\d{2})(\d{2})\//);
  if (match) return `${match[1]}-${match[2]}-${match[3]}`;
  return '';
}

function extractId(url, fallbackIdx) {
  const match = url.match(/\/politics\/\d+\/([a-f0-9]+)\/c\.html/);
  // 完整 UUID + 序号确保绝对唯一
  return match ? `xh_${match[1]}_${fallbackIdx}` : `xh_item_${fallbackIdx}`;
}

function resolveUrl(href) {
  if (!href) return '';
  if (href.startsWith('http')) return href;
  return 'https://www.news.cn' + (href.startsWith('/') ? '' : '/') + href;
}

/**
 * 解析新华网时政联播 HTML
 */
export function parseXinhuaHtml(html) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const container = doc.querySelector(SELECTORS.listContainer);
  if (!container) {
    throw new Error('未找到新华网新闻列表容器 (#content-list)，页面结构可能已变更');
  }

  const items = container.querySelectorAll(SELECTORS.newsItem);
  const newsItems = [];

  items.forEach((itemDiv, idx) => {
    const linkEl = itemDiv.querySelector(SELECTORS.titleLink);
    if (!linkEl) return;

    const title = linkEl.textContent.trim();
    const url = resolveUrl(linkEl.getAttribute('href'));
    if (!url || !title) return;

    const date = extractDate(url);
    const id = extractId(url, idx);

    newsItems.push({ id, title, url, date, summary: '' });
  });

  if (newsItems.length === 0) {
    throw new Error('解析完成但未提取到任何新华网新闻条目');
  }

  return {
    fetchTime: new Date().toISOString(),
    sourceName: SOURCE_NAME,
    sourceUrl: SOURCE_URL,
    tabs: [{
      ...TAB_META[0],
      news: newsItems,
    }],
  };
}

/**
 * 加载更多新华网新闻（第 N 页）
 * @param {number} page - 页码 (2, 3, ...)
 * @returns {Promise<Array>} 新闻条目数组
 */
export async function fetchXinhuaPage(page) {
  // 尝试多种分页 URL 格式
  const urls = [
    `https://www.news.cn/politics/szlb/index_${page}.html`,
    `https://www.news.cn/politics/szlb/index.html?page=${page}`,
  ];

  let lastError;
  for (const url of urls) {
    try {
      const proxyUrl = 'https://corsproxy.io/?' + encodeURIComponent(url);
      const res = await fetch(proxyUrl, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) continue;

      const html = await res.text();
      const data = parseXinhuaHtml(html);
      return data.tabs[0]?.news || [];
    } catch (err) {
      lastError = err;
      continue;
    }
  }

  throw lastError || new Error('无法加载更多新闻');
}
