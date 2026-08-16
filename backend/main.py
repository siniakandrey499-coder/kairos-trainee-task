import base64
import json
import secrets
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

import config

app = FastAPI(title="Trainee Task API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=config.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api = APIRouter(prefix="/api")

# Имя cookie, в которой временно хранится anti-CSRF "state".
# Живёт только на время OAuth-редиректа, полноценных сессий не заводим.
STATE_COOKIE = "oauth_state"


@api.get("/health")
def health() -> dict:
    """Простой health-check эндпоинт."""
    return {"status": "ok"}


@api.get("/auth/google/login")
def google_login() -> RedirectResponse:
    """
    Шаг 1 OAuth2: редиректим пользователя на страницу согласия Google.
    `state` — случайная строка для защиты от CSRF, кладём её в cookie
    и сверяем на callback-шаге.
    """
    state = secrets.token_urlsafe(24)

    params = {
        "client_id": config.GOOGLE_CLIENT_ID,
        "redirect_uri": config.GOOGLE_REDIRECT_URI,
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "access_type": "online",
        "prompt": "select_account",
    }

    auth_url = f"{config.GOOGLE_AUTH_ENDPOINT}?{urlencode(params)}"
    response = RedirectResponse(url=auth_url)
    response.set_cookie(
        key=STATE_COOKIE,
        value=state,
        max_age=300,
        httponly=True,
        samesite="lax",
    )
    return response


@api.get("/auth/google/callback")
async def google_callback(
    request: Request,
    code: str | None = Query(default=None),
    state: str | None = Query(default=None),
    error: str | None = Query(default=None),
) -> RedirectResponse:
    """
    Шаг 2 OAuth2: Google возвращает пользователя сюда с `code`.
    Меняем code на access_token, получаем профиль пользователя
    и редиректим обратно на фронтенд с данными пользователя в query-параметре.

    Сессии/БД не используем — состояние логина хранится на клиенте
    (localStorage), поэтому просто передаём данные один раз через redirect.
    """
    if error:
        return RedirectResponse(url=f"{config.FRONTEND_URL}/?auth_error={error}")

    cookie_state = request.cookies.get(STATE_COOKIE)
    if not code or not state or not cookie_state or state != cookie_state:
        raise HTTPException(status_code=400, detail="Неверный или отсутствующий state/code")

    async with httpx.AsyncClient() as client:
        token_response = await client.post(
            config.GOOGLE_TOKEN_ENDPOINT,
            data={
                "code": code,
                "client_id": config.GOOGLE_CLIENT_ID,
                "client_secret": config.GOOGLE_CLIENT_SECRET,
                "redirect_uri": config.GOOGLE_REDIRECT_URI,
                "grant_type": "authorization_code",
            },
        )
        if token_response.status_code != 200:
            raise HTTPException(status_code=400, detail="Не удалось получить токен от Google")

        access_token = token_response.json().get("access_token")

        userinfo_response = await client.get(
            config.GOOGLE_USERINFO_ENDPOINT,
            headers={"Authorization": f"Bearer {access_token}"},
        )
        if userinfo_response.status_code != 200:
            raise HTTPException(status_code=400, detail="Не удалось получить данные пользователя")

        profile = userinfo_response.json()

    user_payload = {
        "name": profile.get("name", ""),
        "email": profile.get("email", ""),
        "picture": profile.get("picture", ""),
    }
    # Стандартный (не url-safe) base64 — фронтенд декодирует через atob(),
    # а urlencode() ниже сам экранирует +, / и = для безопасной передачи в query-строке.
    encoded = base64.b64encode(json.dumps(user_payload).encode()).decode()

    redirect_url = f"{config.FRONTEND_URL}/?{urlencode({'auth': encoded})}"
    response = RedirectResponse(url=redirect_url)
    response.delete_cookie(STATE_COOKIE)
    return response


app.include_router(api)
