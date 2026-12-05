import { projectLonLat } from './europeBaseMap';

export interface CorridorSegment {
  points: Array<[number, number]>; // [lon, lat] pairs
  tunnel?: boolean; // dashed line for major tunnels / undersea crossings
}

export interface CityDot {
  label: string;
  lon: number;
  lat: number;
  dx?: number;
  dy?: number;
  anchor?: 'start' | 'middle' | 'end';
}

export interface ProgrammeMapSpec {
  slug: string;
  shortName: string;
  subtitle: string;
  accent: string;
  accentSoft: string;
  illustration:
    | 'hs2'
    | 'east-west-rail'
    | 'transpennine-route-upgrade'
    | 'basque-y'
    | 'paris-barcelona-hsl'
    | 'turin-lyon'
    | 'fehmarnbelt-tunnel'
    | 'germany-rail-svik'
    | 'rail-baltica';
  /** Center of the illustrated medallion card in 1040x620 SVG coordinates */
  cardX: number;
  cardY: number;
  /** Geographic anchor [lon, lat] that the curved leader line points to */
  anchorLonLat: [number, number];
  /** Optional control point override for smooth leader curve */
  leaderCurveOffset?: [number, number];
  corridors: CorridorSegment[];
  cities: CityDot[];
}

export const PROGRAMME_MAP_SPECS: ProgrammeMapSpec[] = [
  {
    slug: 'transpennine-route-upgrade',
    shortName: 'Transpennine Route',
    subtitle: 'Manchester–Leeds–York',
    accent: '#0f766e',
    accentSoft: '#ccfbf1',
    illustration: 'transpennine-route-upgrade',
    cardX: 118,
    cardY: 132,
    anchorLonLat: [-2.05, 53.56],
    leaderCurveOffset: [22, -16],
    corridors: [
      {
        points: [
          [-2.24, 53.48], // Manchester
          [-2.02, 53.56], // Stalybridge / Standedge west
        ],
      },
      {
        points: [
          [-2.02, 53.56],
          [-1.79, 53.65], // Huddersfield (Standedge Tunnel)
        ],
        tunnel: true,
      },
      {
        points: [
          [-1.79, 53.65],
          [-1.55, 53.80], // Leeds
          [-1.09, 53.96], // York
        ],
      },
    ],
    cities: [
      { label: 'Manchester', lon: -2.24, lat: 53.48, dx: -8, dy: -5, anchor: 'end' },
      { label: 'York', lon: -1.09, lat: 53.96, dx: 7, dy: -4, anchor: 'start' },
    ],
  },
  {
    slug: 'hs2',
    shortName: 'HS2 Phase 1',
    subtitle: 'London–Birmingham',
    accent: '#1d4ed8',
    accentSoft: '#dbeafe',
    illustration: 'hs2',
    cardX: 118,
    cardY: 304,
    anchorLonLat: [-1.42, 52.12],
    leaderCurveOffset: [16, 12],
    corridors: [
      {
        points: [
          [-0.13, 51.51], // London Euston
          [-0.55, 51.65], // Colne Valley / Chilterns
          [-1.02, 51.92], // Calvert
          [-1.89, 52.49], // Birmingham Curzon St
        ],
      },
    ],
    cities: [
      { label: 'Birmingham', lon: -1.89, lat: 52.49, dx: -8, dy: -3, anchor: 'end' },
      { label: 'London', lon: -0.13, lat: 51.51, dx: 7, dy: 11, anchor: 'start' },
    ],
  },
  {
    slug: 'east-west-rail',
    shortName: 'East West Rail',
    subtitle: 'Oxford–Cambridge',
    accent: '#7c3aed',
    accentSoft: '#ede9fe',
    illustration: 'east-west-rail',
    cardX: 404,
    cardY: 164,
    anchorLonLat: [-0.35, 52.08],
    leaderCurveOffset: [-18, 22],
    corridors: [
      {
        points: [
          [-1.26, 51.75], // Oxford
          [-0.75, 52.00], // Bletchley / Milton Keynes
          [-0.47, 52.14], // Bedford
          [0.12, 52.21], // Cambridge
        ],
      },
    ],
    cities: [
      { label: 'Cambridge', lon: 0.12, lat: 52.21, dx: 7, dy: 2, anchor: 'start' },
    ],
  },
  {
    slug: 'basque-y',
    shortName: 'Basque Y',
    subtitle: 'Bilbao · Vitoria · Donostia',
    accent: '#dc2626',
    accentSoft: '#fee2e2',
    illustration: 'basque-y',
    cardX: 112,
    cardY: 488,
    anchorLonLat: [-2.68, 43.18],
    leaderCurveOffset: [16, 18],
    corridors: [
      {
        points: [
          [-3.70, 42.34], // Burgos
          [-2.67, 42.85], // Vitoria-Gasteiz
          [-2.42, 43.12], // Bergara Knot
        ],
      },
      {
        points: [
          [-2.42, 43.12],
          [-2.94, 43.26], // Bilbao
        ],
      },
      {
        points: [
          [-2.42, 43.12],
          [-1.98, 43.32], // San Sebastián
          [-1.79, 43.34], // Irun border
        ],
      },
    ],
    cities: [
      { label: 'Bilbao', lon: -2.94, lat: 43.26, dx: -7, dy: -6, anchor: 'end' },
      { label: 'Donostia', lon: -1.98, lat: 43.32, dx: 7, dy: -4, anchor: 'start' },
    ],
  },
  {
    slug: 'fehmarnbelt-tunnel',
    shortName: 'Fehmarnbelt Link',
    subtitle: 'Copenhagen–Hamburg',
    accent: '#0284c7',
    accentSoft: '#e0f2fe',
    illustration: 'fehmarnbelt-tunnel',
    cardX: 564,
    cardY: 94,
    anchorLonLat: [11.30, 54.58],
    leaderCurveOffset: [-26, 20],
    corridors: [
      {
        points: [
          [12.57, 55.68], // Copenhagen
          [11.79, 55.44], // Ringsted
          [11.35, 54.66], // Rødbyhavn (Lolland)
        ],
      },
      {
        points: [
          [11.35, 54.66],
          [11.21, 54.49], // Puttgarden (Fehmarn) — 18 km immersed tunnel
        ],
        tunnel: true,
      },
      {
        points: [
          [11.21, 54.49],
          [10.69, 53.87], // Lübeck
          [9.99, 53.55], // Hamburg
        ],
      },
    ],
    cities: [
      { label: 'Copenhagen', lon: 12.57, lat: 55.68, dx: 8, dy: 2, anchor: 'start' },
      { label: 'Hamburg', lon: 9.99, lat: 53.55, dx: -8, dy: 4, anchor: 'end' },
    ],
  },
  {
    slug: 'rail-baltica',
    shortName: 'Rail Baltica',
    subtitle: 'Tallinn–Riga–Kaunas',
    accent: '#059669',
    accentSoft: '#d1fae5',
    illustration: 'rail-baltica',
    cardX: 896,
    cardY: 146,
    anchorLonLat: [24.20, 56.95],
    leaderCurveOffset: [-12, -16],
    corridors: [
      {
        points: [
          [24.75, 59.44], // Tallinn
          [24.50, 58.39], // Pärnu
          [24.11, 56.95], // Riga
          [24.36, 55.73], // Panevėžys
          [23.90, 54.90], // Kaunas
          [23.22, 54.18], // Polish border
        ],
      },
      {
        points: [
          [23.90, 54.90], // Kaunas
          [25.28, 54.69], // Vilnius branch
        ],
      },
    ],
    cities: [
      { label: 'Tallinn', lon: 24.75, lat: 59.44, dx: -8, dy: 2, anchor: 'end' },
      { label: 'Riga', lon: 24.11, lat: 56.95, dx: -8, dy: 3, anchor: 'end' },
      { label: 'Kaunas', lon: 23.90, lat: 54.90, dx: -8, dy: 5, anchor: 'end' },
      { label: 'Vilnius', lon: 25.28, lat: 54.69, dx: 7, dy: 5, anchor: 'start' },
    ],
  },
  {
    slug: 'germany-rail-svik',
    shortName: 'Germany SVIK Rail',
    subtitle: '10 Federal Megaprojects',
    accent: '#d97706',
    accentSoft: '#fef3c7',
    illustration: 'germany-rail-svik',
    cardX: 774,
    cardY: 356,
    anchorLonLat: [13.74, 51.05],
    leaderCurveOffset: [-16, -18],
    corridors: [
      // Hamburg – Berlin corridor renovation
      {
        points: [
          [9.99, 53.55],
          [13.41, 52.52],
        ],
      },
      // Frankfurt – Mannheim – Karlsruhe – Basel (Rhine Valley)
      {
        points: [
          [8.68, 50.11],
          [8.47, 49.49],
          [8.40, 49.01],
          [7.59, 47.56],
        ],
      },
      // Mannheim – Stuttgart 21 – Munich
      {
        points: [
          [8.47, 49.49],
          [9.18, 48.78],
          [11.58, 48.14],
        ],
      },
      // Munich – Brenner North Approach – Innsbruck
      {
        points: [
          [11.58, 48.14],
          [11.40, 47.27],
        ],
        tunnel: true,
      },
      // Berlin – Dresden – Prague (Ore Mountains Base Tunnel)
      {
        points: [
          [13.41, 52.52],
          [13.74, 51.05],
        ],
      },
      {
        points: [
          [13.74, 51.05],
          [14.44, 50.08],
        ],
        tunnel: true,
      },
    ],
    cities: [
      { label: 'Berlin', lon: 13.41, lat: 52.52, dx: 7, dy: -3, anchor: 'start' },
      { label: 'Frankfurt', lon: 8.68, lat: 50.11, dx: -8, dy: 2, anchor: 'end' },
      { label: 'Stuttgart', lon: 9.18, lat: 48.78, dx: 7, dy: 2, anchor: 'start' },
      { label: 'Munich', lon: 11.58, lat: 48.14, dx: 7, dy: 2, anchor: 'start' },
      { label: 'Basel', lon: 7.59, lat: 47.56, dx: -7, dy: 5, anchor: 'end' },
      { label: 'Prague', lon: 14.44, lat: 50.08, dx: 6, dy: 11, anchor: 'start' },
    ],
  },
  {
    slug: 'paris-barcelona-hsl',
    shortName: 'Paris–Barcelona',
    subtitle: 'LNMP · LGV+ · La Sagrera',
    accent: '#be185d',
    accentSoft: '#fce7f3',
    illustration: 'paris-barcelona-hsl',
    cardX: 270,
    cardY: 414,
    anchorLonLat: [3.22, 43.34],
    leaderCurveOffset: [-8, 24],
    corridors: [
      // Paris – Lyon (LGV+ ERTMS upgrade) – Montpellier
      {
        points: [
          [2.35, 48.86], // Paris Gare de Lyon
          [4.84, 45.76], // Lyon
          [3.88, 43.61], // Montpellier Sud-de-France
        ],
      },
      // LNMP Missing Link: Montpellier – Béziers – Perpignan (dashed high-speed gap/new build)
      {
        points: [
          [3.88, 43.61], // Montpellier
          [3.22, 43.34], // Béziers (Phase 1)
          [2.90, 42.69], // Perpignan (Phase 2)
        ],
        tunnel: true,
      },
      // Perpignan – Perthus Tunnel – Barcelona La Sagrera
      {
        points: [
          [2.90, 42.69], // Perpignan
          [2.86, 42.46], // Perthus Tunnel
          [2.17, 41.39], // Barcelona La Sagrera / Sants
        ],
      },
    ],
    cities: [
      { label: 'Paris', lon: 2.35, lat: 48.86, dx: 8, dy: 2, anchor: 'start' },
      { label: 'Montpellier', lon: 3.88, lat: 43.61, dx: 7, dy: 4, anchor: 'start' },
      { label: 'Barcelona', lon: 2.17, lat: 41.39, dx: 8, dy: 3, anchor: 'start' },
    ],
  },
  {
    slug: 'turin-lyon',
    shortName: 'Turin–Lyon (TELT)',
    subtitle: "57.5 km Mont d'Ambin",
    accent: '#4f46e5',
    accentSoft: '#e0e7ff',
    illustration: 'turin-lyon',
    cardX: 642,
    cardY: 526,
    anchorLonLat: [6.75, 45.16],
    leaderCurveOffset: [-12, 22],
    corridors: [
      {
        points: [
          [4.84, 45.76], // Lyon
          [5.92, 45.56], // Chambéry
          [6.35, 45.28], // Saint-Jean-de-Maurienne
        ],
      },
      {
        points: [
          [6.35, 45.28],
          [7.05, 45.14], // Susa — Mont d'Ambin 57.5 km base tunnel
        ],
        tunnel: true,
      },
      {
        points: [
          [7.05, 45.14],
          [7.69, 45.07], // Turin
        ],
      },
    ],
    cities: [
      { label: 'Lyon', lon: 4.84, lat: 45.76, dx: -8, dy: 2, anchor: 'end' },
      { label: 'Turin', lon: 7.69, lat: 45.07, dx: 7, dy: 12, anchor: 'start' },
    ],
  },
];

/** Compute SVG polyline path string for a list of [lon, lat] points */
export function corridorToPath(points: Array<[number, number]>): string {
  return points
    .map(([lon, lat], i) => {
      const [x, y] = projectLonLat(lon, lat);
      return `${i === 0 ? 'M' : 'L'}${x},${y}`;
    })
    .join(' ');
}

/** Compute a graceful quadratic Bezier leader line from medallion edge to geographic anchor */
export function leaderPath(spec: ProgrammeMapSpec): {
  d: string;
  ax: number;
  ay: number;
} {
  const [ax, ay] = projectLonLat(spec.anchorLonLat[0], spec.anchorLonLat[1]);
  const dx = ax - spec.cardX;
  const dy = ay - spec.cardY;
  const dist = Math.hypot(dx, dy) || 1;
  // Start just outside the rounded card boundary (~72px horizontal / 44px vertical)
  const scale = Math.min(74 / Math.max(Math.abs(dx), 1), 45 / Math.max(Math.abs(dy), 1));
  const sx = Math.round((spec.cardX + dx * Math.min(scale, 0.85)) * 10) / 10;
  const sy = Math.round((spec.cardY + dy * Math.min(scale, 0.85)) * 10) / 10;
  const mx = (sx + ax) / 2 + (spec.leaderCurveOffset?.[0] ?? 0);
  const my = (sy + ay) / 2 + (spec.leaderCurveOffset?.[1] ?? 0);
  return {
    d: `M${sx},${sy} Q${Math.round(mx * 10) / 10},${Math.round(my * 10) / 10} ${ax},${ay}`,
    ax,
    ay,
  };
}

/** Subtle topographic mountain ridge markers [lon, lat, label] */
export const MOUNTAIN_RANGES: Array<{ label: string; peaks: Array<[number, number]>; labelLonLat: [number, number] }> = [
  {
    label: 'ALPS',
    peaks: [
      [6.8, 45.9],
      [7.7, 46.2],
      [8.8, 46.5],
      [10.2, 46.8],
      [11.6, 47.0],
      [12.8, 47.1],
    ],
    labelLonLat: [9.4, 46.2],
  },
  {
    label: 'PYRENEES',
    peaks: [
      [-1.1, 42.9],
      [0.0, 42.7],
      [1.2, 42.6],
      [2.1, 42.4],
    ],
    labelLonLat: [0.5, 42.15],
  },
  {
    label: 'PENNINES',
    peaks: [
      [-2.05, 54.05],
      [-1.95, 53.75],
    ],
    labelLonLat: [-2.15, 54.55],
  },
];

/** Subtle ocean / sea labels for editorial cartography */
export const SEA_LABELS: Array<{ label: string; lon: number; lat: number }> = [
  { label: 'NORTH SEA', lon: 3.4, lat: 56.8 },
  { label: 'BALTIC SEA', lon: 18.9, lat: 55.3 },
  { label: 'ENGLISH CHANNEL', lon: -2.2, lat: 49.6 },
  { label: 'MEDITERRANEAN', lon: 5.7, lat: 42.3 },
];
