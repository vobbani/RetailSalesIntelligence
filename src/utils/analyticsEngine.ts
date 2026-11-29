import {
  AggregatedKPIs,
  BusinessInsight,
  CategoryPerformanceSummary,
  EnrichedSalesRow,
  FilterState,
  FormatPerformanceSummary,
  JoinAuditSummary,
  RegionPerformanceSummary,
  StoreMasterRow,
  StorePerformanceSummary,
  WeeklySalesRow,
  WeeklyTrendPoint,
} from '../types/retail';
import { formatCurrency, formatPercent, formatShortWeek, formatWeekDisplay } from './formatters';

export interface ReconciledDataset {
  rows: EnrichedSalesRow[];
  audit: JoinAuditSummary;
}

export function reconcileSalesWithMaster(
  salesRows: WeeklySalesRow[],
  masterRows: StoreMasterRow[]
): ReconciledDataset {
  const masterMap = new Map<string, StoreMasterRow>();
  masterRows.forEach((m) => {
    masterMap.set(m.store_id.trim().toUpperCase(), m);
  });

  const matchedStoreIds = new Set<string>();
  const unmatchedSalesStoreIds = new Set<string>();
  const activeStoreIds = new Set<string>();
  let regionMismatchCount = 0;

  const rows: EnrichedSalesRow[] = salesRows.map((row) => {
    const key = row.store_id.trim().toUpperCase();
    activeStoreIds.add(key);
    const master = masterMap.get(key);
    const matchedInMaster = Boolean(master);

    if (matchedInMaster && master) {
      matchedStoreIds.add(key);
      if (
        row.region &&
        master.region &&
        row.region.trim().toLowerCase() !== master.region.trim().toLowerCase()
      ) {
        regionMismatchCount += 1;
      }
    } else if (masterRows.length > 0) {
      unmatchedSalesStoreIds.add(row.store_id);
    }

    // Store_Master takes authoritative precedence for store attributes when present
    const store_name = master?.store_name || row.store_name;
    const region = master?.region || row.region;
    const city = master?.city || row.city;
    const store_format = master?.store_format || row.store_format;

    const conversionRate = row.footfall > 0 ? (row.transactions / row.footfall) * 100 : 0;
    const discountRate = row.gross_sales > 0 ? (row.discount_amount / row.gross_sales) * 100 : 0;
    const returnRate = row.gross_sales > 0 ? (row.returns_amount / row.gross_sales) * 100 : 0;
    const attainmentPct = row.sales_target > 0 ? (row.net_sales / row.sales_target) * 100 : 0;

    return {
      ...row,
      store_name,
      region,
      city,
      store_format,
      matchedInMaster,
      conversionRate,
      discountRate,
      returnRate,
      attainmentPct,
    };
  });

  const masterStoresWithoutSales = masterRows.filter(
    (m) => !activeStoreIds.has(m.store_id.trim().toUpperCase())
  );

  const matchRatePct =
    activeStoreIds.size > 0 && masterRows.length > 0
      ? (matchedStoreIds.size / activeStoreIds.size) * 100
      : masterRows.length === 0
      ? 0
      : 100;

  return {
    rows,
    audit: {
      totalSalesRows: salesRows.length,
      totalMasterStores: masterRows.length,
      matchedStoreIdsCount: matchedStoreIds.size,
      unmatchedSalesStoreIds: Array.from(unmatchedSalesStoreIds).sort(),
      masterStoresWithoutSales,
      regionMismatchCount,
      matchRatePct,
    },
  };
}

export function extractFilterOptions(rows: EnrichedSalesRow[], masterRows: StoreMasterRow[]) {
  const regions = new Set<string>();
  const formats = new Set<string>();
  const categories = new Set<string>();
  const cities = new Set<string>();
  const weeks = new Set<string>();
  const storesMap = new Map<string, { id: string; name: string; region: string }>();

  masterRows.forEach((m) => {
    if (m.region) regions.add(m.region);
    if (m.store_format) formats.add(m.store_format);
    if (m.city) cities.add(m.city);
    storesMap.set(m.store_id, { id: m.store_id, name: m.store_name, region: m.region });
  });

  rows.forEach((r) => {
    if (r.region) regions.add(r.region);
    if (r.store_format) formats.add(r.store_format);
    if (r.product_category) categories.add(r.product_category);
    if (r.city) cities.add(r.city);
    if (r.week_start_date) weeks.add(r.week_start_date);
    if (!storesMap.has(r.store_id)) {
      storesMap.set(r.store_id, { id: r.store_id, name: r.store_name, region: r.region });
    }
  });

  return {
    regions: Array.from(regions).sort(),
    storeFormats: Array.from(formats).sort(),
    productCategories: Array.from(categories).sort(),
    cities: Array.from(cities).sort(),
    weeks: Array.from(weeks).sort(),
    stores: Array.from(storesMap.values()).sort((a, b) => a.name.localeCompare(b.name)),
  };
}

export function applyFilters(rows: EnrichedSalesRow[], filters: FilterState): EnrichedSalesRow[] {
  const q = filters.searchQuery.trim().toLowerCase();

  return rows.filter((r) => {
    if (filters.region !== 'ALL' && r.region !== filters.region) return false;
    if (filters.storeFormat !== 'ALL' && r.store_format !== filters.storeFormat) return false;
    if (filters.productCategory !== 'ALL' && r.product_category !== filters.productCategory) return false;
    if (filters.city !== 'ALL' && r.city !== filters.city) return false;
    if (filters.storeId !== 'ALL' && r.store_id !== filters.storeId) return false;
    if (filters.startWeek && r.week_start_date < filters.startWeek) return false;
    if (filters.endWeek && r.week_start_date > filters.endWeek) return false;
    if (q) {
      const hay = `${r.store_id} ${r.store_name} ${r.city} ${r.region} ${r.store_format} ${r.product_category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function classifyStockoutRisk(stockoutRatePct: number): 'Nominal' | 'Watch' | 'Critical' {
  if (stockoutRatePct <= 3.0) return 'Nominal';
  if (stockoutRatePct <= 5.5) return 'Watch';
  return 'Critical';
}

export function computeKPIs(rows: EnrichedSalesRow[]): AggregatedKPIs {
  let netSales = 0;
  let grossSales = 0;
  let salesTarget = 0;
  let discountAmount = 0;
  let footfall = 0;
  let transactions = 0;
  let unitsSold = 0;
  let inventoryOnHand = 0;
  let stockouts = 0;
  let stockoutRowCount = 0;
  let returnsAmount = 0;
  let marketingSpend = 0;
  let ratingWeightedSum = 0;
  let ratingWeightTotal = 0;

  const storeSet = new Set<string>();
  const stockoutStoreSet = new Set<string>();
  const weekSet = new Set<string>();
  const latestWeekByStoreCat = new Map<string, { week: string; inv: number }>();

  rows.forEach((r) => {
    netSales += r.net_sales;
    grossSales += r.gross_sales;
    salesTarget += r.sales_target;
    discountAmount += r.discount_amount;
    footfall += r.footfall;
    transactions += r.transactions;
    unitsSold += r.units_sold;
    stockouts += r.stockouts;
    if (r.stockouts > 0) {
      stockoutRowCount += 1;
      stockoutStoreSet.add(r.store_id);
    }
    returnsAmount += r.returns_amount;
    marketingSpend += r.marketing_spend;

    const weight = r.transactions > 0 ? r.transactions : 1;
    if (r.customer_rating > 0) {
      ratingWeightedSum += r.customer_rating * weight;
      ratingWeightTotal += weight;
    }

    const invKey = `${r.store_id}::${r.product_category}`;
    const existing = latestWeekByStoreCat.get(invKey);
    if (!existing || r.week_start_date >= existing.week) {
      latestWeekByStoreCat.set(invKey, { week: r.week_start_date, inv: r.inventory_on_hand });
    }

    storeSet.add(r.store_id);
    weekSet.add(r.week_start_date);
  });

  latestWeekByStoreCat.forEach((v) => {
    inventoryOnHand += v.inv;
  });

  const attainmentPct = salesTarget > 0 ? (netSales / salesTarget) * 100 : 0;
  const salesVariance = netSales - salesTarget;
  const discountRatePct = grossSales > 0 ? (discountAmount / grossSales) * 100 : 0;
  const conversionRatePct = footfall > 0 ? (transactions / footfall) * 100 : 0;
  const avgBasketValue = transactions > 0 ? netSales / transactions : 0;
  const unitsPerTransaction = transactions > 0 ? unitsSold / transactions : 0;
  const avgSellingPrice = unitsSold > 0 ? netSales / unitsSold : 0;
  const stockoutRatePct = unitsSold + stockouts > 0 ? (stockouts / (unitsSold + stockouts)) * 100 : 0;
  const stockoutIncidencePct = rows.length > 0 ? (stockoutRowCount / rows.length) * 100 : 0;
  const avgWeeklyUnits = weekSet.size > 0 ? unitsSold / weekSet.size : unitsSold;
  const weeksOfSupply = avgWeeklyUnits > 0 ? inventoryOnHand / avgWeeklyUnits : 0;
  const stockoutRiskStatus = classifyStockoutRisk(stockoutRatePct);
  const returnRatePct = grossSales > 0 ? (returnsAmount / grossSales) * 100 : 0;
  const roas = marketingSpend > 0 ? netSales / marketingSpend : 0;
  const marketingPctOfNet = netSales > 0 ? (marketingSpend / netSales) * 100 : 0;
  const avgCustomerRating = ratingWeightTotal > 0 ? ratingWeightedSum / ratingWeightTotal : 0;

  return {
    netSales,
    grossSales,
    salesTarget,
    attainmentPct,
    salesVariance,
    discountAmount,
    discountRatePct,
    footfall,
    transactions,
    conversionRatePct,
    avgBasketValue,
    unitsSold,
    unitsPerTransaction,
    avgSellingPrice,
    inventoryOnHand,
    stockouts,
    stockoutRatePct,
    stockoutIncidencePct,
    storesWithStockouts: stockoutStoreSet.size,
    weeksOfSupply,
    stockoutRiskStatus,
    returnsAmount,
    returnRatePct,
    marketingSpend,
    roas,
    marketingPctOfNet,
    avgCustomerRating,
    activeStoreCount: storeSet.size,
    weekCount: weekSet.size,
  };
}

export function computeWeeklyTrends(rows: EnrichedSalesRow[]): WeeklyTrendPoint[] {
  const byWeek = new Map<
    string,
    {
      netSales: number;
      grossSales: number;
      salesTarget: number;
      footfall: number;
      transactions: number;
      discountAmount: number;
      returnsAmount: number;
      stockouts: number;
      marketingSpend: number;
      ratingSum: number;
      ratingWeight: number;
    }
  >();

  rows.forEach((r) => {
    const cur = byWeek.get(r.week_start_date) ?? {
      netSales: 0,
      grossSales: 0,
      salesTarget: 0,
      footfall: 0,
      transactions: 0,
      discountAmount: 0,
      returnsAmount: 0,
      stockouts: 0,
      marketingSpend: 0,
      ratingSum: 0,
      ratingWeight: 0,
    };

    cur.netSales += r.net_sales;
    cur.grossSales += r.gross_sales;
    cur.salesTarget += r.sales_target;
    cur.footfall += r.footfall;
    cur.transactions += r.transactions;
    cur.discountAmount += r.discount_amount;
    cur.returnsAmount += r.returns_amount;
    cur.stockouts += r.stockouts;
    cur.marketingSpend += r.marketing_spend;
    if (r.customer_rating > 0) {
      const w = r.transactions > 0 ? r.transactions : 1;
      cur.ratingSum += r.customer_rating * w;
      cur.ratingWeight += w;
    }

    byWeek.set(r.week_start_date, cur);
  });

  const sortedWeeks = Array.from(byWeek.entries()).sort(([a], [b]) => a.localeCompare(b));
  const years = new Set(
    sortedWeeks
      .map(([w]) => (/^\d{4}-/.test(w) ? w.slice(0, 4) : ''))
      .filter(Boolean)
  );
  const multiYear = years.size > 1;

  return sortedWeeks.map(([week, d]) => ({
    week,
    label: formatShortWeek(week, multiYear),
    fullLabel: formatWeekDisplay(week),
    netSales: d.netSales,
    grossSales: d.grossSales,
    salesTarget: d.salesTarget,
    attainmentPct: d.salesTarget > 0 ? (d.netSales / d.salesTarget) * 100 : 0,
    footfall: d.footfall,
    transactions: d.transactions,
    conversionRatePct: d.footfall > 0 ? (d.transactions / d.footfall) * 100 : 0,
    discountAmount: d.discountAmount,
    returnsAmount: d.returnsAmount,
    stockouts: d.stockouts,
    marketingSpend: d.marketingSpend,
    avgRating: d.ratingWeight > 0 ? d.ratingSum / d.ratingWeight : 0,
  }));
}

export function computeRegionSummaries(rows: EnrichedSalesRow[]): RegionPerformanceSummary[] {
  const map = new Map<
    string,
    {
      stores: Set<string>;
      netSales: number;
      grossSales: number;
      salesTarget: number;
      footfall: number;
      transactions: number;
      unitsSold: number;
      discountAmount: number;
      returnsAmount: number;
      stockouts: number;
      stockoutRows: number;
      totalRows: number;
      latestInv: Map<string, { week: string; inv: number }>;
      marketingSpend: number;
      ratingSum: number;
      ratingWeight: number;
    }
  >();

  rows.forEach((r) => {
    const cur = map.get(r.region) ?? {
      stores: new Set<string>(),
      netSales: 0,
      grossSales: 0,
      salesTarget: 0,
      footfall: 0,
      transactions: 0,
      unitsSold: 0,
      discountAmount: 0,
      returnsAmount: 0,
      stockouts: 0,
      stockoutRows: 0,
      totalRows: 0,
      latestInv: new Map(),
      marketingSpend: 0,
      ratingSum: 0,
      ratingWeight: 0,
    };

    cur.stores.add(r.store_id);
    cur.netSales += r.net_sales;
    cur.grossSales += r.gross_sales;
    cur.salesTarget += r.sales_target;
    cur.footfall += r.footfall;
    cur.transactions += r.transactions;
    cur.unitsSold += r.units_sold;
    cur.discountAmount += r.discount_amount;
    cur.returnsAmount += r.returns_amount;
    cur.stockouts += r.stockouts;
    cur.totalRows += 1;
    if (r.stockouts > 0) cur.stockoutRows += 1;
    cur.marketingSpend += r.marketing_spend;

    const invKey = `${r.store_id}::${r.product_category}`;
    const prevInv = cur.latestInv.get(invKey);
    if (!prevInv || r.week_start_date >= prevInv.week) {
      cur.latestInv.set(invKey, { week: r.week_start_date, inv: r.inventory_on_hand });
    }

    if (r.customer_rating > 0) {
      const w = r.transactions > 0 ? r.transactions : 1;
      cur.ratingSum += r.customer_rating * w;
      cur.ratingWeight += w;
    }

    map.set(r.region, cur);
  });

  return Array.from(map.entries())
    .map(([region, d]) => {
      let inv = 0;
      d.latestInv.forEach((v) => {
        inv += v.inv;
      });
      const stockoutRatePct =
        d.unitsSold + d.stockouts > 0 ? (d.stockouts / (d.unitsSold + d.stockouts)) * 100 : 0;
      return {
        region,
        storeCount: d.stores.size,
        netSales: d.netSales,
        grossSales: d.grossSales,
        salesTarget: d.salesTarget,
        attainmentPct: d.salesTarget > 0 ? (d.netSales / d.salesTarget) * 100 : 0,
        variance: d.netSales - d.salesTarget,
        footfall: d.footfall,
        transactions: d.transactions,
        conversionRatePct: d.footfall > 0 ? (d.transactions / d.footfall) * 100 : 0,
        unitsSold: d.unitsSold,
        discountRatePct: d.grossSales > 0 ? (d.discountAmount / d.grossSales) * 100 : 0,
        returnRatePct: d.grossSales > 0 ? (d.returnsAmount / d.grossSales) * 100 : 0,
        stockouts: d.stockouts,
        stockoutRatePct,
        stockoutIncidencePct: d.totalRows > 0 ? (d.stockoutRows / d.totalRows) * 100 : 0,
        stockoutRiskLabel: classifyStockoutRisk(stockoutRatePct),
        inventoryOnHand: inv,
        marketingSpend: d.marketingSpend,
        roas: d.marketingSpend > 0 ? d.netSales / d.marketingSpend : 0,
        avgRating: d.ratingWeight > 0 ? d.ratingSum / d.ratingWeight : 0,
      };
    })
    .sort((a, b) => b.netSales - a.netSales);
}

export function computeCategorySummaries(rows: EnrichedSalesRow[]): CategoryPerformanceSummary[] {
  const map = new Map<
    string,
    {
      netSales: number;
      grossSales: number;
      salesTarget: number;
      unitsSold: number;
      discountAmount: number;
      returnsAmount: number;
      stockouts: number;
      latestInv: Map<string, { week: string; inv: number }>;
    }
  >();

  let totalNet = 0;

  rows.forEach((r) => {
    totalNet += r.net_sales;
    const cur = map.get(r.product_category) ?? {
      netSales: 0,
      grossSales: 0,
      salesTarget: 0,
      unitsSold: 0,
      discountAmount: 0,
      returnsAmount: 0,
      stockouts: 0,
      latestInv: new Map(),
    };

    cur.netSales += r.net_sales;
    cur.grossSales += r.gross_sales;
    cur.salesTarget += r.sales_target;
    cur.unitsSold += r.units_sold;
    cur.discountAmount += r.discount_amount;
    cur.returnsAmount += r.returns_amount;
    cur.stockouts += r.stockouts;

    const prevInv = cur.latestInv.get(r.store_id);
    if (!prevInv || r.week_start_date >= prevInv.week) {
      cur.latestInv.set(r.store_id, { week: r.week_start_date, inv: r.inventory_on_hand });
    }

    map.set(r.product_category, cur);
  });

  return Array.from(map.entries())
    .map(([category, d]) => {
      let inv = 0;
      d.latestInv.forEach((v) => {
        inv += v.inv;
      });
      return {
        category,
        netSales: d.netSales,
        grossSales: d.grossSales,
        salesTarget: d.salesTarget,
        attainmentPct: d.salesTarget > 0 ? (d.netSales / d.salesTarget) * 100 : 0,
        unitsSold: d.unitsSold,
        discountAmount: d.discountAmount,
        discountRatePct: d.grossSales > 0 ? (d.discountAmount / d.grossSales) * 100 : 0,
        returnsAmount: d.returnsAmount,
        returnRatePct: d.grossSales > 0 ? (d.returnsAmount / d.grossSales) * 100 : 0,
        stockouts: d.stockouts,
        inventoryOnHand: inv,
        shareOfNetSalesPct: totalNet > 0 ? (d.netSales / totalNet) * 100 : 0,
      };
    })
    .sort((a, b) => b.netSales - a.netSales);
}

export function computeFormatSummaries(rows: EnrichedSalesRow[]): FormatPerformanceSummary[] {
  const map = new Map<
    string,
    {
      stores: Set<string>;
      netSales: number;
      salesTarget: number;
      footfall: number;
      transactions: number;
      stockouts: number;
      ratingSum: number;
      ratingWeight: number;
    }
  >();

  rows.forEach((r) => {
    const cur = map.get(r.store_format) ?? {
      stores: new Set<string>(),
      netSales: 0,
      salesTarget: 0,
      footfall: 0,
      transactions: 0,
      stockouts: 0,
      ratingSum: 0,
      ratingWeight: 0,
    };

    cur.stores.add(r.store_id);
    cur.netSales += r.net_sales;
    cur.salesTarget += r.sales_target;
    cur.footfall += r.footfall;
    cur.transactions += r.transactions;
    cur.stockouts += r.stockouts;
    if (r.customer_rating > 0) {
      const w = r.transactions > 0 ? r.transactions : 1;
      cur.ratingSum += r.customer_rating * w;
      cur.ratingWeight += w;
    }
    map.set(r.store_format, cur);
  });

  return Array.from(map.entries())
    .map(([format, d]) => ({
      format,
      storeCount: d.stores.size,
      netSales: d.netSales,
      salesTarget: d.salesTarget,
      attainmentPct: d.salesTarget > 0 ? (d.netSales / d.salesTarget) * 100 : 0,
      netSalesPerStore: d.stores.size > 0 ? d.netSales / d.stores.size : 0,
      footfall: d.footfall,
      transactions: d.transactions,
      conversionRatePct: d.footfall > 0 ? (d.transactions / d.footfall) * 100 : 0,
      avgBasketValue: d.transactions > 0 ? d.netSales / d.transactions : 0,
      avgRating: d.ratingWeight > 0 ? d.ratingSum / d.ratingWeight : 0,
      stockouts: d.stockouts,
    }))
    .sort((a, b) => b.netSalesPerStore - a.netSalesPerStore);
}

export function computeStoreSummaries(rows: EnrichedSalesRow[]): StorePerformanceSummary[] {
  const map = new Map<
    string,
    {
      storeId: string;
      storeName: string;
      region: string;
      city: string;
      storeFormat: string;
      matchedInMaster: boolean;
      netSales: number;
      grossSales: number;
      salesTarget: number;
      footfall: number;
      transactions: number;
      unitsSold: number;
      discountAmount: number;
      returnsAmount: number;
      stockouts: number;
      latestInv: Map<string, { week: string; inv: number }>;
      marketingSpend: number;
      ratingSum: number;
      ratingWeight: number;
    }
  >();

  rows.forEach((r) => {
    const cur = map.get(r.store_id) ?? {
      storeId: r.store_id,
      storeName: r.store_name,
      region: r.region,
      city: r.city,
      storeFormat: r.store_format,
      matchedInMaster: r.matchedInMaster,
      netSales: 0,
      grossSales: 0,
      salesTarget: 0,
      footfall: 0,
      transactions: 0,
      unitsSold: 0,
      discountAmount: 0,
      returnsAmount: 0,
      stockouts: 0,
      latestInv: new Map(),
      marketingSpend: 0,
      ratingSum: 0,
      ratingWeight: 0,
    };

    cur.netSales += r.net_sales;
    cur.grossSales += r.gross_sales;
    cur.salesTarget += r.sales_target;
    cur.footfall += r.footfall;
    cur.transactions += r.transactions;
    cur.unitsSold += r.units_sold;
    cur.discountAmount += r.discount_amount;
    cur.returnsAmount += r.returns_amount;
    cur.stockouts += r.stockouts;
    cur.marketingSpend += r.marketing_spend;

    const prevInv = cur.latestInv.get(r.product_category);
    if (!prevInv || r.week_start_date >= prevInv.week) {
      cur.latestInv.set(r.product_category, { week: r.week_start_date, inv: r.inventory_on_hand });
    }

    if (r.customer_rating > 0) {
      const w = r.transactions > 0 ? r.transactions : 1;
      cur.ratingSum += r.customer_rating * w;
      cur.ratingWeight += w;
    }

    map.set(r.store_id, cur);
  });

  return Array.from(map.values())
    .map((d) => {
      let inv = 0;
      d.latestInv.forEach((v) => {
        inv += v.inv;
      });
      const stockoutRatePct =
        d.unitsSold + d.stockouts > 0 ? (d.stockouts / (d.unitsSold + d.stockouts)) * 100 : 0;
      return {
        storeId: d.storeId,
        storeName: d.storeName,
        region: d.region,
        city: d.city,
        storeFormat: d.storeFormat,
        matchedInMaster: d.matchedInMaster,
        netSales: d.netSales,
        grossSales: d.grossSales,
        salesTarget: d.salesTarget,
        attainmentPct: d.salesTarget > 0 ? (d.netSales / d.salesTarget) * 100 : 0,
        variance: d.netSales - d.salesTarget,
        footfall: d.footfall,
        transactions: d.transactions,
        conversionRatePct: d.footfall > 0 ? (d.transactions / d.footfall) * 100 : 0,
        unitsSold: d.unitsSold,
        discountRatePct: d.grossSales > 0 ? (d.discountAmount / d.grossSales) * 100 : 0,
        returnRatePct: d.grossSales > 0 ? (d.returnsAmount / d.grossSales) * 100 : 0,
        inventoryOnHand: inv,
        stockouts: d.stockouts,
        stockoutRatePct,
        stockoutRiskLabel: classifyStockoutRisk(stockoutRatePct),
        marketingSpend: d.marketingSpend,
        roas: d.marketingSpend > 0 ? d.netSales / d.marketingSpend : 0,
        avgRating: d.ratingWeight > 0 ? d.ratingSum / d.ratingWeight : 0,
      };
    })
    .sort((a, b) => b.netSales - a.netSales);
}

export function generateBusinessInsights(
  kpis: AggregatedKPIs,
  regions: RegionPerformanceSummary[],
  categories: CategoryPerformanceSummary[],
  formats: FormatPerformanceSummary[],
  stores: StorePerformanceSummary[],
  trends: WeeklyTrendPoint[],
  audit: JoinAuditSummary
): BusinessInsight[] {
  const insights: BusinessInsight[] = [];

  if (stores.length === 0) {
    return insights;
  }

  // 1. Regional leader vs laggard
  if (regions.length >= 2) {
    const sortedByAttain = [...regions].sort((a, b) => b.attainmentPct - a.attainmentPct);
    const leader = sortedByAttain[0];
    const laggard = sortedByAttain[sortedByAttain.length - 1];

    insights.push({
      id: 'region-leader',
      domain: 'Regional Growth',
      severity: leader.attainmentPct >= 100 ? 'positive' : 'opportunity',
      title: `${leader.region} leads chain target attainment at ${formatPercent(leader.attainmentPct)}`,
      summary: `${leader.region} generated ${formatCurrency(leader.netSales, true)} across ${leader.storeCount} stores (${leader.variance >= 0 ? '+' : ''}${formatCurrency(leader.variance, true)} vs. target) with ${formatPercent(leader.conversionRatePct)} shopper conversion.`,
      metricLabel: 'Target Surplus',
      metricValue: `${leader.variance >= 0 ? '+' : ''}${formatCurrency(leader.variance, true)}`,
      recommendation: `Replicate ${leader.region}'s merchandising mix and conversion playbook across lower-attaining regions, especially ${laggard.region}.`,
      filterAction: {
        label: `Focus ${leader.region}`,
        patch: { region: leader.region },
      },
    });

    if (laggard.attainmentPct < 100) {
      insights.push({
        id: 'region-gap',
        domain: 'Target Variance',
        severity: laggard.attainmentPct < 94 ? 'critical' : 'warning',
        title: `${laggard.region} trails target by ${formatCurrency(Math.abs(laggard.variance), true)}`,
        summary: `${laggard.region} achieved ${formatPercent(laggard.attainmentPct)} attainment with ${formatPercent(laggard.conversionRatePct)} conversion and ${laggard.stockouts.toLocaleString()} stockout incidents.`,
        metricLabel: 'Target Gap',
        metricValue: formatCurrency(laggard.variance, true),
        recommendation: `Audit store-level replenishment and localized promotional cadence in ${laggard.region} to close the revenue gap.`,
        filterAction: {
          label: `Inspect ${laggard.region}`,
          patch: { region: laggard.region },
        },
      });
    }
  }

  // 2. Stockout & Customer Rating Risk
  const highStockoutRegion = [...regions].sort((a, b) => b.stockouts - a.stockouts)[0];
  if (highStockoutRegion && highStockoutRegion.stockouts > 0) {
    const shareOfStockouts =
      kpis.stockouts > 0 ? (highStockoutRegion.stockouts / kpis.stockouts) * 100 : 0;
    insights.push({
      id: 'stockout-risk',
      domain: 'Inventory & Fulfillment',
      severity: highStockoutRegion.avgRating < 4.1 || shareOfStockouts > 28 ? 'critical' : 'warning',
      title: `Stockout pressure concentrated in ${highStockoutRegion.region} (${formatPercent(shareOfStockouts, 0)} of chain stockouts)`,
      summary: `${highStockoutRegion.region} logged ${highStockoutRegion.stockouts.toLocaleString()} stockout events alongside an average rating of ${highStockoutRegion.avgRating.toFixed(2)} / 5.00.`,
      metricLabel: 'Stockout Share',
      metricValue: `${highStockoutRegion.stockouts.toLocaleString()} units`,
      recommendation: `Prioritize safety-stock reallocation into ${highStockoutRegion.region} high-velocity SKUs before peak weekend traffic.`,
      filterAction: {
        label: `View ${highStockoutRegion.region}`,
        patch: { region: highStockoutRegion.region },
      },
    });
  }

  // 3. Discount & Margin Leakage
  const highestDiscountRegion = [...regions].sort((a, b) => b.discountRatePct - a.discountRatePct)[0];
  const highestReturnCat = [...categories].sort((a, b) => b.returnRatePct - a.returnRatePct)[0];
  if (highestDiscountRegion && highestDiscountRegion.discountRatePct > kpis.discountRatePct * 1.12) {
    insights.push({
      id: 'discount-leakage',
      domain: 'Margin & Pricing',
      severity: 'warning',
      title: `Elevated markdowns in ${highestDiscountRegion.region} (${formatPercent(highestDiscountRegion.discountRatePct)} discount rate)`,
      summary: `${highestDiscountRegion.region} discounts ${formatPercent(highestDiscountRegion.discountRatePct)} of gross sales vs. the ${formatPercent(kpis.discountRatePct)} chain average, compressing net realization.`,
      metricLabel: 'Discount Delta',
      metricValue: `+${formatPercent(highestDiscountRegion.discountRatePct - kpis.discountRatePct)}`,
      recommendation: `Tighten store-level promo approval thresholds in ${highestDiscountRegion.region} and shift to targeted bundle offers.`,
      filterAction: {
        label: `Filter ${highestDiscountRegion.region}`,
        patch: { region: highestDiscountRegion.region },
      },
    });
  } else if (highestReturnCat) {
    insights.push({
      id: 'category-returns',
      domain: 'Returns & Quality',
      severity: highestReturnCat.returnRatePct > 6 ? 'warning' : 'opportunity',
      title: `${highestReturnCat.category} carries highest return rate at ${formatPercent(highestReturnCat.returnRatePct)}`,
      summary: `${highestReturnCat.category} generated ${formatCurrency(highestReturnCat.returnsAmount, true)} in returns on ${formatCurrency(highestReturnCat.grossSales, true)} gross sales (${formatPercent(highestReturnCat.shareOfNetSalesPct)} of net revenue).`,
      metricLabel: 'Return Volume',
      metricValue: formatCurrency(highestReturnCat.returnsAmount, true),
      recommendation: `Review sizing, packaging, or pre-purchase guidance in ${highestReturnCat.category} to recover gross-to-net margin.`,
      filterAction: {
        label: `Filter ${highestReturnCat.category}`,
        patch: { productCategory: highestReturnCat.category },
      },
    });
  }

  // 4. Store Format & Conversion Efficiency
  if (formats.length >= 2) {
    const topConvFormat = [...formats].sort((a, b) => b.conversionRatePct - a.conversionRatePct)[0];
    const topRevFormat = [...formats].sort((a, b) => b.netSalesPerStore - a.netSalesPerStore)[0];
    insights.push({
      id: 'format-efficiency',
      domain: 'Format & Conversion',
      severity: 'opportunity',
      title: `${topConvFormat.format} converts at ${formatPercent(topConvFormat.conversionRatePct)} vs. ${topRevFormat.format} volume lead`,
      summary: `${topConvFormat.format} achieves the highest visitor conversion across ${topConvFormat.storeCount} stores, while ${topRevFormat.format} averages ${formatCurrency(topRevFormat.netSalesPerStore, true)} net sales per store.`,
      metricLabel: 'Top Format Conv.',
      metricValue: formatPercent(topConvFormat.conversionRatePct),
      recommendation: `Apply ${topConvFormat.format} checkout and assisted-selling practices to higher-footfall ${topRevFormat.format} locations.`,
      filterAction: {
        label: `Filter ${topConvFormat.format}`,
        patch: { storeFormat: topConvFormat.format },
      },
    });
  }

  // 5. Marketing ROAS & Recent Momentum
  if (trends.length >= 3) {
    const latest = trends[trends.length - 1];
    const prev = trends[trends.length - 2];
    const wowPct = prev.netSales > 0 ? ((latest.netSales - prev.netSales) / prev.netSales) * 100 : 0;
    insights.push({
      id: 'momentum-roas',
      domain: 'Demand Momentum',
      severity: wowPct >= 0 ? 'positive' : 'warning',
      title: `Latest week (${latest.label}) moved ${wowPct >= 0 ? '+' : ''}${formatPercent(wowPct)} WoW at ${kpis.roas.toFixed(1)}x ROAS`,
      summary: `Chain-wide marketing spend of ${formatCurrency(kpis.marketingSpend, true)} delivered ${formatCurrency(kpis.netSales, true)} net sales (${formatPercent(kpis.marketingPctOfNet)} of net revenue).`,
      metricLabel: 'Blended ROAS',
      metricValue: `${kpis.roas.toFixed(1)}x`,
      recommendation:
        wowPct >= 0
          ? 'Maintain media allocation in top-ROAS stores while monitoring inventory depth ahead of next week.'
          : 'Rebalance marketing spend toward high-conversion regions where traffic momentum softened.',
    });
  }

  // 6. Store Master Reconciliation Check (when Store Master is loaded & discrepancies exist)
  if (
    audit.totalMasterStores > 0 &&
    (audit.unmatchedSalesStoreIds.length > 0 ||
      audit.masterStoresWithoutSales.length > 0 ||
      audit.regionMismatchCount > 0)
  ) {
    insights.push({
      id: 'master-reconciliation',
      domain: 'Workbook Governance',
      severity: 'warning',
      title: `Store Master reconciliation flagged ${audit.unmatchedSalesStoreIds.length + audit.masterStoresWithoutSales.length + audit.regionMismatchCount} data variance(s)`,
      summary: `${audit.unmatchedSalesStoreIds.length} sales store ID(s) missing from Store_Master, ${audit.masterStoresWithoutSales.length} master store(s) with no sales rows, and ${audit.regionMismatchCount} region attribute override(s).`,
      metricLabel: 'Join Coverage',
      metricValue: formatPercent(audit.matchRatePct),
      recommendation: 'Review the reconciliation audit table in Data Sources to align Store_Master.xlsx and POS weekly extracts.',
    });
  }

  return insights;
}
