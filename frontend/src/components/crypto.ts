import { BINANCE_WS_URL, COINS } from '../config';

// Формат сообщения комбинированного стрима Binance (@ticker)
// https://binance-docs.github.io/apidocs/spot/en/#individual-symbol-ticker-streams
interface BinanceTickerPayload {
  stream: string;
  data: {
    s: string; // символ, напр. "BTCUSDT"
    c: string; // последняя цена
    P: string; // изменение за 24ч, %
  };
}

const RECONNECT_DELAY_MS = 3000;

function formatPrice(value: number): string {
  const decimals = value >= 100 ? 2 : value >= 1 ? 4 : 6;
  return value.toLocaleString('ru-RU', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function setStatus(state: 'connecting' | 'live' | 'error'): void {
  const dot = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  if (!dot || !text) return;

  dot.classList.remove('is-live', 'is-error');

  if (state === 'live') {
    dot.classList.add('is-live');
    text.textContent = 'Обновляется в реальном времени';
  } else if (state === 'error') {
    dot.classList.add('is-error');
    text.textContent = 'Нет соединения, переподключение…';
  } else {
    text.textContent = 'Подключение…';
  }
}

function ensureRow(symbol: string, label: string): HTMLElement {
  const table = document.getElementById('cryptoTable');
  if (!table) throw new Error('#cryptoTable не найден');

  let row = document.getElementById(`row-${symbol}`);
  if (row) return row;

  row = document.createElement('div');
  row.className = 'crypto__row';
  row.id = `row-${symbol}`;
  row.setAttribute('role', 'row');
  row.innerHTML = `
    <span class="crypto__pair" role="cell">${label}</span>
    <span class="crypto__price" role="cell" id="price-${symbol}">—</span>
    <span class="crypto__change" role="cell" id="change-${symbol}">—</span>
  `;
  table.appendChild(row);
  return row;
}

function updateRow(symbol: string, price: number, changePercent: number): void {
  const priceEl = document.getElementById(`price-${symbol}`);
  const changeEl = document.getElementById(`change-${symbol}`);
  if (!priceEl || !changeEl) return;

  const prevPrice = Number(priceEl.dataset.raw ?? 'NaN');

  priceEl.textContent = `$${formatPrice(price)}`;
  priceEl.dataset.raw = String(price);

  if (!Number.isNaN(prevPrice)) {
    priceEl.classList.remove('flash-up', 'flash-down');
    // reflow, чтобы анимация перезапускалась при повторном срабатывании
    void (priceEl as HTMLElement).offsetWidth;
    priceEl.classList.add(price >= prevPrice ? 'flash-up' : 'flash-down');
  }

  const isUp = changePercent >= 0;
  changeEl.textContent = `${isUp ? '+' : ''}${changePercent.toFixed(2)}%`;
  changeEl.classList.toggle('crypto__change--up', isUp);
  changeEl.classList.toggle('crypto__change--down', !isUp);
}

export function initCrypto(): void {
  COINS.forEach((c) => ensureRow(c.symbol, c.label));

  let socket: WebSocket | null = null;
  let reconnectTimer: number | undefined;

  const connect = () => {
    setStatus('connecting');
    socket = new WebSocket(BINANCE_WS_URL());

    socket.onopen = () => setStatus('live');

    socket.onmessage = (event: MessageEvent<string>) => {
      try {
        const payload: BinanceTickerPayload = JSON.parse(event.data);
        const symbol = payload.data.s.toLowerCase();
        const price = parseFloat(payload.data.c);
        const changePercent = parseFloat(payload.data.P);
        updateRow(symbol, price, changePercent);
      } catch (err) {
        console.error('Ошибка разбора сообщения WebSocket:', err);
      }
    };

    socket.onerror = () => {
      setStatus('error');
    };

    socket.onclose = () => {
      setStatus('error');
      reconnectTimer = window.setTimeout(connect, RECONNECT_DELAY_MS);
    };
  };

  connect();

  window.addEventListener('beforeunload', () => {
    if (reconnectTimer) window.clearTimeout(reconnectTimer);
    socket?.close();
  });
}
