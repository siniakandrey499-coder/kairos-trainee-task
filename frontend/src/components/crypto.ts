import { ALL_COINS, BINANCE_WS_URL, CoinConfig } from '../config';

interface BinanceTickerPayload {
  stream: string;
  data: {
    s: string; // символ, напр. "BTCUSDT"
    c: string; // последняя цена
  };
}

const RECONNECT_DELAY_MS = 3000;
const VISIBILITY_STORAGE_KEY = 'kairos_visible_coins';

function formatPrice(value: number): string {
  const decimals = value >= 100 ? 2 : value >= 1 ? 3 : 4;
  return `$${value.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

function coinKey(coin: CoinConfig): string {
  return coin.symbol ?? coin.label.toLowerCase();
}

function loadVisibility(): Set<string> {
  try {
    const raw = localStorage.getItem(VISIBILITY_STORAGE_KEY);
    if (raw) return new Set(JSON.parse(raw));
  } catch {
    /* игнорируем битые данные в localStorage */
  }
  return new Set(ALL_COINS.map(coinKey));
}

function saveVisibility(visible: Set<string>): void {
  localStorage.setItem(VISIBILITY_STORAGE_KEY, JSON.stringify([...visible]));
}

function setStatus(state: 'connecting' | 'live' | 'error'): void {
  const dot = document.getElementById('statusDot');
  const text = document.getElementById('statusText');
  if (!dot || !text) return;

  dot.classList.remove('is-live', 'is-error');

  if (state === 'live') {
    dot.classList.add('is-live');
    text.textContent = 'Курсы обновляются в реальном времени';
  } else if (state === 'error') {
    dot.classList.add('is-error');
    text.textContent = 'Нет соединения, переподключение…';
  } else {
    text.textContent = 'Подключение…';
  }
}

function iconUrl(coin: CoinConfig): string {
  const ticker = (coin.symbol ?? `${coin.label}usdt`).replace('usdt', '');
  return `https://cdn.jsdelivr.net/gh/atomiclabs/cryptocurrency-icons@1.0.1/128/color/${ticker}.png`;
}

function buildRow(coin: CoinConfig, side: 'left' | 'right'): HTMLLIElement {
  const li = document.createElement('li');
  li.className = 'crypto-row';
  li.id = `row-${coinKey(coin)}`;

  const icon = document.createElement('img');
  icon.className = 'crypto-row__icon';
  icon.src = iconUrl(coin);
  icon.alt = coin.label;
  icon.width = 26;
  icon.height = 26;
  icon.onerror = () => {
    icon.style.visibility = 'hidden';
  };

  const name = document.createElement('span');
  name.className = 'crypto-row__name';
  name.textContent = coin.label;

  const price = document.createElement('span');
  price.className = 'crypto-row__price';
  price.id = `price-${coinKey(coin)}`;
  price.textContent = coin.staticPrice ? formatPrice(coin.staticPrice) : '—';
  if (coin.staticPrice) price.dataset.raw = String(coin.staticPrice);

  // Порядок элементов зеркальный: слева цена→имя→иконка (иконка ближе к кругу),
  // справа иконка→имя→цена (иконка тоже ближе к кругу).
  if (side === 'left') {
    li.append(price, name, icon);
  } else {
    li.append(icon, name, price);
  }

  return li;
}

function updatePrice(key: string, price: number): void {
  const priceEl = document.getElementById(`price-${key}`);
  if (!priceEl) return;

  const prevPrice = Number(priceEl.dataset.raw ?? 'NaN');
  priceEl.textContent = formatPrice(price);
  priceEl.dataset.raw = String(price);

  if (!Number.isNaN(prevPrice) && prevPrice !== price) {
    priceEl.classList.remove('flash-up', 'flash-down');
    void (priceEl as HTMLElement).offsetWidth; // reflow — перезапуск анимации
    priceEl.classList.add(price >= prevPrice ? 'flash-up' : 'flash-down');
  }
}

function applyVisibility(visible: Set<string>): void {
  ALL_COINS.forEach((coin) => {
    const row = document.getElementById(`row-${coinKey(coin)}`);
    if (row) row.style.display = visible.has(coinKey(coin)) ? 'flex' : 'none';
  });
}

/** Модалка выбора отображаемых монет (открывается по кнопке "Add a Cryptocurrency") */
function initAddCryptoModal(visible: Set<string>): void {
  const modal = document.getElementById('addCryptoModal');
  const list = document.getElementById('addCryptoList');
  const openBtn = document.getElementById('addCryptoBtn');
  if (!modal || !list || !openBtn) return;

  list.innerHTML = '';
  ALL_COINS.forEach((coin) => {
    const key = coinKey(coin);
    const item = document.createElement('label');
    item.className = 'add-crypto-item';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = visible.has(key);
    checkbox.addEventListener('change', () => {
      if (checkbox.checked) visible.add(key);
      else visible.delete(key);
      saveVisibility(visible);
      applyVisibility(visible);
    });

    const span = document.createElement('span');
    span.textContent = coin.label;

    item.append(checkbox, span);
    list.appendChild(item);
  });

  openBtn.addEventListener('click', () => {
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
  });
}

export function initCrypto(): void {
  const listLeft = document.getElementById('cryptoListLeft');
  const listRight = document.getElementById('cryptoListRight');
  if (!listLeft || !listRight) return;

  const [leftCoins, rightCoins] = [ALL_COINS.slice(0, 5), ALL_COINS.slice(5)];
  leftCoins.forEach((coin) => listLeft.appendChild(buildRow(coin, 'left')));
  rightCoins.forEach((coin) => listRight.appendChild(buildRow(coin, 'right')));

  const visible = loadVisibility();
  applyVisibility(visible);
  initAddCryptoModal(visible);

  const symbolToKey = new Map<string, string>();
  ALL_COINS.forEach((coin) => {
    if (coin.symbol) symbolToKey.set(coin.symbol.toUpperCase(), coinKey(coin));
  });

  let socket: WebSocket | null = null;
  let reconnectTimer: number | undefined;

  const connect = () => {
    setStatus('connecting');
    socket = new WebSocket(BINANCE_WS_URL());

    socket.onopen = () => setStatus('live');

    socket.onmessage = (event: MessageEvent<string>) => {
      try {
        const payload: BinanceTickerPayload = JSON.parse(event.data);
        const key = symbolToKey.get(payload.data.s);
        if (!key) return;
        updatePrice(key, parseFloat(payload.data.c));
      } catch (err) {
        console.error('Ошибка разбора сообщения WebSocket:', err);
      }
    };

    socket.onerror = () => setStatus('error');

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
