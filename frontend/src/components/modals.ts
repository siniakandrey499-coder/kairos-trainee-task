function openModal(modal: HTMLElement): void {
  modal.classList.add('is-open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}

function closeModal(modal: HTMLElement): void {
  modal.classList.remove('is-open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';

  // Ставим видео на паузу при закрытии, чтобы оно не играло в фоне
  const video = modal.querySelector<HTMLVideoElement>('video');
  video?.pause();
}

function wireModal(modal: HTMLElement): void {
  modal.querySelectorAll<HTMLElement>('[data-close-modal]').forEach((el) => {
    el.addEventListener('click', () => closeModal(modal));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal(modal);
  });
}

export function initModals(): void {
  const learnMoreModal = document.getElementById('learnMoreModal');
  const learnMoreBtn = document.getElementById('learnMoreBtn');
  const videoModal = document.getElementById('videoModal');
  const playVideoBtn = document.getElementById('playVideoBtn');
  const modalVideo = document.getElementById('modalVideo') as HTMLVideoElement | null;

  [learnMoreModal, videoModal].forEach((m) => m && wireModal(m));

  learnMoreBtn?.addEventListener('click', () => {
    if (learnMoreModal) openModal(learnMoreModal);
  });

  playVideoBtn?.addEventListener('click', () => {
    if (videoModal) {
      openModal(videoModal);
      modalVideo?.play().catch(() => {
        /* автоплей может быть заблокирован — пользователь нажмёт play сам */
      });
    }
  });

  const addCryptoModal = document.getElementById('addCryptoModal');
  if (addCryptoModal) wireModal(addCryptoModal);
}
