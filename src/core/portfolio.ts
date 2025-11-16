// ポートフォリオ管理（各銘柄20％ずつ固定）

import type { Stock, Position, GameState } from './gameTypes';
import { STOCKS } from './gameTypes';

/**
 * 各銘柄の目標配分（20％ずつ）
 */
const TARGET_ALLOCATION = 0.2; // 20%

/**
 * ポートフォリオの現在の配分を計算
 */
export function calculatePortfolioAllocation(
  positions: Map<string, Position>,
  stocks: Stock[],
  totalValue: number
): Map<string, number> {
  const allocation = new Map<string, number>();
  
  if (totalValue === 0) {
    // 初期状態：すべて0
    stocks.forEach(stock => allocation.set(stock.ticker, 0));
    return allocation;
  }

  stocks.forEach(stock => {
    const position = positions.get(stock.ticker);
    if (position && position.quantity > 0) {
      const positionValue = position.quantity * stock.currentPrice;
      const currentAllocation = positionValue / totalValue;
      allocation.set(stock.ticker, currentAllocation);
    } else {
      allocation.set(stock.ticker, 0);
    }
  });

  return allocation;
}

/**
 * ポートフォリオの総資産価値を計算
 */
export function calculateTotalPortfolioValue(
  positions: Map<string, Position>,
  stocks: Stock[],
  coins: number
): number {
  let portfolioValue = coins; // 現金

  positions.forEach((position, ticker) => {
    const stock = stocks.find(s => s.ticker === ticker);
    if (stock) {
      portfolioValue += position.quantity * stock.currentPrice;
    }
  });

  return portfolioValue;
}

/**
 * 購入時に自動的にバランスを取る（各銘柄20％ずつ）
 * 購入ボタンを押すと、すべての銘柄を20％ずつに再バランス
 */
export function rebalancePortfolio(
  state: GameState
): { ticker: string; quantity: number; price: number }[] {
  const totalValue = calculateTotalPortfolioValue(state.positions, state.stocks, state.coins);
  
  if (totalValue === 0) {
    // 初期状態：何もしない
    return [];
  }

  const targetValuePerStock = totalValue * TARGET_ALLOCATION;
  const trades: { ticker: string; quantity: number; price: number }[] = [];

  STOCKS.forEach(({ ticker }) => {
    const stock = state.stocks.find(s => s.ticker === ticker);
    if (!stock) return;

    const position = state.positions.get(ticker);
    const currentValue = position 
      ? position.quantity * stock.currentPrice 
      : 0;
    
    const targetValue = targetValuePerStock;
    const difference = targetValue - currentValue;

    // 差が小さい場合はスキップ（誤差を避ける）
    if (Math.abs(difference) < stock.currentPrice * 0.1) {
      return;
    }

    if (difference > 0) {
      // 購入が必要
      const quantity = Math.floor(difference / stock.currentPrice);
      if (quantity > 0) {
        trades.push({ ticker, quantity, price: stock.currentPrice });
      }
    } else {
      // 売却が必要（ただし、利益確定のみの操作なので、売却は行わない）
      // この関数は購入のみを返す
    }
  });

  return trades;
}

/**
 * 購入時に自動的にバランスを取る（簡易版：選択した銘柄を購入し、全体を20％に再バランス）
 */
export function calculateBuyQuantityForBalance(
  state: GameState,
  targetTicker: string,
  availableCoins: number
): number {
  // まず、選択した銘柄に購入可能な最大数量を計算
  const stock = state.stocks.find(s => s.ticker === targetTicker);
  if (!stock) return 0;

  // 利用可能なコインの20％をこの銘柄に割り当て
  const targetAllocation = availableCoins * TARGET_ALLOCATION;
  const quantity = Math.floor(targetAllocation / stock.currentPrice);
  
  return Math.max(0, quantity);
}

