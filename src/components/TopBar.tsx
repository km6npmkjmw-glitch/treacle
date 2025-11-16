import React from 'react';
import styles from './TopBar.module.css';

interface TopBarProps {
  coins: number;
  playerHP: number;
  maxPlayerHP: number;
  bossHP: number;
  maxBossHP: number;
  turnCount: number;
  marketMood: 'bullish' | 'neutral' | 'bearish';
}

export const TopBar: React.FC<TopBarProps> = ({
  coins,
  playerHP,
  maxPlayerHP,
  bossHP,
  maxBossHP,
  turnCount,
  marketMood,
}) => {
  const playerHPPercent = (playerHP / maxPlayerHP) * 100;
  const bossHPPercent = (bossHP / maxBossHP) * 100;

  const moodLabels = {
    bullish: '好調',
    neutral: '普通',
    bearish: '不調',
  };

  const moodColors = {
    bullish: '#10b981',
    neutral: '#6b7280',
    bearish: '#ef4444',
  };

  return (
    <div className={styles.topBar}>
      <div className={styles.coins}>
        <span className={styles.coinIcon}>💰</span>
        <span className={styles.coinValue}>{coins.toLocaleString()}</span>
      </div>

      <div className={styles.hpSection}>
        <div className={styles.hpBar}>
          <div className={styles.hpLabel}>
            <span className={styles.hpLabelText}>プレイヤー</span>
            <span className={styles.hpLabelValue}>{playerHP} / {maxPlayerHP}</span>
          </div>
          <div className={styles.hpBarContainer}>
            <div
              className={styles.hpBarFill}
              style={{
                width: `${playerHPPercent}%`,
                backgroundColor: '#10b981',
              }}
            />
            <span className={styles.hpText}>
              {Math.round(playerHPPercent)}%
            </span>
          </div>
        </div>

        <div className={styles.hpBar}>
          <div className={styles.hpLabel}>
            <span className={styles.hpLabelText}>ボス</span>
            <span className={styles.hpLabelValue}>{bossHP} / {maxBossHP}</span>
          </div>
          <div className={styles.hpBarContainer}>
            <div
              className={styles.hpBarFill}
              style={{
                width: `${bossHPPercent}%`,
                backgroundColor: '#ef4444',
              }}
            />
            <span className={styles.hpText}>
              {Math.round(bossHPPercent)}%
            </span>
          </div>
        </div>
      </div>

      <div className={styles.meta}>
        <div className={styles.turnBadge}>
          ターン {turnCount}
        </div>
        <div
          className={styles.moodBadge}
          style={{ color: moodColors[marketMood] }}
        >
          {moodLabels[marketMood]}
        </div>
      </div>
    </div>
  );
};

