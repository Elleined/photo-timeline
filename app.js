(() => {
  'use strict';

  let events = Array.isArray(window.TIMELINE_EVENTS) ? window.TIMELINE_EVENTS : [];
  const viewport = document.getElementById('timeline-viewport');
  const eventsContainer = document.getElementById('timeline-events');
  const progressBar = document.getElementById('scroll-progress-bar');

  const overlay = document.getElementById('scatter-overlay');
  const stage = document.getElementById('scatter-stage');
  const scatterHeader = document.getElementById('scatter-header');
  const scatterDate = document.getElementById('scatter-date');
  const scatterTitle = document.getElementById('scatter-title');
  const scatterDescription = document.getElementById('scatter-description');
  const closeBtn = document.getElementById('scatter-close');
  const backdrop = overlay.querySelector('[data-close-scatter]');

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  let activeEvent = null;
  let activeTriggerBtn = null;
  let originRects = [];
  let scatterItems = [];
  let isAnimatingClose = false;
  let hoveredPhotoId = null;
  let pinnedPhotoId = null;

  /**
   * Formats YYYY-MM-DD as "December 11, 2026 Friday" without UTC drift.
   */
  function formatTimelineDate(isoDate) {
    const [year, month, day] = isoDate.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    const monthDayYear = new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
    const weekday = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
    }).format(date);
    return `${monthDayYear} ${weekday}`;
  }

  /**
   * Simple deterministic hash for stable resting stack angles.
   */
  function seededValue(str, salt = 0) {
    let h = 2166136261 ^ salt;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ((h >>> 0) % 1000) / 1000;
  }

  /* ===========================
     Render Timeline Events
     =========================== */
  function renderTimeline() {
    eventsContainer.innerHTML = '';

    if (events.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'timeline-empty';
      empty.textContent = 'No moments on this timeline yet.';
      eventsContainer.appendChild(empty);
      return;
    }

    const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));

    sorted.forEach((event, index) => {
      const isUp = index % 2 === 0;
      const node = document.createElement('div');
      node.className = `timeline-node ${isUp ? 'timeline-node--up' : 'timeline-node--down'}`;

      const dot = document.createElement('span');
      dot.className = 'timeline-dot';
      dot.setAttribute('aria-hidden', 'true');

      const stem = document.createElement('span');
      stem.className = 'timeline-stem';
      stem.setAttribute('aria-hidden', 'true');

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'event-tile';
      tile.dataset.eventId = event.id;
      const formattedDate = formatTimelineDate(event.date);
      tile.setAttribute(
        'aria-label',
        `Open ${formattedDate} — ${event.title}, ${event.photos.length} photos`
      );

      // Text block (strict order: Date -> Title -> Brief Description)
      const copy = document.createElement('div');
      copy.className = 'event-copy';

      const dateEl = document.createElement('p');
      dateEl.className = 'event-date';
      dateEl.textContent = formattedDate;

      const titleEl = document.createElement('h3');
      titleEl.className = 'event-title';
      titleEl.textContent = event.title;

      const descEl = document.createElement('p');
      descEl.className = 'event-description';
      descEl.textContent = event.description;

      copy.append(dateEl, titleEl, descEl);

      // Photo stack preview (cap at 4 visible prints in resting deck)
      const stack = document.createElement('div');
      stack.className = 'photo-stack';
      const visiblePhotos = event.photos.slice(0, 4);
      // Reverse so index 0 sits on top visually
      const renderOrder = [...visiblePhotos].reverse();

      renderOrder.forEach((photo, layerIdx) => {
        const card = document.createElement('div');
        card.className = 'photo-stack-card';
        const depth = renderOrder.length - 1 - layerIdx; // 0 = front card
        const seed = seededValue(photo.id, depth + 1);
        const sign = depth % 2 === 0 ? 1 : -1;

        const restRot = depth === 0 ? (seed - 0.5) * 4 : sign * (2.8 + seed * 5.5 + depth * 1.4);
        const restX = depth === 0 ? 0 : sign * (depth * 4.5 + (seed - 0.5) * 6);
        const restY = depth * 3.5;

        const fanRot = depth === 0 ? 0 : sign * (8 + seed * 6 + depth * 2.5);
        const fanX = depth === 0 ? 0 : sign * (18 + depth * 16);
        const fanY = depth === 0 ? -10 : -4 + depth * 6;
        const fanScale = depth === 0 ? 1.04 : 0.99;

        card.style.setProperty('--rest-x', `${restX.toFixed(1)}px`);
        card.style.setProperty('--rest-y', `${restY.toFixed(1)}px`);
        card.style.setProperty('--rest-rot', `${restRot.toFixed(1)}deg`);
        card.style.setProperty('--fan-x', `${fanX.toFixed(1)}px`);
        card.style.setProperty('--fan-y', `${fanY.toFixed(1)}px`);
        card.style.setProperty('--fan-rot', `${fanRot.toFixed(1)}deg`);
        card.style.setProperty('--fan-scale', fanScale.toFixed(2));
        card.style.zIndex = String(layerIdx + 1);

        const img = document.createElement('img');
        img.src = photo.src;
        img.alt = photo.alt;
        img.loading = 'lazy';
        img.decoding = 'async';

        card.appendChild(img);
        stack.appendChild(card);
      });

      tile.append(copy, stack);
      tile.addEventListener('click', (e) => {
        if (didDrag) {
          e.preventDefault();
          return;
        }
        openScatterView(event, tile);
      });

      node.append(dot, stem, tile);
      eventsContainer.appendChild(node);
    });

    updateProgressBar();
  }

  /* ===========================
     Horizontal Scroll Controls
     =========================== */
  function updateProgressBar() {
    const maxScroll = viewport.scrollWidth - viewport.clientWidth;
    if (maxScroll <= 0) {
      progressBar.style.transform = 'scaleX(1)';
      return;
    }
    const ratio = Math.max(0, Math.min(1, viewport.scrollLeft / maxScroll));
    progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }

  viewport.addEventListener('scroll', updateProgressBar, { passive: true });
  window.addEventListener('resize', updateProgressBar);

  // Translate vertical wheel delta to smooth horizontal scrolling
  viewport.addEventListener(
    'wheel',
    (e) => {
      if (activeEvent) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        viewport.scrollLeft += e.deltaY * 1.1;
      }
    },
    { passive: false }
  );

  // Pointer drag panning on empty canvas
  let isPointerDown = false;
  let dragStartX = 0;
  let scrollStartLeft = 0;
  let didDrag = false;

  viewport.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || activeEvent) return;
    isPointerDown = true;
    didDrag = false;
    dragStartX = e.clientX;
    scrollStartLeft = viewport.scrollLeft;
    viewport.classList.add('is-dragging');
  });

  window.addEventListener('pointermove', (e) => {
    if (!isPointerDown) return;
    const dx = e.clientX - dragStartX;
    if (Math.abs(dx) > 6) {
      didDrag = true;
    }
    viewport.scrollLeft = scrollStartLeft - dx;
  });

  window.addEventListener('pointerup', () => {
    if (!isPointerDown) return;
    isPointerDown = false;
    viewport.classList.remove('is-dragging');
    // Reset didDrag after click event phase completes
    window.setTimeout(() => {
      didDrag = false;
    }, 0);
  });

  // Keyboard arrow navigation when timeline is active
  viewport.addEventListener('keydown', (e) => {
    if (activeEvent) return;
    const behavior = prefersReducedMotion.matches ? 'auto' : 'smooth';
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      viewport.scrollBy({ left: 320, behavior });
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      viewport.scrollBy({ left: -320, behavior });
    } else if (e.key === 'Home') {
      e.preventDefault();
      viewport.scrollTo({ left: 0, behavior });
    } else if (e.key === 'End') {
      e.preventDefault();
      viewport.scrollTo({ left: viewport.scrollWidth, behavior });
    }
  });

  /* ===========================
     Feature 03: Scatter Engine
     =========================== */
  function computePhotoDimensions(photo, count) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const areaFactor = Math.min(vw, 1440) / 1440;
    const densityScale = count >= 6 ? 0.78 : count >= 5 ? 0.88 : 1;
    const baseMax = vw < 640 ? Math.min(vw * 0.44, 185) : Math.min(285, Math.max(190, 265 * areaFactor * densityScale));
    const ratio = photo.aspectRatio || 4 / 3;

    let width = baseMax;
    let height = width / ratio;
    const maxH = vw < 640 ? vh * 0.28 : vh * 0.36;
    if (height > maxH) {
      height = maxH;
      width = height * ratio;
    }
    return {
      width: Math.round(width),
      height: Math.round(height),
    };
  }

  function computeScatterLayout(photos) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const margin = vw < 640 ? 18 : 34;

    // Reserved top-right exclusion box around header
    const headerRect = scatterHeader.getBoundingClientRect();
    const exclude = {
      left: headerRect.left - 24,
      top: 0,
      right: vw,
      bottom: headerRect.bottom + 24,
    };

    const maxRot = vw < 640 ? 8 : 13.5;

    const placed = photos.map((photo, i) => {
      const dims = computePhotoDimensions(photo, photos.length);
      const totalW = dims.width + 14;
      const totalH = dims.height + 17;

      const minX = margin;
      const maxX = Math.max(margin, vw - totalW - margin);
      const minY = vw < 640 ? exclude.bottom + 12 : margin + 8;
      const maxY = Math.max(minY, vh - totalH - margin);

      // Stratified angle/cell starting guess to spread prints organically
      const cols = Math.ceil(Math.sqrt(photos.length * (vw / Math.max(vh, 1))));
      const rows = Math.ceil(photos.length / Math.max(1, cols));
      const cellW = (maxX - minX) / Math.max(1, cols);
      const cellH = (maxY - minY) / Math.max(1, rows);

      // Pick a random position that avoids the top-right header box
      let bestX = minX;
      let bestY = minY;
      let found = false;

      for (let attempt = 0; attempt < 90; attempt++) {
        let cx, cy;
        if (attempt < 24) {
          const col = (i + attempt) % cols;
          const row = Math.floor(((i + attempt) % (cols * rows)) / cols) % rows;
          cx = minX + col * cellW + Math.random() * Math.max(10, cellW * 0.85);
          cy = minY + row * cellH + Math.random() * Math.max(10, cellH * 0.85);
        } else {
          cx = minX + Math.random() * (maxX - minX);
          cy = minY + Math.random() * (maxY - minY);
        }

        cx = Math.max(minX, Math.min(maxX, cx));
        cy = Math.max(minY, Math.min(maxY, cy));

        const hitsHeader =
          cx + totalW > exclude.left &&
          cx < exclude.right &&
          cy + totalH > exclude.top &&
          cy < exclude.bottom;

        if (!hitsHeader) {
          bestX = cx;
          bestY = cy;
          found = true;
          break;
        }
      }

      if (!found) {
        bestX = Math.max(minX, Math.min(maxX, exclude.left - totalW - 12));
        bestY = Math.max(minY, Math.min(maxY, minY + i * 28));
      }

      const rot = (Math.random() * 2 - 1) * maxRot;
      return {
        photo,
        x: bestX,
        y: bestY,
        w: totalW,
        h: totalH,
        frameW: dims.width,
        frameH: dims.height,
        rot,
      };
    });

    // Soft repulsion passes so prints feel spread naturally, not piled in a heap
    for (let pass = 0; pass < 18; pass++) {
      for (let i = 0; i < placed.length; i++) {
        for (let j = i + 1; j < placed.length; j++) {
          const a = placed[i];
          const b = placed[j];
          const ax = a.x + a.w / 2;
          const ay = a.y + a.h / 2;
          const bx = b.x + b.w / 2;
          const by = b.y + b.h / 2;

          let dx = bx - ax;
          let dy = by - ay;
          const dist = Math.hypot(dx, dy) || 0.01;
          const minDist = (Math.min(a.w, a.h) + Math.min(b.w, b.h)) * 0.62;

          if (dist < minDist) {
            const push = (minDist - dist) * 0.28;
            dx /= dist;
            dy /= dist;
            a.x -= dx * push;
            a.y -= dy * push;
            b.x += dx * push;
            b.y += dy * push;
          }
        }
      }

      // Clamp back into safe bounds & away from header
      placed.forEach((p) => {
        const minX = margin;
        const maxX = Math.max(margin, vw - p.w - margin);
        const minY = vw < 640 ? exclude.bottom + 12 : margin + 8;
        const maxY = Math.max(minY, vh - p.h - margin);
        p.x = Math.max(minX, Math.min(maxX, p.x));
        p.y = Math.max(minY, Math.min(maxY, p.y));

        if (p.x + p.w > exclude.left && p.y < exclude.bottom) {
          if (exclude.left - p.w - 16 >= minX && p.y < exclude.bottom * 0.65) {
            p.x = exclude.left - p.w - 16;
          } else {
            p.y = Math.min(maxY, exclude.bottom + 14);
          }
        }
      });
    }

    return placed;
  }

  function setPhotoTransform(el, x, y, rot, scale = 1) {
    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
  }

  function syncActivePhoto() {
    const activeId = hoveredPhotoId || pinnedPhotoId;
    if (activeId) {
      stage.classList.add('has-active');
    } else {
      stage.classList.remove('has-active');
    }

    scatterItems.forEach((item) => {
      const isActive = item.layout.photo.id === activeId;
      item.el.classList.toggle('is-active', isActive);
      if (isActive) {
        // Straighten & gently lift active photo
        setPhotoTransform(item.el, item.layout.x, item.layout.y - 6, 0, 1.07);
      } else {
        setPhotoTransform(item.el, item.layout.x, item.layout.y, item.layout.rot, 1);
      }
    });
  }

  function buildScatterCards(event, fromOrigin) {
    stage.innerHTML = '';
    scatterItems = [];
    hoveredPhotoId = null;
    pinnedPhotoId = null;
    stage.classList.remove('has-active');

    const layouts = computeScatterLayout(event.photos);
    const fallbackRect = activeTriggerBtn
      ? activeTriggerBtn.getBoundingClientRect()
      : { left: window.innerWidth / 2 - 100, top: window.innerHeight / 2 - 70, width: 200, height: 140 };

    layouts.forEach((layout, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scatter-photo';
      btn.style.width = `${layout.w}px`;
      btn.style.zIndex = String(120 + i);
      btn.setAttribute('aria-label', `${layout.photo.title}: ${layout.photo.description}`);

      const frame = document.createElement('div');
      frame.className = 'scatter-photo-frame';
      frame.style.width = `${layout.frameW}px`;
      frame.style.height = `${layout.frameH}px`;

      const img = document.createElement('img');
      img.src = layout.photo.src;
      img.alt = layout.photo.alt;
      img.decoding = 'async';
      frame.appendChild(img);

      const meta = document.createElement('div');
      meta.className = 'scatter-meta';

      const metaTitle = document.createElement('p');
      metaTitle.className = 'scatter-meta-title';
      metaTitle.textContent = layout.photo.title;

      const metaDesc = document.createElement('p');
      metaDesc.className = 'scatter-meta-desc';
      metaDesc.textContent = layout.photo.description;

      meta.append(metaTitle, metaDesc);
      btn.append(frame, meta);

      // Determine starting origin coordinates (clicked stack)
      const oRect = originRects[i % Math.max(1, originRects.length)] || fallbackRect;
      const startX = oRect.left + (oRect.width - layout.w) / 2;
      const startY = oRect.top + (oRect.height - layout.h) / 2;
      const startScale = Math.min(0.85, Math.max(0.45, oRect.width / layout.w));

      const item = { el: btn, layout, startX, startY, startScale };
      scatterItems.push(item);

      // Immediate hover preview
      btn.addEventListener('pointerenter', (e) => {
        if (e.pointerType === 'touch') return;
        hoveredPhotoId = layout.photo.id;
        syncActivePhoto();
      });
      btn.addEventListener('pointerleave', (e) => {
        if (e.pointerType === 'touch') return;
        if (hoveredPhotoId === layout.photo.id) {
          hoveredPhotoId = null;
          syncActivePhoto();
        }
      });

      // Keyboard focus support
      btn.addEventListener('focus', () => {
        hoveredPhotoId = layout.photo.id;
        syncActivePhoto();
      });
      btn.addEventListener('blur', () => {
        if (hoveredPhotoId === layout.photo.id) {
          hoveredPhotoId = null;
          syncActivePhoto();
        }
      });

      // Single click toggles pinned metadata cleanly (no double-click required)
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (pinnedPhotoId === layout.photo.id) {
          pinnedPhotoId = null;
          hoveredPhotoId = null;
        } else {
          pinnedPhotoId = layout.photo.id;
        }
        syncActivePhoto();
      });

      if (fromOrigin && !prefersReducedMotion.matches) {
        btn.style.opacity = '0.25';
        btn.style.transitionDelay = `${i * 42}ms`;
        setPhotoTransform(btn, startX, startY, (i - 1) * 3, startScale);
      } else {
        btn.style.opacity = '1';
        setPhotoTransform(btn, layout.x, layout.y, layout.rot, 1);
      }

      stage.appendChild(btn);
    });

    if (fromOrigin && !prefersReducedMotion.matches) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          scatterItems.forEach((item) => {
            item.el.style.opacity = '1';
            setPhotoTransform(item.el, item.layout.x, item.layout.y, item.layout.rot, 1);
          });
          // Clear stagger delay after launch so hover stays instantaneous
          window.setTimeout(() => {
            scatterItems.forEach((item) => {
              item.el.style.transitionDelay = '0ms';
            });
          }, 760);
        });
      });
    }
  }

  function openScatterView(event, triggerBtn) {
    if (isAnimatingClose) return;
    activeEvent = event;
    activeTriggerBtn = triggerBtn;

    // Capture stack card positions before fading timeline for FLIP launch
    const cards = Array.from(triggerBtn.querySelectorAll('.photo-stack-card'));
    originRects = cards.map((card) => card.getBoundingClientRect());

    scatterDate.textContent = formatTimelineDate(event.date);
    scatterTitle.textContent = event.title;
    scatterDescription.textContent = event.description;

    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    viewport.classList.add('is-receded');

    // Measure header accurately before computing scatter collision zone
    requestAnimationFrame(() => {
      overlay.classList.add('is-visible');
      buildScatterCards(event, true);
      closeBtn.focus({ preventScroll: true });
    });
  }

  function closeScatterView() {
    if (!activeEvent || isAnimatingClose) return;
    isAnimatingClose = true;
    hoveredPhotoId = null;
    pinnedPhotoId = null;
    syncActivePhoto();

    if (prefersReducedMotion.matches) {
      finishClose();
      return;
    }

    overlay.classList.remove('is-visible');
    viewport.classList.remove('is-receded');

    scatterItems.forEach((item, i) => {
      item.el.style.transitionDelay = `${i * 22}ms`;
      item.el.style.opacity = '0';
      setPhotoTransform(item.el, item.startX, item.startY, 0, item.startScale);
    });

    window.setTimeout(finishClose, 460);
  }

  function finishClose() {
    overlay.classList.remove('is-open', 'is-visible');
    overlay.setAttribute('aria-hidden', 'true');
    viewport.classList.remove('is-receded');
    stage.innerHTML = '';
    scatterItems = [];
    const restoreBtn = activeTriggerBtn;
    activeEvent = null;
    activeTriggerBtn = null;
    isAnimatingClose = false;
    if (restoreBtn) {
      restoreBtn.focus({ preventScroll: true });
    }
  }

  closeBtn.addEventListener('click', closeScatterView);
  backdrop.addEventListener('click', () => {
    if (pinnedPhotoId) {
      pinnedPhotoId = null;
      hoveredPhotoId = null;
      syncActivePhoto();
    } else {
      closeScatterView();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (!activeEvent) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeScatterView();
    }
  });

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    if (!activeEvent) return;
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      if (!activeEvent) return;
      buildScatterCards(activeEvent, false);
    }, 140);
  });

  async function bootTimeline() {
    const manifestUrl =
      typeof window.TIMELINE_MANIFEST_URL === 'string'
        ? window.TIMELINE_MANIFEST_URL.trim()
        : '';

    if (!manifestUrl) {
      console.error('TIMELINE_MANIFEST_URL is not configured.');
      renderTimeline();
      return;
    }

    try {
      const res = await fetch(manifestUrl, { headers: { Accept: 'application/json' } });
      if (!res.ok) {
        throw new Error(`Manifest request failed: ${res.status}`);
      }
      const payload = await res.json();
      const remoteEvents = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.events)
          ? payload.events
          : [];
      events = remoteEvents;
    } catch (err) {
      console.error('Failed to load timeline manifest:', err);
      events = [];
    }

    renderTimeline();
  }

  // Boot
  bootTimeline();
})();
