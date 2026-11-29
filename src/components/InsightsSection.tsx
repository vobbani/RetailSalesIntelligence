import { AlertOctagon, AlertTriangle, ArrowRight, Lightbulb, TrendingUp } from 'lucide-react';
import { BusinessInsight, FilterState, InsightSeverity } from '../types/retail';

interface InsightsSectionProps {
  insights: BusinessInsight[];
  onApplyFilter: (patch: Partial<FilterState>) => void;
}

const SEVERITY_META: Record<
  InsightSeverity,
  { label: string; colorClass: string; Icon: typeof TrendingUp }
> = {
  critical: {
    label: 'Critical',
    colorClass: 'text-red-700',
    Icon: AlertOctagon,
  },
  warning: {
    label: 'Watch',
    colorClass: 'text-amber-700',
    Icon: AlertTriangle,
  },
  opportunity: {
    label: 'Opportunity',
    colorClass: 'text-blue-700',
    Icon: Lightbulb,
  },
  positive: {
    label: 'Outperformer',
    colorClass: 'text-emerald-700',
    Icon: TrendingUp,
  },
};

export function InsightsSection({ insights, onApplyFilter }: InsightsSectionProps) {
  if (insights.length === 0) return null;

  return (
    <section aria-label="Business Insights and Recommendations" className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Executive Business Insights
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Automated variance, inventory risk, margin leakage, and conversion diagnostics computed from active filters
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          {insights.length} active findings
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {insights.map((insight) => {
          const meta = SEVERITY_META[insight.severity];
          const Icon = meta.Icon;

          return (
            <article
              key={insight.id}
              className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-1.5 text-xs">
                    <span className={`inline-flex items-center gap-1 font-semibold ${meta.colorClass}`}>
                      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      {meta.label}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">·</span>
                    <span className="text-slate-500 font-medium">{insight.domain}</span>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="text-[11px] text-slate-400">{insight.metricLabel}</div>
                    <div className="text-sm font-mono font-semibold tabular-nums text-slate-900">
                      {insight.metricValue}
                    </div>
                  </div>
                </div>

                <h3 className="font-display text-sm font-semibold text-slate-900 leading-snug">
                  {insight.title}
                </h3>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {insight.summary}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <p className="text-xs text-slate-700 leading-relaxed">
                  <span className="font-semibold text-slate-900">Action: </span>
                  {insight.recommendation}
                </p>

                {insight.filterAction && (
                  <button
                    type="button"
                    onClick={() => onApplyFilter(insight.filterAction!.patch)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
                  >
                    {insight.filterAction.label}
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
