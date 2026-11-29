export const WEEKLY_SALES_COLUMNS = [
  'week_start_date',
  'region',
  'store_id',
  'store_name',
  'city',
  'store_format',
  'product_category',
  'footfall',
  'transactions',
  'units_sold',
  'gross_sales',
  'discount_amount',
  'net_sales',
  'sales_target',
  'inventory_on_hand',
  'stockouts',
  'returns_amount',
  'customer_rating',
  'marketing_spend',
] as const;

export const STORE_MASTER_COLUMNS = [
  'store_id',
  'store_name',
  'region',
  'city',
  'store_format',
] as const;

export type WeeklySalesColumn = (typeof WEEKLY_SALES_COLUMNS)[number];
export type StoreMasterColumn = (typeof STORE_MASTER_COLUMNS)[number];

export interface WeeklySalesRow {
  week_start_date: string;
  region: string;
  store_id: string;
  store_name: string;
  city: string;
  store_format: string;
  product_category: string;
  footfall: number;
  transactions: number;
  units_sold: number;
  gross_sales: number;
  discount_amount: number;
  net_sales: number;
  sales_target: number;
  inventory_on_hand: number;
  stockouts: number;
  returns_amount: number;
  customer_rating: number;
  marketing_spend: number;
}

export interface StoreMasterRow {
  store_id: string;
  store_name: string;
  region: string;
  city: string;
  store_format: string;
}

export interface EnrichedSalesRow extends WeeklySalesRow {
  matchedInMaster: boolean;
  conversionRate: number;
  discountRate: number;
  returnRate: number;
  attainmentPct: number;
}

export interface FileUploadStatus {
  fileName: string;
  sheetName: string;
  availableSheets: string[];
  rowCount: number;
  uploadedAt: string;
  isSample: boolean;
  detectedColumns: string[];
  missingColumns: string[];
  extraColumns: string[];
  warnings: string[];
}

export interface FilterState {
  region: string;
  storeFormat: string;
  productCategory: string;
  city: string;
  storeId: string;
  startWeek: string;
  endWeek: string;
  searchQuery: string;
}

export interface AggregatedKPIs {
  netSales: number;
  grossSales: number;
  salesTarget: number;
  attainmentPct: number;
  salesVariance: number;
  discountAmount: number;
  discountRatePct: number;
  footfall: number;
  transactions: number;
  conversionRatePct: number;
  avgBasketValue: number;
  unitsSold: number;
  unitsPerTransaction: number;
  avgSellingPrice: number;
  inventoryOnHand: number;
  stockouts: number;
  stockoutRatePct: number;
  stockoutIncidencePct: number;
  storesWithStockouts: number;
  weeksOfSupply: number;
  stockoutRiskStatus: 'Nominal' | 'Watch' | 'Critical';
  returnsAmount: number;
  returnRatePct: number;
  marketingSpend: number;
  roas: number;
  marketingPctOfNet: number;
  avgCustomerRating: number;
  activeStoreCount: number;
  weekCount: number;
}

export interface WeeklyTrendPoint {
  week: string;
  label: string;
  fullLabel: string;
  netSales: number;
  grossSales: number;
  salesTarget: number;
  attainmentPct: number;
  footfall: number;
  transactions: number;
  conversionRatePct: number;
  discountAmount: number;
  returnsAmount: number;
  stockouts: number;
  marketingSpend: number;
  avgRating: number;
}

export interface RegionPerformanceSummary {
  region: string;
  storeCount: number;
  netSales: number;
  grossSales: number;
  salesTarget: number;
  attainmentPct: number;
  variance: number;
  footfall: number;
  transactions: number;
  conversionRatePct: number;
  unitsSold: number;
  discountRatePct: number;
  returnRatePct: number;
  stockouts: number;
  stockoutRatePct: number;
  stockoutIncidencePct: number;
  stockoutRiskLabel: 'Nominal' | 'Watch' | 'Critical';
  inventoryOnHand: number;
  marketingSpend: number;
  roas: number;
  avgRating: number;
}

export interface CategoryPerformanceSummary {
  category: string;
  netSales: number;
  grossSales: number;
  salesTarget: number;
  attainmentPct: number;
  unitsSold: number;
  discountAmount: number;
  discountRatePct: number;
  returnsAmount: number;
  returnRatePct: number;
  stockouts: number;
  inventoryOnHand: number;
  shareOfNetSalesPct: number;
}

export interface FormatPerformanceSummary {
  format: string;
  storeCount: number;
  netSales: number;
  salesTarget: number;
  attainmentPct: number;
  netSalesPerStore: number;
  footfall: number;
  transactions: number;
  conversionRatePct: number;
  avgBasketValue: number;
  avgRating: number;
  stockouts: number;
}

export interface StorePerformanceSummary {
  storeId: string;
  storeName: string;
  region: string;
  city: string;
  storeFormat: string;
  matchedInMaster: boolean;
  netSales: number;
  grossSales: number;
  salesTarget: number;
  attainmentPct: number;
  variance: number;
  footfall: number;
  transactions: number;
  conversionRatePct: number;
  unitsSold: number;
  discountRatePct: number;
  returnRatePct: number;
  inventoryOnHand: number;
  stockouts: number;
  stockoutRatePct: number;
  stockoutRiskLabel: 'Nominal' | 'Watch' | 'Critical';
  marketingSpend: number;
  roas: number;
  avgRating: number;
}

export interface JoinAuditSummary {
  totalSalesRows: number;
  totalMasterStores: number;
  matchedStoreIdsCount: number;
  unmatchedSalesStoreIds: string[];
  masterStoresWithoutSales: StoreMasterRow[];
  regionMismatchCount: number;
  matchRatePct: number;
}

export type InsightSeverity = 'critical' | 'warning' | 'opportunity' | 'positive';

export interface BusinessInsight {
  id: string;
  domain: string;
  severity: InsightSeverity;
  title: string;
  summary: string;
  metricLabel: string;
  metricValue: string;
  recommendation: string;
  filterAction?: {
    label: string;
    patch: Partial<FilterState>;
  };
}

export type WorkspaceTab = 'overview' | 'regions' | 'stores' | 'sources';
