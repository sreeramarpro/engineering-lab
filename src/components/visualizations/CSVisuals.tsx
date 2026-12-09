'use client';

import React, { useState } from 'react';
import { VisualizationId } from '@/types/curriculum';

interface Props {
  id: VisualizationId;
  onInteract: () => void;
}

export function CSVisual({ id, onInteract }: Props) {
  switch (id) {
    case 'cs-arrays-lists':
      return <ArraysVisual onInteract={onInteract} />;
    case 'cs-hash-maps':
      return <HashMapVisual onInteract={onInteract} />;
    case 'cs-stacks-queues':
      return <StacksQueuesVisual onInteract={onInteract} />;
    case 'cs-algorithms':
      return <AlgorithmsVisual onInteract={onInteract} />;
    case 'cs-big-o':
      return <BigOVisual onInteract={onInteract} />;
    case 'cs-memory-cpu':
      return <MemoryCpuVisual onInteract={onInteract} />;
    case 'cs-concurrency':
      return <ConcurrencyVisual onInteract={onInteract} />;
    default:
      return null;
  }
}

function ArraysVisual({ onInteract }: { onInteract: () => void }) {
  const [items, setItems] = useState([10, 20, 30]);
  const [capacity, setCapacity] = useState(4);
  const [shifts, setShifts] = useState(0);

  const appendEnd = () => {
    onInteract();
    if (items.length >= capacity) setCapacity((c) => c * 2);
    setItems((prev) => [...prev, (prev.length + 1) * 10]);
    setShifts(0);
  };

  const insertFront = () => {
    onInteract();
    if (items.length >= capacity) setCapacity((c) => c * 2);
    setShifts(items.length);
    setItems((prev) => [99, ...prev]);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={appendEnd}
          className="rounded px-3 py-1 font-mono text-xs font-semibold"
          style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-fg)' }}
        >
          append() · O(1) amortized
        </button>
        <button
          type="button"
          onClick={insertFront}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
        >
          insert(0, 99) · O(n) shifts
        </button>
        <button
          type="button"
          onClick={() => {
            setItems([10, 20, 30]);
            setCapacity(4);
            setShifts(0);
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
        >
          Reset
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 font-mono text-xs">
        {Array.from({ length: capacity }).map((_, i) => (
          <div
            key={i}
            className="flex w-14 flex-col items-center rounded border py-1.5"
            style={{
              borderColor: i < items.length ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: i < items.length ? 'var(--bg-elevated)' : 'var(--bg-surface)',
            }}
          >
            <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>[{i}]</span>
            <span className="font-bold">{i < items.length ? items[i] : 'free'}</span>
          </div>
        ))}
      </div>

      <div className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
        len={items.length} · capacity={capacity} · Last op shifted{' '}
        <strong style={{ color: shifts > 0 ? 'var(--text-primary)' : 'var(--status-success)' }}>
          {shifts}
        </strong>{' '}
        pointers
      </div>
    </div>
  );
}

function HashMapVisual({ onInteract }: { onInteract: () => void }) {
  const [keys, setKeys] = useState<string[]>(['alpha', 'beta', 'gamma']);
  const [newKey, setNewKey] = useState('delta');
  const bucketCount = keys.length > 5 ? 16 : 8;
  const hashOf = (k: string) =>
    k.split('').reduce((acc, ch, i) => acc + ch.charCodeAt(0) * (i + 3), 0) % bucketCount;

  const insert = () => {
    const clean = newKey.trim();
    if (!clean || keys.includes(clean)) return;
    setKeys((prev) => [...prev, clean]);
    setNewKey('');
    onInteract();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={newKey}
          onChange={(e) => setNewKey(e.target.value)}
          placeholder="Key…"
          aria-label="Hash key"
          className="rounded border px-2.5 py-1 font-mono text-xs"
          style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
        />
        <button
          type="button"
          onClick={insert}
          className="rounded px-3 py-1 font-mono text-xs font-semibold"
          style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-fg)' }}
        >
          Insert
        </button>
        <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
          Buckets: {bucketCount} · Load factor: {(keys.length / bucketCount).toFixed(2)}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 font-mono text-xs">
        {Array.from({ length: bucketCount }).map((_, idx) => {
          const items = keys.filter((k) => hashOf(k) === idx);
          return (
            <div
              key={idx}
              className="rounded border p-2"
              style={{
                borderColor: items.length > 1 ? 'var(--text-primary)' : 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
              }}
            >
              <div className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                Bucket {idx} {items.length > 1 ? '(collision)' : ''}
              </div>
              <div>{items.length ? items.join(' -> ') : '—'}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StacksQueuesVisual({ onInteract }: { onInteract: () => void }) {
  const [stack, setStack] = useState<string[]>(['A', 'B']);
  const [queue, setQueue] = useState<string[]>(['A', 'B']);
  const [nextChar, setNextChar] = useState(67);

  const pushBoth = () => {
    const label = String.fromCharCode(nextChar);
    setStack((s) => [...s, label]);
    setQueue((q) => [...q, label]);
    setNextChar((c) => (c >= 90 ? 65 : c + 1));
    onInteract();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={pushBoth}
          className="rounded px-3 py-1 font-mono text-xs font-semibold"
          style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-fg)' }}
        >
          Push / Enqueue &apos;{String.fromCharCode(nextChar)}&apos;
        </button>
        <button
          type="button"
          onClick={() => {
            setStack((s) => s.slice(0, -1));
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
        >
          Stack.pop() (LIFO)
        </button>
        <button
          type="button"
          onClick={() => {
            setQueue((q) => q.slice(1));
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
        >
          Queue.popleft() (FIFO)
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 font-mono text-xs">
        <div
          className="rounded border p-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <div className="font-semibold">Stack (Top = right)</div>
          <div className="mt-1">[{stack.join(', ')}]</div>
        </div>
        <div
          className="rounded border p-3"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
        >
          <div className="font-semibold">Queue (Front = left)</div>
          <div className="mt-1">[{queue.join(', ')}]</div>
        </div>
      </div>
    </div>
  );
}

function AlgorithmsVisual({ onInteract }: { onInteract: () => void }) {
  const arr = [4, 11, 18, 25, 33, 42, 57, 68, 79, 91];
  const [target, setTarget] = useState(57);
  const [step, setStep] = useState(0);

  const trace: { lo: number; hi: number; mid: number }[] = [];
  let lo = 0;
  let hi = arr.length - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    trace.push({ lo, hi, mid });
    if (arr[mid] === target) break;
    if (arr[mid] < target) lo = mid + 1;
    else hi = mid - 1;
  }
  const cur = trace[Math.min(step, trace.length - 1)];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
        <span>Target:</span>
        {[11, 57, 91, 50].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTarget(t);
              setStep(0);
              onInteract();
            }}
            className="rounded border px-2.5 py-1"
            style={{
              borderColor: target === t ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: target === t ? 'var(--bg-elevated)' : 'transparent',
            }}
          >
            {t}
          </button>
        ))}
        <button
          type="button"
          onClick={() => {
            setStep((s) => (s + 1 < trace.length ? s + 1 : 0));
            onInteract();
          }}
          className="rounded px-3 py-1 font-semibold"
          style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-fg)' }}
        >
          Step Binary Search ({Math.min(step + 1, trace.length)}/{trace.length})
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5 font-mono text-xs">
        {arr.map((v, i) => {
          const inRange = cur && i >= cur.lo && i <= cur.hi;
          const isMid = cur && i === cur.mid;
          return (
            <div
              key={i}
              className="flex w-11 flex-col items-center rounded border py-1.5"
              style={{
                borderColor: isMid
                  ? 'var(--status-success)'
                  : inRange
                    ? 'var(--text-primary)'
                    : 'var(--border-subtle)',
                opacity: inRange ? 1 : 0.35,
                backgroundColor: isMid ? 'var(--status-success-bg)' : 'var(--bg-elevated)',
              }}
            >
              <span className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>{i}</span>
              <span className="font-bold">{v}</span>
            </div>
          );
        })}
      </div>
      {cur && (
        <div className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
          lo={cur.lo}, hi={cur.hi}, mid={cur.mid} (arr[mid]={arr[cur.mid]}) -&gt;{' '}
          {arr[cur.mid] === target
            ? `FOUND at index ${cur.mid}!`
            : step + 1 >= trace.length
              ? 'Not found (lo > hi)'
              : arr[cur.mid] < target
                ? 'arr[mid] < target -> move lo = mid + 1'
                : 'arr[mid] > target -> move hi = mid - 1'}
        </div>
      )}
    </div>
  );
}

function BigOVisual({ onInteract }: { onInteract: () => void }) {
  const [n, setN] = useState(500);
  const rows = [
    { label: 'O(1)', ops: 1, shade: 'var(--status-success)' },
    { label: 'O(log n)', ops: Math.ceil(Math.log2(n)), shade: 'var(--text-primary)' },
    { label: 'O(n)', ops: n, shade: 'var(--text-primary)' },
    { label: 'O(n log n)', ops: Math.round(n * Math.log2(n)), shade: 'var(--text-secondary)' },
    { label: 'O(n^2)', ops: n * n, shade: 'var(--status-error)' },
  ];
  const maxOps = n * n;

  return (
    <div className="space-y-3">
      <label className="block text-xs">
        <span className="font-mono">Input size n = {n.toLocaleString()}</span>
        <input
          type="range"
          min={10}
          max={5000}
          step={10}
          value={n}
          onChange={(e) => {
            setN(Number(e.target.value));
            onInteract();
          }}
          className="mt-1 w-full"
        />
      </label>
      <div className="space-y-2 font-mono text-xs">
        {rows.map((r) => {
          const widthPct = Math.max(
            2,
            Math.min(100, (Math.log10(r.ops + 1) / Math.log10(maxOps + 1)) * 100)
          );
          return (
            <div key={r.label} className="space-y-1">
              <div className="flex justify-between">
                <span className="font-semibold" style={{ color: r.shade }}>{r.label}</span>
                <span>{r.ops.toLocaleString()} ops</span>
              </div>
              <div className="h-2 w-full rounded-full" style={{ backgroundColor: 'var(--bg-elevated)' }}>
                <div
                  className="h-full rounded-full"
                  style={{ width: `${widthPct}%`, backgroundColor: r.shade }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MemoryCpuVisual({ onInteract }: { onInteract: () => void }) {
  const [tier, setTier] = useState<'l1' | 'ram' | 'ssd' | 'net'>('ram');
  const data = {
    l1: { name: 'CPU L1 Cache', latency: '~1 ns', scale: '1 second (human analogy)', note: 'Fastest SRAM inside the CPU core; holds 64-byte cache lines.' },
    ram: { name: 'System RAM', latency: '~100 ns (100x L1)', scale: '~1.6 minutes', note: 'Byte-addressable volatile memory holding process Stack & Heap.' },
    ssd: { name: 'NVMe SSD', latency: '~50,000 ns (50,000x L1)', scale: '~14 hours', note: 'Persistent block storage accessed via OS filesystem syscalls.' },
    net: { name: 'Network RTT', latency: '~50,000,000 ns', scale: '~1.6 years!', note: 'Cross-region TCP/HTTP packet round-trip.' },
  }[tier];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 font-mono text-xs">
        {(['l1', 'ram', 'ssd', 'net'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setTier(t);
              onInteract();
            }}
            className="rounded border px-3 py-1 uppercase"
            style={{
              borderColor: tier === t ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: tier === t ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: tier === t ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div
        className="space-y-1 rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
      >
        <div className="font-semibold">{data.name} · {data.latency}</div>
        <div>Human scale (if L1 = 1s): <strong>{data.scale}</strong></div>
        <div style={{ color: 'var(--text-secondary)' }}>{data.note}</div>
      </div>
    </div>
  );
}

function ConcurrencyVisual({ onInteract }: { onInteract: () => void }) {
  const [mode, setMode] = useState<'seq' | 'conc' | 'par'>('conc');
  const desc = {
    seq: 'Sequential (1 core): Task A (200ms I/O) -> Task B (200ms I/O) -> Total 400ms.',
    conc: 'Concurrent (1 core, async/threads): Start A, while A waits on network run B -> Total ~210ms!',
    par: 'Parallel (2 CPU cores): Core 1 runs Task A and Core 2 runs Task B simultaneously -> 2x CPU throughput.',
  }[mode];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 font-mono text-xs">
        {(['seq', 'conc', 'par'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              onInteract();
            }}
            className="rounded border px-3 py-1"
            style={{
              borderColor: mode === m ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: mode === m ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: mode === m ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {m === 'seq' ? 'Sequential' : m === 'conc' ? 'Concurrent (I/O)' : 'Parallel (Multi-Core)'}
          </button>
        ))}
      </div>
      <div
        className="rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
      >
        {desc}
      </div>
    </div>
  );
}
