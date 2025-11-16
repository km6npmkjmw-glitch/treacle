// localStorage 保存/復元

import type { GameState, Position, Stock } from './gameTypes';
import { DEFAULT_CONFIG, STOCKS } from './gameTypes';
import { createInitialStock } from './simulation';

const STORAGE_KEY = 'trecla_game_state';

export interface SavedState {
  playerHP: number;
  bossHP: number;
  coins: number;
  positions: Array<{ ticker: string; position: Position }>;
  turnCount: number;
}

/**
 * ゲーム状態を保存
 */
export function saveGameState(state: GameState): void {
  try {
    const positions: Array<{ ticker: string; position: Position }> = [];
    state.positions.forEach((pos, ticker) => {
      positions.push({ ticker, position: pos });
    });

    const saved: SavedState = {
      playerHP: state.playerHP,
      bossHP: state.bossHP,
      coins: state.coins,
      positions,
      turnCount: state.turnCount,
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch (error) {
    console.error('Failed to save game state:', error);
  }
}

/**
 * ゲーム状態を復元
 */
export function loadGameState(): Partial<SavedState> | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return null;
    }
    return JSON.parse(saved) as SavedState;
  } catch (error) {
    console.error('Failed to load game state:', error);
    return null;
  }
}

/**
 * ゲーム状態をクリア
 */
export function clearGameState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Failed to clear game state:', error);
  }
}

/**
 * 初期状態を生成
 */
export function createInitialState(): GameState {
  // 銘柄を初期化
  const stocks: Stock[] = STOCKS.map((s, idx) => 
    createInitialStock(s.ticker, s.name, 1000 + idx * 200)
  );

  return {
    playerHP: DEFAULT_CONFIG.initialPlayerHP,
    bossHP: DEFAULT_CONFIG.initialBossHP,
    coins: DEFAULT_CONFIG.initialCoins,
    stocks,
    selectedTicker: stocks[0]?.ticker || null,
    positions: new Map(),
    isPaused: false,
    isGameOver: false,
    gameResult: null,
    marketMood: 'neutral',
    turnCount: 0,
    currentNews: null,
  };
}

