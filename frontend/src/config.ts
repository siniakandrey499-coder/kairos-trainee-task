// Базовый адрес бэкенда.
// В деве Vite проксирует /api на backend (см. vite.config.ts),
// поэтому здесь достаточно относительного пути.
// В проде задаётся через переменную окружения VITE_BACKEND_URL при сборке.
export const BACKEND_URL: string = import.meta.env.VITE_BACKEND_URL || '/api';

export interface CoinConfig {
  /** Символ пары на Binance (нижний регистр), null — монета не торгуется в паре с USDT (напр. сам USDT) */
  symbol: string | null;
  label: string;
  /** Статичная цена для монет без прямой пары на Binance (напр. USDT всегда ≈ $1.000) */
  staticPrice?: number;
}

// Левая колонка виджета (по макету Figma)
export const COINS_LEFT: CoinConfig[] = [
  { symbol: 'btcusdt', label: 'Bitcoin' },
  { symbol: 'ethusdt', label: 'Ethereum' },
  { symbol: 'solusdt', label: 'Solana' },
  { symbol: 'xrpusdt', label: 'XRP' },
  { symbol: 'usdcusdt', label: 'USD Coin' },
];

// Правая колонка виджета
export const COINS_RIGHT: CoinConfig[] = [
  { symbol: 'bnbusdt', label: 'Binance Coin' },
  { symbol: 'nightusdt', label: 'Midnight' },
  { symbol: 'dogeusdt', label: 'Dogecoin' },
  { symbol: 'suiusdt', label: 'Sui' },
  { symbol: null, label: 'Tether', staticPrice: 1.0 },
];

export const ALL_COINS: CoinConfig[] = [...COINS_LEFT, ...COINS_RIGHT];

// Публичный WebSocket Binance (не требует ключей и авторизации)
export const BINANCE_WS_URL = (): string => {
  const streams = ALL_COINS.filter((c) => c.symbol).map((c) => `${c.symbol}@ticker`).join('/');
  return `wss://stream.binance.com:9443/stream?streams=${streams}`;
};
