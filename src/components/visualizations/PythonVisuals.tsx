'use client';

import React, { useState } from 'react';
import { VisualizationId } from '@/types/curriculum';

interface Props {
  id: VisualizationId;
  onInteract: () => void;
}

export function PythonVisual({ id, onInteract }: Props) {
  switch (id) {
    case 'python-variables':
      return <VariablesVisual onInteract={onInteract} />;
    case 'python-control-flow':
      return <ControlFlowVisual onInteract={onInteract} />;
    case 'python-collections':
      return <CollectionsVisual onInteract={onInteract} />;
    case 'python-strings-slicing':
      return <SlicingVisual onInteract={onInteract} />;
    case 'python-modules':
      return <ModulesVisual onInteract={onInteract} />;
    case 'python-oop':
      return <OOPVisual onInteract={onInteract} />;
    case 'python-files':
      return <FilesVisual onInteract={onInteract} />;
    case 'python-http-api':
      return <HttpClientVisual onInteract={onInteract} />;
    case 'python-exceptions':
      return <ExceptionsVisual onInteract={onInteract} />;
    case 'python-logging-debug':
      return <LoggingVisual onInteract={onInteract} />;
    case 'python-venv':
      return <VenvVisual onInteract={onInteract} />;
    case 'python-typing-pytest':
      return <TypingPytestVisual onInteract={onInteract} />;
    default:
      return null;
  }
}

function VariablesVisual({ onInteract }: { onInteract: () => void }) {
  const [step, setStep] = useState(0);
  const steps = [
    {
      code: 'a = 500',
      names: [{ name: 'a', target: 'obj1' }],
      objects: [{ id: 'obj1', addr: '0x7f10', type: 'int', val: '500', refcnt: 1 }],
      note: 'Creates int(500) on the heap and binds name `a` to address 0x7f10.',
    },
    {
      code: 'b = a',
      names: [
        { name: 'a', target: 'obj1' },
        { name: 'b', target: 'obj1' },
      ],
      objects: [{ id: 'obj1', addr: '0x7f10', type: 'int', val: '500', refcnt: 2 }],
      note: 'Assignment copies the pointer, NOT the object. `a is b` is True, refcnt becomes 2.',
    },
    {
      code: 'a = a + 1',
      names: [
        { name: 'a', target: 'obj2' },
        { name: 'b', target: 'obj1' },
      ],
      objects: [
        { id: 'obj1', addr: '0x7f10', type: 'int', val: '500', refcnt: 1 },
        { id: 'obj2', addr: '0x7f48', type: 'int', val: '501', refcnt: 1 },
      ],
      note: 'Integers are immutable: `a + 1` allocates a NEW int(501) and rebinds `a`, leaving `b` at 500.',
    },
    {
      code: 'xs = [1, 2]; ys = xs; xs.append(3)',
      names: [
        { name: 'xs', target: 'list1' },
        { name: 'ys', target: 'list1' },
      ],
      objects: [{ id: 'list1', addr: '0x8a20', type: 'list', val: '[1, 2, 3]', refcnt: 2 }],
      note: 'Mutating `.append(3)` modifies the single shared list object at 0x8a20—so BOTH `xs` and `ys` see `[1, 2, 3]`.',
    },
  ];
  const cur = steps[step];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {steps.map((s, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => {
              setStep(idx);
              onInteract();
            }}
            className="rounded border px-2.5 py-1 font-mono text-xs"
            style={{
              borderColor: step === idx ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: step === idx ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: step === idx ? 'var(--btn-primary-fg)' : 'var(--text-secondary)',
            }}
          >
            {idx + 1}. {s.code}
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div
          className="rounded-md border p-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <div className="mb-2 font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
            Namespace (Names)
          </div>
          <div className="space-y-2">
            {cur.names.map((n) => {
              const obj = cur.objects.find((o) => o.id === n.target);
              return (
                <div
                  key={n.name}
                  className="flex items-center justify-between rounded border px-3 py-2 font-mono text-xs"
                  style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
                >
                  <span className="font-semibold">{n.name}</span>
                  <span style={{ color: 'var(--text-secondary)' }}>──▶ {obj?.addr}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div
          className="rounded-md border p-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <div className="mb-2 font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
            Heap Objects (PyObject)
          </div>
          <div className="space-y-2">
            {cur.objects.map((o) => (
              <div
                key={o.id}
                className="rounded border p-2.5 font-mono text-xs"
                style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
              >
                <div className="flex justify-between text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  <span>{o.addr}</span>
                  <span>type={o.type} · refcnt={o.refcnt}</span>
                </div>
                <div className="mt-1 text-sm font-semibold">{o.val}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
        <strong style={{ color: 'var(--text-primary)' }}>Observed: </strong>
        {cur.note}
      </p>
    </div>
  );
}

function ControlFlowVisual({ onInteract }: { onInteract: () => void }) {
  const items = ['OK', 'WARN', 'ERROR', 'INFO'];
  const [step, setStep] = useState(0);
  const idx = Math.min(step, 2);
  const done = step >= 3;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setStep((s) => (s + 1) % 4);
            onInteract();
          }}
          className="rounded px-3 py-1.5 text-xs font-semibold"
          style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-fg)' }}
        >
          Step Iteration ({step + 1}/4)
        </button>
        <button
          type="button"
          onClick={() => {
            setStep(0);
            onInteract();
          }}
          className="rounded border px-3 py-1.5 text-xs"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
        >
          Reset
        </button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <pre
          className="rounded-md border p-3 font-mono text-xs"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-code)', color: 'var(--code-text)' }}
        >
{`def find_err(logs):
  for i, val in enumerate(logs):  # i=${idx}, val="${items[idx]}"
    if val == "ERROR":            # ${done ? 'True -> return!' : 'False -> next'}
      return i
  return -1`}
        </pre>

        <div
          className="rounded-md border p-3 font-mono text-xs"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <div className="mb-2 text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
            Call Frame: find_err
          </div>
          <div>i = {idx}</div>
          <div>val = &quot;{items[idx]}&quot;</div>
          <div
            className="mt-2 font-semibold"
            style={{ color: done ? 'var(--status-success)' : 'var(--text-primary)' }}
          >
            {done ? 'Returned: 2 (loop exited early, "INFO" never checked)' : 'Continuing loop…'}
          </div>
        </div>
      </div>
    </div>
  );
}

function CollectionsVisual({ onInteract }: { onInteract: () => void }) {
  const [entries, setEntries] = useState<string[]>(['host', 'port', 'tls']);
  const [inputKey, setInputKey] = useState('timeout');

  const bucketCount = 8;
  const miniHash = (k: string) =>
    k.split('').reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 1), 0) % bucketCount;

  const addKey = () => {
    const clean = inputKey.trim();
    if (!clean || entries.includes(clean)) return;
    setEntries((prev) => [...prev, clean]);
    setInputKey('');
    onInteract();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={inputKey}
          onChange={(e) => setInputKey(e.target.value)}
          placeholder="Key name…"
          aria-label="Dictionary key to insert"
          className="rounded border px-2.5 py-1 font-mono text-xs"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
          }}
        />
        <button
          type="button"
          onClick={addKey}
          className="rounded px-3 py-1 text-xs font-semibold"
          style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-fg)' }}
        >
          Insert Key
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Array.from({ length: bucketCount }).map((_, bIdx) => {
          const hits = entries.filter((k) => miniHash(k) === bIdx);
          return (
            <div
              key={bIdx}
              className="rounded border p-2 font-mono text-xs"
              style={{
                borderColor: hits.length > 1 ? 'var(--text-primary)' : 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
              }}
            >
              <div className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                Slot {bIdx} {hits.length > 1 ? '(collision)' : ''}
              </div>
              <div className="mt-1 space-y-0.5">
                {hits.length === 0 ? (
                  <span style={{ color: 'var(--text-secondary)' }}>empty</span>
                ) : (
                  hits.map((k) => (
                    <div key={k} className="font-semibold">
                      {k}
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
        Insertion order preserved in entries array: [{entries.map((e) => `"${e}"`).join(', ')}]
      </div>
    </div>
  );
}

function SlicingVisual({ onInteract }: { onInteract: () => void }) {
  const text = 'PYTHON-3.14';
  const [start, setStart] = useState(0);
  const [stop, setStop] = useState(6);
  const [step, setStep] = useState(1);

  const selectedIndices = new Set<number>();
  if (step > 0) {
    for (let i = start; i < stop && i < text.length; i += step) {
      if (i >= 0) selectedIndices.add(i);
    }
  } else if (step < 0) {
    for (let i = Math.min(start, text.length - 1); i > stop && i >= 0; i += step) {
      selectedIndices.add(i);
    }
  }
  const sliced = Array.from(selectedIndices)
    .map((i) => text[i])
    .join('');

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-xs">
          <span className="font-mono">start = {start}</span>
          <input
            type="range"
            min={0}
            max={text.length}
            value={start}
            onChange={(e) => {
              setStart(Number(e.target.value));
              onInteract();
            }}
            className="mt-1 w-full"
          />
        </label>
        <label className="block text-xs">
          <span className="font-mono">stop = {stop} (exclusive)</span>
          <input
            type="range"
            min={-1}
            max={text.length}
            value={stop}
            onChange={(e) => {
              setStop(Number(e.target.value));
              onInteract();
            }}
            className="mt-1 w-full"
          />
        </label>
        <label className="block text-xs">
          <span className="font-mono">step = {step}</span>
          <input
            type="range"
            min={-2}
            max={3}
            value={step}
            onChange={(e) => {
              const v = Number(e.target.value);
              setStep(v === 0 ? 1 : v);
              onInteract();
            }}
            className="mt-1 w-full"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {text.split('').map((ch, i) => {
          const hit = selectedIndices.has(i);
          return (
            <div
              key={i}
              className="flex w-10 flex-col items-center rounded border py-1.5 font-mono text-xs"
              style={{
                borderColor: hit ? 'var(--text-primary)' : 'var(--border-subtle)',
                backgroundColor: hit ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
                color: hit ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
              }}
            >
              <span className="text-[10px] opacity-70">{i}</span>
              <span className="text-sm font-bold">{ch}</span>
              <span className="text-[10px] opacity-70">{i - text.length}</span>
            </div>
          );
        })}
      </div>

      <div className="font-mono text-xs">
        <code>
          text[{start}:{stop}:{step}] == &quot;<strong>{sliced}</strong>&quot;
        </code>
      </div>
    </div>
  );
}

function ModulesVisual({ onInteract }: { onInteract: () => void }) {
  const [cached, setCached] = useState<string[]>(['sys', 'builtins']);
  const [lastLog, setLastLog] = useState('Click an import button to trace sys.modules lookup.');

  const doImport = (mod: string) => {
    onInteract();
    if (cached.includes(mod)) {
      setLastLog(`import ${mod} -> CACHE HIT in sys.modules! Reused existing module object (0 disk reads).`);
    } else {
      setCached((c) => [...c, mod]);
      setLastLog(`import ${mod} -> CACHE MISS -> searched sys.path -> executed ${mod}.py once -> cached in sys.modules.`);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {['json', 'csv', 'collector.parser'].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => doImport(m)}
            className="rounded border px-3 py-1 font-mono text-xs hover:border-[var(--border-strong)]"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          >
            import {m}
          </button>
        ))}
      </div>
      <div
        className="rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
      >
        <div style={{ color: 'var(--text-secondary)' }}>sys.modules keys:</div>
        <div className="mt-1 flex flex-wrap gap-1.5">
          {cached.map((c) => (
            <span
              key={c}
              className="rounded border px-2 py-0.5"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
            >
              {c}
            </span>
          ))}
        </div>
      </div>
      <p className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>{lastLog}</p>
    </div>
  );
}

function OOPVisual({ onInteract }: { onInteract: () => void }) {
  const [countA, setCountA] = useState(1);
  const [countB, setCountB] = useState(4);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setCountA((c) => c + 1);
            onInteract();
          }}
          className="rounded px-3 py-1 font-mono text-xs font-semibold"
          style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-fg)' }}
        >
          tracker_a.record()
        </button>
        <button
          type="button"
          onClick={() => {
            setCountB((c) => c + 1);
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
        >
          tracker_b.record()
        </button>
      </div>
      <div className="grid gap-3 md:grid-cols-2 font-mono text-xs">
        <div
          className="rounded border p-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <div className="font-semibold">tracker_a.__dict__</div>
          <div className="mt-1" style={{ color: 'var(--text-secondary)' }}>{`{"name": "api", "count": ${countA}}`}</div>
        </div>
        <div
          className="rounded border p-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <div className="font-semibold">tracker_b.__dict__</div>
          <div className="mt-1" style={{ color: 'var(--text-secondary)' }}>{`{"name": "db", "count": ${countB}}`}</div>
        </div>
      </div>
      <div className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
        Shared class method: <code>MetricTracker.record(self)</code> — `self` binds to whichever instance invoked it.
      </div>
    </div>
  );
}

function FilesVisual({ onInteract }: { onInteract: () => void }) {
  const [winNewlineBug, setWinNewlineBug] = useState(false);
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setWinNewlineBug(false);
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{
            borderColor: !winNewlineBug ? 'var(--text-primary)' : 'var(--border-subtle)',
            backgroundColor: !winNewlineBug ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
            color: !winNewlineBug ? 'var(--btn-primary-fg)' : 'var(--text-secondary)',
          }}
        >
          newline=&quot;&quot; (Correct)
        </button>
        <button
          type="button"
          onClick={() => {
            setWinNewlineBug(true);
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{
            borderColor: winNewlineBug ? 'var(--status-error)' : 'var(--border-subtle)',
            color: winNewlineBug ? 'var(--status-error)' : 'var(--text-secondary)',
          }}
        >
          Omit newline=&quot;&quot; on Windows (Bug)
        </button>
      </div>
      <pre
        className="rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-code)', color: 'var(--code-text)' }}
      >
        {winNewlineBug
          ? 'city,temp_c\\r\\r\\n\n\nTokyo,21.5\\r\\r\\n   <-- Blank rows inserted in Excel!'
          : 'city,temp_c\\r\\n\nTokyo,21.5\\r\\n   <-- Clean single line ending'}
      </pre>
    </div>
  );
}

function HttpClientVisual({ onInteract }: { onInteract: () => void }) {
  const [status, setStatus] = useState<200 | 404 | 429 | 503>(200);
  const actions: Record<number, string> = {
    200: 'Parse JSON body -> validate schema -> save clean records.',
    404: 'Client/URL error (permanent) -> fail fast, log ERROR, do NOT retry.',
    429: 'Rate limited -> read Retry-After header -> sleep -> bounded retry.',
    503: 'Transient server outage -> exponential backoff -> retry up to max_attempts.',
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {([200, 404, 429, 503] as const).map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => {
              setStatus(code);
              onInteract();
            }}
            className="rounded border px-3 py-1 font-mono text-xs"
            style={{
              borderColor: status === code ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: status === code ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: status === code ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            HTTP {code}
          </button>
        ))}
      </div>
      <div
        className="rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
      >
        <div
          className="font-semibold"
          style={{ color: status === 200 ? 'var(--status-success)' : 'var(--text-primary)' }}
        >
          Client Strategy for {status}:
        </div>
        <div className="mt-1" style={{ color: 'var(--text-secondary)' }}>{actions[status]}</div>
      </div>
    </div>
  );
}

function ExceptionsVisual({ onInteract }: { onInteract: () => void }) {
  const [scenario, setScenario] = useState<'valid' | 'value_error' | 'unexpected'>('valid');
  const flow =
    scenario === 'valid'
      ? ['try (succeeds)', 'else (runs!)', 'finally (always runs)']
      : scenario === 'value_error'
        ? ['try (raises ValueError)', 'except ValueError (catches!)', 'finally (always runs)']
        : ['try (raises KeyError)', 'except ValueError (skipped)', 'finally (runs)', 'propagates KeyError upward!'];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {(['valid', 'value_error', 'unexpected'] as const).map((sc) => (
          <button
            key={sc}
            type="button"
            onClick={() => {
              setScenario(sc);
              onInteract();
            }}
            className="rounded border px-3 py-1 font-mono text-xs"
            style={{
              borderColor: scenario === sc ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: scenario === sc ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: scenario === sc ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {sc}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
        {flow.map((step, i) => (
          <span
            key={i}
            className="rounded border px-2.5 py-1"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
          >
            {step}
          </span>
        ))}
      </div>
    </div>
  );
}

function LoggingVisual({ onInteract }: { onInteract: () => void }) {
  const levels = ['DEBUG', 'INFO', 'WARNING', 'ERROR'] as const;
  const [minLevel, setMinLevel] = useState<number>(1);
  const events = [
    { lvl: 0, tag: 'DEBUG', msg: 'Cache hit ratio: 0.92' },
    { lvl: 1, tag: 'INFO', msg: 'Fetched 40 rows from API' },
    { lvl: 2, tag: 'WARNING', msg: 'Skipped row #12: missing city' },
    { lvl: 3, tag: 'ERROR', msg: 'Upstream timeout after 10s' },
  ];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span>Logger threshold:</span>
        {levels.map((name, i) => (
          <button
            key={name}
            type="button"
            onClick={() => {
              setMinLevel(i);
              onInteract();
            }}
            className="rounded border px-2.5 py-1 font-mono text-xs"
            style={{
              borderColor: minLevel === i ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: minLevel === i ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: minLevel === i ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="space-y-1 font-mono text-xs">
        {events.map((ev) => {
          const emitted = ev.lvl >= minLevel;
          return (
            <div
              key={ev.tag}
              className="flex justify-between rounded border px-3 py-1.5"
              style={{
                borderColor: 'var(--border-subtle)',
                opacity: emitted ? 1 : 0.4,
                backgroundColor: 'var(--bg-elevated)',
              }}
            >
              <span>{ev.tag}: {ev.msg}</span>
              <span style={{ color: emitted ? 'var(--status-success)' : 'var(--text-secondary)' }}>
                {emitted ? 'EMITTED' : 'SUPPRESSED'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function VenvVisual({ onInteract }: { onInteract: () => void }) {
  const [activeVenv, setActiveVenv] = useState<'global' | 'projA' | 'projB'>('projA');
  const map = {
    global: { prefix: '/usr', httpx: 'not installed', pathFirst: '/usr/bin/python3' },
    projA: { prefix: '~/projA/.venv', httpx: '0.24.0', pathFirst: '~/projA/.venv/bin/python' },
    projB: { prefix: '~/projB/.venv', httpx: '0.28.1', pathFirst: '~/projB/.venv/bin/python' },
  }[activeVenv];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {(['global', 'projA', 'projB'] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => {
              setActiveVenv(v);
              onInteract();
            }}
            className="rounded border px-3 py-1 font-mono text-xs"
            style={{
              borderColor: activeVenv === v ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: activeVenv === v ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: activeVenv === v ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {v === 'global' ? 'Global Python' : `${v} .venv`}
          </button>
        ))}
      </div>
      <div
        className="space-y-1 rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
      >
        <div>which python -&gt; <strong>{map.pathFirst}</strong></div>
        <div>sys.prefix -&gt; <strong>{map.prefix}</strong></div>
        <div style={{ color: 'var(--text-secondary)' }}>import httpx -&gt; {map.httpx}</div>
      </div>
    </div>
  );
}

function TypingPytestVisual({ onInteract }: { onInteract: () => void }) {
  const [callInput, setCallInput] = useState<'int' | 'str'>('int');
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setCallInput('int');
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{
            borderColor: callInput === 'int' ? 'var(--text-primary)' : 'var(--border-subtle)',
            backgroundColor: callInput === 'int' ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
            color: callInput === 'int' ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
          }}
        >
          double(5)
        </button>
        <button
          type="button"
          onClick={() => {
            setCallInput('str');
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{
            borderColor: callInput === 'str' ? 'var(--text-primary)' : 'var(--border-subtle)',
            backgroundColor: callInput === 'str' ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
            color: callInput === 'str' ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
          }}
        >
          double(&quot;hi&quot;)
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 font-mono text-xs">
        <div
          className="rounded border p-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <div style={{ color: 'var(--text-secondary)' }}>Static Check (pyright / VS Code)</div>
          <div
            className="mt-1 font-semibold"
            style={{ color: callInput === 'int' ? 'var(--status-success)' : 'var(--status-error)' }}
          >
            {callInput === 'int' ? 'PASS: int matches n: int' : 'ERROR: str incompatible with int'}
          </div>
        </div>
        <div
          className="rounded border p-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <div style={{ color: 'var(--text-secondary)' }}>Runtime Python 3.14</div>
          <div className="mt-1">
            {callInput === 'int' ? 'Returns 10' : 'Returns "hihi" (no runtime error without pytest/checks!)'}
          </div>
        </div>
      </div>
    </div>
  );
}
