import { useState, useEffect, useCallback, useRef } from 'react';
import { getSource } from '../sources/registry';
import { getCache, setCache as saveCache } from '../utils/cache';

const CORS_PROXY = 'https://corsproxy.io/?';

async function fetchViaProxy(proxyPath) {
  const res = await fetch(proxyPath);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

async function fetchViaCors(sourceUrl) {
  const res = await fetch(CORS_PROXY + encodeURIComponent(sourceUrl), {
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`CORS 代理 HTTP ${res.status}`);
  return res.text();
}

export function useNewsData(sourceId) {
  const [newsData, setNewsData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [isFromCache, setIsFromCache] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const mountedRef = useRef(true);

  const source = getSource(sourceId);
  const cacheKey = `newsCache_v2_${sourceId}`;

  // 初始加载
  const fetchNews = useCallback(async (showLoading = true) => {
    if (showLoading) { setLoading(true); setCurrentPage(1); }
    setError(null);

    try {
      let html;
      try { html = await fetchViaProxy(source.proxyPath); }
      catch { html = await fetchViaCors(source.fetchUrl); }

      if (!mountedRef.current) return;

      const data = source.parser(html);
      data.fetchTime = new Date().toISOString();
      data.sourceId = source.id;
      data.sourceName = source.name;
      data.sourceUrl = source.fetchUrl;

      setNewsData(data);
      saveCache(cacheKey, data);
      setIsFromCache(false);

      // 判断是否有更多
      if (source.supportsLoadMore && data.tabs[0]?.news?.length >= source.loadMorePageSize) {
        setHasMore(true);
      } else {
        setHasMore(false);
      }
    } catch (err) {
      if (!mountedRef.current) return;
      const cached = getCache(cacheKey);
      if (cached.data) {
        setNewsData(cached.data);
        setIsFromCache(true);
        setError(`数据获取失败（${err.message}），当前显示的是缓存数据`);
      } else {
        setError(`数据获取失败: ${err.message}`);
      }
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [source, cacheKey]);

  // 加载更多
  const loadMore = useCallback(async () => {
    if (!source.supportsLoadMore || !source.loadMoreFn || loadingMore || !hasMore) return;

    setLoadingMore(true);
    try {
      const nextPage = currentPage + 1;
      const newItems = await source.loadMoreFn(nextPage);

      if (!mountedRef.current) return;

      if (newItems.length === 0) {
        setHasMore(false);
      } else {
        setNewsData((prev) => {
          if (!prev) return prev;
          const updated = { ...prev };
          updated.tabs = prev.tabs.map((tab, i) => {
            if (i === 0) {
              return { ...tab, news: [...tab.news, ...newItems] };
            }
            return tab;
          });
          return updated;
        });
        setCurrentPage(nextPage);
        if (newItems.length < source.loadMorePageSize) setHasMore(false);

        // 更新缓存
        saveCache(cacheKey, {
          ...newsData,
          tabs: [{ ...newsData.tabs[0], news: [...newsData.tabs[0].news, ...newItems] }],
        });
      }
    } catch (err) {
      console.warn('加载更多失败:', err.message);
    } finally {
      if (mountedRef.current) setLoadingMore(false);
    }
  }, [source, currentPage, loadingMore, hasMore, newsData, cacheKey]);

  // 初始加载
  useEffect(() => {
    mountedRef.current = true;

    const cached = getCache(cacheKey);
    if (cached.fresh && cached.data) {
      setNewsData(cached.data);
      setIsFromCache(true);
      setLoading(false);
    } else if (cached.data) {
      setNewsData(cached.data);
      setIsFromCache(true);
      fetchNews(false);
    } else {
      fetchNews(true);
    }

    return () => { mountedRef.current = false; };
  }, [sourceId]); // eslint-disable-line react-hooks/exhaustive-deps

  return {
    newsData, loading, error, isFromCache,
    sourceName: source.name,
    refresh: () => fetchNews(true),
    // 加载更多
    loadMore,
    loadingMore,
    hasMore: source.supportsLoadMore && hasMore,
  };
}
