import { ArrowUpRight, Download, LayoutGrid, Trash2 } from 'lucide-react';
import { useRef } from 'react';
import { SavedChartItem } from '../types/dashboard';
import { PlotlyChart, PlotlyChartHandle } from './PlotlyChart';

interface SavedDashboardViewProps {
  items: SavedChartItem[];
  isDark: boolean;
  onLoadToStudio: (item: SavedChartItem) => void;
  onDelete: (id: string) => void;
  onGoToStudio: () => void;
}

function SavedChartCard({
  item,
  isDark,
  onLoadToStudio,
  onDelete,
}: {
  item: SavedChartItem;
  isDark: boolean;
  onLoadToStudio: (item: SavedChartItem) => void;
  onDelete: (id: string) => void;
}) {
  const chartRef = useRef<PlotlyChartHandle | null>(null);

  return (
    <article className="flex flex-col rounded-xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">
            {item.config.title || 'Nomsiz grafik'}
          </h3>
          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
            {item.datasetName}
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            <span className="tabular-nums">{item.rowsSnapshot.length}</span> qator
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            {item.createdAt}
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onLoadToStudio(item)}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            Tahrirlash
          </button>
          <button
            type="button"
            onClick={() => chartRef.current?.downloadImage('png', item.config.title || 'grafik')}
            title="PNG rasm sifatida yuklab olish"
            aria-label="PNG rasm sifatida yuklab olish"
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            PNG
          </button>
          <button
            type="button"
            onClick={() => onDelete(item.id)}
            title="Dashboarddan o‘chirish"
            aria-label="Dashboarddan o‘chirish"
            className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-400"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mt-3">
        <PlotlyChart
          ref={chartRef}
          config={item.config}
          rows={item.rowsSnapshot}
          isDark={isDark}
          heightClassName="h-[310px] sm:h-[340px]"
          compactModeBar
        />
      </div>
    </article>
  );
}

export function SavedDashboardView({
  items,
  isDark,
  onLoadToStudio,
  onDelete,
  onGoToStudio,
}: SavedDashboardViewProps) {
  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-700 dark:bg-slate-900">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          <LayoutGrid className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
          Saqlangan grafiklar hozircha bo‘sh
        </h2>
        <p className="mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
          Mustaqil ish hisobotingiz uchun bir nechta grafiklarni yonma-yon ko‘rish maqsadida grafik tuzuvchidan «Dashboardga qo‘shish» tugmasini bosing.
        </p>
        <button
          type="button"
          onClick={onGoToStudio}
          className="mt-5 min-h-[44px] rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-600 dark:bg-blue-600 dark:hover:bg-blue-500"
        >
          Grafik tuzuvchiga o‘tish
        </button>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {items.map((item) => (
        <SavedChartCard
          key={item.id}
          item={item}
          isDark={isDark}
          onLoadToStudio={onLoadToStudio}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}
