// ゲームの型定義

export interface NewsItem {
  ticker: string;
  message: string;
  type: 'positive' | 'negative' | 'neutral';
}

export interface Candle {
  time: number; // Unix timestamp (秒)
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface Stock {
  ticker: string;
  name: string;
  currentPrice: number;
  volatility: number; // ボラティリティ
  drift: number; // ドリフト（トレンド）
  candles: Candle[];
  sma5: number[];
  sma20: number[];
}

export interface Lot {
  quantity: number;
  averagePrice: number;
  purchaseTime: number;
}

export interface Position {
  ticker: string;
  quantity: number;
  averagePrice: number;
  lots: Lot[]; // FIFO用
  unrealizedPnL: number; // 未実現損益
}

export interface Trade {
  ticker: string;
  type: 'buy' | 'sell';
  quantity: number;
  price: number;
  timestamp: number;
  realizedPnL?: number; // 売却時の確定損益
}

export interface DamageResult {
  bossDamage: number;
  playerDamage: number;
}

export interface GameState {
  // プレイヤー状態
  playerHP: number;
  bossHP: number;
  coins: number;
  
  // 銘柄データ
  stocks: Stock[];
  selectedTicker: string | null;
  
  // ポジション
  positions: Map<string, Position>;
  
  // ゲーム状態
  isPaused: boolean;
  isGameOver: boolean;
  gameResult: 'victory' | 'defeat' | null;
  
  // 市況ムード
  marketMood: 'bullish' | 'neutral' | 'bearish';
  
  // ターンカウント（雰囲気用）
  turnCount: number;
  
  // ニュース
  currentNews: NewsItem | null;
}

export interface GameConfig {
  initialCoins: number;
  initialPlayerHP: number;
  initialBossHP: number;
  updateInterval: number; // ミリ秒
  profitScale: number; // 利益→ボスダメージ倍率
  lossScale: number; // 損失→プレイヤーダメージ倍率
  autoPauseMinutes: number;
}

export const DEFAULT_CONFIG: GameConfig = {
  initialCoins: 350000,
  initialPlayerHP: 1000,
  initialBossHP: 5000, // 10000 → 5000に削減（スピード感向上）
  updateInterval: 1000, // 1秒
  profitScale: 1 / 6, // 5倍に増加（1/30 * 5 = 1/6）
  lossScale: 1 / 3, // 5倍に増加（1/15 * 5 = 1/3）
  autoPauseMinutes: 3,
};

export const STOCKS: Array<{ ticker: string; name: string }> = [
  { ticker: '4911.T', name: 'SHISEIDO' },
  { ticker: '6752.T', name: 'Panasonic' },
  { ticker: '7203.T', name: 'TOYOTA' },
  { ticker: '6758.T', name: 'SONY' },
  { ticker: '8058.T', name: 'Mitsubishi' },
];

