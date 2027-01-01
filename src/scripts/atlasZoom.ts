import { zoomAtlasPins, type AtlasLayout } from '../data/atlasLayout';

type Point = { x: number; y: number };
type View = Point & { zoom: number };
const steps = [1, 1.5, 2, 3, 4, 5];
const maximum = steps[steps.length - 1];
const fit = { x: 0, y: 0, zoom: 1 };
const centre = { x: 0.5, y: 0.5 };

// Scale around each marker's centre. The viewBox magnifies everything by zoom,
// so a factor of 1 / zoom here would keep a marker fixed in screen pixels.
export function markerScales(zoom: number, mapPixels: number, layoutScale: number) {
  const pinPixels = mapPixels * layoutScale; // CSS pixels per fitted emblem unit
  // A full-size illustration shrinks by the cube root of zoom. Ease off on
  // small screens where even the fitted ring is already less than 42px wide.
  const weight = Math.min(1, pinPixels) ** 2;
  const art = 1 / (zoom * (1 + weight * (Math.cbrt(zoom) - 1)));

  // Stay within the collision-tested layout. Let small targets and type grow
  // with the map until they reach 44px and roughly 12px respectively.
  const bounded = (pixels: number) => Math.min(1, Math.max(art, pixels / (pinPixels * zoom)));
  return {
    art,
    hit: bounded(44 / 48),
    label: bounded(12 / 10.6),
    // Geographic dots are in map units, outside the emblem's layout scale.
    dot: Math.min(1, Math.max(1 / zoom, 1 / mapPixels) / zoom),
  };
}

// Store the top left as fractions of the fitted map. The two screen points
// describe where the same piece of geography was and where it should move.
export function moveView(view: View, requested: number, from = centre, to = from): View {
  // Snap near the endpoints so a displayed 100% always restores page swiping.
  const zoom = requested <= 1.005 ? 1 : requested >= maximum - 0.005 ? maximum : requested;
  const limit = (n: number) => Math.max(0, Math.min(1 - 1 / zoom, n));
  return {
    zoom,
    x: limit(view.x + from.x / view.zoom - to.x / zoom),
    y: limit(view.y + from.y / view.zoom - to.y / zoom),
  };
}

export function initAtlasZoom(svg: SVGSVGElement) {
  const stage = svg.parentElement!;
  const controls = stage.querySelector<HTMLElement>('.atlas-zoom')!;
  const minus = controls.querySelector<HTMLButtonElement>('#atlas-zoom-out')!;
  const plus = controls.querySelector<HTMLButtonElement>('#atlas-zoom-in')!;
  const reset = controls.querySelector<HTMLButtonElement>('#atlas-fit')!;
  const level = controls.querySelector<HTMLOutputElement>('#atlas-zoom-level')!;
  const pointers = new Map<number, Point>();
  let view = fit;
  let bounds = svg.getAttribute('viewBox')!.split(' ').map(Number);
  let mapWidth = svg.getBoundingClientRect().width;
  let moved = false;

  function layoutMarkers(zoom: number) {
    const layoutScale = Number(svg.style.getPropertyValue('--map-zoom-scale')) || 1;
    const scales = markerScales(zoom, mapWidth / bounds[2], layoutScale);
    for (const [name, scale] of Object.entries(scales)) {
      svg.style.setProperty(`--atlas-${name}-scale`, String(scale));
    }
    // The filter script owns the fitted layouts. Ask it to apply this zoom
    // to its current selection without copying the full map dataset.
    svg.dispatchEvent(new CustomEvent('atlas-zoom', {
      detail: (layout: AtlasLayout) => zoomAtlasPins(layout, zoom, scales),
    }));
  }

  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === mapWidth) return;
    mapWidth = entry.contentRect.width;
    if (view.zoom > 1) layoutMarkers(view.zoom);
  }).observe(svg);

  function render(next: View) {
    const [left, top, width, height] = bounds;
    const { x, y, zoom } = next;
    if (zoom !== view.zoom) {
      layoutMarkers(zoom);
      stage.classList.toggle('is-zoomed', zoom > 1);
      level.value = Math.round(100 * zoom) + '%';
      const focused = document.activeElement;
      minus.disabled = reset.disabled = zoom === 1;
      plus.disabled = zoom === maximum;
      if (focused instanceof HTMLButtonElement && controls.contains(focused) && focused.disabled) {
        svg.focus({ preventScroll: true });
      }
    }
    svg.setAttribute('viewBox', [left + x * width, top + y * height, width / zoom, height / zoom].join(' '));
    view = next;
  }

  // The country and layer filters own the base layout, including the pin spacing.
  svg.addEventListener('atlas-layout', () => {
    pointers.clear();
    svg.classList.remove('is-dragging');
    bounds = svg.getAttribute('viewBox')!.split(' ').map(Number);
    render(fit);
  });

  const zoomIn = () => render(moveView(view, steps.find(s => s > view.zoom) ?? maximum));
  const zoomOut = () => render(moveView(view, steps.findLast(s => s < view.zoom) ?? 1));
  plus.addEventListener('click', zoomIn);
  minus.addEventListener('click', zoomOut);
  reset.addEventListener('click', () => render(fit));

  let tabScroll: number | undefined;
  stage.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Tab' && view.zoom > 1) {
      // Browsers can scroll the page to an offscreen SVG link before focusin.
      tabScroll = window.scrollY;
      requestAnimationFrame(() => { tabScroll = undefined; });
      return;
    }
    switch (event.key) {
      case '+': case '=': zoomIn(); break;
      case '-': zoomOut(); break;
      case '0': render(fit); break;
      default: {
        if (view.zoom === 1) return;
        const dx = Number(event.key === 'ArrowRight') - Number(event.key === 'ArrowLeft');
        const dy = Number(event.key === 'ArrowDown') - Number(event.key === 'ArrowUp');
        if (!dx && !dy) return;
        render(moveView(view, view.zoom, { x: dx / 5, y: dy / 5 }, { x: 0, y: 0 }));
      }
    }
    event.preventDefault();
  });

  // Both routes and markers are links. Reveal the matching marker when tabbing.
  svg.addEventListener('focusin', (event) => {
    const link = event.target;
    if (view.zoom === 1 || !(link instanceof SVGAElement) || !link.matches(':focus-visible')) return;
    const pin = svg.querySelector('.map-pin[data-programme="' + link.dataset.programme + '"]');
    if (!pin) return;
    const hit = pin.querySelector('.pin-hit')!;
    const rect = hit.getBoundingClientRect();
    const label = svg.querySelector('#atlas-active-label[href]') ?? pin.querySelector('.pin-label-pill')!;
    const caption = label.getBoundingClientRect();
    const left = Math.min(rect.left, caption.left), right = Math.max(rect.right, caption.right);
    const top = Math.min(rect.top, caption.top), bottom = Math.max(rect.bottom, caption.bottom);
    const box = svg.getBoundingClientRect();
    if (left < box.left || right > box.right || top < box.top || bottom > box.bottom) {
      render(moveView(view, view.zoom, relative({ x: (left + right) / 2, y: (top + bottom) / 2 }), centre));
    }
    if (tabScroll !== undefined && window.scrollY !== tabScroll) {
      window.scrollTo({ top: tabScroll, behavior: 'instant' });
    }
    hit.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  });

  function relative(point: Point) {
    const rect = svg.getBoundingClientRect();
    return { x: (point.x - rect.x) / rect.width, y: (point.y - rect.y) / rect.height };
  }

  svg.addEventListener('wheel', (event) => {
    // Trackpad pinches arrive as Ctrl+wheel. Leave ordinary scrolling alone.
    if (!event.shiftKey && !event.ctrlKey) return;
    event.preventDefault();
    const delta = (event.deltaY || event.deltaX) * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 100 : 1);
    const factor = Math.exp(-delta * (event.ctrlKey ? 0.01 : 0.003));
    render(moveView(view, view.zoom * factor, relative(event)));
  }, { passive: false });

  function gesture() {
    const [a, b] = pointers.values();
    if (!b) return { point: a, distance: 1 };
    return {
      point: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
      distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  }

  svg.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || pointers.size >= 2) return;
    if (!pointers.size) moved = false;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) moved = true;
  });

  svg.addEventListener('pointermove', (event) => {
    const prev = pointers.get(event.pointerId);
    if (!prev) return;
    if (!moved && Math.hypot(event.clientX - prev.x, event.clientY - prev.y) < 5) return;
    moved = true;
    const before = gesture();
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 1 && view.zoom === 1) return;
    if (!svg.hasPointerCapture(event.pointerId)) svg.setPointerCapture(event.pointerId);
    svg.classList.add('is-dragging');
    const after = gesture();
    render(moveView(view, view.zoom * after.distance / before.distance, relative(before.point), relative(after.point)));
  });

  function release(event: PointerEvent) {
    pointers.delete(event.pointerId);
    if (!pointers.size) svg.classList.remove('is-dragging');
  }
  svg.addEventListener('pointerup', release);
  svg.addEventListener('pointercancel', release);
  svg.addEventListener('pointerleave', release);
  svg.addEventListener('dragstart', event => event.preventDefault());
  // Stop a drag ending over a programme before the touch preview or navigation runs.
  svg.addEventListener('click', (event) => {
    if (moved && event.detail > 0) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  controls.hidden = false;
}
