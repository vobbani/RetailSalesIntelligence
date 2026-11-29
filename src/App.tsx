import { ArrowRight, FileSpreadsheet, Upload, X } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { CalculatedIndicatorsPanel } from './components/CalculatedIndicatorsPanel';
import { FilterBar } from './components/FilterBar';
import { InsightsSection } from './components/InsightsSection';
import { KpiGrid } from './components/KpiGrid';
import { OverviewCharts } from './components/OverviewCharts';
import { RegionalMatrixView } from './components/RegionalMatrixView';
import { StoreLeaderboardView } from './components/StoreLeaderboardView';
import { TopBar } from './components/TopBar';
import { WorkbookUploadPanel } from './components/WorkbookUploadPanel';
import {
  FileUploadStatus,
  FilterState,
  STORE_MASTER_COLUMNS,
  StoreMasterRow,
  WEEKLY_SALES_COLUMNS,
  WeeklySalesRow,
  WorkspaceTab,
} from './types/retail';
import {
  applyFilters,
  computeCategorySummaries,
  computeFormatSummaries,
  computeKPIs,
  computeRegionSummaries,
  computeStoreSummaries,
  computeWeeklyTrends,
  extractFilterOptions,
  generateBusinessInsights,
  reconcileSalesWithMaster,
} from './utils/analyticsEngine';
import {
  exportStoresToCSV,
  parseStoreMasterFile,
  parseWeeklySalesFile,
} from './utils/excelParser';
import { formatWeekRangeLabel } from './utils/formatters';
import { generateSampleWeeklySales, SAMPLE_STORE_MASTER } from './utils/sampleData';

const INITIAL_FILTERS: FilterState = {
  region: 'ALL',
  storeFormat: 'ALL',
  productCategory: 'ALL',
  city: 'ALL',
  storeId: 'ALL',
  startWeek: '',
  endWeek: '',
  searchQuery: '',
};

function buildInitialSampleState() {
  const sampleSales = generateSampleWeeklySales();
  const sampleMaster = SAMPLE_STORE_MASTER;

  const salesStatus: FileUploadStatus = {
    fileName: 'Retail Weekly Sales.xlsx',
    sheetName: 'Retail Weekly Sales',
    availableSheets: ['Retail Weekly Sales'],
    rowCount: sampleSales.length,
    uploadedAt: 'Sample Dataset',
    isSample: true,
    detectedColumns: [...WEEKLY_SALES_COLUMNS],
    missingColumns: [],
    extraColumns: [],
    warnings: [],
  };

  const masterStatus: FileUploadStatus = {
    fileName: 'Store_Master.xlsx',
    sheetName: 'Store_Master',
    availableSheets: ['Store_Master'],
    rowCount: sampleMaster.length,
    uploadedAt: 'Sample Dataset',
    isSample: true,
    detectedColumns: [...STORE_MASTER_COLUMNS],
    missingColumns: [],
    extraColumns: [],
    warnings: [],
  };

  return { sampleSales, sampleMaster, salesStatus, masterStatus };
}

export default function App() {
  const initial = useMemo(() => buildInitialSampleState(), []);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);

  const [salesRows, setSalesRows] = useState<WeeklySalesRow[]>(initial.sampleSales);
  const [masterRows, setMasterRows] = useState<StoreMasterRow[]>(initial.sampleMaster);

  const [salesStatus, setSalesStatus] = useState<FileUploadStatus | null>(initial.salesStatus);
  const [masterStatus, setMasterStatus] = useState<FileUploadStatus | null>(initial.masterStatus);

  const [salesFileRef, setSalesFileRef] = useState<File | null>(null);
  const [masterFileRef, setMasterFileRef] = useState<File | null>(null);

  const [stagedSales, setStagedSales] = useState<{
    rows: WeeklySalesRow[];
    status: FileUploadStatus;
    file: File;
  } | null>(null);
  const [stagedMaster, setStagedMaster] = useState<{
    rows: StoreMasterRow[];
    status: FileUploadStatus;
    file: File;
  } | null>(null);

  const [salesError, setSalesError] = useState<string | null>(null);
  const [masterError, setMasterError] = useState<string | null>(null);

  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS);

  const reconciled = useMemo(
    () => reconcileSalesWithMaster(salesRows, masterRows),
    [salesRows, masterRows]
  );

  const previewAudit = useMemo(() => {
    if (!stagedSales && !stagedMaster) return reconciled.audit;
    return reconcileSalesWithMaster(
      stagedSales ? stagedSales.rows : salesRows,
      stagedMaster ? stagedMaster.rows : masterRows
    ).audit;
  }, [stagedSales, stagedMaster, salesRows, masterRows, reconciled.audit]);

  const filterOptions = useMemo(
    () => extractFilterOptions(reconciled.rows, masterRows),
    [reconciled.rows, masterRows]
  );

  // Cascade city & store dropdowns cleanly when a region is selected
  const scopedFilterOptions = useMemo(() => {
    if (filters.region === 'ALL') return filterOptions;
    const regionRows = reconciled.rows.filter((r) => r.region === filters.region);
    const regionCities = Array.from(new Set(regionRows.map((r) => r.city))).sort();
    const regionStores = filterOptions.stores.filter((s) => s.region === filters.region);
    return {
      ...filterOptions,
      cities: regionCities.length > 0 ? regionCities : filterOptions.cities,
      stores: regionStores.length > 0 ? regionStores : filterOptions.stores,
    };
  }, [filterOptions, filters.region, reconciled.rows]);

  const filteredRows = useMemo(
    () => applyFilters(reconciled.rows, filters),
    [reconciled.rows, filters]
  );

  const kpis = useMemo(() => computeKPIs(filteredRows), [filteredRows]);
  const trends = useMemo(() => computeWeeklyTrends(filteredRows), [filteredRows]);
  const regions = useMemo(() => computeRegionSummaries(filteredRows), [filteredRows]);
  const categories = useMemo(() => computeCategorySummaries(filteredRows), [filteredRows]);
  const formats = useMemo(() => computeFormatSummaries(filteredRows), [filteredRows]);
  const stores = useMemo(() => computeStoreSummaries(filteredRows), [filteredRows]);

  const insights = useMemo(
    () =>
      generateBusinessInsights(
        kpis,
        regions,
        categories,
        formats,
        stores,
        trends,
        reconciled.audit
      ),
    [kpis, regions, categories, formats, stores, trends, reconciled.audit]
  );

  const handleFilterChange = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  const handleStageSales = useCallback(async (file: File, preferredSheet?: string) => {
    setSalesError(null);
    try {
      const parsed = await parseWeeklySalesFile(file, preferredSheet);
      setStagedSales({ rows: parsed.rows, status: parsed.status, file });
    } catch (err) {
      setSalesError(err instanceof Error ? err.message : 'Unable to parse Retail Weekly Sales file.');
    }
  }, []);

  const handleStageMaster = useCallback(async (file: File, preferredSheet?: string) => {
    setMasterError(null);
    try {
      const parsed = await parseStoreMasterFile(file, preferredSheet);
      setStagedMaster({ rows: parsed.rows, status: parsed.status, file });
    } catch (err) {
      setMasterError(err instanceof Error ? err.message : 'Unable to parse Store_Master file.');
    }
  }, []);

  const handleChangeSalesSheet = useCallback(
    async (sheetName: string) => {
      if (stagedSales) {
        await handleStageSales(stagedSales.file, sheetName);
        return;
      }
      if (!salesFileRef) return;
      await handleStageSales(salesFileRef, sheetName);
    },
    [stagedSales, salesFileRef, handleStageSales]
  );

  const handleChangeMasterSheet = useCallback(
    async (sheetName: string) => {
      if (stagedMaster) {
        await handleStageMaster(stagedMaster.file, sheetName);
        return;
      }
      if (!masterFileRef) return;
      await handleStageMaster(masterFileRef, sheetName);
    },
    [stagedMaster, masterFileRef, handleStageMaster]
  );

  const handleDiscardStaged = useCallback(() => {
    setStagedSales(null);
    setStagedMaster(null);
    setSalesError(null);
    setMasterError(null);
  }, []);

  const handleCommitStaged = useCallback(() => {
    if (!stagedSales && !stagedMaster) return;
    if (stagedSales) {
      setSalesRows(stagedSales.rows);
      setSalesStatus(stagedSales.status);
      setSalesFileRef(stagedSales.file);
      setFilters(INITIAL_FILTERS);
    }
    if (stagedMaster) {
      setMasterRows(stagedMaster.rows);
      setMasterStatus(stagedMaster.status);
      setMasterFileRef(stagedMaster.file);
    }
    setStagedSales(null);
    setStagedMaster(null);
    setSalesError(null);
    setMasterError(null);
    setUploadModalOpen(false);
    setActiveTab('overview');
  }, [stagedSales, stagedMaster]);

  const handleLoadSample = useCallback(() => {
    const fresh = buildInitialSampleState();
    setSalesRows(fresh.sampleSales);
    setMasterRows(fresh.sampleMaster);
    setSalesStatus(fresh.salesStatus);
    setMasterStatus(fresh.masterStatus);
    setSalesFileRef(null);
    setMasterFileRef(null);
    setStagedSales(null);
    setStagedMaster(null);
    setSalesError(null);
    setMasterError(null);
    setFilters(INITIAL_FILTERS);
  }, []);

  const handleClearAll = useCallback(() => {
    setSalesRows([]);
    setMasterRows([]);
    setSalesStatus(null);
    setMasterStatus(null);
    setSalesFileRef(null);
    setMasterFileRef(null);
    setStagedSales(null);
    setStagedMaster(null);
    setSalesError(null);
    setMasterError(null);
    setFilters(INITIAL_FILTERS);
  }, []);

  const hasSalesData = salesRows.length > 0;
  const hasFilteredRows = filteredRows.length > 0;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenUpload={() => setUploadModalOpen(true)}
      />

      {/* Mobile Workspace Nav */}
      <div className="md:hidden bg-white border-b border-slate-200 px-4 py-2 flex items-center gap-2 overflow-x-auto">
        {(
          [
            { id: 'overview', label: 'Overview' },
            { id: 'regions', label: 'Regional Matrix' },
            { id: 'stores', label: 'Store Leaderboard' },
            { id: 'sources', label: 'Data Sources' },
          ] as { id: WorkspaceTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-blue-50 text-blue-700 font-semibold'
                : 'text-slate-600'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab !== 'sources' && (
        <FilterBar
          filters={filters}
          options={scopedFilterOptions}
          onChange={handleFilterChange}
          onReset={handleResetFilters}
          onExportCSV={() => exportStoresToCSV(stores)}
          hasData={hasSalesData}
        />
      )}

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-6 py-6 space-y-6">
        {/* Clean Unboxed Active Dataset Context Line */}
        {activeTab !== 'sources' && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-slate-700">
                {salesStatus ? salesStatus.fileName : 'No Weekly Sales file'}
                {salesStatus?.isSample && ' (Sample)'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-700">
                {masterStatus ? masterStatus.fileName : 'No Store Master file'}
                {masterStatus?.isSample && ' (Sample)'}
              </span>
              {hasSalesData && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {filteredRows.length.toLocaleString()} / {salesRows.length.toLocaleString()} rows
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {regions.length} region(s)
                  </span>
                  {filterOptions.weeks.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        {formatWeekRangeLabel(
                          filters.startWeek || filterOptions.weeks[0],
                          filters.endWeek || filterOptions.weeks[filterOptions.weeks.length - 1]
                        )}
                      </span>
                    </>
                  )}
                  {masterRows.length > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Store Master Match {reconciled.audit.matchRatePct.toFixed(0)}%
                      </span>
                    </>
                  )}
                </>
              )}
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('sources')}
              className="text-xs font-medium text-blue-700 hover:underline self-start sm:self-auto whitespace-nowrap"
            >
              Manage workbooks & schema
            </button>
          </div>
        )}

        {activeTab === 'sources' ? (
          <WorkbookUploadPanel
            activeSalesStatus={salesStatus}
            activeMasterStatus={masterStatus}
            stagedSalesStatus={stagedSales?.status ?? null}
            stagedMasterStatus={stagedMaster?.status ?? null}
            salesError={salesError}
            masterError={masterError}
            audit={previewAudit}
            onStageSales={handleStageSales}
            onStageMaster={handleStageMaster}
            onChangeSalesSheet={handleChangeSalesSheet}
            onChangeMasterSheet={handleChangeMasterSheet}
            onDiscardStaged={handleDiscardStaged}
            onCommitStaged={handleCommitStaged}
            onLoadSample={handleLoadSample}
            onClearAll={handleClearAll}
          />
        ) : !hasSalesData ? (
          /* Empty State when user clears data or hasn't uploaded Retail Weekly Sales.xlsx yet */
          <section className="bg-white border border-slate-200 rounded-lg p-10 text-center max-w-2xl mx-auto my-8 space-y-4">
            <FileSpreadsheet className="w-10 h-10 text-slate-400 mx-auto" aria-hidden="true" />
            <div className="space-y-1.5">
              <h1 className="font-display text-lg font-semibold text-slate-900">
                {masterRows.length > 0
                  ? `Store Master Loaded (${masterRows.length} stores) — Waiting for Weekly Sales`
                  : 'Upload Retail Workbooks to Begin'}
              </h1>
              <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                Upload your <span className="font-mono text-slate-800">Retail Weekly Sales.xlsx</span> and{' '}
                <span className="font-mono text-slate-800">Store_Master.xlsx</span> files to generate multi-region KPI scorecards, interactive charts, and automated business insights.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setUploadModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Upload Workbooks
              </button>
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors"
              >
                Load Sample 5-Region Dataset
              </button>
            </div>
          </section>
        ) : !hasFilteredRows ? (
          /* Empty State when active filters match 0 rows */
          <section className="bg-white border border-slate-200 rounded-lg p-10 text-center max-w-lg mx-auto my-8 space-y-3">
            <h2 className="font-display text-base font-semibold text-slate-900">
              No records match your current filters
            </h2>
            <p className="text-xs text-slate-600">
              Try widening your week range or resetting region, format, category, and city filters.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
            >
              Reset All Filters
            </button>
          </section>
        ) : activeTab === 'overview' ? (
          <>
            <CalculatedIndicatorsPanel kpis={kpis} />
            <KpiGrid kpis={kpis} />
            <OverviewCharts
              trends={trends}
              regions={regions}
              categories={categories}
              formats={formats}
              activeRegion={filters.region}
              activeCategory={filters.productCategory}
              onFilterChange={handleFilterChange}
            />
            <InsightsSection insights={insights} onApplyFilter={handleFilterChange} />
          </>
        ) : activeTab === 'regions' ? (
          <>
            <CalculatedIndicatorsPanel kpis={kpis} />
            <RegionalMatrixView
              regions={regions}
              stores={stores}
              filteredRows={filteredRows}
              onFilterChange={handleFilterChange}
            />
            <InsightsSection insights={insights} onApplyFilter={handleFilterChange} />
          </>
        ) : (
          <StoreLeaderboardView stores={stores} filteredRows={filteredRows} />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white px-6 py-4 text-xs text-slate-500">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>Meridian Retail Analytics · Multi-Region Operations Console</span>
          <span className="font-mono">
            Supports Retail Weekly Sales.xlsx &amp; Store_Master.xlsx
          </span>
        </div>
      </footer>

      {/* Quick Upload Modal */}
      {uploadModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Upload Retail Workbooks"
        >
          <div className="bg-slate-50 border border-slate-200 rounded-lg w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-lg">
            <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  Upload Retail Workbooks
                </h2>
                <p className="text-xs text-slate-500">
                  Files are parsed locally in your browser with instant column validation
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUploadModalOpen(false)}
                aria-label="Close upload dialog"
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6">
              <WorkbookUploadPanel
                activeSalesStatus={salesStatus}
                activeMasterStatus={masterStatus}
                stagedSalesStatus={stagedSales?.status ?? null}
                stagedMasterStatus={stagedMaster?.status ?? null}
                salesError={salesError}
                masterError={masterError}
                audit={previewAudit}
                onStageSales={handleStageSales}
                onStageMaster={handleStageMaster}
                onChangeSalesSheet={handleChangeSalesSheet}
                onChangeMasterSheet={handleChangeMasterSheet}
                onDiscardStaged={handleDiscardStaged}
                onCommitStaged={handleCommitStaged}
                onLoadSample={handleLoadSample}
                onClearAll={handleClearAll}
                compact
                hideCommitBar
              />
            </div>

            <div className="bg-white border-t border-slate-200 px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setUploadModalOpen(false);
                  setActiveTab('sources');
                }}
                className="text-xs font-medium text-blue-700 hover:underline self-start sm:self-auto"
              >
                Open full schema &amp; reconciliation view
              </button>
              <div className="flex items-center gap-2.5 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={() => {
                    handleDiscardStaged();
                    setUploadModalOpen(false);
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleCommitStaged}
                  disabled={!stagedSales && !stagedMaster}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  Finish &amp; Apply to Dashboard
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
