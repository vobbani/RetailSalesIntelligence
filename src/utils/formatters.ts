export function formatCurrency(value: number, compact = false): string {
  if (!Number.isFinite(value)) return '$0';
  if (compact) {
    const abs = Math.abs(value);
    const sign = value < 0 ? '-' : '';
    if (abs >= 1_000_000) {
      return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
    }
    if (abs >= 1_000) {
      return `${sign}$${(abs / 1_000).toFixed(1)}K`;
    }
  }
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatCurrencyPrecise(value: number): string {
  if (!Number.isFinite(value)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(value: number, compact = false): string {
  if (!Number.isFinite(value)) return '0';
  if (compact) {
    const abs = Math.abs(value);
    const sign = value < 0 ? '-' : '';
    if (abs >= 1_000_000) {
      return `${sign}${(abs / 1_000_000).toFixed(2)}M`;
    }
    if (abs >= 10_000) {
      return `${sign}${(abs / 1_000).toFixed(1)}K`;
    }
  }
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0.0%';
  return `${value.toFixed(decimals)}%`;
}

function parseIsoParts(isoDate: string): Date | null {
  if (!isoDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (
    Number.isNaN(date.getTime()) ||
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function formatShortWeek(isoDate: string, includeYear = false): string {
  const date = parseIsoParts(isoDate);
  if (!date) return isoDate;
  const base = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date);
  if (!includeYear) return base;
  const shortYear = String(date.getUTCFullYear()).slice(-2);
  return `${base} '${shortYear}`;
}

export function formatWeekDisplay(isoDate: string): string {
  const date = parseIsoParts(isoDate);
  if (!date) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export function formatWeekRangeLabel(startIso: string, endIso: string): string {
  const startDate = parseIsoParts(startIso);
  const endDate = parseIsoParts(endIso);
  if (!startDate || !endDate) {
    return startIso && endIso ? `${startIso} – ${endIso}` : startIso || endIso || '';
  }
  if (startIso === endIso) {
    return formatWeekDisplay(startIso);
  }
  const sameYear = startDate.getUTCFullYear() === endDate.getUTCFullYear();
  if (sameYear) {
    return `${formatShortWeek(startIso)} – ${formatWeekDisplay(endIso)}`;
  }
  return `${formatWeekDisplay(startIso)} – ${formatWeekDisplay(endIso)}`;
}

