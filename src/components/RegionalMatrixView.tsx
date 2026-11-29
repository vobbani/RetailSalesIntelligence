import { useMemo, useState } from 'react';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  EnrichedSalesRow,
  FilterState,
  RegionPerformanceSummary,
  StorePerformanceSummary,
} from '../types/retail';
import { formatCurrency, formatNumber, formatPercent } from '../utils/formatters';

interface RegionalMatrixViewProps {
  regions: RegionPerformanceSummary[];
  stores: StorePerformanceSummary[];
  filteredRows: EnrichedSalesRow[];
  onFilterChange: (patch: Partial<FilterState>) => void;
}

type ScatterMetric = 'conversion' | 'stockout';

export function RegionalMatrixView({
  regions,
  stores,
  filteredRows,
  onFilterChange,
}: RegionalMatrixViewProps) {
  const [scatterMetric, setScatterMetric] = useState<ScatterMetric>('conversion');

  const categoryMatrix = useMemo(() => {
    const categories = Array.from(new Set(filteredRows.map((r) => r.product_category))).sort();
    const regionNames = regions.map((r) => r.region);
    const cellMap = new Map<string, { netSales: number; target: number }>();

    filteredRows.forEach((r) => {
      const key = `${r.region}::${r.product_category}`;
      const cur = cellMap.get(key) ?? { netSales: 0, target: 0 };
      cur.netSales += r.net_sales;
      cur.target += r.sales_target;
      cellMap.set(key, cur);
    });

    return { categories, regionNames, cellMap };
  }, [filteredRows, regions]);

  const scatterData = useMemo(() => {
    return stores.map((s) => ({
      ...s,
      stockoutRate: s.unitsSold + s.stockouts > 0 ? (s.stockouts / (s.unitsSold + s.stockouts)) * 100 : 0,
    }));
  }, [stores]);

  return (
    <div className="space-y-6">
      {/* 5-Region Comparative Scorecard */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Five-Region Comparative Scorecard
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click any region row to isolate that territory across all charts and store lists
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {regions.length} operating region(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 px-4">Region</th>
                <th className="py-2.5 px-3 text-right">Stores</th>
                <th className="py-2.5 px-3 text-right">Net Sales</th>
                <th className="py-2.5 px-3 text-right">Target</th>
                <th className="py-2.5 px-3 text-right">Target Ach.</th>
                <th className="py-2.5 px-3 text-right">Footfall</th>
                <th className="py-2.5 px-3 text-right">Conv %</th>
                <th className="py-2.5 px-3 text-right">Disc %</th>
                <th className="py-2.5 px-3 text-right">Return %</th>
                <th className="py-2.5 px-3 text-right">Stockouts</th>
                <th className="py-2.5 px-3 text-right">Stockout %</th>
                <th className="py-2.5 px-3 text-right">Stockout Risk</th>
                <th className="py-2.5 px-3 text-right">ROAS</th>
                <th className="py-2.5 px-4 text-right">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {regions.map((r) => {
                const attainColor =
                  r.attainmentPct >= 100
                    ? 'text-emerald-700'
                    : r.attainmentPct >= 95
                    ? 'text-amber-700'
                    : 'text-red-700';

                const stockoutRiskColor =
                  r.stockoutRiskLabel === 'Nominal'
                    ? 'text-emerald-700'
                    : r.stockoutRiskLabel === 'Watch'
                    ? 'text-amber-700'
                    : 'text-red-700';

                return (
                  <tr
                    key={r.region}
                    onClick={() => onFilterChange({ region: r.region })}
                    className="hover:bg-slate-50 cursor-pointer transition-colors h-10"
                  >
                    <td className="py-2 px-4 font-semibold text-slate-900">{r.region}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {r.storeCount}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(r.netSales, true)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-600">
                      {formatCurrency(r.salesTarget, true)}
                    </td>
                    <td className={`py-2 px-3 text-right font-mono tabular-nums font-semibold ${attainColor}`}>
                      {formatPercent(r.attainmentPct)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatNumber(r.footfall, true)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatPercent(r.conversionRatePct)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatPercent(r.discountRatePct)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatPercent(r.returnRatePct)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatNumber(r.stockouts)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatPercent(r.stockoutRatePct)}
                    </td>
                    <td className={`py-2 px-3 text-right text-xs font-semibold ${stockoutRiskColor}`}>
                      {r.stockoutRiskLabel}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {r.roas.toFixed(1)}x
                    </td>
                    <td className="py-2 px-4 text-right font-mono tabular-nums font-medium text-slate-900">
                      {r.avgRating.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Region x Category Revenue Matrix */}
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Region × Category Net Sales Matrix
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Net revenue and target attainment across territories and categories
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Category</th>
                  {categoryMatrix.regionNames.map((reg) => (
                    <th key={reg} className="py-2.5 px-3 text-right">
                      {reg}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {categoryMatrix.categories.map((cat) => (
                  <tr key={cat} className="h-11 hover:bg-slate-50">
                    <td className="py-2 px-4 font-medium text-slate-900">{cat}</td>
                    {categoryMatrix.regionNames.map((reg) => {
                      const cell = categoryMatrix.cellMap.get(`${reg}::${cat}`);
                      if (!cell) {
                        return (
                          <td
                            key={reg}
                            className="py-2 px-3 text-right font-mono tabular-nums text-slate-400"
                          >
                            —
                          </td>
                        );
                      }
                      const att = cell.target > 0 ? (cell.netSales / cell.target) * 100 : 0;
                      const attClass =
                        att >= 100
                          ? 'text-emerald-700'
                          : att >= 95
                          ? 'text-amber-700'
                          : 'text-red-700';

                      return (
                        <td
                          key={reg}
                          className="py-2 px-3 text-right font-mono tabular-nums"
                        >
                          <div className="font-medium text-slate-900">
                            {formatCurrency(cell.netSales, true)}
                          </div>
                          <div className={`text-[10px] ${attClass}`}>
                            {formatPercent(att, 0)}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Store Operational Scatter Plot */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Store Efficiency Dispersion
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Each point represents an individual store
              </p>
            </div>
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
              <button
                type="button"
                onClick={() => setScatterMetric('conversion')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  scatterMetric === 'conversion'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Footfall vs. Conv
              </button>
              <button
                type="button"
                onClick={() => setScatterMetric('stockout')}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  scatterMetric === 'stockout'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Stockout vs. Rating
              </button>
            </div>
          </div>

          <div className="h-72 pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                {scatterMetric === 'conversion' ? (
                  <>
                    <XAxis
                      type="number"
                      dataKey="footfall"
                      name="Footfall"
                      tickFormatter={(v) => formatNumber(Number(v), true)}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                    />
                    <YAxis
                      type="number"
                      dataKey="conversionRatePct"
                      name="Conversion %"
                      tickFormatter={(v) => `${Number(v).toFixed(0)}%`}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      width={44}
                    />
                  </>
                ) : (
                  <>
                    <XAxis
                      type="number"
                      dataKey="stockoutRate"
                      name="Stockout Rate %"
                      tickFormatter={(v) => `${Number(v).toFixed(1)}%`}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                    />
                    <YAxis
                      type="number"
                      dataKey="avgRating"
                      name="Customer Rating"
                      domain={['auto', 5]}
                      tickFormatter={(v) => Number(v).toFixed(1)}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      width={44}
                    />
                  </>
                )}
                <ZAxis type="number" dataKey="netSales" range={[45, 220]} />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const s = payload[0].payload as StorePerformanceSummary & { stockoutRate: number };
                    return (
                      <div className="bg-white border border-slate-200 rounded-md shadow-sm p-3 text-xs space-y-1 tabular-nums">
                        <div className="font-semibold text-slate-900">
                          {s.storeName} ({s.storeId})
                        </div>
                        <div className="text-slate-500">
                          {s.region} · {s.city} · {s.storeFormat}
                        </div>
                        <div className="flex justify-between gap-6 pt-1 border-t border-slate-100">
                          <span className="text-slate-500">Net Sales</span>
                          <span className="font-mono font-semibold text-blue-700">
                            {formatCurrency(s.netSales)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-500">Conversion</span>
                          <span className="font-mono text-slate-700">
                            {formatPercent(s.conversionRatePct)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-500">Stockout Rate</span>
                          <span className="font-mono text-slate-700">
                            {formatPercent(s.stockoutRate)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-6">
                          <span className="text-slate-500">Rating</span>
                          <span className="font-mono text-slate-700">
                            {s.avgRating.toFixed(2)} / 5.0
                          </span>
                        </div>
                      </div>
                    );
                  }}
                />
                <Scatter data={scatterData} fill="#1D4ED8" fillOpacity={0.78} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
