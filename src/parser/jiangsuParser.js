/**
 * 江苏省人民政府 — 要闻动态 解析器
 * URL: https://www.jiangsu.gov.cn/col/col33686/index.html
 */

const SELECTORS = {
  listContainer: 'ul.section-01-list',
  tabItems: ':scope > li',
  newsItem: '.section-01-list-lr',
  titleLink: '.section-01-list-lf > a',
  titleFallback: '.section-01-list-lf > ins',
  summary: '.section-01-list-lf > p',
};

const TAB_META = [
  { tabId: 'yaowen_guanzhu', tabName: '要闻关注', tabUrl: 'https://www.jiangsu.gov.cn/col/col60096/index.html' },
  { tabId: 'bumen_zixun',  tabName: '部门资讯', tabUrl: 'https://www.jiangsu.gov.cn/col/col60085/index.html' },
  { tabId: 'difang_dongtai', tabName: '地方动态', tabUrl: 'https://www.jiangsu.gov.cn/col/col33718/index.html' },
];

const SOURCE_NAME = '江苏省人民政府';

function extractDate(url) {
  const match = url.match(/\/art\/(\d{4})\/(\d{1,2})\/(\d{1,2})\//);
  if (!match) return '';
  return `${match[1]}-${match[2].padStart(2, '0')}-${match[3].padStart(2, '0')}`;
}

function extractId(url) {
  const match = url.match(/art_\d+_\d+/);
  return match ? match[0] : '';
}

function resolveUrl(href) {
  if (!href) return '';
  if (href.startsWith('http')) return href;
  const base = 'https://www.jiangsu.gov.cn';
  return base + (href.startsWith('/') ? '' : '/') + href;
}

export function parseJiangsuHtml(html) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const listUl = doc.querySelector(SELECTORS.listContainer);
  if (!listUl) {
    throw new Error('未找到江苏新闻列表容器 (ul.section-01-list)，页面结构可能已变更');
  }

  const tabLis = listUl.querySelectorAll(SELECTORS.tabItems);
  const tabs = [];

  tabLis.forEach((li, idx) => {
    if (idx >= TAB_META.length) return;

    const newsItems = [];
    const itemDivs = li.querySelectorAll(SELECTORS.newsItem);

    itemDivs.forEach((itemDiv, itemIdx) => {
      const linkEl = itemDiv.querySelector(SELECTORS.titleLink);
      if (!linkEl) return;

      // 优先使用 <ins> 中的完整标题
      const insEl = itemDiv.querySelector(SELECTORS.titleFallback);
      const title = insEl
        ? insEl.textContent.trim()
        : linkEl.textContent.trim();

      const url = resolveUrl(linkEl.getAttribute('href'));
      if (!url) return;

      const date = extractDate(url);
      const id = extractId(url) || `js_${idx}_${itemIdx}`;

      const summaryEl = itemDiv.querySelector(SELECTORS.summary);
      const summary = summaryEl ? summaryEl.textContent.trim() : '';

      newsItems.push({ id, title, url, date, summary });
    });

    if (newsItems.length > 0) {
      tabs.push({
        tabId: TAB_META[idx].tabId,
        tabName: TAB_META[idx].tabName,
        tabUrl: TAB_META[idx].tabUrl,
        news: newsItems,
      });
    }
  });

  if (tabs.length === 0) {
    throw new Error('解析完成但未提取到任何江苏新闻条目');
  }

  return {
    fetchTime: new Date().toISOString(),
    sourceName: SOURCE_NAME,
    sourceUrl: 'https://www.jiangsu.gov.cn/col/col33686/index.html',
    tabs,
  };
}
