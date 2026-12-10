'use client';

import React, { useEffect, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { EditorView } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Laptop,
  Play,
  RotateCcw,
  Terminal,
  Cpu,
} from 'lucide-react';
import {
  pyodideRunner,
  PyodideRuntimeStatus,
  PythonRunResult,
} from '@/lib/pyodide/runner';
import {
  getPyodideCacheStatus,
  PyodideOfflineCacheStatus,
} from '@/lib/pyodide/runtimeCache';
import { OperationStatusPill } from '@/components/ui/LoadingFeedback';
import { LocalExecutionGuide, RuntimeEnvironment } from '@/types/curriculum';

const themeAwareEditor = EditorView.theme({
  '&.cm-editor': {
    color: 'var(--code-text)',
    backgroundColor: 'var(--bg-code)',
  },
  '&.cm-editor .cm-content': {
    caretColor: 'var(--accent)',
  },
  '&.cm-editor .cm-cursor, &.cm-editor .cm-dropCursor': {
    borderLeftColor: 'var(--accent)',
  },
  '&.cm-editor.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, &.cm-editor .cm-selectionBackground, &.cm-editor .cm-content ::selection':
    {
      backgroundColor: 'var(--code-highlight-bg)',
    },
  '&.cm-editor .cm-activeLine': {
    backgroundColor: 'var(--bg-hover)',
  },
  '&.cm-editor .cm-gutters': {
    color: 'var(--code-muted)',
    backgroundColor: 'var(--bg-code)',
    borderRight: '1px solid var(--border-subtle)',
  },
  '&.cm-editor .cm-activeLineGutter': {
    color: 'var(--code-text)',
    backgroundColor: 'var(--bg-selected)',
  },
  '&.cm-editor .cm-tooltip': {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-surface)',
    border: '1px solid var(--border-strong)',
  },
  '&.cm-editor .cm-tooltip-autocomplete > ul > li[aria-selected]': {
    color: 'var(--text-primary)',
    backgroundColor: 'var(--bg-selected)',
  },
  '&.cm-editor.cm-focused .cm-matchingBracket, &.cm-editor.cm-focused .cm-nonmatchingBracket': {
    backgroundColor: 'var(--accent-muted)',
  },
}, { dark: true });

const themeAwareSyntax = syntaxHighlighting(HighlightStyle.define([
  { tag: tags.keyword, color: 'var(--code-keyword)' },
  { tag: [tags.string, tags.special(tags.string)], color: 'var(--code-string)' },
  { tag: [tags.number, tags.bool, tags.null, tags.atom], color: 'var(--code-number)' },
  {
    tag: [
      tags.function(tags.variableName),
      tags.definition(tags.variableName),
      tags.typeName,
      tags.className,
    ],
    color: 'var(--code-builtin)',
  },
  { tag: tags.comment, color: 'var(--code-comment)' },
]));

interface CodeLabProps {
  title: string;
  instructions?: string;
  starterCode: string;
  runtime?: RuntimeEnvironment;
  pythonTestHarness?: string;
  timeoutMs?: number;
  disabled?: boolean;
  localGuide?: LocalExecutionGuide;
  value?: string;
  onChange?: (code: string) => void;
  onRunStart?: () => void;
  onRunComplete?: (result: PythonRunResult, code: string) => void;
  height?: string;
}

export function CodeLab({
  title,
  instructions,
  starterCode,
  runtime = 'pyodide',
  pythonTestHarness,
  timeoutMs = 10000,
  disabled = false,
  localGuide,
  value,
  onChange,
  onRunStart,
  onRunComplete,
  height = '240px',
}: CodeLabProps) {
  const [internalCode, setInternalCode] = useState(starterCode);
  const code = value !== undefined ? value : internalCode;
  const setCode = (next: string) => {
    if (disabled) return;
    if (onChange) onChange(next);
    else setInternalCode(next);
  };

  const [mode, setMode] = useState<'browser' | 'local'>('browser');
  const [workerStatus, setWorkerStatus] = useState<PyodideRuntimeStatus>(
    pyodideRunner.getStatus()
  );
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<PythonRunResult | null>(null);
  const [copied, setCopied] = useState(false);
  const [offlineCacheStatus, setOfflineCacheStatus] =
    useState<PyodideOfflineCacheStatus>('uncached');

  useEffect(() => {
    let active = true;
    void getPyodideCacheStatus().then((res) => {
      if (active) setOfflineCacheStatus(res.status);
    });
    const unsubscribe = pyodideRunner.subscribeStatus((next) => {
      setWorkerStatus(next);
      if (next === 'ready') {
        void getPyodideCacheStatus().then((res) => {
          if (active) setOfflineCacheStatus(res.status);
        });
      }
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const isSimulation = runtime !== 'pyodide';

  const handleRun = async () => {
    if (disabled || running) return;
    setRunning(true);
    onRunStart?.();
    try {
      const res = await pyodideRunner.run(code, pythonTestHarness, timeoutMs);
      setResult(res);
      onRunComplete?.(res, code);
    } finally {
      setRunning(false);
    }
  };

  const handleReset = () => {
    if (disabled) return;
    setCode(starterCode);
    setResult(null);
  };

  const handleTerminateWorker = () => {
    pyodideRunner.resetWorker();
    setRunning(false);
    setResult({
      stdout: '',
      stderr: 'Execution cancelled and Python sandbox reset cleanly.',
      testsPassed: null,
      testError: 'Cancelled',
      durationMs: 0,
      cancelled: true,
    });
  };

  const handleRetryInit = async () => {
    setRunning(true);
    try {
      await pyodideRunner.warmup();
      setResult(null);
    } catch (err) {
      setResult({
        stdout: '',
        stderr: err instanceof Error ? err.message : String(err),
        testsPassed: null,
        testError: 'Initialization failed',
        durationMs: 0,
        initFailed: true,
      });
    } finally {
      setRunning(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be blocked
    }
  };

  const handleDownload = () => {
    const filename = localGuide?.filename ?? 'lab_exercise.py';
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="overflow-hidden rounded-lg border"
      style={{
        borderColor: 'var(--border-strong)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      {/* Toolbar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-elevated)',
        }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <Terminal
            className="h-4 w-4 shrink-0"
            style={{ color: 'var(--text-primary)' }}
            aria-hidden="true"
          />
          <span className="truncate text-xs font-semibold">{title}</span>
          <span
            className="shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase"
            style={{
              borderColor: 'var(--border-strong)',
              color: 'var(--text-secondary)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            {isSimulation ? 'Simulation' : 'Pyodide Sandbox'}
          </span>
          {!isSimulation && (
            <span
              className="hidden shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] sm:inline-block"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
              title="Local Pyodide v0.27.3 runtime cache status"
            >
              {offlineCacheStatus === 'cached'
                ? 'Offline Ready'
                : offlineCacheStatus === 'partial'
                  ? 'Partial Cache'
                  : 'Local Runtime'}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {localGuide && (
            <div
              className="inline-flex rounded border p-0.5 text-xs"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <button
                type="button"
                onClick={() => setMode('browser')}
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium"
                style={{
                  backgroundColor: mode === 'browser' ? 'var(--bg-elevated)' : 'transparent',
                  color: mode === 'browser' ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                <Cpu className="h-3 w-3" aria-hidden="true" />
                Browser
              </button>
              <button
                type="button"
                onClick={() => setMode('local')}
                className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium"
                style={{
                  backgroundColor: mode === 'local' ? 'var(--bg-elevated)' : 'transparent',
                  color: mode === 'local' ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                <Laptop className="h-3 w-3" aria-hidden="true" />
                Local Mode
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs transition-colors hover:bg-[var(--bg-surface)]"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            {copied ? (
              <Check className="h-3.5 w-3.5" style={{ color: 'var(--status-success)' }} />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs transition-colors hover:bg-[var(--bg-surface)]"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">.py</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            disabled={disabled}
            className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs transition-colors hover:bg-[var(--bg-surface)] disabled:opacity-45"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {instructions && (
        <div
          className="border-b px-4 py-2.5 text-xs"
          style={{
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-secondary)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          {instructions}
        </div>
      )}

      {mode === 'browser' ? (
        <>
          <div
            className="text-sm"
            style={{ backgroundColor: 'var(--bg-code)', forcedColorAdjust: 'none' }}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                void handleRun();
              }
            }}
          >
            <CodeMirror
              value={code}
              height={height}
              editable={!disabled}
              readOnly={disabled}
              extensions={[python(), themeAwareEditor, themeAwareSyntax]}
              onChange={(val) => setCode(val)}
              basicSetup={{
                lineNumbers: true,
                highlightActiveLineGutter: true,
                foldGutter: false,
                autocompletion: true,
                indentOnInput: true,
              }}
            />
          </div>

          {/* Action Bar */}
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t px-4 py-2"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-elevated)',
            }}
          >
            <div className="flex flex-wrap items-center gap-2 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              <OperationStatusPill
                status={
                  workerStatus === 'initializing'
                    ? 'initializing'
                    : workerStatus === 'executing' || running
                      ? 'executing'
                      : workerStatus === 'error'
                        ? 'failed'
                        : result?.cancelled
                          ? 'cancelled'
                          : 'idle'
                }
                label={
                  workerStatus === 'initializing'
                    ? 'Initializing Pyodide WASM…'
                    : workerStatus === 'executing' || running
                      ? pythonTestHarness
                        ? 'Executing & Verifying…'
                        : 'Executing Python…'
                      : workerStatus === 'error'
                        ? 'Runtime Init Failed'
                        : workerStatus === 'ready'
                          ? 'Web Worker Ready'
                          : 'Idle (loads on first Run)'
                }
              />
              {isSimulation && (
                <span>· Simulates logic only; local OS and Git repo untouched</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {workerStatus === 'error' && !running && (
                <button
                  type="button"
                  onClick={() => void handleRetryInit()}
                  className="rounded border px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-surface)]"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  Retry Runtime
                </button>
              )}
              {running && (
                <button
                  type="button"
                  onClick={handleTerminateWorker}
                  className="rounded border px-2.5 py-1 text-xs font-medium"
                  style={{
                    borderColor: 'var(--status-error)',
                    color: 'var(--status-error)',
                  }}
                >
                  {workerStatus === 'initializing' ? 'Cancel Init' : 'Cancel Execution'}
                </button>
              )}
              <button
                type="button"
                onClick={() => void handleRun()}
                disabled={running || disabled}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded px-3.5 py-1.5 text-xs font-semibold transition-opacity disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
                title="Run Python code (Ctrl+Enter / Cmd+Enter)"
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>
                  {running
                    ? workerStatus === 'initializing'
                      ? 'Initializing…'
                      : 'Executing…'
                    : pythonTestHarness
                      ? 'Run & Verify'
                      : 'Run Code'}
                </span>
                {!running && (
                  <span className="hidden font-mono text-[10px] opacity-75 sm:inline">
                    Ctrl+↵
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Output Console */}
          {result && (
            <div
              className="max-h-72 overflow-y-auto border-t p-3.5 font-mono text-xs"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-code)',
                color: 'var(--code-text)',
              }}
              aria-live="polite"
            >
              <div className="mb-2 flex items-center justify-between text-[11px]" style={{ color: 'var(--code-muted)' }}>
                <span className="flex items-center gap-1.5">
                  {result.cancelled ? (
                    <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--text-secondary)' }}>
                      Execution cancelled
                    </span>
                  ) : result.initFailed ? (
                    <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--status-error)' }}>
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Python runtime initialization failed {localGuide ? '— try Retry Runtime or switch to Local Mode' : ''}
                    </span>
                  ) : result.testsPassed === true ? (
                    <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--status-success)' }}>
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      All tests passed
                    </span>
                  ) : result.testsPassed === false ? (
                    <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--status-error)' }}>
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      {result.timedOut ? 'Execution timed out' : 'Verification failed'}
                    </span>
                  ) : (
                    <span>Console Output</span>
                  )}
                </span>
                <span>{result.durationMs} ms</span>
              </div>

              {result.stdout && (
                <pre className="whitespace-pre-wrap break-words" style={{ color: 'var(--code-text)' }}>
                  {result.stdout}
                </pre>
              )}

              {result.stderr && (
                <pre className="mt-2 whitespace-pre-wrap break-words" style={{ color: 'var(--status-error)' }}>
                  {result.stderr}
                </pre>
              )}

              {result.testError && result.testError !== result.stderr && (
                <pre className="mt-2 whitespace-pre-wrap break-words" style={{ color: 'var(--status-error)' }}>
                  {result.testError}
                </pre>
              )}

              {!result.stdout && !result.stderr && !result.testError && (
                <span style={{ color: 'var(--code-muted)' }}>(No stdout produced — exit 0)</span>
              )}
            </div>
          )}
        </>
      ) : (
        /* Local Execution Mode */
        localGuide && (
          <div className="space-y-4 p-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-semibold">{localGuide.environmentLabel}</div>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Download or copy this code into <code className="font-mono">{localGuide.filename}</code>, open in VS Code, and run locally.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-1.5 rounded border px-3 py-1.5 text-xs font-semibold"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-primary)',
                }}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download {localGuide.filename}
              </button>
            </div>

            <div
              className="rounded-md border p-3 font-mono text-xs"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-code)',
                color: 'var(--code-text)',
              }}
            >
              <div className="mb-1.5 text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Terminal Commands
              </div>
              {localGuide.terminalCommands.map((cmd, idx) => (
                <div key={idx} className="py-0.5">
                  <span className="select-none" style={{ color: 'var(--code-muted)' }}>$ </span>
                  {cmd}
                </div>
              ))}
            </div>

            <div
              className="rounded-md border px-3 py-2.5 text-xs"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              <strong style={{ color: 'var(--text-primary)' }}>Local vs Browser Sandbox: </strong>
              {localGuide.comparisonNote}
            </div>
          </div>
        )
      )}
    </div>
  );
}
