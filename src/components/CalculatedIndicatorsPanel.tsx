import { AlertOctagon, AlertTriangle, ArrowDownRight, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { AggregatedKPIs } from '../types/retail';
import { formatCurrency, formatNumber, formatPercent } from '../utils/formatters';

interface CalculatedIndicatorsPanelProps {
  kpis: AggregatedKPIs;
}

type IndicatorTone = 'positive' | 'warning' | 'critical' | 'neutral';

interface IndicatorCard {
  id: string;
  title: string;
  value: string;
  statusLabel: string;
  tone: IndicatorTone;
  formula: string;
  detailLine: string;
  barPct: number;
  barColor: string;
}

export function CalculatedIndicatorsPanel({ kpis }: CalculatedIndicatorsPanelProps) {
  const achievementTone: IndicatorTone =
    kpis.attainmentPct >= 100
      ? 'positive'
      : kpis.attainmentPct >= 95
      ? 'warning'
      : 'critical';

  const conversionTone: IndicatorTone =
    kpis.conversionRatePct >= 28
      ? 'positive'
      : kpis.conversionRatePct >= 22
      ? 'neutral'
      : 'warning';

  const returnTone: IndicatorTone =
    kpis.returnRatePct <= 4.5
      ? 'positive'
      : kpis.returnRatePct <= 6.5
      ? 'warning'
      : 'critical';

  const discountTone: IndicatorTone =
    kpis.discountRatePct <= 11
      ? 'positive'
      : kpis.discountRatePct <= 14
      ? 'warning'
      : 'critical';

  const stockoutTone: IndicatorTone =
    kpis.stockoutRiskStatus === 'Nominal'
      ? 'positive'
      : kpis.stockoutRiskStatus === 'Watch'
      ? 'warning'
      : 'critical';

  const indicators: IndicatorCard[] = [
    {
      id: 'target-achievement',
      title: 'Target Achievement',
      value: formatPercent(kpis.attainmentPct),
      statusLabel:
        kpis.attainmentPct >= 100
          ? 'Above Target'
          : kpis.attainmentPct >= 95
          ? 'Near Target'
          : 'Below Target',
      tone: achievementTone,
      formula: `${formatCurrency(kpis.netSales, true)} / ${formatCurrency(kpis.salesTarget, true)}`,
      detailLine: `${kpis.salesVariance >= 0 ? '+' : ''}${formatCurrency(kpis.salesVariance, true)} vs. target`,
      barPct: Math.min(100, Math.max(0, kpis.attainmentPct)),
      barColor:
        achievementTone === 'positive'
          ? 'bg-emerald-600'
          : achievementTone === 'warning'
          ? 'bg-amber-500'
          : 'bg-red-600',
    },
    {
      id: 'conversion-rate',
      title: 'Conversion Rate',
      value: formatPercent(kpis.conversionRatePct),
      statusLabel:
        kpis.conversionRatePct >= 28
          ? 'Strong'
          : kpis.conversionRatePct >= 22
          ? 'Baseline'
          : 'Low Traffic Conv.',
      tone: conversionTone,
      formula: `${formatNumber(kpis.transactions, true)} / ${formatNumber(kpis.footfall, true)} visits`,
      detailLine: `${kpis.unitsPerTransaction.toFixed(2)} units per transaction`,
      barPct: Math.min(100, Math.max(0, kpis.conversionRatePct * 2)),
      barColor: 'bg-blue-700',
    },
    {
      id: 'return-rate',
      title: 'Return Rate',
      value: formatPercent(kpis.returnRatePct),
      statusLabel:
        kpis.returnRatePct <= 4.5
          ? 'Nominal'
          : kpis.returnRatePct <= 6.5
          ? 'Watch'
          : 'Elevated Returns',
      tone: returnTone,
      formula: `${formatCurrency(kpis.returnsAmount, true)} / ${formatCurrency(kpis.grossSales, true)} gross`,
      detailLine: 'Returns share of gross sales',
      barPct: Math.min(100, Math.max(0, kpis.returnRatePct * 8)),
      barColor:
        returnTone === 'positive'
          ? 'bg-emerald-600'
          : returnTone === 'warning'
          ? 'bg-amber-500'
          : 'bg-red-600',
    },
    {
      id: 'discount-rate',
      title: 'Discount Rate',
      value: formatPercent(kpis.discountRatePct),
      statusLabel:
        kpis.discountRatePct <= 11
          ? 'Disciplined'
          : kpis.discountRatePct <= 14
          ? 'Promotional'
          : 'Margin Leakage',
      tone: discountTone,
      formula: `${formatCurrency(kpis.discountAmount, true)} / ${formatCurrency(kpis.grossSales, true)} gross`,
      detailLine: `${formatPercent(100 - kpis.discountRatePct)} net realization`,
      barPct: Math.min(100, Math.max(0, kpis.discountRatePct * 4)),
      barColor:
        discountTone === 'positive'
          ? 'bg-emerald-600'
          : discountTone === 'warning'
          ? 'bg-amber-500'
          : 'bg-red-600',
    },
    {
      id: 'stockout-indicators',
      title: 'Stockout Indicators',
      value: formatPercent(kpis.stockoutRatePct),
      statusLabel: `${kpis.stockoutRiskStatus} Risk`,
      tone: stockoutTone,
      formula: `${formatNumber(kpis.stockouts)} stockouts · ${kpis.storesWithStockouts}/${kpis.activeStoreCount} stores`,
      detailLine: `${formatPercent(kpis.stockoutIncidencePct, 0)} row incidence · ${kpis.weeksOfSupply.toFixed(1)} wks cover`,
      barPct: Math.min(100, Math.max(0, kpis.stockoutRatePct * 10)),
      barColor:
        stockoutTone === 'positive'
          ? 'bg-emerald-600'
          : stockoutTone === 'warning'
          ? 'bg-amber-500'
          : 'bg-red-600',
    },
  ];

  const toneTextClass: Record<IndicatorTone, string> = {
    positive: 'text-emerald-700',
    warning: 'text-amber-700',
    critical: 'text-red-700',
    neutral: 'text-slate-700',
  };

  const renderIcon = (tone: IndicatorTone) => {
    if (tone === 'positive') return <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    if (tone === 'warning') return <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    if (tone === 'critical') return <AlertOctagon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />;
    return <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-slate-500" aria-hidden="true" />;
  };

  return (
    <section aria-label="Calculated Retail Performance and Risk Indicators" className="space-y-2.5">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1">
        <h2 className="font-display text-sm font-semibold text-slate-900">
          Calculated Performance &amp; Risk Indicators
        </h2>
        <span className="text-xs text-slate-500">
          Live ratios derived from Net Sales, Target, Footfall, Transactions, Gross Sales, Discounts, Returns, and Stockouts
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {indicators.map((item) => (
          <div
            key={item.id}
            className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">{item.title}</span>
              <span
                className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap ${toneTextClass[item.tone]}`}
              >
                {renderIcon(item.tone)}
                {item.statusLabel}
              </span>
            </div>

            <div className="text-2xl font-mono font-semibold tracking-tight tabular-nums text-slate-900">
              {item.value}
            </div>

            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${item.barColor}`}
                style={{ width: `${item.barPct}%` }}
              />
            </div>

            <div className="pt-1 text-[11px] space-y-0.5 tabular-nums">
              <div className="font-mono text-slate-700 truncate">{item.formula}</div>
              <div className="text-slate-500 truncate">{item.detailLine}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
