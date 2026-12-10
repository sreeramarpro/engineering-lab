'use client';

import React, { useState } from 'react';
import { VisualizationId } from '@/types/curriculum';

interface Props {
  id: VisualizationId;
  onInteract: () => void;
}

export function LinuxVisual({ id, onInteract }: Props) {
  switch (id) {
    case 'linux-wsl-bridge':
      return <WslBridgeVisual onInteract={onInteract} />;
    case 'linux-filesystem':
      return <FilesystemVisual onInteract={onInteract} />;
    case 'linux-permissions':
      return <PermissionsVisual onInteract={onInteract} />;
    case 'linux-processes':
      return <ProcessesVisual onInteract={onInteract} />;
    case 'linux-env-packages':
      return <EnvPackagesVisual onInteract={onInteract} />;
    case 'linux-cli-pipeline':
      return <CliPipelineVisual onInteract={onInteract} />;
    default:
      return null;
  }
}

function WslBridgeVisual({ onInteract }: { onInteract: () => void }) {
  const [location, setLocation] = useState<'ext4' | 'mnt'>('ext4');
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setLocation('ext4');
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{
            borderColor: location === 'ext4' ? 'var(--text-primary)' : 'var(--border-subtle)',
            backgroundColor: location === 'ext4' ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
            color: location === 'ext4' ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
          }}
        >
          ~/projects/collector (Linux ext4)
        </button>
        <button
          type="button"
          onClick={() => {
            setLocation('mnt');
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{
            borderColor: location === 'mnt' ? 'var(--text-primary)' : 'var(--border-subtle)',
            backgroundColor: location === 'mnt' ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
            color: location === 'mnt' ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
          }}
        >
          /mnt/c/Users/dev/collector (Windows NTFS)
        </button>
      </div>
      <div
        className="space-y-1 rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
      >
        {location === 'ext4' ? (
          <>
            <div style={{ color: 'var(--status-success)' }}>
              Direct ext4 syscall path · Native speed · Real chmod 600/755
            </div>
            <div style={{ color: 'var(--text-secondary)' }}>
              VS Code launches via Remote-WSL (`code .`) directly inside Ubuntu.
            </div>
          </>
        ) : (
          <>
            <div className="font-semibold">
              Crosses 9P protocol bridge to Windows NTFS · Slower git/pytest I/O
            </div>
            <div style={{ color: 'var(--text-secondary)' }}>
              Use `/mnt/c` only for exchanging occasional files with Windows Explorer.
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function FilesystemVisual({ onInteract }: { onInteract: () => void }) {
  const [cwd, setCwd] = useState<'/' | '/home/student' | '/var/log'>('/home/student');
  const [showHidden, setShowHidden] = useState(false);

  const tree: Record<string, string[]> = {
    '/': ['etc/', 'home/', 'tmp/', 'usr/', 'var/'],
    '/home/student': ['.bashrc', '.ssh/', '.venv/', 'projects/', 'notes.md'],
    '/var/log': ['syslog', 'auth.log', 'nginx/'],
  };

  const visible = tree[cwd].filter((f) => showHidden || !f.startsWith('.'));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {(['/', '/home/student', '/var/log'] as const).map((dir) => (
          <button
            key={dir}
            type="button"
            onClick={() => {
              setCwd(dir);
              onInteract();
            }}
            className="rounded border px-2.5 py-1 font-mono text-xs"
            style={{
              borderColor: cwd === dir ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: cwd === dir ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: cwd === dir ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            cd {dir}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-1.5 font-mono text-xs">
          <input
            type="checkbox"
            checked={showHidden}
            onChange={(e) => {
              setShowHidden(e.target.checked);
              onInteract();
            }}
          />
          <span>ls -a (show dotfiles)</span>
        </label>
      </div>
      <div
        className="rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-code)', color: 'var(--code-text)' }}
      >
        <div style={{ color: 'var(--code-muted)' }}>student@wsl:{cwd}$ ls {showHidden ? '-la' : '-l'}</div>
        <div className="mt-2 flex flex-wrap gap-3">
          {visible.map((entry) => (
            <span
              key={entry}
              className={entry.endsWith('/') ? 'font-semibold' : undefined}
              style={{ color: entry.endsWith('/') ? 'var(--code-keyword)' : 'var(--code-string)' }}
            >
              {entry}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function PermissionsVisual({ onInteract }: { onInteract: () => void }) {
  const [triads, setTriads] = useState([
    { label: 'Owner (u)', r: true, w: true, x: true },
    { label: 'Group (g)', r: true, w: false, x: true },
    { label: 'Others (o)', r: false, w: false, x: false },
  ]);

  const toggle = (i: number, bit: 'r' | 'w' | 'x') => {
    setTriads((prev) => prev.map((t, idx) => (idx === i ? { ...t, [bit]: !t[bit] } : t)));
    onInteract();
  };

  const octal = triads.map((t) => (t.r ? 4 : 0) + (t.w ? 2 : 0) + (t.x ? 1 : 0)).join('');
  const sym = triads.map((t) => `${t.r ? 'r' : '-'}${t.w ? 'w' : '-'}${t.x ? 'x' : '-'}`).join('');

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        {triads.map((t, idx) => (
          <div
            key={t.label}
            className="rounded border p-3 text-xs"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <div className="mb-2 font-semibold">{t.label}</div>
            <div className="flex gap-3 font-mono">
              {(['r', 'w', 'x'] as const).map((b) => (
                <label key={b} className="flex items-center gap-1">
                  <input type="checkbox" checked={t[b]} onChange={() => toggle(idx, b)} />
                  <span>{b}</span>
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div
        className="flex flex-wrap items-center justify-between gap-2 rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-code)', color: 'var(--code-text)' }}
      >
        <span>Symbolic: <strong>-{sym}</strong></span>
        <span>Command: <strong>chmod {octal} file</strong></span>
        {octal === '777' && <span style={{ color: 'var(--status-error)' }}>WARNING: World-writable! Avoid 777.</span>}
        {octal === '600' && <span style={{ color: 'var(--status-success)' }}>Safe for ~/.ssh/id_ed25519 &amp; .env</span>}
      </div>
    </div>
  );
}

function ProcessesVisual({ onInteract }: { onInteract: () => void }) {
  const [status, setStatus] = useState<'running' | 'cleaning' | 'restarted'>('running');
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setStatus('cleaning');
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
        >
          kill -15 412 (SIGTERM)
        </button>
        <button
          type="button"
          onClick={() => {
            setStatus('restarted');
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{ borderColor: 'var(--status-error)', color: 'var(--status-error)' }}
        >
          kill -9 412 (SIGKILL)
        </button>
        <button
          type="button"
          onClick={() => {
            setStatus('running');
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
        >
          Reset
        </button>
      </div>
      <div
        className="space-y-1 rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
      >
        <div>PID 1 (systemd) ──▶ PID 412 (python3 -m collector)</div>
        <div
          style={{
            color:
              status === 'running'
                ? 'var(--status-success)'
                : status === 'restarted'
                  ? 'var(--status-error)'
                  : 'var(--text-primary)',
          }}
        >
          {status === 'running' && 'State: active (running) — processing queue.'}
          {status === 'cleaning' && 'SIGTERM caught -> flushed CSV buffer -> closed DB -> clean exit(0).'}
          {status === 'restarted' && 'SIGKILL killed immediately without cleanup! systemd Restart=on-failure spawned new PID 498.'}
        </div>
      </div>
    </div>
  );
}

function EnvPackagesVisual({ onInteract }: { onInteract: () => void }) {
  const [venvFirst, setVenvFirst] = useState(true);
  const pathList = venvFirst
    ? ['/home/student/.venv/bin', '/usr/local/bin', '/usr/bin']
    : ['/usr/local/bin', '/usr/bin', '/home/student/.venv/bin'];
  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={() => {
          setVenvFirst((v) => !v);
          onInteract();
        }}
        className="rounded border px-3 py-1 font-mono text-xs"
        style={{
          borderColor: 'var(--border-strong)',
          backgroundColor: 'var(--bg-elevated)',
          color: 'var(--text-primary)',
        }}
      >
        Toggle .venv activation ({venvFirst ? 'Active' : 'Deactivated / After /usr/bin'})
      </button>
      <div
        className="space-y-1 rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
      >
        <div>PATH = {pathList.join(':')}</div>
        <div>
          which python3 -&gt; <strong>{venvFirst ? '/home/student/.venv/bin/python3' : '/usr/bin/python3'}</strong>
        </div>
      </div>
    </div>
  );
}

function CliPipelineVisual({ onInteract }: { onInteract: () => void }) {
  const [filterErr, setFilterErr] = useState(true);
  const rows = [
    { svc: 'auth', code: 200 },
    { svc: 'billing', code: 503 },
    { svc: 'ingest', code: 500 },
  ];
  const afterGrep = filterErr ? rows.filter((r) => r.code >= 500) : rows;
  return (
    <div className="space-y-3">
      <label className="inline-flex items-center gap-2 font-mono text-xs">
        <input
          type="checkbox"
          checked={filterErr}
          onChange={(e) => {
            setFilterErr(e.target.checked);
            onInteract();
          }}
        />
        <span>Pipe through grep &quot;50&quot;</span>
      </label>
      <div
        className="rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-code)', color: 'var(--code-text)' }}
      >
        <div style={{ color: 'var(--code-muted)' }}>
          curl -sS /health {filterErr ? '| grep "50" ' : ''}| jq -r &apos;.svc&apos;
        </div>
        <div className="mt-2 whitespace-pre-wrap" style={{ color: 'var(--code-keyword)' }}>
          {afterGrep.map((r) => `${r.svc} (${r.code})`).join('\n')}
        </div>
      </div>
    </div>
  );
}
