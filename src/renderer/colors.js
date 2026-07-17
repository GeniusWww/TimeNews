/**
 * 卡片配色方案
 * 每个方案包含: bg(背景色), text(标题颜色), accent(装饰线/强调色), subtitle(来源信息颜色)
 * 对比度均满足 WCAG AA 标准 (≥ 4.5:1)
 */
export const COLOR_SCHEMES = {
  'gov-red': {
    label: '政务红',
    bg: '#C41E3A',
    text: '#FFFFFF',
    accent: '#D4A843',
    subtitle: 'rgba(255, 255, 255, 0.85)',
  },
  'gov-blue': {
    label: '政务蓝',
    bg: '#1B3A5C',
    text: '#FFFFFF',
    accent: '#5BA0D0',
    subtitle: 'rgba(255, 255, 255, 0.85)',
  },
  'classic-black': {
    label: '经典黑',
    bg: '#1A1A1A',
    text: '#FFFFFF',
    accent: '#D4A843',
    subtitle: 'rgba(255, 255, 255, 0.75)',
  },
  'fresh-green': {
    label: '清新绿',
    bg: '#2D5016',
    text: '#FFFFFF',
    accent: '#8BC34A',
    subtitle: 'rgba(255, 255, 255, 0.85)',
  },
};

/** 预设比例 */
export const RATIOS = [
  { value: '16:9', label: '16:9 横版' },
  { value: '4:3',  label: '4:3 横版' },
  { value: '1:1',  label: '1:1 方形' },
  { value: '3:4',  label: '3:4 竖版' },
  { value: '9:16', label: '9:16 竖版' },
];

/** 默认卡片配置 */
export const DEFAULT_CARD_CONFIG = {
  ratio: '16:9',
  colorScheme: 'gov-red',
  baseWidth: 1080,
};
