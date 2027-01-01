import assert from 'node:assert/strict';
import { getProgrammes, getProjects } from '../src/data/loader';
import { projectLonLat } from '../src/data/europeBaseMap';
import { layoutAtlas, resolveMapSpecs } from '../src/data/mapData';
import { moveView } from '../src/scripts/atlasZoom';

// From the fitted view, zoom in at a point, then drag it down and left.
const fitted = { x: 0, y: 0, zoom: 1 };
const point = { x: 0.75, y: 0.25 };
const closer = moveView(fitted, 2, point);
assert.deepEqual(closer, { x: 0.375, y: 0.125, zoom: 2 });
const dragged = moveView(closer, 2, point, { x: 0.5, y: 0.5 });
assert.deepEqual(dragged, { x: 0.5, y: 0, zoom: 2 });

// Pinching moves the midpoint and changes the zoom in the same gesture.
const pinched = moveView(closer, 4, point, { x: 0.25, y: 0.75 });
assert.equal(pinched.x + 0.25 / pinched.zoom, point.x);
assert.equal(pinched.y + 0.75 / pinched.zoom, point.y);
assert.deepEqual(moveView(pinched, 0.6), fitted);
assert.deepEqual(moveView(pinched, 1.001), fitted);
assert.deepEqual(moveView(fitted, 8), { x: 0.4, y: 0.4, zoom: 5 });
for (const zoom of [1.5, 2, 3, 4, 5]) {
  const edge = 1 - 1 / zoom;
  const start = { x: 0.5, y: 0.5 };
  assert.deepEqual(moveView(closer, zoom, start, { x: 10, y: -10 }), { x: 0, y: edge, zoom });
  assert.deepEqual(moveView(closer, zoom, start, { x: -10, y: 10 }), { x: edge, y: 0, zoom });
}

const specs = resolveMapSpecs(getProgrammes());
const nuclear = new Set(getProjects().filter((p) => p.type === 'nuclear').map((p) => p.primaryProgramme));
assert(nuclear.has('hinkley-point-c'));
for (const slug of nuclear) {
  const site = specs.find((s) => s.slug === slug);
  assert.equal(site?.domain, 'energy', slug);
  assert.equal(site?.illustration, 'nuclear', slug);
  assert.equal(site?.corridors.length, 0, slug);
}
const countries = new Set(['all', ...specs.flatMap((s) => s.countries ?? [])]);
let views = 0;

for (const domain of ['transport', 'energy', 'data-centers', 'all'] as const) {
  for (const country of countries) {
    const visible = specs.filter((s) =>
      (domain === 'all' || s.domain === domain) && (country === 'all' || s.countries?.includes(country)));
    if (!visible.length) continue;
    views++;
    const { pins, scale, viewBox } = layoutAtlas(specs, domain, country);
    const [left, top, width, height] = viewBox.split(' ').map(Number) as [number, number, number, number];
    const place = `${domain} / ${country}`;
    const labels: Array<{ x: number; y: number; w: number; h: number }> = [];
    function inside(x: number, y: number, slug: string) {
      assert(x >= left && x <= left + width && y >= top && y <= top + height, `${place} clips ${slug}`);
    }

    assert.equal(Object.keys(pins).length, visible.length, place);
    for (const spec of visible) {
      const { slug } = spec;
      const pin = pins[slug]!;
      inside(...pin.anchor, slug);
      for (const site of spec.sites ?? []) inside(...projectLonLat(site.lon, site.lat), site.label);
      const radius = 24 * scale;
      if (domain === 'energy' && country === 'all') {
        const offset = Math.hypot(pin.pinX - pin.anchor[0], pin.pinY - pin.anchor[1]);
        assert(offset <= 4 * radius, `${place} moves ${slug} more than two marker diameters from its site`);
      }
      inside(pin.pinX - radius, pin.pinY - radius, slug);
      inside(pin.pinX + radius, pin.pinY + radius, slug);
      for (const seg of spec.corridors) {
        if (country !== 'all' && seg.countries && !seg.countries.includes(country)) continue;
        for (const point of seg.points) inside(...projectLonLat(...point), slug);
      }

      const x = pin.pinX + pin.x * scale, y = pin.pinY + pin.y * scale;
      const w = pin.w * scale, h = pin.h * scale;
      inside(x, y, slug);
      inside(x + w, y + h, slug);
      for (const [other, p] of Object.entries(pins)) {
        if (slug === other) continue;
        const reason = `${place} overlaps ${slug} and ${other}`;
        assert(Math.hypot(pin.pinX - p.pinX, pin.pinY - p.pinY) >= 2 * radius, reason);
        if (!pin.compactOnly) {
          const dx = Math.max(x - p.pinX, 0, p.pinX - x - w);
          const dy = Math.max(y - p.pinY, 0, p.pinY - y - h);
          assert(Math.hypot(dx, dy) >= radius, reason);
        }
      }
      if (pin.compactOnly) continue;
      for (const p of labels) {
        assert(x + w <= p.x || p.x + p.w <= x || y + h <= p.y || p.y + p.h <= y,
          `${place} overlaps the label for ${slug}`);
      }
      labels.push({ x, y, w, h });
    }
  }
}

assert.equal(specs.find((s) => s.slug === 'nordic-rail-tunnels')?.corridors.length, 0);
const cables = specs.find((s) => s.slug === 'uk-europe-interconnectors')!.corridors;
assert.equal(cables.filter((s) => s.countries?.includes('germany')).length, 2);
assert.equal(cables.filter((s) => s.countries?.includes('ireland')).length, 1);
console.log(`✓ ${views} atlas views checked for marker, label and route geometry.`);
