/**
 * 卡片渲染器 — 使用 Canvas 2D API 离线渲染新闻标题卡片
 *
 * 输入: newsItem, cardConfig, tabName, sourceName
 * 输出: Canvas 元素 (已绘制完成), 可通过 toBlob()/toDataURL() 导出
 */

import { COLOR_SCHEMES } from './colors';

/**
 * 解析比例字符串
 * @param {string} ratio - 如 "16:9"
 * @returns {{ w: number, h: number }}
 */
function parseRatio(ratio) {
  const [w, h] = ratio.split(':').map(Number);
  return { w, h };
}

/**
 * Canvas 文字自动换行
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text - 原始文本
 * @param {number} maxWidth - 最大像素宽度
 * @returns {string[]} 分行后的文本数组
 */
function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let currentLine = '';

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const testLine = currentLine + char;
    const metrics = ctx.measureText(testLine);

    if (metrics.width > maxWidth && currentLine.length > 0) {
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
 * 渲染卡片到 Canvas
 * @param {Object} newsItem — { title, date, url }
 * @param {Object} config — { ratio, colorScheme, baseWidth }
 * @param {string} tabName — 所属分类名称
 * @param {string} sourceName — 数据来源名称
 * @returns {HTMLCanvasElement} 已绘制完成的 Canvas
 */
export function renderCard(newsItem, config, tabName, sourceName) {
  const colors = COLOR_SCHEMES[config.colorScheme] || COLOR_SCHEMES['gov-red'];
  const ratio = parseRatio(config.ratio);

  const baseW = config.baseWidth;
  const baseH = Math.round(baseW * ratio.h / ratio.w);

  const canvas = document.createElement('canvas');
  canvas.width = baseW;
  canvas.height = baseH;

  const ctx = canvas.getContext('2d');

  // ----- 1. 背景 -----
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, baseW, baseH);

  // ----- 2. 顶部装饰线 -----
  const lineWidth = Math.round(baseW * 0.7);
  const lineX = Math.round((baseW - lineWidth) / 2);
  const lineY = Math.round(baseH * 0.22);
  ctx.fillStyle = colors.accent;
  ctx.fillRect(lineX, lineY, lineWidth, 3);

  // ----- 3. 标题文字（自动换行 + 居中 + 自适应字号）-----
  const titleFontSize = Math.round(baseW * 0.045);
  const maxTextWidth = Math.round(baseW * 0.75);

  ctx.fillStyle = colors.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // 使用系统默认中文字体栈，避免外部字体依赖
  const fontFamily = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "SimHei", "Noto Sans SC", sans-serif';
  ctx.font = `bold ${titleFontSize}px ${fontFamily}`;

  let lines = wrapText(ctx, newsItem.title, maxTextWidth);
  let actualFontSize = titleFontSize;

  // 超过 4 行则缩小字号
  if (lines.length > 4) {
    actualFontSize = Math.round(titleFontSize * 0.75);
    ctx.font = `bold ${actualFontSize}px ${fontFamily}`;
    lines = wrapText(ctx, newsItem.title, maxTextWidth);
  }

  // 仍超过上限则截断
  if (lines.length > 6) {
    lines = lines.slice(0, 6);
    lines[5] = lines[5].replace(/.{1,3}$/, '…');
  }

  const titleStartY = Math.round(baseH * 0.38);
  const textLineHeight = Math.round(actualFontSize * 1.65);

  lines.forEach((line, i) => {
    ctx.fillText(line, Math.round(baseW / 2), titleStartY + i * textLineHeight);
  });

  // ----- 4. 底部信息 -----
  const bottomY = Math.round(baseH * 0.83);
  ctx.fillStyle = colors.accent;
  const bottomLineW = Math.round(baseW * 0.4);
  ctx.fillRect(Math.round((baseW - bottomLineW) / 2), bottomY, bottomLineW, 2);

  const infoFontSize = Math.round(baseW * 0.025);
  ctx.font = `${infoFontSize}px ${fontFamily}`;
  ctx.fillStyle = colors.subtitle;

  const infoParts = [];
  if (newsItem.date) infoParts.push(newsItem.date);
  infoParts.push(`来源：${sourceName} · ${tabName}`);
  const infoText = infoParts.join('  ·  ');
  ctx.fillText(infoText, Math.round(baseW / 2), bottomY + Math.round(baseH * 0.065));

  return canvas;
}

/**
 * 导出 Canvas 为 PNG Blob
 * @param {HTMLCanvasElement} canvas
 * @returns {Promise<Blob|null>}
 */
export function exportToBlob(canvas) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 1.0);
  });
}

/**
 * 导出 Canvas 为 Data URL
 * @param {HTMLCanvasElement} canvas
 * @returns {string}
 */
export function exportToDataUrl(canvas) {
  return canvas.toDataURL('image/png');
}
