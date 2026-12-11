import Plotly from 'plotly.js-dist-min';
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { ChartConfig, DataRow } from '../types/dashboard';
import { buildPlotlySpec } from '../utils/plotlyBuilder';

export interface PlotlyChartHandle {
  downloadImage: (format: 'png' | 'svg', filename: string) => Promise<void>;
  resetZoom: () => void;
}

interface PlotlyChartProps {
  config: ChartConfig;
  rows: DataRow[];
  isDark: boolean;
  heightClassName?: string;
  compactModeBar?: boolean;
}

export const PlotlyChart = forwardRef<PlotlyChartHandle, PlotlyChartProps>(
  function PlotlyChart(
    { config, rows, isDark, heightClassName = 'h-[360px] sm:h-[440px] lg:h-[520px]', compactModeBar = false },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [isMobile, setIsMobile] = useState<boolean>(() =>
      typeof window !== 'undefined' ? window.innerWidth < 640 : false
    );

    useEffect(() => {
      const checkWidth = () => {
        if (containerRef.current) {
          setIsMobile(containerRef.current.clientWidth < 520);
        } else {
          setIsMobile(window.innerWidth < 640);
        }
      };
      checkWidth();
      window.addEventListener('resize', checkWidth);
      return () => window.removeEventListener('resize', checkWidth);
    }, []);

    const spec = useMemo(
      () => buildPlotlySpec(config, rows, isDark, isMobile),
      [config, rows, isDark, isMobile]
    );

    useEffect(() => {
      const el = containerRef.current;
      if (!el) return;

      const plotlyConfig: Partial<Plotly.Config> = {
        responsive: true,
        displaylogo: false,
        displayModeBar: compactModeBar ? false : isMobile ? false : 'hover',
        modeBarButtonsToRemove: ['lasso2d', 'select2d', 'sendChartToCloud', 'autoScale2d'],
        scrollZoom: false,
      };

      Plotly.react(el, spec.data, spec.layout, plotlyConfig);

      const observer = new ResizeObserver(() => {
        if (el) {
          setIsMobile(el.clientWidth < 520);
          Plotly.Plots.resize(el);
        }
      });
      observer.observe(el);

      return () => {
        observer.disconnect();
      };
    }, [spec, isMobile, compactModeBar]);

    useEffect(() => {
      const el = containerRef.current;
      return () => {
        if (el) {
          Plotly.purge(el);
        }
      };
    }, []);

    useImperativeHandle(ref, () => ({
      async downloadImage(format: 'png' | 'svg', filename: string) {
        const el = containerRef.current;
        if (!el) return;
        const safeName = (filename || 'grafik').replace(/[^a-zA-Z0-9_\-\u0400-\u04FF]/g, '_');
        await Plotly.downloadImage(el, {
          format,
          width: 1280,
          height: 760,
          filename: safeName,
        });
      },
      resetZoom() {
        const el = containerRef.current;
        if (!el) return;
        Plotly.relayout(el, {
          'xaxis.autorange': true,
          'yaxis.autorange': true,
        });
      },
    }));

    const hasValidData =
      rows.length > 0 &&
      (config.type === 'histogram'
        ? Boolean(config.xColumn || config.yColumns[0])
        : config.type === 'pie'
        ? Boolean(config.xColumn)
        : config.yColumns.length > 0);

    if (!hasValidData) {
      return (
        <div
          className={`flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center dark:border-slate-700 dark:bg-slate-900/40 ${heightClassName}`}
        >
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            Grafik chizish uchun ustunlarni tanlang
          </p>
          <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
            Kamida bitta X va Y o‘qi ustunini belgilang yoki tayyor namunalardan birini yuklang.
          </p>
        </div>
      );
    }

    return (
      <div
        ref={containerRef}
        className={`w-full select-none ${heightClassName}`}
        aria-label={config.title || 'Plotly interaktiv grafigi'}
      />
    );
  }
);
