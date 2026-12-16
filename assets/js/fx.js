(() => {
  'use strict';

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  const SCRAMBLE_CHARS = '01#/_<>[]*$@%&';

  const isReducedMotion = () => motionQuery.matches;
  const hasFinePointer = () => finePointerQuery.matches;

  /* 1. نوار پیشرفت اسکرول لیزری */
  const progressBar = document.createElement('div');
  progressBar.id = 'scroll-progress';
  progressBar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progressBar);

  const updateScrollProgress = () => {
    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
    progressBar.style.setProperty('--scroll-progress', ratio.toFixed(4));
  };
  window.addEventListener('scroll', updateScrollProgress, { passive: true });
  window.addEventListener('resize', updateScrollProgress, { passive: true });
  updateScrollProgress();

  /* 2. همگام‌سازی متن گلیچ سایبری با تغییر زبان i18n */
  const heroTitles = document.querySelectorAll('.hero-name');
  heroTitles.forEach((el) => {
    const syncText = () => {
      const txt = el.textContent.trim();
      if (txt) {
        el.setAttribute('data-text', txt);
        el.classList.add('has-glitch');
      }
    };
    syncText();
    new MutationObserver(syncText).observe(el, {
      childList: true,
      characterData: true,
      subtree: true,
    });
  });

  /* 3. چرخش سه‌بعدی کارت‌ها + هاله نور دنبال‌کننده موس */
  const enhanceCard = (card) => {
    if (card.dataset.fxBound === '1') return;
    card.dataset.fxBound = '1';

    if (!card.querySelector('.card-spotlight')) {
      const spot = document.createElement('span');
      spot.className = 'card-spotlight';
      spot.setAttribute('aria-hidden', 'true');
      card.prepend(spot);
    }

    card.addEventListener('mousemove', (e) => {
      if (isReducedMotion() || !hasFinePointer()) return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;

      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const nx = (x / rect.width) * 2 - 1;
      const ny = (y / rect.height) * 2 - 1;

      const maxTilt = 7;
      card.style.setProperty('--rx', `${(-ny * maxTilt).toFixed(2)}deg`);
      card.style.setProperty('--ry', `${(nx * maxTilt).toFixed(2)}deg`);
      card.style.setProperty('--mx', `${x.toFixed(1)}px`);
      card.style.setProperty('--my', `${y.toFixed(1)}px`);
      card.style.setProperty('--spot-opacity', '1');
    });

    card.addEventListener('mouseleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--spot-opacity', '0');
    });
  };

  const scanCards = () => {
    document
      .querySelectorAll('.project-card, .stat-card, .skill-category, .wallet-card, .rial-card')
      .forEach(enhanceCard);
  };
  scanCards();

  ['wallet-container', 'rial-container'].forEach((id) => {
    const container = document.getElementById(id);
    if (!container) return;
    new MutationObserver(scanCards).observe(container, { childList: true, subtree: true });
  });

  /* 4. دکمه‌های مغناطیسی + موج کلیک روی دکمه‌ها */
  const magnetSelector =
    '.project-link, .social-link, .back-to-top, .nav-back, .copy-btn, .qr-btn, .rial-btn';

  document.addEventListener('mousemove', (e) => {
    const active = document.querySelector(`${magnetSelector}:hover`);
    document.querySelectorAll('[data-fx-mag="1"]').forEach((btn) => {
      if (btn !== active) {
        btn.style.setProperty('--mag-x', '0px');
        btn.style.setProperty('--mag-y', '0px');
        btn.removeAttribute('data-fx-mag');
      }
    });

    if (!active || isReducedMotion() || !hasFinePointer()) return;
    const rect = active.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.24;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.24;
    const clamp = (v) => Math.max(-7, Math.min(7, v));

    active.setAttribute('data-fx-mag', '1');
    active.style.setProperty('--mag-x', `${clamp(dx).toFixed(1)}px`);
    active.style.setProperty('--mag-y', `${clamp(dy).toFixed(1)}px`);
  });

  document.addEventListener('click', (e) => {
    if (isReducedMotion()) return;
    const btn = e.target.closest(
      'button:not(.menu-overlay), .project-link, .social-link, .nav-back, .rial-btn, .bn-link'
    );
    if (!btn) return;

    const ripple = document.createElement('span');
    ripple.className = 'fx-ripple';
    ripple.setAttribute('aria-hidden', 'true');
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
    ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
    btn.classList.add('fx-ripple-host');
    btn.appendChild(ripple);
    ripple.addEventListener('animationend', () => ripple.remove(), { once: true });
  });

  /* 5. افکت رمزگشایی ترمینال روی هاور تیترها */
  const activeScrambles = new WeakMap();

  const runScramble = (el) => {
    if (isReducedMotion() || !hasFinePointer()) return;
    if (el.children.length > 0 && !el.classList.contains('nav-logo')) return;

    const targetNode = el.classList.contains('nav-logo') ? el.firstChild : el;
    if (!targetNode || targetNode.nodeType !== Node.TEXT_NODE) return;

    const prev = activeScrambles.get(el);
    if (prev) cancelAnimationFrame(prev.raf);

    const original = targetNode.textContent;
    const len = original.length;
    if (!len) return;

    const rect = el.getBoundingClientRect();
    el.style.minWidth = `${Math.ceil(rect.width)}px`;

    let frame = 0;
    const totalFrames = Math.min(26, Math.max(12, len + 6));
    let cancelled = false;

    const langObserver = new MutationObserver(() => {
      cancelled = true;
      cancelAnimationFrame(state.raf);
      el.style.minWidth = '';
      langObserver.disconnect();
    });
    langObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    const step = () => {
      if (cancelled || isReducedMotion()) {
        targetNode.textContent = original;
        el.style.minWidth = '';
        langObserver.disconnect();
        return;
      }

      const progress = frame / totalFrames;
      const revealedCount = Math.floor(progress * len);
      let out = '';

      for (let i = 0; i < len; i++) {
        const ch = original[i];
        if (ch === ' ' || ch === '\n') {
          out += ch;
        } else if (i < revealedCount) {
          out += ch;
        } else {
          out += SCRAMBLE_CHARS[(Math.random() * SCRAMBLE_CHARS.length) | 0];
        }
      }

      targetNode.textContent = out;
      frame++;

      if (frame <= totalFrames) {
        state.raf = requestAnimationFrame(step);
      } else {
        targetNode.textContent = original;
        el.style.minWidth = '';
        langObserver.disconnect();
        activeScrambles.delete(el);
      }
    };

    const state = { raf: requestAnimationFrame(step) };
    activeScrambles.set(el, state);
  };

  document.addEventListener(
    'mouseenter',
    (e) => {
      const target = e.target.closest('.project-title, .section-title, .nav-logo');
      if (target) runScramble(target);
    },
    true
  );

  /* 6. لایه ذرات نئونی و شوک‌ویو کلیک (کاملاً مستقل از #bg-canvas) */
  const fxCanvas = document.createElement('canvas');
  fxCanvas.id = 'fx-canvas';
  fxCanvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(fxCanvas);

  const ctx = fxCanvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;
  let lastMove = 0;
  const particles = [];
  const rings = [];

  const getPalette = () => {
    const styles = getComputedStyle(document.documentElement);
    return {
      accent: styles.getPropertyValue('--color-accent').trim() || '#c084fc',
      success: styles.getPropertyValue('--color-success').trim() || '#4ade80',
    };
  };

  const resizeCanvas = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    fxCanvas.width = Math.floor(width * dpr);
    fxCanvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas, { passive: true });

  const ensureLoop = () => {
    if (rafId !== null || isReducedMotion() || document.hidden) return;
    rafId = requestAnimationFrame(tick);
  };

  const tick = () => {
    ctx.clearRect(0, 0, width, height);

    if (isReducedMotion() || document.hidden) {
      particles.length = 0;
      rings.length = 0;
      rafId = null;
      return;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= p.decay;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.life * 0.85;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.radius += (r.maxRadius - r.radius) * 0.14;
      r.life -= 0.035;
      if (r.life <= 0) {
        rings.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = r.life * 0.7;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    if (particles.length > 0 || rings.length > 0) {
      rafId = requestAnimationFrame(tick);
    } else {
      rafId = null;
    }
  };

  window.addEventListener(
    'mousemove',
    (e) => {
      if (isReducedMotion() || !hasFinePointer()) return;
      const now = performance.now();
      if (now - lastMove < 22) return;
      lastMove = now;

      const palette = getPalette();
      particles.push({
        x: e.clientX,
        y: e.clientY,
        vx: (Math.random() - 0.5) * 1.4,
        vy: (Math.random() - 0.5) * 1.4 - 0.3,
        size: 1.8 + Math.random() * 1.8,
        life: 1,
        decay: 0.045 + Math.random() * 0.025,
        color: Math.random() > 0.25 ? palette.accent : palette.success,
      });
      if (particles.length > 60) particles.shift();
      ensureLoop();
    },
    { passive: true }
  );

  window.addEventListener(
    'click',
    (e) => {
      if (isReducedMotion()) return;
      const palette = getPalette();
      rings.push({
        x: e.clientX,
        y: e.clientY,
        radius: 4,
        maxRadius: 56,
        life: 1,
        color: palette.accent,
      });

      for (let i = 0; i < 10; i++) {
        const angle = (Math.PI * 2 * i) / 10 + Math.random() * 0.3;
        const speed = 1.6 + Math.random() * 2.4;
        particles.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: 2.2,
          life: 1,
          decay: 0.04,
          color: i % 3 === 0 ? palette.success : palette.accent,
        });
      }
      ensureLoop();
    },
    { passive: true }
  );

  motionQuery.addEventListener('change', () => {
    if (isReducedMotion()) {
      particles.length = 0;
      rings.length = 0;
      ctx.clearRect(0, 0, width, height);
      document.querySelectorAll('.project-card, .stat-card, .skill-category, .wallet-card, .rial-card').forEach((card) => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
        card.style.setProperty('--spot-opacity', '0');
      });
    }
  });
})();
