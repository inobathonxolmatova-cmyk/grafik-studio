import type { Data, Layout } from 'plotly.js-dist-min';
import { COLOR_PALETTES } from '../data/sampleDatasets';
import { ChartConfig, DataRow, DataValue } from '../types/dashboard';

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function toNumeric(val: DataValue): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const num = Number(val);
    if (!Number.isNaN(num) && Number.isFinite(num)) return num;
  }
  return null;
}

function normalizeBubbleSizes(rows: DataRow[], sizeColumn: string): number[] {
  if (!sizeColumn) return [];
  const raw = rows.map((r) => toNumeric(r[sizeColumn]) ?? 0);
  const valid = raw.filter((v) => v > 0);
  if (valid.length === 0) return raw.map(() => 12);
  const min = Math.min(...valid);
  const max = Math.max(...valid);
  if (max === min) return raw.map(() => 16);
  return raw.map((v) => {
    if (v <= 0) return 8;
    const ratio = (v - min) / (max - min);
    return Math.round(10 + ratio * 24);
  });
}

export function buildPlotlySpec(
  config: ChartConfig,
  rows: DataRow[],
  isDark: boolean,
  isMobile: boolean
): { data: Data[]; layout: Partial<Layout> } {
  const palette = COLOR_PALETTES[config.palette]?.colors || COLOR_PALETTES.ocean.colors;
  const xValues = rows.map((r) => (r[config.xColumn] ?? '') as string | number);
  const yCols = config.yColumns.length > 0 ? config.yColumns : [];
  const primaryY = yCols[0] || '';

  const traces: Data[] = [];

  if (config.type === 'pie') {
    // Aggregate repeated labels for clean Pie charts
    const aggregated = new Map<string, number>();
    rows.forEach((row) => {
      const label = String(row[config.xColumn] ?? 'Noma’lum');
      const val = primaryY ? toNumeric(row[primaryY]) ?? 0 : 1;
      aggregated.set(label, (aggregated.get(label) || 0) + Math.max(0, val));
    });

    traces.push({
      type: 'pie',
      labels: Array.from(aggregated.keys()),
      values: Array.from(aggregated.values()),
      hole: 0.38,
      marker: {
        colors: palette,
        line: {
          color: isDark ? '#0F172A' : '#FFFFFF',
          width: 2,
        },
      },
      textinfo: isMobile ? 'percent' : 'label+percent',
      textposition: 'inside',
      insidetextorientation: 'radial',
      hovertemplate: '<b>%{label}</b><br>Qiymat: %{value}<br>Ulush: %{percent}<extra></extra>',
    });
  } else if (config.type === 'histogram') {
    const targetCol = config.xColumn || primaryY;
    if (config.groupColumn) {
      const groups = Array.from(
        new Set(rows.map((r) => String(r[config.groupColumn] ?? 'Boshqa')))
      );
      groups.forEach((group, idx) => {
        const groupRows = rows.filter(
          (r) => String(r[config.groupColumn] ?? 'Boshqa') === group
        );
        traces.push({
          type: 'histogram',
          name: group,
          x: groupRows.map((r) => r[targetCol] as number | string),
          opacity: 0.75,
          marker: { color: palette[idx % palette.length] },
        });
      });
    } else {
      traces.push({
        type: 'histogram',
        name: targetCol,
        x: rows.map((r) => r[targetCol] as number | string),
        marker: {
          color: palette[0],
          line: {
            color: isDark ? '#0F172A' : '#FFFFFF',
            width: 1,
          },
        },
      });
    }
  } else if (config.type === 'box') {
    if (yCols.length > 1) {
      yCols.forEach((col, idx) => {
        traces.push({
          type: 'box',
          name: col,
          y: rows.map((r) => toNumeric(r[col])),
          boxpoints: 'outliers',
          marker: { color: palette[idx % palette.length] },
        });
      });
    } else if (primaryY) {
      const groupBy = config.groupColumn || config.xColumn;
      if (groupBy && groupBy !== primaryY) {
        const groups = Array.from(
          new Set(rows.map((r) => String(r[groupBy] ?? 'Boshqa')))
        );
        groups.forEach((group, idx) => {
          const groupRows = rows.filter(
            (r) => String(r[groupBy] ?? 'Boshqa') === group
          );
          traces.push({
            type: 'box',
            name: group,
            y: groupRows.map((r) => toNumeric(r[primaryY])),
            boxpoints: 'all',
            jitter: 0.3,
            marker: { color: palette[idx % palette.length], size: 5 },
          });
        });
      } else {
        traces.push({
          type: 'box',
          name: primaryY,
          y: rows.map((r) => toNumeric(r[primaryY])),
          boxpoints: 'all',
          marker: { color: palette[0] },
        });
      }
    }
  } else if (config.type === 'scatter') {
    const bubbleSizes = config.sizeColumn
      ? normalizeBubbleSizes(rows, config.sizeColumn)
      : null;

    if (config.groupColumn) {
      const groups = Array.from(
        new Set(rows.map((r) => String(r[config.groupColumn] ?? 'Boshqa')))
      );
      groups.forEach((group, idx) => {
        const indices: number[] = [];
        rows.forEach((r, i) => {
          if (String(r[config.groupColumn] ?? 'Boshqa') === group) indices.push(i);
        });
        const color = palette[idx % palette.length];
        traces.push({
          type: 'scatter',
          mode: config.showDataLabels ? 'text+markers' : 'markers',
          name: group,
          x: indices.map((i) => rows[i][config.xColumn] as string | number),
          y: indices.map((i) => (primaryY ? toNumeric(rows[i][primaryY]) : null)),
          text: indices.map((i) => String(rows[i][config.xColumn] ?? '')),
          textposition: 'top center',
          marker: {
            color,
            size: bubbleSizes ? indices.map((i) => bubbleSizes[i]) : isMobile ? 9 : 11,
            opacity: 0.85,
            line: {
              color: isDark ? '#0F172A' : '#FFFFFF',
              width: 1.5,
            },
          },
        });
      });
    } else {
      yCols.forEach((yCol, idx) => {
        const color = palette[idx % palette.length];
        traces.push({
          type: 'scatter',
          mode: config.showDataLabels ? 'text+markers' : 'markers',
          name: yCol,
          x: xValues,
          y: rows.map((r) => toNumeric(r[yCol])),
          text: rows.map((r) => String(r[yCol] ?? '')),
          textposition: 'top center',
          marker: {
            color,
            size: bubbleSizes || (isMobile ? 9 : 11),
            opacity: 0.85,
            line: {
              color: isDark ? '#0F172A' : '#FFFFFF',
              width: 1.5,
            },
          },
        });
      });
    }
  } else if (config.type === 'bar') {
    if (config.groupColumn && yCols.length <= 1 && primaryY) {
      const groups = Array.from(
        new Set(rows.map((r) => String(r[config.groupColumn] ?? 'Boshqa')))
      );
      groups.forEach((group, idx) => {
        const groupRows = rows.filter(
          (r) => String(r[config.groupColumn] ?? 'Boshqa') === group
        );
        const yVals = groupRows.map((r) => toNumeric(r[primaryY]));
        traces.push({
          type: 'bar',
          name: group,
          x: groupRows.map((r) => r[config.xColumn] as string | number),
          y: yVals,
          text: config.showDataLabels ? yVals.map((v) => (v !== null ? String(v) : '')) : undefined,
          textposition: config.showDataLabels ? 'auto' : undefined,
          marker: {
            color: palette[idx % palette.length],
            opacity: 0.92,
          },
        });
      });
    } else {
      yCols.forEach((yCol, idx) => {
        const yVals = rows.map((r) => toNumeric(r[yCol]));
        traces.push({
          type: 'bar',
          name: yCol,
          x: xValues,
          y: yVals,
          text: config.showDataLabels ? yVals.map((v) => (v !== null ? String(v) : '')) : undefined,
          textposition: config.showDataLabels ? 'auto' : undefined,
          marker: {
            color: palette[idx % palette.length],
            opacity: 0.92,
          },
        });
      });
    }
  } else {
    // line or area
    const isArea = config.type === 'area';
    if (config.groupColumn && yCols.length <= 1 && primaryY) {
      const groups = Array.from(
        new Set(rows.map((r) => String(r[config.groupColumn] ?? 'Boshqa')))
      );
      groups.forEach((group, idx) => {
        const groupRows = rows.filter(
          (r) => String(r[config.groupColumn] ?? 'Boshqa') === group
        );
        const color = palette[idx % palette.length];
        const yVals = groupRows.map((r) => toNumeric(r[primaryY]));
        traces.push({
          type: 'scatter',
          mode: config.showDataLabels ? 'text+lines+markers' : 'lines+markers',
          name: group,
          x: groupRows.map((r) => r[config.xColumn] as string | number),
          y: yVals,
          text: config.showDataLabels ? yVals.map((v) => (v !== null ? String(v) : '')) : undefined,
          textposition: 'top center',
          fill: isArea ? 'tozeroy' : 'none',
          fillcolor: isArea ? hexToRgba(color, 0.16) : undefined,
          line: {
            color,
            width: isMobile ? 2.2 : 2.6,
            shape: config.smoothLine ? 'spline' : 'linear',
          },
          marker: {
            color,
            size: isMobile ? 5 : 6,
          },
        });
      });
    } else {
      yCols.forEach((yCol, idx) => {
        const color = palette[idx % palette.length];
        const yVals = rows.map((r) => toNumeric(r[yCol]));
        traces.push({
          type: 'scatter',
          mode: config.showDataLabels ? 'text+lines+markers' : 'lines+markers',
          name: yCol,
          x: xValues,
          y: yVals,
          text: config.showDataLabels ? yVals.map((v) => (v !== null ? String(v) : '')) : undefined,
          textposition: 'top center',
          fill: isArea ? 'tozeroy' : 'none',
          fillcolor: isArea ? hexToRgba(color, 0.16) : undefined,
          line: {
            color,
            width: isMobile ? 2.2 : 2.6,
            shape: config.smoothLine ? 'spline' : 'linear',
          },
          marker: {
            color,
            size: isMobile ? 5 : 6,
          },
        });
      });
    }
  }

  const textColor = isDark ? '#E2E8F0' : '#0F172A';
  const mutedColor = isDark ? '#94A3B8' : '#475569';
  const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';
  const zeroLineColor = isDark ? 'rgba(148, 163, 184, 0.3)' : 'rgba(15, 23, 42, 0.18)';

  const layout: Partial<Layout> = {
    title: {
      text: config.title || '',
      font: {
        family: 'Plus Jakarta Sans, sans-serif',
        size: isMobile ? 14 : 17,
        color: textColor,
      },
      x: 0.02,
      xanchor: 'left',
    },
    autosize: true,
    paper_bgcolor: 'rgba(0,0,0,0)',
    plot_bgcolor: 'rgba(0,0,0,0)',
    font: {
      family: 'DM Sans, sans-serif',
      size: isMobile ? 11 : 12,
      color: mutedColor,
    },
    margin: isMobile
      ? { l: 44, r: 14, t: config.title ? 44 : 20, b: config.showLegend ? 72 : 48 }
      : { l: 62, r: 24, t: config.title ? 52 : 24, b: config.showLegend ? 68 : 50 },
    barmode:
      config.type === 'bar'
        ? config.barMode
        : config.type === 'histogram' && config.groupColumn
        ? 'overlay'
        : undefined,
    showlegend: config.showLegend,
    legend: {
      orientation: 'h',
      yanchor: 'top',
      y: isMobile ? -0.22 : -0.16,
      xanchor: 'left',
      x: 0,
      font: {
        size: isMobile ? 11 : 12,
        color: textColor,
      },
    },
    hovermode: config.type === 'scatter' || config.type === 'pie' ? 'closest' : 'x unified',
    hoverlabel: {
      bgcolor: isDark ? '#1E293B' : '#FFFFFF',
      bordercolor: isDark ? '#334155' : '#CBD5E1',
      font: {
        family: 'DM Sans, sans-serif',
        size: 12,
        color: isDark ? '#F8FAFC' : '#0F172A',
      },
    },
    xaxis:
      config.type === 'pie'
        ? undefined
        : {
            title: config.xAxisLabel
              ? {
                  text: config.xAxisLabel,
                  font: { size: isMobile ? 11 : 12, color: mutedColor },
                  standoff: 10,
                }
              : undefined,
            showgrid: config.showGrid && config.type === 'scatter',
            gridcolor: gridColor,
            zeroline: false,
            automargin: true,
            tickangle: isMobile && xValues.length > 6 ? -35 : 0,
            tickfont: { size: isMobile ? 10 : 12, color: mutedColor },
          },
    yaxis:
      config.type === 'pie'
        ? undefined
        : {
            title: config.yAxisLabel
              ? {
                  text: config.yAxisLabel,
                  font: { size: isMobile ? 11 : 12, color: mutedColor },
                  standoff: 8,
                }
              : undefined,
            showgrid: config.showGrid,
            gridcolor: gridColor,
            zerolinecolor: zeroLineColor,
            automargin: true,
            tickfont: { size: isMobile ? 10 : 12, color: mutedColor },
          },
  };

  return { data: traces, layout };
}
