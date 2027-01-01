import assert from 'node:assert/strict';
import { getProgrammes, getProjects } from '../src/data/loader';
import { projectLonLat } from '../src/data/europeBaseMap';
import { zoomAtlasPins, type AtlasLayout } from '../src/data/atlasLayout';
import { layoutAtlas, resolveMapSpecs } from '../src/data/mapData';
import { markerScales, moveView } from '../src/scripts/atlasZoom';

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

// Compare screen diameters, including the viewBox magnification. A constant
// screen size would leave neighbouring illustrations too large at high zoom.
function checkMarkerSizes(place: string, mapPixels: number, scale: number) {
  assert.deepEqual(markerScales(1, mapPixels, scale), { art: 1, hit: 1, label: 1, dot: 1 });
  const fitted = 42 * mapPixels * scale;
  let previous = fitted;
  for (const zoom of [1.5, 2, 2.35, 3, 4, 5]) {
    const { art, hit, label, dot } = markerScales(zoom, mapPixels, scale);
    const pixels = mapPixels * scale * zoom;
    const diameter = 42 * pixels * art;
    assert(diameter < previous, `${place} marker did not shrink at ${zoom}×`);
    // Keep small illustrations recognisable, while freeing at least half of
    // a full-size ring's area at 300% and above.
    assert(diameter >= Math.min(fitted * 0.8, 18), `${place} shrank the artwork too far`);
    if (fitted >= 42 && zoom >= 3) assert(diameter ** 2 <= fitted ** 2 / 2, place);
    assert(art <= hit && hit <= label && label <= 1, `${place} exceeds the fitted layout`);
    assert(48 * pixels * hit >= Math.min(44, 48 * pixels) - 1e-6, `${place} shrank a tap target`);
    assert(10.6 * pixels * label >= Math.min(12, 10.6 * pixels) - 1e-6, `${place} shrank a label`);
    assert(dot > 0 && dot <= 1 && dot * mapPixels * zoom <= Math.max(1, mapPixels) + 1e-6, place);
    previous = diameter;
  }
}

for (const domain of ['transport', 'energy', 'data-centers', 'all'] as const) {
  for (const country of countries) {
    const visible = specs.filter((s) =>
      (domain === 'all' || s.domain === domain) && (country === 'all' || s.countries?.includes(country)));
    if (!visible.length) continue;
    views++;
    const layout = layoutAtlas(specs, domain, country);
    const { pins, scale, viewBox } = layout;
    const [left, top, width, height] = viewBox.split(' ').map(Number) as [number, number, number, number];
    const place = `${domain} / ${country}`;
    function inside(x: number, y: number, slug: string) {
      assert(x >= left && x <= left + width && y >= top && y <= top + height, `${place} clips ${slug}`);
    }

    assert.equal(Object.keys(pins).length, visible.length, place);
    for (const spec of visible) {
      const { slug } = spec;
      const pin = pins[slug]!;
      inside(...pin.anchor, slug);
      // The leader must end on a drawn segment, including after the country
      // filter hides branches of an international programme.
      const routes = spec.corridors.filter((seg) =>
        country === 'all' || !seg.countries || seg.countries.includes(country));
      if (routes.length) {
        const [ax, ay] = pin.anchor;
        const onRoute = routes.some(({ points }) => points.some((point, i) => {
          if (!i) return false;
          const [x, y] = projectLonLat(...points[i - 1]!);
          const [u, v] = projectLonLat(...point);
          const viaAnchor = Math.hypot(ax - x, ay - y) + Math.hypot(u - ax, v - ay);
          return Math.abs(viaAnchor - Math.hypot(u - x, v - y)) < 1e-9;
        }));
        assert(onRoute, `${place} places the ${slug} circle off its route`);
        if (country === 'all' && slug === 'east-west-rail') {
          // The closest point is between waypoints on the Cambridge leg.
          const [x, y] = projectLonLat(...spec.anchorLonLat);
          for (const point of routes.flatMap((seg) => seg.points)) {
            const [u, v] = projectLonLat(...point);
            assert(Math.hypot(x - ax, y - ay) < Math.hypot(x - u, y - v), 'East West Rail snapped to a waypoint');
          }
        }
      } else {
        assert.deepEqual(pin.anchor, spec.anchorXY ?? projectLonLat(...spec.anchorLonLat), slug);
      }
      for (const site of spec.sites ?? []) inside(...projectLonLat(site.lon, site.lat), site.label);
      const radius = 24 * scale;
      if (domain === 'energy' && country === 'all') {
        const offset = Math.hypot(pin.pinX - pin.anchor[0], pin.pinY - pin.anchor[1]);
        assert(offset <= 4 * radius, `${place} moves ${slug} more than two marker diameters from its site`);
      }
      for (const seg of routes) {
        for (const point of seg.points) inside(...projectLonLat(...point), slug);
      }
    }

    function checkPositions(positions: AtlasLayout['pins'], radius: number, labelScale: number) {
      const labels: Array<{ x: number; y: number; w: number; h: number }> = [];
      const entries = Object.entries(positions);
      for (const [slug, pin] of entries) {
        assert.deepEqual(pin.anchor, pins[slug]!.anchor, `${place} moved the site of ${slug}`);
        inside(pin.pinX - radius, pin.pinY - radius, slug);
        inside(pin.pinX + radius, pin.pinY + radius, slug);
        const x = pin.pinX + pin.x * labelScale, y = pin.pinY + pin.y * labelScale;
        const w = pin.w * labelScale, h = pin.h * labelScale;
        inside(x, y, slug);
        inside(x + w, y + h, slug);
        for (const [other, p] of entries) {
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

    const original = structuredClone(pins);
    checkPositions(pins, 24 * scale, scale);
    for (const mapWidth of [286, 356, 720, 989]) {
      const pixels = mapWidth / width;
      checkMarkerSizes(place, pixels, scale);
      // In the most crowded view, a small pinch used to swap neighbouring
      // projects in England and the North Sea by an entire tap width.
      if (domain === 'all' && country === 'all') {
        const at = (z: number) => zoomAtlasPins(layout, z, markerScales(z, pixels, scale));
        for (const z of [1.68, 2.29, 3.62, 4.46, 4.62]) {
          const before = at(z - 0.01);
          for (const [slug, pin] of Object.entries(at(z))) {
            const prior = before[slug]!;
            const shift = Math.hypot(pin.pinX - prior.pinX, pin.pinY - prior.pinY) * pixels * z;
            assert(shift < 12, `${slug} jumps ${shift}px during a pinch at ${z}×`);
          }
        }
      }
      for (const zoom of [1.01, 1.5, 2, 2.35, 3, 4, 4.62, 5]) {
        const scales = markerScales(zoom, pixels, scale);
        const positions = zoomAtlasPins(layout, zoom, scales);
        checkPositions(positions, 24 * scale * scales.hit, scale * scales.label);

        if (domain === 'transport' && (country === 'uk' || country === 'all') && zoom >= 3) {
          for (const slug of ['transpennine-route-upgrade', 'hs2', 'east-west-rail']) {
            const { pinX, pinY, anchor: [x, y] } = positions[slug]!;
            const distance = Math.hypot(pinX - x, pinY - y) * zoom * pixels;
            assert(distance < 80, `${slug} leader stretches to ${distance}px at ${zoom}×`);
            assert(distance > 21 * scale * scales.art * zoom * pixels, `${slug} covers its route`);
          }
        }
      }
    }
    assert.deepEqual(zoomAtlasPins(layout, 1, markerScales(1, 1, scale)), original, place);
  }
}

assert.equal(specs.find((s) => s.slug === 'nordic-rail-tunnels')?.corridors.length, 0);
const cables = specs.find((s) => s.slug === 'uk-europe-interconnectors')!.corridors;
assert.equal(cables.filter((s) => s.countries?.includes('germany')).length, 2);
assert.equal(cables.filter((s) => s.countries?.includes('ireland')).length, 1);
console.log(`✓ ${views} atlas views checked for marker, label and route geometry.`);
