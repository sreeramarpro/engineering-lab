'use client';

import React, { useEffect, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { python } from '@codemirror/lang-python';
import { oneDark } from '@codemirror/theme-one-dark';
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
import { pyodideRunner, PythonRunResult } from '@/lib/pyodide/runner';
import { LocalExecutionGuide, RuntimeEnvironment } from '@/types/curriculum';

interface CodeLabProps {
  title: string;
  instructions?: string;
  starterCode: string;
  runtime?: RuntimeEnvironment;
  pythonTestHarness?: string;
  localGuide?: LocalExecutionGuide;
  value?: string;
  onChange?: (code: string) => void;
  onRunComplete?: (result: PythonRunResult, code: string) => void;
  height?: string;
}

export function CodeLab({
  title,
  instructions,
  starterCode,
  runtime = 'pyodide',
  pythonTestHarness,
  localGuide,
  value,
  onChange,
  onRunComplete,
  height = '240px',
}: CodeLabProps) {
  const [internalCode, setInternalCode] = useState(starterCode);
  const code = value !== undefined ? value : internalCode;
  const setCode = (next: string) => {
    if (onChange) onChange(next);
    else setInternalCode(next);
  };

  const [mode, setMode] = useState<'browser' | 'local'>('browser');
  const [workerStatus, setWorkerStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>(
    pyodideRunner.getStatus()
  );
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<PythonRunResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    return pyodideRunner.subscribeStatus(setWorkerStatus);
  }, []);

  const isSimulation = runtime !== 'pyodide';

  const handleRun = async () => {
    setRunning(true);
    try {
      const res = await pyodideRunner.run(code, pythonTestHarness);
      setResult(res);
      onRunComplete?.(res, code);
    } finally {
      setRunning(false);
    }
  };

  const handleReset = () => {
    setCode(starterCode);
    setResult(null);
  };

  const handleTerminateWorker = () => {
    pyodideRunner.resetWorker();
    setRunning(false);
    setResult({
      stdout: '',
      stderr: 'Worker terminated and sandbox reset.',
      testsPassed: null,
      testError: null,
      durationMs: 0,
    });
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
            className="inline-flex items-center gap-1 rounded border px-2 py-1 text-xs transition-colors hover:bg-[var(--bg-surface)]"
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
          <div className="text-sm" style={{ backgroundColor: '#1e1e1e', forcedColorAdjust: 'none' }}>
            <CodeMirror
              value={code}
              height={height}
              theme={oneDark}
              extensions={[python()]}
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
              <span>
                Runtime:{' '}
                <strong style={{ color: 'var(--text-primary)' }}>
                  {workerStatus === 'loading'
                    ? 'Loading Pyodide WebAssembly…'
                    : workerStatus === 'ready'
                      ? 'Web Worker Ready'
                      : workerStatus === 'error'
                        ? 'Runtime Error'
                        : 'Idle (loads on first Run)'}
                </strong>
              </span>
              {isSimulation && (
                <span>· Simulates logic only; local OS and Git repo untouched</span>
              )}
            </div>

            <div className="flex items-center gap-2">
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
                  Stop Worker
                </button>
              )}
              <button
                type="button"
                onClick={handleRun}
                disabled={running}
                className="inline-flex min-h-[32px] items-center gap-1.5 rounded px-3.5 py-1.5 text-xs font-semibold transition-opacity disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                <span>{running ? 'Running…' : pythonTestHarness ? 'Run & Verify' : 'Run Code'}</span>
              </button>
            </div>
          </div>

          {/* Output Console */}
          {result && (
            <div
              className="border-t p-3.5 font-mono text-xs"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: '#111111',
                color: '#f5f5f5',
              }}
              aria-live="polite"
            >
              <div className="mb-2 flex items-center justify-between text-[11px]" style={{ color: '#a3a3a3' }}>
                <span className="flex items-center gap-1.5">
                  {result.testsPassed === true && (
                    <span className="inline-flex items-center gap-1 font-semibold" style={{ color: '#4ade80' }}>
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      All tests passed
                    </span>
                  )}
                  {result.testsPassed === false && (
                    <span className="inline-flex items-center gap-1 font-semibold" style={{ color: '#f87171' }}>
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      Verification failed
                    </span>
                  )}
                  {result.testsPassed === null && <span>Console Output</span>}
                </span>
                <span>{result.durationMs} ms</span>
              </div>

              {result.stdout && (
                <pre className="whitespace-pre-wrap break-words text-[#f5f5f5]">{result.stdout}</pre>
              )}

              {result.stderr && (
                <pre className="mt-2 whitespace-pre-wrap break-words text-[#f87171]">
                  {result.stderr}
                </pre>
              )}

              {result.testError && result.testError !== result.stderr && (
                <pre className="mt-2 whitespace-pre-wrap break-words text-[#f87171]">
                  {result.testError}
                </pre>
              )}

              {!result.stdout && !result.stderr && !result.testError && (
                <span className="text-[#a3a3a3]">(No stdout produced — exit 0)</span>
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
                backgroundColor: '#111111',
                color: '#f5f5f5',
              }}
            >
              <div className="mb-1.5 text-[11px] uppercase tracking-wider text-[#a3a3a3]">
                Terminal Commands
              </div>
              {localGuide.terminalCommands.map((cmd, idx) => (
                <div key={idx} className="py-0.5">
                  <span className="select-none text-[#737373]">$ </span>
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
