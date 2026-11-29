import { StoreMasterRow, WeeklySalesRow } from '../types/retail';

export const SAMPLE_STORE_MASTER: StoreMasterRow[] = [
  // North Region (6 stores)
  { store_id: 'STR-N01', store_name: 'Northgate Flagship', region: 'North', city: 'Chicago', store_format: 'Flagship' },
  { store_id: 'STR-N02', store_name: 'Riverfront Mall', region: 'North', city: 'Chicago', store_format: 'Mall Store' },
  { store_id: 'STR-N03', store_name: 'Twin Cities Plaza', region: 'North', city: 'Minneapolis', store_format: 'Mall Store' },
  { store_id: 'STR-N04', store_name: 'Lakefront Express', region: 'North', city: 'Milwaukee', store_format: 'Urban Express' },
  { store_id: 'STR-N05', store_name: 'Detroit Commons', region: 'North', city: 'Detroit', store_format: 'Outlet Center' },
  { store_id: 'STR-N06', store_name: 'Loop Market', region: 'North', city: 'Chicago', store_format: 'Urban Express' },

  // South Region (6 stores)
  { store_id: 'STR-S01', store_name: 'Peachtree Flagship', region: 'South', city: 'Atlanta', store_format: 'Flagship' },
  { store_id: 'STR-S02', store_name: 'Galleria Houston', region: 'South', city: 'Houston', store_format: 'Mall Store' },
  { store_id: 'STR-S03', store_name: 'Domain Austin', region: 'South', city: 'Austin', store_format: 'Mall Store' },
  { store_id: 'STR-S04', store_name: 'Brickell Express', region: 'South', city: 'Miami', store_format: 'Urban Express' },
  { store_id: 'STR-S05', store_name: 'Dallas Outlet Crossing', region: 'South', city: 'Dallas', store_format: 'Outlet Center' },
  { store_id: 'STR-S06', store_name: 'Charlotte Midtown', region: 'South', city: 'Charlotte', store_format: 'Urban Express' },

  // East Region (6 stores)
  { store_id: 'STR-E01', store_name: 'Fifth Ave Flagship', region: 'East', city: 'New York', store_format: 'Flagship' },
  { store_id: 'STR-E02', store_name: 'SoHo Studio Store', region: 'East', city: 'New York', store_format: 'Urban Express' },
  { store_id: 'STR-E03', store_name: 'Back Bay Promenade', region: 'East', city: 'Boston', store_format: 'Mall Store' },
  { store_id: 'STR-E04', store_name: 'King of Prussia Mall', region: 'East', city: 'Philadelphia', store_format: 'Mall Store' },
  { store_id: 'STR-E05', store_name: 'Woodbury Commons Outlet', region: 'East', city: 'Central Valley', store_format: 'Outlet Center' },
  { store_id: 'STR-E06', store_name: 'Georgetown Square', region: 'East', city: 'Washington DC', store_format: 'Urban Express' },

  // West Region (6 stores)
  { store_id: 'STR-W01', store_name: 'Union Square Flagship', region: 'West', city: 'San Francisco', store_format: 'Flagship' },
  { store_id: 'STR-W02', store_name: 'Century City Pavilion', region: 'West', city: 'Los Angeles', store_format: 'Mall Store' },
  { store_id: 'STR-W03', store_name: 'Bellevue Collection', region: 'West', city: 'Seattle', store_format: 'Mall Store' },
  { store_id: 'STR-W04', store_name: 'Santa Monica Express', region: 'West', city: 'Los Angeles', store_format: 'Urban Express' },
  { store_id: 'STR-W05', store_name: 'Desert Hills Outlet', region: 'West', city: 'Palm Springs', store_format: 'Outlet Center' },
  { store_id: 'STR-W06', store_name: 'Pearl District Hub', region: 'West', city: 'Portland', store_format: 'Urban Express' },

  // Central Region (6 stores)
  { store_id: 'STR-C01', store_name: 'Cherry Creek Flagship', region: 'Central', city: 'Denver', store_format: 'Flagship' },
  { store_id: 'STR-C02', store_name: 'Country Club Plaza', region: 'Central', city: 'Kansas City', store_format: 'Mall Store' },
  { store_id: 'STR-C03', store_name: 'Scottsdale Quarter', region: 'Central', city: 'Phoenix', store_format: 'Mall Store' },
  { store_id: 'STR-C04', store_name: 'Broad Ripple Express', region: 'Central', city: 'Indianapolis', store_format: 'Urban Express' },
  { store_id: 'STR-C05', store_name: 'Branson Landing Outlet', region: 'Central', city: 'Branson', store_format: 'Outlet Center' },
  { store_id: 'STR-C06', store_name: 'Short North Market', region: 'Central', city: 'Columbus', store_format: 'Urban Express' },
];

const SAMPLE_WEEKS = [
  '2026-09-21',
  '2026-09-28',
  '2026-10-05',
  '2026-10-12',
  '2026-10-19',
  '2026-10-26',
  '2026-11-02',
  '2026-11-09',
  '2026-11-16',
  '2026-11-23',
];

const CATEGORIES = [
  { name: 'Apparel', grossShare: 0.32, avgPrice: 54, discountBase: 0.11, returnBase: 0.055 },
  { name: 'Electronics', grossShare: 0.24, avgPrice: 145, discountBase: 0.07, returnBase: 0.042 },
  { name: 'Footwear', grossShare: 0.18, avgPrice: 78, discountBase: 0.12, returnBase: 0.068 },
  { name: 'Home & Living', grossShare: 0.15, avgPrice: 64, discountBase: 0.09, returnBase: 0.032 },
  { name: 'Beauty & Care', grossShare: 0.11, avgPrice: 36, discountBase: 0.06, returnBase: 0.021 },
];

const FORMAT_MULTIPLIER: Record<string, { scale: number; convBase: number; ratingAdj: number }> = {
  Flagship: { scale: 1.55, convBase: 0.29, ratingAdj: 0.22 },
  'Mall Store': { scale: 1.12, convBase: 0.26, ratingAdj: 0.08 },
  'Urban Express': { scale: 0.78, convBase: 0.34, ratingAdj: 0.05 },
  'Outlet Center': { scale: 0.96, convBase: 0.31, ratingAdj: -0.06 },
};

const REGION_PROFILE: Record<
  string,
  { demandMult: number; targetBias: number; discountMult: number; stockoutMult: number; ratingBase: number; mktMult: number; convMult: number }
> = {
  West: { demandMult: 1.18, targetBias: 0.93, discountMult: 0.88, stockoutMult: 0.72, ratingBase: 4.55, mktMult: 1.05, convMult: 1.08 },
  East: { demandMult: 1.14, targetBias: 0.96, discountMult: 0.95, stockoutMult: 0.88, ratingBase: 4.44, mktMult: 1.12, convMult: 1.02 },
  North: { demandMult: 1.0, targetBias: 0.99, discountMult: 1.02, stockoutMult: 1.05, ratingBase: 4.32, mktMult: 0.98, convMult: 0.97 },
  South: { demandMult: 0.94, targetBias: 1.07, discountMult: 1.08, stockoutMult: 1.75, ratingBase: 3.94, mktMult: 0.92, convMult: 0.89 },
  Central: { demandMult: 0.86, targetBias: 1.04, discountMult: 1.38, stockoutMult: 1.15, ratingBase: 4.18, mktMult: 0.86, convMult: 0.95 },
};

function deterministicNoise(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function generateSampleWeeklySales(): WeeklySalesRow[] {
  const rows: WeeklySalesRow[] = [];

  SAMPLE_STORE_MASTER.forEach((store, sIdx) => {
    const fmt = FORMAT_MULTIPLIER[store.store_format] ?? { scale: 1, convBase: 0.28, ratingAdj: 0 };
    const reg = REGION_PROFILE[store.region] ?? {
      demandMult: 1,
      targetBias: 1,
      discountMult: 1,
      stockoutMult: 1,
      ratingBase: 4.2,
      mktMult: 1,
      convMult: 1,
    };

    SAMPLE_WEEKS.forEach((week, wIdx) => {
      // Seasonal lift into late November (Black Friday ramp)
      const seasonalRamp = 1 + (wIdx >= 7 ? (wIdx - 6) * 0.11 : wIdx * 0.015);

      CATEGORIES.forEach((cat, cIdx) => {
        const seed = sIdx * 1000 + wIdx * 37 + cIdx * 13 + 7;
        const n1 = deterministicNoise(seed);
        const n2 = deterministicNoise(seed + 11);
        const n3 = deterministicNoise(seed + 23);

        const baseFootfall = 1280 * fmt.scale * reg.demandMult * seasonalRamp * (cat.grossShare * 3.1);
        const footfall = Math.round(baseFootfall * (0.9 + n1 * 0.22));

        const convRate = Math.min(0.46, Math.max(0.16, fmt.convBase * reg.convMult * (0.92 + n2 * 0.16)));
        const transactions = Math.max(12, Math.round(footfall * convRate));

        const upt = cat.name === 'Electronics' ? 1.35 : cat.name === 'Beauty & Care' ? 2.65 : 2.15;
        const units_sold = Math.max(transactions, Math.round(transactions * upt * (0.92 + n3 * 0.18)));

        const gross_sales = Math.round(units_sold * cat.avgPrice * (0.94 + n1 * 0.12));

        // Central & Outlet centers discount more heavily
        const outletDiscountBoost = store.store_format === 'Outlet Center' ? 1.25 : 1.0;
        const discountRate = Math.min(0.32, cat.discountBase * reg.discountMult * outletDiscountBoost * (0.88 + n2 * 0.25));
        const discount_amount = Math.round(gross_sales * discountRate);
        const net_sales = Math.max(0, gross_sales - discount_amount);

        const sales_target = Math.round(net_sales * reg.targetBias * (0.96 + n3 * 0.08));

        // South has tighter inventory & higher stockouts in Apparel & Footwear
        const catStockoutRisk = cat.name === 'Apparel' || cat.name === 'Footwear' ? 1.35 : 0.8;
        const stockouts = Math.max(
          0,
          Math.round((units_sold * 0.032) * reg.stockoutMult * catStockoutRisk * (0.65 + n1 * 0.85))
        );
        const inventory_on_hand = Math.max(
          45,
          Math.round(units_sold * (reg.stockoutMult > 1.4 ? 2.1 : 3.6) * (0.85 + n2 * 0.3))
        );

        const returnBoost = reg.discountMult > 1.2 ? 1.25 : 1.0;
        const returns_amount = Math.round(gross_sales * cat.returnBase * returnBoost * (0.82 + n3 * 0.36));

        const stockoutPenalty = stockouts > units_sold * 0.06 ? -0.22 : 0;
        const rawRating = reg.ratingBase + fmt.ratingAdj + stockoutPenalty + (n1 - 0.5) * 0.28;
        const customer_rating = Number(Math.min(5.0, Math.max(3.1, rawRating)).toFixed(2));

        const marketing_spend = Math.round(net_sales * 0.068 * reg.mktMult * (0.88 + n2 * 0.24));

        rows.push({
          week_start_date: week,
          region: store.region,
          store_id: store.store_id,
          store_name: store.store_name,
          city: store.city,
          store_format: store.store_format,
          product_category: cat.name,
          footfall,
          transactions,
          units_sold,
          gross_sales,
          discount_amount,
          net_sales,
          sales_target,
          inventory_on_hand,
          stockouts,
          returns_amount,
          customer_rating,
          marketing_spend,
        });
      });
    });
  });

  return rows;
}
