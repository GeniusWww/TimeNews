import { parseJiangsuHtml } from '../parser/jiangsuParser';
import { parseCentralHtml } from '../parser/centralParser';
import { parseXinhuaHtml, fetchXinhuaPage } from '../parser/xinhuaParser';

export const SOURCES = [
  {
    id: 'jiangsu',
    name: '江苏省政府',
    icon: '🏛️',
    fetchUrl: 'https://www.jiangsu.gov.cn/col/col33686/index.html',
    proxyPath: '/api/jiangsu',
    parser: parseJiangsuHtml,
    // 不支持 load more
    supportsLoadMore: false,
  },
  {
    id: 'central',
    name: '中央政府',
    icon: '🇨🇳',
    fetchUrl: 'https://www.gov.cn/',
    proxyPath: '/api/central',
    parser: parseCentralHtml,
    supportsLoadMore: false,
  },
  {
    id: 'xinhua',
    name: '新华网',
    icon: '📰',
    fetchUrl: 'https://www.news.cn/politics/szlb/index.html',
    proxyPath: '/api/xinhua',
    parser: parseXinhuaHtml,
    supportsLoadMore: true,
    // 加载更多: 每次追加 15 条
    loadMorePageSize: 15,
    loadMoreFn: fetchXinhuaPage,
  },
];

export function getSource(id) {
  return SOURCES.find((s) => s.id === id) || SOURCES[0];
}
