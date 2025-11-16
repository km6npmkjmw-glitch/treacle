import React from 'react';
import styles from './BossArena.module.css';

interface BossArenaProps {
  bossHP: number;
  maxBossHP: number;
  isDamaged?: boolean;
}

export const BossArena: React.FC<BossArenaProps> = ({
  bossHP,
  maxBossHP,
  isDamaged = false,
}) => {
  const bossHPPercent = (bossHP / maxBossHP) * 100;
  
  // 画像ファイルのパス（public/ ディレクトリに配置された画像を参照）
  const bossImageSrc = '/gd137790_-11.jpg';
  
  return (
    <div className={styles.arena}>
      <div className={`${styles.bossContainer} ${isDamaged ? styles.damaged : ''}`}>
        <img src={bossImageSrc} alt="ボス" className={styles.boss} />
        <div className={styles.bossInfo}>
          <div className={styles.bossName}>デモン</div>
          <div className={styles.bossHPBar}>
            <div
              className={styles.bossHPFill}
              style={{ width: `${bossHPPercent}%` }}
            />
            <span className={styles.bossHPText}>
              {bossHP} / {maxBossHP} ({Math.round(bossHPPercent)}%)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

