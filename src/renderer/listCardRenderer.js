/**
 * 新闻列表卡片渲染器 — 将多条新闻标题渲染为一张汇总卡片
 *
 * 输入: newsItems[], config, sourceName, tabName
 * 输出: Canvas 元素
 */

import { COLOR_SCHEMES } from './colors';

function parseRatio(ratio) {
  const [w, h] = ratio.split(':').map(Number);
  return { w, h };
}

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let currentLine = '';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const testLine = currentLine + char;
    if (ctx.measureText(testLine).width > maxWidth && currentLine.length > 0) {
      lines.push(currentLine);
      currentLine = char;
    } else {
      currentLine = testLine;
    }
  }
  if (currentLine) lines.push(currentLine);
  return lines.length > 0 ? lines : [text];
}

/**
 * 渲染新闻列表汇总卡片
 * @param {Array} newsItems - 新闻条目数组 [{title, date, url}]
 * @param {Object} config - { ratio, colorScheme, baseWidth }
 * @param {string} sourceName - 数据来源
 * @param {string} tabName - 分类名称
 * @returns {HTMLCanvasElement}
 */
export function renderListCard(newsItems, config, sourceName, tabName) {
  const colors = COLOR_SCHEMES[config.colorScheme] || COLOR_SCHEMES['gov-red'];
  const ratio = parseRatio(config.ratio);

  const baseW = config.baseWidth;
  const baseH = Math.round(baseW * ratio.h / ratio.w);

  const canvas = document.createElement('canvas');
  canvas.width = baseW;
  canvas.height = baseH;
  const ctx = canvas.getContext('2d');

  const fontFamily = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "SimHei", sans-serif';
  const padding = Math.round(baseW * 0.08);
  const contentWidth = baseW - padding * 2;

  // ----- 背景 -----
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, baseW, baseH);

  // ----- 顶部标题栏 -----
  const headerFontSize = Math.round(baseW * 0.04);
  ctx.fillStyle = colors.accent;
  ctx.font = `bold ${headerFontSize}px ${fontFamily}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  const headerText = `${sourceName} · ${tabName}`;
  ctx.fillText(headerText, padding, padding);

  // 标题下划线
  const headerY = padding + headerFontSize + Math.round(baseH * 0.015);
  ctx.fillRect(padding, headerY, Math.round(contentWidth * 0.3), 3);

  // ----- 新闻列表 -----
  const listStartY = headerY + Math.round(baseH * 0.03);
  const maxItems = Math.min(newsItems.length, 15);
  const itemFontSize = Math.round(baseW * 0.028);
  const itemLineHeight = Math.round(itemFontSize * 1.9);
  const maxItemWidth = Math.round(contentWidth * 0.85);

  // 日期宽度
  const dateFontSize = Math.round(itemFontSize * 0.8);

  ctx.textBaseline = 'top';

  newsItems.slice(0, maxItems).forEach((item, i) => {
    const y = listStartY + i * itemLineHeight;

    // 序号圆点
    const dotRadius = Math.round(itemFontSize * 0.2);
    ctx.fillStyle = colors.accent;
    ctx.beginPath();
    ctx.arc(padding + dotRadius, y + Math.round(itemFontSize / 2), dotRadius, 0, Math.PI * 2);
    ctx.fill();

    // 标题（单行，超长截断）
    const textX = padding + dotRadius * 4;
    ctx.fillStyle = colors.text;
    ctx.font = `${itemFontSize}px ${fontFamily}`;
    ctx.textAlign = 'left';

    let title = item.title;
    let metrics = ctx.measureText(title);
    if (metrics.width > maxItemWidth) {
      // 逐字缩减
      while (ctx.measureText(title + '…').width > maxItemWidth && title.length > 0) {
        title = title.slice(0, -1);
      }
      title += '…';
    }
    ctx.fillText(title, textX, y);

    // 日期（右对齐）
    if (item.date) {
      ctx.fillStyle = colors.subtitle;
      ctx.font = `${dateFontSize}px ${fontFamily}`;
      ctx.textAlign = 'right';
      ctx.fillText(item.date, baseW - padding, y + Math.round((itemFontSize - dateFontSize) / 2));
    }
  });

  // ----- 底部信息 -----
  const bottomFontSize = Math.round(baseW * 0.022);
  ctx.fillStyle = colors.subtitle;
  ctx.font = `${bottomFontSize}px ${fontFamily}`;
  ctx.textAlign = 'center';
  const bottomText = `共 ${newsItems.length} 条新闻 · 数据来源：${sourceName}`;
  ctx.fillText(bottomText, Math.round(baseW / 2), baseH - padding - bottomFontSize);

  // 底部装饰线
  ctx.fillStyle = colors.accent;
  ctx.fillRect(
    Math.round(baseW * 0.35),
    baseH - padding + Math.round(baseH * 0.01),
    Math.round(baseW * 0.3),
    2
  );

  return canvas;
}
