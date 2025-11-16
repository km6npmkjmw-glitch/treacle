import React, { useEffect } from 'react';
import type { NewsItem } from '../core/gameTypes';
import styles from './NewsTicker.module.css';

interface NewsTickerProps {
  news: NewsItem | null;
  onClear: () => void;
}

export const NewsTicker: React.FC<NewsTickerProps> = ({ news, onClear }) => {
  useEffect(() => {
    if (news) {
      // 5秒後に自動的にクリア
      const timer = setTimeout(() => {
        onClear();
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [news, onClear]);

  if (!news) {
    return null;
  }

  const typeClass = {
    positive: styles.positive,
    negative: styles.negative,
    neutral: styles.neutral,
  }[news.type];

  return (
    <div className={`${styles.ticker} ${typeClass}`}>
      <div className={styles.tickerContent}>
        <span className={styles.tickerLabel}>📰</span>
        <span className={styles.tickerTicker}>{news.ticker}</span>
        <span className={styles.tickerMessage}>{news.message}</span>
      </div>
      <button className={styles.closeButton} onClick={onClear}>×</button>
    </div>
  );
};


