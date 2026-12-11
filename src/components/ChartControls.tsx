import {
  BarChart3,
  BoxSelect,
  LineChart,
  PieChart,
  ScatterChart,
  TrendingUp,
  Upload,
  Activity,
} from 'lucide-react';
import { COLOR_PALETTES, SAMPLE_DATASETS } from '../data/sampleDatasets';
import { ChartConfig, ChartType, ColorPaletteId, ColumnInfo } from '../types/dashboard';

interface ChartControlsProps {
  activeDatasetId: string;
  datasetName: string;
  columns: ColumnInfo[];
  config: ChartConfig;
  onSelectSample: (datasetId: string) => void;
  onOpenImport: () => void;
  onChangeConfig: (patch: Partial<ChartConfig>) => void;
}

const CHART_TYPES: { id: ChartType; label: string; icon: typeof BarChart3 }[] = [
  { id: 'bar', label: 'Ustunli', icon: BarChart3 },
  { id: 'line', label: 'Chiziqli', icon: LineChart },
  { id: 'area', label: 'Maydonli', icon: TrendingUp },
  { id: 'scatter', label: 'Nuqtali', icon: ScatterChart },
  { id: 'pie', label: 'Doiraviy', icon: PieChart },
  { id: 'histogram', label: 'Gistogramma', icon: Activity },
  { id: 'box', label: 'Quti (Box)', icon: BoxSelect },
];

export function ChartControls({
  activeDatasetId,
  datasetName,
  columns,
  config,
  onSelectSample,
  onOpenImport,
  onChangeConfig,
}: ChartControlsProps) {
  const numericCols = columns.filter((c) => c.type === 'number');
  const allColNames = columns.map((c) => c.name);

  const toggleYColumn = (colName: string) => {
    const exists = config.yColumns.includes(colName);
    if (config.type === 'pie') {
      onChangeConfig({ yColumns: [colName] });
      return;
    }
    if (exists) {
      if (config.yColumns.length === 1) return; // keep at least one
      onChangeConfig({ yColumns: config.yColumns.filter((c) => c !== colName) });
    } else {
      onChangeConfig({ yColumns: [...config.yColumns, colName] });
    }
  };

  const handleTypeChange = (type: ChartType) => {
    const nextPatch: Partial<ChartConfig> = { type };
    if (type === 'pie' && config.yColumns.length > 1) {
      nextPatch.yColumns = [config.yColumns[0]];
    }
    if (type === 'histogram' && !config.xColumn && numericCols[0]) {
      nextPatch.xColumn = numericCols[0].name;
    }
    onChangeConfig(nextPatch);
  };

  return (
    <div className="space-y-6">
      {/* Dataset selection */}
      <section aria-labelledby="dataset-section-title">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="dataset-section-title"
            className="text-sm font-semibold text-slate-900 dark:text-slate-100"
          >
            Ma’lumot manbai
          </h2>
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Yuklash / CSV
          </button>
        </div>

        <label htmlFor="dataset-select" className="sr-only">
          Tayyor ma’lumotlar to‘plami
        </label>
        <select
          id="dataset-select"
          value={activeDatasetId}
          onChange={(e) => {
            if (e.target.value !== 'custom') {
              onSelectSample(e.target.value);
            }
          }}
          className="mt-2.5 block min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        >
          {SAMPLE_DATASETS.map((ds) => (
            <option key={ds.id} value={ds.id}>
              {ds.name}
            </option>
          ))}
          {activeDatasetId === 'custom' && (
            <option value="custom">Yuklangan: {datasetName}</option>
          )}
        </select>
      </section>

      <hr className="border-slate-200 dark:border-slate-800" />

      {/* Chart type */}
      <section aria-labelledby="chart-type-title">
        <h2
          id="chart-type-title"
          className="text-sm font-semibold text-slate-900 dark:text-slate-100"
        >
          Grafik turi
        </h2>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          {CHART_TYPES.map((item) => {
            const Icon = item.icon;
            const active = config.type === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTypeChange(item.id)}
                aria-pressed={active}
                className={`flex min-h-[44px] items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                  active
                    ? 'border-blue-700 bg-blue-700 text-white dark:border-blue-500 dark:bg-blue-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      <hr className="border-slate-200 dark:border-slate-800" />

      {/* Axis and column mapping */}
      <section aria-labelledby="axes-section-title" className="space-y-4">
        <h2
          id="axes-section-title"
          className="text-sm font-semibold text-slate-900 dark:text-slate-100"
        >
          Ustunlarni biriktirish
        </h2>

        <div>
          <label
            htmlFor="x-axis-select"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            {config.type === 'pie'
              ? 'Kategoriya (Nomi)'
              : config.type === 'histogram'
              ? 'Taqsimot ustuni'
              : 'X o‘qi (Gorizontal)'}
          </label>
          <select
            id="x-axis-select"
            value={config.xColumn}
            onChange={(e) => onChangeConfig({ xColumn: e.target.value })}
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            {allColNames.map((col) => (
              <option key={col} value={col}>
                {col}
              </option>
            ))}
          </select>
        </div>

        {config.type !== 'histogram' && (
          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              {config.type === 'pie'
                ? 'Qiymat ustuni (Ulush)'
                : 'Y o‘qi (Vertikal ko‘rsatkichlar)'}
            </span>
            <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto pr-1 thin-scrollbar">
              {(numericCols.length > 0 ? numericCols : columns).map((col) => {
                const checked = config.yColumns.includes(col.name);
                return (
                  <label
                    key={col.name}
                    className={`flex min-h-[40px] cursor-pointer items-center justify-between rounded-lg border px-3 py-1.5 text-xs transition-colors ${
                      checked
                        ? 'border-blue-600/50 bg-blue-50/70 text-blue-950 dark:border-blue-500/50 dark:bg-blue-950/40 dark:text-blue-100'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <input
                        type={config.type === 'pie' ? 'radio' : 'checkbox'}
                        name="y-columns"
                        checked={checked}
                        onChange={() => toggleYColumn(col.name)}
                        className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                      />
                      <span className="truncate font-medium">{col.name}</span>
                    </span>
                    <span className="ml-2 font-mono text-[11px] text-slate-400 dark:text-slate-500">
                      {col.type === 'number' ? '123' : 'Abc'}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        )}

        {config.type !== 'pie' && (
          <div>
            <label
              htmlFor="group-col-select"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Guruhlash / Rang bo‘yicha ajratish (ixtiyoriy)
            </label>
            <select
              id="group-col-select"
              value={config.groupColumn}
              onChange={(e) => onChangeConfig({ groupColumn: e.target.value })}
              className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="">Ajratilmagan</option>
              {allColNames.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>
        )}

        {config.type === 'scatter' && (
          <div>
            <label
              htmlFor="size-col-select"
              className="block text-xs font-medium text-slate-600 dark:text-slate-400"
            >
              Nuqta o‘lchami ustuni (ixtiyoriy)
            </label>
            <select
              id="size-col-select"
              value={config.sizeColumn}
              onChange={(e) => onChangeConfig({ sizeColumn: e.target.value })}
              className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="">Bir xil o‘lcham</option>
              {numericCols.map((col) => (
                <option key={col.name} value={col.name}>
                  {col.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      <hr className="border-slate-200 dark:border-slate-800" />

      {/* Appearance & Labels */}
      <section aria-labelledby="appearance-section-title" className="space-y-4">
        <h2
          id="appearance-section-title"
          className="text-sm font-semibold text-slate-900 dark:text-slate-100"
        >
          Sarlavha va ko‘rinish
        </h2>

        <div>
          <label
            htmlFor="chart-title-input"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400"
          >
            Grafik sarlavhasi
          </label>
          <input
            id="chart-title-input"
            type="text"
            value={config.title}
            onChange={(e) => onChangeConfig({ title: e.target.value })}
            placeholder="Masalan: Oylik dinamika"
            className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </div>

        {config.type !== 'pie' && (
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="x-label-input"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                X o‘qi nomi
              </label>
              <input
                id="x-label-input"
                type="text"
                value={config.xAxisLabel}
                onChange={(e) => onChangeConfig({ xAxisLabel: e.target.value })}
                className="mt-1 block min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label
                htmlFor="y-label-input"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Y o‘qi nomi
              </label>
              <input
                id="y-label-input"
                type="text"
                value={config.yAxisLabel}
                onChange={(e) => onChangeConfig({ yAxisLabel: e.target.value })}
                className="mt-1 block min-h-[40px] w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>
        )}

        <div>
          <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
            Ranglar palitrasi
          </span>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(Object.keys(COLOR_PALETTES) as ColorPaletteId[]).map((pid) => {
              const p = COLOR_PALETTES[pid];
              const active = config.palette === pid;
              return (
                <button
                  key={pid}
                  type="button"
                  onClick={() => onChangeConfig({ palette: pid })}
                  className={`flex min-h-[40px] flex-col justify-center rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                    active
                      ? 'border-blue-700 bg-blue-50/70 dark:border-blue-500 dark:bg-blue-950/40'
                      : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="truncate text-[11px] font-medium text-slate-800 dark:text-slate-200">
                    {p.label}
                  </span>
                  <span className="mt-1 flex items-center gap-1" aria-hidden="true">
                    {p.colors.slice(0, 4).map((hex) => (
                      <span
                        key={hex}
                        className="h-2 w-4 rounded-sm"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {config.type === 'bar' && (
          <div>
            <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
              Ustun joylashuvi
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => onChangeConfig({ barMode: 'group' })}
                className={`min-h-[36px] rounded-md px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  config.barMode === 'group'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Yonma-yon
              </button>
              <button
                type="button"
                onClick={() => onChangeConfig({ barMode: 'stack' })}
                className={`min-h-[36px] rounded-md px-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  config.barMode === 'stack'
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Ustma-ust
              </button>
            </div>
          </div>
        )}

        <div className="space-y-2 pt-1">
          <label className="flex min-h-[40px] cursor-pointer items-center justify-between rounded-lg px-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>To‘r chiziqlarini ko‘rsatish</span>
            <input
              type="checkbox"
              checked={config.showGrid}
              onChange={(e) => onChangeConfig({ showGrid: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
          </label>
          <label className="flex min-h-[40px] cursor-pointer items-center justify-between rounded-lg px-1 text-xs font-medium text-slate-700 dark:text-slate-300">
            <span>Grafik izohini (Legend) ko‘rsatish</span>
            <input
              type="checkbox"
              checked={config.showLegend}
              onChange={(e) => onChangeConfig({ showLegend: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
            />
          </label>
          {config.type !== 'histogram' && config.type !== 'box' && config.type !== 'pie' && (
            <label className="flex min-h-[40px] cursor-pointer items-center justify-between rounded-lg px-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Qiymat yorliqlarini ko‘rsatish</span>
              <input
                type="checkbox"
                checked={config.showDataLabels}
                onChange={(e) => onChangeConfig({ showDataLabels: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
            </label>
          )}
          {(config.type === 'line' || config.type === 'area') && (
            <label className="flex min-h-[40px] cursor-pointer items-center justify-between rounded-lg px-1 text-xs font-medium text-slate-700 dark:text-slate-300">
              <span>Silliq egri chiziq</span>
              <input
                type="checkbox"
                checked={config.smoothLine}
                onChange={(e) => onChangeConfig({ smoothLine: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
            </label>
          )}
        </div>
      </section>
    </div>
  );
}
