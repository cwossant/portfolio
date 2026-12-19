const root = document.documentElement;
const themeToggle = document.querySelector('#themeToggle');
const themeColor = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  root.dataset.theme = theme;
  themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
  themeColor.content = theme === 'dark' ? '#29231d' : '#ede1c6';
}

let savedTheme;
try {
  savedTheme = localStorage.getItem('portfolio-paper-theme');
} catch {
  // The theme can still be changed when storage is unavailable.
}
applyTheme(savedTheme === 'dark' ? 'dark' : 'light');

themeToggle.addEventListener('click', () => {
  const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const rect = themeToggle.getBoundingClientRect();
    root.style.setProperty('--origin', `${rect.x + rect.width / 2}px ${rect.y + rect.height / 2}px`);
    document.startViewTransition(() => applyTheme(theme));
  } else applyTheme(theme);
  try {
    localStorage.setItem('portfolio-paper-theme', theme);
  } catch {
    // The current page keeps the selected theme.
  }
});

const navToggle = document.querySelector('#navToggle');
const primaryNav = document.querySelector('#primaryNav');
root.classList.add('has-js');

function setMenu(open) {
  primaryNav.classList.toggle('is-open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}

navToggle.addEventListener('click', () => setMenu(navToggle.getAttribute('aria-expanded') === 'false'));

document.addEventListener('click', (event) => {
  if (navToggle.getAttribute('aria-expanded') === 'true' &&
      !navToggle.contains(event.target) && !primaryNav.contains(event.target)) {
    setMenu(false);
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || navToggle.getAttribute('aria-expanded') !== 'true') return;

  setMenu(false);
  navToggle.focus();
});

const emailButton = document.querySelector('[data-copy-email]');
const emailLink = document.querySelector('.contact-email a');
const copyStatus = document.querySelector('#copyStatus');
emailButton.hidden = !navigator.clipboard;
let resetCopyLabel;

emailButton.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(emailLink.href.slice('mailto:'.length));
    emailButton.textContent = 'Email copied!';
    copyStatus.textContent = 'Email address copied to the clipboard.';
  } catch {
    emailButton.textContent = 'Copy email address';
    copyStatus.textContent = 'Could not copy. Use the email link above.';
  }

  window.clearTimeout(resetCopyLabel);
  resetCopyLabel = window.setTimeout(() => {
    emailButton.textContent = 'Copy email address';
    copyStatus.textContent = '';
  }, 2000);
});

document.querySelector('#year').textContent = new Date().getFullYear();

const controls = document.querySelector('.book-controls');
controls.hidden = false;
createPortfolioBook({
  main: document.querySelector('main'),
  previous: document.querySelector('#previousPage'),
  next: document.querySelector('#nextPage'),
  locationLabel: document.querySelector('#bookLocation'),
  nav: primaryNav,
  closeMenu: () => setMenu(false),
});

function openCover() {
  if (location.hash || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  try {
    if (sessionStorage.getItem('cover-opened')) return;
    sessionStorage.setItem('cover-opened', 'yes');
  } catch { return; }
  const cover = document.createElement('button');
  cover.className = 'opening-cover';
  cover.setAttribute('aria-label', 'Skip book opening');
  cover.innerHTML = '<span>✦<br>MDDC<br><small>Portfolio · Manila</small></span>';
  document.querySelector('.book-stage').append(cover);
  function dismiss() {
    cover.remove();
    document.removeEventListener('keydown', dismiss);
  }
  document.addEventListener('keydown', dismiss);
  cover.addEventListener('click', dismiss);
  cover.addEventListener('animationend', dismiss);
  setTimeout(dismiss, 1600);
}
document.fonts.ready.then(openCover);
