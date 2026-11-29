import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CategoryPerformanceSummary,
  FilterState,
  FormatPerformanceSummary,
  RegionPerformanceSummary,
  WeeklyTrendPoint,
} from '../types/retail';
import { formatCurrency, formatNumber, formatPercent } from '../utils/formatters';

interface OverviewChartsProps {
  trends: WeeklyTrendPoint[];
  regions: RegionPerformanceSummary[];
  categories: CategoryPerformanceSummary[];
  formats: FormatPerformanceSummary[];
  activeRegion: string;
  activeCategory: string;
  onFilterChange: (patch: Partial<FilterState>) => void;
}

type TrendMode = 'sales' | 'traffic' | 'leakage' | 'operations';

const TREND_MODES: { id: TrendMode; label: string }[] = [
  { id: 'sales', label: 'Sales vs. Target' },
  { id: 'traffic', label: 'Footfall & Conversion' },
  { id: 'leakage', label: 'Discounts & Returns' },
  { id: 'operations', label: 'Stockouts & Marketing' },
];

export function OverviewCharts({
  trends,
  regions,
  categories,
  formats,
  activeRegion,
  activeCategory,
  onFilterChange,
}: OverviewChartsProps) {
  const [trendMode, setTrendMode] = useState<TrendMode>('sales');

  return (
    <div className="space-y-6">
      {/* Primary Focal Chart: Weekly Trajectory */}
      <section className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Weekly Chain Trajectory
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Time-series performance across {trends.length} reporting week(s)
            </p>
          </div>

          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md self-start sm:self-auto"
            role="tablist"
            aria-label="Weekly trend metric mode"
          >
            {TREND_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={trendMode === m.id}
                onClick={() => setTrendMode(m.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  trendMode === m.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-80 pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={trends} margin={{ top: 8, right: 16, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: '#64748B' }}
                axisLine={{ stroke: '#CBD5E1' }}
                tickLine={false}
                minTickGap={24}
              />
              {trendMode === 'sales' && (
                <>
                  <YAxis
                    tickFormatter={(v) => formatCurrency(Number(v), true)}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={68}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as WeeklyTrendPoint;
                      return (
                        <div className="bg-white border border-slate-200 rounded-md shadow-sm p-3 text-xs space-y-1 tabular-nums">
                          <div className="font-semibold text-slate-900">Week of {pt.fullLabel}</div>
                          <div className="flex justify-between gap-6">
                            <span className="text-slate-500">Net Sales</span>
                            <span className="font-mono font-semibold text-blue-700">
                              {formatCurrency(pt.netSales)}
                            </span>
                          </div>
                          <div className="flex justify-between gap-6">
                            <span className="text-slate-500">Sales Target</span>
                            <span className="font-mono text-slate-700">
                              {formatCurrency(pt.salesTarget)}
                            </span>
                          </div>
                          <div className="flex justify-between gap-6 pt-1 border-t border-slate-100">
                            <span className="text-slate-500">Attainment</span>
                            <span className="font-mono font-medium text-slate-900">
                              {formatPercent(pt.attainmentPct)}
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="netSales"
                    name="Net Sales"
                    fill="#1D4ED8"
                    radius={[4, 4, 0, 0]}
                    barSize={28}
                  />
                  <Line
                    type="monotone"
                    dataKey="salesTarget"
                    name="Sales Target"
                    stroke="#0F172A"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={{ r: 3, fill: '#0F172A' }}
                  />
                </>
              )}

              {trendMode === 'traffic' && (
                <>
                  <YAxis
                    yAxisId="left"
                    tickFormatter={(v) => formatNumber(Number(v), true)}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={60}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tickFormatter={(v) => `${Number(v).toFixed(0)}%`}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={44}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as WeeklyTrendPoint;
                      return (
                        <div className="bg-white border border-slate-200 rounded-md shadow-sm p-3 text-xs space-y-1 tabular-nums">
                          <div className="font-semibold text-slate-900">Week of {pt.fullLabel}</div>
                          <div className="flex justify-between gap-6">
                            <span className="text-slate-500">Footfall</span>
                            <span className="font-mono text-slate-900">
                              {formatNumber(pt.footfall)}
                            </span>
                          </div>
                          <div className="flex justify-between gap-6">
                            <span className="text-slate-500">Transactions</span>
                            <span className="font-mono text-slate-900">
                              {formatNumber(pt.transactions)}
                            </span>
                          </div>
                          <div className="flex justify-between gap-6 pt-1 border-t border-slate-100">
                            <span className="text-slate-500">Conversion</span>
                            <span className="font-mono font-semibold text-blue-700">
                              {formatPercent(pt.conversionRatePct)}
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="footfall"
                    name="Footfall"
                    fill="#CBD5E1"
                    radius={[4, 4, 0, 0]}
                    barSize={26}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="conversionRatePct"
                    name="Conversion %"
                    stroke="#1D4ED8"
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: '#1D4ED8' }}
                  />
                </>
              )}

              {trendMode === 'leakage' && (
                <>
                  <YAxis
                    tickFormatter={(v) => formatCurrency(Number(v), true)}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as WeeklyTrendPoint;
                      return (
                        <div className="bg-white border border-slate-200 rounded-md shadow-sm p-3 text-xs space-y-1 tabular-nums">
                          <div className="font-semibold text-slate-900">Week of {pt.fullLabel}</div>
                          <div className="flex justify-between gap-6">
                            <span className="text-slate-500">Discount Amount</span>
                            <span className="font-mono text-amber-700">
                              {formatCurrency(pt.discountAmount)}
                            </span>
                          </div>
                          <div className="flex justify-between gap-6">
                            <span className="text-slate-500">Returns Amount</span>
                            <span className="font-mono text-red-700">
                              {formatCurrency(pt.returnsAmount)}
                            </span>
                          </div>
                          <div className="flex justify-between gap-6 pt-1 border-t border-slate-100">
                            <span className="text-slate-500">Gross Sales</span>
                            <span className="font-mono text-slate-700">
                              {formatCurrency(pt.grossSales)}
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="discountAmount"
                    name="Discounts"
                    fill="#D97706"
                    radius={[4, 4, 0, 0]}
                    barSize={20}
                  />
                  <Bar
                    dataKey="returnsAmount"
                    name="Returns"
                    fill="#DC2626"
                    radius={[4, 4, 0, 0]}
                    barSize={20}
                  />
                </>
              )}

              {trendMode === 'operations' && (
                <>
                  <YAxis
                    yAxisId="left"
                    tickFormatter={(v) => formatCurrency(Number(v), true)}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={60}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tickFormatter={(v) => formatNumber(Number(v))}
                    tick={{ fontSize: 11, fill: '#64748B' }}
                    axisLine={false}
                    tickLine={false}
                    width={48}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as WeeklyTrendPoint;
                      return (
                        <div className="bg-white border border-slate-200 rounded-md shadow-sm p-3 text-xs space-y-1 tabular-nums">
                          <div className="font-semibold text-slate-900">Week of {pt.fullLabel}</div>
                          <div className="flex justify-between gap-6">
                            <span className="text-slate-500">Marketing Spend</span>
                            <span className="font-mono text-blue-700">
                              {formatCurrency(pt.marketingSpend)}
                            </span>
                          </div>
                          <div className="flex justify-between gap-6">
                            <span className="text-slate-500">Stockouts</span>
                            <span className="font-mono text-red-700">
                              {formatNumber(pt.stockouts)} units
                            </span>
                          </div>
                          <div className="flex justify-between gap-6 pt-1 border-t border-slate-100">
                            <span className="text-slate-500">Avg Rating</span>
                            <span className="font-mono text-slate-900">
                              {pt.avgRating.toFixed(2)} / 5.0
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="marketingSpend"
                    name="Marketing Spend"
                    fill="#1D4ED8"
                    radius={[4, 4, 0, 0]}
                    barSize={24}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="stockouts"
                    name="Stockouts"
                    stroke="#DC2626"
                    strokeWidth={2}
                    dot={{ r: 3.5, fill: '#DC2626' }}
                  />
                </>
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Secondary 3-Chart Executive Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 5-Region Net Sales vs Target */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Performance by Region
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Click a bar to filter dashboard
              </p>
            </div>
            {activeRegion !== 'ALL' && (
              <button
                type="button"
                onClick={() => onFilterChange({ region: 'ALL' })}
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                Clear ({activeRegion})
              </button>
            )}
          </div>

          <div className="h-64 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={regions}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
                <XAxis
                  type="number"
                  tickFormatter={(v) => formatCurrency(Number(v), true)}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="region"
                  tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                  width={68}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const r = payload[0].payload as RegionPerformanceSummary;
                    return (
                      <div className="bg-white border border-slate-200 rounded-md shadow-sm p-3 text-xs space-y-1 tabular-nums">
                        <div className="font-semibold text-slate-900">
                          {r.region} Region · {r.storeCount} stores
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-500">Net Sales</span>
                          <span className="font-mono font-semibold text-blue-700">
                            {formatCurrency(r.netSales)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-500">Target</span>
                          <span className="font-mono text-slate-700">
                            {formatCurrency(r.salesTarget)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-500">Attainment</span>
                          <span className="font-mono font-medium text-slate-900">
                            {formatPercent(r.attainmentPct)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-500">Conversion</span>
                          <span className="font-mono text-slate-700">
                            {formatPercent(r.conversionRatePct)}
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="netSales"
                  radius={[0, 4, 4, 0]}
                  barSize={20}
                  className="cursor-pointer"
                  onClick={(entry) => {
                    const reg = (entry as unknown as RegionPerformanceSummary)?.region;
                    if (reg) {
                      onFilterChange({ region: activeRegion === reg ? 'ALL' : reg });
                    }
                  }}
                >
                  {regions.map((r) => {
                    const selected = activeRegion === 'ALL' || activeRegion === r.region;
                    return (
                      <Cell
                        key={r.region}
                        fill={
                          !selected
                            ? '#CBD5E1'
                            : r.attainmentPct >= 100
                            ? '#1D4ED8'
                            : '#475569'
                        }
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Product Category Mix */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Category Revenue & Leakage
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Click a category to filter
              </p>
            </div>
            {activeCategory !== 'ALL' && (
              <button
                type="button"
                onClick={() => onFilterChange({ productCategory: 'ALL' })}
                className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                Clear ({activeCategory})
              </button>
            )}
          </div>

          <div className="pt-3 space-y-3">
            {categories.map((cat) => {
              const isSelected = activeCategory === 'ALL' || activeCategory === cat.category;
              return (
                <button
                  key={cat.category}
                  type="button"
                  onClick={() =>
                    onFilterChange({
                      productCategory: activeCategory === cat.category ? 'ALL' : cat.category,
                    })
                  }
                  className={`w-full text-left p-2 rounded-md transition-colors hover:bg-slate-50 ${
                    !isSelected ? 'opacity-45' : ''
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-900">{cat.category}</span>
                    <span className="font-mono tabular-nums text-slate-900 font-semibold">
                      {formatCurrency(cat.netSales, true)}
                      <span className="text-slate-400 font-normal ml-1.5">
                        ({formatPercent(cat.shareOfNetSalesPct, 0)})
                      </span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-700 rounded-full transition-all"
                      style={{ width: `${Math.min(100, cat.shareOfNetSalesPct)}%` }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                    <span>Disc {formatPercent(cat.discountRatePct)}</span>
                    <span>Ret {formatPercent(cat.returnRatePct)}</span>
                    <span>Stockouts {formatNumber(cat.stockouts)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Store Format Efficiency */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="pb-3 border-b border-slate-100">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Store Format Productivity
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Average net sales per store & conversion rate
            </p>
          </div>

          <div className="h-64 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={formats}
                margin={{ top: 4, right: 12, left: 0, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="format"
                  tick={{ fontSize: 11, fill: '#475569' }}
                  axisLine={{ stroke: '#CBD5E1' }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => formatCurrency(Number(v), true)}
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const f = payload[0].payload as FormatPerformanceSummary;
                    return (
                      <div className="bg-white border border-slate-200 rounded-md shadow-sm p-3 text-xs space-y-1 tabular-nums">
                        <div className="font-semibold text-slate-900">
                          {f.format} · {f.storeCount} stores
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-500">Net Sales / Store</span>
                          <span className="font-mono font-semibold text-blue-700">
                            {formatCurrency(f.netSalesPerStore)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-500">Conversion</span>
                          <span className="font-mono text-slate-700">
                            {formatPercent(f.conversionRatePct)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-500">Avg Basket</span>
                          <span className="font-mono text-slate-700">
                            ${f.avgBasketValue.toFixed(2)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-500">Avg Rating</span>
                          <span className="font-mono text-slate-700">
                            {f.avgRating.toFixed(2)} / 5.0
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="netSalesPerStore"
                  name="Net Sales / Store"
                  fill="#0F172A"
                  radius={[4, 4, 0, 0]}
                  barSize={32}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
