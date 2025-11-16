import React, { createContext, useContext, useReducer, useEffect, useRef } from 'react';
import type { GameState } from '../core/gameTypes';
import { gameReducer, type GameAction } from '../core/gameState';
import { saveGameState, loadGameState, createInitialState } from '../core/storage';
import { DEFAULT_CONFIG } from '../core/gameTypes';

interface GameContextType {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

export const useGame = () => {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within GameProvider');
  }
  return context;
};

interface GameProviderProps {
  children: React.ReactNode;
}

export const GameProvider: React.FC<GameProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(gameReducer, createInitialState());
  const lastSaveRef = useRef<number>(0);
  const lastActivityRef = useRef<number>(Date.now());

  // 初期化
  useEffect(() => {
    const saved = loadGameState();
    if (saved && saved.positions) {
      // 保存された状態を復元（INIT_GAMEの後に復元）
      dispatch({ type: 'INIT_GAME' });
      
      const positions = new Map(
        saved.positions.map(({ ticker, position }) => [ticker, position])
      );

      // 次のフレームで復元（INIT_GAMEの後に実行されるように）
      setTimeout(() => {
        dispatch({
          type: 'RESTORE_STATE',
          savedState: {
            playerHP: saved.playerHP,
            bossHP: saved.bossHP,
            coins: saved.coins,
            positions,
            turnCount: saved.turnCount,
          },
        });
      }, 0);
    } else {
      // 新規ゲーム
      dispatch({ type: 'INIT_GAME' });
    }
  }, []);

  // 価格更新ループ
  useEffect(() => {
    if (state.isPaused || state.isGameOver) {
      return;
    }

    const interval = setInterval(() => {
      dispatch({ type: 'UPDATE_PRICES' });
      dispatch({ type: 'CHECK_GAME_OVER' });
      lastActivityRef.current = Date.now();
    }, DEFAULT_CONFIG.updateInterval);

    return () => clearInterval(interval);
  }, [state.isPaused, state.isGameOver]);

  // 自動保存（5秒ごと）
  useEffect(() => {
    const now = Date.now();
    if (now - lastSaveRef.current > 5000) {
      saveGameState(state);
      lastSaveRef.current = now;
    }
  }, [state]);

  // 自動ポーズ（3分間操作なし）
  useEffect(() => {
    const checkAutoPause = () => {
      const now = Date.now();
      const inactiveTime = now - lastActivityRef.current;
      const autoPauseMs = DEFAULT_CONFIG.autoPauseMinutes * 60 * 1000;

      if (inactiveTime > autoPauseMs && !state.isPaused && !state.isGameOver) {
        dispatch({ type: 'PAUSE_GAME' });
      }
    };

    const interval = setInterval(checkAutoPause, 10000); // 10秒ごとにチェック
    return () => clearInterval(interval);
  }, [state.isPaused, state.isGameOver]);

  // キーボードショートカット
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (state.isPaused) {
          dispatch({ type: 'RESUME_GAME' });
        } else {
          dispatch({ type: 'PAUSE_GAME' });
        }
      } else if (e.key >= '1' && e.key <= '5') {
        const index = parseInt(e.key) - 1;
        if (state.stocks[index]) {
          dispatch({ type: 'SELECT_STOCK', ticker: state.stocks[index].ticker });
          lastActivityRef.current = Date.now();
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [state.stocks, state.isPaused]);

  return (
    <GameContext.Provider value={{ state, dispatch }}>
      {children}
    </GameContext.Provider>
  );
};

