import { Download, Plus, Search, Trash2, Upload } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ColumnInfo, DataRow, DataValue } from '../types/dashboard';
import { datasetToCsv } from '../utils/dataParser';

interface DataTableEditorProps {
  datasetName: string;
  columns: string[];
  columnInfos: ColumnInfo[];
  rows: DataRow[];
  onUpdateCell: (rowIndex: number, column: string, value: DataValue) => void;
  onAddRow: () => void;
  onDeleteRow: (rowIndex: number) => void;
  onAddColumn: (name: string) => void;
  onOpenImport: () => void;
}

export function DataTableEditor({
  datasetName,
  columns,
  columnInfos,
  rows,
  onUpdateCell,
  onAddRow,
  onDeleteRow,
  onAddColumn,
  onOpenImport,
}: DataTableEditorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [newColName, setNewColName] = useState('');
  const [showAddCol, setShowAddCol] = useState(false);

  const typeMap = useMemo(() => {
    const map = new Map<string, 'number' | 'string'>();
    columnInfos.forEach((c) => map.set(c.name, c.type));
    return map;
  }, [columnInfos]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows
      .map((row, idx) => ({ row, idx }))
      .filter(({ row }) => {
        if (!q) return true;
        return columns.some((col) =>
          String(row[col] ?? '')
            .toLowerCase()
            .includes(q)
        );
      });
  }, [rows, columns, searchQuery]);

  const handleCellInput = (rowIndex: number, col: string, raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === '') {
      onUpdateCell(rowIndex, col, null);
      return;
    }
    if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
      const parsed = Number(trimmed);
      if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
        onUpdateCell(rowIndex, col, parsed);
        return;
      }
    }
    onUpdateCell(rowIndex, col, raw);
  };

  const handleDownloadCsv = () => {
    const csv = datasetToCsv(columns, rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${datasetName.replace(/\s+/g, '_').toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const submitNewColumn = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newColName.trim();
    if (!clean) return;
    onAddColumn(clean);
    setNewColName('');
    setShowAddCol(false);
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {datasetName}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-nums">{rows.length}</span> qator
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            <span className="tabular-nums">{columns.length}</span> ustun
            <span aria-hidden="true" className="mx-1.5">
              ·
            </span>
            Katakchalarni bosib tahrirlash mumkin
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[180px] flex-1 sm:flex-none">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Jadvaldan qidirish..."
              aria-label="Jadvaldan qidirish"
              className="min-h-[40px] w-full rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>

          <button
            type="button"
            onClick={onAddRow}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Qator
          </button>

          <button
            type="button"
            onClick={() => setShowAddCol((prev) => !prev)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Ustun
          </button>

          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            CSV / JSON
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            CSV saqlash
          </button>
        </div>
      </div>

      {showAddCol && (
        <form
          onSubmit={submitNewColumn}
          className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/50"
        >
          <input
            type="text"
            value={newColName}
            onChange={(e) => setNewColName(e.target.value)}
            placeholder="Yangi ustun nomi (masalan: Reja_2026)"
            className="min-h-[40px] flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <button
            type="submit"
            className="min-h-[40px] rounded-lg bg-blue-700 px-4 text-xs font-medium text-white hover:bg-blue-600 whitespace-nowrap"
          >
            Qo‘shish
          </button>
          <button
            type="button"
            onClick={() => setShowAddCol(false)}
            className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            Bekor qilish
          </button>
        </form>
      )}

      {/* Table */}
      <div className="overflow-x-auto thin-scrollbar">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/60">
              <th className="w-12 px-3 py-3 text-center font-mono text-[11px] font-medium text-slate-400">
                #
              </th>
              {columns.map((col) => {
                const isNum = typeMap.get(col) === 'number';
                return (
                  <th
                    key={col}
                    className={`min-w-[120px] px-3 py-3 font-semibold text-slate-700 dark:text-slate-200 ${
                      isNum ? 'text-right' : 'text-left'
                    }`}
                  >
                    <span className="truncate">{col}</span>
                  </th>
                );
              })}
              <th className="w-12 px-3 py-3 text-center font-medium text-slate-400">
                <span className="sr-only">Amallar</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {filteredEntries.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + 2}
                  className="px-4 py-10 text-center text-sm text-slate-500 dark:text-slate-400"
                >
                  Mos ma’lumot topilmadi. Qidiruv so‘zini o‘zgartiring yoki yangi qator qo‘shing.
                </td>
              </tr>
            ) : (
              filteredEntries.map(({ row, idx }) => (
                <tr
                  key={idx}
                  className="transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/40"
                >
                  <td className="px-3 py-1.5 text-center font-mono text-[11px] tabular-nums text-slate-400">
                    {idx + 1}
                  </td>
                  {columns.map((col) => {
                    const isNum = typeMap.get(col) === 'number';
                    const cellVal = row[col] ?? '';
                    return (
                      <td key={col} className="px-1.5 py-1">
                        <input
                          type="text"
                          value={String(cellVal)}
                          onChange={(e) => handleCellInput(idx, col, e.target.value)}
                          aria-label={`${idx + 1}-qator, ${col}`}
                          className={`min-h-[36px] w-full rounded-md border border-transparent bg-transparent px-2 py-1 text-xs text-slate-800 transition-colors hover:border-slate-200 focus:border-blue-600 focus:bg-white focus:outline-none dark:text-slate-200 dark:hover:border-slate-700 dark:focus:bg-slate-950 ${
                            isNum ? 'text-right font-mono tabular-nums' : 'text-left'
                          }`}
                        />
                      </td>
                    );
                  })}
                  <td className="px-2 py-1 text-center">
                    <button
                      type="button"
                      onClick={() => onDeleteRow(idx)}
                      title="Qatorni o‘chirish"
                      aria-label={`${idx + 1}-qatorni o‘chirish`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
