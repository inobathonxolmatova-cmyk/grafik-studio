import { ColumnInfo, ColumnStats, DataRow, DataValue } from '../types/dashboard';

function parseCellValue(raw: string): DataValue {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed.toLowerCase() === 'null' || trimmed.toLowerCase() === 'na') {
    return null;
  }
  // Support comma or space-formatted numbers carefully, only convert pure numeric strings
  const normalized = trimmed.replace(/\s+/g, '');
  if (/^-?\d+(\.\d+)?$/.test(normalized)) {
    const num = Number(normalized);
    if (!Number.isNaN(num) && Number.isFinite(num)) {
      return num;
    }
  }
  return trimmed;
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

export function parseTextToDataset(rawText: string): {
  columns: string[];
  rows: DataRow[];
  error?: string;
} {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { columns: [], rows: [], error: 'Ma’lumot matni bo‘sh.' };
  }

  // Try JSON array first
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (!Array.isArray(parsed) || parsed.length === 0) {
        return { columns: [], rows: [], error: 'JSON bo‘sh massiv bo‘lmasligi kerak.' };
      }
      const firstObj = parsed.find((item) => item && typeof item === 'object' && !Array.isArray(item));
      if (!firstObj) {
        return { columns: [], rows: [], error: 'JSON obyektlar massividan iborat bo‘lishi kerak.' };
      }
      const colSet = new Set<string>();
      parsed.forEach((item) => {
        if (item && typeof item === 'object') {
          Object.keys(item).forEach((k) => colSet.add(k));
        }
      });
      const columns = Array.from(colSet);
      const rows: DataRow[] = parsed.map((item) => {
        const row: DataRow = {};
        columns.forEach((col) => {
          const val = item?.[col];
          if (typeof val === 'number') {
            row[col] = Number.isFinite(val) ? val : null;
          } else if (val === null || val === undefined) {
            row[col] = null;
          } else {
            row[col] = parseCellValue(String(val));
          }
        });
        return row;
      });
      return { columns, rows };
    } catch {
      return { columns: [], rows: [], error: 'JSON formatini o‘qib bo‘lmadi. Sintaksisni tekshiring.' };
    }
  }

  // CSV / TSV / Semicolon parser
  const lines = trimmed
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      columns: [],
      rows: [],
      error: 'Kamida ustun sarlavhalari qatori va 1 ta ma’lumot qatori bo‘lishi kerak.',
    };
  }

  const headerLine = lines[0];
  const tabCount = (headerLine.match(/\t/g) || []).length;
  const semiCount = (headerLine.match(/;/g) || []).length;
  const commaCount = (headerLine.match(/,/g) || []).length;

  let delimiter = ',';
  if (tabCount >= commaCount && tabCount >= semiCount && tabCount > 0) {
    delimiter = '\t';
  } else if (semiCount > commaCount) {
    delimiter = ';';
  }

  const rawHeaders = splitDelimitedLine(headerLine, delimiter).map((h, idx) => {
    const clean = h.trim();
    return clean.length > 0 ? clean : `Ustun_${idx + 1}`;
  });

  // Deduplicate headers
  const seen = new Map<string, number>();
  const columns = rawHeaders.map((h) => {
    const count = seen.get(h) || 0;
    seen.set(h, count + 1);
    return count === 0 ? h : `${h}_${count + 1}`;
  });

  const rows: DataRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = splitDelimitedLine(lines[i], delimiter);
    const row: DataRow = {};
    columns.forEach((col, idx) => {
      row[col] = idx < cells.length ? parseCellValue(cells[idx]) : null;
    });
    rows.push(row);
  }

  return { columns, rows };
}

export function analyzeColumns(columns: string[], rows: DataRow[]): ColumnInfo[] {
  return columns.map((name) => {
    let numericCount = 0;
    let nonEmptyCount = 0;
    const unique = new Set<string>();

    for (const row of rows) {
      const val = row[name];
      if (val !== null && val !== undefined && val !== '') {
        nonEmptyCount++;
        unique.add(String(val));
        if (typeof val === 'number' && Number.isFinite(val)) {
          numericCount++;
        }
      }
    }

    const isNumeric = nonEmptyCount > 0 && numericCount / nonEmptyCount >= 0.7;
    return {
      name,
      type: isNumeric ? 'number' : 'string',
      uniqueCount: unique.size,
    };
  });
}

export function computeColumnStats(rows: DataRow[], column: string): ColumnStats | null {
  if (!column) return null;
  const nums: number[] = [];
  for (const row of rows) {
    const val = row[column];
    if (typeof val === 'number' && Number.isFinite(val)) {
      nums.push(val);
    } else if (typeof val === 'string' && val.trim() !== '') {
      const parsed = Number(val);
      if (!Number.isNaN(parsed) && Number.isFinite(parsed)) {
        nums.push(parsed);
      }
    }
  }
  if (nums.length === 0) return null;

  const sorted = [...nums].sort((a, b) => a - b);
  const sum = nums.reduce((acc, v) => acc + v, 0);
  const mean = sum / nums.length;
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

  return {
    count: nums.length,
    sum,
    mean,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    median,
  };
}

export function datasetToCsv(columns: string[], rows: DataRow[]): string {
  const escapeCell = (val: DataValue): string => {
    if (val === null || val === undefined) return '';
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const header = columns.map(escapeCell).join(',');
  const body = rows.map((row) => columns.map((col) => escapeCell(row[col])).join(',')).join('\n');
  return `${header}\n${body}`;
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) >= 1000) {
    return value.toLocaleString('uz-UZ', { maximumFractionDigits: 1 });
  }
  return Number.isInteger(value)
    ? value.toString()
    : value.toLocaleString('uz-UZ', { maximumFractionDigits: 2 });
}
