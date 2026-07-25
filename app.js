document.addEventListener('DOMContentLoaded', () => {
  const revealElements = document.querySelectorAll('.reveal, .reveal-card');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const emailButton = document.querySelector('[data-copy-email]');
  const emailAddress = 'hello@yourdomain.com';

  revealElements.forEach((element, index) => {
    const delay = index * 90;
    element.style.transitionDelay = `${delay}ms`;
  });

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      }
    },
    {
      threshold: 0.18,
      rootMargin: '0px 0px -8% 0px',
    }
  );

  revealElements.forEach((element) => observer.observe(element));

  if (window.Lenis && !prefersReducedMotion) {
    const lenis = new window.Lenis({
      duration: 1.15,
      smoothWheel: true,
      wheelMultiplier: 0.85,
      touchMultiplier: 1.1,
    });

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    requestAnimationFrame(raf);
  }

  if (window.VanillaTilt && !prefersReducedMotion) {
    VanillaTilt.init(document.querySelectorAll('[data-tilt]'), {
      max: 12,
      speed: 600,
      glare: true,
      'max-glare': 0.12,
      scale: 1.02,
    });
  }

  if (emailButton) {
    emailButton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(emailAddress);
        emailButton.textContent = 'Email Copied';
      } catch {
        window.location.href = `mailto:${emailAddress}`;
      }

      window.setTimeout(() => {
        emailButton.textContent = 'Copy Email Address';
      }, 1800);
    });
  }
});
