// Geometry shared by the static overview and the browser's zoomed layouts.
// All distances are in the original SVG coordinate system.
type Centre = { pinX: number; pinY: number };
type Side = 'left' | 'right' | 'top' | 'bottom';
type LabelledPin = Centre & { slug: string; labelSide: Side; w: number };

export interface AtlasFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlacedPill {
  x: number;
  y: number;
  w: number;
  h: number;
  compactOnly: boolean;
}

/** Separate crowded emblems before placing labels. Leader lines retain the geographic anchors. */
export function separatePins(pins: Centre[], scale: number, frame: AtlasFrame, targets?: Centre[]) {
  const spacing = 51 * scale; // Two 24-unit hit areas, plus a little breathing room.
  const inset = spacing / 2;
  const clampX = (x: number) => Math.max(frame.x + inset, Math.min(frame.x + frame.width - inset, x));
  const clampY = (y: number) => Math.max(frame.y + inset, Math.min(frame.y + frame.height - inset, y));
  // Move from the fitted centres in small steps so neighbours can make room.
  // Then let separation alone finish the layout so the hit areas remain disjoint.
  const goals = targets ?? pins.map(({ pinX, pinY }) => ({ pinX, pinY }));
  const pull = pins.map(() => targets ? 0.2 : 0.15);
  const pullPasses = 20;
  for (let pass = 0; pass < pullPasses + 40; pass++) {
    if (pass < pullPasses) {
      for (const [i, pin] of pins.entries()) {
        pin.pinX += (goals[i]!.pinX - pin.pinX) * pull[i]!;
        pin.pinY += (goals[i]!.pinY - pin.pinY) * pull[i]!;
      }
    }
    let moved = false;
    for (let i = 0; i < pins.length; i++) {
      const a = pins[i]!;
      for (let j = i + 1; j < pins.length; j++) {
        const b = pins[j]!;
        const dx = b.pinX - a.pinX;
        const dy = b.pinY - a.pinY;
        if (Math.abs(dx) >= spacing || Math.abs(dy) >= spacing) continue;
        const distance = Math.hypot(dx, dy);
        if (distance >= spacing - 0.1) continue;
        const shift = (spacing - distance) / 2;
        const x = distance ? shift * dx / distance : shift;
        const y = distance ? shift * dy / distance : 0;
        a.pinX = clampX(a.pinX - x);
        a.pinY = clampY(a.pinY - y);
        b.pinX = clampX(b.pinX + x);
        b.pinY = clampY(b.pinY + y);
        // Ease off in crowded clusters. Otherwise a tiny pinch can make
        // neighbouring pins push past each other and swap sides.
        if (targets) {
          const damping = 1 - shift / spacing;
          pull[i] *= damping;
          pull[j] *= damping;
        }
        moved = true;
      }
    }
    if (!moved && (!targets || pass + 1 >= pullPasses)) break;
  }
}

/**
 * Place labels after the emblems have stopped moving.
 * Try the preferred side first. If all four sides are occupied, show the
 * label only while the programme is active.
 */
export function layoutAtlasPills(specs: LabelledPin[], pinScale: number, frame: AtlasFrame): Map<string, PlacedPill> {
  const placedBoxes: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const result = new Map<string, PlacedPill>();
  const pad = 3 * pinScale;

  // Reserve circular emblem footprints scaled to the active map zoom
  const emblemR = 23 * pinScale;
  const emblems = specs.map((s) => ({
    slug: s.slug,
    x1: s.pinX - emblemR,
    y1: s.pinY - emblemR,
    x2: s.pinX + emblemR,
    y2: s.pinY + emblemR,
  }));

  function overlaps(a: { x1: number; y1: number; x2: number; y2: number }, b: { x1: number; y1: number; x2: number; y2: number }) {
    return !(a.x2 + pad <= b.x1 || a.x1 - pad >= b.x2 || a.y2 + pad <= b.y1 || a.y1 - pad >= b.y2);
  }

  function candidateRect(spec: LabelledPin, side: Side, pillW: number, pillH: number) {
    let x = 0;
    let y = -11;
    if (side === 'right') {
      x = 26;
      y = -11;
    } else if (side === 'left') {
      x = -(26 + pillW);
      y = -11;
    } else if (side === 'top') {
      x = -pillW / 2;
      y = -48;
    } else {
      x = -pillW / 2;
      y = 26;
    }
    return {
      x,
      y,
      abs: {
        x1: spec.pinX + x * pinScale,
        y1: spec.pinY + y * pinScale,
        x2: spec.pinX + (x + pillW) * pinScale,
        y2: spec.pinY + (y + pillH) * pinScale,
      },
    };
  }

  for (const spec of specs) {
    const pillW = spec.w;
    const pillH = 22;
    const sides: Side[] = [
      spec.labelSide,
      ...(['right', 'left', 'top', 'bottom'] as const).filter((s) => s !== spec.labelSide),
    ];

    let chosen: PlacedPill | null = null;
    let fallback: PlacedPill | null = null;
    for (const side of sides) {
      const cand = candidateRect(spec, side, pillW, pillH);
      const inBounds =
        cand.abs.x1 >= frame.x + pad &&
        cand.abs.x2 <= frame.x + frame.width - pad &&
        cand.abs.y1 >= frame.y + pad &&
        cand.abs.y2 <= frame.y + frame.height - pad;
      if (!inBounds) continue;
      fallback ??= { x: cand.x, y: cand.y, w: pillW, h: pillH, compactOnly: true };

      const hitsPill = placedBoxes.some((b) => overlaps(cand.abs, b));
      const hitsEmblem = emblems.some((e) => e.slug !== spec.slug && overlaps(cand.abs, e));
      if (!hitsPill && !hitsEmblem) {
        placedBoxes.push(cand.abs);
        chosen = { x: cand.x, y: cand.y, w: pillW, h: pillH, compactOnly: false };
        break;
      }
    }

    result.set(spec.slug, chosen ?? fallback ?? {
      x: -pillW / 2, y: 26, w: pillW, h: pillH, compactOnly: true,
    });
  }

  return result;
}

export interface AtlasLayout {
  viewBox: string;
  scale: number;
  pins: Record<string, Centre & PlacedPill & { anchor: [number, number]; route: boolean }>;
}

/** Recompute from the original layout, never from a previous pan or zoom. */
export function zoomAtlasPins(layout: AtlasLayout, zoom: number, scales: { hit: number; label: number }): AtlasLayout['pins'] {
  if (zoom === 1) return layout.pins;
  const [x, y, width, height] = layout.viewBox.split(' ').map(Number);
  const frame = { x, y, width, height };
  const hitScale = layout.scale * scales.hit;
  const pins = Object.entries(layout.pins).map(([slug, pin]) => {
    // Start with the side that worked in the overview.
    const labelSide: Side = pin.x > 0 ? 'right' : pin.x + pin.w < 0 ? 'left' : pin.y > 0 ? 'bottom' : 'top';
    return { ...pin, slug, labelSide };
  });
  const targets = pins.map(({ pinX, pinY, anchor: [ax, ay], route }) => {
    const dx = pinX - ax, dy = pinY - ay;
    const distance = Math.hypot(dx, dy);
    // Pull towards the site faster than the view magnifies. For a route,
    // leave room for the 24-unit target radius, the route and nearby stops.
    const gap = route ? Math.min(distance / zoom, 60 * hitScale) : 0;
    const fraction = Math.max(1 / zoom ** 3, gap / (distance || 1));
    return { pinX: ax + dx * fraction, pinY: ay + dy * fraction };
  });
  separatePins(pins, hitScale, frame, targets);
  const labels = layoutAtlasPills(pins, layout.scale * scales.label, frame);
  return Object.fromEntries(pins.map((pin) => [pin.slug, { ...pin, ...labels.get(pin.slug)! }]));
}
