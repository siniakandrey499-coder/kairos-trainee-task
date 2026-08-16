# Trainee Task — Fullstack

Адаптивная страница с Hero-секцией (автоплей видео + Google-авторизация)
и таблицей курсов криптовалют в реальном времени.

## Стек

- **Frontend:** Vite + TypeScript + CSS (без фреймворков и библиотек)
- **Backend:** Python (FastAPI) — только Google OAuth2
- **Live-курсы:** публичный WebSocket Binance (`stream.binance.com`)

## Структура проекта

```
.
├── frontend/               # Vite-приложение
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth.ts     # Кнопка/состояние Google-логина
│   │   │   ├── crypto.ts   # Live-тикер курсов через WebSocket
│   │   │   └── nav.ts      # Мобильное меню
│   │   ├── config.ts       # Настройки: URL бэкенда, список монет
│   │   ├── main.ts         # Точка входа
│   │   └── style.css       # Все стили + дизайн-токены (CSS-переменные)
│   ├── public/
│   │   └── hero.mp4        # Видео для Hero-секции
│   └── index.html
├── backend/                 # FastAPI-приложение
│   ├── main.py              # Роуты: /api/health, /api/auth/google/*
│   ├── config.py            # Чтение переменных окружения
│   └── requirements.txt
└── README.md
```

## Как это работает

### Google OAuth2 (без сессий и БД)

1. Пользователь жмёт «Войти через Google» → браузер переходит на
   `GET /api/auth/google/login`.
2. Бэкенд редиректит на страницу согласия Google (`state` кладётся
   в httpOnly-cookie на 5 минут — только для защиты от CSRF, это не сессия).
3. Google возвращает пользователя на `GET /api/auth/google/callback?code=...`.
4. Бэкенд меняет `code` на `access_token`, запрашивает профиль
   (`name`, `email`, `picture`) и **один раз** редиректит пользователя
   обратно на фронтенд: `FRONTEND_URL/?auth=<base64(JSON профиля)>`.
5. Фронтенд читает параметр `auth` из URL, сохраняет данные в
   `localStorage` и сразу же чистит адресную строку.

Состояние на сервере не хранится — поэтому «выход» это просто
удаление данных из `localStorage` на клиенте.

### Live-курсы криптовалют

Список пар задан в `frontend/src/config.ts` (`COINS`). Модуль
`crypto.ts` открывает один комбинированный WebSocket-стрим Binance
(`.../stream?streams=btcusdt@ticker/ethusdt@ticker/...`) и обновляет
цену и % изменения за 24ч в реальном времени, с автопереподключением
при обрыве соединения.

---

## Локальный запуск

### 1. Backend

```bash
cd backend
python3 -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env
# впиши в .env GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET (см. ниже, как их получить)

uvicorn main:app --reload --port 8000
```

Бэкенд поднимется на `http://localhost:8000`, роуты доступны под
`/api/...` (Swagger-документация — `http://localhost:8000/docs`).

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Откроется `http://localhost:5173`. В деве Vite сам проксирует
запросы `/api/*` на `http://localhost:8000` (см. `vite.config.ts`),
дополнительно ничего настраивать не нужно.

### 3. Продакшн-сборка фронтенда

```bash
cd frontend
cp .env.example .env
# укажи VITE_BACKEND_URL=https://<твой-бэкенд-домен>/api
npm run build
```

Готовые статические файлы появятся в `frontend/dist/` — их можно
раздавать любым статик-хостингом (Netlify, Vercel, Timeweb, Nginx и т.д.).

---

## Получение Google OAuth Client ID/Secret

1. [Google Cloud Console](https://console.cloud.google.com/) → создать
   проект (или выбрать существующий).
2. **APIs & Services → OAuth consent screen** — заполнить базовые
   поля, тип User Type: External, добавить себя в тестовые пользователи
   (пока приложение не опубликовано).
3. **APIs & Services → Credentials → Create Credentials → OAuth client ID**,
   тип **Web application**.
4. **Authorized redirect URIs** — добавить:
   - `http://localhost:8000/api/auth/google/callback` (для локальной разработки)
   - `https://<твой-прод-бэкенд-домен>/api/auth/google/callback` (для прода)
5. Скопировать `Client ID` и `Client secret` в `backend/.env`.

---

## Деплой

Нужны два публичных адреса: один для статики фронтенда, другой —
для Python-бэкенда (он не может быть статикой, ему нужен процесс).

**Фронтенд (статика):** Netlify / Vercel / Timeweb Static Hosting —
собрать `npm run build`, залить содержимое `frontend/dist`.

**Бэкенд (Python-процесс):** Render / Railway / Fly.io / VPS
(Timeweb Cloud Server) — задать переменные окружения из
`backend/.env.example`, команда запуска:
`uvicorn main:app --host 0.0.0.0 --port $PORT`.

После деплоя:

1. Впиши прод-URL бэкенда в `ALLOWED_ORIGINS` (бэкенд) — домен фронтенда.
2. Впиши прод-URL фронтенда в `FRONTEND_URL` (бэкенд).
3. Впиши прод-URL бэкенда в `VITE_BACKEND_URL` (фронтенд, пересобрать).
4. Добавь оба redirect URI в Google Cloud Console (см. выше).

---

## Известные ограничения / TODO

- Вёрстка остальных секций (About, Footer) — заглушки, требуют сверки
  с финальным макетом Figma для пиксель-перфекта.
- `hero-poster.jpg` (постер видео до автоплея) нужно добавить в
  `frontend/public/` — сейчас атрибут `poster` ссылается на
  отсутствующий файл, это не критично (просто не будет постера).
