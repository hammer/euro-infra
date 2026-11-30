export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function formatDate(dateStr: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[m - 1]} ${d}, ${y}`;
  }
  if (/^\d{4}-\d{2}$/.test(dateStr)) {
    const [y, m] = dateStr.split('-').map(Number);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${months[m - 1]} ${y}`;
  }
  return dateStr;
}

export function parseBudgetBillions(amount?: string): number {
  if (!amount) return 0;
  // Extract first numeric figure with B/M/T suffix (e.g. "£54B–£66B" -> 54, "£856M" -> 0.856)
  const m = amount.match(/([0-9]+(?:\.[0-9]+)?)\s*([TBMK])/i);
  if (!m) return 0;
  const val = parseFloat(m[1]!);
  const unit = m[2]!.toUpperCase();
  if (unit === 'T') return val * 1000;
  if (unit === 'B') return val;
  if (unit === 'M') return val / 1000;
  if (unit === 'K') return val / 1_000_000;
  return val;
}

export const COUNTRY_LABELS: Record<string, string> = {
  uk: 'United Kingdom',
  france: 'France',
  germany: 'Germany',
  italy: 'Italy',
  spain: 'Spain',
  switzerland: 'Switzerland',
  austria: 'Austria',
  denmark: 'Denmark',
  sweden: 'Sweden',
  norway: 'Norway',
  netherlands: 'Netherlands',
  belgium: 'Belgium',
  poland: 'Poland',
  ireland: 'Ireland',
  'cross-border': 'Cross-Border (EU)',
};

export const SECTOR_LABELS: Record<string, string> = {
  rail: 'High-Speed Rail',
  transit: 'Urban Transit',
  'bridge-tunnel': 'Bridge & Tunnel',
  energy: 'Energy',
  grid: 'Power Grid',
  water: 'Water & Flood',
  'port-airport': 'Port & Airport',
  digital: 'Digital Infra',
};

export const TYPE_LABELS: Record<string, string> = {
  station: 'Station',
  tunnel: 'Bored Tunnel',
  'green-tunnel': 'Green Tunnel',
  viaduct: 'Viaduct',
  bridge: 'Bridge',
  depot: 'Depot & Control',
  junction: 'Junction',
  earthworks: 'Earthworks',
  'rail-systems': 'Rail Systems',
  'rolling-stock': 'Rolling Stock',
  power: 'Power',
  other: 'Other',
};

export const STATUS_LABELS: Record<string, string> = {
  planned: 'Planned',
  'under-construction': 'Under Construction',
  'structurally-complete': 'Structurally Complete',
  'fit-out': 'Fit-Out & Civils',
  testing: 'Testing',
  'partial-operation': 'Partial Operation',
  operational: 'Operational',
  paused: 'Paused',
  deferred: 'Deferred',
  cancelled: 'Cancelled',
};
