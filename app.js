const root = document.documentElement;
const themeToggle = document.querySelector('#themeToggle');
const themeColor = document.querySelector('meta[name="theme-color"]');

function applyTheme(theme) {
  root.dataset.theme = theme;
  themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
  themeColor.content = theme === 'dark' ? '#232821' : '#f5edde';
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
  applyTheme(theme);
  try {
    localStorage.setItem('portfolio-paper-theme', theme);
  } catch {
    // The current page keeps the selected theme.
  }
});

const navToggle = document.querySelector('#navToggle');
const primaryNav = document.querySelector('#primaryNav');
const navLinks = [...primaryNav.querySelectorAll('a')];
const sections = navLinks.map((link) => document.querySelector(link.hash));
root.classList.add('has-js');

function setMenu(open) {
  primaryNav.classList.toggle('is-open', open);
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
}

navToggle.addEventListener('click', () => setMenu(navToggle.getAttribute('aria-expanded') === 'false'));

primaryNav.addEventListener('click', (event) => {
  const link = event.target.closest('a');
  if (!link || navToggle.getAttribute('aria-expanded') !== 'true') return;

  const section = document.querySelector(link.hash);
  section.focus({ preventScroll: true });
  setMenu(false);
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || navToggle.getAttribute('aria-expanded') !== 'true') return;

  setMenu(false);
  navToggle.focus();
});

const backToTop = document.querySelector('#backToTop');
const topbar = document.querySelector('.topbar');
let scrollUpdatePending = false;

function updateScrollState() {
  scrollUpdatePending = false;
  backToTop.classList.toggle('is-visible', window.scrollY > 650);

  const readingLine = topbar.offsetHeight + window.innerHeight * 0.22;
  const activeSection = sections.findLast((section) => section.getBoundingClientRect().top <= readingLine);

  for (const link of navLinks) {
    if (link.hash === `#${activeSection?.id}`) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  }
}

function scheduleScrollUpdate() {
  if (scrollUpdatePending) return;

  scrollUpdatePending = true;
  window.requestAnimationFrame(updateScrollState);
}

window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
window.addEventListener('resize', scheduleScrollUpdate);
updateScrollState();

backToTop.addEventListener('click', () => {
  topbar.querySelector('.brand').focus({ preventScroll: true });
  window.scrollTo({ top: 0 });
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
