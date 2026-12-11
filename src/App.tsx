import {
  BookmarkPlus,
  Check,
  Download,
  Moon,
  RotateCcw,
  Sun,
  Upload,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChartControls } from './components/ChartControls';
import { DataImportModal } from './components/DataImportModal';
import { DataTableEditor } from './components/DataTableEditor';
import { PlotlyChart, PlotlyChartHandle } from './components/PlotlyChart';
import { SavedDashboardView } from './components/SavedDashboardView';
import { SAMPLE_DATASETS } from './data/sampleDatasets';
import {
  ChartConfig,
  DataRow,
  DataValue,
  SavedChartItem,
} from './types/dashboard';
import {
  analyzeColumns,
  computeColumnStats,
  formatNumber,
} from './utils/dataParser';

type AppTab = 'studio' | 'table' | 'dashboard';

const SAVED_CHARTS_KEY = 'grafik_studio_saved_charts_v1';
const THEME_KEY = 'grafik_studio_theme';

export default function App() {
  const initialDataset = SAMPLE_DATASETS[0];

  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem(THEME_KEY) === 'dark';
  });

  const [activeTab, setActiveTab] = useState<AppTab>('studio');
  const [activeDatasetId, setActiveDatasetId] = useState<string>(initialDataset.id);
  const [datasetName, setDatasetName] = useState<string>(initialDataset.name);
  const [datasetCategory, setDatasetCategory] = useState<string>(initialDataset.category);
  const [columns, setColumns] = useState<string[]>(initialDataset.columns);
  const [rows, setRows] = useState<DataRow[]>(initialDataset.rows);

  const [chartConfig, setChartConfig] = useState<ChartConfig>({
    id: 'active-chart',
    ...initialDataset.defaultChart,
  });

  const [savedCharts, setSavedCharts] = useState<SavedChartItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(SAVED_CHARTS_KEY);
      return raw ? (JSON.parse(raw) as SavedChartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [isImportOpen, setIsImportOpen] = useState(false);
  const [justSaved, setJustSaved] = useState(false);

  const chartRef = useRef<PlotlyChartHandle | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem(THEME_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(THEME_KEY, 'light');
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_CHARTS_KEY, JSON.stringify(savedCharts));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [savedCharts]);

  const columnInfos = useMemo(
    () => analyzeColumns(columns, rows),
    [columns, rows]
  );

  const activeStatColumn = useMemo(() => {
    if (chartConfig.type === 'histogram') {
      return chartConfig.xColumn;
    }
    return chartConfig.yColumns[0] || '';
  }, [chartConfig]);

  const primaryStats = useMemo(
    () => computeColumnStats(rows, activeStatColumn),
    [rows, activeStatColumn]
  );

  const handleSelectSample = (id: string) => {
    const found = SAMPLE_DATASETS.find((d) => d.id === id);
    if (!found) return;
    setActiveDatasetId(found.id);
    setDatasetName(found.name);
    setDatasetCategory(found.category);
    setColumns([...found.columns]);
    setRows(found.rows.map((r) => ({ ...r })));
    setChartConfig({
      id: 'active-chart',
      ...found.defaultChart,
    });
  };

  const handleImportDataset = (
    name: string,
    newColumns: string[],
    newRows: DataRow[]
  ) => {
    const infos = analyzeColumns(newColumns, newRows);
    const firstString = infos.find((c) => c.type === 'string')?.name || newColumns[0] || '';
    const numericCols = infos.filter((c) => c.type === 'number').map((c) => c.name);
    const defaultY = numericCols.length > 0 ? numericCols.slice(0, 2) : newColumns.slice(1, 2);

    setActiveDatasetId('custom');
    setDatasetName(name);
    setDatasetCategory('Yuklangan ma’lumot');
    setColumns(newColumns);
    setRows(newRows);
    setChartConfig({
      id: 'active-chart',
      title: name,
      type: numericCols.length > 0 ? 'bar' : 'pie',
      xColumn: firstString,
      yColumns: defaultY.length > 0 ? defaultY : [newColumns[0]],
      groupColumn: '',
      sizeColumn: '',
      palette: 'ocean',
      showGrid: true,
      showLegend: true,
      showDataLabels: false,
      smoothLine: false,
      barMode: 'group',
      xAxisLabel: firstString,
      yAxisLabel: defaultY[0] || '',
    });
    setActiveTab('studio');
  };

  const handleChangeConfig = (patch: Partial<ChartConfig>) => {
    setChartConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleUpdateCell = (rowIndex: number, column: string, value: DataValue) => {
    setRows((prev) =>
      prev.map((row, idx) => (idx === rowIndex ? { ...row, [column]: value } : row))
    );
  };

  const handleAddRow = () => {
    const emptyRow: DataRow = {};
    columns.forEach((col, idx) => {
      const info = columnInfos[idx];
      emptyRow[col] = info?.type === 'number' ? 0 : `Yangi_${rows.length + 1}`;
    });
    setRows((prev) => [...prev, emptyRow]);
  };

  const handleDeleteRow = (rowIndex: number) => {
    setRows((prev) => prev.filter((_, idx) => idx !== rowIndex));
  };

  const handleAddColumn = (name: string) => {
    const uniqueName = columns.includes(name) ? `${name}_${columns.length + 1}` : name;
    setColumns((prev) => [...prev, uniqueName]);
    setRows((prev) => prev.map((row) => ({ ...row, [uniqueName]: 0 })));
  };

  const handlePinToDashboard = () => {
    const now = new Date();
    const formattedTime = now.toLocaleTimeString('uz-UZ', {
      hour: '2-digit',
      minute: '2-digit',
    });
    const newItem: SavedChartItem = {
      id: `saved-${Date.now()}`,
      datasetName,
      config: { ...chartConfig, id: `cfg-${Date.now()}` },
      columnsSnapshot: [...columns],
      rowsSnapshot: rows.map((r) => ({ ...r })),
      createdAt: formattedTime,
    };
    setSavedCharts((prev) => [newItem, ...prev]);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1800);
  };

  const handleLoadFromDashboard = (item: SavedChartItem) => {
    setActiveDatasetId('custom');
    setDatasetName(item.datasetName);
    setDatasetCategory('Saqlangan nusxa');
    setColumns([...item.columnsSnapshot]);
    setRows(item.rowsSnapshot.map((r) => ({ ...r })));
    setChartConfig({ ...item.config, id: 'active-chart' });
    setActiveTab('studio');
  };

  const handleDeleteSaved = (id: string) => {
    setSavedCharts((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Top Bar: strict 3-zone contract */}
      <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
          {/* Zone 1: Single-element brand wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('studio');
            }}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-slate-100"
          >
            Grafik Studio
          </a>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Asosiy bo‘limlar"
            className="hidden items-center gap-7 text-sm font-medium md:flex"
          >
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'studio'
                  ? 'border-blue-700 text-slate-900 dark:border-blue-500 dark:text-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Grafik tuzish
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('table')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'table'
                  ? 'border-blue-700 text-slate-900 dark:border-blue-500 dark:text-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Ma’lumotlar jadvali
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'dashboard'
                  ? 'border-blue-700 text-slate-900 dark:border-blue-500 dark:text-white'
                  : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Saqlangan dashboard ({savedCharts.length})
            </button>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsImportOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-600 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Ma’lumot yuklash
            </button>
          </div>
        </div>

        {/* Mobile segmented navigation */}
        <div className="border-t border-slate-100 px-4 py-2 md:hidden dark:border-slate-800">
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setActiveTab('studio')}
              className={`min-h-[38px] rounded-md px-2 text-xs font-medium transition-colors whitespace-nowrap truncate ${
                activeTab === 'studio'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Grafik
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('table')}
              className={`min-h-[38px] rounded-md px-2 text-xs font-medium transition-colors whitespace-nowrap truncate ${
                activeTab === 'table'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Jadval
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`min-h-[38px] rounded-md px-2 text-xs font-medium transition-colors whitespace-nowrap truncate ${
                activeTab === 'dashboard'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Dashboard ({savedCharts.length})
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 sm:py-6">
        {/* Workspace Toolbar */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-slate-100">
              {activeTab === 'studio'
                ? 'Interaktiv vizualizatsiya maydoni'
                : activeTab === 'table'
                ? 'Ma’lumotlar jadvali muharriri'
                : 'Saqlangan grafiklar paneli'}
            </h1>
            <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
              {datasetName}
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              {datasetCategory}
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span className="tabular-nums">{rows.length}</span> qator
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span className="tabular-nums">{columns.length}</span> ustun
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'studio' && (
              <>
                <button
                  type="button"
                  onClick={handlePinToDashboard}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  {justSaved ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      Saqlandi
                    </>
                  ) : (
                    <>
                      <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                      Dashboardga qo‘shish
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => chartRef.current?.resetZoom()}
                  title="Masshtabni tiklash"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Tiklash
                </button>
                <button
                  type="button"
                  onClick={() =>
                    chartRef.current?.downloadImage('png', chartConfig.title || datasetName)
                  }
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  PNG yuklash
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'Yorug‘ rejimga o‘tish' : 'Tungi rejimga o‘tish'}
              title={isDark ? 'Yorug‘ rejim' : 'Tungi rejim'}
              className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-50 shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Tab 1: Studio */}
        {activeTab === 'studio' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
            {/* Main Visual Anchor: Chart Canvas + Summary Strip (first in DOM order for mobile-first readability) */}
            <div className="order-1 space-y-5 lg:order-2">
              <section
                aria-label="Asosiy Plotly grafigi"
                className="rounded-xl border border-slate-200 bg-white p-3 sm:p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <PlotlyChart
                  ref={chartRef}
                  config={chartConfig}
                  rows={rows}
                  isDark={isDark}
                  heightClassName="h-[340px] sm:h-[430px] lg:h-[500px]"
                />
              </section>

              {/* Quantitative summary metrics for active numeric series */}
              <section
                aria-label="Statistik ko‘rsatkichlar"
                className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                  <h2 className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Qisqacha statistika: {activeStatColumn || 'Tanlanmagan'}
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      chartRef.current?.downloadImage('svg', chartConfig.title || datasetName)
                    }
                    className="text-xs font-medium text-blue-700 hover:underline dark:text-blue-400"
                  >
                    SVG sifatida yuklash
                  </button>
                </div>

                {primaryStats ? (
                  <div className="grid grid-cols-2 divide-y divide-slate-100 sm:grid-cols-4 sm:divide-x sm:divide-y-0 dark:divide-slate-800">
                    <div className="p-4">
                      <p className="text-xs text-slate-500 dark:text-slate-400">O‘rtacha (Mean)</p>
                      <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatNumber(primaryStats.mean)}
                      </p>
                    </div>
                    <div className="border-l border-slate-100 p-4 sm:border-l-0 dark:border-slate-800">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Mediana</p>
                      <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatNumber(primaryStats.median)}
                      </p>
                    </div>
                    <div className="p-4">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Eng kichik (Min)</p>
                      <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatNumber(primaryStats.min)}
                      </p>
                    </div>
                    <div className="border-l border-slate-100 p-4 sm:border-l-0 dark:border-slate-800">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Eng katta (Max)</p>
                      <p className="mt-1 font-mono text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatNumber(primaryStats.max)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
                    Statistik hisob-kitob uchun Y o‘qiga raqamli ustun tanlang.
                  </div>
                )}
              </section>
            </div>

            {/* Configuration Rail (left on desktop, cleanly below chart on mobile) */}
            <aside
              aria-label="Grafik sozlamalari"
              className="order-2 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 lg:order-1 dark:border-slate-800 dark:bg-slate-900"
            >
              <ChartControls
                activeDatasetId={activeDatasetId}
                datasetName={datasetName}
                columns={columnInfos}
                config={chartConfig}
                onSelectSample={handleSelectSample}
                onOpenImport={() => setIsImportOpen(true)}
                onChangeConfig={handleChangeConfig}
              />
            </aside>
          </div>
        )}

        {/* Tab 2: Data Table Editor */}
        {activeTab === 'table' && (
          <DataTableEditor
            datasetName={datasetName}
            columns={columns}
            columnInfos={columnInfos}
            rows={rows}
            onUpdateCell={handleUpdateCell}
            onAddRow={handleAddRow}
            onDeleteRow={handleDeleteRow}
            onAddColumn={handleAddColumn}
            onOpenImport={() => setIsImportOpen(true)}
          />
        )}

        {/* Tab 3: Saved Multi-Chart Dashboard */}
        {activeTab === 'dashboard' && (
          <SavedDashboardView
            items={savedCharts}
            isDark={isDark}
            onLoadToStudio={handleLoadFromDashboard}
            onDelete={handleDeleteSaved}
            onGoToStudio={() => setActiveTab('studio')}
          />
        )}
      </main>

      {/* Clean quiet footer */}
      <footer className="mt-8 border-t border-slate-200 bg-white py-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 dark:text-slate-400">
          <p>Grafik Studio — Mustaqil ish va taqdimotlar uchun interaktiv tahlil vositasi</p>
          <p>Plotly asosida · Telefon va kompyuter ekranlariga moslashtirilgan</p>
        </div>
      </footer>

      <DataImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        onImport={handleImportDataset}
      />
    </div>
  );
}
