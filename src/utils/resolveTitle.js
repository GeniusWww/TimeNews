/**
 * 延迟解析完整标题 — 当列表页标题以 … 结尾时,
 * 尝试从文章详情页的 <title> 标签中提取完整标题
 *
 * 缓存策略: 已解析的标题存于 Map 中, 页面生命周期内有效
 */

const titleCache = new Map();

/** 判断标题是否被截断 */
export function isTruncated(title) {
  if (!title) return false;
  return title.endsWith('…') || title.endsWith('...');
}

/**
 * 尝试获取完整标题
 * @param {string} url - 文章详情页 URL
 * @param {string} fallbackTitle - 当前（可能截断的）标题
 * @param {number} timeout - 超时毫秒
 * @returns {Promise<string>}
 */
export async function resolveFullTitle(url, fallbackTitle, timeout = 5000) {
  if (!isTruncated(fallbackTitle)) return fallbackTitle;
  if (!url) return fallbackTitle;

  // 检查缓存
  if (titleCache.has(url)) return titleCache.get(url);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);

    // 通过 CORS 代理获取文章页
    const proxyUrl = 'https://corsproxy.io/?' + encodeURIComponent(url);
    const res = await fetch(proxyUrl, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const html = await res.text();

    // 提取 <title> 标签内容
    const titleMatch = html.match(/<title>([^<]*)<\/title>/i);
    if (!titleMatch) throw new Error('未找到 title 标签');

    let fullTitle = titleMatch[1].trim();

    // 去掉常见的网站后缀
    const suffixes = [
      '_江苏省人民政府', '- 江苏省人民政府', '| 江苏省人民政府',
      '_中国政府网', '- 中国政府网', '| 中国政府网',
      '_中央人民政府门户网站', ' - 中央人民政府门户网站',
    ];
    for (const suffix of suffixes) {
      if (fullTitle.endsWith(suffix)) {
        fullTitle = fullTitle.slice(0, -suffix.length).trim();
        break;
      }
    }

    // 如果提取的标题比原文还短，用原文
    if (fullTitle.length < fallbackTitle.replace(/[…\.]+$/, '').length) {
      titleCache.set(url, fallbackTitle);
      return fallbackTitle;
    }

    titleCache.set(url, fullTitle);
    return fullTitle;
  } catch (err) {
    console.warn('解析完整标题失败:', err.message);
    // 缓存失败结果，避免重复请求
    titleCache.set(url, fallbackTitle);
    return fallbackTitle;
  }
}
