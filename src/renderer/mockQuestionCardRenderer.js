/**
 * 模拟题卡片渲染器 — 将 AI 生成的模拟题独立渲染为卡片
 *
 * 输入: aiResult.mockQuestions, newsItem, config, sourceName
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

export function renderMockQuestionCard(aiResult, newsItem, config, sourceName) {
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

  const pad = Math.round(baseW * 0.06);
  const cw = baseW - pad * 2;
  let y = pad;

  // 背景
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, baseW, baseH);

  // 标题
  const tfs = Math.round(baseW * 0.04 * scale);
  ctx.fillStyle = colors.text;
  ctx.font = `bold ${tfs}px ${fontFamily}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';

  ctx.fillText('📋 模拟出题', pad, y);
  y += Math.round(tfs * 1.3);

  ctx.fillStyle = colors.subtitle;
  const subfs = Math.round(baseW * 0.02 * scale);
  ctx.font = `${subfs}px ${fontFamily}`;
  ctx.fillText(newsItem.title.slice(0, 40), pad, y);
  y += Math.round(subfs * 1.8);

  // 装饰线
  ctx.fillStyle = colors.accent;
  ctx.fillRect(pad, y, Math.round(cw * 0.25), 2);
  y += Math.round(baseH * 0.025);

  // 模拟题
  const mq = aiResult.mockQuestions || [];
  if (mq.length === 0) {
    ctx.fillStyle = colors.subtitle;
    ctx.font = `${subfs}px ${fontFamily}`;
    ctx.textAlign = 'center';
    ctx.fillText('暂无模拟题', baseW / 2, y);
    return canvas;
  }

  const remainingH = baseH - y - pad;
  const perQH = Math.floor(remainingH / Math.min(mq.length, 2));
  const qfs = Math.round(Math.min(baseW * 0.02, perQH / 12) * scale);

  mq.slice(0, 2).forEach((q, qi) => {
    if (y + perQH > baseH - pad) return;

    const qY = y;
    const qH = perQH - Math.round(baseH * 0.008);

    // 卡片背景
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.roundRect(pad, qY, cw, qH, Math.round(baseW * 0.01));
    ctx.fill();

    const ip = Math.round(baseW * 0.025);
    let qy = qY + ip;

    // 题号
    ctx.fillStyle = colors.accent;
    ctx.font = `bold ${qfs}px ${fontFamily}`;
    ctx.textAlign = 'left';
    ctx.fillText(`第${qi + 1}题`, pad + ip, qy);
    qy += Math.round(qfs * 1.5);

    // 题干
    ctx.fillStyle = colors.text;
    ctx.font = `${qfs}px ${fontFamily}`;
    const stemLines = wrapLines(ctx, q.stem || '', cw - ip * 2);
    stemLines.slice(0, 3).forEach(line => {
      if (qy + qfs > qY + qH - ip) return;
      ctx.fillText(line, pad + ip, qy);
      qy += Math.round(qfs * 1.35);
    });

    qy += Math.round(baseH * 0.003);

    // 选项
    const ofs = Math.round(qfs * 0.85);
    ctx.fillStyle = colors.subtitle;
    ctx.font = `${ofs}px ${fontFamily}`;
    (q.options || []).forEach(opt => {
      if (qy + ofs > qY + qH - ip) return;
      const isAnswer = opt.startsWith(q.answer + '.') || opt.startsWith(q.answer + '、');
      if (isAnswer) {
        ctx.fillStyle = '#4CAF50';
        ctx.font = `bold ${ofs}px ${fontFamily}`;
      }
      ctx.fillText(opt, pad + ip + Math.round(baseW * 0.02), qy);
      ctx.fillStyle = colors.subtitle;
      ctx.font = `${ofs}px ${fontFamily}`;
      qy += Math.round(ofs * 1.3);
    });

    // 答案 + 解析
    if (q.answer || q.analysis) {
      const afs = Math.round(ofs * 0.9);
      ctx.fillStyle = '#4CAF50';
      ctx.font = `${afs}px ${fontFamily}`;
      const ansText = `✅ ${q.answer || ''}  ${(q.analysis || '').slice(0, 60)}`;
      const ansLines = wrapLines(ctx, ansText, cw - ip * 2);
      ansLines.slice(0, 2).forEach(line => {
        if (qy + afs > qY + qH) return;
        ctx.fillText(line, pad + ip, qy);
        qy += Math.round(afs * 1.25);
      });
    }

    y = qY + qH + Math.round(baseH * 0.005);
  });

  // 底部
  const ffs = Math.round(baseW * 0.016 * scale);
  ctx.fillStyle = colors.subtitle;
  ctx.font = `${ffs}px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.fillText(
    `共${mq.length}题 · ${sourceName} · AI生成 · ${newsItem.date || ''}`,
    Math.round(baseW / 2), baseH - pad
  );

  return canvas;
}
