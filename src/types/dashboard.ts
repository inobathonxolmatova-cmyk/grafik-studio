export type DataValue = string | number | null;
export type DataRow = Record<string, DataValue>;

export interface ColumnInfo {
  name: string;
  type: 'number' | 'string';
  uniqueCount: number;
}

export type ChartType = 'bar' | 'line' | 'area' | 'scatter' | 'pie' | 'histogram' | 'box';

export type ColorPaletteId = 'ocean' | 'emerald' | 'classic' | 'warm';

export interface ChartConfig {
  id: string;
  title: string;
  type: ChartType;
  xColumn: string;
  yColumns: string[];
  groupColumn: string;
  sizeColumn: string;
  palette: ColorPaletteId;
  showGrid: boolean;
  showLegend: boolean;
  showDataLabels: boolean;
  smoothLine: boolean;
  barMode: 'group' | 'stack';
  xAxisLabel: string;
  yAxisLabel: string;
}

export interface Dataset {
  id: string;
  name: string;
  category: string;
  description: string;
  columns: string[];
  rows: DataRow[];
  defaultChart: Omit<ChartConfig, 'id'>;
}

export interface SavedChartItem {
  id: string;
  datasetName: string;
  config: ChartConfig;
  columnsSnapshot: string[];
  rowsSnapshot: DataRow[];
  createdAt: string;
}

export interface ColumnStats {
  count: number;
  sum: number;
  mean: number;
  min: number;
  max: number;
  median: number;
}
