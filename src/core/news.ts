// 銘柄ニュース生成

import { STOCKS, type NewsItem } from './gameTypes';

const NEWS_TEMPLATES: Array<{
  positive: string[];
  negative: string[];
  neutral: string[];
}> = [
  {
    positive: [
      '🚀 {name}が好業績を発表！株価急騰の可能性',
      '✨ {name}が革新的な新製品をリリース',
      '💎 {name}が大型契約を獲得！市場が注目',
      '🏆 {name}が業界トップに躍進',
      '📈 {name}が成長戦略を発表、投資家が期待',
      '🔥 {name}が好調！四半期業績が市場予想を上回る',
      '💪 {name}が新規事業で大きな成果',
      '⭐ {name}がESG評価で最高ランク獲得',
    ],
    negative: [
      '⚠️ {name}が業績下方修正、株価下落の懸念',
      '🔻 {name}がリコール発表、市場に衝撃',
      '📉 {name}が競合にシェア奪われる',
      '🚨 {name}が不祥事で調査中、投資家が不安視',
      '💔 {name}が主力事業で苦戦、業績悪化',
      '⚠️ {name}がコスト増加で業績圧迫',
      '🔻 {name}が主要取引先との契約終了',
      '📉 {name}が市場環境悪化で業績減速',
    ],
    neutral: [
      '📊 {name}が取締役会を開催、経営方針を議論',
      '🏭 {name}が新工場を建設予定、生産能力拡大',
      '🤝 {name}がパートナーシップ締結、協業開始',
      '📋 {name}が中期経営計画を発表',
      '👥 {name}が株主総会を開催',
      '📰 {name}がIR活動を強化',
      '🌐 {name}が海外展開を加速',
      '💼 {name}が新役員を任命',
    ],
  },
];

/**
 * ランダムなニュースを生成
 */
export function generateRandomNews(): NewsItem {
  const stock = STOCKS[Math.floor(Math.random() * STOCKS.length)];
  const templates = NEWS_TEMPLATES[0];
  
  // 70%の確率でポジティブ、20%でネガティブ、10%でニュートラル
  const rand = Math.random();
  let type: 'positive' | 'negative' | 'neutral';
  let templateList: string[];
  
  if (rand < 0.7) {
    type = 'positive';
    templateList = templates.positive;
  } else if (rand < 0.9) {
    type = 'negative';
    templateList = templates.negative;
  } else {
    type = 'neutral';
    templateList = templates.neutral;
  }
  
  const template = templateList[Math.floor(Math.random() * templateList.length)];
  const message = template.replace('{name}', stock.name);
  
  return {
    ticker: stock.ticker,
    message,
    type,
  };
}

