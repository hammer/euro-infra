import { MAP_VIEWBOX, projectLonLat } from './europeBaseMap';
import type { LoadedProgramme } from './loader';
import { getSectorDomain, type InfraDomain } from '../utils';

export interface CorridorSegment {
  points: Array<[number, number]>; // [lon, lat] pairs
  tunnel?: boolean; // dashed line for major tunnels / undersea crossings
  countries?: string[]; // Restrict a branch of a multi-link programme to the countries it serves.
}

export interface CityDot {
  label: string;
  lon: number;
  lat: number;
  dx?: number;
  dy?: number;
  anchor?: 'start' | 'middle' | 'end';
}

export type AtlasRegion = 'uk' | 'west' | 'alps-italy' | 'iberia' | 'north' | 'southeast';

export const ATLAS_REGIONS: Array<{ id: 'all' | AtlasRegion; label: string }> = [
  { id: 'all', label: 'All Europe' },
  { id: 'uk', label: 'UK' },
  { id: 'west', label: 'West & Central Europe' },
  { id: 'alps-italy', label: 'Alps & Italy' },
  { id: 'iberia', label: 'Iberia' },
  { id: 'north', label: 'Nordics & Baltics' },
  { id: 'southeast', label: 'Balkans & SE' },
];

export type IllustrationKey =
  | 'hs2'
  | 'east-west-rail'
  | 'transpennine-route-upgrade'
  | 'grand-paris-express'
  | 'paris-barcelona-hsl'
  | 'basque-y'
  | 'iberian-corridors'
  | 'turin-lyon'
  | 'alpine-base-tunnels'
  | 'italy-pnrr-hsl'
  | 'germany-rail-svik'
  | 'fehmarnbelt-tunnel'
  | 'nordic-rail-tunnels'
  | 'rail-baltica'
  | 'western-balkans-eastern-mediterranean'
  | 'nuclear'
  | 'gas-ccs'
  | 'onshore-wind'
  | 'offshore-wind'
  | 'solar'
  | 'battery-storage'
  | 'pumped-hydro'
  | 'hvdc-subsea'
  | 'grid-400kv'
  | 'interconnector'
  | 'ai-campus'
  | 'hyperscale-dc'
  | 'supercomputer'
  | `sector:${string}`;

export interface ProgrammeMapSpec {
  slug: string;
  shortName: string;
  subtitle: string;
  regionGroup: AtlasRegion;
  sector?: string;
  domain?: InfraDomain;
  countries?: string[];
  accent: string;
  accentSoft: string;
  illustration: IllustrationKey;
  /** Center of the circular illustrated emblem in 1040x680 SVG coordinates */
  pinX: number;
  pinY: number;
  /** Direction to place the compact desktop pill label relative to the circular emblem */
  labelSide: 'left' | 'right' | 'top' | 'bottom';
  /** Geographic anchor [lon, lat] that the subtle leader tick points to */
  anchorLonLat: [number, number];
  /** Optional explicit SVG anchor [x, y] for inset territories such as Iceland */
  anchorXY?: [number, number];
  corridors: CorridorSegment[];
  sites?: Array<{ label: string; lon: number; lat: number }>;
  cities: CityDot[];
}

export const PROGRAMME_MAP_SPECS: ProgrammeMapSpec[] = [
  {
    slug: 'transpennine-route-upgrade',
    shortName: 'Transpennine',
    subtitle: 'Manchester–Leeds–York',
    regionGroup: 'uk',
    accent: '#0f766e',
    accentSoft: '#ccfbf1',
    illustration: 'transpennine-route-upgrade',
    pinX: 298,
    pinY: 204,
    labelSide: 'left',
    anchorLonLat: [-2.02, 53.58],
    corridors: [
      { points: [[-2.24, 53.48], [-2.02, 53.56]] },
      { points: [[-2.02, 53.56], [-1.79, 53.65]], tunnel: true },
      { points: [[-1.79, 53.65], [-1.55, 53.80], [-1.09, 53.96]] },
    ],
    cities: [
      { label: 'Manchester', lon: -2.24, lat: 53.48, dx: -7, dy: 4, anchor: 'end' },
      { label: 'York', lon: -1.09, lat: 53.96, dx: 6, dy: -3, anchor: 'start' },
    ],
  },
  {
    slug: 'hs2',
    shortName: 'HS2 Phase 1',
    subtitle: 'London–Birmingham',
    regionGroup: 'uk',
    accent: '#1d4ed8',
    accentSoft: '#dbeafe',
    illustration: 'hs2',
    pinX: 298,
    pinY: 282,
    labelSide: 'left',
    anchorLonLat: [-1.42, 52.12],
    corridors: [
      {
        points: [
          [-0.13, 51.51],
          [-0.55, 51.65],
          [-1.02, 51.92],
          [-1.89, 52.49],
        ],
      },
    ],
    cities: [
      { label: 'London', lon: -0.13, lat: 51.51, dx: 7, dy: 10, anchor: 'start' },
    ],
  },
  {
    slug: 'east-west-rail',
    shortName: 'East West Rail',
    subtitle: 'Oxford–Cambridge',
    regionGroup: 'uk',
    accent: '#7c3aed',
    accentSoft: '#ede9fe',
    illustration: 'east-west-rail',
    pinX: 438,
    pinY: 248,
    labelSide: 'top',
    anchorLonLat: [-0.35, 52.08],
    corridors: [
      {
        points: [
          [-1.26, 51.75],
          [-0.75, 52.00],
          [-0.47, 52.14],
          [0.12, 52.21],
        ],
      },
    ],
    cities: [
      { label: 'Cambridge', lon: 0.12, lat: 52.21, dx: 7, dy: 2, anchor: 'start' },
    ],
  },
  {
    slug: 'grand-paris-express',
    shortName: 'Grand Paris Express',
    subtitle: '200 km Orbital Metro',
    regionGroup: 'west',
    accent: '#0369a1',
    accentSoft: '#e0f2fe',
    illustration: 'grand-paris-express',
    pinX: 344,
    pinY: 366,
    labelSide: 'left',
    anchorLonLat: [2.35, 48.86],
    corridors: [
      // Stylized orbital ring around Paris
      {
        points: [
          [2.05, 48.92],
          [2.35, 49.02],
          [2.65, 48.92],
          [2.60, 48.74],
          [2.28, 48.70],
          [2.05, 48.80],
          [2.05, 48.92],
        ],
        tunnel: true,
      },
    ],
    cities: [
      { label: 'Paris', lon: 2.35, lat: 48.86, dx: 11, dy: -5, anchor: 'start' },
    ],
  },
  {
    slug: 'basque-y',
    shortName: 'Basque Y',
    subtitle: 'Bilbao · Vitoria · Donostia',
    regionGroup: 'iberia',
    accent: '#dc2626',
    accentSoft: '#fee2e2',
    illustration: 'basque-y',
    pinX: 256,
    pinY: 468,
    labelSide: 'left',
    anchorLonLat: [-2.68, 43.18],
    corridors: [
      { points: [[-3.70, 42.34], [-2.67, 42.85], [-2.42, 43.12]] },
      { points: [[-2.42, 43.12], [-2.94, 43.26]] },
      { points: [[-2.42, 43.12], [-1.98, 43.32], [-1.79, 43.34]] },
    ],
    cities: [
      { label: 'Bilbao', lon: -2.94, lat: 43.26, dx: -7, dy: 5, anchor: 'end' },
    ],
  },
  {
    slug: 'iberian-corridors',
    shortName: 'Iberian Corridors',
    subtitle: 'Lisbon–Madrid & Med Coast',
    regionGroup: 'iberia',
    accent: '#ea580c',
    accentSoft: '#ffedd5',
    illustration: 'iberian-corridors',
    pinX: 214,
    pinY: 622,
    labelSide: 'left',
    anchorLonLat: [-6.97, 38.88],
    corridors: [
      // Lisbon – Évora – Elvas – Badajoz – Madrid
      {
        points: [
          [-9.14, 38.72], // Lisbon
          [-7.91, 38.57], // Évora
          [-7.16, 38.88], // Elvas / Badajoz
          [-6.37, 39.47], // Cáceres
          [-3.70, 40.42], // Madrid
        ],
      },
      // Corredor Mediterráneo: Barcelona – Valencia – Murcia – Almería
      {
        points: [
          [2.17, 41.39], // Barcelona
          [1.24, 41.12], // Tarragona
          [-0.05, 39.99], // Castellón
          [-0.38, 39.47], // Valencia
          [-1.13, 37.99], // Murcia
          [-2.46, 36.84], // Almería
        ],
      },
    ],
    cities: [
      { label: 'Lisbon', lon: -9.14, lat: 38.72, dx: -7, dy: -2, anchor: 'end' },
      { label: 'Madrid', lon: -3.70, lat: 40.42, dx: 0, dy: -8, anchor: 'middle' },
      { label: 'Valencia', lon: -0.38, lat: 39.47, dx: 7, dy: 4, anchor: 'start' },
    ],
  },
  {
    slug: 'paris-barcelona-hsl',
    shortName: 'Paris–Barcelona',
    subtitle: 'LNMP · LGV+ · La Sagrera',
    regionGroup: 'west',
    accent: '#be185d',
    accentSoft: '#fce7f3',
    illustration: 'paris-barcelona-hsl',
    pinX: 416,
    pinY: 616,
    labelSide: 'bottom',
    anchorLonLat: [3.22, 43.34],
    corridors: [
      { points: [[2.35, 48.86], [4.84, 45.76], [3.88, 43.61]] },
      { points: [[3.88, 43.61], [3.22, 43.34], [2.90, 42.69]], tunnel: true },
      { points: [[2.90, 42.69], [2.86, 42.46], [2.17, 41.39]] },
    ],
    cities: [
      { label: 'Barcelona', lon: 2.17, lat: 41.39, dx: 7, dy: 4, anchor: 'start' },
    ],
  },
  {
    slug: 'turin-lyon',
    shortName: 'Turin–Lyon (TELT)',
    subtitle: "57.5 km Mont d'Ambin",
    regionGroup: 'alps-italy',
    accent: '#4f46e5',
    accentSoft: '#e0e7ff',
    illustration: 'turin-lyon',
    pinX: 492,
    pinY: 526,
    labelSide: 'bottom',
    anchorLonLat: [6.75, 45.16],
    corridors: [
      { points: [[4.84, 45.76], [5.92, 45.56], [6.35, 45.28]] },
      { points: [[6.35, 45.28], [7.05, 45.14]], tunnel: true },
      { points: [[7.05, 45.14], [7.69, 45.07]] },
    ],
    cities: [
      { label: 'Lyon', lon: 4.84, lat: 45.76, dx: -7, dy: 2, anchor: 'end' },
    ],
  },
  {
    slug: 'italy-pnrr-hsl',
    shortName: 'Italy PNRR HSL',
    subtitle: 'Terzo Valico · Milan–Venice · Naples–Bari',
    regionGroup: 'alps-italy',
    accent: '#15803d',
    accentSoft: '#dcfce7',
    illustration: 'italy-pnrr-hsl',
    pinX: 702,
    pinY: 562,
    labelSide: 'right',
    anchorLonLat: [15.60, 41.00],
    corridors: [
      // Terzo Valico: Genoa – Milan
      { points: [[8.94, 44.41], [8.87, 44.89]], tunnel: true },
      { points: [[8.87, 44.89], [9.19, 45.46]] },
      // Milan – Brescia – Verona – Venice
      { points: [[9.19, 45.46], [10.21, 45.54], [10.99, 45.44], [12.32, 45.44]] },
      // Naples – Bari
      { points: [[14.27, 40.85], [15.10, 41.15], [16.87, 41.12]] },
      // Sicily: Palermo – Catania – Messina
      { points: [[13.36, 38.12], [15.09, 37.50], [15.55, 38.19]] },
    ],
    cities: [
      { label: 'Milan', lon: 9.19, lat: 45.46, dx: -6, dy: -6, anchor: 'end' },
      { label: 'Venice', lon: 12.32, lat: 45.44, dx: 7, dy: 4, anchor: 'start' },
      { label: 'Naples', lon: 14.27, lat: 40.85, dx: -7, dy: 4, anchor: 'end' },
      { label: 'Bari', lon: 16.87, lat: 41.12, dx: 6, dy: -5, anchor: 'start' },
    ],
  },
  {
    slug: 'alpine-base-tunnels',
    shortName: 'Alpine Base Tunnels',
    subtitle: 'Brenner · Semmering · Koralm',
    regionGroup: 'alps-italy',
    accent: '#0891b2',
    accentSoft: '#cffafe',
    illustration: 'alpine-base-tunnels',
    pinX: 706,
    pinY: 422,
    labelSide: 'right',
    anchorLonLat: [15.72, 47.62],
    corridors: [
      // Brenner Base Tunnel (Innsbruck – Fortezza – Verona)
      { points: [[11.40, 47.27], [11.61, 46.79]], tunnel: true },
      { points: [[11.61, 46.79], [10.99, 45.44]] },
      // Semmering Base Tunnel + Koralm Railway (Vienna – Graz – Klagenfurt)
      { points: [[16.37, 48.21], [15.85, 47.65]] },
      { points: [[15.85, 47.65], [15.67, 47.60]], tunnel: true },
      { points: [[15.67, 47.60], [15.44, 47.07]] },
      { points: [[15.44, 47.07], [14.31, 46.62]], tunnel: true },
    ],
    cities: [
      { label: 'Vienna', lon: 16.37, lat: 48.21, dx: 7, dy: -2, anchor: 'start' },
    ],
  },
  {
    slug: 'germany-rail-svik',
    shortName: 'Germany SVIK Rail',
    subtitle: '10 Federal Megaprojects',
    regionGroup: 'west',
    accent: '#d97706',
    accentSoft: '#fef3c7',
    illustration: 'germany-rail-svik',
    pinX: 696,
    pinY: 310,
    labelSide: 'right',
    anchorLonLat: [13.74, 51.05],
    corridors: [
      { points: [[9.99, 53.55], [13.41, 52.52]] },
      { points: [[8.68, 50.11], [8.47, 49.49], [8.40, 49.01], [7.59, 47.56]] },
      { points: [[8.47, 49.49], [9.18, 48.78], [11.58, 48.14]] },
      { points: [[11.58, 48.14], [11.40, 47.27]], tunnel: true },
      { points: [[13.41, 52.52], [13.74, 51.05]] },
      { points: [[13.74, 51.05], [14.44, 50.08]], tunnel: true },
    ],
    cities: [
      { label: 'Berlin', lon: 13.41, lat: 52.52, dx: 7, dy: -2, anchor: 'start' },
      { label: 'Frankfurt', lon: 8.68, lat: 50.11, dx: -7, dy: 2, anchor: 'end' },
      { label: 'Munich', lon: 11.58, lat: 48.14, dx: 7, dy: 3, anchor: 'start' },
    ],
  },
  {
    slug: 'fehmarnbelt-tunnel',
    shortName: 'Fehmarnbelt Link',
    subtitle: 'Copenhagen–Hamburg',
    regionGroup: 'north',
    accent: '#0284c7',
    accentSoft: '#e0f2fe',
    illustration: 'fehmarnbelt-tunnel',
    pinX: 486,
    pinY: 162,
    labelSide: 'left',
    anchorLonLat: [11.27, 54.57],
    corridors: [
      { points: [[12.57, 55.68], [11.79, 55.44], [11.35, 54.66]] },
      { points: [[11.35, 54.66], [11.21, 54.49]], tunnel: true },
      { points: [[11.21, 54.49], [10.69, 53.87], [9.99, 53.55]] },
    ],
    cities: [
      { label: 'Copenhagen', lon: 12.57, lat: 55.68, dx: 7, dy: 2, anchor: 'start' },
      { label: 'Hamburg', lon: 9.99, lat: 53.55, dx: -7, dy: 4, anchor: 'end' },
    ],
  },
  {
    slug: 'nordic-rail-tunnels',
    shortName: 'Nordic Tunnels',
    subtitle: 'Gothenburg · Stockholm · Oslo',
    regionGroup: 'north',
    accent: '#4338ca',
    accentSoft: '#e0e7ff',
    illustration: 'nordic-rail-tunnels',
    pinX: 576,
    pinY: 60,
    labelSide: 'left',
    anchorLonLat: [11.97, 57.71],
    // These are separate urban tunnel projects in each city.
    corridors: [],
    cities: [
      { label: 'Oslo', lon: 10.75, lat: 59.91, dx: -7, dy: 2, anchor: 'end' },
      { label: 'Gothenburg', lon: 11.97, lat: 57.71, dx: 7, dy: 4, anchor: 'start' },
      { label: 'Stockholm', lon: 18.07, lat: 59.33, dx: 7, dy: -4, anchor: 'start' },
    ],
  },
  {
    slug: 'rail-baltica',
    shortName: 'Rail Baltica',
    subtitle: 'Tallinn–Riga–Kaunas',
    regionGroup: 'north',
    accent: '#059669',
    accentSoft: '#d1fae5',
    illustration: 'rail-baltica',
    pinX: 786,
    pinY: 158,
    labelSide: 'right',
    anchorLonLat: [24.20, 56.95],
    corridors: [
      {
        points: [
          [24.75, 59.44],
          [24.50, 58.39],
          [24.11, 56.95],
          [24.36, 55.73],
          [23.90, 54.90],
          [23.22, 54.18],
        ],
      },
      { points: [[23.90, 54.90], [25.28, 54.69]] },
    ],
    cities: [
      { label: 'Tallinn', lon: 24.75, lat: 59.44, dx: -7, dy: 2, anchor: 'end' },
      { label: 'Riga', lon: 24.11, lat: 56.95, dx: -7, dy: 3, anchor: 'end' },
      { label: 'Vilnius', lon: 25.28, lat: 54.69, dx: 7, dy: 4, anchor: 'start' },
    ],
  },
  {
    slug: 'western-balkans-eastern-mediterranean',
    shortName: 'WB–East Med Rail',
    subtitle: 'Budapest–Belgrade–Skopje–Piraeus',
    regionGroup: 'southeast',
    accent: '#be123c',
    accentSoft: '#ffe4e6',
    illustration: 'western-balkans-eastern-mediterranean',
    pinX: 842,
    pinY: 492,
    labelSide: 'right',
    anchorLonLat: [21.90, 43.32],
    corridors: [
      // Vienna–Budapest connecting link into Budapest–Belgrade–Niš
      {
        points: [
          [16.37, 48.21], // Vienna
          [19.04, 47.50], // Budapest
          [19.67, 46.10], // Subotica / Kelebia
          [19.83, 45.27], // Novi Sad
          [20.46, 44.82], // Belgrade
          [21.90, 43.32], // Niš
        ],
      },
      // Niš–Skopje–Thessaloniki–Athens–Piraeus southern spine
      {
        points: [
          [21.90, 43.32], // Niš
          [21.43, 42.00], // Skopje
          [22.94, 40.64], // Thessaloniki
          [22.42, 39.64], // Larissa
          [23.73, 37.98], // Athens
          [23.65, 37.94], // Piraeus
        ],
      },
    ],
    cities: [
      { label: 'Budapest', lon: 19.04, lat: 47.50, dx: 6, dy: -6, anchor: 'start' },
      { label: 'Belgrade', lon: 20.46, lat: 44.82, dx: -7, dy: 4, anchor: 'end' },
      { label: 'Skopje', lon: 21.43, lat: 42.00, dx: -7, dy: 4, anchor: 'end' },
      { label: 'Thessaloniki', lon: 22.94, lat: 40.64, dx: 7, dy: 2, anchor: 'start' },
      { label: 'Athens', lon: 23.73, lat: 37.98, dx: 7, dy: 5, anchor: 'start' },
    ],
  },
];

export function corridorToPath(points: Array<[number, number]>): string {
  return points
    .map(([lon, lat], i) => {
      const [x, y] = projectLonLat(lon, lat);
      return `${i === 0 ? 'M' : 'L'}${x},${y}`;
    })
    .join(' ');
}

function atlasAnchor(spec: ProgrammeMapSpec): [number, number] {
  return spec.anchorXY ?? projectLonLat(...spec.anchorLonLat);
}

export const MOUNTAIN_RANGES: Array<{ label: string; peaks: Array<[number, number]>; labelLonLat: [number, number] }> = [
  {
    label: 'ALPS',
    peaks: [
      [6.8, 45.9],
      [7.9, 46.3],
      [9.2, 46.6],
      [10.6, 46.9],
      [12.0, 47.0],
    ],
    labelLonLat: [9.3, 46.15],
  },
  {
    label: 'PYRENEES',
    peaks: [
      [-1.0, 42.9],
      [0.2, 42.7],
      [1.4, 42.6],
    ],
    labelLonLat: [0.3, 42.1],
  },
  {
    label: 'APENNINES',
    peaks: [
      [10.6, 44.1],
      [12.2, 43.3],
      [13.7, 42.3],
    ],
    labelLonLat: [12.3, 42.9],
  },
];

export const SEA_LABELS: Array<{ label: string; lon: number; lat: number }> = [
  { label: 'NORTH SEA', lon: 3.4, lat: 56.8 },
  { label: 'BALTIC SEA', lon: 19.2, lat: 55.6 },
  { label: 'MEDITERRANEAN', lon: 11.2, lat: 40.2 },
];

const SECTOR_ACCENTS: Record<string, { accent: string; soft: string }> = {
  rail: { accent: '#1d4ed8', soft: '#dbeafe' },
  transit: { accent: '#0369a1', soft: '#e0f2fe' },
  'bridge-tunnel': { accent: '#0891b2', soft: '#cffafe' },
  energy: { accent: '#b45309', soft: '#fef3c7' },
  grid: { accent: '#ca8a04', soft: '#fef9c3' },
  'data-centers': { accent: '#6d28d9', soft: '#ede9fe' },
  supercomputing: { accent: '#be185d', soft: '#fce7f3' },
  water: { accent: '#0284c7', soft: '#e0f2fe' },
  'port-airport': { accent: '#0f766e', soft: '#ccfbf1' },
  digital: { accent: '#7c3aed', soft: '#ede9fe' },
};

function inferAtlasRegion(prog: LoadedProgramme): AtlasRegion {
  const cs = new Set(prog.countries);
  if (cs.has('uk') || cs.has('ireland')) return 'uk';
  if (cs.has('spain') || cs.has('portugal')) return 'iberia';
  if (
    cs.has('hungary') ||
    cs.has('serbia') ||
    cs.has('north-macedonia') ||
    cs.has('greece') ||
    cs.has('bulgaria') ||
    cs.has('romania') ||
    cs.has('croatia')
  ) {
    return 'southeast';
  }
  if (cs.has('italy') || cs.has('switzerland') || cs.has('austria') || cs.has('slovenia')) return 'alps-italy';
  if (
    cs.has('denmark') ||
    cs.has('sweden') ||
    cs.has('norway') ||
    cs.has('finland') ||
    cs.has('iceland') ||
    cs.has('estonia') ||
    cs.has('latvia') ||
    cs.has('lithuania')
  ) {
    return 'north';
  }
  return 'west';
}

/**
 * Resolve map specs for all programmes:
 * 1. Uses curated flagship overrides from PROGRAMME_MAP_SPECS when present.
 * 2. Automatically generates a data-driven map pin & sector glyph for any programme defining `map:` in YAML.
 */
export function resolveMapSpecs(programmes: LoadedProgramme[]): ProgrammeMapSpec[] {
  const overrideMap = new Map(PROGRAMME_MAP_SPECS.map((s) => [s.slug, s]));
  const resolved: ProgrammeMapSpec[] = [];

  for (const spec of PROGRAMME_MAP_SPECS) {
    const prog = programmes.find((p) => p.slug === spec.slug);
    if (prog) {
      resolved.push({
        ...spec,
        sector: prog.sector,
        domain: getSectorDomain(prog.sector),
        countries: prog.countries,
      });
    }
  }

  for (const prog of programmes) {
    if (overrideMap.has(prog.slug) || !prog.map) continue;
    const isIcelandInset = prog.countries.length === 1 && prog.countries[0] === 'iceland';
    const [px, py] = isIcelandInset ? [98, 70] : projectLonLat(prog.map.lon, prog.map.lat);
    const palette = SECTOR_ACCENTS[prog.sector] ?? SECTOR_ACCENTS.rail!;
    const cleanName = prog.map.short_name ?? prog.name.replace(/\s*\([^)]*\)\s*/g, '').slice(0, 22);
    resolved.push({
      slug: prog.slug,
      shortName: cleanName,
      subtitle: prog.map.subtitle ?? prog.capacity_label ?? prog.target_opening ?? prog.sector,
      regionGroup: inferAtlasRegion(prog),
      sector: prog.sector,
      domain: getSectorDomain(prog.sector),
      countries: prog.countries,
      accent: prog.map.accent ?? palette.accent,
      accentSoft: palette.soft,
      illustration: (prog.map.illustration as IllustrationKey) ?? (`sector:${prog.sector}` as IllustrationKey),
      pinX: Math.round(Math.max(40, Math.min(MAP_VIEWBOX.width - 40, px))),
      pinY: Math.round(Math.max(40, Math.min(MAP_VIEWBOX.height - 40, py))),
      labelSide: prog.map.label_side ?? (isIcelandInset ? 'right' : px > MAP_VIEWBOX.width * 0.62 ? 'left' : 'right'),
      anchorLonLat: [prog.map.lon, prog.map.lat],
      anchorXY: isIcelandInset ? [64, 83] : undefined,
      corridors: prog.map.corridors ?? [],
      sites: prog.map.sites ?? [],
      cities: [],
    });
  }

  return resolved;
}

/**
 * Aspect-ratio-preserving SVG viewBox framing for single-country isolation zoom.
 * Keeps the exact 1040:680 ratio so the map frame height stays stable during zoom.
 */
const COUNTRY_GEO_BOUNDS: Record<string, [number, number, number, number]> = {
  // [minLon, maxLon, minLat, maxLat]
  uk: [-9.0, 7.2, 49.6, 60.8],
  france: [-5.5, 9.2, 41.2, 51.4],
  germany: [4.5, 16.2, 46.8, 55.6],
  spain: [-10.0, 5.0, 35.8, 44.4],
  portugal: [-10.2, -3.5, 36.5, 42.6],
  italy: [5.8, 19.2, 36.4, 47.4],
  austria: [8.8, 17.8, 45.8, 49.6],
  switzerland: [5.4, 11.2, 45.4, 48.2],
  denmark: [6.8, 16.0, 53.8, 58.2],
  sweden: [9.5, 24.5, 55.0, 64.0],
  norway: [3.8, 19.0, 57.5, 64.0],
  belgium: [-0.8, 7.8, 49.2, 53.4],
  netherlands: [-0.5, 8.2, 50.2, 54.4],
  ireland: [-11.0, -2.0, 51.0, 56.0],
  estonia: [19.5, 29.0, 55.5, 60.5],
  latvia: [19.5, 29.0, 55.0, 59.5],
  lithuania: [19.5, 28.0, 53.5, 58.0],
  hungary: [15.5, 23.8, 45.2, 49.2],
  czechia: [11.7, 19.3, 48.2, 51.4],
  slovakia: [16.5, 23.0, 47.4, 49.9],
  slovenia: [13.2, 16.9, 45.2, 47.0],
  bulgaria: [22.2, 29.0, 41.1, 44.5],
  romania: [19.9, 30.1, 43.3, 48.5],
  serbia: [18.0, 24.5, 41.8, 46.8],
  'north-macedonia': [19.2, 24.2, 40.2, 43.2],
  greece: [19.0, 27.8, 35.4, 42.2],
  finland: [19.0, 32.0, 59.2, 64.5],
  poland: [13.5, 24.5, 48.8, 55.0],
  luxembourg: [2.5, 9.5, 48.0, 51.5],
};

interface AtlasFrame {
  x: number;
  y: number;
  width: number;
  height: number;
}

const fullFrame: AtlasFrame = { x: 0, y: 0, ...MAP_VIEWBOX };

/** Fit the country and the visible programmes, including both ends of international routes. */
function atlasFrame(code: string, pins: ProgrammeMapSpec[], fitEnergy: boolean): AtlasFrame {
  if (code === 'iceland') return { x: 0, y: 0, width: 380, height: 248 };
  const bounds = COUNTRY_GEO_BOUNDS[code];
  if (!bounds && (!fitEnergy || !pins.length)) return fullFrame;

  let left: number = MAP_VIEWBOX.width, right = 0;
  let top: number = MAP_VIEWBOX.height, bottom = 0;
  function include(x: number, y: number, pad: number) {
    left = Math.min(left, x - pad);
    right = Math.max(right, x + pad);
    top = Math.min(top, y - pad);
    bottom = Math.max(bottom, y + pad);
  }
  if (bounds) {
    const [west, east, south, north] = bounds;
    include(...projectLonLat(west, south), 0);
    include(...projectLonLat(east, north), 0);
  }
  for (const pin of pins) {
    include(pin.pinX, pin.pinY, 24);
    include(...atlasAnchor(pin), 12);
    for (const segment of pin.corridors) {
      for (const point of segment.points) include(...projectLonLat(...point), 12);
    }
    for (const city of pin.cities) include(...projectLonLat(city.lon, city.lat), 32);
    for (const site of pin.sites ?? []) include(...projectLonLat(site.lon, site.lat), 12);
  }
  if (fitEnergy) {
    left -= 105;
    right += 135;
    top -= 45;
    bottom += 45;
  }
  const aspect = MAP_VIEWBOX.width / MAP_VIEWBOX.height;
  const width = Math.ceil(Math.max(240, right - left, (bottom - top) * aspect));
  if (width >= MAP_VIEWBOX.width * (fitEnergy ? 0.8 : 1)) return fullFrame;
  const height = Math.round(width / aspect);
  const x = Math.round(Math.max(0, Math.min(MAP_VIEWBOX.width - width, (left + right - width) / 2)));
  const y = Math.round(Math.max(0, Math.min(MAP_VIEWBOX.height - height, (top + bottom - height) / 2)));
  return { x, y, width, height };
}

export interface PlacedPill {
  x: number;
  y: number;
  w: number;
  h: number;
  compactOnly: boolean;
}

/** Separate crowded emblems before placing labels. Leader lines retain the geographic anchors. */
export function spaceAtlasPins(pins: ProgrammeMapSpec[], scale: number) {
  const spacing = 51 * scale; // Two 24-unit hit areas, plus a little breathing room.
  const inset = spacing / 2;
  // Pull displaced emblems back towards their starting positions while dense clusters form.
  // Then let separation alone finish the layout so the hit areas remain disjoint.
  const starts = pins.map(({ pinX, pinY }) => ({ pinX, pinY }));
  for (let pass = 0; pass < 60; pass++) {
    if (pass < 20) {
      for (const [i, pin] of pins.entries()) {
        pin.pinX += (starts[i]!.pinX - pin.pinX) * 0.15;
        pin.pinY += (starts[i]!.pinY - pin.pinY) * 0.15;
      }
    }
    let moved = false;
    for (let i = 0; i < pins.length; i++) {
      const a = pins[i]!;
      for (let j = i + 1; j < pins.length; j++) {
        const b = pins[j]!;
        const dx = b.pinX - a.pinX;
        const dy = b.pinY - a.pinY;
        const distance = Math.hypot(dx, dy);
        if (distance >= spacing - 0.1) continue;
        const shift = (spacing - distance) / 2;
        const x = distance ? shift * dx / distance : shift;
        const y = distance ? shift * dy / distance : 0;
        a.pinX = Math.max(inset, Math.min(MAP_VIEWBOX.width - inset, a.pinX - x));
        a.pinY = Math.max(inset, Math.min(MAP_VIEWBOX.height - inset, a.pinY - y));
        b.pinX = Math.max(inset, Math.min(MAP_VIEWBOX.width - inset, b.pinX + x));
        b.pinY = Math.max(inset, Math.min(MAP_VIEWBOX.height - inset, b.pinY + y));
        moved = true;
      }
    }
    if (!moved) break;
  }
  for (const pin of pins) {
    pin.pinX = Math.round(pin.pinX * 10) / 10;
    pin.pinY = Math.round(pin.pinY * 10) / 10;
  }
}

/**
 * Deterministic build-time collision pass for desktop SVG label pills.
 * Keeps preferred `labelSide` when free; tries alternate sides if colliding or out-of-bounds;
 * marks `compactOnly: true` (shown on hover/focus) when dense regions saturate at 40–100+ programmes.
 */
function layoutAtlasPills(specs: ProgrammeMapSpec[], pinScale: number, frame: AtlasFrame): Map<string, PlacedPill> {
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

  function candidateRect(spec: ProgrammeMapSpec, side: 'left' | 'right' | 'top' | 'bottom', pillW: number, pillH: number) {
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
    const pillW = Math.round(spec.shortName.length * 6.4 + 28);
    const pillH = 22;
    const sides: Array<'left' | 'right' | 'top' | 'bottom'> = [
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

type AtlasDomain = InfraDomain | 'all';

export interface AtlasLayout {
  viewBox: string;
  scale: number;
  pins: Record<string, PlacedPill & { pinX: number; pinY: number; anchor: [number, number] }>;
}

function pinForCountry(spec: ProgrammeMapSpec, country: string): ProgrammeMapSpec {
  if (country === 'all') return { ...spec };
  const corridors = spec.corridors.filter((seg) => !seg.countries || seg.countries.includes(country));
  if (corridors.length === spec.corridors.length || !corridors.length) return { ...spec, corridors };
  // Keep the marker near the selected links even when the group spans several seas.
  const points = corridors.flatMap((seg) => seg.points);
  const lon = points.reduce((sum, [x]) => sum + x, 0) / points.length;
  const lat = points.reduce((sum, [, y]) => sum + y, 0) / points.length;
  const [pinX, pinY] = projectLonLat(lon, lat);
  return { ...spec, corridors, pinX, pinY, anchorXY: [pinX, pinY] };
}

/** Place only the visible programmes together. Each view starts from the original anchors. */
export function layoutAtlas(specs: ProgrammeMapSpec[], domain: AtlasDomain, country = 'all'): AtlasLayout {
  const pins = specs
    .filter((s) => domain === 'all' || domain === s.domain)
    .filter((s) => country === 'all' || s.countries?.includes(country))
    .map((s) => pinForCountry(s, country));
  const fitEnergy = domain === 'energy' && country === 'all';
  let frame = atlasFrame(country, pins, fitEnergy);
  const zoom = frame.width / MAP_VIEWBOX.width;
  let scale = 1;
  if (country !== 'all') scale = Math.max(0.42, Math.min(0.88, zoom * 1.02));
  else if (domain === 'all' || fitEnergy) scale = Math.min(0.76, Math.max(0.45, zoom * 1.05));
  scale = Math.round(scale * 1000) / 1000;
  spaceAtlasPins(pins, scale);
  // Spacing can push an outer marker beyond the original country outline.
  if (country !== 'all') frame = atlasFrame(country, pins, false);
  const pills = layoutAtlasPills(pins, scale, frame);
  return {
    viewBox: `${frame.x} ${frame.y} ${frame.width} ${frame.height}`,
    scale,
    pins: Object.fromEntries(pins.map((pin) => [
      pin.slug, { pinX: pin.pinX, pinY: pin.pinY, anchor: atlasAnchor(pin), ...pills.get(pin.slug)! },
    ])),
  };
}
