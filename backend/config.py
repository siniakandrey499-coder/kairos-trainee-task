import os

from dotenv import load_dotenv

load_dotenv()


def _require(name: str, default: str | None = None) -> str:
    value = os.getenv(name, default)
    if value is None:
        raise RuntimeError(
            f"Переменная окружения {name} не задана. "
            f"Скопируй backend/.env.example в backend/.env и заполни значения."
        )
    return value


GOOGLE_CLIENT_ID = _require("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = _require("GOOGLE_CLIENT_SECRET")

# Куда Google редиректит после согласия пользователя — должен быть зарегистрирован
# в Google Cloud Console как authorized redirect URI.
GOOGLE_REDIRECT_URI = _require("GOOGLE_REDIRECT_URI", "http://localhost:8000/api/auth/google/callback")

# Куда бэкенд редиректит пользователя обратно после успешного логина.
FRONTEND_URL = _require("FRONTEND_URL", "http://localhost:5173")

GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_ENDPOINT = "https://www.googleapis.com/oauth2/v3/userinfo"

# Список источников, которым разрешено обращаться к API (CORS).
# Для прод-деплоя добавь свой публичный домен фронтенда.
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]
