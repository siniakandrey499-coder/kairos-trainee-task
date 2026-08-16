import './style.css';
import { initNav } from './components/nav';
import { initAuth } from './components/auth';
import { initCrypto } from './components/crypto';

document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initAuth();
  initCrypto();
});
