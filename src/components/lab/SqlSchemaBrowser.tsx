'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Database, Eye, KeyRound, Table2 } from 'lucide-react';
import type { SqlSchemaSnapshot } from '@/lib/sql/sqlRunner';

interface SqlSchemaBrowserProps {
  schema: SqlSchemaSnapshot | null;
  onPreviewTable?: (tableName: string) => void;
  disabled?: boolean;
}

export function SqlSchemaBrowser({
  schema,
  onPreviewTable,
  disabled = false,
}: SqlSchemaBrowserProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  if (!schema || schema.tables.length === 0) {
    return (
      <div
        className="rounded-md border p-3 text-xs"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
          color: 'var(--text-secondary)',
        }}
      >
        <div className="mb-1 flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase">
          <Database className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Schema Browser</span>
        </div>
        No user tables loaded yet.
      </div>
    );
  }

  return (
    <div
      className="rounded-md border"
      style={{
        borderColor: 'var(--border-subtle)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div
        className="flex items-center justify-between border-b px-3 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-elevated)',
          color: 'var(--text-secondary)',
        }}
      >
        <span className="flex items-center gap-1.5">
          <Database className="h-3.5 w-3.5" aria-hidden="true" />
          Schema Explorer ({schema.tables.length})
        </span>
      </div>
      <div className="max-h-72 divide-y overflow-y-auto" style={{ borderColor: 'var(--border-subtle)' }}>
        {schema.tables.map((t) => {
          const fqName = t.table_schema === 'public' ? t.table_name : `${t.table_schema}.${t.table_name}`;
          const isOpen = expanded[fqName] ?? true;
          const cols = schema.columns.filter(
            (c) => c.table_schema === t.table_schema && c.table_name === t.table_name
          );
          const cons = schema.constraints.filter(
            (c) => c.table_schema === t.table_schema && c.table_name === t.table_name
          );
          const idxs = schema.indexes.filter(
            (i) => i.schemaname === t.table_schema && i.tablename === t.table_name
          );

          return (
            <div key={fqName} className="text-xs">
              <div className="flex items-center justify-between gap-2 px-3 py-2">
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => ({ ...prev, [fqName]: !isOpen }))}
                  className="flex min-w-0 items-center gap-1.5 text-left font-mono font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                  aria-expanded={isOpen}
                >
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <Table2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{fqName}</span>
                </button>
                {onPreviewTable && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => onPreviewTable(fqName)}
                    className="inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-50"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                    title={`Preview first 10 rows from ${fqName}`}
                  >
                    <Eye className="h-3 w-3" aria-hidden="true" />
                    Preview
                  </button>
                )}
              </div>

              {isOpen && (
                <div className="space-y-1 px-4 pb-2.5">
                  {cols.map((col) => {
                    const colCons = cons.filter((c) => c.column_name === col.column_name);
                    const isPk = colCons.some((c) => c.constraint_type === 'PRIMARY KEY');
                    const fk = colCons.find((c) => c.constraint_type === 'FOREIGN KEY');
                    return (
                      <div
                        key={col.column_name}
                        className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]"
                      >
                        <span className="flex items-center gap-1" style={{ color: 'var(--text-primary)' }}>
                          {isPk && <KeyRound className="h-3 w-3 shrink-0" aria-hidden="true" />}
                          <span>{col.column_name}</span>
                          {isPk && (
                            <span
                              className="rounded border px-1 text-[9px]"
                              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                            >
                              PK
                            </span>
                          )}
                          {fk && (
                            <span
                              className="rounded border px-1 text-[9px]"
                              style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                              title={`References ${fk.foreign_table_name}(${fk.foreign_column_name})`}
                            >
                              FK→{fk.foreign_table_name}
                            </span>
                          )}
                        </span>
                        <span style={{ color: 'var(--text-secondary)' }}>
                          {col.data_type}
                          {col.is_nullable === 'NO' ? ' NOT NULL' : ''}
                        </span>
                      </div>
                    );
                  })}
                  {idxs.length > 0 && (
                    <div className="pt-1 font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                      Indexes: {idxs.map((i) => i.indexname).join(', ')}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
