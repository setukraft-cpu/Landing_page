/* Setukraft Editorial Architecture, Physical 3D Projects Book & Motion */

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const isFinePointer = () =>
  window.matchMedia('(pointer: fine)').matches;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

/* --------------------------------------------------------------------------
   0. Theme Switcher (Unified Dark Theme <-> Unified Light Theme)
   -------------------------------------------------------------------------- */
function initThemeToggle() {
  const btn = document.getElementById('theme-toggle');
  if (!btn) return;

  const syncUI = () => {
    const isLight = document.documentElement.dataset.theme === 'light';
    btn.setAttribute('aria-label', isLight ? 'Switch to dark theme' : 'Switch to light theme');
    btn.setAttribute('title', isLight ? 'Switch to Dark theme' : 'Switch to Light theme');
    const themeColorMeta = document.getElementById('meta-theme-color');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', isLight ? '#FFFFFF' : '#030A1D');
    }
  };

  syncUI();

  btn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('setukraft-theme', next);
    } catch {}
    syncUI();
    window.dispatchEvent(new Event('setukraft:themechange'));
  });
}

/* --------------------------------------------------------------------------
   1. Hero Fluted-Glass Light Canvas, Pointer Glow & Continuous Symbol Movie
   -------------------------------------------------------------------------- */
function initFlutedBackdrop() {
  const canvas = document.getElementById('fluted-bg-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let rafId = null;
  let time = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const heroRect = canvas.parentElement?.getBoundingClientRect();
    width = heroRect?.width || window.innerWidth;
    height = heroRect?.height || window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const renderFrame = (t) => {
    ctx.clearRect(0, 0, width, height);

    const cols = Math.max(14, Math.floor(width / 56));
    const colW = width / cols;

    for (let i = 0; i < cols; i += 1) {
      const x = i * colW;
      const phase = i * 0.44 + t * 0.52;
      const sweep = 0.5 + 0.5 * Math.sin(phase);
      const beam = 0.5 + 0.5 * Math.cos(i * 0.22 - t * 0.32);

      const grad = ctx.createLinearGradient(x, 0, x + colW, 0);
      grad.addColorStop(0, 'rgba(6, 83, 237, 0)');
      grad.addColorStop(0.3, `rgba(6, 83, 237, ${(0.04 + sweep * 0.08).toFixed(3)})`);
      grad.addColorStop(0.58, `rgba(65, 173, 255, ${(0.025 + beam * 0.085).toFixed(3)})`);
      grad.addColorStop(0.84, `rgba(154, 233, 255, ${(0.01 + sweep * 0.04).toFixed(3)})`);
      grad.addColorStop(1, 'rgba(3, 10, 29, 0)');

      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, colW + 1, height);
    }
  };

  const tick = () => {
    if (!document.hidden && !prefersReducedMotion()) {
      time += 0.011;
      renderFrame(time);
    }
    rafId = window.requestAnimationFrame(tick);
  };

  resize();
  renderFrame(0);

  window.addEventListener('resize', () => {
    resize();
    renderFrame(time);
  });

  if (!prefersReducedMotion()) {
    rafId = window.requestAnimationFrame(tick);
  }

  if (isFinePointer() && !prefersReducedMotion()) {
    window.addEventListener(
      'pointermove',
      (e) => {
        document.documentElement.style.setProperty('--mx', `${e.clientX}px`);
        document.documentElement.style.setProperty('--my', `${e.clientY}px`);
      },
      { passive: true }
    );
  }
}

function initHeroMotionStage() {
  const canvas = document.getElementById('hero-motion-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let size = 480;
  let rafId = null;
  let t = 0;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    size = Math.max(240, Math.min(rect.width || 480, rect.height || 480));
    canvas.width = Math.floor(size * dpr);
    canvas.height = Math.floor(size * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const orbits = [
    { rx: 0.39, ry: 0.16, tilt: -0.45, speed: 0.72, color: '#41ADFF', trailLen: 16 },
    { rx: 0.42, ry: 0.17, tilt: 0.52, speed: -0.58, color: '#0653ED', trailLen: 16 },
    { rx: 0.34, ry: 0.34, tilt: 0.0, speed: 0.35, color: '#9AE9FF', trailLen: 12 }
  ];

  const particles = Array.from({ length: 24 }, (_, i) => ({
    angle: (i / 24) * Math.PI * 2,
    radius: 0.24 + (i % 5) * 0.048,
    speed: (i % 2 === 0 ? 1 : -1) * (0.18 + (i % 4) * 0.06),
    r: 1.4 + (i % 3) * 0.8
  }));

  const drawFrame = (time) => {
    const isLight = document.documentElement.dataset.theme === 'light';
    ctx.clearRect(0, 0, size, size);

    const cx = size * 0.5;
    const cy = size * 0.5;

    // Soft continuous radial breathing halo behind Setukraft S symbol
    const pulse = 0.5 + 0.5 * Math.sin(time * 1.4);
    const halo = ctx.createRadialGradient(cx, cy, size * 0.06, cx, cy, size * (0.38 + pulse * 0.06));
    halo.addColorStop(0, isLight ? 'rgba(6, 83, 237, 0.20)' : 'rgba(65, 173, 255, 0.28)');
    halo.addColorStop(0.55, isLight ? 'rgba(65, 173, 255, 0.09)' : 'rgba(6, 83, 237, 0.14)');
    halo.addColorStop(1, 'rgba(6, 83, 237, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.46, 0, Math.PI * 2);
    ctx.fill();

    // Continuous flowing kinetic wave ribbons behind the symbol
    for (let w = 0; w < 2; w += 1) {
      ctx.beginPath();
      for (let x = 0; x <= size; x += 6) {
        const nx = x / size;
        const env = Math.sin(nx * Math.PI);
        const y =
          cy +
          Math.sin(nx * 6.5 - time * (1.5 + w * 0.4) + w * 1.6) * size * 0.08 * env +
          Math.cos(nx * 3.2 + time * 0.9) * size * 0.03 * env;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle =
        w === 0
          ? isLight
            ? 'rgba(6, 83, 237, 0.24)'
            : 'rgba(65, 173, 255, 0.34)'
          : isLight
            ? 'rgba(65, 173, 255, 0.22)'
            : 'rgba(154, 233, 255, 0.22)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Orbiting 3D rings + racing light comets
    orbits.forEach((orb, idx) => {
      const rx = size * orb.rx;
      const ry = size * orb.ry;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(orb.tilt + Math.sin(time * 0.35 + idx) * 0.06);

      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.strokeStyle = isLight ? 'rgba(6, 83, 237, 0.18)' : 'rgba(154, 233, 255, 0.2)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      // Comet trail + bright orbital satellite node
      const headAngle = time * orb.speed + idx * 2.1;
      for (let k = orb.trailLen; k >= 0; k -= 1) {
        const a = headAngle - k * 0.06 * Math.sign(orb.speed);
        const px = Math.cos(a) * rx;
        const py = Math.sin(a) * ry;
        const alpha = (1 - k / orb.trailLen) * (isLight ? 0.75 : 0.95);
        ctx.beginPath();
        ctx.arc(px, py, k === 0 ? 4.2 : 2.1, 0, Math.PI * 2);
        ctx.fillStyle =
          k === 0
            ? isLight
              ? '#0653ED'
              : '#FFFFFF'
            : idx === 1
              ? `rgba(6, 83, 237, ${alpha.toFixed(2)})`
              : `rgba(65, 173, 255, ${alpha.toFixed(2)})`;
        ctx.fill();
      }

      ctx.restore();
    });

    // Ambient orbiting micro-particles
    particles.forEach((pt, idx) => {
      const a = pt.angle + time * pt.speed;
      const px = cx + Math.cos(a) * size * pt.radius;
      const py = cy + Math.sin(a * 1.1) * size * pt.radius * 0.86;
      ctx.beginPath();
      ctx.arc(px, py, pt.r, 0, Math.PI * 2);
      ctx.fillStyle = isLight
        ? `rgba(6, 83, 237, ${(0.22 + (idx % 3) * 0.12).toFixed(2)})`
        : `rgba(154, 233, 255, ${(0.28 + (idx % 3) * 0.16).toFixed(2)})`;
      ctx.fill();
    });
  };

  const loop = () => {
    if (!document.hidden && !prefersReducedMotion()) {
      t += 0.016;
      drawFrame(t);
    }
    rafId = window.requestAnimationFrame(loop);
  };

  resize();
  drawFrame(0);

  const stageEl = document.getElementById('hero-symbol-stage');
  const emblemTiltEl = document.getElementById('hero-emblem-tilt');
  if (stageEl && emblemTiltEl && isFinePointer() && !prefersReducedMotion()) {
    stageEl.addEventListener('mousemove', (e) => {
      const rect = stageEl.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      emblemTiltEl.style.setProperty('--emblem-ry', `${(nx * 22).toFixed(1)}deg`);
      emblemTiltEl.style.setProperty('--emblem-rx', `${(-ny * 18).toFixed(1)}deg`);
    });
    stageEl.addEventListener('mouseleave', () => {
      emblemTiltEl.style.removeProperty('--emblem-ry');
      emblemTiltEl.style.removeProperty('--emblem-rx');
    });
  }

  window.addEventListener('resize', () => {
    resize();
    drawFrame(t);
  });

  window.addEventListener('setukraft:themechange', () => {
    drawFrame(t);
  });

  if (!prefersReducedMotion()) {
    rafId = window.requestAnimationFrame(loop);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && !rafId && !prefersReducedMotion()) {
      rafId = window.requestAnimationFrame(loop);
    }
  });
}

/* --------------------------------------------------------------------------
   2. Hero Focus-Pull Entrance + Scroll-Direction Auto-Hide Header
   -------------------------------------------------------------------------- */
function initHeroAndNavbar() {
  const hero = document.getElementById('hero-section');
  if (hero) {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        hero.classList.add('is-revealed');
      });
    });
  }

  const attachScrollTypewriter = ({ element, totalLength, renderSlice, stepMs = 20, minFraction = 0.14 }) => {
    if (!element || prefersReducedMotion()) return;
    let typingInterval = null;
    let settleTimeout = null;
    let currentLen = 0;
    let lastBucket = -1;

    const applyLen = (len) => {
      currentLen = clamp(len, 0, totalLength);
      renderSlice(currentLen);
    };

    const runTypeAnimation = (startIndex = 0) => {
      if (typingInterval) window.clearInterval(typingInterval);
      applyLen(startIndex);
      typingInterval = window.setInterval(() => {
        applyLen(currentLen + 1);
        if (currentLen >= totalLength) {
          window.clearInterval(typingInterval);
          typingInterval = null;
        }
      }, stepMs);
    };

    runTypeAnimation(0);

    window.addEventListener(
      'scroll',
      () => {
        const rect = element.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;

        const scrollProgress = clamp(window.scrollY / 220, 0, 1);
        const bucket = Math.floor(scrollProgress * 6);
        if (bucket !== lastBucket) {
          lastBucket = bucket;
          if (typingInterval) {
            window.clearInterval(typingInterval);
            typingInterval = null;
          }
          const targetLen = Math.max(
            Math.ceil(totalLength * minFraction),
            Math.round(clamp(window.scrollY / 180, minFraction, 1) * totalLength)
          );
          applyLen(targetLen);

          if (settleTimeout) window.clearTimeout(settleTimeout);
          settleTimeout = window.setTimeout(() => {
            if (currentLen < totalLength) {
              runTypeAnimation(currentLen);
            }
          }, 220);
        }
      },
      { passive: true }
    );
  };

  const typewriterEl = document.querySelector('[data-scroll-typewriter]');
  if (typewriterEl) {
    const fullText =
      typewriterEl.getAttribute('data-scroll-typewriter') || typewriterEl.textContent.trim();
    attachScrollTypewriter({
      element: typewriterEl,
      totalLength: fullText.length,
      stepMs: 22,
      renderSlice: (len) => {
        typewriterEl.textContent = fullText.slice(0, len);
      }
    });
  }

  const heroHeading = document.getElementById('hero-heading');
  const plainSpan = document.getElementById('hero-run-plain');
  const accentSpan = document.getElementById('hero-run-accent');
  if (heroHeading && plainSpan && accentSpan && !prefersReducedMotion()) {
    let wordIndex = 0;
    const wrapWords = (container) => {
      const words = container.textContent.trim().split(/\s+/);
      container.textContent = '';
      words.forEach((word) => {
        const span = document.createElement('span');
        span.className = 'run-word';
        span.style.setProperty('--wi', String(wordIndex));
        span.textContent = word;
        wordIndex += 1;
        container.appendChild(span);
        container.appendChild(document.createTextNode(' '));
      });
    };

    wrapWords(plainSpan);
    wrapWords(accentSpan);
  }

  const header = document.getElementById('site-header');
  if (!header) return;

  let lastScrollY = window.scrollY;
  window.addEventListener(
    'scroll',
    () => {
      const currentY = window.scrollY;
      if (currentY > 140 && currentY > lastScrollY + 6) {
        header.classList.add('is-hidden');
      } else if (currentY < lastScrollY - 4 || currentY <= 80) {
        header.classList.remove('is-hidden');
      }
      lastScrollY = currentY;
    },
    { passive: true }
  );
}

/* --------------------------------------------------------------------------
   3. Scroll-Driven Closed-Cover-to-Open-Spread 3D Book (#projects)
   -------------------------------------------------------------------------- */
function initProjectsBook() {
  const track = document.getElementById('projects');
  const spread = document.getElementById('book-spread');
  const paperStack = document.getElementById('book-paper-stack');
  const spineShadow = document.getElementById('book-spine-shadow');
  const sheets = Array.from(document.querySelectorAll('.book-sheet'));
  const mobilePeels = Array.from(document.querySelectorAll('[data-mobile-peel]'));
  const statusEl = document.getElementById('book-status');
  const progressBar = document.getElementById('book-progress-bar');

  if (!track || !sheets.length) return;

  const STATUS_LABELS = [
    'Closed Cover — Setukraft Projects & Casebook (Scroll to open)',
    'Chapter 01 — Sahyadri Retreat & Banquets (Hospitality Demo)',
    'Chapter 02 — Utsav Event Concierge (Events Demo)',
    'Chapter 03 — LaunchPad Client & Mobile Portal (Startups Demo)',
    'Chapter 04 — PulseOps Reporting Hub (Analytics Demo)',
    'Closing Chapter — Write the next chapter with Setukraft'
  ];

  const sheetCount = sheets.length; // 5 sheets: Cover (0) + 4 Chapters (1..4)

  const scrubBook = () => {
    if (prefersReducedMotion()) {
      if (statusEl) statusEl.textContent = 'Setukraft Casebook — All Chapters';
      if (progressBar) progressBar.style.setProperty('--book-progress', '1');
      return;
    }

    const rect = track.getBoundingClientRect();
    const scrollable = Math.max(1, track.offsetHeight - window.innerHeight);
    const p = clamp(-rect.top / scrollable, 0, 1);

    if (progressBar) {
      progressBar.style.setProperty('--book-progress', p.toFixed(4));
    }

    // Smoothly shift book from -25% (closed cover centered) -> 0% (open two-page spread)
    const coverProgress = clamp(p / (1 / sheetCount), 0, 1);
    const shiftPct = -25 * (1 - coverProgress);
    const openOpacity = clamp(coverProgress * 2.2, 0, 1);

    if (spread) spread.style.setProperty('--book-shift', `${shiftPct.toFixed(2)}%`);
    if (paperStack) paperStack.style.setProperty('--open-opacity', openOpacity.toFixed(3));
    if (spineShadow) spineShadow.style.setProperty('--open-opacity', openOpacity.toFixed(3));

    // Scrub each desktop 3D sheet sequentially across [0..1]
    const seg = 1 / sheetCount;
    sheets.forEach((sheet, idx) => {
      const start = idx * seg;
      const local = clamp((p - start) / seg, 0, 1);
      // Smooth ease-in-out per page turn
      const eased = local < 0.5
        ? 2 * local * local
        : 1 - Math.pow(-2 * local + 2, 2) / 2;

      const deg = -180 * eased;
      sheet.style.transform = `rotateY(${deg.toFixed(2)}deg)`;

      // Dynamic paper curl shadow peaks mid-turn (-90deg)
      const turnShadow = Math.sin(eased * Math.PI);
      sheet.style.setProperty('--turn-shadow', turnShadow.toFixed(3));

      // Proper 3D stacking order so actively turning sheet always sits on top
      if (local > 0.01 && local < 0.99) {
        sheet.style.zIndex = '220';
      } else if (deg <= -90) {
        sheet.style.zIndex = String(100 + idx);
      } else {
        sheet.style.zIndex = String(100 - idx);
      }
    });

    // Mobile single-page scroll-peel sync
    mobilePeels.forEach((el) => {
      const idx = Number(el.getAttribute('data-mobile-peel'));
      const start = idx * seg;
      const local = clamp((p - start) / seg, 0, 1);
      const deg = -96 * local;
      const op = local > 0.45 ? clamp(1 - (local - 0.45) / 0.35, 0, 1) : 1;
      el.style.transform = `rotateY(${deg.toFixed(1)}deg)`;
      el.style.opacity = op.toFixed(2);
      el.style.visibility = op < 0.02 ? 'hidden' : 'visible';
      el.style.pointerEvents = local < 0.45 ? 'auto' : 'none';
    });

    // Update live chapter status label aligned to -90deg page turn midpoints
    let labelIdx = 0;
    if (p >= 0.1) {
      labelIdx = Math.min(STATUS_LABELS.length - 1, Math.floor((p + 0.1) * sheetCount));
    }
    if (statusEl) statusEl.textContent = STATUS_LABELS[labelIdx];
  };

  scrubBook();
  window.addEventListener('scroll', scrubBook, { passive: true });
  window.addEventListener('resize', scrubBook);
}

/* --------------------------------------------------------------------------
   4. Process Word Illumination + Progress Bar + Reveal Observer
   -------------------------------------------------------------------------- */
function initProcessAndReveals() {
  const headline = document.querySelector('[data-split-words]');
  const wordSpans = [];
  if (headline) {
    const text = headline.textContent.trim();
    headline.textContent = '';
    text.split(/\s+/).forEach((word, idx, arr) => {
      const span = document.createElement('span');
      span.className = 'flow-word';
      if (word.toLowerCase().includes('automate') || word.toLowerCase().includes('growth')) {
        span.classList.add('is-accent');
      }
      span.textContent = word;
      headline.appendChild(span);
      if (idx < arr.length - 1) headline.appendChild(document.createTextNode(' '));
      wordSpans.push(span);
    });
  }

  const trackWrap = document.getElementById('process-track-wrap');
  const progressFill = document.getElementById('process-progress-fill');
  const spineFill = document.getElementById('process-spine-fill');
  const climbLabel = document.getElementById('process-climb-label');
  const steps = Array.from(document.querySelectorAll('[data-process-step]'));

  const updateProcessScroll = () => {
    if (headline && wordSpans.length > 0) {
      if (prefersReducedMotion()) {
        wordSpans.forEach((s) => s.classList.add('is-lit'));
      } else {
        const rect = headline.getBoundingClientRect();
        const vh = window.innerHeight;
        const progress = clamp((vh * 0.85 - rect.top) / (vh * 0.55 + rect.height), 0, 1);
        const litCount = Math.ceil(progress * wordSpans.length);
        wordSpans.forEach((s, i) => s.classList.toggle('is-lit', i < litCount));
      }
    }

    if (trackWrap) {
      const rect = trackWrap.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = prefersReducedMotion()
        ? 1
        : clamp((vh * 0.78 - rect.top) / (rect.height + vh * 0.15), 0.16, 1);
      const val = p.toFixed(3);
      trackWrap.style.setProperty('--proc-progress', val);
      if (progressFill) progressFill.style.setProperty('--proc-progress', val);
      if (spineFill) spineFill.style.setProperty('--proc-progress', val);

      const litSteps = Math.max(1, Math.min(steps.length, Math.round(p * steps.length)));
      steps.forEach((step, idx) => step.classList.toggle('is-active', idx < litSteps));
      if (climbLabel) {
        climbLabel.textContent = `STEP 0${litSteps} / 0${steps.length} ACTIVE`;
      }
    }
  };

  if (isFinePointer() && !prefersReducedMotion()) {
    document.querySelectorAll('[data-tilt-card]').forEach((card) => {
      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        const isLeft = card.closest('.stair-row--left') !== null;
        const baseX = isLeft ? 10 : -10;
        card.style.setProperty('--shift-x', `${(baseX + nx * 16).toFixed(1)}px`);
        card.style.setProperty('--shift-y', `${(-10 + ny * 12).toFixed(1)}px`);
        card.style.setProperty('--rx', `${(-ny * 7).toFixed(2)}deg`);
        card.style.setProperty('--ry', `${(nx * 9).toFixed(2)}deg`);
        card.style.setProperty('--spot-x', `${((nx + 0.5) * 100).toFixed(1)}%`);
        card.style.setProperty('--spot-y', `${((ny + 0.5) * 100).toFixed(1)}%`);
      });

      card.addEventListener('mouseleave', () => {
        card.style.removeProperty('--shift-x');
        card.style.removeProperty('--shift-y');
        card.style.removeProperty('--rx');
        card.style.removeProperty('--ry');
        card.style.removeProperty('--spot-x');
        card.style.removeProperty('--spot-y');
      });
    });
  }

  updateProcessScroll();
  window.addEventListener('scroll', updateProcessScroll, { passive: true });

  const revealItems = document.querySelectorAll('.reveal-item');
  if (revealItems.length > 0 && 'IntersectionObserver' in window && !prefersReducedMotion()) {
    const revObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealItems.forEach((el) => revObserver.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add('is-visible'));
  }
}

/* --------------------------------------------------------------------------
   5. Dialog Fallbacks & Mobile Nav
   -------------------------------------------------------------------------- */
function applyClosedByFallback(dialog) {
  if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const isDialogContent =
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width;
    if (!isDialogContent) dialog.close();
  });
}

function initMobileDrawer() {
  const dialog = document.getElementById('mobile-nav-dialog');
  const openBtn = document.getElementById('mobile-menu-btn');
  if (!dialog || !openBtn) return;

  applyClosedByFallback(dialog);

  if (!('commandForElement' in HTMLButtonElement.prototype)) {
    document.querySelectorAll('[commandfor="mobile-nav-dialog"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cmd = btn.getAttribute('command');
        if (cmd === 'show-modal' && !dialog.open) dialog.showModal();
        if (cmd === 'close' && dialog.open) dialog.close();
      });
    });
  }

  dialog.addEventListener('close', () => {
    openBtn.setAttribute('aria-expanded', 'false');
  });

  openBtn.addEventListener('click', () => {
    openBtn.setAttribute('aria-expanded', 'true');
  });

  dialog.querySelectorAll('[data-close-mobile]').forEach((link) => {
    link.addEventListener('click', () => dialog.close());
  });
}

/* --------------------------------------------------------------------------
   6. Service Scope Modal
   -------------------------------------------------------------------------- */
const SERVICE_SCOPES = {
  web: {
    tag: '01 / Web & software',
    title: 'Web & software',
    summary:
      'We build websites, web applications, mobile-ready client portals, custom software, and third-party integrations tailored to your team’s daily workflow.',
    deliverables: [
      'SEO-friendly websites and custom web applications',
      'Client, guest, and vendor portals accessible on desktop and mobile',
      'Booking, billing, and external API integrations',
      'Clean handoff documentation and maintainable architecture'
    ],
    focus: 'Hospitality portals · Event platforms · Startup web & mobile apps',
    stack: 'Web · Mobile · APIs',
    checkboxValue: 'Web & software'
  },
  automation: {
    tag: '02 / AI & automation',
    title: 'AI & automation',
    summary:
      'We design chatbots, AI-assisted workflows, and business process automation so teams spend less time on repetitive follow-ups and manual data entry.',
    deliverables: [
      'Website and WhatsApp chatbots for inquiry intake and FAQs',
      'Automated lead routing, quote follow-ups, and reminders',
      'AI-assisted categorization and document extraction',
      'Clear escalation paths to human team members'
    ],
    focus: 'Inquiry handling · Scheduling · Operations sync',
    stack: 'Chatbots · Workflows',
    checkboxValue: 'AI & automation'
  },
  data: {
    tag: '03 / Data & analytics',
    title: 'Data & analytics',
    summary:
      'We turn scattered booking logs, spreadsheets, and operational records into clear dashboards, automated reports, and business intelligence.',
    deliverables: [
      'Consolidated executive and operations dashboards',
      'Automated daily, weekly, and monthly reporting',
      'Booking, occupancy, revenue, and pipeline tracking',
      'Role-based views tailored for founders and managers'
    ],
    focus: 'Unified reporting · Decision support · BI',
    stack: 'Dashboards · Reporting',
    checkboxValue: 'Data & analytics'
  }
};

function initBlueprintModal() {
  const dialog = document.getElementById('blueprint-dialog');
  if (!dialog) return;
  applyClosedByFallback(dialog);

  const tagEl = document.getElementById('blueprint-tag');
  const titleEl = document.getElementById('blueprint-title');
  const summaryEl = document.getElementById('blueprint-summary');
  const deliverablesEl = document.getElementById('blueprint-deliverables');
  const focusEl = document.getElementById('blueprint-focus');
  const stackEl = document.getElementById('blueprint-stack');
  const closeBtn = document.getElementById('blueprint-close');
  const cancelBtn = document.getElementById('blueprint-cancel');
  const ctaBtn = document.getElementById('blueprint-cta');

  let activeCheckboxValue = 'Web & software';

  document.querySelectorAll('[data-blueprint]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-blueprint');
      const data = SERVICE_SCOPES[key];
      if (!data) return;
      activeCheckboxValue = data.checkboxValue;

      tagEl.textContent = data.tag;
      titleEl.textContent = data.title;
      summaryEl.textContent = data.summary;
      focusEl.textContent = data.focus;
      stackEl.textContent = data.stack;
      deliverablesEl.innerHTML = '';
      data.deliverables.forEach((item) => {
        const li = document.createElement('li');
        li.textContent = item;
        deliverablesEl.appendChild(li);
      });

      dialog.showModal();
    });
  });

  [closeBtn, cancelBtn].forEach((el) => {
    el?.addEventListener('click', () => dialog.close());
  });

  ctaBtn?.addEventListener('click', () => {
    const checkbox = document.querySelector(
      `#contact-form input[name="services"][value="${activeCheckboxValue}"]`
    );
    if (checkbox) checkbox.checked = true;
    dialog.close();
  });
}

/* --------------------------------------------------------------------------
   7. Floating Bottom-Right Setukraft Robot Assistant (Guided Option Tree)
   -------------------------------------------------------------------------- */
function initFloatingChatbot() {
  const launcher = document.getElementById('chatbot-launcher');
  const panel = document.getElementById('sk-chatbot-panel');
  const closeBtn = document.getElementById('chatbot-close');
  const chatLog = document.getElementById('lab-chat-log');
  const optionsDock = document.getElementById('chatbot-options-dock');
  if (!launcher || !panel || !optionsDock) return;

  const CHATBOT_BRANCHES = {
    root: {
      options: [
        { id: 'services', label: '1. Explore services' },
        { id: 'hospitality', label: '2. Hospitality & events' },
        { id: 'chatbots', label: '3. AI & WhatsApp bots' },
        { id: 'analytics', label: '4. Analytics & BI' },
        { id: 'contact', label: '5. Pricing & email' }
      ]
    },
    services: {
      userPrompt: 'What services does Setukraft build?',
      title: 'Three Connected Service Pillars',
      body: 'Setukraft engineers end-to-end systems tailored to how your team works rather than stitching isolated tools.',
      bullets: [
        'Web & software: SEO sites, web apps, mobile portals & APIs',
        'AI & automation: Web & WhatsApp bots, routing & invoicing',
        'Data & analytics: Live BI dashboards & daily KPI digests'
      ],
      options: [
        { id: 'web', label: 'Web & Mobile details' },
        { id: 'chatbots', label: 'AI & Automation details' },
        { id: 'analytics', label: 'Data & BI details' },
        { id: 'root', label: '← Main menu', secondary: true }
      ]
    },
    web: {
      userPrompt: 'Tell me about Web & Mobile software builds.',
      title: 'Selected Answer · Web & Mobile Portals',
      body: 'Custom applications built for fast load speed, mobile staff workflows, and technical SEO.',
      bullets: [
        'Custom React/modern web apps & multi-tenant client portals',
        'Mobile event/venue check-in companions & status feeds',
        'Razorpay/Stripe, calendar & CRM integrations'
      ],
      action: { label: 'Browse Projects Book ↑', href: '#projects' },
      options: [
        { id: 'startup_portal', label: 'Startup portal scope' },
        { id: 'hospitality', label: 'Hospitality portal scope' },
        { id: 'contact', label: 'Start a web build →' },
        { id: 'root', label: '← Main menu', secondary: true }
      ]
    },
    startup_portal: {
      userPrompt: 'Show a Startup & SaaS portal build scope.',
      title: 'Selected Answer · Client & Mobile Portal',
      body: 'Ideal for SaaS and service companies replacing spreadsheet onboarding with structured client portals.',
      bullets: [
        'Milestone tracker, deliverables sign-off & shared files',
        'Automated status reminders via email & WhatsApp',
        'Typical first milestone launch: 3 to 5 weeks'
      ],
      action: { label: 'Discuss this build →', href: '#contact', serviceValue: 'Web & software' },
      options: [
        { id: 'contact', label: 'Contact & timeline' },
        { id: 'services', label: '← All services', secondary: true },
        { id: 'root', label: '← Main menu', secondary: true }
      ]
    },
    hospitality: {
      userPrompt: 'Show hospitality & event automation solutions.',
      title: 'Selected Answer · Hospitality & Events',
      body: 'Purpose-built portals, QR pass engines, and instant WhatsApp quote assistants for venues & organizers.',
      bullets: [
        'Real-time banquet/hall availability & package quotes',
        'QR check-in mobile badges & coordinator dispatch',
        'Automated guest reminders & occupancy tracking'
      ],
      action: { label: 'See Hospitality Demo in Book ↑', href: '#projects' },
      options: [
        { id: 'wa_flow', label: 'See WhatsApp bot flow' },
        { id: 'contact', label: 'Discuss venue system →' },
        { id: 'root', label: '← Main menu', secondary: true }
      ]
    },
    chatbots: {
      userPrompt: 'How do Setukraft AI chatbots & automations work?',
      title: 'Selected Answer · AI & Workflow Automation',
      body: 'Conversational AI wired directly into your booking calendar, CRM, and spreadsheets with safe human handoff.',
      bullets: [
        'Website & WhatsApp Cloud API inquiry capture 24/7',
        'Structured quote preparation & lead qualification',
        'One-click escalation directly to your coordinators'
      ],
      action: { label: 'Scope AI Automation ↓', href: '#contact', serviceValue: 'AI & automation' },
      options: [
        { id: 'wa_flow', label: 'WhatsApp inquiry workflow' },
        { id: 'invoice_auto', label: 'CRM & invoice automation' },
        { id: 'contact', label: 'Email setukraft@gmail.com' },
        { id: 'root', label: '← Main menu', secondary: true }
      ]
    },
    wa_flow: {
      userPrompt: 'Show how the WhatsApp inquiry workflow runs.',
      title: 'Selected Answer · Automated WhatsApp Flow',
      body: 'Turns late-night or high-volume WhatsApp messages into qualified portal entries in seconds.',
      bullets: [
        '1. Guest sends date, headcount, or service inquiry',
        '2. Bot checks calendar slots & replies with curated options',
        '3. Coordinator receives clean brief + notification alert'
      ],
      action: { label: 'Request WhatsApp Bot Demo ↓', href: '#contact', serviceValue: 'AI & automation' },
      options: [
        { id: 'invoice_auto', label: 'See invoice automation' },
        { id: 'contact', label: 'Get quote & timeline' },
        { id: 'root', label: '← Main menu', secondary: true }
      ]
    },
    invoice_auto: {
      userPrompt: 'What does CRM & invoice automation cover?',
      title: 'Selected Answer · Operations & Billing Sync',
      body: 'Eliminate copy-pasting between chat inquiries, GST/invoice PDFs, and weekly team sheets.',
      bullets: [
        'Auto-sync leads into HubSpot, Notion, or Google Sheets',
        'Triggered payment reminders & invoice generation',
        'Clean audit trail with zero manual CSV exports'
      ],
      action: { label: 'Automate this workflow ↓', href: '#contact', serviceValue: 'AI & automation' },
      options: [
        { id: 'analytics', label: 'Explore BI Dashboards' },
        { id: 'root', label: '← Main menu', secondary: true }
      ]
    },
    analytics: {
      userPrompt: 'Tell me about Data & BI Dashboards.',
      title: 'Selected Answer · Reporting & Analytics',
      body: 'Consolidate scattered POS logs, booking calendars, and spreadsheets into one reliable KPI hub.',
      bullets: [
        'Daily margin, occupancy, and pipeline dashboards',
        'Scheduled morning email / WhatsApp executive digests',
        'Role-based views tailored for operators and founders'
      ],
      action: { label: 'Scope a BI Dashboard ↓', href: '#contact', serviceValue: 'Data & analytics' },
      options: [
        { id: 'contact', label: 'Start dashboard project →' },
        { id: 'services', label: '← All services', secondary: true },
        { id: 'root', label: '← Main menu', secondary: true }
      ]
    },
    contact: {
      userPrompt: 'How do pricing, timelines, and contact work?',
      title: 'Selected Answer · Scope & Direct Contact',
      body: 'Projects are scoped after a workflow review—delivered in clear milestones with Pune, India & global support.',
      bullets: [
        'Direct email: setukraft@gmail.com',
        'Location: Pune, Maharashtra, India (India & Worldwide)',
        'Fastest start: submit the 1-minute inquiry form below'
      ],
      action: { label: 'Open Project Inquiry Form ↓', href: '#contact' },
      options: [
        { id: 'services', label: 'Review 3 service pillars' },
        { id: 'root', label: '← Back to main menu', secondary: true }
      ]
    }
  };

  const renderOptions = (branchKey) => {
    const branch = CHATBOT_BRANCHES[branchKey] || CHATBOT_BRANCHES.root;
    optionsDock.innerHTML = '';
    branch.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = opt.secondary ? 'bot-option-btn is-secondary' : 'bot-option-btn';
      btn.textContent = opt.label;
      btn.addEventListener('click', () => handleSelect(opt.id));
      optionsDock.appendChild(btn);
    });
  };

  const setOpen = (isOpen) => {
    panel.hidden = !isOpen;
    launcher.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) {
      window.requestAnimationFrame(() => optionsDock.querySelector('button')?.focus());
    }
  };

  const appendUserSelection = (text) => {
    if (!chatLog) return;
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble user';
    bubble.textContent = text;
    chatLog.appendChild(bubble);
    chatLog.scrollTop = chatLog.scrollHeight;
  };

  const appendBotAnswer = (branch) => {
    if (!chatLog) return;
    const bubble = document.createElement('div');
    bubble.className = 'chat-bubble bot';

    const titleEl = document.createElement('strong');
    titleEl.className = 'chat-answer-title';
    titleEl.textContent = branch.title;
    bubble.appendChild(titleEl);

    const bodyEl = document.createElement('p');
    bodyEl.textContent = branch.body;
    bubble.appendChild(bodyEl);

    if (branch.bullets?.length) {
      const ul = document.createElement('ul');
      ul.className = 'chat-answer-list';
      branch.bullets.forEach((item) => {
        const li = document.createElement('li');
        li.textContent = item;
        ul.appendChild(li);
      });
      bubble.appendChild(ul);
    }

    if (branch.action) {
      const link = document.createElement('a');
      link.className = 'chat-answer-link';
      link.href = branch.action.href;
      link.textContent = branch.action.label;
      link.addEventListener('click', () => {
        if (branch.action.serviceValue) {
          const checkbox = document.querySelector(
            `#contact-form input[name="services"][value="${branch.action.serviceValue}"]`
          );
          if (checkbox) checkbox.checked = true;
        }
        setOpen(false);
      });
      bubble.appendChild(link);
    }

    chatLog.appendChild(bubble);
    chatLog.scrollTop = chatLog.scrollHeight;
  };

  const handleSelect = (branchKey) => {
    if (branchKey === 'root') {
      renderOptions('root');
      return;
    }
    const branch = CHATBOT_BRANCHES[branchKey];
    if (!branch) return;

    appendUserSelection(branch.userPrompt);
    renderOptions(branchKey);

    const delay = prefersReducedMotion() ? 20 : 180;
    window.setTimeout(() => appendBotAnswer(branch), delay);
  };

  renderOptions('root');

  launcher.addEventListener('click', () => {
    setOpen(panel.hidden);
  });

  closeBtn?.addEventListener('click', () => {
    setOpen(false);
    launcher.focus();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) {
      setOpen(false);
      launcher.focus();
    }
  });
}

/* --------------------------------------------------------------------------
   8. Accessible Form Validation
   -------------------------------------------------------------------------- */
function initContactForm() {
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('contact-status');
  const submitBtn = document.getElementById('contact-submit');
  if (!form || !statusEl || !submitBtn) return;

  const controls = Array.from(form.querySelectorAll('.control'));

  const syncAria = (el) => {
    if (!el.matches?.('.control')) return;
    if (CSS.supports('selector(:user-invalid)')) {
      el.setAttribute('aria-invalid', el.matches(':user-invalid') ? 'true' : 'false');
    } else {
      const valid = el.checkValidity();
      el.classList.toggle('user-invalid-fallback', !valid);
      el.classList.toggle('user-valid-fallback', valid);
      el.setAttribute('aria-invalid', valid ? 'false' : 'true');
    }
  };

  form.addEventListener('blur', (e) => syncAria(e.target), true);
  form.addEventListener('input', (e) => {
    if (e.target.hasAttribute?.('aria-invalid')) syncAria(e.target);
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const honeypot = form.querySelector('#company-website');
    if (honeypot && honeypot.value.trim() !== '') {
      return;
    }

    let firstInvalid = null;
    controls.forEach((ctrl) => {
      if (!ctrl.checkValidity()) {
        if (!firstInvalid) firstInvalid = ctrl;
        ctrl.classList.add('user-invalid-fallback');
        ctrl.setAttribute('aria-invalid', 'true');
      } else {
        ctrl.classList.remove('user-invalid-fallback');
        ctrl.setAttribute('aria-invalid', 'false');
      }
    });

    if (firstInvalid) {
      firstInvalid.focus();
      statusEl.hidden = true;
      return;
    }

    const data = new FormData(form);
    const name = String(data.get('full_name') || 'there').trim();
    const services = data.getAll('services');
    const serviceSummary = services.length > 0 ? services.join(', ') : 'digital solutions';

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending inquiry...';

    window.setTimeout(() => {
      statusEl.hidden = false;
      statusEl.textContent = `Thank you, ${name}. Your inquiry for ${serviceSummary} has been recorded. You can also write directly to setukraft@gmail.com.`;
      form.reset();
      controls.forEach((ctrl) => {
        ctrl.removeAttribute('aria-invalid');
        ctrl.classList.remove('user-invalid-fallback', 'user-valid-fallback');
      });
      submitBtn.disabled = false;
      submitBtn.textContent = 'Send project inquiry';
    }, 300);
  });
}

/* --------------------------------------------------------------------------
   9. Client-Side Dynamic SEO Metadata, Route Focus & Scroll Section Sync
   -------------------------------------------------------------------------- */
function initDynamicSeo() {
  const BASE_TITLE = 'Setukraft — Build. Automate. Grow. | Web Apps, Mobile Portals, AI Chatbots & Automation';
  const BASE_DESC =
    'Setukraft is a software, AI chatbot, and automation agency based in Pune, India. We engineer custom web applications, mobile client portals, AI workflows, and analytics dashboards. Contact setukraft@gmail.com.';

  const SECTION_SEO = {
    'hero-section': {
      title: BASE_TITLE,
      description: BASE_DESC
    },
    services: {
      title: 'Web, Mobile, AI Automation & Analytics Services | Setukraft',
      description:
        'Three connected engineering pillars: custom web & mobile client portals, WhatsApp & web AI chatbots, and automated BI analytics dashboards.',
      serviceValue: 'Web & software'
    },
    projects: {
      title: 'Projects Casebook — Hospitality, Events, Startups & BI | Setukraft',
      description:
        'Explore Setukraft project blueprints: Sahyadri Retreat & Banquets, Utsav Event Concierge, LaunchPad Client Portal, and PulseOps Reporting Hub.'
    },
    process: {
      title: '4-Step Engineering & Automation Process | Setukraft',
      description:
        'How Setukraft ships software: Map workflows first, build clean web & mobile portals, automate recurring tasks, and track clear KPI metrics.'
    },
    about: {
      title: 'About Setukraft & Frequently Asked Questions | Pune, India',
      description:
        'Engineered in Pune, India for global hospitality, event, and startup teams. Learn how Setukraft builds portals, WhatsApp bots, and dashboards.'
    },
    contact: {
      title: 'Start a Software or AI Automation Project | Contact Setukraft',
      description:
        'Share your workflow challenge via the Setukraft inquiry form or write directly to setukraft@gmail.com.'
    }
  };

  const ROUTE_AND_QUERY_SEO = {
    '/services/web-applications': {
      title: 'Web Applications & Mobile Client Portals | Setukraft — Pune, India',
      description:
        'Custom websites, React web apps, multi-tenant client portals, and mobile staff apps engineered by Setukraft. Contact setukraft@gmail.com.',
      sectionId: 'services',
      serviceValue: 'Web & software'
    },
    '/services/ai-chatbots': {
      title: 'AI Chatbots & WhatsApp Workflow Automation | Setukraft',
      description:
        '24/7 website & WhatsApp AI chatbots, lead triage, booking calendar sync, and invoice automation with human handoff. Write to setukraft@gmail.com.',
      sectionId: 'services',
      serviceValue: 'AI & automation'
    },
    '/services/data-analytics': {
      title: 'Data Analytics & Executive BI Dashboards | Setukraft',
      description:
        'Consolidate bookings, POS logs, and spreadsheets into automated daily digests and live executive KPI dashboards with Setukraft.',
      sectionId: 'services',
      serviceValue: 'Data & analytics'
    },
    '/solutions/hospitality': {
      title: 'Hospitality Booking Portals & Banquet Quote Automation | Setukraft',
      description:
        'Mobile-ready hall availability portals, automated banquet package quotes, and WhatsApp concierge workflows for hotels and venues.',
      sectionId: 'projects',
      serviceValue: 'Web & software'
    },
    '/solutions/events': {
      title: 'Event Concierge Bots & QR Check-In Systems | Setukraft',
      description:
        'Automated event attendee QR passes, schedule reminders, and live organizer attendance dashboards built by Setukraft.',
      sectionId: 'projects',
      serviceValue: 'AI & automation'
    },
    '/solutions/startups': {
      title: 'Startup SaaS Portals & Automated Operations | Setukraft',
      description:
        'Client milestone portals, mobile companions, billing sync, and automated pipeline dashboards engineered for growing startups.',
      sectionId: 'projects',
      serviceValue: 'Web & software'
    }
  };

  const FOCUS_ALIASES = {
    web: '/services/web-applications',
    'web-applications': '/services/web-applications',
    chatbots: '/services/ai-chatbots',
    'ai-chatbots': '/services/ai-chatbots',
    automation: '/services/ai-chatbots',
    analytics: '/services/data-analytics',
    'data-analytics': '/services/data-analytics',
    data: '/services/data-analytics',
    hospitality: '/solutions/hospitality',
    events: '/solutions/events',
    startups: '/solutions/startups'
  };

  const descEl = document.getElementById('meta-description');
  const ogTitleEl = document.getElementById('og-title');
  const ogDescEl = document.getElementById('og-description');
  const twTitleEl = document.getElementById('twitter-title');
  const twDescEl = document.getElementById('twitter-description');

  const applyMeta = (meta) => {
    if (!meta) return;
    if (meta.title && document.title !== meta.title) document.title = meta.title;
    if (meta.description) {
      descEl?.setAttribute('content', meta.description);
      ogDescEl?.setAttribute('content', meta.description);
      twDescEl?.setAttribute('content', meta.description);
    }
    if (meta.title) {
      ogTitleEl?.setAttribute('content', meta.title);
      twTitleEl?.setAttribute('content', meta.title);
    }
  };

  const cleanPath =
    window.location.pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/';
  const params = new URLSearchParams(window.location.search);
  const focusKey = (params.get('focus') || params.get('service') || '').toLowerCase();
  const matchedProfile =
    ROUTE_AND_QUERY_SEO[cleanPath] ||
    (FOCUS_ALIASES[focusKey] ? ROUTE_AND_QUERY_SEO[FOCUS_ALIASES[focusKey]] : null);

  if (matchedProfile) {
    applyMeta(matchedProfile);
    if (matchedProfile.serviceValue) {
      const cb = document.querySelector(
        `#contact-form input[name="services"][value="${matchedProfile.serviceValue}"]`
      );
      if (cb) cb.checked = true;
    }
    if (matchedProfile.sectionId && !window.location.hash) {
      const target = document.getElementById(matchedProfile.sectionId);
      window.setTimeout(() => {
        target?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
      }, 120);
    }
    return;
  }

  // Dynamic section-aware metadata updates as visitors navigate a clean single-page URL
  const sectionIds = Object.keys(SECTION_SEO);
  const observedSections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
  if (observedSections.length > 0 && 'IntersectionObserver' in window) {
    const seoObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible?.target?.id && SECTION_SEO[visible.target.id]) {
          applyMeta(SECTION_SEO[visible.target.id]);
        }
      },
      { threshold: [0.32, 0.6] }
    );
    observedSections.forEach((sec) => seoObserver.observe(sec));
  }
}

/* --------------------------------------------------------------------------
   Initialize
   -------------------------------------------------------------------------- */
document.addEventListener('DOMContentLoaded', () => {
  const yearEl = document.getElementById('current-year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  initThemeToggle();
  initFlutedBackdrop();
  initHeroMotionStage();
  initHeroAndNavbar();
  initProjectsBook();
  initProcessAndReveals();
  initMobileDrawer();
  initBlueprintModal();
  initFloatingChatbot();
  initContactForm();
  initDynamicSeo();
});
