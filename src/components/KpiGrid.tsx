import { AlertTriangle, ArrowDownRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { AggregatedKPIs } from '../types/retail';
import {
  formatCurrency,
  formatCurrencyPrecise,
  formatNumber,
  formatPercent,
} from '../utils/formatters';

interface KpiGridProps {
  kpis: AggregatedKPIs;
}

interface KpiCardItem {
  label: string;
  value: string;
  secondary: string;
  statusText: string;
  statusTone: 'positive' | 'warning' | 'critical' | 'neutral';
  footNote: string;
}

export function KpiGrid({ kpis }: KpiGridProps) {
  const attainmentTone: KpiCardItem['statusTone'] =
    kpis.attainmentPct >= 100
      ? 'positive'
      : kpis.attainmentPct >= 95
      ? 'warning'
      : 'critical';

  const stockoutTone: KpiCardItem['statusTone'] =
    kpis.stockoutRatePct <= 3.0
      ? 'positive'
      : kpis.stockoutRatePct <= 5.5
      ? 'warning'
      : 'critical';

  const returnTone: KpiCardItem['statusTone'] =
    kpis.returnRatePct <= 4.5
      ? 'positive'
      : kpis.returnRatePct <= 6.5
      ? 'warning'
      : 'critical';

  const ratingTone: KpiCardItem['statusTone'] =
    kpis.avgCustomerRating >= 4.3
      ? 'positive'
      : kpis.avgCustomerRating >= 4.0
      ? 'warning'
      : 'critical';

  const cards: KpiCardItem[] = [
    {
      label: 'Net Sales',
      value: formatCurrency(kpis.netSales, true),
      secondary: `Target ${formatCurrency(kpis.salesTarget, true)}`,
      statusText: `${formatPercent(kpis.attainmentPct)} Attainment`,
      statusTone: attainmentTone,
      footNote: `${kpis.salesVariance >= 0 ? '+' : ''}${formatCurrency(kpis.salesVariance, true)} variance · ${kpis.activeStoreCount} stores`,
    },
    {
      label: 'Gross Sales & Discounts',
      value: formatCurrency(kpis.grossSales, true),
      secondary: `Discounts ${formatCurrency(kpis.discountAmount, true)}`,
      statusText: `${formatPercent(kpis.discountRatePct)} Discount Rate`,
      statusTone: kpis.discountRatePct <= 11 ? 'positive' : 'warning',
      footNote: `${formatPercent(100 - kpis.discountRatePct)} net price realization`,
    },
    {
      label: 'Footfall & Conversion',
      value: formatNumber(kpis.footfall, true),
      secondary: `${formatNumber(kpis.transactions, true)} txns`,
      statusText: `${formatPercent(kpis.conversionRatePct)} Conversion`,
      statusTone: kpis.conversionRatePct >= 28 ? 'positive' : 'neutral',
      footNote: `Avg basket ${formatCurrencyPrecise(kpis.avgBasketValue)}`,
    },
    {
      label: 'Units Sold & ASP',
      value: formatNumber(kpis.unitsSold, true),
      secondary: `${kpis.unitsPerTransaction.toFixed(2)} UPT`,
      statusText: `${formatCurrencyPrecise(kpis.avgSellingPrice)} ASP`,
      statusTone: 'neutral',
      footNote: `Across ${kpis.weekCount} reporting week(s)`,
    },
    {
      label: 'Inventory & Stockouts',
      value: formatNumber(kpis.inventoryOnHand, true),
      secondary: `${formatNumber(kpis.stockouts)} stockouts`,
      statusText: `${formatPercent(kpis.stockoutRatePct)} Stockout Rate`,
      statusTone: stockoutTone,
      footNote: 'Latest week on-hand units vs. period stockouts',
    },
    {
      label: 'Returns Volume',
      value: formatCurrency(kpis.returnsAmount, true),
      secondary: `Gross ${formatCurrency(kpis.grossSales, true)}`,
      statusText: `${formatPercent(kpis.returnRatePct)} Return Rate`,
      statusTone: returnTone,
      footNote: 'Returns as share of gross sales',
    },
    {
      label: 'Marketing Spend & ROAS',
      value: formatCurrency(kpis.marketingSpend, true),
      secondary: `${formatPercent(kpis.marketingPctOfNet)} of net`,
      statusText: `${kpis.roas.toFixed(1)}x ROAS`,
      statusTone: kpis.roas >= 12 ? 'positive' : 'neutral',
      footNote: 'Net revenue generated per marketing dollar',
    },
    {
      label: 'Customer Rating',
      value: kpis.avgCustomerRating > 0 ? `${kpis.avgCustomerRating.toFixed(2)} / 5.0` : 'N/A',
      secondary: 'Txn-weighted',
      statusText:
        kpis.avgCustomerRating >= 4.3
          ? 'Healthy CX'
          : kpis.avgCustomerRating >= 4.0
          ? 'Monitor CX'
          : 'CX Alert',
      statusTone: ratingTone,
      footNote: 'Weighted across filtered transactions',
    },
  ];

  const toneClasses: Record<KpiCardItem['statusTone'], string> = {
    positive: 'text-emerald-700',
    warning: 'text-amber-700',
    critical: 'text-red-700',
    neutral: 'text-slate-700',
  };

  const renderToneIcon = (tone: KpiCardItem['statusTone']) => {
    if (tone === 'positive') {
      return <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    }
    if (tone === 'critical') {
      return <ArrowDownRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    }
    if (tone === 'warning') {
      return <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    }
    return <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-slate-400" aria-hidden="true" />;
  };

  return (
    <section aria-label="Key Performance Indicators">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => (
          <div
            key={card.label}
            className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500">{card.label}</span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {card.secondary}
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-2">
              <span className="text-2xl font-semibold tracking-tight font-mono tabular-nums text-slate-900">
                {card.value}
              </span>
              <span
                className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${toneClasses[card.statusTone]}`}
              >
                {renderToneIcon(card.statusTone)}
                {card.statusText}
              </span>
            </div>

            <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 tabular-nums">
              {card.footNote}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
