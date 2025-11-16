import React, { useState, useEffect } from 'react';
import { useGame } from './contexts/GameContext';
import { TopBar } from './components/TopBar';
import { BossArena } from './components/BossArena';
import { ChartPanel } from './components/ChartPanel';
import { TradePanel } from './components/TradePanel';
import { Modal } from './components/Modal';
import { NewsTicker } from './components/NewsTicker';
import { StockCard } from './components/StockCard';
import { DEFAULT_CONFIG } from './core/gameTypes';
import { clearGameState } from './core/storage';
import styles from './App.module.css';

function AppContent() {
  const { state, dispatch } = useGame();
  const [bossDamaged, setBossDamaged] = useState(false);
  const prevBossHPRef = React.useRef(state.bossHP);
  const prevPlayerHPRef = React.useRef(state.playerHP);

  // 初期化が完了するまで待つ
  if (state.stocks.length === 0) {
    return (
      <div style={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        height: '100vh',
        color: '#fff',
        fontSize: '18px'
      }}>
        読み込み中...
      </div>
    );
  }

  // ダメージアニメーション
  useEffect(() => {
    if (state.bossHP < prevBossHPRef.current) {
      setBossDamaged(true);
      setTimeout(() => setBossDamaged(false), 300);
    }
    prevBossHPRef.current = state.bossHP;
  }, [state.bossHP]);

  useEffect(() => {
    if (state.playerHP < prevPlayerHPRef.current) {
      // プレイヤーダメージ時の処理（必要に応じて追加）
    }
    prevPlayerHPRef.current = state.playerHP;
  }, [state.playerHP]);

  const selectedStock = state.stocks.find(s => s.ticker === state.selectedTicker) || null;
  const selectedPosition = state.selectedTicker
    ? state.positions.get(state.selectedTicker)
    : undefined;

  const handleBuy = (ticker: string, quantity: number, price: number) => {
    dispatch({ type: 'BUY_STOCK', ticker, quantity, price });
  };

  const handleSell = (ticker: string, quantity: number, price: number) => {
    dispatch({ type: 'SELL_STOCK', ticker, quantity, price });
  };

  const handleSelectStock = (ticker: string) => {
    dispatch({ type: 'SELECT_STOCK', ticker });
  };

  const handleRestart = () => {
    clearGameState();
    dispatch({ type: 'RESTART_GAME' });
  };

  const getGameResultMessage = () => {
    if (state.gameResult === 'victory') {
      return 'おめでとうございます！ボスを倒しました！';
    } else if (state.gameResult === 'defeat') {
      return 'ゲームオーバー... 再挑戦してください。';
    }
    return '';
  };

  return (
    <div className={styles.app}>
      <TopBar
        coins={state.coins}
        playerHP={state.playerHP}
        maxPlayerHP={DEFAULT_CONFIG.initialPlayerHP}
        bossHP={state.bossHP}
        maxBossHP={DEFAULT_CONFIG.initialBossHP}
        turnCount={state.turnCount}
        marketMood={state.marketMood}
      />

      <BossArena
        bossHP={state.bossHP}
        maxBossHP={DEFAULT_CONFIG.initialBossHP}
        isDamaged={bossDamaged}
      />

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 1fr)',
        gap: '12px',
        padding: '16px',
        background: '#0f172a',
      }}>
        {state.stocks.map(stock => (
          <StockCard
            key={stock.ticker}
            stock={stock}
            position={state.positions.get(stock.ticker)}
            isSelected={state.selectedTicker === stock.ticker}
            onClick={() => handleSelectStock(stock.ticker)}
          />
        ))}
      </div>

      <ChartPanel stock={selectedStock} />

      <TradePanel
        stock={selectedStock}
        position={selectedPosition}
        coins={state.coins}
        onBuy={handleBuy}
        onSell={handleSell}
      />

      <Modal
        isOpen={state.isGameOver}
        title={state.gameResult === 'victory' ? '勝利！' : '敗北'}
        message={getGameResultMessage()}
        onClose={() => {}}
        onRestart={handleRestart}
      />

      {state.isPaused && !state.isGameOver && (
        <div className={styles.pauseOverlay}>
          <div className={styles.pauseMessage}>ポーズ中</div>
          <div className={styles.pauseHint}>ESCキーで再開</div>
        </div>
      )}

      <NewsTicker
        news={state.currentNews}
        onClear={() => dispatch({ type: 'CLEAR_NEWS' })}
      />
    </div>
  );
}

export default function App() {
  return (
    <div className="app-wrapper">
      <AppContent />
    </div>
  );
}
