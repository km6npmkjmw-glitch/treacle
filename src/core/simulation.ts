// 価格シミュレーションとローソク足生成

import type { Candle, Stock } from './gameTypes';

/**
 * 次のローソク足を生成（GBM風ランダムウォーク）
 */
export function nextCandle(
  prevClose: number,
  drift: number,
  volatility: number,
  prevTime?: number
): Candle {
  // ランダムウォーク（対数正規分布近似）
  // 乱高下を強調するため、より大きな変動を追加
  const random = (Math.random() - 0.5) * 2; // -1 to 1
  const random2 = (Math.random() - 0.5) * 2; // 追加の乱数で乱高下を強調
  const change = drift + volatility * random + volatility * 0.3 * random2; // 乱高下を強調
  const newPrice = prevClose * (1 + change / 100);

  // OHLCを生成（簡易版：高値・安値は±1%以内）
  const highFactor = 1 + Math.random() * 0.01;
  const lowFactor = 1 - Math.random() * 0.01;
  
  const open = prevClose;
  const close = Math.max(0.01, newPrice); // 最小値を保証
  const high = Math.max(open, close) * highFactor;
  const low = Math.min(open, close) * lowFactor;
  
  // 高値・安値の整合性を保証
  const finalHigh = Math.max(high, Math.max(open, close));
  const finalLow = Math.min(low, Math.min(open, close));

  // 時間は前回の時間+1秒（連続性を保つ）
  const newTime = prevTime ? prevTime + 1 : Math.floor(Date.now() / 1000);
  return {
    time: newTime,
    open: Math.max(0.01, open),
    high: Math.max(0.01, finalHigh),
    low: Math.max(0.01, finalLow),
    close: Math.max(0.01, close),
  };
}

/**
 * 移動平均（SMA）を計算
 */
export function sma(data: number[], period: number): number[] {
  if (data.length < period) {
    return new Array(data.length).fill(0);
  }

  const result: number[] = [];
  for (let i = period - 1; i < data.length; i++) {
    const sum = data.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
    result.push(sum / period);
  }

  // 前の期間は0で埋める
  return [...new Array(period - 1).fill(0), ...result];
}

/**
 * 銘柄の価格を更新
 */
export function updateStockPrice(stock: Stock, marketMood: 'bullish' | 'neutral' | 'bearish'): Stock {
  const lastCandle = stock.candles[stock.candles.length - 1];
  const lastClose = lastCandle?.close || stock.currentPrice;
  const lastTime = lastCandle?.time || Math.floor(Date.now() / 1000);

  // 市況ムードでドリフトを調整（基本的に上昇傾向を維持）
  let adjustedDrift = stock.drift;
  if (marketMood === 'bullish') {
    adjustedDrift += 0.03;
  } else if (marketMood === 'bearish') {
    adjustedDrift -= 0.01; // 下降時も緩やかに
  } else {
    adjustedDrift += 0.01; // ニュートラル時も微上昇
  }
  
  // 基本的に上昇傾向を維持（最低でも0以上）
  adjustedDrift = Math.max(adjustedDrift, 0.005);

  // 新しいローソク足を生成（時間の連続性を保つ）
  const newCandle = nextCandle(lastClose, adjustedDrift, stock.volatility, lastTime);
  
  // ローソク足を追加（最大200本保持）
  const updatedCandles = [...stock.candles, newCandle].slice(-200);
  
  // 終値の配列を取得
  const closes = updatedCandles.map(c => c.close);
  
  // SMAを計算
  const sma5 = sma(closes, 5);
  const sma20 = sma(closes, 20);

  return {
    ...stock,
    currentPrice: newCandle.close,
    candles: updatedCandles,
    sma5,
    sma20,
  };
}

/**
 * 初期銘柄データを生成
 */
export function createInitialStock(
  ticker: string,
  name: string,
  initialPrice: number = 1000
): Stock {
  const volatility = 1.0 + Math.random() * 2.0; // 1.0% ~ 3.0% (ボラティリティ向上)
  const drift = 0.02 + (Math.random() - 0.5) * 0.05; // 0.0% ~ 0.05% (基本的に上昇傾向)

  const now = Math.floor(Date.now() / 1000);
  const initialCandle: Candle = {
    time: now,
    open: initialPrice,
    high: initialPrice * 1.01,
    low: initialPrice * 0.99,
    close: initialPrice,
  };

  return {
    ticker,
    name,
    currentPrice: initialPrice,
    volatility,
    drift,
    candles: [initialCandle],
    sma5: [initialPrice],
    sma20: [initialPrice],
  };
}

/**
 * 市況ムードをランダムに更新（10%の確率で変更）
 */
export function updateMarketMood(
  currentMood: 'bullish' | 'neutral' | 'bearish'
): 'bullish' | 'neutral' | 'bearish' {
  if (Math.random() < 0.1) {
    const moods: Array<'bullish' | 'neutral' | 'bearish'> = ['bullish', 'neutral', 'bearish'];
    return moods[Math.floor(Math.random() * moods.length)];
  }
  return currentMood;
}

