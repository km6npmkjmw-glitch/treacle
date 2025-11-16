import React from 'react';
import type { Stock, Position } from '../core/gameTypes';
import styles from './StockCard.module.css';

interface StockCardProps {
  stock: Stock;
  position: Position | undefined;
  isSelected: boolean;
  onClick: () => void;
}

export const StockCard: React.FC<StockCardProps> = ({
  stock,
  position,
  isSelected,
  onClick,
}) => {
  const unrealizedPnL = position?.unrealizedPnL || 0;
  const quantity = position?.quantity || 0;
  const isProfit = unrealizedPnL >= 0;

  return (
    <div
      className={`${styles.card} ${isSelected ? styles.selected : ''}`}
      onClick={onClick}
    >
      <div className={styles.header}>
        <div className={styles.icon}>📈</div>
        <div className={styles.ticker}>{stock.ticker}</div>
      </div>
      
      <div className={styles.name}>{stock.name}</div>
      
      <div className={styles.price}>
        ¥{Math.round(stock.currentPrice).toLocaleString()}
      </div>

      {quantity > 0 && (
        <div className={styles.position}>
          <div className={styles.positionInfo}>
            <span>保有: {quantity}株</span>
            <span>平均: ¥{Math.round(position!.averagePrice).toLocaleString()}</span>
          </div>
          <div className={`${styles.pnl} ${isProfit ? styles.profit : styles.loss}`}>
            {isProfit ? '+' : ''}
            {Math.round(unrealizedPnL).toLocaleString()}円
          </div>
        </div>
      )}

      {quantity === 0 && (
        <div className={styles.noPosition}>未保有</div>
      )}
    </div>
  );
};


