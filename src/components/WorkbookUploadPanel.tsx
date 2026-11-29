import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { DragEvent, useRef, useState } from 'react';
import {
  FileUploadStatus,
  JoinAuditSummary,
  STORE_MASTER_COLUMNS,
  WEEKLY_SALES_COLUMNS,
} from '../types/retail';
import { downloadSampleWorkbook } from '../utils/excelParser';
import { formatPercent } from '../utils/formatters';

interface WorkbookUploadPanelProps {
  activeSalesStatus: FileUploadStatus | null;
  activeMasterStatus: FileUploadStatus | null;
  stagedSalesStatus: FileUploadStatus | null;
  stagedMasterStatus: FileUploadStatus | null;
  salesError: string | null;
  masterError: string | null;
  audit: JoinAuditSummary;
  onStageSales: (file: File, preferredSheet?: string) => Promise<void>;
  onStageMaster: (file: File, preferredSheet?: string) => Promise<void>;
  onChangeSalesSheet: (sheetName: string) => Promise<void>;
  onChangeMasterSheet: (sheetName: string) => Promise<void>;
  onDiscardStaged: () => void;
  onCommitStaged: () => void;
  onLoadSample: () => void;
  onClearAll: () => void;
  compact?: boolean;
  hideCommitBar?: boolean;
}

export function WorkbookUploadPanel({
  activeSalesStatus,
  activeMasterStatus,
  stagedSalesStatus,
  stagedMasterStatus,
  salesError,
  masterError,
  audit,
  onStageSales,
  onStageMaster,
  onChangeSalesSheet,
  onChangeMasterSheet,
  onDiscardStaged,
  onCommitStaged,
  onLoadSample,
  onClearAll,
  compact = false,
  hideCommitBar = false,
}: WorkbookUploadPanelProps) {
  const salesInputRef = useRef<HTMLInputElement>(null);
  const masterInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState<'sales' | 'master' | null>(null);
  const [busy, setBusy] = useState<'sales' | 'master' | null>(null);

  const displayedSalesStatus = stagedSalesStatus ?? activeSalesStatus;
  const displayedMasterStatus = stagedMasterStatus ?? activeMasterStatus;
  const hasStagedChanges = Boolean(stagedSalesStatus || stagedMasterStatus);

  const handleFile = async (kind: 'sales' | 'master', file: File | undefined) => {
    if (!file) return;
    setBusy(kind);
    try {
      if (kind === 'sales') {
        await onStageSales(file);
      } else {
        await onStageMaster(file);
      }
    } finally {
      setBusy(null);
    }
  };

  const handleDrop = async (e: DragEvent<HTMLDivElement>, kind: 'sales' | 'master') => {
    e.preventDefault();
    setDragOver(null);
    const file = e.dataTransfer.files?.[0];
    await handleFile(kind, file);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Workbook Ingestion &amp; Schema Validation
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Select <span className="font-mono text-slate-700">Retail Weekly Sales.xlsx</span> and{' '}
            <span className="font-mono text-slate-700">Store_Master.xlsx</span>, verify their columns, then click{' '}
            <span className="font-semibold text-slate-700">Finish &amp; Apply to Dashboard</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            Load Sample Dataset
          </button>
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-white border border-slate-200 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            Clear Data
          </button>
        </div>
      </div>

      {/* Two Distinct File Dropzones */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Retail Weekly Sales.xlsx */}
        <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-500">
                  File 1 · Weekly Store &amp; Category Transactions
                </div>
                <h3 className="font-display text-sm font-semibold text-slate-900 mt-0.5">
                  Retail Weekly Sales.xlsx
                </h3>
              </div>
              <button
                type="button"
                onClick={() => downloadSampleWorkbook('sales')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Sample .xlsx
              </button>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver('sales');
              }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => handleDrop(e, 'sales')}
              className={`border border-dashed rounded-md p-5 text-center transition-colors ${
                dragOver === 'sales'
                  ? 'border-blue-600 bg-blue-50/50'
                  : 'border-slate-300 bg-slate-50/60 hover:border-slate-400'
              }`}
            >
              <input
                ref={salesInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  void handleFile('sales', file);
                  e.target.value = '';
                }}
              />
              <FileSpreadsheet
                className="w-6 h-6 text-slate-400 mx-auto mb-2"
                aria-hidden="true"
              />
              <p className="text-xs font-medium text-slate-700">
                {busy === 'sales'
                  ? 'Parsing Retail Weekly Sales...'
                  : 'Drop Retail Weekly Sales.xlsx here or browse'}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Supports .xlsx, .xls, and .csv · 19 required columns
              </p>
              <button
                type="button"
                onClick={() => salesInputRef.current?.click()}
                disabled={busy === 'sales'}
                className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Select Weekly Sales File
              </button>
            </div>

            {salesError && (
              <div className="flex items-start gap-2 p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{salesError}</span>
              </div>
            )}

            {displayedSalesStatus && (
              <div className="border-t border-slate-100 pt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                    {stagedSalesStatus ? (
                      <Clock className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    )}
                    {displayedSalesStatus.fileName}
                    {stagedSalesStatus
                      ? ' · Staged (Ready to apply)'
                      : displayedSalesStatus.isSample
                      ? ' (Sample)'
                      : ' · Active'}
                  </span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {displayedSalesStatus.rowCount.toLocaleString()} rows
                  </span>
                </div>

                {displayedSalesStatus.availableSheets.length > 1 && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Worksheet</span>
                    <select
                      aria-label="Select worksheet for Retail Weekly Sales"
                      value={displayedSalesStatus.sheetName}
                      onChange={(e) => void onChangeSalesSheet(e.target.value)}
                      className="h-8 px-2 text-xs bg-white border border-slate-200 rounded text-slate-800"
                    >
                      {displayedSalesStatus.availableSheets.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {displayedSalesStatus.warnings.length > 0 && (
                  <div className="p-2.5 rounded bg-amber-50 border border-amber-200 text-amber-800 space-y-1">
                    {displayedSalesStatus.warnings.map((w) => (
                      <div key={w}>{w}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {!compact && (
            <div className="pt-3 border-t border-slate-100">
              <div className="text-[11px] font-medium text-slate-500 mb-2">
                Expected Columns ({WEEKLY_SALES_COLUMNS.length})
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1 text-[11px] font-mono">
                {WEEKLY_SALES_COLUMNS.map((col) => {
                  const missing = displayedSalesStatus?.missingColumns.includes(col);
                  return (
                    <div
                      key={col}
                      className={`truncate ${
                        missing
                          ? 'text-red-700 font-semibold'
                          : displayedSalesStatus
                          ? 'text-emerald-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {missing ? '× ' : displayedSalesStatus ? '✓ ' : '· '}
                      {col}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Card 2: Store_Master.xlsx */}
        <section className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-500">
                  File 2 · Authoritative Store Directory
                </div>
                <h3 className="font-display text-sm font-semibold text-slate-900 mt-0.5">
                  Store_Master.xlsx
                </h3>
              </div>
              <button
                type="button"
                onClick={() => downloadSampleWorkbook('master')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Sample .xlsx
              </button>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver('master');
              }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => handleDrop(e, 'master')}
              className={`border border-dashed rounded-md p-5 text-center transition-colors ${
                dragOver === 'master'
                  ? 'border-blue-600 bg-blue-50/50'
                  : 'border-slate-300 bg-slate-50/60 hover:border-slate-400'
              }`}
            >
              <input
                ref={masterInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  void handleFile('master', file);
                  e.target.value = '';
                }}
              />
              <FileSpreadsheet
                className="w-6 h-6 text-slate-400 mx-auto mb-2"
                aria-hidden="true"
              />
              <p className="text-xs font-medium text-slate-700">
                {busy === 'master'
                  ? 'Parsing Store_Master...'
                  : 'Drop Store_Master.xlsx here or browse'}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Supports .xlsx, .xls, and .csv · 5 required columns
              </p>
              <button
                type="button"
                onClick={() => masterInputRef.current?.click()}
                disabled={busy === 'master'}
                className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Select Store Master File
              </button>
            </div>

            {masterError && (
              <div className="flex items-start gap-2 p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-800">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{masterError}</span>
              </div>
            )}

            {displayedMasterStatus && (
              <div className="border-t border-slate-100 pt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                    {stagedMasterStatus ? (
                      <Clock className="w-4 h-4 text-blue-700 shrink-0" aria-hidden="true" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                    )}
                    {displayedMasterStatus.fileName}
                    {stagedMasterStatus
                      ? ' · Staged (Ready to apply)'
                      : displayedMasterStatus.isSample
                      ? ' (Sample)'
                      : ' · Active'}
                  </span>
                  <span className="font-mono tabular-nums text-slate-600">
                    {displayedMasterStatus.rowCount.toLocaleString()} stores
                  </span>
                </div>

                {displayedMasterStatus.availableSheets.length > 1 && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500">Worksheet</span>
                    <select
                      aria-label="Select worksheet for Store Master"
                      value={displayedMasterStatus.sheetName}
                      onChange={(e) => void onChangeMasterSheet(e.target.value)}
                      className="h-8 px-2 text-xs bg-white border border-slate-200 rounded text-slate-800"
                    >
                      {displayedMasterStatus.availableSheets.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {displayedMasterStatus.warnings.length > 0 && (
                  <div className="p-2.5 rounded bg-amber-50 border border-amber-200 text-amber-800 space-y-1">
                    {displayedMasterStatus.warnings.map((w) => (
                      <div key={w}>{w}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {!compact && (
            <div className="pt-3 border-t border-slate-100">
              <div className="text-[11px] font-medium text-slate-500 mb-2">
                Expected Columns ({STORE_MASTER_COLUMNS.length})
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1 text-[11px] font-mono">
                {STORE_MASTER_COLUMNS.map((col) => {
                  const missing = displayedMasterStatus?.missingColumns.includes(col);
                  return (
                    <div
                      key={col}
                      className={`truncate ${
                        missing
                          ? 'text-red-700 font-semibold'
                          : displayedMasterStatus
                          ? 'text-emerald-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {missing ? '× ' : displayedMasterStatus ? '✓ ' : '· '}
                      {col}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Finish & Apply Action Bar (Data Sources tab view) */}
      {!hideCommitBar && (
        <section className="bg-white border border-slate-200 rounded-lg px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs">
            {hasStagedChanges ? (
              <>
                <div className="font-semibold text-slate-900">
                  Files staged and validated — ready to update dashboard
                </div>
                <div className="text-slate-500 mt-0.5">
                  {[
                    stagedSalesStatus
                      ? `Weekly Sales: ${stagedSalesStatus.fileName} (${stagedSalesStatus.rowCount.toLocaleString()} rows)`
                      : null,
                    stagedMasterStatus
                      ? `Store Master: ${stagedMasterStatus.fileName} (${stagedMasterStatus.rowCount.toLocaleString()} stores)`
                      : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </>
            ) : (
              <>
                <div className="font-medium text-slate-900">
                  No pending file changes
                </div>
                <div className="text-slate-500 mt-0.5">
                  Upload one or both workbooks above, then click Finish &amp; Apply to Dashboard.
                </div>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {hasStagedChanges && (
              <button
                type="button"
                onClick={onDiscardStaged}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
              >
                Discard Staged
              </button>
            )}
            <button
              type="button"
              onClick={onCommitStaged}
              disabled={!hasStagedChanges}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors disabled:bg-slate-200 disabled:text-slate-500 disabled:cursor-not-allowed whitespace-nowrap"
            >
              Finish &amp; Apply to Dashboard
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* Store_Master <-> Weekly Sales Join Audit */}
      {!compact && (displayedSalesStatus || displayedMasterStatus) && (
        <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Store Master Reconciliation Audit
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Joins transaction rows on <span className="font-mono">store_id</span> and resolves authoritative store_name, region, city, and store_format from Store_Master.xlsx
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums font-semibold text-slate-900">
              Match Coverage: {formatPercent(audit.matchRatePct)}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <div className="text-slate-500">Sales Rows Ingested</div>
              <div className="text-lg font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                {audit.totalSalesRows.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Master Stores Loaded</div>
              <div className="text-lg font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                {audit.totalMasterStores.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Matched Active Stores</div>
              <div className="text-lg font-mono font-semibold tabular-nums text-emerald-700 mt-0.5">
                {audit.matchedStoreIdsCount.toLocaleString()}
              </div>
            </div>
            <div>
              <div className="text-slate-500">Unmatched / Inactive</div>
              <div className="text-lg font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
                {audit.unmatchedSalesStoreIds.length} / {audit.masterStoresWithoutSales.length}
              </div>
            </div>
          </div>

          {(audit.unmatchedSalesStoreIds.length > 0 || audit.masterStoresWithoutSales.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-xs">
              {audit.unmatchedSalesStoreIds.length > 0 && (
                <div>
                  <div className="font-semibold text-amber-800 mb-1">
                    Sales store_ids missing from Store_Master ({audit.unmatchedSalesStoreIds.length})
                  </div>
                  <div className="font-mono text-slate-600">
                    {audit.unmatchedSalesStoreIds.join(', ')}
                  </div>
                </div>
              )}
              {audit.masterStoresWithoutSales.length > 0 && (
                <div>
                  <div className="font-semibold text-slate-800 mb-1">
                    Master stores with zero sales rows ({audit.masterStoresWithoutSales.length})
                  </div>
                  <div className="text-slate-600">
                    {audit.masterStoresWithoutSales
                      .map((m) => `${m.store_name} (${m.store_id})`)
                      .join(', ')}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
