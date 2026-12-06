/**
 * Swayam Admission — Realistic Snowfall, Accumulation, Icicles & Interactive Rub-to-Clean Engine
 * ------------------------------------------------------------------------------------------------
 * Lightweight zero-dependency Canvas + Pointer Events module.
 * - Full-screen fixed <canvas> snowfall (pointer-events: none; z-index above content, below modals).
 * - Gradual accumulation from 0 to maximum over ~3.5 minutes (no white overlay, frost tint, or vignette).
 * - Bottom viewport snow drift + per-element [data-snow-cap] overlays + [data-snow-icicles] under red bar.
 * - Pointer Events scrub zones with `touch-action: pan-y` so horizontal rub wipes snow (radius ~25px)
 *   gradually without blocking vertical scroll or button/link clicks.
 */

export const SNOW_CONFIG = {
  /** Number of falling snowflakes by viewport width */
  mobileBreakpointPx: 768,
  mobileFlakeCount: 40,
  desktopFlakeCount: 80,

  /** Maximum snow accumulation heights (px) matching /reference/snow_preview_light.png */
  maxBottomPileMobile: 38,
  maxBottomPileDesktop: 48,
  maxCapHeightDefault: 7,
  maxCapHeightCompact: 5, // Used on compact pills such as "OFFER" in the top bar
  maxIcicleLength: 20,

  /** Time (ms) required to build from 0 to maximum snow accumulation (~3.5 minutes) */
  fillDurationMs: 210_000,

  /** Pointer wipe settings */
  eraseRadiusPx: 25,
  regrowDelayMs: 1500, // Pause regrowth briefly at a freshly wiped coordinate

  /** Storage & selector settings */
  storageKey: 'snowEnabled',
  capSelector: '[data-snow-cap]',
  iciclesSelector: '[data-snow-icicles]',
};

/** Deterministic pseudo-random helper so organic waves/icicles stay stable across resizes */
function hash01(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/** Smooth 1D organic value noise in [0, 1] */
function smoothNoise1D(x, seed = 1) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  const a = hash01(i + seed * 101);
  const b = hash01(i + 1 + seed * 101);
  return a + (b - a) * u;
}

/** Compute horizontal sample profile arrays (step = 2px) for natural uneven snow shape */
function createSurfaceBuffer(width, seed, minScale = 0.42, waveScale = 1) {
  const step = 2;
  const count = Math.max(4, Math.ceil(width / step) + 1);
  const shapeFactor = new Float32Array(count);
  const localFill = new Float32Array(count);
  const lastWipedAt = new Float64Array(count);

  for (let i = 0; i < count; i++) {
    const t = i / Math.max(1, count - 1);
    const wave =
      0.58 * smoothNoise1D(i * 0.055 * waveScale, seed) +
      0.28 * smoothNoise1D(i * 0.13 * waveScale, seed + 17) +
      0.14 * smoothNoise1D(i * 0.26 * waveScale, seed + 43);

    // Taper smoothly near left/right edges so caps hug rounded corners gracefully
    const edgeFade = Math.min(1, t / 0.06) * Math.min(1, (1 - t) / 0.06);
    shapeFactor[i] = (minScale + (1 - minScale) * wave) * (0.35 + 0.65 * edgeFade);
    localFill[i] = 0;
    lastWipedAt[i] = 0;
  }

  return { step, count, shapeFactor, localFill, lastWipedAt };
}

/** Preserve existing fill ratios when resizing an element or viewport */
function resizeSurfaceBuffer(prev, newWidth, seed, minScale, waveScale = 1) {
  const next = createSurfaceBuffer(newWidth, seed, minScale, waveScale);
  if (!prev || prev.count <= 1) return next;

  for (let i = 0; i < next.count; i++) {
    const srcIdx = Math.min(
      prev.count - 1,
      Math.round((i / Math.max(1, next.count - 1)) * (prev.count - 1)),
    );
    next.localFill[i] = prev.localFill[srcIdx];
    next.lastWipedAt[i] = prev.lastWipedAt[srcIdx];
  }
  return next;
}

class SwayamSnowController {
  constructor(config = {}) {
    this.cfg = { ...SNOW_CONFIG, ...config };
    this.enabled = false;
    this.rafId = null;
    this.lastFrameTime = 0;
    this.isTabHidden = typeof document !== 'undefined' ? document.hidden : false;
    this.reducedMotion = false;

    this.flakes = [];
    this.viewportW = 0;
    this.viewportH = 0;
    this.dpr = 1;

    // DOM overlays
    this.fallCanvas = null;
    this.fallCtx = null;
    this.bottomWrap = null;
    this.bottomCanvas = null;
    this.bottomCtx = null;
    this.bottomScrub = null;
    this.bottomBuffer = null;

    // Tracked [data-snow-cap] and [data-snow-icicles] elements
    this.caps = new Map();
    this.icicles = new Map();
    this.capSeedCounter = 1;

    // Observers & listeners
    this.mutationObserver = null;
    this.resizeObserver = null;
    this.mediaQuery = null;
    this.scanQueued = false;

    this._onResize = this._onResize.bind(this);
    this._onVisibilityChange = this._onVisibilityChange.bind(this);
    this._onMotionPrefChange = this._onMotionPrefChange.bind(this);
    this._loop = this._loop.bind(this);
  }

  init() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    this.mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion = Boolean(this.mediaQuery.matches);

    this._createViewportLayers();
    this._attachObservers();
    this._onResize();
    this.scanElements();

    const stored = this._readStorage();
    const initialEnabled = this.reducedMotion ? false : stored !== false;
    this.setEnabled(initialEnabled, false);

    window.addEventListener('resize', this._onResize, { passive: true });
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    if (this.mediaQuery.addEventListener) {
      this.mediaQuery.addEventListener('change', this._onMotionPrefChange);
    }

    // Optional lightweight helper for runtime inspection & automated verification
    window.__swayamSnow = {
      getState: () => ({
        enabled: this.enabled,
        reducedMotion: this.reducedMotion,
        flakeCount: this.flakes.length,
        capCount: this.caps.size,
        icicleHosts: this.icicles.size,
      }),
      setEnabled: (val) => this.setEnabled(Boolean(val), true),
      refresh: () => this.scanElements(),
      setAccumulation: (ratio) => this._setAccumulationRatio(ratio),
    };
  }

  destroy() {
    this._stopLoop();
    window.removeEventListener('resize', this._onResize);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    if (this.mediaQuery && this.mediaQuery.removeEventListener) {
      this.mediaQuery.removeEventListener('change', this._onMotionPrefChange);
    }
    if (this.mutationObserver) this.mutationObserver.disconnect();
    if (this.resizeObserver) this.resizeObserver.disconnect();

    this.caps.forEach((entry, el) => this._detachCap(el, entry));
    this.caps.clear();
    this.icicles.forEach((entry, el) => this._detachIcicles(el, entry));
    this.icicles.clear();

    if (this.fallCanvas) this.fallCanvas.remove();
    if (this.bottomWrap) this.bottomWrap.remove();
  }

  _readStorage() {
    try {
      const v = window.localStorage.getItem(this.cfg.storageKey);
      if (v === null) return true; // Default ON
      return v !== 'false';
    } catch {
      return true;
    }
  }

  _writeStorage(val) {
    try {
      window.localStorage.setItem(this.cfg.storageKey, String(Boolean(val)));
    } catch {
      // Ignore storage errors
    }
  }

  isEnabled() {
    return this.enabled;
  }

  setEnabled(nextEnabled, persist = true) {
    const target = Boolean(nextEnabled);
    if (persist) {
      this._writeStorage(target);
    }

    // Auto-disable if user has prefers-reduced-motion enabled
    const finalEnabled = this.reducedMotion ? false : target;
    this.enabled = finalEnabled;

    if (!finalEnabled) {
      this._stopLoop();
      this._clearAllCanvases();
      this._setVisibility(false);
    } else {
      this._setVisibility(true);
      this.scanElements();
      this._ensureFlakeCount();
      this._startLoop();
    }

    return this.enabled;
  }

  _setVisibility(visible) {
    const display = visible ? '' : 'none';
    if (this.fallCanvas) this.fallCanvas.style.display = display;
    if (this.bottomWrap) this.bottomWrap.style.display = display;
    this.caps.forEach((entry) => {
      entry.canvas.style.display = display;
      entry.scrub.style.display = display;
    });
    this.icicles.forEach((entry) => {
      entry.canvas.style.display = display;
    });
  }

  _clearAllCanvases() {
    if (this.fallCtx && this.fallCanvas) {
      this.fallCtx.clearRect(0, 0, this.fallCanvas.width, this.fallCanvas.height);
    }
    if (this.bottomCtx && this.bottomCanvas) {
      this.bottomCtx.clearRect(0, 0, this.bottomCanvas.width, this.bottomCanvas.height);
    }
    this.caps.forEach((entry) => {
      entry.ctx.clearRect(0, 0, entry.canvas.width, entry.canvas.height);
    });
    this.icicles.forEach((entry) => {
      entry.ctx.clearRect(0, 0, entry.canvas.width, entry.canvas.height);
    });
  }

  _onMotionPrefChange(e) {
    this.reducedMotion = Boolean(e.matches);
    if (this.reducedMotion && this.enabled) {
      this.setEnabled(false, false);
    }
  }

  _onVisibilityChange() {
    this.isTabHidden = document.hidden;
    if (this.isTabHidden) {
      this._stopLoop();
    } else if (this.enabled) {
      this.lastFrameTime = performance.now();
      this._startLoop();
    }
  }

  _createViewportLayers() {
    // 1. Fullscreen falling snowflakes canvas
    const fallCanvas = document.createElement('canvas');
    fallCanvas.className = 'swayam-snowfall-canvas';
    fallCanvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(fallCanvas);
    this.fallCanvas = fallCanvas;
    this.fallCtx = fallCanvas.getContext('2d');

    // 2. Fixed bottom edge snow pile + interactive horizontal rub-to-clean zone
    const bottomWrap = document.createElement('div');
    bottomWrap.className = 'swayam-snow-bottom-wrap';
    bottomWrap.setAttribute('aria-hidden', 'true');

    const bottomCanvas = document.createElement('canvas');
    bottomCanvas.className = 'swayam-snow-bottom-canvas';

    const bottomScrub = document.createElement('div');
    bottomScrub.className = 'swayam-snow-scrub swayam-snow-bottom-scrub';

    bottomWrap.appendChild(bottomCanvas);
    bottomWrap.appendChild(bottomScrub);
    document.body.appendChild(bottomWrap);

    this.bottomWrap = bottomWrap;
    this.bottomCanvas = bottomCanvas;
    this.bottomCtx = bottomCanvas.getContext('2d');
    this.bottomScrub = bottomScrub;

    this._bindScrubEvents(bottomScrub, () => ({
      width: this.viewportW,
      buffer: this.bottomBuffer,
      isBottom: true,
    }));
  }

  _attachObservers() {
    this.resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const capEntry = this.caps.get(entry.target);
        if (capEntry) this._sizeCapEntry(entry.target, capEntry);
        const icicleEntry = this.icicles.get(entry.target);
        if (icicleEntry) this._sizeIcicleEntry(entry.target, icicleEntry);
      }
    });

    this.mutationObserver = new MutationObserver(() => {
      if (this.scanQueued) return;
      this.scanQueued = true;
      requestAnimationFrame(() => {
        this.scanQueued = false;
        this.scanElements();
      });
    });

    this.mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-snow-cap', 'data-snow-icicles'],
    });
  }

  scanElements() {
    // Sync [data-snow-cap] targets
    const capEls = new Set(document.querySelectorAll(this.cfg.capSelector));
    this.caps.forEach((entry, el) => {
      if (!capEls.has(el) || !el.isConnected) {
        this._detachCap(el, entry);
        this.caps.delete(el);
      }
    });
    capEls.forEach((el) => {
      if (!this.caps.has(el)) {
        this._attachCap(el);
      }
    });

    // Sync [data-snow-icicles] targets (red announcement bar)
    const icicleEls = new Set(document.querySelectorAll(this.cfg.iciclesSelector));
    this.icicles.forEach((entry, el) => {
      if (!icicleEls.has(el) || !el.isConnected) {
        this._detachIcicles(el, entry);
        this.icicles.delete(el);
      }
    });
    icicleEls.forEach((el) => {
      if (!this.icicles.has(el)) {
        this._attachIcicles(el);
      }
    });
  }

  _attachCap(el) {
    // Ensure element can host an absolutely positioned snow cap overlay
    const computed = window.getComputedStyle(el);
    if (computed.position === 'static') {
      el.style.position = 'relative';
    }

    const canvas = document.createElement('canvas');
    canvas.className = 'swayam-snow-cap-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    if (!this.enabled) canvas.style.display = 'none';

    const scrub = document.createElement('div');
    scrub.className = 'swayam-snow-scrub swayam-snow-cap-scrub';
    scrub.setAttribute('aria-hidden', 'true');
    if (!this.enabled) scrub.style.display = 'none';

    el.appendChild(canvas);
    el.appendChild(scrub);

    const seed = this.capSeedCounter++ * 7 + 3;
    const entry = {
      canvas,
      ctx: canvas.getContext('2d'),
      scrub,
      seed,
      width: 0,
      maxHeight: this.cfg.maxCapHeightDefault,
      buffer: null,
      suppressNextClick: false,
    };

    // Prevent native HTML5 ghost dragging on links when wiping snow with mouse
    el.addEventListener('dragstart', (ev) => {
      if (ev.target === scrub || scrub.contains(ev.target)) {
        ev.preventDefault();
      }
    });

    this._bindScrubEvents(scrub, () => ({
      width: entry.width,
      buffer: entry.buffer,
      entry,
    }));

    this.caps.set(el, entry);
    this._sizeCapEntry(el, entry);
    if (this.resizeObserver) this.resizeObserver.observe(el);
  }

  _detachCap(el, entry) {
    if (this.resizeObserver) this.resizeObserver.unobserve(el);
    entry.canvas.remove();
    entry.scrub.remove();
  }

  _sizeCapEntry(el, entry) {
    const rect = el.getBoundingClientRect();
    const width = Math.max(0, Math.round(rect.width));
    if (!width) return;

    const compact = rect.height > 0 && rect.height <= 28;
    const isHero = width >= 260 && rect.height >= 140;
    entry.maxHeight = compact
      ? this.cfg.maxCapHeightCompact
      : isHero
        ? this.cfg.maxCapHeightDefault + 1
        : this.cfg.maxCapHeightDefault;

    const canvasHeight = entry.maxHeight + 8;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    entry.width = width;
    entry.canvas.width = Math.max(1, Math.round(width * dpr));
    entry.canvas.height = Math.max(1, Math.round(canvasHeight * dpr));
    entry.canvas.style.height = `${canvasHeight}px`;
    entry.canvas.style.top = `-${entry.maxHeight - 1}px`;
    entry.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    entry.scrub.style.height = `${Math.max(14, entry.maxHeight + 7)}px`;
    entry.scrub.style.top = `-${entry.maxHeight}px`;

    entry.buffer = resizeSurfaceBuffer(entry.buffer, width, entry.seed, 0.45, 1.35);
  }

  _attachIcicles(el) {
    const computed = window.getComputedStyle(el);
    if (computed.position === 'static') {
      el.style.position = 'relative';
    }

    const canvas = document.createElement('canvas');
    canvas.className = 'swayam-snow-icicles-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    if (!this.enabled) canvas.style.display = 'none';
    el.appendChild(canvas);

    const entry = {
      canvas,
      ctx: canvas.getContext('2d'),
      width: 0,
      icicles: [],
      progress: 0,
    };

    this.icicles.set(el, entry);
    this._sizeIcicleEntry(el, entry);
    if (this.resizeObserver) this.resizeObserver.observe(el);
  }

  _detachIcicles(el, entry) {
    if (this.resizeObserver) this.resizeObserver.unobserve(el);
    entry.canvas.remove();
  }

  _sizeIcicleEntry(el, entry) {
    const width = Math.max(0, Math.round(el.getBoundingClientRect().width));
    if (!width) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const height = this.cfg.maxIcicleLength + 4;
    entry.width = width;
    entry.canvas.width = Math.max(1, Math.round(width * dpr));
    entry.canvas.height = Math.max(1, Math.round(height * dpr));
    entry.canvas.style.height = `${height}px`;
    entry.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Deterministic uneven icicle spacing across header width
    const list = [];
    let cursor = 14;
    let idx = 1;
    while (cursor < width - 12) {
      const gap = 16 + Math.floor(hash01(idx * 3.1) * 28);
      const len = 7 + hash01(idx * 7.7) * (this.cfg.maxIcicleLength - 7);
      const baseW = 3.2 + hash01(idx * 5.3) * 3.2;
      list.push({ x: cursor, len, baseW });
      cursor += gap;
      idx++;
    }
    entry.icicles = list;
  }

  /**
   * Pointer Events rub-to-clean handler.
   * Uses `touch-action: pan-y` on scrub zones so vertical page scroll works naturally,
   * while horizontal swipe/drag gradually lowers snow height within `eraseRadiusPx` (~25px).
   */
  _bindScrubEvents(scrubEl, getTarget) {
    let pointerActive = false;
    let activeId = null;
    let lastX = 0;
    let totalHoriz = 0;

    const wipeAt = (clientX, dxAbs) => {
      const target = getTarget();
      if (!target || !target.buffer || target.width <= 0) return;
      const rect = scrubEl.getBoundingClientRect();
      const localX = clientX - rect.left;
      this._wipeBuffer(target.buffer, localX, dxAbs);
    };

    scrubEl.addEventListener('pointerdown', (e) => {
      if (!this.enabled) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      pointerActive = true;
      activeId = e.pointerId;
      lastX = e.clientX;
      totalHoriz = 0;
      if (getTarget()?.entry) {
        getTarget().entry.suppressNextClick = false;
      }
    });

    scrubEl.addEventListener('pointermove', (e) => {
      if (!this.enabled) return;
      // Support mouse drag (button held) or active touch/pen horizontal swipe
      const isMouseDrag = e.pointerType === 'mouse' && (e.buttons & 1) === 1;
      if (!pointerActive && !isMouseDrag) return;
      if (activeId !== null && e.pointerId !== activeId && !isMouseDrag) return;

      const dx = e.clientX - lastX;
      lastX = e.clientX;
      const dxAbs = Math.abs(dx);
      if (dxAbs < 1) return;

      totalHoriz += dxAbs;
      if (totalHoriz > 7 && getTarget()?.entry) {
        getTarget().entry.suppressNextClick = true;
      }
      wipeAt(e.clientX, dxAbs);
    });

    const endPointer = (e) => {
      if (activeId !== null && e.pointerId !== activeId) return;
      pointerActive = false;
      activeId = null;
    };

    scrubEl.addEventListener('pointerup', endPointer);
    scrubEl.addEventListener('pointercancel', endPointer);

    // Only cancel an accidental button/link click if user actually performed a wipe drag (>7px)
    scrubEl.addEventListener('click', (e) => {
      const target = getTarget();
      if (target?.entry?.suppressNextClick) {
        e.preventDefault();
        e.stopPropagation();
        target.entry.suppressNextClick = false;
      }
    });
  }

  _wipeBuffer(buffer, pointerX, dxAbs) {
    const r = this.cfg.eraseRadiusPx;
    const startIdx = Math.max(0, Math.floor((pointerX - r) / buffer.step));
    const endIdx = Math.min(buffer.count - 1, Math.ceil((pointerX + r) / buffer.step));
    const now = performance.now();

    for (let i = startIdx; i <= endIdx; i++) {
      const colX = i * buffer.step;
      const dist = Math.abs(colX - pointerX);
      if (dist > r) continue;

      const norm = dist / r;
      const circularFalloff = Math.sqrt(Math.max(0, 1 - norm * norm));
      const reduction = Math.min(0.16, (dxAbs * 0.01 + 0.025) * circularFalloff);
      buffer.localFill[i] = Math.max(0, buffer.localFill[i] - reduction);
      buffer.lastWipedAt[i] = now;
    }
  }

  _onResize() {
    const w = window.innerWidth || document.documentElement.clientWidth || 390;
    const h = window.innerHeight || document.documentElement.clientHeight || 844;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.viewportW = w;
    this.viewportH = h;
    this.dpr = dpr;

    if (this.fallCanvas && this.fallCtx) {
      this.fallCanvas.width = Math.max(1, Math.round(w * dpr));
      this.fallCanvas.height = Math.max(1, Math.round(h * dpr));
      this.fallCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const maxBottom =
      w < this.cfg.mobileBreakpointPx
        ? this.cfg.maxBottomPileMobile
        : this.cfg.maxBottomPileDesktop;
    const bottomCanvasH = maxBottom + 10;

    if (this.bottomWrap && this.bottomCanvas && this.bottomCtx && this.bottomScrub) {
      this.bottomWrap.style.height = `${bottomCanvasH}px`;
      this.bottomCanvas.width = Math.max(1, Math.round(w * dpr));
      this.bottomCanvas.height = Math.max(1, Math.round(bottomCanvasH * dpr));
      this.bottomCanvas.style.height = `${bottomCanvasH}px`;
      this.bottomCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.bottomScrub.style.height = `${bottomCanvasH}px`;

      this.bottomBuffer = resizeSurfaceBuffer(this.bottomBuffer, w, 99, 0.36, 0.55);
    }

    this._ensureFlakeCount();
    this.caps.forEach((entry, el) => this._sizeCapEntry(el, entry));
    this.icicles.forEach((entry, el) => this._sizeIcicleEntry(el, entry));
  }

  _ensureFlakeCount() {
    const targetCount =
      this.viewportW < this.cfg.mobileBreakpointPx
        ? this.cfg.mobileFlakeCount
        : this.cfg.desktopFlakeCount;

    while (this.flakes.length < targetCount) {
      this.flakes.push(this._spawnFlake(true));
    }
    if (this.flakes.length > targetCount) {
      this.flakes.length = targetCount;
    }
  }

  _spawnFlake(randomY = false) {
    const radius = 1.3 + Math.random() * 2.4;
    return {
      x: Math.random() * Math.max(320, this.viewportW),
      y: randomY ? Math.random() * Math.max(500, this.viewportH) : -10 - Math.random() * 40,
      radius,
      speedY: 22 + radius * 11 + Math.random() * 14,
      swayAmp: 8 + Math.random() * 16,
      swayFreq: 0.6 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
      opacity: 0.55 + Math.random() * 0.4,
    };
  }

  _startLoop() {
    if (this.rafId !== null || !this.enabled || this.isTabHidden) return;
    this.lastFrameTime = performance.now();
    this.rafId = requestAnimationFrame(this._loop);
  }

  _stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _setAccumulationRatio(ratio) {
    const clamped = Math.max(0, Math.min(1, Number(ratio) || 0));
    const apply = (buf) => {
      if (!buf) return;
      for (let i = 0; i < buf.count; i++) {
        buf.localFill[i] = clamped;
        buf.lastWipedAt[i] = 0;
      }
    };
    apply(this.bottomBuffer);
    this.caps.forEach((entry) => apply(entry.buffer));
    this.icicles.forEach((entry) => {
      entry.progress = clamped;
    });
    if (this.enabled) {
      this._renderAccumulation();
    }
  }

  _advanceBuffer(buffer, growthStep, now) {
    if (!buffer) return 0;
    let sum = 0;
    for (let i = 0; i < buffer.count; i++) {
      if (buffer.localFill[i] < 1 && now - buffer.lastWipedAt[i] > this.cfg.regrowDelayMs) {
        buffer.localFill[i] = Math.min(1, buffer.localFill[i] + growthStep);
      }
      sum += buffer.localFill[i];
    }
    return sum / buffer.count;
  }

  _loop(now) {
    this.rafId = null;
    if (!this.enabled || this.isTabHidden) return;

    const dt = Math.min(0.08, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    // 1. Update & render falling snowflakes
    this._updateAndRenderFlakes(dt, now / 1000);

    // 2. Advance gradual snow accumulation (0 -> 1 over fillDurationMs)
    const growthStep = dt / (this.cfg.fillDurationMs / 1000);
    const avgBottomFill = this._advanceBuffer(this.bottomBuffer, growthStep, now);
    this.caps.forEach((entry) => this._advanceBuffer(entry.buffer, growthStep, now));
    this.icicles.forEach((entry) => {
      entry.progress = Math.min(1, entry.progress + growthStep);
    });

    // Disable bottom scrub interception when there is practically no visible bottom snow yet
    if (this.bottomScrub) {
      this.bottomScrub.style.pointerEvents = avgBottomFill > 0.03 ? 'auto' : 'none';
    }

    // 3. Draw accumulated snow layers
    this._renderAccumulation();

    this.rafId = requestAnimationFrame(this._loop);
  }

  _updateAndRenderFlakes(dt, elapsedSec) {
    const ctx = this.fallCtx;
    if (!ctx) return;
    const w = this.viewportW;
    const h = this.viewportH;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      f.y += f.speedY * dt;
      const swayX = f.x + Math.sin(elapsedSec * f.swayFreq + f.phase) * f.swayAmp;

      if (f.y > h + 8) {
        this.flakes[i] = this._spawnFlake(false);
        continue;
      }

      ctx.beginPath();
      ctx.arc(swayX, f.y, f.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 255, 255, ${f.opacity.toFixed(2)})`;
      ctx.shadowColor = 'rgba(186, 210, 228, 0.45)';
      ctx.shadowBlur = f.radius * 1.4;
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  _renderAccumulation() {
    // Bottom wavy snow pile
    const maxBottom =
      this.viewportW < this.cfg.mobileBreakpointPx
        ? this.cfg.maxBottomPileMobile
        : this.cfg.maxBottomPileDesktop;
    if (this.bottomCtx && this.bottomBuffer) {
      const ch = maxBottom + 10;
      this._drawBottomPile(this.bottomCtx, this.viewportW, ch, maxBottom, this.bottomBuffer);
    }

    // Per-element [data-snow-cap] overlays
    this.caps.forEach((entry) => {
      if (!entry.buffer || entry.width <= 0) return;
      const ch = entry.maxHeight + 8;
      this._drawCap(entry.ctx, entry.width, ch, entry.maxHeight, entry.buffer);
      const hasSnow = entry.buffer.localFill.some((v) => v > 0.04);
      entry.scrub.style.pointerEvents = hasSnow ? 'auto' : 'none';
    });

    // Hanging icicles under red announcement bar
    this.icicles.forEach((entry) => {
      if (entry.width <= 0) return;
      this._drawIcicles(entry.ctx, entry.width, this.cfg.maxIcicleLength + 4, entry.icicles, entry.progress);
    });
  }

  _drawBottomPile(ctx, width, canvasH, maxPileH, buffer) {
    ctx.clearRect(0, 0, width, canvasH);
    const { step, count, shapeFactor, localFill } = buffer;

    let anySnow = false;
    const pts = new Array(count);
    for (let i = 0; i < count; i++) {
      const h = maxPileH * shapeFactor[i] * localFill[i];
      if (h > 0.4) anySnow = true;
      pts[i] = { x: Math.min(width, i * step), y: canvasH - h };
    }
    if (!anySnow) return;

    ctx.beginPath();
    ctx.moveTo(0, canvasH);
    ctx.lineTo(pts[0].x, pts[0].y);

    for (let i = 0; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) * 0.5;
      const midY = (pts[i].y + pts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    ctx.lineTo(width, pts[pts.length - 1].y);
    ctx.lineTo(width, canvasH);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, canvasH - maxPileH, 0, canvasH);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
    grad.addColorStop(0.75, 'rgba(246, 250, 253, 0.98)');
    grad.addColorStop(1, 'rgba(235, 243, 249, 0.99)');

    ctx.fillStyle = grad;
    ctx.fill();

    // Soft top contour so snow remains crisp against light page sections
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 0; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) * 0.5;
      const midY = (pts[i].y + pts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    ctx.lineTo(width, pts[pts.length - 1].y);
    ctx.strokeStyle = 'rgba(148, 175, 196, 0.48)';
    ctx.lineWidth = 1.25;
    ctx.stroke();
  }

  _drawCap(ctx, width, canvasH, maxCapH, buffer) {
    ctx.clearRect(0, 0, width, canvasH);
    const { step, count, shapeFactor, localFill } = buffer;

    let anySnow = false;
    const baseLineY = maxCapH + 2;
    const topPts = new Array(count);

    for (let i = 0; i < count; i++) {
      const h = maxCapH * shapeFactor[i] * localFill[i];
      if (h > 0.35) anySnow = true;
      topPts[i] = { x: Math.min(width, i * step), y: baseLineY - h };
    }
    if (!anySnow) return;

    // Snow cap body hugging the top edge with slight natural overhang
    ctx.beginPath();
    ctx.moveTo(0, baseLineY);
    ctx.lineTo(topPts[0].x, topPts[0].y);
    for (let i = 0; i < topPts.length - 1; i++) {
      const midX = (topPts[i].x + topPts[i + 1].x) * 0.5;
      const midY = (topPts[i].y + topPts[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(topPts[i].x, topPts[i].y, midX, midY);
    }
    ctx.lineTo(width, topPts[topPts.length - 1].y);
    ctx.lineTo(width, baseLineY);

    // Subtle uneven lower drip edge sitting just over the element's top border
    for (let i = topPts.length - 1; i >= 0; i--) {
      const overhang =
        topPts[i].y < baseLineY - 0.5
          ? (0.8 + 1.6 * shapeFactor[i]) * localFill[i]
          : 0;
      ctx.lineTo(topPts[i].x, baseLineY + overhang);
    }
    ctx.closePath();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fill();

    ctx.strokeStyle = 'rgba(148, 175, 196, 0.52)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  _drawIcicles(ctx, width, canvasH, icicles, progress) {
    ctx.clearRect(0, 0, width, canvasH);
    if (!icicles || icicles.length === 0) return;

    // Icicles emerge gradually after initial snowfall begins
    const growth = Math.max(0, Math.min(1, (progress - 0.12) / 0.88));
    if (growth <= 0.02) return;

    for (let i = 0; i < icicles.length; i++) {
      const ic = icicles[i];
      const len = ic.len * growth;
      if (len < 1.5) continue;

      const halfW = ic.baseW * 0.5 * (0.45 + 0.55 * growth);
      ctx.beginPath();
      ctx.moveTo(ic.x - halfW, 0);
      ctx.lineTo(ic.x + halfW, 0);
      ctx.lineTo(ic.x + 0.35, len);
      ctx.lineTo(ic.x - 0.35, len);
      ctx.closePath();

      const grad = ctx.createLinearGradient(ic.x, 0, ic.x, len);
      grad.addColorStop(0, 'rgba(222, 243, 255, 0.82)');
      grad.addColorStop(0.6, 'rgba(242, 250, 255, 0.72)');
      grad.addColorStop(1, 'rgba(255, 255, 255, 0.88)');

      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = 'rgba(148, 195, 224, 0.42)';
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
  }
}

let singleton = null;

export function getSnowController() {
  if (!singleton) {
    singleton = new SwayamSnowController();
  }
  return singleton;
}
