import * as XLSX from 'xlsx';
import {
  FileUploadStatus,
  STORE_MASTER_COLUMNS,
  StoreMasterRow,
  StorePerformanceSummary,
  WEEKLY_SALES_COLUMNS,
  WeeklySalesRow,
} from '../types/retail';
import { generateSampleWeeklySales, SAMPLE_STORE_MASTER } from './sampleData';

function normalizeHeaderKey(header: string): string {
  return String(header ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s\-]+/g, '_');
}

function parseNumeric(value: unknown): number {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : 0;
  }
  if (value === null || value === undefined || value === '') return 0;
  const cleaned = String(value).replace(/[$,%\s,]/g, '');
  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

const MONTH_NAMES: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

function toIsoDateString(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (
    dt.getUTCFullYear() !== year ||
    dt.getUTCMonth() !== month - 1 ||
    dt.getUTCDate() !== day
  ) {
    return null;
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function expandTwoDigitYear(yr: number): number {
  if (yr >= 100) return yr;
  return yr >= 70 ? 1900 + yr : 2000 + yr;
}

function isoWeekToMonday(year: number, week: number): string | null {
  if (week < 1 || week > 53) return null;
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const dayOfWeek = jan4.getUTCDay() || 7; // 1 (Mon) .. 7 (Sun)
  const week1Monday = new Date(jan4.getTime() - (dayOfWeek - 1) * 86_400_000);
  const target = new Date(week1Monday.getTime() + (week - 1) * 7 * 86_400_000);
  return toIsoDateString(target.getUTCFullYear(), target.getUTCMonth() + 1, target.getUTCDate());
}

function detectDMYPreference(values: unknown[]): boolean {
  let dmyEvidence = 0;
  let mdyEvidence = 0;

  for (const raw of values) {
    if (typeof raw !== 'string') continue;
    const str = raw.trim().replace(/\s+\d{1,2}:\d{2}(:\d{2})?(\s*[ap]m)?$/i, '');
    const m = /^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/.exec(str);
    if (!m) continue;
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a > 12 && b <= 12) dmyEvidence += 1;
    else if (b > 12 && a <= 12) mdyEvidence += 1;
  }

  return dmyEvidence > mdyEvidence;
}

function parseExcelDate(value: unknown, preferDMY = false): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    // Compensate for SheetJS floating-point 23:59:59 rounding if a Date object is ever passed
    const adjusted = new Date(value.getTime() + 6 * 3_600_000);
    return (
      toIsoDateString(
        adjusted.getUTCFullYear(),
        adjusted.getUTCMonth() + 1,
        adjusted.getUTCDate()
      ) ?? ''
    );
  }

  // Handle numeric values (Excel serial dates or YYYYMMDD integers)
  if (typeof value === 'number' && Number.isFinite(value)) {
    const intVal = Math.trunc(value);
    if (intVal >= 19000101 && intVal <= 21001231) {
      const s = String(intVal);
      const iso = toIsoDateString(Number(s.slice(0, 4)), Number(s.slice(4, 6)), Number(s.slice(6, 8)));
      if (iso) return iso;
    }
    if (value >= 1 && value <= 2958465) {
      const parsed = XLSX.SSF.parse_date_code(value);
      if (parsed && parsed.y && parsed.m && parsed.d) {
        const iso = toIsoDateString(parsed.y, parsed.m, parsed.d);
        if (iso) return iso;
      }
    }
  }

  const rawStr = String(value ?? '').trim();
  if (!rawStr) return '';

  // Numeric string (either YYYYMMDD or Excel serial number stored as text)
  if (/^\d+(\.\d+)?$/.test(rawStr)) {
    const num = Number(rawStr);
    if (/^\d{8}$/.test(rawStr)) {
      const iso = toIsoDateString(
        Number(rawStr.slice(0, 4)),
        Number(rawStr.slice(4, 6)),
        Number(rawStr.slice(6, 8))
      );
      if (iso) return iso;
    }
    if (num >= 20000 && num <= 100000) {
      const parsed = XLSX.SSF.parse_date_code(num);
      if (parsed && parsed.y && parsed.m && parsed.d) {
        const iso = toIsoDateString(parsed.y, parsed.m, parsed.d);
        if (iso) return iso;
      }
    }
  }

  // Strip optional "Week of " prefix and optional trailing timestamp
  const str = rawStr
    .replace(/^week\s*(?:of|starting|start)?\s*[:\-]?\s*/i, '')
    .replace(/[T\s]+\d{1,2}:\d{2}(:\d{2}(\.\d+)?)?(\s*[ap]m)?(Z|[+-]\d{2}:?\d{2})?$/i, '')
    .trim();

  // YYYY-MM-DD, YYYY/MM/DD, YYYY.MM.DD
  const ymdMatch = /^(\d{4})[\/\-\.](\d{1,2})[\/\-\.](\d{1,2})$/.exec(str);
  if (ymdMatch) {
    const iso = toIsoDateString(Number(ymdMatch[1]), Number(ymdMatch[2]), Number(ymdMatch[3]));
    if (iso) return iso;
  }

  // ISO Week: 2026-W03, 2026W03, W03-2026, W03 2026
  const isoWeekA = /^(\d{4})[\s\-_]?W(\d{1,2})$/i.exec(str);
  if (isoWeekA) {
    const iso = isoWeekToMonday(Number(isoWeekA[1]), Number(isoWeekA[2]));
    if (iso) return iso;
  }
  const isoWeekB = /^W(\d{1,2})[\s\-_\/]+(\d{4})$/i.exec(str);
  if (isoWeekB) {
    const iso = isoWeekToMonday(Number(isoWeekB[2]), Number(isoWeekB[1]));
    if (iso) return iso;
  }

  // DD-MMM-YYYY / DD MMM YY / D-MMM-YYYY (e.g. 05-Jan-26, 19 Nov 2026)
  const dMonY = /^(\d{1,2})[\s\-\.\/]+([a-zA-Z]{3,9})[\s\-\.\/,]+(\d{2,4})$/.exec(str);
  if (dMonY) {
    const month = MONTH_NAMES[dMonY[2].toLowerCase()];
    if (month) {
      const iso = toIsoDateString(expandTwoDigitYear(Number(dMonY[3])), month, Number(dMonY[1]));
      if (iso) return iso;
    }
  }

  // MMM DD, YYYY / MMM-DD-YY (e.g. Jan 5, 2026, Nov-23-26)
  const monDY = /^([a-zA-Z]{3,9})[\s\-\.\/]+(\d{1,2})(?:st|nd|rd|th)?[\s,\/\-\.]+(\d{2,4})$/i.exec(str);
  if (monDY) {
    const month = MONTH_NAMES[monDY[1].toLowerCase()];
    if (month) {
      const iso = toIsoDateString(expandTwoDigitYear(Number(monDY[3])), month, Number(monDY[2]));
      if (iso) return iso;
    }
  }

  // Numeric DD/MM/YYYY or MM/DD/YYYY (also -, .)
  const slashMatch = /^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{2,4})$/.exec(str);
  if (slashMatch) {
    const a = Number(slashMatch[1]);
    const b = Number(slashMatch[2]);
    const year = expandTwoDigitYear(Number(slashMatch[3]));

    let month: number;
    let day: number;
    if (a > 12) {
      day = a;
      month = b;
    } else if (b > 12) {
      month = a;
      day = b;
    } else if (preferDMY) {
      day = a;
      month = b;
    } else {
      month = a;
      day = b;
    }

    const iso = toIsoDateString(year, month, day);
    if (iso) return iso;
  }

  // Last resort native Date parser
  const parsedDate = new Date(rawStr);
  if (!Number.isNaN(parsedDate.getTime())) {
    const iso = toIsoDateString(
      parsedDate.getFullYear(),
      parsedDate.getMonth() + 1,
      parsedDate.getDate()
    );
    if (iso) return iso;
  }

  return rawStr;
}

function buildNormalizedRow(raw: Record<string, unknown>): Record<string, unknown> {
  const normalized: Record<string, unknown> = {};
  Object.entries(raw).forEach(([k, v]) => {
    normalized[normalizeHeaderKey(k)] = v;
  });
  return normalized;
}

export interface ParsedSalesWorkbook {
  rows: WeeklySalesRow[];
  status: FileUploadStatus;
}

export interface ParsedMasterWorkbook {
  rows: StoreMasterRow[];
  status: FileUploadStatus;
}

export async function parseWeeklySalesFile(
  file: File,
  preferredSheet?: string
): Promise<ParsedSalesWorkbook> {
  const buffer = await file.arrayBuffer();
  // Read with cellDates: false so Excel serial numbers stay exact integers without timezone drift
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  const availableSheets = workbook.SheetNames;
  const sheetName =
    preferredSheet && availableSheets.includes(preferredSheet)
      ? preferredSheet
      : availableSheets[0];

  if (!sheetName) {
    throw new Error('The uploaded workbook contains no worksheets.');
  }

  const sheet = workbook.Sheets[sheetName];
  const rawJson = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  if (rawJson.length === 0) {
    throw new Error(`Worksheet "${sheetName}" is empty. Please upload a populated Retail Weekly Sales sheet.`);
  }

  const rawHeaders = Object.keys(rawJson[0]);
  const normalizedHeaders = rawHeaders.map(normalizeHeaderKey);
  const expectedSet = new Set<string>(WEEKLY_SALES_COLUMNS);

  const missingColumns = WEEKLY_SALES_COLUMNS.filter((col) => !normalizedHeaders.includes(col));
  const extraColumns = normalizedHeaders.filter((col) => col && !expectedSet.has(col));

  const warnings: string[] = [];
  if (missingColumns.length > 0) {
    warnings.push(`Missing ${missingColumns.length} expected column(s): ${missingColumns.join(', ')}`);
  }

  const normalizedRows = rawJson.map(buildNormalizedRow);
  const preferDMY = detectDMYPreference(normalizedRows.map((r) => r.week_start_date));

  const rows: WeeklySalesRow[] = [];
  let skippedBlankRows = 0;
  let unparsedDateCount = 0;
  let sampleUnparsedDate = '';

  normalizedRows.forEach((r) => {
    const storeId = String(r.store_id ?? '').trim();
    const weekStart = parseExcelDate(r.week_start_date, preferDMY);
    if (!storeId && !weekStart) {
      skippedBlankRows += 1;
      return;
    }

    if (weekStart && !/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) {
      unparsedDateCount += 1;
      if (!sampleUnparsedDate) sampleUnparsedDate = weekStart;
    }

    rows.push({
      week_start_date: weekStart || 'Unknown',
      region: String(r.region ?? '').trim() || 'Unassigned',
      store_id: storeId || 'UNKNOWN',
      store_name: String(r.store_name ?? '').trim() || storeId || 'Unnamed Store',
      city: String(r.city ?? '').trim() || 'Unknown',
      store_format: String(r.store_format ?? '').trim() || 'Standard',
      product_category: String(r.product_category ?? '').trim() || 'Uncategorized',
      footfall: parseNumeric(r.footfall),
      transactions: parseNumeric(r.transactions),
      units_sold: parseNumeric(r.units_sold),
      gross_sales: parseNumeric(r.gross_sales),
      discount_amount: parseNumeric(r.discount_amount),
      net_sales: parseNumeric(r.net_sales),
      sales_target: parseNumeric(r.sales_target),
      inventory_on_hand: parseNumeric(r.inventory_on_hand),
      stockouts: parseNumeric(r.stockouts),
      returns_amount: parseNumeric(r.returns_amount),
      customer_rating: parseNumeric(r.customer_rating),
      marketing_spend: parseNumeric(r.marketing_spend),
    });
  });

  if (skippedBlankRows > 0) {
    warnings.push(`Skipped ${skippedBlankRows} blank row(s) missing store_id and week_start_date.`);
  }
  if (unparsedDateCount > 0) {
    warnings.push(
      `${unparsedDateCount} row(s) had unrecognized week_start_date values (e.g. "${sampleUnparsedDate}").`
    );
  }

  return {
    rows,
    status: {
      fileName: file.name,
      sheetName,
      availableSheets,
      rowCount: rows.length,
      uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSample: false,
      detectedColumns: normalizedHeaders,
      missingColumns: [...missingColumns],
      extraColumns,
      warnings,
    },
  };
}

export async function parseStoreMasterFile(
  file: File,
  preferredSheet?: string
): Promise<ParsedMasterWorkbook> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true });
  const availableSheets = workbook.SheetNames;
  const sheetName =
    preferredSheet && availableSheets.includes(preferredSheet)
      ? preferredSheet
      : availableSheets[0];

  if (!sheetName) {
    throw new Error('The uploaded workbook contains no worksheets.');
  }

  const sheet = workbook.Sheets[sheetName];
  const rawJson = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  if (rawJson.length === 0) {
    throw new Error(`Worksheet "${sheetName}" is empty. Please upload a populated Store_Master sheet.`);
  }

  const rawHeaders = Object.keys(rawJson[0]);
  const normalizedHeaders = rawHeaders.map(normalizeHeaderKey);
  const expectedSet = new Set<string>(STORE_MASTER_COLUMNS);

  const missingColumns = STORE_MASTER_COLUMNS.filter((col) => !normalizedHeaders.includes(col));
  const extraColumns = normalizedHeaders.filter((col) => col && !expectedSet.has(col));

  const warnings: string[] = [];
  if (missingColumns.length > 0) {
    warnings.push(`Missing ${missingColumns.length} expected column(s): ${missingColumns.join(', ')}`);
  }

  const seenIds = new Set<string>();
  let duplicateCount = 0;
  const rows: StoreMasterRow[] = [];

  rawJson.forEach((raw) => {
    const r = buildNormalizedRow(raw);
    const store_id = String(r.store_id ?? '').trim();
    if (!store_id) return;
    const key = store_id.toUpperCase();
    if (seenIds.has(key)) {
      duplicateCount += 1;
      return;
    }
    seenIds.add(key);

    rows.push({
      store_id,
      store_name: String(r.store_name ?? '').trim() || store_id,
      region: String(r.region ?? '').trim() || 'Unassigned',
      city: String(r.city ?? '').trim() || 'Unknown',
      store_format: String(r.store_format ?? '').trim() || 'Standard',
    });
  });

  if (duplicateCount > 0) {
    warnings.push(`Deduplicated ${duplicateCount} duplicate store_id record(s).`);
  }

  return {
    rows,
    status: {
      fileName: file.name,
      sheetName,
      availableSheets,
      rowCount: rows.length,
      uploadedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSample: false,
      detectedColumns: normalizedHeaders,
      missingColumns: [...missingColumns],
      extraColumns,
      warnings,
    },
  };
}

export function downloadSampleWorkbook(kind: 'sales' | 'master'): void {
  const wb = XLSX.utils.book_new();
  if (kind === 'sales') {
    const data = generateSampleWeeklySales();
    const ws = XLSX.utils.json_to_sheet(data, { header: [...WEEKLY_SALES_COLUMNS] });
    XLSX.utils.book_append_sheet(wb, ws, 'Retail Weekly Sales');
    XLSX.writeFile(wb, 'Retail Weekly Sales.xlsx');
  } else {
    const ws = XLSX.utils.json_to_sheet(SAMPLE_STORE_MASTER, { header: [...STORE_MASTER_COLUMNS] });
    XLSX.utils.book_append_sheet(wb, ws, 'Store_Master');
    XLSX.writeFile(wb, 'Store_Master.xlsx');
  }
}

export function exportStoresToCSV(stores: StorePerformanceSummary[]): void {
  const headers = [
    'store_id',
    'store_name',
    'region',
    'city',
    'store_format',
    'net_sales',
    'sales_target',
    'attainment_pct',
    'gross_sales',
    'discount_rate_pct',
    'return_rate_pct',
    'footfall',
    'transactions',
    'conversion_rate_pct',
    'units_sold',
    'inventory_on_hand',
    'stockouts',
    'stockout_rate_pct',
    'stockout_risk',
    'marketing_spend',
    'roas',
    'avg_rating',
  ];

  const escapeCsv = (v: string | number) => {
    const s = String(v);
    return s.includes(',') || s.includes('"') ? `"${s.replace(/"/g, '""')}"` : s;
  };

  const lines = [
    headers.join(','),
    ...stores.map((s) =>
      [
        s.storeId,
        s.storeName,
        s.region,
        s.city,
        s.storeFormat,
        s.netSales.toFixed(2),
        s.salesTarget.toFixed(2),
        s.attainmentPct.toFixed(1),
        s.grossSales.toFixed(2),
        s.discountRatePct.toFixed(1),
        s.returnRatePct.toFixed(1),
        s.footfall,
        s.transactions,
        s.conversionRatePct.toFixed(1),
        s.unitsSold,
        s.inventoryOnHand,
        s.stockouts,
        s.stockoutRatePct.toFixed(1),
        s.stockoutRiskLabel,
        s.marketingSpend.toFixed(2),
        s.roas.toFixed(2),
        s.avgRating.toFixed(2),
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'meridian_store_performance.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
