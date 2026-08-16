// Базовый адрес бэкенда.
// В деве Vite проксирует /api на backend (см. vite.config.ts),
// поэтому здесь достаточно относительного пути.
// В проде задаётся через переменную окружения VITE_BACKEND_URL при сборке.
export const BACKEND_URL: string = import.meta.env.VITE_BACKEND_URL || '/api';

// Список торговых пар для тикера. Ключ — символ на Binance (нижний регистр),
// label — как отображать пользователю.
export interface CoinConfig {
  symbol: string; // напр. "btcusdt"
  label: string; // напр. "BTC / USDT"
}

export const COINS: CoinConfig[] = [
  { symbol: 'btcusdt', label: 'BTC / USDT' },
  { symbol: 'ethusdt', label: 'ETH / USDT' },
  { symbol: 'bnbusdt', label: 'BNB / USDT' },
  { symbol: 'solusdt', label: 'SOL / USDT' },
  { symbol: 'tonusdt', label: 'TON / USDT' },
];

// Публичный WebSocket Binance (не требует ключей и авторизации)
export const BINANCE_WS_URL = (): string => {
  const streams = COINS.map((c) => `${c.symbol}@ticker`).join('/');
  return `wss://stream.binance.com:9443/stream?streams=${streams}`;
};
