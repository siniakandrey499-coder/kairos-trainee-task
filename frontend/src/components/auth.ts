import { BACKEND_URL } from '../config';

interface GoogleUser {
  name: string;
  email: string;
  picture: string;
}

const STORAGE_KEY = 'kairos_google_user';

function guestCardMarkup(): string {
  return `
    <div class="auth-card__header">
      <h2 class="auth-card__title">Online Banking</h2>
    </div>
    <div class="auth-card__tabs">
      <button type="button" class="auth-card__tab is-active" data-tab="signin">Sign In</button>
      <button type="button" class="auth-card__tab" data-tab="email">Enter Email</button>
    </div>
    <div class="auth-card__body">
      <div class="auth-card__panel is-active" data-panel="signin">
        <a class="btn btn--google" href="${BACKEND_URL}/auth/google/login">
          <img src="https://www.google.com/favicon.ico" alt="" width="18" height="18" />
          <span>Google</span>
        </a>
        <p class="auth-card__hint">Start Your Journey Now!</p>
        <div class="auth-card__divider">or</div>
        <button type="button" class="btn btn--outline-gold" disabled title="В этом демо доступна только авторизация через Google">
          Create account
        </button>
      </div>
      <div class="auth-card__panel" data-panel="email">
        <input
          class="auth-card__input"
          type="email"
          placeholder="Enter Email"
          disabled
          title="В этом демо доступна только авторизация через Google"
        />
        <button type="button" class="btn btn--google" style="width:100%" disabled title="В этом демо доступна только авторизация через Google">
          Sign in with email
        </button>
        <p class="auth-card__hint">Start Your Journey Now!</p>
      </div>
    </div>
  `;
}

function userCardMarkup(user: GoogleUser): string {
  return `
    <div class="auth-card__header">
      <h2 class="auth-card__title">Online Banking</h2>
    </div>
    <div class="auth-user">
      <img class="auth-user__avatar" src="${user.picture}" alt="${user.name}" referrerpolicy="no-referrer" />
      <div class="auth-user__info">
        <span class="auth-user__name">${user.name}</span>
        <span class="auth-user__email">${user.email}</span>
      </div>
      <button type="button" class="auth-user__logout" id="logoutBtn">Выйти</button>
    </div>
  `;
}

function wireTabs(container: HTMLElement): void {
  const tabs = container.querySelectorAll<HTMLButtonElement>('.auth-card__tab');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => t.classList.remove('is-active'));
      tab.classList.add('is-active');

      const panels = container.querySelectorAll<HTMLElement>('.auth-card__panel');
      panels.forEach((p) => p.classList.toggle('is-active', p.dataset.panel === tab.dataset.tab));
    });
  });
}

function render(): void {
  const container = document.getElementById('authCard');
  if (!container) return;

  const stored = localStorage.getItem(STORAGE_KEY);
  const user: GoogleUser | null = stored ? JSON.parse(stored) : null;

  if (user) {
    container.innerHTML = userCardMarkup(user);
    document.getElementById('logoutBtn')?.addEventListener('click', () => {
      localStorage.removeItem(STORAGE_KEY);
      render();
    });
  } else {
    container.innerHTML = guestCardMarkup();
    wireTabs(container);
  }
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
    const json = atob(authParam);
    const user: GoogleUser = JSON.parse(json);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
  } catch (err) {
    console.error('Не удалось разобрать данные авторизации:', err);
  } finally {
    params.delete('auth');
    const query = params.toString();
    const newUrl = window.location.pathname + (query ? `?${query}` : '') + window.location.hash;
    window.history.replaceState({}, document.title, newUrl);
  }
}

export function initAuth(): void {
  consumeAuthRedirectParam();
  render();
}
