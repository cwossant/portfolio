document.addEventListener('DOMContentLoaded', () => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(hover: none)').matches;

  /* --------------------------------------------------------
     Theme toggle (persisted)
     -------------------------------------------------------- */
  const root = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');
  const stored = localStorage.getItem('theme');
  const systemPrefersLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  const initialTheme = stored || (systemPrefersLight ? 'light' : 'dark');

  const applyTheme = (theme) => {
    root.setAttribute('data-theme', theme);
    if (themeToggle) {
      themeToggle.setAttribute('aria-pressed', String(theme === 'dark'));
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0d0b16' : '#f4f0ea');
  };

  applyTheme(initialTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      localStorage.setItem('theme', next);
    });
  }

  /* --------------------------------------------------------
     Mobile navigation
     -------------------------------------------------------- */
  const navToggle = document.getElementById('navToggle');
  const primaryNav = document.getElementById('primaryNav');
  const navLinks = primaryNav ? Array.from(primaryNav.querySelectorAll('a')) : [];

  const closeNav = () => {
    if (!primaryNav || !navToggle) return;
    primaryNav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
  };

  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', () => {
      const open = primaryNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(open));
      navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });

    navLinks.forEach((link) => link.addEventListener('click', closeNav));

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeNav();
    });
  }

  /* --------------------------------------------------------
     Smooth scroll for in-page anchors
     -------------------------------------------------------- */
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const id = anchor.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      if (window.lenis) {
        window.lenis.scrollTo(target, { offset: -90 });
      } else {
        target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
    });
  });

  /* --------------------------------------------------------
     Scroll progress bar + back-to-top visibility
     -------------------------------------------------------- */
  const scrollBar = document.getElementById('scrollBar');
  const backToTop = document.getElementById('backToTop');

  const onScroll = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - window.innerHeight;
    const progress = height > 0 ? (scrollTop / height) * 100 : 0;
    if (scrollBar) scrollBar.style.width = `${progress}%`;
    if (backToTop) backToTop.classList.toggle('is-visible', scrollTop > 500);
  };

  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      if (window.lenis) {
        window.lenis.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      }
    });
  }

  /* --------------------------------------------------------
     Active section highlighting in nav
     -------------------------------------------------------- */
  const sections = ['hero', 'profile', 'skills', 'projects', 'experience', 'education', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if (sections.length && navLinks.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((link) => {
            link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
          });
        });
      },
      { threshold: 0.4, rootMargin: '-20% 0px -40% 0px' }
    );
    sections.forEach((section) => navObserver.observe(section));
  }

  /* --------------------------------------------------------
     Reveal-on-scroll animations
     -------------------------------------------------------- */
  const revealElements = document.querySelectorAll('.reveal, .reveal-card');

  if (prefersReducedMotion) {
    revealElements.forEach((el) => el.classList.add('is-visible'));
  } else {
    revealElements.forEach((element, index) => {
      element.style.transitionDelay = `${Math.min(index * 70, 420)}ms`;
    });

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
    );
    revealElements.forEach((element) => revealObserver.observe(element));
  }

  /* --------------------------------------------------------
     Typing effect on hero
     -------------------------------------------------------- */
  const typeTarget = document.getElementById('typeTarget');
  if (typeTarget && !prefersReducedMotion) {
    const words = ['clean products.', 'web apps.', 'mobile apps.', 'good experiences.'];
    let wordIndex = 0;
    let charIndex = words[0].length;
    let deleting = false;

    const tick = () => {
      const current = words[wordIndex];
      typeTarget.textContent = current.slice(0, charIndex);

      if (!deleting && charIndex < current.length) {
        charIndex += 1;
      } else if (deleting && charIndex > 0) {
        charIndex -= 1;
      } else if (!deleting && charIndex === current.length) {
        deleting = true;
        return window.setTimeout(tick, 1600);
      } else {
        deleting = false;
        wordIndex = (wordIndex + 1) % words.length;
      }

      window.setTimeout(tick, deleting ? 45 : 95);
    };

    window.setTimeout(tick, 1800);
  }

  /* --------------------------------------------------------
     Smooth scrolling engine (Lenis) — skip on touch/reduced motion
     -------------------------------------------------------- */
  if (window.Lenis && !prefersReducedMotion && !isTouch) {
    const lenis = new window.Lenis({
      duration: 1.1,
      smoothWheel: true,
      wheelMultiplier: 0.9,
    });
    window.lenis = lenis;

    lenis.on('scroll', onScroll);

    const raf = (time) => {
      lenis.raf(time);
      requestAnimationFrame(raf);
    };
    requestAnimationFrame(raf);
  }

  /* --------------------------------------------------------
     3D tilt on cards — skip on touch devices
     -------------------------------------------------------- */
  if (window.VanillaTilt && !prefersReducedMotion && !isTouch) {
    VanillaTilt.init(document.querySelectorAll('[data-tilt]'), {
      max: 8,
      speed: 600,
      glare: true,
      'max-glare': 0.14,
      scale: 1.015,
    });
  }

  /* --------------------------------------------------------
     Copy email to clipboard
     -------------------------------------------------------- */
  const emailButton = document.querySelector('[data-copy-email]');
  // TODO: replace with your real email (must match the address shown in index.html)
  const emailAddress = 'markdwayne.delacruz@example.com';

  if (emailButton) {
    const original = emailButton.textContent;
    emailButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(emailAddress);
        emailButton.textContent = 'Email copied!';
      } catch {
        window.location.href = `mailto:${emailAddress}`;
      }
      window.setTimeout(() => {
        emailButton.textContent = original;
      }, 1800);
    });
  }

  /* --------------------------------------------------------
     Footer year
     -------------------------------------------------------- */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
});
