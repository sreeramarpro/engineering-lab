'use client';

import React, { useState } from 'react';
import { VisualizationId } from '@/types/curriculum';

interface Props {
  id: VisualizationId;
  onInteract: () => void;
}

export function GitVisual({ id, onInteract }: Props) {
  switch (id) {
    case 'git-commit-graph':
      return <CommitGraphVisual onInteract={onInteract} />;
    case 'git-merge-rebase':
      return <MergeRebaseVisual onInteract={onInteract} />;
    case 'git-pr-review':
      return <PrStrategyVisual onInteract={onInteract} />;
    case 'git-hygiene':
      return <GitignoreVisual onInteract={onInteract} />;
    case 'git-actions':
      return <ActionsVisual onInteract={onInteract} />;
    default:
      return null;
  }
}

function CommitGraphVisual({ onInteract }: { onInteract: () => void }) {
  const [commits, setCommits] = useState([
    { sha: 'a1b2c3', msg: 'init repo', branch: 'main' },
    { sha: 'd4e5f6', msg: 'add config', branch: 'main' },
  ]);
  const [head, setHead] = useState<'main' | 'feat/api'>('main');
  const [pushedSha, setPushedSha] = useState('d4e5f6');

  const addCommit = () => {
    const sha = Math.random().toString(16).slice(2, 8);
    setCommits((prev) => [...prev, { sha, msg: `${head} work`, branch: head }]);
    onInteract();
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={addCommit}
          className="rounded px-3 py-1 font-mono text-xs font-semibold"
          style={{ backgroundColor: 'var(--btn-primary-bg)', color: 'var(--btn-primary-fg)' }}
        >
          git commit ({head})
        </button>
        <button
          type="button"
          onClick={() => {
            setHead((h) => (h === 'main' ? 'feat/api' : 'main'));
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
        >
          git switch {head === 'main' ? 'feat/api' : 'main'}
        </button>
        <button
          type="button"
          onClick={() => {
            const last = [...commits].reverse().find((c) => c.branch === head);
            if (last) setPushedSha(last.sha);
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
        >
          git push origin {head}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {commits.map((c, idx) => (
          <React.Fragment key={c.sha}>
            {idx > 0 && <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>──</span>}
            <div
              className="rounded border px-2.5 py-1.5 font-mono text-xs"
              style={{
                borderColor: c.branch === head ? 'var(--text-primary)' : 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
              }}
            >
              <div className="font-semibold">{c.sha}</div>
              <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>{c.msg}</div>
              <div className="text-[10px]" style={{ color: 'var(--status-success)' }}>
                {c.sha === pushedSha ? `origin/${head}` : ''}
              </div>
            </div>
          </React.Fragment>
        ))}
      </div>
      <div className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
        HEAD -&gt; refs/heads/{head} (Simulation only; real local .git is untouched)
      </div>
    </div>
  );
}

function MergeRebaseVisual({ onInteract }: { onInteract: () => void }) {
  const [strategy, setStrategy] = useState<'merge' | 'rebase'>('merge');
  const [resolved, setResolved] = useState<'none' | 'combined'>('none');
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setStrategy('merge');
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{
            borderColor: strategy === 'merge' ? 'var(--text-primary)' : 'var(--border-subtle)',
            backgroundColor: strategy === 'merge' ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
            color: strategy === 'merge' ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
          }}
        >
          git merge main
        </button>
        <button
          type="button"
          onClick={() => {
            setStrategy('rebase');
            onInteract();
          }}
          className="rounded border px-3 py-1 font-mono text-xs"
          style={{
            borderColor: strategy === 'rebase' ? 'var(--text-primary)' : 'var(--border-subtle)',
            backgroundColor: strategy === 'rebase' ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
            color: strategy === 'rebase' ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
          }}
        >
          git rebase main
        </button>
      </div>
      <div
        className="rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
      >
        {strategy === 'merge'
          ? 'Topology: C1 <- C2 (main) & C3 (feat) <- M1 (2-parent merge commit). Preserves original SHAs.'
          : "Topology: C1 <- C2 (main) <- C3' (replayed feat commit with NEW SHA). Linear history; never run on shared branches!"}
      </div>
      <div
        className="rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-code)', color: 'var(--code-text)' }}
      >
        {resolved === 'none' ? (
          <>
            <div style={{ color: 'var(--status-error)' }}>&lt;&lt;&lt;&lt;&lt;&lt;&lt; HEAD</div>
            <div>TIMEOUT = 10</div>
            <div style={{ color: 'var(--code-muted)' }}>=======</div>
            <div>TIMEOUT = 15</div>
            <div style={{ color: 'var(--code-string)' }}>&gt;&gt;&gt;&gt;&gt;&gt;&gt; origin/main</div>
            <button
              type="button"
              onClick={() => {
                setResolved('combined');
                onInteract();
              }}
              className="mt-2 rounded border px-2.5 py-1 text-[11px] font-semibold"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              Resolve Conflict (Use TIMEOUT = 15 &amp; remove markers)
            </button>
          </>
        ) : (
          <div style={{ color: 'var(--status-success)' }}>TIMEOUT = 15  # Clean! Ready for git add &amp;&amp; git commit</div>
        )}
      </div>
    </div>
  );
}

function PrStrategyVisual({ onInteract }: { onInteract: () => void }) {
  const [mode, setMode] = useState<'squash' | 'merge' | 'rebase'>('squash');
  const desc = {
    squash: '3 WIP commits ("wip", "fix", "tests") collapse into 1 clean commit on main.',
    merge: 'All 3 commits stay visible under a 2-parent merge commit on main.',
    rebase: 'All 3 commits are replayed linearly on top of main with no merge commit.',
  }[mode];
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {(['squash', 'merge', 'rebase'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m);
              onInteract();
            }}
            className="rounded border px-3 py-1 font-mono text-xs"
            style={{
              borderColor: mode === m ? 'var(--text-primary)' : 'var(--border-subtle)',
              backgroundColor: mode === m ? 'var(--btn-primary-bg)' : 'var(--bg-elevated)',
              color: mode === m ? 'var(--btn-primary-fg)' : 'var(--text-primary)',
            }}
          >
            {m.toUpperCase()}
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

function GitignoreVisual({ onInteract }: { onInteract: () => void }) {
  const [tracked, setTracked] = useState(false);
  return (
    <div className="space-y-3">
      <label className="inline-flex items-center gap-2 font-mono text-xs">
        <input
          type="checkbox"
          checked={tracked}
          onChange={(e) => {
            setTracked(e.target.checked);
            onInteract();
          }}
        />
        <span>.env was ALREADY committed earlier (tracked in .git/index)</span>
      </label>
      <div
        className="rounded border p-3 font-mono text-xs"
        style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
      >
        {tracked ? (
          <span style={{ color: 'var(--status-error)' }}>
            WARNING: .gitignore does NOT ignore `.env` because it is already tracked! Run `git rm --cached .env` and rotate secrets.
          </span>
        ) : (
          <span style={{ color: 'var(--status-success)' }}>
            SAFE: `.env` is untracked and matched by `.gitignore` — `git status` ignores it cleanly.
          </span>
        )}
      </div>
    </div>
  );
}

function ActionsVisual({ onInteract }: { onInteract: () => void }) {
  const [failPytest, setFailPytest] = useState(false);
  const steps = [
    { name: 'actions/checkout@v4', status: 'ok' },
    { name: 'setup-python 3.14', status: 'ok' },
    { name: 'pip install -r requirements.txt', status: 'ok' },
    { name: 'pytest -v', status: failPytest ? 'fail' : 'ok' },
    { name: 'publish artifact', status: failPytest ? 'skipped' : 'ok' },
  ];
  return (
    <div className="space-y-3">
      <label className="inline-flex items-center gap-2 font-mono text-xs">
        <input
          type="checkbox"
          checked={failPytest}
          onChange={(e) => {
            setFailPytest(e.target.checked);
            onInteract();
          }}
        />
        <span>Simulate failing pytest assertion (exit code 1)</span>
      </label>
      <div className="space-y-1.5 font-mono text-xs">
        {steps.map((s) => (
          <div
            key={s.name}
            className="flex items-center justify-between rounded border px-3 py-1.5"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
          >
            <span>{s.name}</span>
            <span
              style={{
                color:
                  s.status === 'ok'
                    ? 'var(--status-success)'
                    : s.status === 'fail'
                      ? 'var(--status-error)'
                      : 'var(--text-secondary)',
              }}
            >
              {s.status.toUpperCase()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
