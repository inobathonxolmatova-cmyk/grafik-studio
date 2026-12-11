import { FileSpreadsheet, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DataRow } from '../types/dashboard';
import { parseTextToDataset } from '../utils/dataParser';

interface DataImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (name: string, columns: string[], rows: DataRow[]) => void;
}

const TEMPLATE_CSV = `Fan,Kredit,Oraliq_ball,Yakuniy_ball
Matematika,6,82,88
Fizika,4,76,84
Dasturlash,6,90,95
Ingliz tili,4,85,91
Iqtisodiyot,4,79,83`;

export function DataImportModal({ isOpen, onClose, onImport }: DataImportModalProps) {
  const [name, setName] = useState('Mening ma’lumotlarim');
  const [rawText, setRawText] = useState('');
  const [fileError, setFileError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  const preview = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseTextToDataset(rawText);
  }, [rawText]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setRawText(text);
      const baseName = file.name.replace(/\.[^/.]+$/, '');
      if (baseName) setName(baseName);
    } catch {
      setFileError('Faylni o‘qishda xatolik yuz berdi.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!preview || preview.error || preview.columns.length === 0) return;
    onImport(name.trim() || 'Yuklangan jadval', preview.columns, preview.rows);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl border border-slate-200 bg-white p-5 shadow-xl sm:max-w-xl sm:rounded-2xl sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="import-modal-title"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Ma’lumot yuklash (CSV, Excel, JSON)
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Kompyuter yoki telefondan fayl tanlang yoxud Exceldan nusxalab qo‘ying.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Yopish"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="import-name"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              To‘plam nomi
            </label>
            <input
              id="import-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 block min-h-[44px] w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Fayl tanlash (.csv, .json)
            </button>
            <button
              type="button"
              onClick={() => {
                setRawText(TEMPLATE_CSV);
                setName('Fanlar bo‘yicha natijalar');
              }}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              Namuna shablonni qo‘yish
            </button>
          </div>

          {fileError && (
            <p className="text-xs font-medium text-red-600 dark:text-red-400">{fileError}</p>
          )}

          <div>
            <label
              htmlFor="import-textarea"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              CSV, Excel matni yoki JSON massiv
            </label>
            <textarea
              id="import-textarea"
              rows={7}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={`Oy,Daromad,Xarajat\nYanvar,120,80\nFevral,145,92`}
              className="mt-1.5 block w-full rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          {preview && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/50">
              {preview.error ? (
                <p className="font-medium text-red-600 dark:text-red-400">{preview.error}</p>
              ) : (
                <p className="text-slate-700 dark:text-slate-200">
                  Tayyor: <strong className="tabular-nums">{preview.rows.length}</strong> qator
                  <span aria-hidden="true" className="mx-1.5">
                    ·
                  </span>
                  <strong className="tabular-nums">{preview.columns.length}</strong> ustun ({preview.columns.slice(0, 4).join(', ')}
                  {preview.columns.length > 4 ? '…' : ''})
                </p>
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Bekor qilish
            </button>
            <button
              type="submit"
              disabled={!preview || Boolean(preview.error) || preview.rows.length === 0}
              className="min-h-[44px] rounded-lg bg-blue-700 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Dashboardga yuklash
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
