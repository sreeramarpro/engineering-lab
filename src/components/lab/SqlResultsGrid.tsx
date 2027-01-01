'use client';

import React from 'react';
import { Clock, Table2 } from 'lucide-react';
import type { SqlQueryResult } from '@/lib/sql/sqlRunner';

interface SqlResultsGridProps {
  result: SqlQueryResult | null;
  caption?: string;
}

function formatCellValue(value: unknown): { isNull: boolean; text: string } {
  if (value === null || value === undefined) {
    return { isNull: true, text: 'NULL' };
  }
  if (value instanceof Date) {
    return { isNull: false, text: value.toISOString() };
  }
  if (typeof value === 'object') {
    return { isNull: false, text: JSON.stringify(value) };
  }
  return { isNull: false, text: String(value) };
}

export function SqlResultsGrid({ result, caption = 'SQL query results' }: SqlResultsGridProps) {
  if (!result) {
    return (
      <div
        className="rounded-md border px-3.5 py-4 text-xs"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--text-secondary)',
        }}
      >
        Run a SQL query to inspect results here.
      </div>
    );
  }

  const columns = result.fields.map((f) => f.name);

  return (
    <div className="space-y-2">
      <div
        className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]"
        style={{ color: 'var(--text-secondary)' }}
      >
        <div className="flex items-center gap-2">
          <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>
            {result.totalRows} row(s)
            {result.truncated ? ` (showing first ${result.rows.length})` : ''}
          </span>
          {typeof result.affectedRows === 'number' && result.fields.length === 0 && (
            <span>· {result.affectedRows} affected</span>
          )}
        </div>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" aria-hidden="true" />
          {result.durationMs}ms
        </span>
      </div>

      {result.truncated && (
        <div
          role="status"
          className="rounded border px-3 py-1.5 font-mono text-[11px]"
          style={{
            borderColor: 'var(--status-warning)',
            backgroundColor: 'var(--status-warning-bg)',
            color: 'var(--status-warning)',
          }}
        >
          Result truncated at {result.rows.length} of {result.totalRows} rows to keep the browser responsive. Add a LIMIT clause to inspect specific slices.
        </div>
      )}

      {columns.length === 0 ? (
        <div
          className="rounded-md border px-3.5 py-3 font-mono text-xs"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-secondary)',
          }}
        >
          Statement completed with no result columns.
        </div>
      ) : result.rows.length === 0 ? (
        <div
          className="rounded-md border px-3.5 py-3 font-mono text-xs"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
            color: 'var(--text-secondary)',
          }}
        >
          0 rows returned ({columns.join(', ')}).
        </div>
      ) : (
        <div
          tabIndex={0}
          role="region"
          aria-label={caption}
          className="max-h-80 max-w-full overflow-auto rounded-md border"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <table className="w-full border-collapse text-left font-mono text-xs">
            <caption className="sr-only">{caption}</caption>
            <thead
              className="sticky top-0 z-10 border-b"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
              }}
            >
              <tr>
                {columns.map((col) => (
                  <th key={col} scope="col" className="whitespace-nowrap px-3 py-2 font-semibold">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {result.rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[var(--bg-hover)]">
                  {columns.map((col) => {
                    const cell = formatCellValue(row[col]);
                    return (
                      <td key={col} className="max-w-[280px] truncate px-3 py-1.5 align-top">
                        {cell.isNull ? (
                          <span
                            className="inline-block rounded border px-1.5 py-0.5 text-[10px] uppercase"
                            style={{
                              borderColor: 'var(--border-subtle)',
                              backgroundColor: 'var(--bg-elevated)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            NULL
                          </span>
                        ) : (
                          <span style={{ color: 'var(--text-primary)' }} title={cell.text}>
                            {cell.text}
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
