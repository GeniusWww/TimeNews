/**
 * 中国政府网 — 中央人民政府门户网站 解析器
 * URL: https://www.gov.cn/
 *
 * 提取栏目: 要闻、最新政策、政策解读
 */

const SECTION_CONFIG = [
  {
    containerSelector: '#index_ywowen',
    itemSelector: 'ul > li',
    linkSelector: 'a',
    tabId: 'yaowen',
    tabName: '要闻',
    tabUrl: 'https://www.gov.cn/yaowen/liebiao/',
  },
  {
    containerSelector: '#index_zxzc',
    itemSelector: 'ul > li',
    linkSelector: 'a',
    tabId: 'zuixin_zhengce',
    tabName: '最新政策',
    tabUrl: 'https://www.gov.cn/zhengce/index.htm',
  },
  {
    containerSelector: '#index_zcjd',
    itemSelector: 'ul > li',
    linkSelector: 'a',
    tabId: 'zhengce_jiedu',
    tabName: '政策解读',
    tabUrl: 'https://www.gov.cn/zhengce/jiedu/',
  },
];

const SOURCE_NAME = '中国政府网';

/**
 * 从中央政府的 URL 提取日期
 * 格式: /202607/content_7075834.htm → '2026-07'
 *        /20260717/content_xxx.htm (如果有天级) → '2026-07-17'
 */
function extractDate(url) {
  // 尝试天级精度
  const dayMatch = url.match(/\/(\d{4})(\d{2})(\d{2})\//);
  if (dayMatch) {
    return `${dayMatch[1]}-${dayMatch[2]}-${dayMatch[3]}`;
  }
  // 月级精度
  const monthMatch = url.match(/\/(\d{4})(\d{2})\//);
  if (monthMatch) {
    return `${monthMatch[1]}-${monthMatch[2]}`;
  }
  return '';
}

function extractId(url) {
  const match = url.match(/content_(\d+)/);
  return match ? `central_${match[1]}` : '';
}

function resolveUrl(href) {
  if (!href) return '';
  if (href.startsWith('http')) return href;
  const base = 'https://www.gov.cn';
  return base + (href.startsWith('/') ? '' : '/') + href;
}

export function parseCentralHtml(html) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');

  const tabs = [];

  SECTION_CONFIG.forEach((section, secIdx) => {
    const container = doc.querySelector(section.containerSelector);
    if (!container) {
      console.warn(`中央 parser: 未找到容器 ${section.containerSelector}`);
      return;
    }

    const items = container.querySelectorAll(section.itemSelector);
    const newsItems = [];

    items.forEach((item, itemIdx) => {
      // 跳过包含图片的链接（不是新闻条目）
      const linkEl = item.querySelector(section.linkSelector);
      if (!linkEl) return;

      const url = resolveUrl(linkEl.getAttribute('href'));
      if (!url) return;

      // 跳过非新闻链接（如更多链接、分类链接等）
      if (url.includes('/gwyzzjg/') || url.includes('/guoqing/')) return;
      if (linkEl.querySelector('img')) return;

      const title = linkEl.textContent.trim();
      if (!title || title.length < 3) return;

      const date = extractDate(url);
      const id = extractId(url) || `central_${secIdx}_${itemIdx}`;

      newsItems.push({ id, title, url, date, summary: '' });
    });

    if (newsItems.length > 0) {
      tabs.push({
        tabId: section.tabId,
        tabName: section.tabName,
        tabUrl: section.tabUrl,
        news: newsItems,
      });
    }
  });

  if (tabs.length === 0) {
    throw new Error('解析完成但未提取到任何中央政府新闻条目');
  }

  return {
    fetchTime: new Date().toISOString(),
    sourceName: SOURCE_NAME,
    sourceUrl: 'https://www.gov.cn/',
    tabs,
  };
}
