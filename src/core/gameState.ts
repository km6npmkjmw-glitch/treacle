// ゲーム状態管理（useReducer用）

import type { GameState, Stock, NewsItem, Position } from './gameTypes';
import { DEFAULT_CONFIG } from './gameTypes';
import { updateStockPrice, updateMarketMood, createInitialStock } from './simulation';
import { STOCKS } from './gameTypes';
import { executeBuy, executeSell, damageFromPnL, calculateUnrealizedPnL } from './trading';
import { createInitialState } from './storage';
import { generateRandomNews } from './news';

export type GameAction =
  | { type: 'INIT_GAME' }
  | { type: 'RESTORE_STATE'; savedState: Partial<GameState> }
  | { type: 'UPDATE_PRICES' }
  | { type: 'SELECT_STOCK'; ticker: string }
  | { type: 'BUY_STOCK'; ticker: string; quantity: number; price: number }
  | { type: 'SELL_STOCK'; ticker: string; quantity: number; price: number }
  | { type: 'APPLY_DAMAGE'; bossDamage: number; playerDamage: number }
  | { type: 'PAUSE_GAME' }
  | { type: 'RESUME_GAME' }
  | { type: 'RESTART_GAME' }
  | { type: 'CHECK_GAME_OVER' }
  | { type: 'CLEAR_NEWS' };

/**
 * ゲーム状態のreducer
 */
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'INIT_GAME': {
      const initialState = createInitialState();
      
      // 銘柄を初期化
      const stocks: Stock[] = STOCKS.map((s: { ticker: string; name: string }, idx: number) => 
        createInitialStock(s.ticker, s.name, 1000 + idx * 200)
      );

      // 初期状態で各銘柄を20％ずつ保有
      const initialCoins = DEFAULT_CONFIG.initialCoins;
      const totalValue = initialCoins;
      const targetValuePerStock = totalValue * 0.2; // 20％ずつ
      const initialPositions = new Map<string, Position>();
      let remainingCoins = initialCoins;

      stocks.forEach((stock) => {
        const quantity = Math.floor(targetValuePerStock / stock.currentPrice);
        if (quantity > 0 && remainingCoins >= stock.currentPrice * quantity) {
          const position = executeBuy(null, stock.ticker, quantity, stock.currentPrice);
          const cost = stock.currentPrice * quantity;
          remainingCoins -= cost;
          initialPositions.set(stock.ticker, {
            ...position,
            unrealizedPnL: calculateUnrealizedPnL(position, stock.currentPrice),
          });
        }
      });

      return {
        ...initialState,
        stocks,
        selectedTicker: stocks[0]?.ticker || null,
        coins: remainingCoins,
        positions: initialPositions,
      };
    }

    case 'RESTORE_STATE': {
      return {
        ...state,
        ...action.savedState,
      };
    }

    case 'UPDATE_PRICES': {
      if (state.isPaused || state.isGameOver) {
        return state;
      }

      // 市況ムードを更新
      const newMarketMood = updateMarketMood(state.marketMood);

      // 全銘柄の価格を更新
      const updatedStocks = state.stocks.map(stock => 
        updateStockPrice(stock, newMarketMood)
      );

      // 未実現損益を更新
      const updatedPositions = new Map(state.positions);
      updatedPositions.forEach((pos, ticker) => {
        const stock = updatedStocks.find(s => s.ticker === ticker);
        if (stock) {
          updatedPositions.set(ticker, {
            ...pos,
            unrealizedPnL: calculateUnrealizedPnL(pos, stock.currentPrice),
          });
        }
      });

      // ニュースをランダムに生成（10%の確率、または5ターンごと）
      let newNews: NewsItem | null = state.currentNews;
      if (state.turnCount % 5 === 0 || Math.random() < 0.1) {
        newNews = generateRandomNews();
      }

      return {
        ...state,
        stocks: updatedStocks,
        positions: updatedPositions,
        marketMood: newMarketMood,
        turnCount: state.turnCount + 1,
        currentNews: newNews,
      };
    }

    case 'SELECT_STOCK': {
      return {
        ...state,
        selectedTicker: action.ticker,
      };
    }

    case 'BUY_STOCK': {
      const { ticker, quantity, price } = action;
      const totalCost = price * quantity;

      if (state.coins < totalCost) {
        // コイン不足
        return state;
      }

      // ポートフォリオを20％ずつにバランス調整
      // 購入時に、すべての銘柄を20％ずつに再バランス
      const totalValue = state.coins + Array.from(state.positions.values()).reduce((sum, pos) => {
        const stock = state.stocks.find(s => s.ticker === pos.ticker);
        return sum + (stock ? pos.quantity * stock.currentPrice : 0);
      }, 0);

      const targetValuePerStock = totalValue * 0.2; // 20％ずつ
      const updatedPositions = new Map(state.positions);
      let remainingCoins = state.coins - totalCost;

      // 選択した銘柄を購入
      const currentPosition = state.positions.get(ticker) || null;
      const newPosition = executeBuy(currentPosition, ticker, quantity, price);
      const stock = state.stocks.find(s => s.ticker === ticker);
      if (stock) {
        updatedPositions.set(ticker, {
          ...newPosition,
          unrealizedPnL: calculateUnrealizedPnL(newPosition, stock.currentPrice),
        });
      }

      // 他の銘柄も20％にバランス調整（購入のみ）
      STOCKS.forEach(({ ticker: stockTicker }) => {
        if (stockTicker === ticker) return; // 既に処理済み

        const stock = state.stocks.find(s => s.ticker === stockTicker);
        if (!stock) return;

        const position = updatedPositions.get(stockTicker);
        const currentValue = position 
          ? position.quantity * stock.currentPrice 
          : 0;
        
        const targetValue = targetValuePerStock;
        const difference = targetValue - currentValue;

        // 差が大きい場合のみ購入（誤差を避ける）
        if (difference > stock.currentPrice * 0.5 && remainingCoins >= stock.currentPrice) {
          const buyQuantity = Math.floor(Math.min(difference, remainingCoins) / stock.currentPrice);
          if (buyQuantity > 0) {
            const currentPos = updatedPositions.get(stockTicker) || null;
            const newPos = executeBuy(currentPos, stockTicker, buyQuantity, stock.currentPrice);
            const cost = stock.currentPrice * buyQuantity;
            remainingCoins -= cost;
            updatedPositions.set(stockTicker, {
              ...newPos,
              unrealizedPnL: calculateUnrealizedPnL(newPos, stock.currentPrice),
            });
          }
        }
      });

      return {
        ...state,
        coins: remainingCoins,
        positions: updatedPositions,
      };
    }

    case 'SELL_STOCK': {
      const { ticker, quantity, price } = action;
      const position = state.positions.get(ticker);

      if (!position || position.quantity < quantity) {
        // 保有数量不足
        return state;
      }

      const { position: newPosition, realizedPnL } = executeSell(position, quantity, price);
      const damage = damageFromPnL(realizedPnL, DEFAULT_CONFIG);

      const updatedPositions = new Map(state.positions);
      if (newPosition.quantity === 0) {
        updatedPositions.delete(ticker);
      } else {
        const stock = state.stocks.find(s => s.ticker === ticker);
        if (stock) {
          updatedPositions.set(ticker, {
            ...newPosition,
            unrealizedPnL: calculateUnrealizedPnL(newPosition, stock.currentPrice),
          });
        } else {
          updatedPositions.set(ticker, newPosition);
        }
      }

      return {
        ...state,
        coins: state.coins + price * quantity,
        positions: updatedPositions,
        bossHP: Math.max(0, state.bossHP - damage.bossDamage),
        playerHP: Math.max(0, state.playerHP - damage.playerDamage),
      };
    }

    case 'APPLY_DAMAGE': {
      return {
        ...state,
        bossHP: Math.max(0, state.bossHP - action.bossDamage),
        playerHP: Math.max(0, state.playerHP - action.playerDamage),
      };
    }

    case 'PAUSE_GAME': {
      return {
        ...state,
        isPaused: true,
      };
    }

    case 'RESUME_GAME': {
      return {
        ...state,
        isPaused: false,
      };
    }

    case 'RESTART_GAME': {
      const initialState = createInitialState();
      const stocks: Stock[] = STOCKS.map((s: { ticker: string; name: string }, idx: number) => 
        createInitialStock(s.ticker, s.name, 1000 + idx * 200)
      );

      return {
        ...initialState,
        stocks,
        selectedTicker: stocks[0]?.ticker || null,
      };
    }

    case 'CHECK_GAME_OVER': {
      if (state.bossHP <= 0 && !state.isGameOver) {
        return {
          ...state,
          isGameOver: true,
          gameResult: 'victory',
          isPaused: true,
        };
      }
      if (state.playerHP <= 0 && !state.isGameOver) {
        return {
          ...state,
          isGameOver: true,
          gameResult: 'defeat',
          isPaused: true,
        };
      }
      return state;
    }

    case 'CLEAR_NEWS': {
      return {
        ...state,
        currentNews: null,
      };
    }

    default:
      return state;
  }
}

