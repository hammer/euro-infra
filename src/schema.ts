import { z } from 'zod';

// --- Shared schemas ---

export const LinkSchema = z.object({
  label: z.string(),
  url: z.string().url(),
});

export const PersonSchema = z.object({
  name: z.string(),
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  url: z.string().url().optional(),
  urls: z.array(LinkSchema).optional(),
  role: z.string().optional(),
  formerly: z.string().optional(),
  description: z.string().optional(),
});

export const NewsItemSchema = z.object({
  title: z.string(),
  url: z.string(),
  source: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
});

export const ContractorSchema = z.object({
  name: z.string(),
  role: z.string(),
  country: z.string().optional(),
  countries: z.array(z.string()).min(1).optional(),
  members: z.array(z.string()).optional(),
  section: z.string().optional(),
  contract_value: z.string().optional(),
  url: z.string().url().optional(),
});

export const FundingSourceSchema = z.object({
  source: z.string(),
  amount: z.string(),
  share: z.string().optional(),
  period: z.string().optional(),
  note: z.string().optional(),
  url: z.string().url().optional(),
});

export const CountrySegmentSchema = z.object({
  country: z.string(),
  length_km: z.number().optional(),
  implementer: z.string().optional(),
  status: z.string().optional(),
  target_opening: z.string().optional(),
  note: z.string().optional(),
  url: z.string().url().optional(),
});

export const JourneyTimeSchema = z.object({
  route: z.string(),
  before: z.string(),
  after: z.string(),
  savings: z.string().optional(),
  note: z.string().optional(),
});

export const BudgetSchema = z.object({
  amount: z.string(),
  currency: z.enum(['GBP', 'EUR', 'CHF', 'NOK', 'SEK', 'DKK', 'PLN', 'CZK', 'USD']).optional(),
  price_base: z.string().optional(), // e.g. "2019 prices", "2024 outturn", "Nominal"
  date: z.string().regex(/^\d{4}-\d{2}$/, 'Date must be YYYY-MM'),
  note: z.string().optional(),
});

// --- Programme schema (top-level megaproject / corridor) ---

export const ProgrammeStatusEnum = z.enum([
  'planned',
  'under-construction',
  'partial-operation',
  'operational',
  'paused',
  'cancelled',
]);

export const SectorEnum = z.enum([
  'rail',
  'transit',
  'bridge-tunnel',
  'energy',
  'grid',
  'data-centers',
  'supercomputing',
  'water',
  'port-airport',
  'digital',
]);

export const ProgrammeMapPinSchema = z.object({
  lon: z.number().min(-25).max(45),
  lat: z.number().min(32).max(72),
  short_name: z.string().optional(),
  subtitle: z.string().optional(),
  accent: z.string().optional(),
  label_side: z.enum(['left', 'right', 'top', 'bottom']).optional(),
  illustration: z.string().optional(),
  corridors: z
    .array(
      z.object({
        points: z.array(z.tuple([z.number(), z.number()])).min(2),
        tunnel: z.boolean().optional(),
        countries: z.array(z.string()).nonempty().optional(),
      })
    )
    .optional(),
  sites: z
    .array(
      z.object({
        label: z.string(),
        lon: z.number().min(-25).max(45),
        lat: z.number().min(32).max(72),
      })
    )
    .optional(),
});

export const ProgrammeSchema = z
  .object({
    name: z.string(),
    slug: z.string().regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
    url: z.string().url().optional(),
    wikipedia: z.string().url().optional(),
    country: z.string().optional(), // e.g. uk, france, germany (or use countries for multi-country)
    countries: z.array(z.string()).min(1).optional(), // e.g. [estonia, latvia, lithuania]
    region: z.string(), // e.g. uk-ireland, baltics, western-europe, nordics, central-europe, southern-europe
    sector: SectorEnum,
    status: ProgrammeStatusEnum,
    sponsor: z.string().optional(), // e.g. UK Department for Transport
    operator: z.string().optional(), // e.g. HS2 Ltd or RB Rail AS
    announced: z.string().regex(/^\d{4}(-\d{2})?$/, 'Must be YYYY or YYYY-MM').optional(),
    construction_start: z.string().regex(/^\d{4}(-\d{2})?$/, 'Must be YYYY or YYYY-MM').optional(),
    target_opening: z.string().optional(), // e.g. "2033–2036"
    length_km: z.number().optional(),
    capacity_mw: z.number().optional(),
    storage_mwh: z.number().optional(),
    capacity_label: z.string().optional(), // e.g. "8.0 GW HVDC", "1.45 GW / 3.1 GWh"
    budget: BudgetSchema.optional(),
    funding: z.array(FundingSourceSchema).optional(),
    country_segments: z.array(CountrySegmentSchema).optional(),
    journey_times: z.array(JourneyTimeSchema).optional(),
    map: ProgrammeMapPinSchema.optional(),
    description: z.string().optional(),
    contractors: z.array(ContractorSchema).optional(),
    people: z.array(PersonSchema).optional(),
    news: z.array(NewsItemSchema).optional(),
    tags: z.array(z.string()).optional(),
    notes: z.string().optional(),
  })
  .refine((p) => Boolean(p.country || (p.countries && p.countries.length > 0)), {
    message: 'Programme must specify either "country" or "countries"',
    path: ['countries'],
  });

// --- Project / Civil Work schema (sub-projects, landmarks, work packages) ---

export const ProjectTypeEnum = z.enum([
  'station',
  'tunnel',
  'green-tunnel',
  'viaduct',
  'bridge',
  'depot',
  'freight-terminal',
  'junction',
  'mainline',
  'earthworks',
  'rail-systems',
  'rolling-stock',
  'power',
  'nuclear',
  'gas-ccs',
  'onshore-wind',
  'offshore-wind',
  'solar',
  'battery-storage',
  'pumped-hydro',
  'hvdc-link',
  'substation-ohl',
  'interconnector',
  'ai-data-center',
  'hyperscale-dc',
  'supercomputer',
  'other',
]);

export const ProjectStatusEnum = z.enum([
  'planned',
  'under-construction',
  'structurally-complete',
  'fit-out',
  'testing',
  'operational',
  'deferred',
  'cancelled',
]);

const MilestoneStatus = z.enum(['completed', 'in-progress', 'upcoming', 'deferred']);
// Only explicitly classified service outcomes belong on /milestones.
// Require a status and a sortable year for those, including forecast windows.
export const MilestoneSchema = z.discriminatedUnion('significance', [
  z.object({
    significance: z.literal('incremental').optional().default('incremental'),
    date: z.string(),
    label: z.string(),
    status: MilestoneStatus.optional(),
  }).strict(),
  z.object({
    significance: z.literal('major'),
    date: z.string().regex(/\d{4}/, 'Major milestones need a year or dated window'),
    label: z.string().trim().min(1),
    status: MilestoneStatus,
  }).strict(),
]);
export type Milestone = z.infer<typeof MilestoneSchema>;

export const KeyMetricSchema = z.object({
  label: z.string(),
  value: z.string(),
});

export const ProjectSpecsSchema = z.object({
  length_km: z.number().optional(),
  capacity_mw: z.number().optional(),
  storage_mwh: z.number().optional(),
  cost: z.string().optional(),
  platforms: z.number().optional(),
  area_ha: z.number().optional(),
  structures_count: z.number().optional(),
  tbms: z.array(z.string()).optional(),
  key_metrics: z.array(KeyMetricSchema).optional(),
});

export const ProjectSchema = z.object({
  name: z.string(),
  slug: z.string().regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  programme: z.union([z.string(), z.array(z.string())]),
  country: z.string().optional(),
  countries: z.array(z.string()).min(1).optional(),
  type: ProjectTypeEnum,
  status: ProjectStatusEnum,
  location: z.string(),
  contractor: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'), // latest milestone or report date
  target_window: z.string().optional(), // e.g. "2027–2030", "2027–2028", "Deferred until 2030"
  flagship: z.boolean().optional(),
  rank: z.number().int().positive().optional(), // optional ordering rank within programme
  sources: z.array(LinkSchema).min(1, 'At least one primary source URL is required'),
  specs: ProjectSpecsSchema.optional(),
  milestones: z.array(MilestoneSchema).optional(),
  description: z.string(),
  tags: z.array(z.string()).optional(),
  related: z.array(z.string()).optional(),
});

export const UtilityVerdictEnum = z.enum([
  'exceeded',
  'met',
  'ramping',
  'below-forecast',
]);

export const DeliveredSchema = z
  .object({
    name: z.string(),
    slug: z.string().regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
    country: z.string().optional(),
    countries: z.array(z.string()).min(1).optional(),
    sector: SectorEnum,
    operator: z.string().optional(),
    length_km: z.number().optional(),
    rank: z.number().int().positive().optional(),
    schedule: z.object({
      construction_start: z.string(),
      planned_opening: z.string(),
      actual_opening: z.string(),
      delay_years: z.number(),
      baseline_note: z.string(),
    }),
    cost: z.object({
      initial: z.string(),
      final: z.string(),
      final_eur_bn: z.number(),
      overrun_pct: z.number(),
      price_base_note: z.string(),
    }),
    utility: z.object({
      metric: z.string(),
      forecast: z.string(),
      actual: z.string(),
      verdict: UtilityVerdictEnum,
      journey_time: z.string().optional(),
      note: z.string(),
    }),
    verdict_summary: z.string(),
    description: z.string(),
    lessons: z.array(z.string()).optional(),
    peer_programmes: z.array(z.string()).optional(),
    sources: z.array(LinkSchema).min(1, 'At least one primary source URL is required'),
    tags: z.array(z.string()).optional(),
  })
  .refine((p) => Boolean(p.country || (p.countries && p.countries.length > 0)), {
    message: 'Delivered project must specify either "country" or "countries"',
    path: ['countries'],
  });

export type Programme = z.infer<typeof ProgrammeSchema>;
export type Project = z.infer<typeof ProjectSchema>;
export type DeliveredProject = z.infer<typeof DeliveredSchema>;
export type UtilityVerdict = z.infer<typeof UtilityVerdictEnum>;
export type Person = z.infer<typeof PersonSchema>;
export type NewsItem = z.infer<typeof NewsItemSchema>;
export type FundingSource = z.infer<typeof FundingSourceSchema>;
export type CountrySegment = z.infer<typeof CountrySegmentSchema>;
export type JourneyTime = z.infer<typeof JourneyTimeSchema>;
export type ProjectType = z.infer<typeof ProjectTypeEnum>;
export type ProjectStatus = z.infer<typeof ProjectStatusEnum>;
export type ProgrammeStatus = z.infer<typeof ProgrammeStatusEnum>;
