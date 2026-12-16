(() => {
  'use strict';

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
  const SCRAMBLE_CHARS = '01#/_<>[]*$@%&';

  const isReducedMotion = () => motionQuery.matches;
  const hasFinePointer = () => finePointerQuery.matches;

  /* 1. نوار پیشرفت اسکرول لیزری + اینرسی حرکتی اسکرول در دسکتاپ و موبایل */
  const progressBar = document.createElement('div');
  progressBar.id = 'scroll-progress';
  progressBar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progressBar);

  let lastScrollY = window.scrollY;
  let targetSkew = 0;
  let currentSkew = 0;
  let skewRaf = null;

  const tickSkew = () => {
    if (isReducedMotion()) {
      currentSkew = 0;
      targetSkew = 0;
      document.documentElement.style.setProperty('--scroll-skew', '0deg');
      skewRaf = null;
      return;
    }

    currentSkew += (targetSkew - currentSkew) * 0.16;
    targetSkew *= 0.84;

    if (Math.abs(currentSkew) < 0.02 && Math.abs(targetSkew) < 0.02) {
      currentSkew = 0;
      targetSkew = 0;
      document.documentElement.style.setProperty('--scroll-skew', '0deg');
      skewRaf = null;
      return;
    }

    document.documentElement.style.setProperty('--scroll-skew', `${currentSkew.toFixed(2)}deg`);
    skewRaf = requestAnimationFrame(tickSkew);
  };

  const onScroll = () => {
    const y = window.scrollY;
    const doc = document.documentElement;
    const maxScroll = doc.scrollHeight - window.innerHeight;
    const ratio = maxScroll > 0 ? Math.min(1, Math.max(0, y / maxScroll)) : 0;
    progressBar.style.setProperty('--scroll-progress', ratio.toFixed(4));

    if (!isReducedMotion()) {
      const delta = y - lastScrollY;
      targetSkew = Math.max(-1.6, Math.min(1.6, delta * 0.04));
      if (skewRaf === null) skewRaf = requestAnimationFrame(tickSkew);
    }
    lastScrollY = y;
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* 2. همگام‌سازی متن گلیچ سایبری + رادار مداری هیرو + پارالاکس */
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

  const mainHero = document.querySelector('.hero:not(.hero--compact)');
  if (mainHero && !mainHero.querySelector('.hero-orbit')) {
    const SVG_NS = 'http://www.w3.org/2000/svg';
    const orbit = document.createElement('div');
    orbit.className = 'hero-orbit';
    orbit.setAttribute('aria-hidden', 'true');

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 400 400');
    svg.setAttribute('focusable', 'false');

    const ringOuter = document.createElementNS(SVG_NS, 'circle');
    ringOuter.setAttribute('cx', '200');
    ringOuter.setAttribute('cy', '200');
    ringOuter.setAttribute('r', '182');
    ringOuter.setAttribute('class', 'hero-orbit-ring hero-orbit-ring--outer');

    const ringInner = document.createElementNS(SVG_NS, 'circle');
    ringInner.setAttribute('cx', '200');
    ringInner.setAttribute('cy', '200');
    ringInner.setAttribute('r', '136');
    ringInner.setAttribute('class', 'hero-orbit-ring hero-orbit-ring--inner');

    const ringCore = document.createElementNS(SVG_NS, 'circle');
    ringCore.setAttribute('cx', '200');
    ringCore.setAttribute('cy', '200');
    ringCore.setAttribute('r', '88');
    ringCore.setAttribute('class', 'hero-orbit-ring hero-orbit-ring--core');

    svg.append(ringOuter, ringInner, ringCore);
    orbit.appendChild(svg);
    mainHero.appendChild(orbit);

    mainHero.addEventListener('mousemove', (e) => {
      if (isReducedMotion() || !hasFinePointer()) return;
      const rect = mainHero.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      mainHero.style.setProperty('--hx', `${(nx * 16).toFixed(1)}px`);
      mainHero.style.setProperty('--hy', `${(ny * 12).toFixed(1)}px`);
    });

    mainHero.addEventListener('mouseleave', () => {
      mainHero.style.setProperty('--hx', '0px');
      mainHero.style.setProperty('--hy', '0px');
    });
  }

  /* 3. لیزر محیطی SVG + تاچ و هاور سه‌بعدی کارت‌ها + قفل اسکرول موبایل */
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const CARD_SELECTOR = '.project-card, .stat-card, .skill-category, .wallet-card, .rial-card';

  const syncTraceBox = (card) => {
    const svg = card.querySelector('.card-trace');
    const rectEl = svg && svg.firstElementChild;
    if (!svg || !rectEl) return;

    const w = Math.max(40, Math.round(card.clientWidth));
    const h = Math.max(40, Math.round(card.clientHeight));
    const radius = card.classList.contains('stat-card') ? 11 : 17;

    svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    rectEl.setAttribute('x', '1');
    rectEl.setAttribute('y', '1');
    rectEl.setAttribute('width', String(Math.max(10, w - 2)));
    rectEl.setAttribute('height', String(Math.max(10, h - 2)));
    rectEl.setAttribute('rx', String(radius));
    rectEl.setAttribute('ry', String(radius));
  };

  const traceObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver((entries) => {
          for (const entry of entries) syncTraceBox(entry.target);
        })
      : null;

  const applyCardTilt = (card, clientX, clientY, maxTilt = 7.5) => {
    const rect = card.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const nx = (x / rect.width) * 2 - 1;
    const ny = (y / rect.height) * 2 - 1;

    card.style.setProperty('--rx', `${(-ny * maxTilt).toFixed(2)}deg`);
    card.style.setProperty('--ry', `${(nx * maxTilt).toFixed(2)}deg`);
    card.style.setProperty('--mx', `${x.toFixed(1)}px`);
    card.style.setProperty('--my', `${y.toFixed(1)}px`);
    card.style.setProperty('--spot-opacity', '1');
  };

  const resetCardTilt = (card) => {
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
    card.style.setProperty('--spot-opacity', '0');
  };

  const enhanceCard = (card) => {
    if (card.dataset.fxBound === '1') return;
    card.dataset.fxBound = '1';

    if (!card.querySelector('.card-spotlight')) {
      const spot = document.createElement('span');
      spot.className = 'card-spotlight';
      spot.setAttribute('aria-hidden', 'true');
      card.prepend(spot);
    }

    if (!card.querySelector('.card-trace')) {
      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('class', 'card-trace');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');

      const rectEl = document.createElementNS(SVG_NS, 'rect');
      rectEl.setAttribute('pathLength', '100');
      svg.appendChild(rectEl);
      card.appendChild(svg);

      syncTraceBox(card);
      if (traceObserver) traceObserver.observe(card);
    }

    /* دسکتاپ: موس */
    card.addEventListener('mousemove', (e) => {
      if (isReducedMotion() || !hasFinePointer()) return;
      applyCardTilt(card, e.clientX, e.clientY, 7.5);
    });
    card.addEventListener('mouseleave', () => resetCardTilt(card));

    /* موبایل: تاچ سه‌بعدی روان بدون اختلال در اسکرول */
    let touchStartY = 0;
    card.addEventListener(
      'touchstart',
      (e) => {
        if (isReducedMotion() || !e.touches[0]) return;
        touchStartY = e.touches[0].clientY;
        applyCardTilt(card, e.touches[0].clientX, e.touches[0].clientY, 6);
      },
      { passive: true }
    );
    card.addEventListener(
      'touchmove',
      (e) => {
        if (isReducedMotion() || !e.touches[0]) return;
        if (Math.abs(e.touches[0].clientY - touchStartY) > 18) {
          resetCardTilt(card);
          return;
        }
        applyCardTilt(card, e.touches[0].clientX, e.touches[0].clientY, 6);
      },
      { passive: true }
    );
    card.addEventListener('touchend', () => resetCardTilt(card), { passive: true });
    card.addEventListener('touchcancel', () => resetCardTilt(card), { passive: true });
  };

  const scanCards = () => {
    document.querySelectorAll(CARD_SELECTOR).forEach(enhanceCard);
  };
  scanCards();

  /* قفل خودکار روی کارتِ مرکزی در حالت موبایل (لیزر محیطی و نور حجمی حین اسکرول) */
  let activeFocusCard = null;
  let focusRaf = null;

  const updateMobileFocalCard = () => {
    focusRaf = null;
    if (isReducedMotion() || hasFinePointer()) {
      if (activeFocusCard) {
        activeFocusCard.classList.remove('fx-active-card');
        activeFocusCard = null;
      }
      return;
    }

    const cards = document.querySelectorAll(CARD_SELECTOR);
    const centerY = window.innerHeight * 0.48;
    let bestCard = null;
    let bestDist = Infinity;

    for (const card of cards) {
      const rect = card.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.bottom < window.innerHeight * 0.14 || rect.top > window.innerHeight * 0.86) continue;
      const dist = Math.abs(rect.top + rect.height / 2 - centerY);
      if (dist < bestDist) {
        bestDist = dist;
        bestCard = card;
      }
    }

    if (activeFocusCard && activeFocusCard !== bestCard) {
      activeFocusCard.classList.remove('fx-active-card');
    }
    if (bestCard) {
      bestCard.classList.add('fx-active-card');
      activeFocusCard = bestCard;
    } else {
      activeFocusCard = null;
    }
  };

  const scheduleFocalUpdate = () => {
    if (focusRaf === null) focusRaf = requestAnimationFrame(updateMobileFocalCard);
  };
  window.addEventListener('scroll', scheduleFocalUpdate, { passive: true });
  window.addEventListener('resize', scheduleFocalUpdate, { passive: true });
  scheduleFocalUpdate();

  ['wallet-container', 'rial-container'].forEach((id) => {
    const container = document.getElementById(id);
    if (!container) return;
    new MutationObserver(() => {
      scanCards();
      scheduleFocalUpdate();
    }).observe(container, { childList: true, subtree: true });
  });

  /* 4. رتیکل هدف‌گیری سایبری HUD (دسکتاپ) */
  const hudCursor = document.createElement('div');
  hudCursor.id = 'fx-cursor';
  hudCursor.setAttribute('aria-hidden', 'true');
  hudCursor.innerHTML = '<span class="fx-cursor-ring"></span><span class="fx-cursor-dot"></span>';
  document.body.appendChild(hudCursor);

  let cursorX = -100;
  let cursorY = -100;
  let hudX = -100;
  let hudY = -100;
  let hudRaf = null;
  let cursorVisible = false;

  const tickCursor = () => {
    if (isReducedMotion() || !hasFinePointer() || !cursorVisible) {
      hudRaf = null;
      return;
    }

    hudX += (cursorX - hudX) * 0.22;
    hudY += (cursorY - hudY) * 0.22;
    hudCursor.style.transform = `translate3d(${hudX.toFixed(1)}px, ${hudY.toFixed(1)}px, 0)`;

    if (Math.abs(cursorX - hudX) > 0.2 || Math.abs(cursorY - hudY) > 0.2) {
      hudRaf = requestAnimationFrame(tickCursor);
    } else {
      hudRaf = null;
    }
  };

  /* 5. دکمه‌های مغناطیسی + موج کلیک + پالس کارت */
  const magnetSelector =
    '.project-link, .social-link, .back-to-top, .nav-back, .copy-btn, .qr-btn, .rial-btn';

  document.addEventListener('mousemove', (e) => {
    if (!isReducedMotion() && hasFinePointer()) {
      cursorX = e.clientX;
      cursorY = e.clientY;
      if (!cursorVisible) {
        hudX = cursorX;
        hudY = cursorY;
        cursorVisible = true;
        hudCursor.classList.add('is-visible');
      }
      if (hudRaf === null) hudRaf = requestAnimationFrame(tickCursor);

      const overAction = e.target.closest('a, button, [role="tab"]');
      const overCard = !overAction && e.target.closest(CARD_SELECTOR);
      hudCursor.classList.toggle('is-active', Boolean(overAction));
      hudCursor.classList.toggle('is-card', Boolean(overCard));
    }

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
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.26;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.26;
    const clamp = (v) => Math.max(-8, Math.min(8, v));

    active.setAttribute('data-fx-mag', '1');
    active.style.setProperty('--mag-x', `${clamp(dx).toFixed(1)}px`);
    active.style.setProperty('--mag-y', `${clamp(dy).toFixed(1)}px`);
  });

  document.addEventListener('mouseleave', () => {
    cursorVisible = false;
    hudCursor.classList.remove('is-visible', 'is-active', 'is-card', 'is-down');
  });

  document.addEventListener('mousedown', () => {
    if (cursorVisible && !isReducedMotion()) hudCursor.classList.add('is-down');
  });
  document.addEventListener('mouseup', () => {
    hudCursor.classList.remove('is-down');
  });

  document.addEventListener('click', (e) => {
    if (isReducedMotion()) return;

    const card = e.target.closest('.project-card, .stat-card, .wallet-card, .rial-card');
    if (card) {
      card.classList.remove('card-pulse');
      void card.offsetWidth;
      card.classList.add('card-pulse');
      card.addEventListener('animationend', () => card.classList.remove('card-pulse'), { once: true });
    }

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

  /* 6. رمزگشایی ترمینال روی هاور دسکتاپ + اسکرول در موبایل */
  const activeScrambles = new WeakMap();

  const runScramble = (el) => {
    if (isReducedMotion()) return;
    if (el.children.length > 0 && !el.classList.contains('nav-logo')) return;

    const targetNode = el.classList.contains('nav-logo') ? el.firstChild : el;
    if (!targetNode || targetNode.nodeType !== Node.TEXT_NODE) return;

    const prev = activeScrambles.get(el);
    if (prev) cancelAnimationFrame(prev.raf);

    const original = targetNode.textContent;
    const len = original.length;
    if (!len) return;

    const rect = el.getBoundingClientRect();
    if (rect.width > 0) el.style.minWidth = `${Math.ceil(rect.width)}px`;

    let frame = 0;
    const totalFrames = Math.min(24, Math.max(12, len + 5));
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
      if (!hasFinePointer()) return;
      const target = e.target.closest('.project-title, .section-title, .nav-logo');
      if (target) runScramble(target);
    },
    true
  );

  if (typeof IntersectionObserver !== 'undefined') {
    const mobileScrambleObserver = new IntersectionObserver(
      (entries) => {
        if (hasFinePointer() || isReducedMotion()) return;
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.dataset.fxScrambled !== '1') {
            entry.target.dataset.fxScrambled = '1';
            setTimeout(() => runScramble(entry.target), 120);
          }
        }
      },
      { threshold: 0.65 }
    );
    document.querySelectorAll('.section-title, .project-title').forEach((el) => {
      mobileScrambleObserver.observe(el);
    });
  }

  /* 7. شبکه عصبی صورت‌فلکی تعاملی + امواج EMP در کلیک و تَپ موبایل */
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
  let pointer = { x: -9999, y: -9999, active: false };
  const nodes = [];
  const sparks = [];
  const rings = [];

  const getPalette = () => {
    const styles = getComputedStyle(document.documentElement);
    return {
      accent: styles.getPropertyValue('--color-accent').trim() || '#c084fc',
      success: styles.getPropertyValue('--color-success').trim() || '#4ade80',
    };
  };

  const initNodes = () => {
    nodes.length = 0;
    const count = width >= 768 ? 30 : 20;
    const palette = getPalette();
    for (let i = 0; i < count; i++) {
      nodes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.45,
        vy: (Math.random() - 0.5) * 0.45,
        r: 1.4 + Math.random() * 1.5,
        color: i % 4 === 0 ? palette.success : palette.accent,
      });
    }
  };

  const resizeCanvas = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    fxCanvas.width = Math.floor(width * dpr);
    fxCanvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    initNodes();
  };
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas, { passive: true });

  const startLoop = () => {
    if (rafId !== null || isReducedMotion() || document.hidden) return;
    rafId = requestAnimationFrame(tickCanvas);
  };

  const emitBurst = (x, y) => {
    if (isReducedMotion()) return;
    const palette = getPalette();
    rings.push(
      { x, y, radius: 4, maxRadius: 74, life: 1, decay: 0.032, lineWidth: 1.8, color: palette.accent },
      { x, y, radius: 2, maxRadius: 46, life: 0.9, decay: 0.042, lineWidth: 1.2, color: palette.success }
    );

    for (let i = 0; i < 12; i++) {
      const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.25;
      const speed = 1.8 + Math.random() * 2.6;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2.3,
        life: 1,
        decay: 0.038,
        color: i % 3 === 0 ? palette.success : palette.accent,
      });
    }
    startLoop();
  };

  const tickCanvas = () => {
    ctx.clearRect(0, 0, width, height);

    if (isReducedMotion() || document.hidden) {
      sparks.length = 0;
      rings.length = 0;
      rafId = null;
      return;
    }

    const palette = getPalette();
    const linkDist = width >= 768 ? 135 : 115;
    const pointerDist = 175;

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      n.x += n.vx;
      n.y += n.vy;

      if (n.x < 0 || n.x > width) n.vx *= -1;
      if (n.y < 0 || n.y > height) n.vy *= -1;

      if (pointer.active) {
        const dx = pointer.x - n.x;
        const dy = pointer.y - n.y;
        const dist = Math.hypot(dx, dy);
        if (dist < pointerDist && dist > 1) {
          const pull = (1 - dist / pointerDist) * 0.018;
          n.x += dx * pull;
          n.y += dy * pull;

          ctx.globalAlpha = (1 - dist / pointerDist) * 0.36;
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.stroke();
        }
      }

      for (let j = i + 1; j < nodes.length; j++) {
        const m = nodes[j];
        const dx = n.x - m.x;
        const dy = n.y - m.y;
        const dist = Math.hypot(dx, dy);
        if (dist < linkDist) {
          ctx.globalAlpha = (1 - dist / linkDist) * (width >= 768 ? 0.18 : 0.26);
          ctx.strokeStyle = palette.accent;
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.moveTo(n.x, n.y);
          ctx.lineTo(m.x, m.y);
          ctx.stroke();
        }
      }

      ctx.globalAlpha = width >= 768 ? 0.44 : 0.56;
      ctx.fillStyle = n.color;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.95;
      p.vy *= 0.95;
      p.life -= p.decay;
      if (p.life <= 0) {
        sparks.splice(i, 1);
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
      r.life -= r.decay;
      if (r.life <= 0) {
        rings.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = r.life * 0.72;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    rafId = requestAnimationFrame(tickCanvas);
  };

  if (!isReducedMotion() && !document.hidden) startLoop();

  let lastSparkTime = 0;
  window.addEventListener(
    'mousemove',
    (e) => {
      if (isReducedMotion() || !hasFinePointer()) return;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;

      const now = performance.now();
      if (now - lastSparkTime < 26) return;
      lastSparkTime = now;

      const palette = getPalette();
      sparks.push({
        x: e.clientX,
        y: e.clientY,
        vx: (Math.random() - 0.5) * 1.4,
        vy: (Math.random() - 0.5) * 1.4 - 0.3,
        size: 1.8 + Math.random() * 1.6,
        life: 1,
        decay: 0.048,
        color: Math.random() > 0.25 ? palette.accent : palette.success,
      });
      if (sparks.length > 55) sparks.shift();
      startLoop();
    },
    { passive: true }
  );

  window.addEventListener('mouseout', (e) => {
    if (!e.relatedTarget) pointer.active = false;
  });

  window.addEventListener(
    'click',
    (e) => emitBurst(e.clientX, e.clientY),
    { passive: true }
  );

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    } else if (!isReducedMotion()) {
      startLoop();
    }
  });

  motionQuery.addEventListener('change', () => {
    if (isReducedMotion()) {
      sparks.length = 0;
      rings.length = 0;
      pointer.active = false;
      ctx.clearRect(0, 0, width, height);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      hudCursor.classList.remove('is-visible', 'is-active', 'is-card', 'is-down');
      document.documentElement.style.setProperty('--scroll-skew', '0deg');
      if (activeFocusCard) {
        activeFocusCard.classList.remove('fx-active-card');
        activeFocusCard = null;
      }
      document.querySelectorAll(CARD_SELECTOR).forEach(resetCardTilt);
    } else {
      startLoop();
      scheduleFocalUpdate();
    }
  });
})();
