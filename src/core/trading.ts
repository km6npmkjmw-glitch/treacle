// 売買ロジックと損益計算

import type { Lot, Position, DamageResult, GameConfig } from './gameTypes';
import { DEFAULT_CONFIG } from './gameTypes';

/**
 * 平均取得単価を計算（加重平均）
 */
export function calcAveragePrice(
  prevAvg: number,
  prevQty: number,
  buyPrice: number,
  buyQty: number
): number {
  if (prevQty === 0) {
    return buyPrice;
  }
  const totalValue = prevAvg * prevQty + buyPrice * buyQty;
  const totalQty = prevQty + buyQty;
  return totalValue / totalQty;
}

/**
 * 購入処理：ポジションを更新
 */
export function executeBuy(
  position: Position | null,
  ticker: string,
  quantity: number,
  price: number
): Position {
  if (!position || position.quantity === 0) {
    // 新規ポジション
    const newLot: Lot = {
      quantity,
      averagePrice: price,
      purchaseTime: Date.now(),
    };
    return {
      ticker,
      quantity,
      averagePrice: price,
      lots: [newLot],
      unrealizedPnL: 0,
    };
  }

  // 既存ポジションに追加
  const newAveragePrice = calcAveragePrice(
    position.averagePrice,
    position.quantity,
    price,
    quantity
  );

  const newLot: Lot = {
    quantity,
    averagePrice: price,
    purchaseTime: Date.now(),
  };

  return {
    ...position,
    quantity: position.quantity + quantity,
    averagePrice: newAveragePrice,
    lots: [...position.lots, newLot],
    unrealizedPnL: 0, // 後で更新
  };
}

/**
 * 売却処理：FIFOで確定損益を計算
 */
export function realizePnL(
  sellPrice: number,
  sellQty: number,
  lots: Lot[]
): { realized: number; remainingLots: Lot[] } {
  let remainingQty = sellQty;
  let realizedPnL = 0;
  const remainingLots: Lot[] = [];

  for (const lot of lots) {
    if (remainingQty <= 0) {
      remainingLots.push(lot);
      continue;
    }

    if (lot.quantity <= remainingQty) {
      // このロットを全部売却
      const pnl = (sellPrice - lot.averagePrice) * lot.quantity;
      realizedPnL += pnl;
      remainingQty -= lot.quantity;
    } else {
      // このロットの一部を売却
      const pnl = (sellPrice - lot.averagePrice) * remainingQty;
      realizedPnL += pnl;
      
      // 残りを新しいロットとして保存
      remainingLots.push({
        ...lot,
        quantity: lot.quantity - remainingQty,
      });
      remainingQty = 0;
    }
  }

  return { realized: realizedPnL, remainingLots };
}

/**
 * 売却処理：ポジションを更新
 */
export function executeSell(
  position: Position,
  quantity: number,
  price: number
): { position: Position; realizedPnL: number } {
  if (position.quantity < quantity) {
    throw new Error('売却数量が保有数量を超えています');
  }

  const { realized, remainingLots } = realizePnL(price, quantity, position.lots);
  
  const newQuantity = position.quantity - quantity;
  const newAveragePrice = newQuantity > 0
    ? remainingLots.reduce((sum, lot) => sum + lot.averagePrice * lot.quantity, 0) / newQuantity
    : 0;

  const updatedPosition: Position = {
    ...position,
    quantity: newQuantity,
    averagePrice: newAveragePrice,
    lots: remainingLots,
    unrealizedPnL: 0,
  };

  return {
    position: updatedPosition,
    realizedPnL: realized,
  };
}

/**
 * 確定損益からダメージを計算
 */
export function damageFromPnL(
  pnl: number,
  config: GameConfig = DEFAULT_CONFIG
): DamageResult {
  if (pnl > 0) {
    // 利益：ボスにダメージ
    return {
      bossDamage: Math.floor(pnl * config.profitScale),
      playerDamage: 0,
    };
  } else if (pnl < 0) {
    // 損失：プレイヤーにダメージ
    return {
      bossDamage: 0,
      playerDamage: Math.floor(Math.abs(pnl) * config.lossScale),
    };
  }
  return { bossDamage: 0, playerDamage: 0 };
}

/**
 * 未実現損益を計算
 */
export function calculateUnrealizedPnL(
  position: Position,
  currentPrice: number
): number {
  if (position.quantity === 0) {
    return 0;
  }
  return (currentPrice - position.averagePrice) * position.quantity;
}


