import { Download, RotateCcw, Search } from 'lucide-react';
import { FilterState } from '../types/retail';
import { formatWeekDisplay } from '../utils/formatters';

interface FilterOptions {
  regions: string[];
  storeFormats: string[];
  productCategories: string[];
  cities: string[];
  weeks: string[];
  stores: { id: string; name: string; region: string }[];
}

interface FilterBarProps {
  filters: FilterState;
  options: FilterOptions;
  onChange: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  onExportCSV: () => void;
  hasData: boolean;
}

export function FilterBar({
  filters,
  options,
  onChange,
  onReset,
  onExportCSV,
  hasData,
}: FilterBarProps) {
  const activeFilterCount = [
    filters.region !== 'ALL',
    filters.storeFormat !== 'ALL',
    filters.productCategory !== 'ALL',
    filters.city !== 'ALL',
    filters.storeId !== 'ALL',
    Boolean(filters.startWeek && options.weeks.length > 0 && filters.startWeek !== options.weeks[0]),
    Boolean(
      filters.endWeek &&
        options.weeks.length > 0 &&
        filters.endWeek !== options.weeks[options.weeks.length - 1]
    ),
    filters.searchQuery.trim().length > 0,
  ].filter(Boolean).length;

  return (
    <section
      aria-label="Analytics Filters"
      className="bg-white border-b border-slate-200 px-6 py-3"
    >
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-[260px]">
          <Search
            className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={filters.searchQuery}
            onChange={(e) => onChange({ searchQuery: e.target.value })}
            placeholder="Search store, city, ID..."
            aria-label="Search stores, cities, or categories"
            disabled={!hasData}
            className="w-full h-9 pl-8 pr-3 text-xs bg-slate-50 border border-slate-200 rounded-md text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 disabled:opacity-50"
          />
        </div>

        <select
          aria-label="Filter by region"
          value={filters.region}
          onChange={(e) => onChange({ region: e.target.value, city: 'ALL', storeId: 'ALL' })}
          disabled={!hasData}
          className="h-9 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50"
        >
          <option value="ALL">All Regions ({options.regions.length})</option>
          {options.regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by store format"
          value={filters.storeFormat}
          onChange={(e) => onChange({ storeFormat: e.target.value })}
          disabled={!hasData}
          className="h-9 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50"
        >
          <option value="ALL">All Formats</option>
          {options.storeFormats.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by product category"
          value={filters.productCategory}
          onChange={(e) => onChange({ productCategory: e.target.value })}
          disabled={!hasData}
          className="h-9 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50"
        >
          <option value="ALL">All Categories</option>
          {options.productCategories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by city"
          value={filters.city}
          onChange={(e) => onChange({ city: e.target.value })}
          disabled={!hasData}
          className="h-9 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50"
        >
          <option value="ALL">All Cities</option>
          {options.cities.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by store"
          value={filters.storeId}
          onChange={(e) => onChange({ storeId: e.target.value })}
          disabled={!hasData}
          className="h-9 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 max-w-[180px] truncate focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:opacity-50"
        >
          <option value="ALL">All Stores ({options.stores.length})</option>
          {options.stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.id})
            </option>
          ))}
        </select>

        {options.weeks.length > 0 && (
          <div className="flex items-center gap-1.5 text-xs text-slate-600">
            <span className="text-slate-400">Weeks</span>
            <select
              aria-label="Start week"
              value={filters.startWeek || options.weeks[0]}
              onChange={(e) => onChange({ startWeek: e.target.value })}
              className="h-9 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {options.weeks.map((w) => (
                <option key={w} value={w}>
                  {formatWeekDisplay(w)}
                </option>
              ))}
            </select>
            <span className="text-slate-400">–</span>
            <select
              aria-label="End week"
              value={filters.endWeek || options.weeks[options.weeks.length - 1]}
              onChange={(e) => onChange({ endWeek: e.target.value })}
              className="h-9 px-2.5 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              {options.weeks.map((w) => (
                <option key={w} value={w}>
                  {formatWeekDisplay(w)}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="ml-auto flex items-center gap-2 shrink-0">
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset ({activeFilterCount})
            </button>
          )}
          <button
            type="button"
            onClick={onExportCSV}
            disabled={!hasData}
            className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>
    </section>
  );
}
