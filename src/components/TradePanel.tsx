import React, { useState, useEffect } from 'react';
import type { Stock, Position } from '../core/gameTypes';
import styles from './TradePanel.module.css';

interface TradePanelProps {
  stock: Stock | null;
  position: Position | undefined;
  coins: number;
  onBuy: (ticker: string, quantity: number, price: number) => void;
  onSell: (ticker: string, quantity: number, price: number) => void;
}

export const TradePanel: React.FC<TradePanelProps> = ({
  stock,
  position,
  coins,
  onBuy,
  onSell,
}) => {
  const [quantity, setQuantity] = useState<number>(1);
  const quickAmounts = [1, 5, 10];

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'b' || e.key === 'B') {
        e.preventDefault();
        if (stock && quantity > 0) {
          const totalCost = stock.currentPrice * (quantity === -1 ? 1 : quantity);
          if (coins >= totalCost) {
            onBuy(stock.ticker, quantity === -1 ? 1 : quantity, stock.currentPrice);
            setQuantity(1);
          }
        }
      } else if (e.key === 's' || e.key === 'S') {
        e.preventDefault();
        // 利益確定：保有しているすべてを売却
        if (stock && position && position.quantity > 0) {
          onSell(stock.ticker, position.quantity, stock.currentPrice);
          setQuantity(1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [stock, quantity, position, coins, onBuy, onSell]);

  if (!stock) {
    return (
      <div className={styles.panel}>
        <div className={styles.placeholder}>銘柄を選択してください</div>
      </div>
    );
  }

  const handleBuy = () => {
    if (stock && quantity > 0 && quantity !== -1) {
      const totalCost = stock.currentPrice * quantity;
      if (coins >= totalCost) {
        onBuy(stock.ticker, quantity, stock.currentPrice);
        setQuantity(1);
      }
    }
  };

  const handleSell = () => {
    // 利益確定：保有しているすべてを売却
    if (stock && position && position.quantity > 0) {
      onSell(stock.ticker, position.quantity, stock.currentPrice);
      setQuantity(1);
    }
  };

  const handleQuickAmount = (amount: number) => {
    setQuantity(amount);
  };

  const maxBuyable = stock ? Math.floor(coins / stock.currentPrice) : 0;

  return (
    <div className={styles.panel}>
      <div className={styles.quantitySection}>
        <label className={styles.label}>数量</label>
        <div className={styles.quantityInput}>
          <input
            type="number"
            min="1"
            max={maxBuyable}
            value={quantity}
            onChange={(e) => {
              const val = parseInt(e.target.value);
              if (!isNaN(val) && val > 0) {
                setQuantity(val);
              }
            }}
            className={styles.input}
          />
          <div className={styles.quickButtons}>
            {quickAmounts.map(amt => (
              <button
                key={amt}
                className={styles.quickButton}
                onClick={() => handleQuickAmount(amt)}
                disabled={amt > maxBuyable}
              >
                {amt}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.actions}>
        <button
          className={`${styles.actionButton} ${styles.buyButton}`}
          onClick={handleBuy}
          disabled={!stock || quantity <= 0 || coins < stock.currentPrice * quantity}
        >
          購入 (B)
        </button>
        <button
          className={`${styles.actionButton} ${styles.sellButton}`}
          onClick={handleSell}
          disabled={!position || position.quantity === 0}
        >
          利益確定 (S)
        </button>
      </div>

      <div className={styles.info}>
        {stock && (
          <div className={styles.infoRow}>
            <span>現在値:</span>
            <span>¥{Math.round(stock.currentPrice).toLocaleString()}</span>
          </div>
        )}
        {stock && (
          <div className={styles.infoRow}>
            <span>必要コイン:</span>
            <span>¥{Math.round(stock.currentPrice * quantity).toLocaleString()}</span>
          </div>
        )}
        {position && position.quantity > 0 && (
          <div className={styles.infoRow}>
            <span>保有数量:</span>
            <span>{position.quantity}株</span>
          </div>
        )}
      </div>
    </div>
  );
};

