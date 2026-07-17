/**
 * AI 总结考点卡片渲染器（完整版）
 *
 * 输入: aiResult (含 knowledgePoints/mockQuestions/keyMemoryItems 等), newsItem, config, sourceName
 * 输出: Canvas 元素
 */

import { COLOR_SCHEMES } from './colors';

const FONT_FAMILIES = {
  song: '"Noto Serif SC", "SimSun", "宋体", serif',
  hei: '"PingFang SC", "Microsoft YaHei", "SimHei", "黑体", sans-serif',
  kai: '"KaiTi", "STKaiti", "楷体", serif',
};

function parseRatio(ratio) {
  const [w, h] = ratio.split(':').map(Number);
  return { w, h };
}

function wrapLines(ctx, text, maxWidth) {
  const lines = [];
  let cur = '';
  for (let i = 0; i < text.length; i++) {
    const test = cur + text[i];
    if (ctx.measureText(test).width > maxWidth && cur.length > 0) {
      lines.push(cur);
      cur = text[i];
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines.length > 0 ? lines : [text];
}

/** 在高度不足时渲染省略号提示 */
function drawFadeIndicator(ctx, x, y, w, baseW) {
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.font = `${Math.round(baseW * 0.02)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('··· 更多内容请查看线上版 ···', x + w / 2, y);
}

export function renderAiCard(aiResult, newsItem, config, sourceName) {
  const colors = COLOR_SCHEMES[config.colorScheme] || COLOR_SCHEMES['gov-red'];
  const { w: rw, h: rh } = parseRatio(config.ratio);
  const baseW = config.baseWidth;
  const baseH = Math.round(baseW * rh / rw);
  const fontFamily = FONT_FAMILIES[config.fontStyle] || FONT_FAMILIES.song;
  const scale = (config.fontSizeScale || 100) / 100;

  const canvas = document.createElement('canvas');
  canvas.width = baseW;
  canvas.height = baseH;
  const ctx = canvas.getContext('2d');

  const pad = Math.round(baseW * 0.05);
  const cw = baseW - pad * 2;
  let y = pad;

  // ----- 背景 -----
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, baseW, baseH);

  // ===== 标题 =====
  const tfs = Math.round(baseW * 0.036 * scale);
  ctx.fillStyle = colors.text;
  ctx.font = `bold ${tfs}px ${fontFamily}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  const titleLines = wrapLines(ctx, newsItem.title, cw);
  titleLines.forEach((line) => {
    if (y + tfs > baseH - pad) return;
    ctx.fillText(line, pad, y);
    y += Math.round(tfs * 1.45);
  });

  // 装饰线
  y += Math.round(baseH * 0.005);
  ctx.fillStyle = colors.accent;
  ctx.fillRect(pad, y, Math.round(cw * 0.25), 2);
  y += Math.round(baseH * 0.018);

  // ===== 摘要 + 江苏关联 =====
  const sfs = Math.round(baseW * 0.02 * scale);
  ctx.fillStyle = colors.subtitle;
  ctx.font = `${sfs}px ${fontFamily}`;

  if (aiResult.oneLineSummary) {
    const slines = wrapLines(ctx, '💡 ' + aiResult.oneLineSummary, cw);
    slines.forEach((line) => {
      if (y + sfs > baseH - pad * 3) return;
      ctx.fillText(line, pad, y);
      y += Math.round(sfs * 1.5);
    });
  }

  if (aiResult.jiangsuConnection) {
    const jc = '🏛️ ' + aiResult.jiangsuConnection;
    const jlines = wrapLines(ctx, jc, cw);
    if (jlines.length > 2) jlines.length = 2;
    jlines.forEach((line) => {
      if (y + sfs > baseH - pad * 3) return;
      ctx.fillText(line, pad, y);
      y += Math.round(sfs * 1.5);
    });
  }

  y += Math.round(baseH * 0.008);

  // ===== 知识点（紧凑卡片）=====
  const kp = aiResult.knowledgePoints || [];
  const maxKp = Math.min(kp.length, 4);

  const footerReserve = Math.round(baseH * 0.06);
  const remainingH = baseH - y - footerReserve;
  const kpBlockH = Math.floor(remainingH / maxKp);
  const kpfs = Math.round(Math.min(baseW * 0.018, kpBlockH / 6) * scale);

  for (let i = 0; i < maxKp; i++) {
    const point = kp[i];
    if (y + kpBlockH > baseH - footerReserve) break;

    const cY = y;
    const cH = kpBlockH - Math.round(baseH * 0.004);

    // 卡片背景
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.roundRect(pad, cY, cw, cH, Math.round(baseW * 0.01));
    ctx.fill();

    const ip = Math.round(baseW * 0.022);
    let cy = cY + ip;

    // 编号 + 题型 + 概率
    const hfs = Math.round(kpfs * 1.1);
    ctx.fillStyle = colors.accent;
    ctx.font = `bold ${hfs}px ${fontFamily}`;
    ctx.fillText(`📌${i + 1} ${point.questionType || ''}`, pad + ip, cy);

    // 概率标签
    const probBadge = { '高': '🔴高', '中': '🟡中', '低': '🟢低' }[point.probability] || '';
    if (probBadge) {
      ctx.fillStyle = colors.subtitle;
      ctx.font = `${Math.round(kpfs * 0.75)}px ${fontFamily}`;
      ctx.textAlign = 'right';
      ctx.fillText(probBadge, baseW - pad - ip, cy);
      ctx.textAlign = 'left';
    }
    cy += Math.round(hfs * 1.45);

    // 考点内容
    ctx.fillStyle = colors.text;
    ctx.font = `bold ${kpfs}px ${fontFamily}`;
    const clines = wrapLines(ctx, point.content || '', cw - ip * 2);
    clines.slice(0, 2).forEach((line) => {
      if (cy + kpfs > cY + cH - ip) return;
      ctx.fillText(line, pad + ip, cy);
      cy += Math.round(kpfs * 1.3);
    });

    // 命题角度 + 干扰方式
    const sfs2 = Math.round(kpfs * 0.8);
    ctx.fillStyle = colors.subtitle;
    ctx.font = `${sfs2}px ${fontFamily}`;
    const angleLine = '📝' + (point.examAngle || '').slice(0, 50);
    const angleWrapped = wrapLines(ctx, angleLine, cw - ip * 2);
    angleWrapped.slice(0, 1).forEach((line) => {
      if (cy + sfs2 > cY + cH - ip) return;
      ctx.fillText(line, pad + ip, cy);
      cy += Math.round(sfs2 * 1.25);
    });

    y = cY + cH + Math.round(baseH * 0.003);
  }

  // ===== 模拟题（1道，紧凑展示）=====
  const mq = aiResult.mockQuestions || [];
  const firstMq = mq.length > 0 ? mq[0] : null;
  if (firstMq && y + baseH * 0.1 < baseH - pad * 2) {
    const mfs = Math.round(baseW * 0.017 * scale);
    const mqH = Math.round(baseH * 0.085);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.beginPath();
    ctx.roundRect(pad, y, cw, mqH, Math.round(baseW * 0.008));
    ctx.fill();

    const ip = Math.round(baseW * 0.02);
    let my = y + ip;

    ctx.fillStyle = colors.accent;
    ctx.font = `bold ${mfs}px ${fontFamily}`;
    ctx.textAlign = 'left';
    const stem = `📋 模拟题${mq.length > 1 ? '(1/' + mq.length + ')' : ''}: ${(firstMq.stem || '').slice(0, 50)}...`;
    const stemWrapped = wrapLines(ctx, stem, cw - ip * 2);
    stemWrapped.slice(0, 1).forEach(line => {
      ctx.fillText(line, pad + ip, my);
      my += Math.round(mfs * 1.35);
    });

    // 选项
    const ofs = Math.round(mfs * 0.8);
    ctx.fillStyle = colors.subtitle;
    ctx.font = `${ofs}px ${fontFamily}`;
    const opts = (firstMq.options || []).slice(0, 4).join('  ');
    const optWrapped = wrapLines(ctx, opts, cw - ip * 2);
    optWrapped.slice(0, 1).forEach(line => {
      if (my + ofs > y + mqH) return;
      ctx.fillText(line, pad + ip, my);
      my += Math.round(ofs * 1.3);
    });

    // 答案标记
    ctx.fillStyle = '#4CAF50';
    ctx.font = `bold ${ofs}px ${fontFamily}`;
    ctx.fillText('✅ ' + (firstMq.answer || ''), pad + ip, my);

    y += mqH + Math.round(baseH * 0.005);
  }

  // ===== 底部 =====
  const ffs = Math.round(baseW * 0.016 * scale);
  const footerY = baseH - pad;

  // 必记信息
  const km = aiResult.keyMemoryItems || [];
  if (km.length > 0 && footerY - y > ffs * 3) {
    ctx.fillStyle = colors.accent;
    ctx.font = `bold ${ffs}px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.fillText('🧠 ' + km.slice(0, 3).join(' ｜ '), pad, footerY - ffs * 3.5);
  }

  // 模拟题数量标记
  const tagList = [...(aiResult.keyTerms || []).slice(0, 4)];

  ctx.fillStyle = colors.subtitle;
  ctx.font = `${ffs}px ${fontFamily}`;
  ctx.textAlign = 'center';
  const footer = tagList.length > 0
    ? tagList.join(' · ') + `\n${sourceName} · AI考点 · ${newsItem.date || ''}`
    : `${sourceName} · AI考点 · ${newsItem.date || ''}`;

  const flines = footer.split('\n');
  flines.forEach((line, i) => {
    ctx.fillText(line, Math.round(baseW / 2), footerY - (flines.length - i) * Math.round(ffs * 1.4));
  });

  return canvas;
}
