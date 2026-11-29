import { ArrowDown, ArrowUp, ChevronRight, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EnrichedSalesRow, StorePerformanceSummary } from '../types/retail';
import { computeCategorySummaries, computeWeeklyTrends } from '../utils/analyticsEngine';
import { formatCurrency, formatNumber, formatPercent } from '../utils/formatters';

interface StoreLeaderboardViewProps {
  stores: StorePerformanceSummary[];
  filteredRows: EnrichedSalesRow[];
}

type SortKey =
  | 'netSales'
  | 'attainmentPct'
  | 'footfall'
  | 'conversionRatePct'
  | 'discountRatePct'
  | 'returnRatePct'
  | 'stockouts'
  | 'stockoutRatePct'
  | 'roas'
  | 'avgRating';

export function StoreLeaderboardView({ stores, filteredRows }: StoreLeaderboardViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>('netSales');
  const [sortAsc, setSortAsc] = useState(false);
  const [selectedStoreId, setSelectedStoreId] = useState<string | null>(null);

  const sortedStores = useMemo(() => {
    return [...stores].sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortAsc ? diff : -diff;
    });
  }, [stores, sortKey, sortAsc]);

  const selectedStore = useMemo(
    () => stores.find((s) => s.storeId === selectedStoreId) ?? null,
    [stores, selectedStoreId]
  );

  const selectedStoreDetails = useMemo(() => {
    if (!selectedStoreId) return null;
    const rows = filteredRows.filter((r) => r.store_id === selectedStoreId);
    return {
      trends: computeWeeklyTrends(rows),
      categories: computeCategorySummaries(rows),
    };
  }, [filteredRows, selectedStoreId]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const renderSortHeader = (label: string, key: SortKey) => {
    const active = sortKey === key;
    return (
      <th className="py-2.5 px-3 text-right">
        <button
          type="button"
          onClick={() => handleSort(key)}
          className={`inline-flex items-center justify-end gap-1 font-semibold hover:text-slate-900 whitespace-nowrap ${
            active ? 'text-blue-700' : 'text-slate-600'
          }`}
        >
          {label}
          {active &&
            (sortAsc ? (
              <ArrowUp className="w-3 h-3" aria-hidden="true" />
            ) : (
              <ArrowDown className="w-3 h-3" aria-hidden="true" />
            ))}
        </button>
      </th>
    );
  };

  return (
    <div className="space-y-4">
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Store Performance Leaderboard
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Click column headers to sort or click any store row to inspect weekly trends and category mix
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {sortedStores.length} store(s)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <th className="py-2.5 px-4">Store</th>
                <th className="py-2.5 px-3">Region / City</th>
                <th className="py-2.5 px-3">Format</th>
                {renderSortHeader('Net Sales', 'netSales')}
                {renderSortHeader('Target Ach.', 'attainmentPct')}
                {renderSortHeader('Footfall', 'footfall')}
                {renderSortHeader('Conv %', 'conversionRatePct')}
                {renderSortHeader('Disc %', 'discountRatePct')}
                {renderSortHeader('Ret %', 'returnRatePct')}
                {renderSortHeader('Stockouts', 'stockouts')}
                {renderSortHeader('Stockout %', 'stockoutRatePct')}
                <th className="py-2.5 px-3 text-right">Risk</th>
                {renderSortHeader('ROAS', 'roas')}
                {renderSortHeader('Rating', 'avgRating')}
                <th className="py-2.5 px-3 w-8" aria-label="Details" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {sortedStores.map((s) => {
                const attainClass =
                  s.attainmentPct >= 100
                    ? 'text-emerald-700'
                    : s.attainmentPct >= 95
                    ? 'text-amber-700'
                    : 'text-red-700';

                const riskClass =
                  s.stockoutRiskLabel === 'Nominal'
                    ? 'text-emerald-700'
                    : s.stockoutRiskLabel === 'Watch'
                    ? 'text-amber-700'
                    : 'text-red-700';

                return (
                  <tr
                    key={s.storeId}
                    onClick={() => setSelectedStoreId(s.storeId)}
                    className="h-10 hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-2 px-4">
                      <div className="font-semibold text-slate-900 whitespace-nowrap">
                        {s.storeName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        {s.storeId}
                        {!s.matchedInMaster && ' · Unmapped'}
                      </div>
                    </td>
                    <td className="py-2 px-3 whitespace-nowrap">
                      <span className="font-medium text-slate-800">{s.region}</span>
                      <span className="text-slate-300 mx-1.5" aria-hidden="true">·</span>
                      <span className="text-slate-500">{s.city}</span>
                    </td>
                    <td className="py-2 px-3 text-slate-600 whitespace-nowrap">{s.storeFormat}</td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(s.netSales, true)}
                    </td>
                    <td className={`py-2 px-3 text-right font-mono tabular-nums font-semibold ${attainClass}`}>
                      {formatPercent(s.attainmentPct)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatNumber(s.footfall, true)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatPercent(s.conversionRatePct)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatPercent(s.discountRatePct)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatPercent(s.returnRatePct)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatNumber(s.stockouts)}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {formatPercent(s.stockoutRatePct)}
                    </td>
                    <td className={`py-2 px-3 text-right text-xs font-semibold ${riskClass}`}>
                      {s.stockoutRiskLabel}
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700">
                      {s.roas.toFixed(1)}x
                    </td>
                    <td className="py-2 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {s.avgRating.toFixed(2)}
                    </td>
                    <td className="py-2 px-3 text-right text-slate-400">
                      <ChevronRight className="w-4 h-4 inline" aria-hidden="true" />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Store Detail Slide-over Drawer */}
      {selectedStore && selectedStoreDetails && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/35"
          role="dialog"
          aria-modal="true"
          aria-label={`Store details for ${selectedStore.storeName}`}
        >
          <div className="w-full max-w-xl bg-white h-full border-l border-slate-200 overflow-y-auto flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 sticky top-0 bg-white z-10">
              <div>
                <div className="text-xs font-mono text-slate-500">
                  {selectedStore.storeId} · {selectedStore.region} · {selectedStore.city} · {selectedStore.storeFormat}
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900 mt-0.5">
                  {selectedStore.storeName}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStoreId(null)}
                aria-label="Close store details"
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="border border-slate-200 rounded-md p-3">
                  <div className="text-[11px] text-slate-500">Target Achievement</div>
                  <div className="text-base font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    {formatPercent(selectedStore.attainmentPct)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-md p-3">
                  <div className="text-[11px] text-slate-500">Conversion Rate</div>
                  <div className="text-base font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    {formatPercent(selectedStore.conversionRatePct)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-md p-3">
                  <div className="text-[11px] text-slate-500">Return Rate</div>
                  <div className="text-base font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    {formatPercent(selectedStore.returnRatePct)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-md p-3">
                  <div className="text-[11px] text-slate-500">Discount Rate</div>
                  <div className="text-base font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    {formatPercent(selectedStore.discountRatePct)}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-md p-3">
                  <div className="text-[11px] text-slate-500">Stockout Indicator</div>
                  <div className="text-base font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    {formatPercent(selectedStore.stockoutRatePct)} · {selectedStore.stockoutRiskLabel}
                  </div>
                </div>
                <div className="border border-slate-200 rounded-md p-3">
                  <div className="text-[11px] text-slate-500">Net Sales / Rating</div>
                  <div className="text-base font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                    {formatCurrency(selectedStore.netSales, true)} · {selectedStore.avgRating.toFixed(2)}
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-display text-sm font-semibold text-slate-900 mb-3">
                  Weekly Net Sales vs. Target
                </h4>
                <div className="h-52 border border-slate-200 rounded-md p-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={selectedStoreDetails.trends}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748B' }} minTickGap={20} />
                      <YAxis
                        tickFormatter={(v) => formatCurrency(Number(v), true)}
                        tick={{ fontSize: 10, fill: '#64748B' }}
                        width={54}
                      />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const pt = payload[0].payload as { fullLabel: string; netSales: number; salesTarget: number };
                          return (
                            <div className="bg-white border border-slate-200 rounded-md shadow-sm p-2.5 text-xs space-y-1 tabular-nums">
                              <div className="font-semibold text-slate-900">Week of {pt.fullLabel}</div>
                              <div className="flex justify-between gap-4">
                                <span className="text-slate-500">Net Sales</span>
                                <span className="font-mono font-semibold text-blue-700">
                                  {formatCurrency(pt.netSales)}
                                </span>
                              </div>
                              <div className="flex justify-between gap-4">
                                <span className="text-slate-500">Target</span>
                                <span className="font-mono text-slate-700">
                                  {formatCurrency(pt.salesTarget)}
                                </span>
                              </div>
                            </div>
                          );
                        }}
                      />
                      <Bar dataKey="netSales" name="Net Sales" fill="#1D4ED8" radius={[3, 3, 0, 0]} />
                      <Bar dataKey="salesTarget" name="Target" fill="#CBD5E1" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div>
                <h4 className="font-display text-sm font-semibold text-slate-900 mb-3">
                  Category Breakdown
                </h4>
                <div className="border border-slate-200 rounded-md overflow-hidden">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                        <th className="py-2 px-3">Category</th>
                        <th className="py-2 px-3 text-right">Net Sales</th>
                        <th className="py-2 px-3 text-right">Share</th>
                        <th className="py-2 px-3 text-right">Disc %</th>
                        <th className="py-2 px-3 text-right">Stockouts</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedStoreDetails.categories.map((c) => (
                        <tr key={c.category} className="h-9">
                          <td className="py-1.5 px-3 font-medium text-slate-900">{c.category}</td>
                          <td className="py-1.5 px-3 text-right font-mono tabular-nums text-slate-900">
                            {formatCurrency(c.netSales)}
                          </td>
                          <td className="py-1.5 px-3 text-right font-mono tabular-nums text-slate-600">
                            {formatPercent(c.shareOfNetSalesPct)}
                          </td>
                          <td className="py-1.5 px-3 text-right font-mono tabular-nums text-slate-600">
                            {formatPercent(c.discountRatePct)}
                          </td>
                          <td className="py-1.5 px-3 text-right font-mono tabular-nums text-slate-600">
                            {formatNumber(c.stockouts)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
