import { BACKEND_URL } from '../config';

interface GoogleUser {
  name: string;
  email: string;
  picture: string;
}

const STORAGE_KEY = 'google_user';

function renderGuestState(container: HTMLElement): void {
  container.innerHTML = '';
  const btn = document.createElement('a');
  btn.className = 'btn btn--google';
  btn.href = `${BACKEND_URL}/auth/google/login`;
  btn.textContent = 'Войти через Google';
  container.appendChild(btn);
}

function renderUserState(container: HTMLElement, user: GoogleUser): void {
  container.innerHTML = '';

  const wrapper = document.createElement('div');
  wrapper.className = 'auth-user';

  const avatar = document.createElement('img');
  avatar.className = 'auth-user__avatar';
  avatar.src = user.picture;
  avatar.alt = user.name;
  avatar.referrerPolicy = 'no-referrer';

  const name = document.createElement('span');
  name.className = 'auth-user__name';
  name.textContent = user.name;

  const logout = document.createElement('button');
  logout.className = 'btn btn--ghost';
  logout.textContent = 'Выйти';
  logout.addEventListener('click', () => {
    localStorage.removeItem(STORAGE_KEY);
    renderAllAuthBlocks();
  });

  wrapper.append(avatar, name, logout);
  container.appendChild(wrapper);
}

function renderAllAuthBlocks(): void {
  const stored = localStorage.getItem(STORAGE_KEY);
  const user: GoogleUser | null = stored ? JSON.parse(stored) : null;

  document.querySelectorAll<HTMLElement>('#authBlock, #heroAuth').forEach((el) => {
    if (user) {
      renderUserState(el, user);
    } else {
      renderGuestState(el);
    }
  });
}

/**
 * После успешного логина бэкенд редиректит на
 * `${FRONTEND_URL}/?auth=<base64(JSON)>`.
 * Здесь мы читаем этот параметр, сохраняем пользователя и чистим URL.
 */
function consumeAuthRedirectParam(): void {
  const params = new URLSearchParams(window.location.search);
  const authParam = params.get('auth');
  if (!authParam) return;

  try {
    const json = atob(decodeURIComponent(authParam));
    const user: GoogleUser = JSON.parse(json);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  } catch (err) {
    console.error('Не удалось разобрать данные авторизации:', err);
  } finally {
    params.delete('auth');
    const newUrl =
      window.location.pathname + (params.toString() ? `?${params.toString()}` : '') + window.location.hash;
    window.history.replaceState({}, document.title, newUrl);
  }
}

export function initAuth(): void {
  consumeAuthRedirectParam();
  renderAllAuthBlocks();
}
