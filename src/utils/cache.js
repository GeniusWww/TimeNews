/**
 * 本地缓存管理 — 基于 localStorage
 * 支持按 sourceId 分 key 存储
 */

const CARD_CONFIG_KEY = 'cardConfig';

/**
 * 写入新闻缓存
 * @param {string} key — 缓存键名
 * @param {object} data — 解析后的新闻数据
 */
export function setCache(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.warn('新闻缓存写入失败:', e.message);
  }
}

/**
 * 读取新闻缓存
 * @param {string} key — 缓存键名
 * @returns {{ fresh: boolean, data: object|null }}
 */
export function getCache(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { fresh: false, data: null };
    const parsed = JSON.parse(raw);
    if (!parsed?.fetchTime || !parsed?.tabs) return { fresh: false, data: null };

    const cacheDate = new Date(parsed.fetchTime);
    const today = new Date();
    const fresh =
      cacheDate.getFullYear() === today.getFullYear() &&
      cacheDate.getMonth() === today.getMonth() &&
      cacheDate.getDate() === today.getDate();

    return { fresh, data: parsed };
  } catch {
    return { fresh: false, data: null };
  }
}

/**
 * 读取用户卡片配置偏好
 */
export function getCardConfig() {
  try {
    const raw = localStorage.getItem(CARD_CONFIG_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/**
 * 保存用户卡片配置偏好
 */
export function setCardConfig(config) {
  try {
    localStorage.setItem(CARD_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // 静默失败
  }
}
